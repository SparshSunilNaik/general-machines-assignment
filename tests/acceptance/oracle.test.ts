/**
 * Tests of the test oracle itself (helpers.ts). These pass without an engine and prove that a red
 * acceptance test is the engine's failure, not a broken measuring stick.
 */
import { describe, expect, it } from 'vitest';
import { CONCAVE_L_RING, SOI22_RING, STRADDLE_RING } from '../../src/contracts/fixtures/plots';
import type { CheckResult, CheckStatus, MultiPolygonLngLat } from '../../src/contracts/engine';
import { areaOutside, edgeLengthM, expectedVerdict, lngLatMultiArea, numbersIn, plotAreaM2, RECT_WEST_EDGE, rectRing } from './helpers';
import { BIG_RING, SLIVER_RING, TINY_RING } from './scenarios';

describe('oracle geometry', () => {
  it('Soi 22 plot ≈ 3,350 m² (fixture comment) in UTM 47N', () => {
    expect(plotAreaM2(SOI22_RING)).toBeGreaterThan(3200);
    expect(plotAreaM2(SOI22_RING)).toBeLessThan(3500);
  });

  it('Soi 22 frontage edge 3 is ≈ 58 m (≥ 12 m access frontage)', () => {
    expect(edgeLengthM(SOI22_RING, 3)).toBeGreaterThan(55);
    expect(edgeLengthM(SOI22_RING, 3)).toBeLessThan(62);
  });

  it('rectRing builds the requested metric size (±0.5 %)', () => {
    expect(plotAreaM2(BIG_RING) / 10_000).toBeCloseTo(1, 2);
    expect(plotAreaM2(TINY_RING) / 36).toBeCloseTo(1, 2);
    expect(plotAreaM2(SLIVER_RING) / 240).toBeCloseTo(1, 2);
    expect(edgeLengthM(rectRing(100.563, 13.728, 60, 60), RECT_WEST_EDGE)).toBeCloseTo(60, 0);
  });

  it('concave L ≈ 60×60 − 30×30 and straddle ≈ 108 × 111 m', () => {
    expect(plotAreaM2(CONCAVE_L_RING)).toBeGreaterThan(2400);
    expect(plotAreaM2(CONCAVE_L_RING)).toBeLessThan(3000);
    expect(plotAreaM2(STRADDLE_RING)).toBeGreaterThan(11_000);
    expect(plotAreaM2(STRADDLE_RING)).toBeLessThan(13_000);
  });

  it('areaOutside: a ⊂ a ⇒ 0; disjoint ⇒ |a|; half overlap ⇒ |a|/2; holes respected', () => {
    const sq = rectRing(100.563, 13.728, 20, 20);
    const a: MultiPolygonLngLat = [[sq]];
    expect(areaOutside(a, a)).toBeLessThan(1e-6);
    const far: MultiPolygonLngLat = [[rectRing(100.57, 13.73, 20, 20)]];
    expect(areaOutside(a, far) / lngLatMultiArea(a)).toBeCloseTo(1, 6);
    const half: MultiPolygonLngLat = [[rectRing(100.563, 13.728, 10, 20)]];
    expect(areaOutside(a, half) / lngLatMultiArea(a)).toBeCloseTo(0.5, 2);
    // envelope with a hole: a small square inside the hole leaks completely
    const outer = rectRing(100.563, 13.728, 40, 40);
    const hole = rectRing(100.5631, 13.7281, 10, 10).reverse();
    const holed: MultiPolygonLngLat = [[outer, hole]];
    const inHole: MultiPolygonLngLat = [[rectRing(100.56312, 13.72812, 2, 2)]];
    expect(lngLatMultiArea(holed)).toBeCloseTo(1600 - 100, -1);
    expect(areaOutside(inHole, holed) / lngLatMultiArea(inHole)).toBeCloseTo(1, 2);
  });

  it('an empty envelope contains nothing', () => {
    const a: MultiPolygonLngLat = [[rectRing(100.563, 13.728, 5, 5)]];
    expect(areaOutside(a, []) / lngLatMultiArea(a)).toBeCloseTo(1, 6);
  });
});

describe('oracle text + verdict helpers', () => {
  it('numbersIn parses decimals and thousands separators', () => {
    expect(numbersIn('W/10 = 1.10 m (ROW 9.5–12.5 m → 1.25 m)')).toEqual([10, 1.1, 9.5, 12.5, 1.25]);
    expect(numbersIn('ROW ≥ 18.00 m when GFA > 30,000 m²')).toEqual([18, 30000]);
    expect(numbersIn('ROW 9.5-12.5 m; offset -3 m')).toEqual([9.5, 12.5, -3]);
  });

  it('expectedVerdict mirrors spec overallVerdict', () => {
    const c = (status: CheckStatus): CheckResult => ({
      id: 'x',
      title: 'x',
      status,
      required: '',
      provided: '',
      reasons: [],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [],
      citations: [],
    });
    expect(expectedVerdict([c('PASS'), c('NOT_APPLICABLE')])).toBe('PASS');
    expect(expectedVerdict([c('PASS'), c('CONDITIONAL')])).toBe('CONDITIONAL');
    expect(expectedVerdict([c('CONDITIONAL'), c('UNRESOLVED')])).toBe('UNRESOLVED');
    expect(expectedVerdict([c('UNRESOLVED'), c('FAIL')])).toBe('FAIL');
  });
});
