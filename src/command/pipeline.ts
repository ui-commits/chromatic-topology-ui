import type {
  AcceptedCommand,
  CapabilityGrant,
  TopologyRuntimeContext,
} from "../types/domain";
import {
  makeEntityId,
} from "../types/domain";
import type {
  CommandParseResult,
  CommandPipelineResult,
} from "../types/command";

/**
 * Natural language intent parser simulator (interprets intent into candidate structure).
 */
export function interpretNaturalLanguage(prompt: string): CommandParseResult {
  const lower = prompt.toLowerCase();

  if (lower.includes("plan") || lower.includes("analyze") || lower.includes("decompose")) {
    return {
      raw: prompt,
      intent: "domain:plan_workflow",
      capability: "cap:planning",
      targetIds: [makeEntityId("workflow-target-primary")],
      parameters: { prompt },
      confidence: 0.95,
    };
  }

  if (lower.includes("execute") || lower.includes("run") || lower.includes("dispatch")) {
    return {
      raw: prompt,
      intent: "domain:execute_actor",
      capability: "cap:execution",
      targetIds: [makeEntityId("actor-execution-nexus")],
      parameters: { mode: "parallel" },
      confidence: 0.92,
    };
  }

  if (lower.includes("recover") || lower.includes("clear") || lower.includes("heal")) {
    return {
      raw: prompt,
      intent: "domain:recover_fault",
      capability: "cap:fault_recovery",
      targetIds: [makeEntityId("fault-latch-recovery")],
      parameters: { strategy: "domain-reconciliation" },
      confidence: 0.98,
    };
  }

  if (lower.includes("verify") || lower.includes("test") || lower.includes("check")) {
    return {
      raw: prompt,
      intent: "domain:verify_results",
      capability: "cap:verification",
      targetIds: [makeEntityId("verification-oracle")],
      parameters: { criteria: "strict-consensus" },
      confidence: 0.91,
    };
  }

  // Default query intent
  return {
    raw: prompt,
    intent: "domain:observe_query",
    capability: "cap:observation",
    targetIds: [makeEntityId("system-observer-stream")],
    parameters: { query: prompt },
    confidence: 0.88,
  };
}

/**
 * Validates and materializes untrusted natural language command through 5 security boundaries.
 * Conforms to PSD section 10 & 17.
 */
export function processCommandThroughBoundary(
  candidate: CommandParseResult,
  runtimeContext: TopologyRuntimeContext,
  availableGrants: readonly CapabilityGrant[]
): CommandPipelineResult {
  // Stage 1: Schema Validation
  if (!candidate.intent || !candidate.capability || candidate.targetIds.length === 0) {
    return {
      success: false,
      failure: {
        stage: "schema",
        code: "ERR_SCHEMA_INVALID",
        message: "Candidate command failed structural schema validation.",
      },
    };
  }

  // Stage 2: Semantic Resolution (confirm target entities exist or are resolvable)
  const validEntityPrefixes = ["workflow", "actor", "fault", "verification", "system"];
  const allTargetsValid = candidate.targetIds.every((id) =>
    validEntityPrefixes.some((prefix) => id.startsWith(prefix))
  );

  if (!allTargetsValid) {
    return {
      success: false,
      failure: {
        stage: "semantic",
        code: "ERR_UNRESOLVED_ENTITY",
        message: "Candidate references target entities that do not exist in current scope.",
      },
    };
  }

  // Stage 3: Capability Authorization
  const hasGrant = availableGrants.some((g) => g.capability === candidate.capability);
  if (!hasGrant) {
    return {
      success: false,
      failure: {
        stage: "authorization",
        code: "ERR_UNAUTHORIZED_CAPABILITY",
        message: `Current principal does not hold capability '${candidate.capability}'.`,
      },
    };
  }

  // Stage 4: Precondition Check
  if (candidate.capability === "cap:execution" && runtimeContext.systemState === "fault") {
    return {
      success: false,
      failure: {
        stage: "preconditions",
        code: "ERR_PRECONDITION_FAILED",
        message: "Cannot dispatch execution while runtime fault is latched. Recovery required first.",
      },
    };
  }

  // Stage 5: Command Materialization (Deterministic runtime event)
  const acceptedCommand: AcceptedCommand = {
    commandId: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    capability: candidate.capability,
    targetIds: candidate.targetIds,
    issuedAt: Date.now(),
    origin: "user-language",
    metadata: candidate.parameters,
  };

  // Derive execution plan topology route
  let executionPlan: string[] = ["observe", "plan", "execute", "review", "verify"];
  if (candidate.capability === "cap:planning") {
    executionPlan = ["observe", "plan", "review"];
  } else if (candidate.capability === "cap:fault_recovery") {
    executionPlan = ["observe", "verify", "yield"];
  }

  return {
    success: true,
    command: acceptedCommand,
    executionPlan,
  };
}
