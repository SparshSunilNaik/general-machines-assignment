/**
 * Table-driven threshold tests against the engine's pure helpers, if the engine exposes them at
 * src/engine/rules/thresholds.ts (or rules/buildingControl.ts). Skipped (not failed) while absent.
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

// Variable specifiers keep `tsc --noEmit` green while a module does not exist yet.
// The engine branch currently keeps these in rules/buildingControl.ts under slightly different names
// (accessRowRequiredM, roadSetbackM) — both spellings are accepted.
const MODULES = ['../../src/engine/rules/thresholds', '../../src/engine/rules/buildingControl'];
let mod: ThresholdHelpers | null = null;
let foundIn = '';
for (const spec of MODULES) {
  try {
    const m = (await import(/* @vite-ignore */ spec)) as Record<string, unknown>;
    const pick = <T>(...names: string[]) => names.map((n) => m[n]).find((f) => typeof f === 'function') as T | undefined;
    const h: ThresholdHelpers = {
      isHighRise: pick('isHighRise'),
      isExtraLarge: pick('isExtraLarge'),
      accessMinRowM: pick('accessMinRowM', 'accessRowRequiredM'),
      roadSetbackFromEdgeM: pick('roadSetbackFromEdgeM', 'roadSetbackM'),
    };
    if (Object.values(h).some(Boolean)) {
      mod = h;
      foundIn = spec;
      break;
    }
  } catch {
    // module absent — try the next one
  }
}

describe('threshold helpers (src/engine/rules/thresholds)', () => {
  it.skipIf(!mod?.isHighRise).each([
    [0, false],
    [22.99, false],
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
    console.info(`[thresholds] helpers ${mod ? `found in ${foundIn}` : 'not found — table tests skipped'}`);
    expect(mod === null || typeof mod === 'object').toBe(true);
  });
});
