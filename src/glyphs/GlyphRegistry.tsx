import React from "react";
import type { GlyphProps } from "./glyphs.svg";
import {
  GlyphObserve,
  GlyphContext,
  GlyphPlan,
  GlyphExecute,
  GlyphReview,
  GlyphVerify,
  GlyphYield,
  GlyphMemory,
  GlyphQuery,
  GlyphRetrieve,
  GlyphReason,
  GlyphPresent,
  GlyphFault,
  GlyphRecover,
  GlyphRetry,
  GlyphInspect,
} from "./glyphs.svg";

export const GLYPH_REGISTRY: Record<string, React.FC<GlyphProps>> = {
  observe: GlyphObserve,
  context: GlyphContext,
  plan: GlyphPlan,
  execute: GlyphExecute,
  review: GlyphReview,
  verify: GlyphVerify,
  yield: GlyphYield,
  memory: GlyphMemory,
  query: GlyphQuery,
  retrieve: GlyphRetrieve,
  reason: GlyphReason,
  present: GlyphPresent,
  fault: GlyphFault,
  recover: GlyphRecover,
  retry: GlyphRetry,
  inspect: GlyphInspect,
};

export interface RenderGlyphProps extends GlyphProps {
  glyphId: string;
}

export const RenderGlyph: React.FC<RenderGlyphProps> = ({
  glyphId,
  size = 24,
  strokeWidth = 1.75,
  className,
  ...props
}) => {
  const Component = GLYPH_REGISTRY[glyphId.toLowerCase()] || GlyphInspect;
  return (
    <Component
      size={size}
      strokeWidth={strokeWidth}
      className={className}
      {...props}
    />
  );
};
