/**
 * animation.test.ts — Unit tests for shared animation utility functions
 *
 * These tests cover the pure math functions in utils/animation.ts.
 * Because there are no side effects or browser APIs involved, they run
 * instantly and are framework-agnostic.
 *
 * Run with:  npm test
 */

import { describe, it, expect } from 'vitest';
import {
  clamp01,
  mapRange,
  easeInOutQuad,
  easeInOutCubic,
  cubicBezierPoint,
} from '../utils/animation';

// ---------------------------------------------------------------------------
// clamp01
// ---------------------------------------------------------------------------

describe('clamp01', () => {
  it('returns the value unchanged when it is already in [0, 1]', () => {
    expect(clamp01(0)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
    expect(clamp01(1)).toBe(1);
  });

  it('clamps values below 0 to 0', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(-0.001)).toBe(0);
  });

  it('clamps values above 1 to 1', () => {
    expect(clamp01(2)).toBe(1);
    expect(clamp01(1.001)).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// mapRange
// ---------------------------------------------------------------------------

describe('mapRange', () => {
  it('returns 0 when value is at or below inMin', () => {
    expect(mapRange(0, 0.3, 0.6)).toBe(0);
    expect(mapRange(0.1, 0.3, 0.6)).toBe(0);
  });

  it('returns 1 when value is at or above inMax', () => {
    expect(mapRange(0.6, 0.3, 0.6)).toBe(1);
    expect(mapRange(1.0, 0.3, 0.6)).toBe(1);
  });

  it('returns proportional value in between', () => {
    expect(mapRange(0.45, 0.3, 0.6)).toBeCloseTo(0.5, 5);
  });

  it('handles the full [0,1] -> [0,1] range identity', () => {
    expect(mapRange(0, 0, 1)).toBe(0);
    expect(mapRange(0.5, 0, 1)).toBeCloseTo(0.5, 5);
    expect(mapRange(1, 0, 1)).toBe(1);
  });

  it('handles equal inMin and inMax without dividing by zero', () => {
    expect(mapRange(0.3, 0.3, 0.3)).toBe(1); // value == boundary => already past it
    expect(mapRange(0.0, 0.3, 0.3)).toBe(0); // value < boundary
  });
});

// ---------------------------------------------------------------------------
// easeInOutQuad
// ---------------------------------------------------------------------------

describe('easeInOutQuad', () => {
  it('passes through 0 and 1 unchanged', () => {
    expect(easeInOutQuad(0)).toBe(0);
    expect(easeInOutQuad(1)).toBe(1);
  });

  it('returns exactly 0.5 at the midpoint (symmetric easing)', () => {
    expect(easeInOutQuad(0.5)).toBeCloseTo(0.5, 5);
  });

  it('is slower at the start than linear (ease-in portion)', () => {
    // At t=0.25, linear would give 0.25; easeInOut should give less (still easing in)
    expect(easeInOutQuad(0.25)).toBeLessThan(0.25);
  });

  it('is faster than linear in the middle (ease-in then out)', () => {
    // At t=0.5 the eased value equals linear (both = 0.5).
    // Past the midpoint (t > 0.5) the eased value should be ahead of linear.
    expect(easeInOutQuad(0.6)).toBeGreaterThan(0.6);
  });
});

// ---------------------------------------------------------------------------
// easeInOutCubic
// ---------------------------------------------------------------------------

describe('easeInOutCubic', () => {
  it('passes through 0 and 1 unchanged', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
  });

  it('returns exactly 0.5 at the midpoint', () => {
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 5);
  });

  it('is more pronounced than the quadratic version at t=0.25', () => {
    // Cubic easing starts slower than quadratic
    expect(easeInOutCubic(0.25)).toBeLessThan(easeInOutQuad(0.25));
  });
});

// ---------------------------------------------------------------------------
// cubicBezierPoint
// ---------------------------------------------------------------------------

describe('cubicBezierPoint', () => {
  it('returns the start point at t=0', () => {
    const { x, y } = cubicBezierPoint(0, 0, 0, 100, 0, 100, 200, 200, 200);
    expect(x).toBeCloseTo(0, 5);
    expect(y).toBeCloseTo(0, 5);
  });

  it('returns the end point at t=1', () => {
    const { x, y } = cubicBezierPoint(1, 0, 0, 100, 0, 100, 200, 200, 200);
    expect(x).toBeCloseTo(200, 5);
    expect(y).toBeCloseTo(200, 5);
  });

  it('returns the midpoint of a straight line at t=0.5', () => {
    // With control points collinear, the curve degenerates to a straight line.
    const { x, y } = cubicBezierPoint(0.5, 0, 0, 0, 0, 100, 100, 100, 100);
    expect(x).toBeCloseTo(50, 1);
    expect(y).toBeCloseTo(50, 1);
  });

  it('respects symmetry for a symmetric curve', () => {
    // Mirror-symmetric curve: point at t and (1-t) should have symmetric x values.
    const start = cubicBezierPoint(0.3, 0, 0, 50, 0, 50, 100, 100, 0);
    const mirror = cubicBezierPoint(0.7, 0, 0, 50, 0, 50, 100, 100, 0);
    expect(start.x).toBeCloseTo(100 - mirror.x, 3);
  });
});
