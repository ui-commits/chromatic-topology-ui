import React, { useState } from "react";
import type { TopologyNodeView, TopologyProjection } from "../../types/projection";
import type { ExecutionEvent } from "../../types/domain";
import { RenderGlyph } from "../../glyphs/GlyphRegistry";
import "./workspace.css";

export interface InspectionWorkspaceProps {
  selectedNode: TopologyNodeView | null;
  projection: TopologyProjection;
  executionEvents: readonly ExecutionEvent[];
  onClose: () => void;
  onTriggerDomainRecovery?: () => void;
  onSimulateFault?: (nodeId: string, role: string) => void;
}

export const InspectionWorkspace: React.FC<InspectionWorkspaceProps> = ({
  selectedNode,
  projection,
  executionEvents,
  onClose,
  onTriggerDomainRecovery,
  onSimulateFault,
}) => {
  const [activeTab, setActiveTab] = useState<"provenance" | "traces" | "actors" | "diagnostics">("provenance");

  if (!selectedNode) {
    return null;
  }

  const prov = selectedNode.provenance;
  const isFaulted = selectedNode.activity === "fault";

  return (
    <aside className="inspection-workspace-panel protected-surface-raised" aria-label="Inspection Workspace">
      {/* Workspace Header */}
      <div className="workspace-header">
        <div className="header-left">
          <div className={`node-badge node-state-${selectedNode.activity}`}>
            <RenderGlyph glyphId={selectedNode.glyphId} size={18} />
          </div>
          <div>
            <div className="workspace-title text-sans">{selectedNode.label}</div>
            <div className="workspace-subtitle text-sans">
              ROLE: {selectedNode.role.toUpperCase()} | STATE: {selectedNode.activity.toUpperCase()}
            </div>
          </div>
        </div>
        <button
          className="workspace-close-btn protected-surface"
          onClick={onClose}
          aria-label="Close inspection workspace and return node to ring"
        >
          ✕
        </button>
      </div>

      {/* Workspace Tabs */}
      <div className="workspace-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={activeTab === "provenance"}
          className={`tab-btn ${activeTab === "provenance" ? "is-active" : ""}`}
          onClick={() => setActiveTab("provenance")}
        >
          <RenderGlyph glyphId="reason" size={13} />
          <span>PROVENANCE</span>
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "traces"}
          className={`tab-btn ${activeTab === "traces" ? "is-active" : ""}`}
          onClick={() => setActiveTab("traces")}
        >
          <RenderGlyph glyphId="retrieve" size={13} />
          <span>TRACES</span>
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "actors"}
          className={`tab-btn ${activeTab === "actors" ? "is-active" : ""}`}
          onClick={() => setActiveTab("actors")}
        >
          <RenderGlyph glyphId="memory" size={13} />
          <span>ACTORS</span>
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "diagnostics"}
          className={`tab-btn ${activeTab === "diagnostics" ? "is-active" : ""}`}
          onClick={() => setActiveTab("diagnostics")}
        >
          <RenderGlyph glyphId="inspect" size={13} />
          <span>DIAGNOSTICS</span>
        </button>
      </div>

      {/* Workspace Content */}
      <div className="workspace-content">
        {/* TAB 1: Provenance / Explainability (PSD Section 38) */}
        {activeTab === "provenance" && (
          <div className="provenance-view">
            <div className="section-label">WHY AM I SEEING THIS?</div>
            <div className="provenance-card protected-surface">
              <div className="prov-row">
                <span className="prov-key">CAUSAL SOURCES:</span>
                <span className="prov-val text-mono">
                  {prov.sourceIds.length > 0 ? prov.sourceIds.join(", ") : "root-controller"}
                </span>
              </div>
              <div className="prov-row">
                <span className="prov-key">EXECUTION IDS:</span>
                <span className="prov-val text-mono">
                  {prov.executionIds.length > 0 ? prov.executionIds.join(", ") : "exec-root-stable"}
                </span>
              </div>
              <div className="prov-row">
                <span className="prov-key">BRANCH ROOTS:</span>
                <span className="prov-val text-mono">
                  {prov.branchIds.length > 0 ? prov.branchIds.join(", ") : "main-trunk"}
                </span>
              </div>
            </div>

            {prov.details && prov.details.length > 0 && (
              <div className="cause-breakdown">
                <div className="section-label">EVALUATION CAUSES</div>
                <div className="details-list">
                  {prov.details.map((d, i) => (
                    <div key={i} className="detail-item text-mono">
                      • {d}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Latched Fault Recovery Controls (PSD Section 18) */}
            {isFaulted && (
              <div className="fault-recovery-box protected-surface">
                <div className="fault-warning-text">
                  ⚠️ <strong>LATCHED DOMAIN FAULT</strong>
                  <p>Runtime faults cannot be erased by UI clicks. Recovery requires an authorized domain recovery transaction.</p>
                </div>
                {onTriggerDomainRecovery && (
                  <button
                    className="recovery-action-btn"
                    onClick={onTriggerDomainRecovery}
                  >
                    <RenderGlyph glyphId="recover" size={16} />
                    <span>TRIGGER DOMAIN RECOVERY</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Execution Traces */}
        {activeTab === "traces" && (
          <div className="traces-view">
            <div className="section-label">EXECUTION LOG & TRACES</div>
            <div className="traces-table-wrapper">
              <table className="traces-table text-mono">
                <thead>
                  <tr>
                    <th>TIME</th>
                    <th>EXEC ID</th>
                    <th>KIND</th>
                    <th>ATTEMPT</th>
                  </tr>
                </thead>
                <tbody>
                  {executionEvents.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty-traces">No active execution events in buffer</td>
                    </tr>
                  ) : (
                    executionEvents.map((e, idx) => (
                      <tr key={idx} className={`trace-row trace-${e.kind}`}>
                        <td>{new Date(e.timestamp).toISOString().slice(14, 19)}</td>
                        <td>{e.executionId}</td>
                        <td><span className={`kind-pill kind-${e.kind}`}>{e.kind}</span></td>
                        <td>#{e.attempt}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Actors */}
        {activeTab === "actors" && (
          <div className="actors-view">
            <div className="section-label">ACTIVE PROJECTION ACTORS</div>
            <div className="actors-grid">
              {projection.nodes.map((n) => (
                <div key={n.id} className={`actor-card protected-surface ${n.id === selectedNode.id ? "is-target" : ""}`}>
                  <div className="actor-card-header">
                    <RenderGlyph glyphId={n.glyphId} size={14} />
                    <span className="actor-name text-sans">{n.label}</span>
                  </div>
                  <div className="actor-activity text-sans">
                    STATUS: <span className={`state-text-${n.activity}`}>{n.activity.toUpperCase()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Diagnostics */}
        {activeTab === "diagnostics" && (
          <div className="diagnostics-view">
            <div className="section-label">TOPOLOGY INVARIANTS & TELEMETRY</div>
            <div className="diagnostics-card protected-surface text-mono">
              <div className="diag-item">
                <span>TOTAL NODES:</span>
                <span>{projection.nodes.length} / 8 (BOUNDED)</span>
              </div>
              <div className="diag-item">
                <span>TOPOLOGY EDGES:</span>
                <span>{projection.edges.length}</span>
              </div>
              <div className="diag-item">
                <span>SYSTEM STATE:</span>
                <span>{projection.systemState.toUpperCase()}</span>
              </div>
              <div className="diag-item">
                <span>TRANSFORM AUTHORITY:</span>
                <span>MOTIONVALUES (DETACHED)</span>
              </div>
            </div>

            <div className="fault-simulation-controls">
              <div className="section-label">INJECT FAULT EXPERIMENT</div>
              <button
                className="fault-inject-btn"
                onClick={() => onSimulateFault?.(selectedNode.id, selectedNode.role)}
              >
                <RenderGlyph glyphId="fault" size={14} />
                <span>SIMULATE FAULT ON {selectedNode.label}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
