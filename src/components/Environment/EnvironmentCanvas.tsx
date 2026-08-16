import React, { useEffect, useRef } from "react";
import type { SystemState } from "../../types/domain";
import "../../styles/environment.css";

export interface EnvironmentCanvasProps {
  systemState: SystemState;
}

export const EnvironmentCanvas: React.FC<EnvironmentCanvasProps> = ({ systemState }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Performance Optimization (PSD Section 36 - Direct DOM style mutation without React setState re-renders)
  useEffect(() => {
    let animationFrameId: number;

    const handleMouseMove = (e: MouseEvent) => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(() => {
        if (containerRef.current) {
          containerRef.current.style.setProperty("--mouse-x", `${e.clientX}px`);
          containerRef.current.style.setProperty("--mouse-y", `${e.clientY}px`);
        }
      });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="environment-container"
      style={
        {
          "--mouse-x": "50%",
          "--mouse-y": "45%",
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {/* Layer 1: Base Atmospheric Field */}
      <div className="environment-base" />

      {/* Layer 2: State-driven Environmental Overlay */}
      <div className={`environment-state-overlay env-${systemState}`} />

      {/* Layer 3: Activity & Localized Illumination */}
      <div className="environment-activity-layer" />
    </div>
  );
};
