import { describe, it, expect } from "vitest";
import { projectFacets, selectTopologyProjection, reduceRoleActivity } from "../projection/reducer";
import type { RuntimeFacet, RuntimeProjectionInput, TopologyRuntimeSnapshot } from "../types/projection";
import { makeBranchId, makeExecutionId } from "../types/domain";

describe("M0 — Projection Contract & Reducer Invariants", () => {
  it("satisfies bounded topology invariant: exactly 8 canonical roles rendered", () => {
    const emptyFacets: RuntimeFacet[] = [];
    const projection = projectFacets(emptyFacets);
    expect(projection.nodes.length).toBe(8);
    expect(projection.edges.length).toBeGreaterThanOrEqual(8);
    expect(projection.systemState).toBe("normal");
  });

  it("reduces linear runtime flow deterministically", () => {
    const facets: RuntimeFacet[] = [
      {
        sourceId: "agent-root",
        branchId: null,
        executionId: makeExecutionId("exec-01"),
        topologyRole: "observe",
        activity: "complete",
        sequence: 1,
      },
      {
        sourceId: "agent-root",
        branchId: null,
        executionId: makeExecutionId("exec-01"),
        topologyRole: "plan",
        activity: "executing",
        sequence: 2,
      },
    ];

    const projection = projectFacets(facets);
    const observeNode = projection.nodes.find((n) => n.role === "observe");
    const planNode = projection.nodes.find((n) => n.role === "plan");
    const executeNode = projection.nodes.find((n) => n.role === "execute");

    expect(observeNode?.activity).toBe("complete");
    expect(planNode?.activity).toBe("executing");
    expect(executeNode?.activity).toBe("idle");
    expect(["executing", "ai-active"]).toContain(projection.systemState);
  });

  it("handles fail-fast policy properly", () => {
    const facets: RuntimeFacet[] = [
      {
        sourceId: "worker-1",
        branchId: makeBranchId("b-1"),
        topologyRole: "execute",
        activity: "complete",
        sequence: 1,
      },
      {
        sourceId: "worker-2",
        branchId: makeBranchId("b-2"),
        topologyRole: "execute",
        activity: "fault",
        sequence: 2,
        reason: "Connection reset by peer",
      },
    ];

    const result = reduceRoleActivity("execute", facets, "fail-fast");
    expect(result.activity).toBe("fault");
    expect(result.isDegraded).toBe(false);
    expect(result.reason).toContain("Connection reset by peer");
  });

  it("handles degrade-on-partial failure policy", () => {
    const facets: RuntimeFacet[] = [
      {
        sourceId: "worker-1",
        branchId: makeBranchId("b-1"),
        topologyRole: "verify",
        activity: "complete",
        sequence: 1,
      },
      {
        sourceId: "worker-2",
        branchId: makeBranchId("b-2"),
        topologyRole: "verify",
        activity: "fault",
        sequence: 2,
        reason: "Vector similarity degraded",
      },
    ];

    const result = reduceRoleActivity("verify", facets, "degrade-on-partial");
    expect(result.isDegraded).toBe(true);
    expect(result.reason).toContain("Degraded execution");
  });

  it("handles quorum policy correctly", () => {
    // 3 workers: 2 complete, 1 fault -> quorum met
    const facetsPass: RuntimeFacet[] = [
      { sourceId: "w1", branchId: makeBranchId("b1"), topologyRole: "review", activity: "complete", sequence: 1 },
      { sourceId: "w2", branchId: makeBranchId("b2"), topologyRole: "review", activity: "complete", sequence: 2 },
      { sourceId: "w3", branchId: makeBranchId("b3"), topologyRole: "review", activity: "fault", sequence: 3 },
    ];
    const resultPass = reduceRoleActivity("review", facetsPass, "quorum");
    expect(resultPass.activity).toBe("complete");

    // 3 workers: 1 complete, 2 fault -> quorum failed
    const facetsFail: RuntimeFacet[] = [
      { sourceId: "w1", branchId: makeBranchId("b1"), topologyRole: "review", activity: "complete", sequence: 1 },
      { sourceId: "w2", branchId: makeBranchId("b2"), topologyRole: "review", activity: "fault", sequence: 2 },
      { sourceId: "w3", branchId: makeBranchId("b3"), topologyRole: "review", activity: "fault", sequence: 3 },
    ];
    const resultFail = reduceRoleActivity("review", facetsFail, "quorum");
    expect(resultFail.activity).toBe("fault");
  });

  it("preserves latched fault state and provenance", () => {
    const dummySnapshot: TopologyRuntimeSnapshot = {
      hasTag: () => false,
      value: {},
      facets: [
        {
          sourceId: "agent-1",
          branchId: null,
          topologyRole: "plan",
          activity: "complete",
          sequence: 1,
        },
      ],
    };

    const input: RuntimeProjectionInput = {
      root: dummySnapshot,
      actors: [],
      latchedFault: {
        role: "execute",
        reason: "Domain schema violation in runtime",
      },
    };

    const projection = selectTopologyProjection(input);
    const executeNode = projection.nodes.find((n) => n.role === "execute");

    expect(executeNode?.activity).toBe("fault");
    expect(projection.systemState).toBe("fault");
    expect(executeNode?.provenance.details).toEqual(
      expect.arrayContaining([expect.stringContaining("Domain schema violation in runtime")])
    );
  });

  it("detects return traversals (e.g. verify -> plan) and produces returning edge state", () => {
    const facets: RuntimeFacet[] = [
      {
        sourceId: "agent",
        branchId: null,
        topologyRole: "verify",
        activity: "complete",
        sequence: 1,
      },
      {
        sourceId: "agent",
        branchId: null,
        topologyRole: "plan",
        activity: "executing",
        sequence: 2,
        reason: "Revising execution plan",
      },
    ];

    const projection = projectFacets(facets);
    const returnEdge = projection.edges.find((e) => e.state === "returning");

    expect(returnEdge).toBeDefined();
    expect(returnEdge?.from).toBe("node-verify");
    expect(returnEdge?.to).toBe("node-plan");
    expect(returnEdge?.attempt).toBe(2);
  });

  it("satisfies actor re-ordering stability invariant", () => {
    const actorA = {
      sourceId: "actor-alpha",
      snapshot: {
        hasTag: () => true,
        value: {},
        facets: [
          {
            sourceId: "actor-alpha",
            branchId: makeBranchId("b-alpha"),
            topologyRole: "context" as const,
            activity: "complete" as const,
            sequence: 1,
          },
        ],
      },
    };

    const actorB = {
      sourceId: "actor-beta",
      snapshot: {
        hasTag: () => true,
        value: {},
        facets: [
          {
            sourceId: "actor-beta",
            branchId: makeBranchId("b-beta"),
            topologyRole: "memory" as const,
            activity: "executing" as const,
            sequence: 2,
          },
        ],
      },
    };

    const root: TopologyRuntimeSnapshot = { hasTag: () => false, value: {} };

    const projection1 = selectTopologyProjection({ root, actors: [actorA, actorB] });
    const projection2 = selectTopologyProjection({ root, actors: [actorB, actorA] });

    expect(projection1.nodes).toEqual(projection2.nodes);
    expect(projection1.systemState).toEqual(projection2.systemState);
    expect(projection1.provenance).toEqual(projection2.provenance);
  });

  it("satisfies purity invariant: identical input produces identical output", () => {
    const input: RuntimeProjectionInput = {
      root: {
        hasTag: () => false,
        value: {},
        facets: [
          { sourceId: "core", branchId: null, topologyRole: "observe", activity: "complete", sequence: 1 },
          { sourceId: "core", branchId: null, topologyRole: "plan", activity: "complete", sequence: 2 },
          { sourceId: "core", branchId: null, topologyRole: "execute", activity: "executing", sequence: 3 },
        ],
      },
      actors: [],
    };

    const run1 = selectTopologyProjection(input);
    const run2 = selectTopologyProjection(input);

    expect(JSON.stringify(run1)).toBe(JSON.stringify(run2));
  });

  it("guarantees provenance completeness: every node and edge has valid causal provenance", () => {
    const facets: RuntimeFacet[] = [
      {
        sourceId: "vector-store-1",
        branchId: makeBranchId("branch-retrieval-1"),
        executionId: makeExecutionId("exec-99"),
        topologyRole: "context",
        activity: "complete",
        sequence: 1,
      },
    ];

    const projection = projectFacets(facets);
    const contextNode = projection.nodes.find((n) => n.role === "context");

    expect(contextNode?.provenance.sourceIds).toContain("vector-store-1");
    expect(contextNode?.provenance.branchIds).toContain("branch-retrieval-1");
    expect(contextNode?.provenance.executionIds).toContain("exec-99");
    expect(projection.provenance.sourceIds).toContain("vector-store-1");
  });
});
