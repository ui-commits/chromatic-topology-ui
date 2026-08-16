import React from "react";

export interface GlyphProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/**
 * 1. OBSERVE — Concentric aperture / scanning sightline
 */
export const GlyphObserve: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    {/* Outer square frame */}
    <rect x="4" y="4" width="16" height="16" />
    {/* Crosshair aperture ticks at 90 deg */}
    <line x1="12" y1="2" x2="12" y2="6" />
    <line x1="12" y1="18" x2="12" y2="22" />
    <line x1="2" y1="12" x2="6" y2="12" />
    <line x1="18" y1="12" x2="22" y2="12" />
    {/* Center sightline nucleus */}
    <circle cx="12" cy="12" r="2.5" fill="currentColor" fillOpacity="0.3" />
  </svg>
);

/**
 * 2. CONTEXT — Layered topological bracket
 */
export const GlyphContext: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <path d="M4 6h16M4 6v12M4 18h16" />
    <line x1="8" y1="10" x2="18" y2="10" />
    <line x1="8" y1="14" x2="14" y2="14" />
    <rect x="18" y="12" width="2" height="4" fill="currentColor" />
  </svg>
);

/**
 * 3. PLAN — Branched decision nexus (45° / 90° construct)
 */
export const GlyphPlan: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    {/* Root point */}
    <rect x="4" y="11" width="3" height="3" fill="currentColor" />
    <line x1="7" y1="12.5" x2="11" y2="12.5" />
    {/* Fork at 45 degrees */}
    <path d="M11 12.5L16 6.5h4" />
    <path d="M11 12.5L16 18.5h4" />
    {/* Target nodes */}
    <rect x="19" y="5" width="3" height="3" />
    <rect x="19" y="17" width="3" height="3" />
  </svg>
);

/**
 * 4. EXECUTE — Driven chevron vector actuator
 */
export const GlyphExecute: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    {/* Dual nested sharp forward actuators */}
    <path d="M5 5l7 7-7 7" />
    <path d="M12 5l7 7-7 7" />
    <line x1="3" y1="12" x2="12" y2="12" strokeDasharray="2 2" />
  </svg>
);

/**
 * 5. REVIEW — Inspection prism / faceted lens
 */
export const GlyphReview: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    {/* Diamond faceted prism */}
    <polygon points="12,3 21,12 12,21 3,12" />
    <line x1="3" y1="12" x2="21" y2="12" />
    <line x1="12" y1="3" x2="12" y2="21" />
  </svg>
);

/**
 * 6. VERIFY — Dual-intercept alignment mark
 */
export const GlyphVerify: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <circle cx="12" cy="12" r="8" />
    <path d="M8 12.5l2.5 2.5 5.5 -5.5" />
    <line x1="12" y1="2" x2="12" y2="4" />
    <line x1="12" y1="20" x2="12" y2="22" />
  </svg>
);

/**
 * 7. YIELD — Harmonic gate / suspension bar
 */
export const GlyphYield: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    {/* Horizontal suspension gate */}
    <line x1="4" y1="8" x2="20" y2="8" />
    <line x1="4" y1="16" x2="20" y2="16" />
    <line x1="8" y1="4" x2="8" y2="20" />
    <line x1="16" y1="4" x2="16" y2="20" />
    <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

/**
 * 8. MEMORY — Matrix register / block lattice
 */
export const GlyphMemory: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <rect x="4" y="4" width="6" height="6" fill="currentColor" fillOpacity="0.3" />
    <rect x="14" y="4" width="6" height="6" />
    <rect x="4" y="14" width="6" height="6" />
    <rect x="14" y="14" width="6" height="6" fill="currentColor" fillOpacity="0.3" />
  </svg>
);

/**
 * 9. QUERY — Targeted signal vector
 */
export const GlyphQuery: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <circle cx="11" cy="11" r="6" />
    <line x1="16" y1="16" x2="21" y2="21" />
    <line x1="8" y1="11" x2="14" y2="11" />
  </svg>
);

/**
 * 10. RETRIEVE — Ingestion collector
 */
export const GlyphRetrieve: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <path d="M4 14l8 6 8-6" />
    <path d="M4 9l8 6 8-6" />
    <line x1="12" y1="3" x2="12" y2="14" />
  </svg>
);

/**
 * 11. REASON — Inferential logic tensor
 */
export const GlyphReason: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <polygon points="12,3 21,9 21,15 12,21 3,15 3,9" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

/**
 * 12. PRESENT — Terminal projection display
 */
export const GlyphPresent: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <rect x="3" y="4" width="18" height="13" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
    <line x1="7" y1="9" x2="11" y2="9" />
  </svg>
);

/**
 * 13. FAULT — Latched break / interrupted circuit
 */
export const GlyphFault: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <polygon points="12,3 22,20 2,20" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <rect x="11.25" y="16" width="1.5" height="1.5" fill="currentColor" />
  </svg>
);

/**
 * 14. RECOVER — State restorer / closed circuit
 */
export const GlyphRecover: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <path d="M4 12a8 8 0 0 1 14.5 -4.5L20 9" />
    <polyline points="20 4 20 9 15 9" />
    <path d="M20 12a8 8 0 0 1 -14.5 4.5L4 15" />
    <polyline points="4 20 4 15 9 15" />
  </svg>
);

/**
 * 15. RETRY — Loopback sequence actuator
 */
export const GlyphRetry: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <path d="M19 12a7 7 0 1 1-2.05-4.95L20 10" />
    <polyline points="20 5 20 10 15 10" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

/**
 * 16. INSPECT — Diagnostic scope / coordinate probe
 */
export const GlyphInspect: React.FC<GlyphProps> = ({ size = 24, strokeWidth = 1.75, className, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter" className={className} {...props}>
    <rect x="3" y="3" width="18" height="18" />
    <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" />
    <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 2" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
