import React, { useState, useRef } from "react";
import { motion, MotionValue } from "framer-motion";
import type { TopologyNodeView } from "../../types/projection";
import { RenderGlyph } from "../../glyphs/GlyphRegistry";

export interface TopologyNodeProps {
  node: TopologyNodeView;
  index: number;
  nodeCount: number;
  isSelected: boolean;
  isFocused: boolean;
  onSelect: (node: TopologyNodeView) => void;
  onFocus: (node: TopologyNodeView) => void;
  onKeyDown: (e: React.KeyboardEvent, index: number) => void;
  motionX?: MotionValue<number>;
  motionY?: MotionValue<number>;
  isDetached?: boolean;
}

export const TopologyNode: React.FC<TopologyNodeProps> = ({
  node,
  index,
  nodeCount,
  isSelected,
  isFocused,
  onSelect,
  onFocus,
  onKeyDown,
  motionX,
  motionY,
  isDetached = false,
}) => {
  const [isSunk, setIsSunk] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Keyboard and focus management
  const handleKeyDown = (e: React.KeyboardEvent) => {
    onKeyDown(e, index);
  };

  // Sink micro-interaction handling (PSD Section 9.1)
  const handlePointerDown = () => {
    setIsSunk(true);
  };

  const handlePointerUp = () => {
    setIsSunk(false);
    onSelect(node);
  };

  const handlePointerLeave = () => {
    if (isSunk) setIsSunk(false);
  };

  const stateClass = `node-state-${node.activity}`;

  if (isDetached && motionX && motionY) {
    // When detached, MotionValues own transport position (PSD Section 20.3)
    return (
      <motion.div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          x: motionX,
          y: motionY,
          translateX: "-50%",
          translateY: "-50%",
          zIndex: 10,
        }}
      >
        <button
          ref={buttonRef}
          id={`node-btn-${node.id}`}
          className={`topology-node ${stateClass} ${isSunk ? "is-sunk" : ""} ${
            isSelected ? "node-selected" : ""
          }`}
          onClick={() => onSelect(node)}
          onFocus={() => onFocus(node)}
          onKeyDown={handleKeyDown}
          aria-label={`${node.label} (${node.activity})`}
          tabIndex={isFocused ? 0 : -1}
        >
          <RenderGlyph glyphId={node.glyphId} size={20} />
          <span className="node-label">{node.label}</span>
        </button>
      </motion.div>
    );
  }

  // At ring rest: CSS owns position via trigonometric custom properties (PSD Section 19 & 20.1)
  return (
    <div
      className="topology-node-wrapper"
      style={
        {
          "--index": index,
          "--count": nodeCount,
          "--radius": "var(--ring-radius)",
        } as React.CSSProperties
      }
    >
      <button
        ref={buttonRef}
        id={`node-btn-${node.id}`}
        className={`topology-node ${stateClass} ${isSunk ? "is-sunk" : ""} ${
          isSelected ? "node-selected" : ""
        }`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onFocus={() => onFocus(node)}
        onKeyDown={handleKeyDown}
        aria-label={`${node.label} (${node.activity})`}
        tabIndex={isFocused ? 0 : -1}
      >
        <RenderGlyph glyphId={node.glyphId} size={20} />
        <span className="node-label">{node.label}</span>
      </button>
    </div>
  );
};
