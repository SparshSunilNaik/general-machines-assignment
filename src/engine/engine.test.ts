import { describe, expect, it } from 'vitest';
import type { CheckResult, Design, EngineResult } from '../contracts/engine';
import {
  ALL_RULES_ON,
  BOWTIE_RING,
  CORRIDOR_CONTEXT,
  SOI22_INPUT,
  SOI22_SURVEYED_INPUT,
  STRADDLE_RING,
} from '../contracts/fixtures/plots';
import { analyze, ENGINE_VERSION, recheckDesign } from './index';
import { accessMinRowM, isExtraLarge, isHighRise, roadSetbackFromEdgeM } from './rules/thresholds';
import { roadSetbackWorst } from './rules/buildingControl';
import { verdictOf } from './status';
import { overallVerdict } from '../../spec/rules-spec';
import { front, mkInput, rect } from './testUtil';

const CTX = CORRIDOR_CONTEXT;
const check = (d: Design, id: string): CheckResult => {
  const c = d.checks.find((x) => x.id === id);
  if (!c) throw new Error(`${d.id}: no check ${id} (${d.checks.map((x) => x.id).join(', ')})`);
  return c;
};

describe('thresholds (D24: inclusive as written, 1e-6 tolerance, no rounding)', () => {
  it('road setback bands at 9.99 / 10 / 20 / 20.01 m', () => {
    expect(roadSetbackFromEdgeM(9.99)).toBeCloseTo(1.005, 9);
    expect(roadSetbackFromEdgeM(10)).toBeCloseTo(1.0, 9);
    expect(roadSetbackFromEdgeM(20)).toBeCloseTo(2.0, 9);
    expect(roadSetbackFromEdgeM(20.01)).toBeCloseTo(2.0, 9);
    expect(roadSetbackFromEdgeM(0)).toBeCloseTo(6, 9);
  });
  it('worst case over an interval includes band boundaries', () => {
    expect(roadSetbackWorst({ min: 9.5, max: 12.5 }).setbackM).toBeCloseTo(1.25, 9);
    expect(roadSetbackWorst({ min: 8, max: 25 }).setbackM).toBeCloseTo(2.0, 9);
    expect(roadSetbackWorst({ min: 10, max: 19 }).setbackM).toBeCloseTo(1.9, 9);
  });
  it('H_class 22.99 vs 23.00', () => {
    expect(isHighRise(22.99)).toBe(false);
    expect(isHighRise(23.0)).toBe(true);
  });
  it('GFA 9,999.99 vs 10,000.00 (total or any storey)', () => {
    expect(isExtraLarge(9_999.99, 0)).toBe(false);
    expect(isExtraLarge(10_000, 0)).toBe(true);
    expect(isExtraLarge(100, 10_000)).toBe(true);
  });
  it('access road 10 m up to 30,000.00 m², 18 m above', () => {
    expect(accessMinRowM(30_000)).toBe(10);
    expect(accessMinRowM(30_000.01)).toBe(18);
  });
});

describe('verdict semantics', () => {
  it('verdictOf mirrors spec overallVerdict', () => {
    const S = ['PASS', 'CONDITIONAL', 'FAIL', 'UNRESOLVED', 'NOT_APPLICABLE'] as const;
    for (const a of S)
      for (const b of S)
        for (const c of S) {
          const checks = [a, b, c].map((status) => ({ id: 'far' as const, status, reasons: [], ruleConfidence: 'VERIFIED_PRIMARY' as const, inputsUsed: [], citations: [] }));
          expect(verdictOf(checks)).toBe(overallVerdict(checks));
        }
  });
});

describe('Soi 22 golden', () => {
  const r = analyze(SOI22_INPUT, CTX);
  it('plot area ≈ 3,350 m² (±2 %), zone ย.10-7, single part', () => {
    expect(r.ok).toBe(true);
    expect(Math.abs(r.plot!.areaDrawnM2 - 3350) / 3350).toBeLessThan(0.02);
    expect(r.zoning!.primary!.subzone).toBe('ย.10-7');
    expect(r.zoning!.requiresManualReview).toBe(false);
    expect(r.engineVersion).toBe(ENGINE_VERSION);
  });
  it('envelopes: low-rise 7 storeys to 22.5 m; high-rise ground = plot minus a 6 m band', () => {
    const low = r.envelopes!.low_rise;
    expect(low.storeys.length).toBe(7);
    expect(low.storeys.at(-1)!.zTopM).toBeCloseTo(22.5, 9);
    const hr = r.envelopes!.high_rise;
    // ≈ (58.5 − 12) × (59.3 − 12) for the near-rectangular plot
    expect(hr.storeys[0]!.areaM2).toBeGreaterThan(2000);
    expect(hr.storeys[0]!.areaM2).toBeLessThan(2250);
    expect(hr.geometricCapacityM2).toBeGreaterThan(low.geometricCapacityM2);
  });
  it('at least two feasible designs, never PASS with official_gis width', () => {
    expect(r.designs.filter((d) => d.feasible).length).toBeGreaterThanOrEqual(2);
    for (const d of r.designs) expect(d.verdict).not.toBe('PASS');
  });
  it('GIS width [9.5, 12.5] → high-rise access UNRESOLVED; surveyed 11 m → resolved', () => {
    for (const d of r.designs.filter((x) => x.regime === 'high_rise' && x.feasible)) expect(check(d, 'highrise_access').status).toBe('UNRESOLVED');
    const s = analyze(SOI22_SURVEYED_INPUT, CTX);
    for (const d of s.designs.filter((x) => x.regime === 'high_rise' && x.feasible)) expect(['PASS', 'CONDITIONAL']).toContain(check(d, 'highrise_access').status);
  });
  it('Σ storey gross = GFA; FAR within limit; parking provided ≥ required', () => {
    for (const d of r.designs.filter((x) => x.feasible)) {
      const sum = d.storeys.reduce((a, s) => a + s.grossM2, 0);
      expect(Math.abs(sum - d.metrics.gfaM2)).toBeLessThanOrEqual(1e-6 * sum);
      expect(d.metrics.farAchieved).toBeLessThanOrEqual(d.metrics.farLimit + 1e-9);
      expect(d.metrics.parkingProvided).toBeGreaterThanOrEqual(d.metrics.parkingRequired);
    }
  });
  it('analyze(SOI22) is fast (< 150 ms in CI; target 50 ms)', () => {
    for (let i = 0; i < 5; i++) analyze(SOI22_INPUT, CTX);
    const t: number[] = [];
    for (let i = 0; i < 9; i++) {
      const t0 = performance.now();
      analyze(SOI22_INPUT, CTX);
      t.push(performance.now() - t0);
    }
    t.sort((a, b) => a - b);
    const r2 = analyze(SOI22_INPUT, CTX);
    console.info(`[engine perf] analyze(SOI22_INPUT) min ${t[0]!.toFixed(1)} ms, median ${t[4]!.toFixed(1)} ms; parts ${JSON.stringify(r2.timingsMs)}`);
    // min, not mean: other test files run in parallel workers and steal CPU
    expect(t[0]!).toBeLessThan(150);
  });
});

describe('validation and edge cases', () => {
  it('bow-tie → SELF_INTERSECTION error with an edge index', () => {
    const r = analyze(mkInput(BOWTIE_RING, [front(0, 12)]), CTX);
    expect(r.ok).toBe(false);
    const i = r.issues.find((x) => x.code === 'SELF_INTERSECTION');
    expect(i?.severity).toBe('error');
    expect(i?.at?.edge).toBeTypeOf('number');
  });
  it('straddling plot: shares ≈ 56.9 / 43.1 (±1.5 pts) and manual review', () => {
    const r = analyze(mkInput(STRADDLE_RING, [front(3, 20)]), CTX);
    const z = r.zoning!;
    expect(z.requiresManualReview).toBe(true);
    expect(Math.abs(z.parts.find((p) => p.subzone === 'ย.10-4')!.share - 0.569)).toBeLessThanOrEqual(0.015);
    expect(Math.abs(z.parts.find((p) => p.subzone === 'พ.5-3')!.share - 0.431)).toBeLessThanOrEqual(0.015);
    for (const d of r.designs) expect(check(d, 'zone_split_review').status).toBe('UNRESOLVED');
  });
  it('10 × 10 m plot on a 5 m road: high-rise design infeasible, not invented', () => {
    const r = analyze(mkInput(rect(10, 10), [front(3, 5)]), CTX);
    console.log(JSON.stringify(r.issues), JSON.stringify(rect(10,10)));
    expect(r.ok).toBe(true);
    expect(r.envelopes!.high_rise.feasible).toBe(false);
    const hr = r.designs.filter((d) => d.regime === 'high_rise');
    expect(hr.length).toBeGreaterThan(0);
    for (const d of hr) {
      expect(d.feasible).toBe(false);
      expect(d.storeys).toHaveLength(0);
      expect(d.infeasibleReason).toMatch(/\S/);
      expect(['FAIL', 'UNRESOLVED']).toContain(d.verdict);
    }
  });
  it('disabling a rule ⇒ rules_disabled UNRESOLVED and the flag lists it', () => {
    const r = analyze({ ...SOI22_SURVEYED_INPUT, options: { ...SOI22_SURVEYED_INPUT.options, enabledEnvelopeRules: { ...ALL_RULES_ON, highrise_6m: false } } }, CTX);
    expect(r.flags.rulesDisabled).toEqual(['highrise_6m']);
    for (const d of r.designs) expect(check(d, 'rules_disabled').status).toBe('UNRESOLVED');
  });
  it('no frontage: warning, envelopes still computed, 2:1 noted as not applied', () => {
    const r = analyze(mkInput(rect(50, 50), []), CTX);
    expect(r.ok).toBe(true);
    expect(r.issues.find((i) => i.code === 'NO_FRONTAGE')?.severity).toBe('warning');
    expect(r.envelopes!.low_rise.feasible).toBe(true);
    expect(r.rules.find((x) => x.id === 'G3_height_plane_2to1')!.valueText).toMatch(/not applied/);
  });
  it('invalid frontage edge → BAD_FRONTAGE_EDGE error', () => {
    const r = analyze({ ...SOI22_INPUT, frontages: [{ ...SOI22_INPUT.frontages[0]!, edgeIndex: 7 }] }, CTX);
    expect(r.issues.some((i) => i.code === 'BAD_FRONTAGE_EDGE' && i.severity === 'error')).toBe(true);
  });
  it('a plot below 50 m² is rejected as TOO_SMALL', () => {
    const r = analyze(mkInput(rect(6, 6), [front(3, 12)]), CTX);
    expect(r.issues.some((i) => i.code === 'TOO_SMALL')).toBe(true);
  });
  it('wider road relaxes the 2:1 plane: more high-rise capacity', () => {
    const cap = (w: number) => analyze(mkInput(rect(60, 60), [front(3, w)]), CTX).envelopes!.high_rise.geometricCapacityM2;
    expect(cap(30)).toBeGreaterThan(cap(10));
  });
});

describe('independent checker', () => {
  it('a design storey poking outside the envelope is caught (FAIL)', () => {
    const r: EngineResult = analyze(SOI22_SURVEYED_INPUT, CTX);
    const d = r.designs.find((x) => x.feasible && x.regime === 'high_rise')!;
    const base = recheckDesign(SOI22_SURVEYED_INPUT, CTX, d)!;
    expect(check({ ...d, ...base }, 'envelope_containment').status).not.toBe('FAIL');
    // push the ground storey's first vertex 3 m toward the plot edge (into the 6 m band)
    const plotRing = SOI22_SURVEYED_INPUT.plot.ring;
    const s0 = d.storeys[0]!;
    const ring = s0.geometry[0]![0]!;
    const v = ring[0]!;
    const nearest = plotRing.reduce((a, b) => (Math.hypot(b[0] - v[0], b[1] - v[1]) < Math.hypot(a[0] - v[0], a[1] - v[1]) ? b : a));
    const moved: [number, number] = [v[0] + (nearest[0] - v[0]) * 0.6, v[1] + (nearest[1] - v[1]) * 0.6];
    const mutatedRing = ring.map((p, i) => (i === 0 || i === ring.length - 1 ? moved : p));
    const mutated = { ...d, storeys: [{ ...s0, geometry: [[mutatedRing]] }, ...d.storeys.slice(1)] };
    const res = recheckDesign(SOI22_SURVEYED_INPUT, CTX, mutated)!;
    expect(check({ ...d, ...res }, 'envelope_containment').status).toBe('FAIL');
    expect(res.verdict).toBe('FAIL');
  });

  it('a design whose GFA exceeds the FAR limit is caught (FAIL), even if storeys claim otherwise', () => {
    const r = analyze(SOI22_SURVEYED_INPUT, CTX);
    const d = r.designs.find((x) => x.feasible && x.id === 'podium_tower')!;
    // duplicate the top storeys well beyond FAR 8 (geometry is what counts, not grossM2)
    const extra = d.storeys.filter((s) => s.use === 'residential').map((s, i) => ({ ...s, index: 100 + i, zBottomM: s.zBottomM, zTopM: s.zTopM, grossM2: 0 }));
    const res = recheckDesign(SOI22_SURVEYED_INPUT, CTX, { ...d, storeys: [...d.storeys, ...extra] })!;
    expect(check({ ...d, ...res }, 'far').status).toBe('FAIL');
  });
});

describe('building types', () => {
  it('hotel > 80 keys on Soi 22: use permitted via the station route (CONDITIONAL, OSM platforms)', () => {
    const r = analyze({ ...SOI22_SURVEYED_INPUT, buildingType: 'hotel' }, CTX);
    const d = r.designs.find((x) => x.feasible && x.metrics.units > 80)!;
    const u = check(d, 'use_permitted');
    expect(u.status).toBe('CONDITIONAL');
    expect(u.reasons.join(' ')).toMatch(/Phrom Phong/);
    expect(r.designs.filter((x) => x.feasible && x.verdict !== 'FAIL').length).toBeGreaterThanOrEqual(2);
  });
  it('office: no units; parking from 1 per 60 m² office area', () => {
    const r = analyze({ ...SOI22_SURVEYED_INPUT, buildingType: 'office' }, CTX);
    for (const d of r.designs.filter((x) => x.feasible)) {
      expect(d.metrics.units).toBe(0);
      expect(d.metrics.parkingRequired).toBeGreaterThan(0);
    }
  });
});
