import type {
  TopologyRuntimeContext,
  WorkflowState,
  ExecutionEvent,
  TopologyRole,
} from "../types/domain";
import {
  makeTopologyNodeId,
  makeExecutionId,
  makeEntityId,
} from "../types/domain";
import type { RuntimeFacet, TopologyProjection } from "../types/projection";
import { selectTopologyProjection } from "../projection/reducer";

export class DomainRuntime {
  private context: TopologyRuntimeContext;
  private listeners: Set<(context: TopologyRuntimeContext, projection: TopologyProjection) => void> = new Set();

  constructor() {
    this.context = {
      workflows: [
        { id: "wf-main", name: "Agent Loop Core", status: "idle", role: "observe" },
      ],
      activeWorkflowId: "wf-main",
      executionTrace: [],
      capabilities: [
        { capability: "cap:observation", scope: [makeEntityId("system-observer-stream")] },
        { capability: "cap:planning", scope: [makeEntityId("workflow-target-primary")] },
        { capability: "cap:execution", scope: [makeEntityId("actor-execution-nexus")] },
        { capability: "cap:verification", scope: [makeEntityId("verification-oracle")] },
        { capability: "cap:fault_recovery", scope: [makeEntityId("fault-latch-recovery")] },
      ],
      commandState: { status: "idle" },
      systemState: "normal",
      latchedFault: null,
    };
  }

  public getContext(): TopologyRuntimeContext {
    return this.context;
  }

  public subscribe(listener: (context: TopologyRuntimeContext, projection: TopologyProjection) => void): () => void {
    this.listeners.add(listener);
    listener(this.context, this.getProjection());
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const proj = this.getProjection();
    this.listeners.forEach((l) => l(this.context, proj));
  }

  public getProjection(): TopologyProjection {
    const facets: RuntimeFacet[] = [];

    // Map workflows to facets
    this.context.workflows.forEach((wf, idx) => {
      facets.push({
        sourceId: wf.id,
        branchId: null,
        topologyRole: wf.role,
        activity: wf.status,
        sequence: idx + 1,
      });
    });

    return selectTopologyProjection({
      root: {
        hasTag: () => true,
        value: this.context.activeWorkflowId,
        facets,
      },
      actors: [],
      latchedFault: this.context.latchedFault
        ? {
            role: this.context.latchedFault.role,
            reason: this.context.latchedFault.reason,
          }
        : null,
    });
  }

  /**
   * Set workflow active state on a specific topology role.
   */
  public setRoleActivity(role: TopologyRole, status: WorkflowState["status"]) {
    const existing = this.context.workflows.find((w) => w.role === role);
    let updatedWorkflows: WorkflowState[];

    if (existing) {
      updatedWorkflows = this.context.workflows.map((w) =>
        w.role === role ? { ...w, status } : w
      );
    } else {
      updatedWorkflows = [
        ...this.context.workflows,
        { id: `wf-${role}`, name: `Workflow ${role}`, status, role },
      ];
    }

    const newEvent: ExecutionEvent = {
      executionId: makeExecutionId(`exec-${Date.now()}`),
      branchId: null,
      attempt: 1,
      timestamp: Date.now(),
      kind: status === "fault" ? "failed" : status === "complete" ? "completed" : "started",
      role,
    };

    this.context = {
      ...this.context,
      workflows: updatedWorkflows,
      executionTrace: [newEvent, ...this.context.executionTrace.slice(0, 49)],
    };

    this.notify();
  }

  /**
   * Simulate a latched runtime fault (PSD Section 18).
   */
  public latchFault(role: TopologyRole, reason: string) {
    const nodeId = makeTopologyNodeId(`node-${role}`);
    this.context = {
      ...this.context,
      systemState: "fault",
      latchedFault: {
        nodeId,
        role,
        reason,
        timestamp: Date.now(),
        recovered: false,
      },
      executionTrace: [
        {
          executionId: makeExecutionId(`exec-fault-${Date.now()}`),
          branchId: null,
          attempt: 1,
          timestamp: Date.now(),
          kind: "failed",
          role,
          details: reason,
        },
        ...this.context.executionTrace,
      ],
    };
    this.notify();
  }

  /**
   * Explicit domain recovery transition (PSD Section 18).
   */
  public triggerDomainRecovery() {
    if (!this.context.latchedFault) return;

    const recoveredRole = this.context.latchedFault.role;
    this.context = {
      ...this.context,
      systemState: "normal",
      latchedFault: null,
      workflows: this.context.workflows.map((w) =>
        w.role === recoveredRole ? { ...w, status: "idle" } : w
      ),
      executionTrace: [
        {
          executionId: makeExecutionId(`exec-recovery-${Date.now()}`),
          branchId: null,
          attempt: 1,
          timestamp: Date.now(),
          kind: "completed",
          role: recoveredRole,
          details: "Domain fault recovered via reconciliation",
        },
        ...this.context.executionTrace,
      ],
    };
    this.notify();
  }

  /**
   * Reset runtime to clean baseline.
   */
  public resetToRest() {
    this.context = {
      workflows: [
        { id: "wf-observe", name: "Observer", status: "idle", role: "observe" },
      ],
      activeWorkflowId: "wf-observe",
      executionTrace: [],
      capabilities: this.context.capabilities,
      commandState: { status: "idle" },
      systemState: "normal",
      latchedFault: null,
    };
    this.notify();
  }
}
