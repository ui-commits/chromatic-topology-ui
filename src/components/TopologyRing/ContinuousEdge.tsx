import React from "react";
import { motion, MotionValue, useTransform } from "framer-motion";
import type { EdgeState } from "../../types/domain";

export interface ContinuousEdgeProps {
  id: string;
  sourceX: MotionValue<number>;
  sourceY: MotionValue<number>;
  targetX: MotionValue<number>;
  targetY: MotionValue<number>;
  state: EdgeState;
  isReturning?: boolean;
}

/**
 * Calculates curved or direct SVG path between two points.
 */
export function routeEdge(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curveFactor = 0.15
): string {
  // Midpoint
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;

  // Vector from source to target
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);

  if (dist < 1) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }

  // Normal vector perpendicular to chord
  const nx = -dy / dist;
  const ny = dx / dist;

  // Control point bowed slightly inward towards center
  const cx = mx + nx * dist * curveFactor;
  const cy = my + ny * dist * curveFactor;

  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

export const ContinuousEdge: React.FC<ContinuousEdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  state,
  isReturning = false,
}) => {
  // Edge path derived strictly from MotionValues without React state re-renders (PSD Section 21)
  const pathD = useTransform(
    [sourceX, sourceY, targetX, targetY],
    ([sx, sy, tx, ty]) =>
      routeEdge(
        Number(sx),
        Number(sy),
        Number(tx),
        Number(ty),
        isReturning ? -0.35 : 0.08
      )
  );

  let stateClass = "edge-path";
  if (state === "active") stateClass += " edge-state-active";
  else if (state === "traversed") stateClass += " edge-state-traversed";
  else if (state === "returning" || isReturning) stateClass += " edge-state-returning";
  else if (state === "fault") stateClass += " edge-state-fault";

  return (
    <g id={`edge-group-${id}`}>
      <motion.path
        id={id}
        d={pathD}
        className={stateClass}
      />
    </g>
  );
};
