/**
 * animation.ts — Shared animation math utilities
 *
 * Purpose:
 *   Provides reusable, pure utility functions used across animation components.
 *   Centralising these avoids duplication and makes individual components easier to
 *   read and test in isolation.
 *
 * Design notes:
 *   - All functions are pure (no side-effects) and deterministic, which makes them
 *     trivial to unit-test without a DOM or React runtime.
 *   - Easing functions follow the standard CSS timing model (0 = start, 1 = end).
 *   - The cubic-Bézier helper uses De Casteljau's algorithm expanded to its closed form,
 *     which is faster than iterative subdivision for real-time animation.
 *
 * Learning notes:
 *   - Easing functions shape the acceleration curve of an animation so that motion
 *     feels physical rather than mechanical.
 *   - `clamp01` is ubiquitous in shader / animation code — always guard your [0,1]
 *     interpolation parameters.
 *   - `mapRange` is the "remap" operation used in every timeline system: it lets you
 *     drive sub-animations from a single global progress value.
 */

/**
 * Clamps a number to the [0, 1] range.
 * Use this before passing any progress value to an easing function.
 */
export function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n));
}

/**
 * Re-maps a value from [inMin, inMax] to [0, 1], then clamps.
 *
 * Example: `mapRange(globalProgress, 0.3, 0.6)` returns
 *   - 0 when globalProgress ≤ 0.3
 *   - 1 when globalProgress ≥ 0.6
 *   - a proportional value in-between
 *
 * This is the core building block for driving "sub-clips" from a single
 * timeline progress variable.
 */
export function mapRange(value: number, inMin: number, inMax: number): number {
  if (inMax === inMin) return value >= inMax ? 1 : 0;
  return clamp01((value - inMin) / (inMax - inMin));
}

/**
 * Smooth ease-in / ease-out (quadratic).
 * Slower at start and end, faster in the middle.
 * Good for UI element transitions.
 *
 * @param t - Normalised progress [0, 1]
 */
export function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Smooth ease-in / ease-out (cubic).
 * More pronounced acceleration/deceleration than the quadratic version.
 * Good for "flying" objects across a scene.
 *
 * @param t - Normalised progress [0, 1]
 */
export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Evaluates a point on a cubic Bézier curve at parameter `t`.
 *
 * A cubic Bézier is defined by four control points: P0, P1, P2, P3.
 * Here we split those into separate x/y arrays for convenience.
 *
 * Formula (closed form):
 *   B(t) = (1-t)³·P0 + 3(1-t)²t·P1 + 3(1-t)t²·P2 + t³·P3
 *
 * @param t   - Curve parameter in [0, 1]
 * @param x1  - Start point x (P0)
 * @param y1  - Start point y (P0)
 * @param cx1 - First control point x (P1)
 * @param cy1 - First control point y (P1)
 * @param cx2 - Second control point x (P2)
 * @param cy2 - Second control point y (P2)
 * @param x2  - End point x (P3)
 * @param y2  - End point y (P3)
 * @returns   - {x, y} coordinates on the curve
 */
export function cubicBezierPoint(
  t: number,
  x1: number,
  y1: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  x2: number,
  y2: number,
): { x: number; y: number } {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * x1 + 3 * uu * t * cx1 + 3 * u * tt * cx2 + ttt * x2,
    y: uuu * y1 + 3 * uu * t * cy1 + 3 * u * tt * cy2 + ttt * y2,
  };
}
