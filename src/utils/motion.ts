/**
 * Centralized Motion Configuration & Pure Spatial Calculation Helpers.
 *
 * Strictly compositor-safe (transform / opacity / CSS custom properties).
 * Zero layout-thrashing measurements during scroll or hover.
 */

export const MOTION_TOKENS = {
  perspectivePx: 1200,
  maxTiltDeg: 4,
  layerOffsetMinPx: 8,
  layerOffsetMaxPx: 32,
  entranceTranslateYPx: 16,
  entranceDurationMs: 250,
  tabDurationMs: 200,
  pressDurationMs: 150,
  easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
} as const;

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes normalized [0, 1] scroll progress for a section as it travels
 * across the viewport. At initial page top (hero rectTop >= 0), progress is 0;
 * as the section scrolls upward out of view, progress smoothly approaches 1.
 */
export function computeHeroScrollProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number
): number {
  const safeHeight = Math.max(1, rectHeight);
  const travelSpan = Math.max(safeHeight * 0.85, viewportHeight * 0.65);
  const scrolledPastTop = Math.max(0, -rectTop);
  return clamp(scrolledPastTop / travelSpan, 0, 1);
}

/**
 * Maps normalized progress [0, 1] to a bounded pixel translation range.
 */
export function computeParallaxOffsetPx(
  progress: number,
  startPx: number,
  endPx: number
): number {
  const t = clamp(progress, 0, 1);
  return Number((startPx + (endPx - startPx) * t).toFixed(2));
}

/**
 * Computes damped, bounded pointer tilt angles (max ±4 degrees per axis).
 * Disabled cleanly on touch/coarse-pointer devices or reduced motion.
 */
export function computeBoundedTiltDeg(
  normalizedX: number,
  normalizedY: number,
  maxDeg: number = MOTION_TOKENS.maxTiltDeg,
  disabled = false
): { rotateX: number; rotateY: number } {
  if (disabled) return { rotateX: 0, rotateY: 0 };
  const nx = clamp(normalizedX, -1, 1);
  const ny = clamp(normalizedY, -1, 1);
  return {
    rotateX: Number((-ny * maxDeg).toFixed(2)),
    rotateY: Number((nx * maxDeg).toFixed(2)),
  };
}
