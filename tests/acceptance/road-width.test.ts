/**
 * Road-width thresholds (MR55 ข้อ 41, RESEARCH §12.2, D5, D22, D24):
 *   W < 10 → 6 − W/2 from the plot edge;  10 ≤ W ≤ 20 → W/10;  W > 20 → 2 m.
 * Observable through the rules panel (RuleDisplay numeric / valueText) and the ground-level
 * road_setback rule layer, whose area on a near-rectangular plot ≈ frontage length × setback.
 */
import { describe, expect, it } from 'vitest';
import type { EngineResult, LngLat, RuleDisplay } from '../../src/contracts/engine';
import { SOI22_INPUT, SOI22_RING } from '../../src/contracts/fixtures/plots';
import { CHECK_PATTERNS, edgeLengthM, findChecks, frontage, input, numbersIn, RECT_WEST_EDGE, rectRing } from './helpers';
import { runInput } from './scenarios';

/** Reference implementation of the setback distance from the plot (= ROW) edge. */
function expectedSetback(w: number): number {
  if (w < 10) return 6 - w / 2;
  if (w <= 20) return w / 10;
  return 2;
}

/** 60 × 60 m square in ย.10-7 with the west edge on the road — band ∩ plot = 60 × s exactly. */
const SQUARE = rectRing(100.563, 13.728, 60, 60);
const FRONT_LEN = edgeLengthM(SQUARE, RECT_WEST_EDGE);

function setbackRule(r: EngineResult): RuleDisplay {
  const rule =
    r.rules.find((x) => /road_?setback/i.test(x.id)) ?? r.rules.find((x) => /setback/i.test(x.id) && !/water/i.test(x.id) && x.group === 'envelope');
  expect(rule, `no road-setback rule in rules panel (ids: ${r.rules.map((x) => x.id).join(', ')})`).toBeDefined();
  return rule!;
}

/** The rule's displayed distance: numeric.value if present (in m), else any number in valueText. */
function displayedMatches(rule: RuleDisplay, expected: number, tol = 0.006): boolean {
  if (rule.numeric) return rule.numeric.unit.trim() === 'm' && Math.abs(rule.numeric.value - expected) <= tol;
  return numbersIn(rule.valueText).some((n) => Math.abs(n - expected) <= tol);
}

function groundRoadSetbackLayerArea(r: EngineResult): number {
  return r.envelopes!.low_rise.ruleLayers.filter((l) => l.ruleId === 'road_setback').reduce((a, l) => a + l.areaM2, 0);
}

const WIDTHS = [0.5, 4, 8, 9.99, 10, 12, 15, 19.99, 20, 20.01, 30];

describe.each(WIDTHS)('surveyed ROW %s m', (w) => {
  const exp = expectedSetback(w);

  it(`rules panel shows setback ${exp.toFixed(3)} m`, () => {
    const r = runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, w)]));
    const rule = setbackRule(r);
    expect(displayedMatches(rule, exp), `valueText="${rule.valueText}" numeric=${JSON.stringify(rule.numeric)}`).toBe(true);
  });

  it(`ground road_setback layer ≈ ${FRONT_LEN.toFixed(1)} m × ${exp.toFixed(3)} m`, () => {
    const r = runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, w)]));
    const area = groundRoadSetbackLayerArea(r);
    expect(Math.abs(area - FRONT_LEN * exp) / (FRONT_LEN * exp)).toBeLessThan(0.02);
  });
});

describe('band edges are exact (D24: 10.00 is band 2, 20.00 is band 2, 20.01 is band 3)', () => {
  const layer = (w: number) => groundRoadSetbackLayerArea(runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, w)])));

  it('9.99 m (1.005 m) ≥ 10.00 m (1.00 m): the minimum setback is at exactly 10 m', () => {
    const a999 = layer(9.99);
    const a10 = layer(10);
    expect(a999).toBeGreaterThan(a10);
    expect(a999 / a10).toBeCloseTo(1.005, 2);
  });

  it('20.00 m and 20.01 m both give 2.00 m', () => {
    expect(layer(20) / layer(20.01)).toBeCloseTo(1, 3);
  });

  it('setback is continuous at 20 m and has its minimum at 10 m (non-monotonic across bands)', () => {
    const a = [8, 10, 15, 20, 25].map(layer);
    expect(a[0]!).toBeGreaterThan(a[1]!); // 2.0 > 1.0
    expect(a[2]!).toBeGreaterThan(a[1]!); // 1.5 > 1.0
    expect(a[3]! / a[4]!).toBeCloseTo(1, 3); // 2.0 = 2.0
  });
});

describe('worst case over an indicative interval (D5, D22)', () => {
  it('Soi 22 GIS [9.5, 12.5] → road setback 1.25 m (max of 6 − 9.5/2 and 12.5/10)', () => {
    const r = runInput(SOI22_INPUT);
    const rule = setbackRule(r);
    expect(displayedMatches(rule, 1.25), rule.valueText).toBe(true);
  });

  it('interval [8, 25] → 2.0 m (max across all three bands)', () => {
    const r = runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, { min: 8, max: 25 }, 'official_gis')]));
    expect(displayedMatches(setbackRule(r), 2.0)).toBe(true);
  });

  it('2:1 plane uses the interval minimum: a wider-but-uncertain road never yields more high-rise capacity than its own minimum surveyed', () => {
    const gis = runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, { min: 9.5, max: 12.5 }, 'official_gis')]));
    const atMin = runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, 9.5)]));
    expect(gis.envelopes!.high_rise.geometricCapacityM2).toBeLessThanOrEqual(atMin.envelopes!.high_rise.geometricCapacityM2 + 1e-3);
  });

  it('wider surveyed road → taller/larger high-rise envelope (2:1 plane relaxes)', () => {
    const cap = (w: number) => runInput(input(SQUARE, [frontage(RECT_WEST_EDGE, w)])).envelopes!.high_rise.geometricCapacityM2;
    expect(cap(30)).toBeGreaterThan(cap(10));
  });
});

describe('access threshold ROW 10 m (MR33 ข้อ 2, GFA ≤ 30,000)', () => {
  const accessStatuses = (w: number | { min: number; max: number }, src: 'user_survey' | 'official_gis' = 'user_survey') => {
    const r = runInput(input(SOI22_RING, [frontage(3, w, src)]));
    return r.designs
      .filter((d) => d.regime === 'high_rise' && d.feasible && d.metrics.gfaM2 <= 30_000)
      .flatMap((d) => findChecks(d, CHECK_PATTERNS.access).map((c) => c.status));
  };

  it('9.99 m surveyed → FAIL', () => {
    const s = accessStatuses(9.99);
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(x).toBe('FAIL');
  });

  it('10.00 m surveyed → not FAIL and not UNRESOLVED', () => {
    const s = accessStatuses(10);
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(['PASS', 'CONDITIONAL']).toContain(x);
  });

  it('GIS [9.5, 12.5] straddles 10 m → UNRESOLVED (D22)', () => {
    const s = accessStatuses({ min: 9.5, max: 12.5 }, 'official_gis');
    expect(s.length).toBeGreaterThan(0);
    for (const x of s) expect(x).toBe('UNRESOLVED');
  });

  it('frontage edge shorter than 12 m fails access even on a wide road', () => {
    // 60 × 60 m square with its SW corner chamfered: the 8 m chamfer edge (index 4) is the only road frontage
    const [sw, se, ne, nw] = SQUARE as [LngLat, LngLat, LngLat, LngLat];
    const c = 8 / Math.SQRT2 / 60; // fraction of the side
    const east: LngLat = [sw[0] + (se[0] - sw[0]) * c, sw[1]];
    const north: LngLat = [sw[0], sw[1] + (nw[1] - sw[1]) * c];
    const ring: LngLat[] = [east, se, ne, nw, north];
    expect(edgeLengthM(ring, 4)).toBeCloseTo(8, 0);
    const r = runInput(input(ring, [frontage(4, 30)]));
    const hr = r.designs.filter((x) => x.regime === 'high_rise' && x.feasible);
    expect(hr.length).toBeGreaterThan(0);
    for (const d of hr) {
      const access = findChecks(d, CHECK_PATTERNS.access);
      expect(access.length).toBeGreaterThan(0);
      for (const ch of access) expect(ch.status, `${d.id}/${ch.id}`).toBe('FAIL');
    }
  });
});

describe('Soi 22 ROW: GIS vs surveyed (the e2e "resolve by survey" story)', () => {
  it('GIS width → high-rise access UNRESOLVED; surveyed 11 m → resolved (PASS or CONDITIONAL)', () => {
    const gis = runInput(SOI22_INPUT);
    const surveyed = runInput(input(SOI22_RING, [frontage(3, 11)]));
    const hr = (r: EngineResult) => r.designs.filter((d) => d.regime === 'high_rise' && d.feasible);
    expect(hr(gis).length).toBeGreaterThan(0);
    for (const d of hr(gis)) expect(findChecks(d, CHECK_PATTERNS.access).some((c) => c.status === 'UNRESOLVED'), d.id).toBe(true);
    for (const d of hr(surveyed)) {
      for (const c of findChecks(d, CHECK_PATTERNS.access)) expect(['PASS', 'CONDITIONAL'], `${d.id}/${c.id}`).toContain(c.status);
    }
  });
});
