import React, { useState, useEffect } from "react";
import { DomainRuntime } from "../../runtime/DomainRuntime";
import type { TopologyProjection, TopologyNodeView } from "../../types/projection";
import { RenderGlyph } from "../../glyphs/GlyphRegistry";
import "./scenarioRunner.css";

export interface ScenarioRunnerProps {
  runtime: DomainRuntime;
  projection: TopologyProjection;
  selectedNodeId: string | null;
  onSelectNode: (node: TopologyNodeView | null) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const M2_STEPS = [
  "1. Boot establishes stable 8-node topology",
  "2. Keyboard focus moves to PLAN",
  "3. PLAN is activated",
  "4. PLAN detaches with preserved identity",
  "5. Workspace enters",
  "6. Remaining ring nodes redistribute",
  "7. PLAN retains attached edge to topology",
  "8. Runtime transitions PLAN → EXECUTE",
  "9. Corresponding edge activates from runtime",
  "10. Runtime returns EXECUTE → PLAN",
  "11. Return traversal is visually distinct",
  "12. Simulated runtime fault occurs",
  "13. Fault remains latched while navigating",
  "14. Explicit domain recovery resolves fault",
  "15. Ring returns to stable rest topology",
];

export const ScenarioRunner: React.FC<ScenarioRunnerProps> = ({
  runtime,
  projection,
  onSelectNode,
  isOpen,
  onClose,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const executeStep = (step: number) => {
    setCurrentStep(step);
    const planNode = projection.nodes.find((n) => n.role === "plan");
    const execNode = projection.nodes.find((n) => n.role === "execute");
    const observeNode = projection.nodes.find((n) => n.role === "observe");

    switch (step) {
      case 1:
        // 1. Boot establishes stable 8-node topology
        runtime.resetToRest();
        onSelectNode(null);
        break;
      case 2:
        // 2. Keyboard focus moves to PLAN
        if (planNode) {
          const btn = document.getElementById(`node-btn-${planNode.id}`);
          btn?.focus();
        }
        break;
      case 3:
        // 3. PLAN is activated (waiting state at rest)
        runtime.resetToRest();
        onSelectNode(null);
        runtime.setRoleActivity("plan", "waiting");
        break;
      case 4:
        // 4. PLAN detaches with preserved identity (MotionValue handoff begins)
        if (planNode) {
          onSelectNode(planNode);
          runtime.setRoleActivity("plan", "executing");
        }
        break;
      case 5:
        // 5. Workspace enters (inspection workspace side panel materializes)
        if (planNode) {
          onSelectNode(planNode);
        }
        break;
      case 6:
        // 6. Remaining ring nodes redistribute (7 remaining nodes spread evenly across ring orbit)
        if (planNode) {
          onSelectNode(planNode);
        }
        break;
      case 7:
        // 7. PLAN retains attached edge connection to topology
        if (planNode) {
          onSelectNode(planNode);
          runtime.setRoleActivity("plan", "executing");
        }
        break;
      case 8:
        // 8. Runtime transitions PLAN → EXECUTE
        runtime.setRoleActivity("plan", "complete");
        runtime.setRoleActivity("execute", "executing");
        break;
      case 9:
        // 9. Corresponding edge activates from runtime state
        if (execNode) onSelectNode(execNode);
        break;
      case 10:
        // 10. Runtime returns EXECUTE → PLAN
        runtime.setRoleActivity("execute", "complete");
        runtime.setRoleActivity("plan", "executing");
        break;
      case 11:
        // 11. Return traversal is visually distinct (amber dashed reverse path)
        if (planNode) onSelectNode(planNode);
        break;
      case 12:
        // 12. Simulated runtime fault occurs
        runtime.latchFault("execute", "Worker timeout in model dispatch");
        break;
      case 13:
        // 13. Fault remains latched while navigating
        if (observeNode) {
          onSelectNode(observeNode);
        }
        break;
      case 14:
        // 14. Explicit domain recovery resolves fault
        runtime.triggerDomainRecovery();
        break;
      case 15:
        // 15. Ring returns to stable rest topology
        onSelectNode(null);
        runtime.resetToRest();
        break;
      default:
        break;
    }
  };

  // Auto-play interval
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (isPlaying) {
      timer = setTimeout(() => {
        if (currentStep < 15) {
          executeStep(currentStep + 1);
        } else {
          setIsPlaying(false);
        }
      }, 1600);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStep]);

  const handleTogglePlay = () => {
    if (!isPlaying) {
      if (currentStep >= 15) {
        executeStep(1);
      } else {
        executeStep(currentStep === 0 ? 1 : currentStep);
      }
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  };

  const handleNextStep = () => {
    if (currentStep < 15) {
      executeStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      executeStep(currentStep - 1);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    executeStep(1);
    setCurrentStep(0);
  };

  if (!isOpen) return null;

  return (
    <div className="scenario-runner-panel protected-surface-raised" aria-label="M2 Acceptance Scenario Controller">
      <div className="scenario-header">
        <div className="header-left">
          <RenderGlyph glyphId="reason" size={14} />
          <span className="scenario-title text-sans">M2 ACCEPTANCE CONTROLLER</span>
        </div>
        <div className="header-right text-mono">
          <span className="step-counter">
            STEP {currentStep}/15
          </span>
          <button className="scenario-close-btn protected-surface" onClick={onClose} aria-label="Close controller">
            ✕
          </button>
        </div>
      </div>

      <div className="scenario-body">
        <div className="current-step-banner text-sans">
          {currentStep === 0 ? "Ready to run 15-step topological continuity scenario" : M2_STEPS[currentStep - 1]}
        </div>

        <div className="scenario-controls text-sans">
          <button
            className="scenario-btn protected-surface"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "Pause scenario" : "Auto-play scenario"}
          >
            <RenderGlyph glyphId={isPlaying ? "yield" : "execute"} size={13} />
            <span>{isPlaying ? "PAUSE" : "AUTO-PLAY"}</span>
          </button>
          <button
            className="scenario-btn protected-surface"
            onClick={handlePrevStep}
            disabled={currentStep <= 1 || isPlaying}
          >
            <span>PREV</span>
          </button>
          <button
            className="scenario-btn protected-surface"
            onClick={handleNextStep}
            disabled={currentStep >= 15 || isPlaying}
          >
            <span>NEXT</span>
          </button>
          <button
            className="scenario-btn protected-surface"
            onClick={handleReset}
            disabled={isPlaying}
          >
            <RenderGlyph glyphId="recover" size={13} />
            <span>RESET</span>
          </button>
        </div>

        <div className="steps-list text-sans">
          {M2_STEPS.map((desc, idx) => {
            const stepNum = idx + 1;
            return (
              <div
                key={stepNum}
                className={`step-item ${currentStep === stepNum ? "is-current" : currentStep > stepNum ? "is-passed" : ""}`}
                onClick={() => {
                  setIsPlaying(false);
                  executeStep(stepNum);
                }}
              >
                <span className="step-num text-mono">{stepNum < 10 ? `0${stepNum}` : stepNum}</span>
                <span className="step-desc">{desc.replace(/^\d+\.\s*/, "")}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
