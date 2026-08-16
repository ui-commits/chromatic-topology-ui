import { useState, useEffect, useRef } from "react";
import { DomainRuntime } from "./runtime/DomainRuntime";
import type { TopologyProjection } from "./types/projection";
import type { TopologyRuntimeContext, TopologyRole } from "./types/domain";
import { EnvironmentCanvas } from "./components/Environment/EnvironmentCanvas";
import { TopologyRing } from "./components/TopologyRing/TopologyRing";
import { InspectionWorkspace } from "./components/InspectionWorkspace/InspectionWorkspace";
import { ActivitySignal } from "./components/ActivitySignal/ActivitySignal";
import { ScenarioRunner } from "./components/ScenarioRunner/ScenarioRunner";
import { interpretNaturalLanguage, processCommandThroughBoundary } from "./command/pipeline";
import { RenderGlyph } from "./glyphs/GlyphRegistry";
import "./styles/tokens.css";
import "./App.css";

export function App() {
  const runtimeRef = useRef<DomainRuntime | null>(null);
  if (!runtimeRef.current) {
    runtimeRef.current = new DomainRuntime();
  }

  const [context, setContext] = useState<TopologyRuntimeContext>(runtimeRef.current.getContext());
  const [projection, setProjection] = useState<TopologyProjection>(runtimeRef.current.getProjection());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [commandNotification, setCommandNotification] = useState<string | null>(null);
  const [isScenarioOpen, setIsScenarioOpen] = useState<boolean>(false);

  // Subscribe to domain runtime events
  useEffect(() => {
    if (!runtimeRef.current) return;
    const unsubscribe = runtimeRef.current.subscribe((newContext, newProjection) => {
      setContext(newContext);
      setProjection(newProjection);
    });
    return unsubscribe;
  }, []);

  // Selected node view object
  const selectedNode = projection.nodes.find((n) => n.id === selectedNodeId) || null;

  // Handle Natural Language Command Execution through 5-stage Boundary Pipeline (PSD Section 10 & 17)
  const handleExecuteCommand = (prompt: string) => {
    if (!runtimeRef.current) return;
    setIsExecuting(true);
    const candidate = interpretNaturalLanguage(prompt);
    const result = processCommandThroughBoundary(candidate, context, context.capabilities);

    if (!result.success) {
      setCommandNotification(`Rejected [${result.failure.stage}]: ${result.failure.message}`);
      setIsExecuting(false);
      setTimeout(() => setCommandNotification(null), 4000);
      return;
    }

    setCommandNotification(`Authorized: ${result.command.capability} → Executing pipeline`);

    // Materialize execution path across topology nodes
    const route = result.executionPlan;
    let step = 0;

    const interval = setInterval(() => {
      if (!runtimeRef.current) {
        clearInterval(interval);
        return;
      }
      if (step < route.length) {
        const role = route[step] as TopologyRole;
        runtimeRef.current.setRoleActivity(role, "executing");
        if (step > 0) {
          const prevRole = route[step - 1] as TopologyRole;
          runtimeRef.current.setRoleActivity(prevRole, "complete");
        }
        step++;
      } else {
        clearInterval(interval);
        const lastRole = route[route.length - 1] as TopologyRole;
        runtimeRef.current.setRoleActivity(lastRole, "complete");
        setIsExecuting(false);
        setTimeout(() => setCommandNotification(null), 3000);
      }
    }, 600);
  };

  const handleSimulateFault = (nodeId: string, role: string) => {
    runtimeRef.current?.latchFault(
      role as TopologyRole,
      `Simulated actor timeout on ${nodeId}`
    );
  };

  const handleTriggerDomainRecovery = () => {
    runtimeRef.current?.triggerDomainRecovery();
  };

  return (
    <div className="app-viewport">
      {/* 3-Layer Environmental Canvas (PSD Section 4.4 & 25) */}
      <EnvironmentCanvas systemState={projection.systemState} />

      {/* Top Application Header / Protected Surface */}
      <header className="app-header protected-surface" role="banner">
        {/* Brand and M2 Acceptance Trigger (Top-Left) */}
        <button
          className="brand-button"
          onClick={() => setIsScenarioOpen(!isScenarioOpen)}
          aria-expanded={isScenarioOpen}
          aria-label="Toggle M2 Acceptance Controller"
        >
          <RenderGlyph glyphId="observe" size={16} />
          <span className="brand-name text-sans">PACIFIC SYSTEMS DESIGN</span>
          <span className="version-tag text-sans">CHROMATIC TOPOLOGY v1.0</span>
          <span className={`m2-badge text-sans ${isScenarioOpen ? "is-active" : ""}`}>
            M2 CONTROLLER {isScenarioOpen ? "▲" : "▼"}
          </span>
        </button>

        <div className="header-actions">
          {commandNotification && (
            <div className="command-notification text-sans">
              {commandNotification}
            </div>
          )}
          <div className="system-state-badge text-sans">
            <span className={`state-dot state-${projection.systemState}`} />
            {projection.systemState.toUpperCase()}
          </div>
        </div>
      </header>

      {/* M2 15-Step Acceptance Scenario Controller Dropdown (Top-Left Docked) */}
      {runtimeRef.current && (
        <ScenarioRunner
          runtime={runtimeRef.current}
          projection={projection}
          selectedNodeId={selectedNodeId}
          onSelectNode={(n) => setSelectedNodeId(n ? n.id : null)}
          isOpen={isScenarioOpen}
          onClose={() => setIsScenarioOpen(false)}
        />
      )}

      {/* Primary Radial Topology Control Plane (Center Stage) */}
      <div className="main-stage">
        <TopologyRing
          projection={projection}
          selectedNodeId={selectedNodeId}
          onSelectNode={(n) => setSelectedNodeId(n ? n.id : null)}
          onExecuteCommand={handleExecuteCommand}
          isExecuting={isExecuting}
        />
      </div>

      {/* Dense Inspection Workspace (Summoned on Node Selection) */}
      <InspectionWorkspace
        selectedNode={selectedNode}
        projection={projection}
        executionEvents={context.executionTrace}
        onClose={() => setSelectedNodeId(null)}
        onTriggerDomainRecovery={handleTriggerDomainRecovery}
        onSimulateFault={handleSimulateFault}
      />

      {/* Ambient Activity Rhythm Signal (Footer Bar) */}
      <ActivitySignal
        systemState={projection.systemState}
        activeCount={projection.nodes.filter((n) => n.activity !== "idle").length}
        totalNodes={projection.nodes.length}
      />
    </div>
  );
}

export default App;
