import React, { useState, useEffect, useRef, useCallback } from "react";
import { motionValue, useMotionValue, animate } from "framer-motion";
import type { MotionValue } from "framer-motion";
import type { TopologyProjection, TopologyNodeView } from "../../types/projection";
import { CANONICAL_TOPOLOGY_ORDER } from "../../projection/reducer";
import { TopologyNode } from "./TopologyNode";
import { ContinuousEdge } from "./ContinuousEdge";
import { CommandCore } from "../CommandCore/CommandCore";
import "./topology.css";

export interface TopologyRingProps {
  projection: TopologyProjection;
  selectedNodeId: string | null;
  onSelectNode: (node: TopologyNodeView | null) => void;
  onExecuteCommand: (prompt: string) => void;
  isExecuting?: boolean;
}

export const TopologyRing: React.FC<TopologyRingProps> = ({
  projection,
  selectedNodeId,
  onSelectNode,
  onExecuteCommand,
  isExecuting = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  // MotionValues for the detached node (PSD Section 20 & 21)
  const detachedX = useMotionValue(0);
  const detachedY = useMotionValue(0);

  const ringRadius = 200;
  const originalCount = projection.nodes.length || 8;

  // Map of MotionValues per role for continuous edge routing (initialized safely without conditional hooks)
  const nodeMotionCoords = useRef<Record<string, { x: MotionValue<number>; y: MotionValue<number> }>>({});

  if (Object.keys(nodeMotionCoords.current).length === 0) {
    for (let i = 0; i < CANONICAL_TOPOLOGY_ORDER.length; i++) {
      const role = CANONICAL_TOPOLOGY_ORDER[i];
      const angle = (i * (360 / 8) - 90) * (Math.PI / 180);
      const px = Math.cos(angle) * ringRadius + 260;
      const py = Math.sin(angle) * ringRadius + 260;

      nodeMotionCoords.current[role] = {
        x: motionValue(px),
        y: motionValue(py),
      };
    }
  }

  // Handle Transform Authority Handoff on selection (PSD Section 20) & Node Redistribution (Step 6)
  useEffect(() => {
    if (!selectedNodeId) {
      // Returned to ring rest: reset all 8 nodes to stable positions
      for (let i = 0; i < CANONICAL_TOPOLOGY_ORDER.length; i++) {
        const role = CANONICAL_TOPOLOGY_ORDER[i];
        const angle = (i * (360 / 8) - 90) * (Math.PI / 180);
        const px = Math.cos(angle) * ringRadius + 260;
        const py = Math.sin(angle) * ringRadius + 260;
        const coords = nodeMotionCoords.current[role];
        if (coords) {
          animate(coords.x, px, { duration: 0.35, ease: [0.16, 1, 0.3, 1] });
          animate(coords.y, py, { duration: 0.35, ease: [0.16, 1, 0.3, 1] });
        }
      }
      return;
    }

    const selectedIndex = projection.nodes.findIndex((n) => n.id === selectedNodeId);
    if (selectedIndex !== -1) {
      const selectedRole = projection.nodes[selectedIndex].role;
      const initialAngle = (selectedIndex * (360 / originalCount) - 90) * (Math.PI / 180);
      const startX = Math.cos(initialAngle) * ringRadius + 260;
      const startY = Math.sin(initialAngle) * ringRadius + 260;

      // 1. Seed explicit MotionValues at current node coordinate
      detachedX.set(startX);
      detachedY.set(startY);

      // Target coordinate towards inspection workspace (top right)
      const targetX = 470;
      const targetY = 130;

      // 2. Animate detached node
      animate(detachedX, targetX, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });
      animate(detachedY, targetY, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });

      const selectedCoords = nodeMotionCoords.current[selectedRole];
      if (selectedCoords) {
        animate(selectedCoords.x, targetX, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });
        animate(selectedCoords.y, targetY, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });
      }

      // 3. Redistribute remaining 7 nodes around the ring orbit (PSD Step 6)
      const remainingNodes = projection.nodes.filter((n) => n.id !== selectedNodeId);
      const remCount = remainingNodes.length; // 7

      remainingNodes.forEach((node, remIdx) => {
        const remAngle = (remIdx * (360 / remCount) - 90) * (Math.PI / 180);
        const rx = Math.cos(remAngle) * ringRadius + 260;
        const ry = Math.sin(remAngle) * ringRadius + 260;
        const coords = nodeMotionCoords.current[node.role];
        if (coords) {
          animate(coords.x, rx, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });
          animate(coords.y, ry, { duration: 0.4, ease: [0.16, 1, 0.3, 1] });
        }
      });
    }
  }, [selectedNodeId, projection.nodes, originalCount, detachedX, detachedY]);

  // Clockwise keyboard navigation (PSD Section 24.1)
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, currentIndex: number) => {
      let nextIndex = currentIndex;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        nextIndex = (currentIndex + 1) % originalCount;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        nextIndex = (currentIndex - 1 + originalCount) % originalCount;
      } else if (e.key === "Home") {
        e.preventDefault();
        nextIndex = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        nextIndex = originalCount - 1;
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const targetNode = projection.nodes[currentIndex];
        onSelectNode(targetNode);
        return;
      } else if (e.key === "Escape") {
        e.preventDefault();
        onSelectNode(null);
        return;
      }

      if (nextIndex !== currentIndex) {
        setFocusedIndex(nextIndex);
        const nextNode = projection.nodes[nextIndex];
        const btn = document.getElementById(`node-btn-${nextNode.id}`);
        btn?.focus();
      }
    },
    [originalCount, onSelectNode, projection.nodes]
  );

  // Compute layout indices: if a node is detached, redistribute remaining 7 nodes in CSS
  const isAnyDetached = selectedNodeId !== null;
  const remainingNodes = isAnyDetached
    ? projection.nodes.filter((n) => n.id !== selectedNodeId)
    : projection.nodes;
  const activeNodeCount = isAnyDetached ? 7 : 8;

  return (
    <main className="topology-container" ref={containerRef} aria-label="Chromatic Topology Control Plane">
      <div className="ring-plane">
        {/* Subtle Orbit Reference Ring */}
        <div className="ring-guide" />

        {/* SVG Continuous Edge & Telemetry Layer (PSD Section 21 & 9.2) */}
        <svg className="edge-svg-layer" viewBox="0 0 520 520" width="520" height="520">
          {/* Circumferential Telemetry Track (PSD Section 9.2) */}
          <circle
            cx="260"
            cy="260"
            r={ringRadius}
            className="ring-telemetry-track"
          />
          <circle
            cx="260"
            cy="260"
            r={ringRadius}
            className={`ring-telemetry-pulse telemetry-${projection.systemState}`}
          />

          {/* Continuous Edge Traces */}
          {projection.edges.map((edge) => {
            const fromNode = projection.nodes.find((n) => n.id === edge.from);
            const toNode = projection.nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const fromCoords = nodeMotionCoords.current[fromNode.role];
            const toCoords = nodeMotionCoords.current[toNode.role];
            if (!fromCoords || !toCoords) return null;

            return (
              <ContinuousEdge
                key={edge.id}
                id={edge.id}
                sourceX={fromCoords.x}
                sourceY={fromCoords.y}
                targetX={toCoords.x}
                targetY={toCoords.y}
                state={edge.state}
                isReturning={edge.state === "returning"}
              />
            );
          })}
        </svg>

        {/* Canonical Nodes */}
        {projection.nodes.map((node, originalIdx) => {
          const isSelected = node.id === selectedNodeId;
          const isDetached = isSelected;

          // If detached, use MotionValues; otherwise compute redistributed index in remaining ring
          let renderIndex = originalIdx;
          if (isAnyDetached && !isDetached) {
            const remIdx = remainingNodes.findIndex((n) => n.id === node.id);
            if (remIdx !== -1) renderIndex = remIdx;
          }

          return (
            <TopologyNode
              key={node.id}
              node={node}
              index={renderIndex}
              nodeCount={activeNodeCount}
              isSelected={isSelected}
              isFocused={focusedIndex === originalIdx}
              onSelect={(n) => {
                if (selectedNodeId === n.id) {
                  onSelectNode(null);
                } else {
                  onSelectNode(n);
                }
              }}
              onFocus={() => setFocusedIndex(originalIdx)}
              onKeyDown={handleKeyDown}
              isDetached={isDetached}
              motionX={isDetached ? detachedX : undefined}
              motionY={isDetached ? detachedY : undefined}
            />
          );
        })}

        {/* Observable Command Core Surface (Center of Ring) */}
        <CommandCore
          label={projection.commandCore.label}
          sublabel={projection.commandCore.sublabel}
          phase={projection.commandCore.phase}
          progress={projection.commandCore.progress}
          systemState={projection.systemState}
          onExecuteCommand={onExecuteCommand}
          isExecuting={isExecuting}
        />
      </div>
    </main>
  );
};
