export type Brand<T, B extends string> = T & {
  readonly __brand: B;
};

export type TopologyNodeId = Brand<string, "TopologyNodeId">;
export type EdgeId = Brand<string, "EdgeId">;
export type ExecutionId = Brand<string, "ExecutionId">;
export type BranchId = Brand<string, "BranchId">;
export type EntityId = Brand<string, "EntityId">;

export function makeTopologyNodeId(id: string): TopologyNodeId {
  return id as TopologyNodeId;
}
export function makeEdgeId(id: string): EdgeId {
  return id as EdgeId;
}
export function makeExecutionId(id: string): ExecutionId {
  return id as ExecutionId;
}
export function makeBranchId(id: string): BranchId {
  return id as BranchId;
}
export function makeEntityId(id: string): EntityId {
  return id as EntityId;
}

export type SystemState =
  | "normal"
  | "ai-active"
  | "executing"
  | "degraded"
  | "fault";

export type EdgeState =
  | "idle"
  | "traversed"
  | "active"
  | "returning"
  | "blocked"
  | "fault";

export type FacetActivity =
  | "idle"
  | "waiting"
  | "executing"
  | "complete"
  | "fault";

export type FailurePolicy =
  | "fail-fast"
  | "degrade-on-partial"
  | "quorum"
  | "best-effort";

export type TopologyRole =
  | "observe"
  | "context"
  | "plan"
  | "execute"
  | "review"
  | "verify"
  | "yield"
  | "memory";

export const CANONICAL_TOPOLOGY_ROLES: readonly TopologyRole[] = [
  "observe",
  "plan",
  "execute",
  "review",
  "verify",
  "yield",
  "memory",
  "context",
] as const;

export type Capability = string;

export interface CapabilityGrant {
  capability: Capability;
  scope: readonly EntityId[];
}

export interface WorkflowState {
  id: string;
  name: string;
  status: FacetActivity;
  role: TopologyRole;
  metadata?: Record<string, unknown>;
}

export interface ExecutionEvent {
  executionId: ExecutionId;
  branchId: BranchId | null;
  attempt: number;
  timestamp: number;
  kind: "started" | "completed" | "failed" | "retried";
  sourceId?: string;
  role?: TopologyRole;
  details?: string;
}

export interface AcceptedCommand {
  commandId: string;
  capability: Capability;
  targetIds: readonly EntityId[];
  issuedAt: number;
  origin: "user-language" | "ui" | "system";
  metadata?: Record<string, unknown>;
}

export type CommandState =
  | { status: "idle" }
  | { status: "interpreting"; prompt: string }
  | { status: "awaiting-authorization"; candidate: AcceptedCommand }
  | { status: "accepted"; command: AcceptedCommand }
  | { status: "rejected"; reason: string };

export interface TopologyRuntimeContext {
  workflows: readonly WorkflowState[];
  activeWorkflowId: string | null;
  executionTrace: readonly ExecutionEvent[];
  capabilities: readonly CapabilityGrant[];
  commandState: CommandState;
  systemState: SystemState;
  latchedFault: {
    nodeId: TopologyNodeId;
    role: TopologyRole;
    reason: string;
    timestamp: number;
    recovered: boolean;
  } | null;
}
