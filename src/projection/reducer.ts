import type {
  TopologyRole,
  FacetActivity,
  SystemState,
  EdgeState,
  FailurePolicy,
} from "../types/domain";
import {
  makeTopologyNodeId,
  makeEdgeId,
  makeExecutionId,
} from "../types/domain";
import type {
  TopologyNodeView,
  TopologyEdgeView,
  TopologyProjection,
  RuntimeFacet,
  ProjectionGroup,
  RuntimeProjectionInput,
  ProjectionProvenance,
} from "../types/projection";
import { buildProvenanceFromFacets, mergeProvenances } from "./provenance";

export const CANONICAL_TOPOLOGY_ORDER: readonly TopologyRole[] = [
  "observe",
  "plan",
  "execute",
  "review",
  "yield",
  "verify",
  "memory",
  "context",
] as const;

export const ROLE_LABELS: Record<TopologyRole, string> = {
  observe: "OBSERVE",
  plan: "PLAN",
  execute: "EXECUTE",
  review: "REVIEW",
  yield: "YIELD",
  verify: "VERIFY",
  memory: "MEMORY",
  context: "CONTEXT",
};

/**
 * Resolves aggregate activity for a topology role given child facets and failure policy.
 */
export function reduceRoleActivity(
  _role: TopologyRole,
  facets: readonly RuntimeFacet[],
  policy: FailurePolicy = "fail-fast"
): { activity: FacetActivity; isDegraded: boolean; reason?: string } {
  if (facets.length === 0) {
    return { activity: "idle", isDegraded: false };
  }

  const faultFacets = facets.filter((f) => f.activity === "fault");
  const completeFacets = facets.filter((f) => f.activity === "complete");
  const executingFacets = facets.filter((f) => f.activity === "executing");
  const waitingFacets = facets.filter((f) => f.activity === "waiting");

  // If there are faults, evaluate according to policy
  if (faultFacets.length > 0) {
    const reasons = faultFacets.map((f) => f.reason || `${f.sourceId} faulted`).join("; ");
    switch (policy) {
      case "fail-fast":
        return { activity: "fault", isDegraded: false, reason: reasons };
      case "degrade-on-partial":
        if (completeFacets.length > 0 || executingFacets.length > 0) {
          return { activity: "executing", isDegraded: true, reason: `Degraded execution: ${reasons}` };
        }
        return { activity: "fault", isDegraded: false, reason: reasons };
      case "quorum": {
        const total = facets.length;
        const successes = completeFacets.length;
        if (successes > total / 2) {
          return { activity: "complete", isDegraded: false };
        }
        if (faultFacets.length >= Math.ceil(total / 2)) {
          return { activity: "fault", isDegraded: false, reason: `Quorum not met: ${reasons}` };
        }
        return { activity: "executing", isDegraded: true, reason: `Awaiting quorum with partial errors: ${reasons}` };
      }
      case "best-effort":
        if (completeFacets.length > 0) {
          return { activity: "complete", isDegraded: true, reason: `Best-effort completed with partial failures: ${reasons}` };
        }
        return { activity: "fault", isDegraded: false, reason: reasons };
    }
  }

  if (executingFacets.length > 0) {
    return { activity: "executing", isDegraded: false };
  }

  if (waitingFacets.length > 0) {
    return { activity: "waiting", isDegraded: false };
  }

  if (completeFacets.length > 0) {
    return { activity: "complete", isDegraded: false };
  }

  return { activity: "idle", isDegraded: false };
}

/**
 * Pure projection reducer conforming to PSD section 14 & 15.
 */
export function projectFacets(
  facets: readonly RuntimeFacet[],
  groups: readonly ProjectionGroup[] = []
): TopologyProjection {
  // Sort incoming facets deterministically by sourceId, sequence, topologyRole
  const sortedFacets = [...facets].sort((a, b) => {
    if (a.sourceId !== b.sourceId) return a.sourceId.localeCompare(b.sourceId);
    if (a.sequence !== b.sequence) return a.sequence - b.sequence;
    return a.topologyRole.localeCompare(b.topologyRole);
  });

  const groupPolicyMap = new Map<TopologyRole, FailurePolicy>();
  for (const g of groups) {
    groupPolicyMap.set(g.role, g.failurePolicy);
  }

  // Group facets by canonical role
  const facetsByRole = new Map<TopologyRole, RuntimeFacet[]>();
  for (const role of CANONICAL_TOPOLOGY_ORDER) {
    facetsByRole.set(role, []);
  }

  for (const f of sortedFacets) {
    if (facetsByRole.has(f.topologyRole)) {
      facetsByRole.get(f.topologyRole)!.push(f);
    }
  }

  let hasFault = false;
  let hasDegraded = false;
  let hasExecuting = false;
  let hasAiActive = false;

  const nodeViews: TopologyNodeView[] = [];
  const nodeProvenances: ProjectionProvenance[] = [];

  for (const role of CANONICAL_TOPOLOGY_ORDER) {
    const roleFacets = facetsByRole.get(role) || [];
    const policy = groupPolicyMap.get(role) || "fail-fast";
    const { activity, isDegraded, reason } = reduceRoleActivity(role, roleFacets, policy);

    if (activity === "fault") hasFault = true;
    if (isDegraded) hasDegraded = true;
    if (activity === "executing") hasExecuting = true;

    // Check if any source is an AI agent
    if (roleFacets.some((rf) => rf.sourceId.includes("ai") || rf.sourceId.includes("llm") || rf.sourceId.includes("agent"))) {
      hasAiActive = true;
    }

    const provDetails = reason ? [reason] : [];
    const provenance = buildProvenanceFromFacets(roleFacets, provDetails);
    nodeProvenances.push(provenance);

    nodeViews.push({
      id: makeTopologyNodeId(`node-${role}`),
      role,
      label: ROLE_LABELS[role],
      glyphId: role,
      activity,
      provenance,
    });
  }

  // Determine system state
  let systemState: SystemState = "normal";
  if (hasFault) {
    systemState = "fault";
  } else if (hasDegraded) {
    systemState = "degraded";
  } else if (hasExecuting) {
    systemState = hasAiActive ? "ai-active" : "executing";
  }

  // Edge projections between ring nodes (and execution transitions)
  const edgeViews: TopologyEdgeView[] = [];
  const activeNodes = nodeViews.filter((n) => n.activity !== "idle");
  const executionPath = activeNodes.map((n) => n.id);

  // Generate canonical ring edges
  for (let i = 0; i < CANONICAL_TOPOLOGY_ORDER.length; i++) {
    const fromRole = CANONICAL_TOPOLOGY_ORDER[i];
    const toRole = CANONICAL_TOPOLOGY_ORDER[(i + 1) % CANONICAL_TOPOLOGY_ORDER.length];

    const fromNode = nodeViews[i];
    const toNode = nodeViews[(i + 1) % CANONICAL_TOPOLOGY_ORDER.length];

    const fromFacets = facetsByRole.get(fromRole) || [];
    const toFacets = facetsByRole.get(toRole) || [];
    const combinedFacets = [...fromFacets, ...toFacets];

    let edgeState: EdgeState = "idle";
    if (fromNode.activity === "fault" || toNode.activity === "fault") {
      edgeState = "fault";
    } else if (toNode.activity === "executing" || toNode.activity === "waiting") {
      // Flow constraint: causal inbound edge to executing/waiting node is active
      edgeState = "active";
    } else if (fromNode.activity === "executing" && toNode.activity === "idle") {
      edgeState = "active";
    } else if (fromNode.activity === "complete" && toNode.activity === "complete") {
      edgeState = "traversed";
    } else if (fromNode.activity === "complete" && toNode.activity === "idle") {
      edgeState = "traversed";
    }

    const prov = buildProvenanceFromFacets(combinedFacets);
    const execId = prov.executionIds[0] || makeExecutionId(`exec-${fromRole}-${toRole}`);

    edgeViews.push({
      id: makeEdgeId(`edge-${fromRole}-${toRole}`),
      from: fromNode.id,
      to: toNode.id,
      state: edgeState,
      executionId: execId,
      branchId: prov.branchIds[0] || null,
      attempt: 1,
      sequence: i,
      provenance: prov,
    });
  }

  // Check if there are explicit return edges (e.g. verify -> plan or execute -> plan)
  const planNode = nodeViews.find((n) => n.role === "plan");
  const verifyNode = nodeViews.find((n) => n.role === "verify");
  const execNode = nodeViews.find((n) => n.role === "execute");

  if (verifyNode && planNode && verifyNode.activity === "complete" && planNode.activity === "executing") {
    // Return edge from verify -> plan
    const prov = mergeProvenances([verifyNode.provenance, planNode.provenance]);
    edgeViews.push({
      id: makeEdgeId("edge-return-verify-plan"),
      from: verifyNode.id,
      to: planNode.id,
      state: "returning",
      executionId: makeExecutionId("exec-return-revision"),
      branchId: null,
      attempt: 2,
      sequence: 99,
      provenance: prov,
    });
  } else if (execNode && planNode && execNode.activity === "complete" && planNode.activity === "executing") {
    // Return edge from execute -> plan
    const prov = mergeProvenances([execNode.provenance, planNode.provenance]);
    edgeViews.push({
      id: makeEdgeId("edge-return-execute-plan"),
      from: execNode.id,
      to: planNode.id,
      state: "returning",
      executionId: makeExecutionId("exec-return-plan"),
      branchId: null,
      attempt: 2,
      sequence: 98,
      provenance: prov,
    });
  }

  const overallProvenance = mergeProvenances(nodeProvenances);

  // Command Core label derivation
  let commandLabel = "ASK";
  let commandSublabel = "TOPOLOGY READY";
  let phase = "IDLE";
  if (systemState === "fault") {
    commandLabel = "HALT";
    commandSublabel = "RUNTIME FAULT LATCHED";
    phase = "FAULT";
  } else if (systemState === "executing" || systemState === "ai-active") {
    const activeCount = nodeViews.filter((n) => n.activity === "complete" || n.activity === "executing").length;
    commandLabel = `0${activeCount} / 08`;
    commandSublabel = "OBSERVING EXECUTION";
    phase = "RUNNING";
  } else if (nodeViews.every((n) => n.activity === "complete")) {
    commandLabel = "DONE";
    commandSublabel = "WORKFLOW COMPLETE";
    phase = "COMPLETE";
  }

  return {
    nodes: nodeViews,
    edges: edgeViews,
    activeNodeId: activeNodes[0]?.id || null,
    focusedNodeId: null,
    executionPath,
    systemState,
    commandCore: {
      label: commandLabel,
      sublabel: commandSublabel,
      phase,
      progress: {
        current: activeNodes.filter((n) => n.activity === "complete").length,
        total: 8,
      },
    },
    provenance: overallProvenance,
  };
}

/**
 * Pure selector that transforms runtime input snapshots into a deterministic TopologyProjection.
 */
export function selectTopologyProjection(
  input: RuntimeProjectionInput
): TopologyProjection {
  const facets: RuntimeFacet[] = [];

  // Extract from root snapshot
  if (input.root.facets) {
    facets.push(...input.root.facets);
  }

  // Extract from actors deterministically sorted by sourceId
  const sortedActors = [...input.actors].sort((a, b) => a.sourceId.localeCompare(b.sourceId));
  for (const actor of sortedActors) {
    if (actor.snapshot.facets) {
      for (const f of actor.snapshot.facets) {
        facets.push({
          ...f,
          sourceId: f.sourceId || actor.sourceId,
        });
      }
    }
  }

  // If latched fault exists, inject a fault facet for that role
  if (input.latchedFault) {
    facets.push({
      sourceId: "system-fault-latch",
      branchId: null,
      topologyRole: input.latchedFault.role,
      activity: "fault",
      sequence: 9999,
      reason: input.latchedFault.reason,
    });
  }

  const projection = projectFacets(facets, input.groups || []);

  // Enrich with activeNodeId / focusedNodeId if provided
  let activeNodeId = projection.activeNodeId;
  let focusedNodeId = projection.focusedNodeId;

  if (input.activeRole) {
    const match = projection.nodes.find((n) => n.role === input.activeRole);
    if (match) activeNodeId = match.id;
  }
  if (input.focusedRole) {
    const match = projection.nodes.find((n) => n.role === input.focusedRole);
    if (match) focusedNodeId = match.id;
  }

  return {
    ...projection,
    activeNodeId,
    focusedNodeId,
  };
}
