import { describe, it, expect } from "vitest";
import { interpretNaturalLanguage, processCommandThroughBoundary } from "../command/pipeline";
import type { TopologyRuntimeContext } from "../types/domain";
import { makeEntityId } from "../types/domain";

describe("M4 — Command Boundary Pipeline", () => {
  const dummyContext: TopologyRuntimeContext = {
    workflows: [],
    activeWorkflowId: null,
    executionTrace: [],
    capabilities: [
      { capability: "cap:observation", scope: [makeEntityId("system-observer-stream")] },
      { capability: "cap:planning", scope: [makeEntityId("workflow-target-primary")] },
      { capability: "cap:fault_recovery", scope: [makeEntityId("fault-latch-recovery")] },
    ],
    commandState: { status: "idle" },
    systemState: "normal",
    latchedFault: null,
  };

  it("authorizes valid command when caller holds capability grant", () => {
    const candidate = interpretNaturalLanguage("plan the next workflow step");
    const result = processCommandThroughBoundary(candidate, dummyContext, dummyContext.capabilities);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.command.capability).toBe("cap:planning");
      expect(result.command.origin).toBe("user-language");
      expect(result.executionPlan).toEqual(["observe", "plan", "review"]);
    }
  });

  it("rejects command when caller lacks capability grant", () => {
    const candidate = interpretNaturalLanguage("execute parallel actor cluster");
    // Context does not have cap:execution
    const result = processCommandThroughBoundary(candidate, dummyContext, dummyContext.capabilities);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.failure.stage).toBe("authorization");
      expect(result.failure.code).toBe("ERR_UNAUTHORIZED_CAPABILITY");
    }
  });

  it("blocks execution command when runtime is in latched fault state (precondition failure)", () => {
    const faultedContext: TopologyRuntimeContext = {
      ...dummyContext,
      systemState: "fault",
      capabilities: [
        ...dummyContext.capabilities,
        { capability: "cap:execution", scope: [makeEntityId("actor-execution-nexus")] },
      ],
    };

    const candidate = interpretNaturalLanguage("run actor task");
    const result = processCommandThroughBoundary(candidate, faultedContext, faultedContext.capabilities);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.failure.stage).toBe("preconditions");
      expect(result.failure.code).toBe("ERR_PRECONDITION_FAILED");
    }
  });
});
