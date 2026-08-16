import type {
  TopologyNodeId,
  EdgeId,
  ExecutionId,
  BranchId,
  TopologyRole,
  FacetActivity,
  SystemState,
  EdgeState,
  FailurePolicy,
} from "./domain";

export interface ProjectionProvenance {
  sourceIds: readonly string[];
  executionIds: readonly ExecutionId[];
  /**
   * Root/non-branch execution is represented by omission.
   * `null` is not stored as a branch identifier.
   */
  branchIds: readonly BranchId[];
  details?: readonly string[];
}

export interface TopologyNodeView {
  id: TopologyNodeId;
  role: TopologyRole;
  label: string;
  glyphId: string;
  activity: FacetActivity;
  provenance: ProjectionProvenance;
}

export interface TopologyEdgeView {
  id: EdgeId;
  from: TopologyNodeId;
  to: TopologyNodeId;
  state: EdgeState;
  executionId: ExecutionId;
  branchId: BranchId | null;
  attempt: number;
  sequence: number;
  provenance: ProjectionProvenance;
}

export interface TopologyProjection {
  nodes: readonly TopologyNodeView[];
  edges: readonly TopologyEdgeView[];
  activeNodeId: TopologyNodeId | null;
  focusedNodeId: TopologyNodeId | null;
  executionPath: readonly TopologyNodeId[];
  systemState: SystemState;
  commandCore: {
    label: string;
    sublabel?: string;
    phase?: string;
    progress?: {
      current: number;
      total: number;
    };
  };
  /**
   * Union-level provenance for the complete visible projection.
   * Node/edge provenance remains authoritative for individual elements.
   */
  provenance: ProjectionProvenance;
}

export interface RuntimeFacet {
  sourceId: string;
  branchId: BranchId | null;
  executionId?: ExecutionId;
  topologyRole: TopologyRole;
  activity: FacetActivity;
  sequence: number;
  attempt?: number;
  reason?: string;
}

export interface ProjectionGroup {
  role: TopologyRole;
  failurePolicy: FailurePolicy;
}

export interface TopologyRuntimeSnapshot {
  hasTag(tag: string): boolean;
  /**
   * Opaque to the projection layer.
   * Included only for diagnostics or runtime adapter use.
   */
  value: unknown;
  facets?: readonly RuntimeFacet[];
  trace?: readonly {
    executionId: ExecutionId;
    branchId: BranchId | null;
    attempt: number;
    timestamp: number;
    kind: "started" | "completed" | "failed" | "retried";
  }[];
}

export interface ActorProjectionSnapshot {
  sourceId: string;
  snapshot: TopologyRuntimeSnapshot;
}

export interface RuntimeProjectionInput {
  root: TopologyRuntimeSnapshot;
  actors: readonly ActorProjectionSnapshot[];
  activeRole?: TopologyRole | null;
  focusedRole?: TopologyRole | null;
  latchedFault?: {
    role: TopologyRole;
    reason: string;
  } | null;
  groups?: readonly ProjectionGroup[];
}
