import React, { useState } from "react";
import type { SystemState } from "../../types/domain";
import { RenderGlyph } from "../../glyphs/GlyphRegistry";
import "./commandCore.css";

export interface CommandCoreProps {
  label: string;
  sublabel?: string;
  phase?: string;
  progress?: {
    current: number;
    total: number;
  };
  systemState: SystemState;
  onExecuteCommand: (prompt: string) => void;
  isExecuting?: boolean;
}

export const CommandCore: React.FC<CommandCoreProps> = ({
  label,
  sublabel = "TOPOLOGY READY",
  phase = "IDLE",
  progress,
  systemState,
  onExecuteCommand,
  isExecuting = false,
}) => {
  const [inputPrompt, setInputPrompt] = useState("");
  const [isInputExpanded, setIsInputExpanded] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim()) return;
    onExecuteCommand(inputPrompt.trim());
    setInputPrompt("");
    setIsInputExpanded(false);
  };

  const getStatusGlyph = () => {
    switch (systemState) {
      case "fault":
        return "fault";
      case "ai-active":
        return "reason";
      case "executing":
        return "execute";
      case "degraded":
        return "retry";
      default:
        return "query";
    }
  };

  return (
    <div className={`command-core-container protected-surface state-${systemState}`}>
      {/* Upper Status Tag & Phase */}
      <div className="command-core-header">
        <span className="phase-badge text-sans">{phase}</span>
        {progress && (
          <span className="progress-counter text-mono">
            {progress.current}/{progress.total}
          </span>
        )}
      </div>

      {/* Center Dynamic Signal / Label */}
      <div
        className="command-core-display"
        onClick={() => setIsInputExpanded(!isInputExpanded)}
        role="button"
        tabIndex={0}
        aria-label={`Command core: ${label}. Click to enter command`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            setIsInputExpanded(!isInputExpanded);
          }
        }}
      >
        <div className="glyph-icon-wrapper">
          <RenderGlyph glyphId={getStatusGlyph()} size={22} />
        </div>
        <div className="primary-label text-sans">{label}</div>
        <div className="sub-label">{sublabel}</div>
      </div>

      {/* Progress Track */}
      {progress && (
        <div className="command-progress-track">
          <div
            className="command-progress-fill"
            style={{ width: `${(progress.current / progress.total) * 100}%` }}
          />
        </div>
      )}

      {/* Natural Language Command Input Surface */}
      <form className={`command-input-form ${isInputExpanded ? "is-expanded" : ""}`} onSubmit={handleSubmit}>
        <div className="input-row">
          <input
            id="command-core-input"
            type="text"
            className="command-text-input text-sans"
            placeholder="Command topological agent..."
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            disabled={isExecuting}
          />
          <button
            type="submit"
            className="command-submit-btn protected-surface"
            disabled={isExecuting || !inputPrompt.trim()}
            aria-label="Dispatch validated command"
          >
            <RenderGlyph glyphId="execute" size={14} />
          </button>
        </div>
      </form>
    </div>
  );
};
