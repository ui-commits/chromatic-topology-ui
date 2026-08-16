import React from "react";
import type { SystemState } from "../../types/domain";
import "./activitySignal.css";

export interface ActivitySignalProps {
  systemState: SystemState;
  activeCount: number;
  totalNodes?: number;
}

export const ActivitySignal: React.FC<ActivitySignalProps> = ({
  systemState,
  activeCount,
  totalNodes = 8,
}) => {
  return (
    <div className="activity-status-bar protected-surface" aria-label="System telemetry bar">
      <div className="status-left">
        <div className={`activity-indicator status-${systemState}`} />
        <span className="system-status-text text-sans">
          STATUS: <strong>{systemState.toUpperCase()}</strong>
        </span>
      </div>

      {/* 1.5px Topological Telemetry Line (PSD Section 6.2 & 9.2 - Restrained telemetry pulse) */}
      <div className="telemetry-line-track">
        <div className={`telemetry-stream-pulse stream-${systemState}`} />
      </div>

      <div className="status-right text-sans">
        <span className="text-mono">CONCURRENCY: {activeCount}/{totalNodes}</span>
        <span className="topology-pill text-mono">TOPOLOGY: BOUNDED-8</span>
      </div>
    </div>
  );
};
