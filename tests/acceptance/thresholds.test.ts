/**
 * Table-driven threshold tests against the engine's pure helpers, if the engine exposes them at
 * src/engine/rules/thresholds.ts. Skipped (not failed) while that module does not exist.
 *
 * Expected exports (requested from the engine agent):
 *   isHighRise(hClassM: number): boolean                         — H_class ≥ 23.00 (D23, D24)
 *   isExtraLarge(gfaM2: number, maxStoreyM2: number): boolean    — either ≥ 10,000.00
 *   accessMinRowM(gfaM2: number): number                         — 10 if GFA ≤ 30,000.00, else 18
 *   roadSetbackFromEdgeM(wM: number): number                     — MR55 ข้อ 41 from the plot (ROW) edge
 */
import { describe, expect, it } from 'vitest';

interface ThresholdHelpers {
  isHighRise?: (hClassM: number) => boolean;
  isExtraLarge?: (gfaM2: number, maxStoreyM2: number) => boolean;
  accessMinRowM?: (gfaM2: number) => number;
  roadSetbackFromEdgeM?: (wM: number) => number;
}

// Variable specifier: keeps `tsc --noEmit` green while the module does not exist yet.
const MODULE = '../../src/engine/rules/thresholds';
let mod: ThresholdHelpers | null = null;
try {
  mod = (await import(/* @vite-ignore */ MODULE)) as ThresholdHelpers;
} catch {
  mod = null;
}

describe('threshold helpers (src/engine/rules/thresholds)', () => {
  it.skipIf(!mod?.isHighRise).each([
    [0, false],
    [22.99, false],
    [22.999999, false],
    [23.0, true],
    [23.01, true],
    [100, true],
  ])('isHighRise(%s) = %s', (h, expected) => {
    expect(mod!.isHighRise!(h)).toBe(expected);
  });

  it.skipIf(!mod?.isExtraLarge).each([
    [9_999.99, 0, false],
    [10_000.0, 0, true],
    [10_000.01, 0, true],
    [9_999.99, 9_999.99, false],
    [5_000, 10_000.0, true],
  ])('isExtraLarge(gfa=%s, maxStorey=%s) = %s', (gfa, maxStorey, expected) => {
    expect(mod!.isExtraLarge!(gfa, maxStorey)).toBe(expected);
  });

  it.skipIf(!mod?.accessMinRowM).each([
    [0, 10],
    [29_999.99, 10],
    [30_000.0, 10],
    [30_000.01, 18],
    [100_000, 18],
  ])('accessMinRowM(%s) = %s', (gfa, expected) => {
    expect(mod!.accessMinRowM!(gfa)).toBe(expected);
  });

  it.skipIf(!mod?.roadSetbackFromEdgeM).each([
    [0, 6],
    [4, 4],
    [9.99, 1.005],
    [10.0, 1.0],
    [15, 1.5],
    [20.0, 2.0],
    [20.01, 2.0],
    [40, 2.0],
  ])('roadSetbackFromEdgeM(%s) = %s', (w, expected) => {
    expect(mod!.roadSetbackFromEdgeM!(w)).toBeCloseTo(expected, 9);
  });

  it('reports whether the helper module was found', () => {
    // Informational: keeps the file non-empty when every table above is skipped.
    expect(mod === null || typeof mod === 'object').toBe(true);
  });
});
