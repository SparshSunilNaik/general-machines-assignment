/**
 * Universal invariants: must hold for EVERY scenario (concave, multi-frontage, tiny, sliver,
 * mixed-zone, no-frontage, every building type). Black-box: only `analyze` + fixtures.
 */
import { describe, expect, it } from 'vitest';
import type { Design, EngineResult, Envelope, Regime } from '../../src/contracts/engine';
import {
  approx,
  areaOutside,
  expectedVerdict,
  lngLatMultiArea,
  plotAreaM2,
  VERIFIED_SOURCES,
  verdictRank,
} from './helpers';
import { run, SCENARIO_NAMES, SCENARIOS } from './scenarios';

const EPS = 1e-6;
const REGIMES: Regime[] = ['low_rise', 'high_rise'];

function okResult(name: string): EngineResult & { envelopes: Record<Regime, Envelope> } {
  const r = run(name);
  expect(r.ok, `${name}: ok=false, issues=${JSON.stringify(r.issues)}`).toBe(true);
  expect(r.envelopes, `${name}: envelopes null`).not.toBeNull();
  return r as EngineResult & { envelopes: Record<Regime, Envelope> };
}

/** Scenarios expected to be valid (ok=true). tiny/sliver may legitimately be rejected as TOO_SMALL. */
const VALID = SCENARIO_NAMES.filter((n) => !['tiny', 'sliver'].includes(n));

describe.each(SCENARIO_NAMES)('scenario %s — never throws, well-formed result', (name) => {
  it('returns a result object with engineVersion and timings', () => {
    const r = run(name);
    expect(typeof r.ok).toBe('boolean');
    expect(Array.isArray(r.issues)).toBe(true);
    expect(r.engineVersion).toMatch(/\S/);
    expect(r.timingsMs.total).toBeGreaterThanOrEqual(0);
    if (!r.ok) {
      expect(r.issues.some((i) => i.severity === 'error'), 'ok=false needs a blocking error issue').toBe(true);
      expect(r.designs).toHaveLength(0);
      expect(r.envelopes).toBeNull();
    }
  });

  it('every issue has a message', () => {
    for (const i of run(name).issues) expect(i.message.trim().length, JSON.stringify(i)).toBeGreaterThan(0);
  });
});

describe.each(VALID)('scenario %s — plot summary', (name) => {
  it('drawn area matches an independent UTM 47N shoelace area (±0.5 %)', () => {
    const r = okResult(name);
    const mine = plotAreaM2(SCENARIOS[name]!.plot.ring);
    expect(Math.abs(r.plot!.areaDrawnM2 - mine) / mine).toBeLessThan(0.005);
  });

  it('area for FAR is the deed area when given, else the drawn area; rai-ngan-wah adds up', () => {
    const r = okResult(name);
    const deed = SCENARIOS[name]!.plot.deedAreaM2;
    const p = r.plot!;
    if (deed != null) {
      expect(p.areaForFarSource).toBe('deed');
      expect(p.areaForFarM2).toBeCloseTo(deed, 6);
    } else {
      expect(p.areaForFarSource).toBe('drawn');
      expect(p.areaForFarM2).toBeCloseTo(p.areaDrawnM2, 6);
    }
    const { rai, ngan, sqWah } = p.raiNganWah;
    // sq wah may be fractional or rounded to the nearest unit (±2 m²)
    expect(Math.abs(rai * 1600 + ngan * 400 + sqWah * 4 - p.areaForFarM2)).toBeLessThanOrEqual(2);
    expect(ngan).toBeLessThan(4);
    expect(sqWah).toBeLessThan(100);
  });

  it('one edge entry per ring vertex', () => {
    const r = okResult(name);
    expect(r.plot!.edges).toHaveLength(SCENARIOS[name]!.plot.ring.length);
  });
});

describe.each(VALID)('scenario %s — envelopes', (name) => {
  it.each(REGIMES)('%s: every storey area ≤ plot area, matches its own geometry, never grows with height', (regime) => {
    const r = okResult(name);
    const env = r.envelopes[regime];
    const plotArea = r.plot!.areaDrawnM2;
    let prev = Infinity;
    for (const s of env.storeys) {
      expect(s.areaM2, `storey ${s.index}`).toBeLessThanOrEqual(plotArea * (1 + EPS));
      expect(s.areaM2).toBeGreaterThanOrEqual(0);
      expect(s.zTopM).toBeGreaterThan(s.zBottomM);
      const geomArea = lngLatMultiArea(s.geometry);
      expect(Math.abs(geomArea - s.areaM2), `storey ${s.index} geometry area ${geomArea} vs reported ${s.areaM2}`).toBeLessThanOrEqual(
        Math.max(0.5, 0.005 * s.areaM2),
      );
      expect(s.areaM2, `storey ${s.index} larger than the storey below`).toBeLessThanOrEqual(prev + 1e-3);
      prev = s.areaM2;
    }
  });

  it.each(REGIMES)('%s: envelope storey geometry lies inside the plot', (regime) => {
    const r = okResult(name);
    const plot = [[SCENARIOS[name]!.plot.ring]];
    for (const s of r.envelopes[regime].storeys) {
      expect(areaOutside(s.geometry, plot), `storey ${s.index} leaks outside the plot`).toBeLessThan(0.05);
    }
  });

  it('low-rise envelope never reaches 23 m (H_class < 23.00)', () => {
    const env = okResult(name).envelopes.low_rise;
    expect(env.regime).toBe('low_rise');
    for (const s of env.storeys) expect(s.zTopM).toBeLessThan(23 - EPS);
  });

  it('infeasible envelopes explain why', () => {
    const r = okResult(name);
    for (const regime of REGIMES) {
      const env = r.envelopes[regime];
      if (!env.feasible) expect(env.infeasibleReason ?? '', regime).toMatch(/\S/);
    }
  });
});

function designsOf(name: string): Design[] {
  return okResult(name).designs;
}

describe.each(VALID)('scenario %s — designs', (name) => {
  it('design ids are unique; infeasible designs explain why', () => {
    const ds = designsOf(name);
    expect(new Set(ds.map((d) => d.id)).size).toBe(ds.length);
    for (const d of ds) if (!d.feasible) expect(d.infeasibleReason ?? '', d.id).toMatch(/\S/);
  });

  it('floor areas add up: Σ grossM2 (countsTowardFar) = gfaM2; FAR = gfa / areaForFar', () => {
    const r = okResult(name);
    for (const d of r.designs) {
      const sum = d.storeys.filter((s) => s.countsTowardFar).reduce((a, s) => a + s.grossM2, 0);
      expect(Math.abs(sum - d.metrics.gfaM2), `${d.id}: Σ=${sum} gfa=${d.metrics.gfaM2}`).toBeLessThanOrEqual(1e-6 * Math.max(1, sum));
      expect(d.metrics.farAchieved).toBeCloseTo(d.metrics.gfaM2 / r.plot!.areaForFarM2, 9);
      for (const s of d.storeys) {
        expect(s.grossM2, `${d.id} storey ${s.index}`).toBeGreaterThanOrEqual(0);
        expect(s.balconyM2).toBeGreaterThanOrEqual(0);
        expect(s.balconyM2, `${d.id} storey ${s.index}: balcony must be part of gross`).toBeLessThanOrEqual(s.grossM2 + EPS);
        expect(Math.abs(lngLatMultiArea(s.geometry) - s.grossM2), `${d.id} storey ${s.index}: slab geometry vs grossM2`).toBeLessThanOrEqual(
          Math.max(0.5, 0.01 * s.grossM2) + s.balconyM2,
        );
      }
    }
  });

  it('storey bookkeeping: heights, counts, no habitable basements', () => {
    for (const d of designsOf(name)) {
      if (!d.feasible) continue;
      const above = d.storeys.filter((s) => s.index >= 0);
      const below = d.storeys.filter((s) => s.index < 0);
      // a rooftop plant storey (if modelled as a storey) does not count toward H_class or the storey count
      const occupied = above.filter((s) => s.use !== 'plant');
      const topOccupied = Math.max(...occupied.map((s) => s.zTopM));
      const topAll = Math.max(...above.map((s) => s.zTopM));
      // One floor may carry two uses (e.g. rear parking + front residential) as two records with the same index,
      // so storey counts are counts of DISTINCT floor indices.
      const distinct = (xs: typeof above) => new Set(xs.map((s) => s.index)).size;
      expect([distinct(above), distinct(occupied)], `${d.id} storeysAbove`).toContain(d.metrics.storeysAbove);
      expect(d.metrics.storeysBelow, d.id).toBe(distinct(below));
      expect(d.metrics.heightClassM, `${d.id}: H_class ≥ top of highest occupied storey`).toBeGreaterThanOrEqual(topOccupied - EPS);
      expect(d.metrics.heightClassM, `${d.id}: H_class ≤ top of highest storey`).toBeLessThanOrEqual(topAll + EPS);
      expect(d.metrics.heightTopM).toBeGreaterThanOrEqual(d.metrics.heightClassM - EPS);
      for (const s of d.storeys) expect(s.zTopM).toBeGreaterThan(s.zBottomM);
      for (const s of below) expect(['parking', 'plant'], `${d.id}: basement ${s.index} use ${s.use}`).toContain(s.use);
    }
  });

  it('feasible designs: FAR ≤ limit, open space required ≥ OSR × GFA, permeable ≥ 50 % of that', () => {
    const r = okResult(name);
    for (const d of r.designs) {
      if (!d.feasible) continue;
      const m = d.metrics;
      expect(m.gfaM2, d.id).toBeGreaterThan(0);
      if (d.verdict !== 'FAIL') expect(m.farAchieved, `${d.id} exceeds FAR without FAIL`).toBeLessThanOrEqual(m.farLimit + 1e-9);
      const osrPct = r.zoning!.primary!.osrPct;
      expect(m.openSpaceRequiredM2, `${d.id}: OSR from GFA`).toBeGreaterThanOrEqual((osrPct / 100) * m.gfaM2 - EPS);
      expect(m.permeableRequiredM2).toBeGreaterThanOrEqual(0.5 * (osrPct / 100) * m.gfaM2 - EPS);
      expect(m.openSpaceM2).toBeLessThanOrEqual(r.plot!.areaDrawnM2 + EPS);
      expect(m.footprintM2).toBeLessThanOrEqual(r.plot!.areaDrawnM2 + EPS);
    }
  });

  it('FAR limit comes from the zone, not the envelope', () => {
    const r = okResult(name);
    if (r.zoning!.requiresManualReview) return; // mixed zone: FAR not blended (D3), covered in zoning.test.ts
    for (const d of r.designs) expect(d.metrics.farLimit, d.id).toBe(r.zoning!.primary!.far);
  });

  it('regime-consistent classification (H_class ≥ 23 ⇔ high-rise; GFA ≥ 10,000 ⇒ extra-large)', () => {
    for (const d of designsOf(name)) {
      const m = d.metrics;
      expect(m.isHighRise, `${d.id} H_class=${m.heightClassM}`).toBe(m.heightClassM >= 23 - EPS);
      const maxStorey = Math.max(0, ...d.storeys.map((s) => s.grossM2));
      const allGross = d.storeys.reduce((a, s) => a + s.grossM2, 0);
      if (m.gfaM2 >= 10_000 - EPS || maxStorey >= 10_000 - EPS) expect(m.isExtraLarge, d.id).toBe(true);
      if (allGross < 10_000 - EPS && maxStorey < 10_000 - EPS) expect(m.isExtraLarge, d.id).toBe(false);
      if (d.regime === 'low_rise' && d.feasible) {
        expect(m.isHighRise, `${d.id}: low-rise design classed high-rise`).toBe(false);
        expect(m.isExtraLarge, `${d.id}: low-rise design is extra-large`).toBe(false);
      }
    }
  });

  it('every design storey (above ground) sits inside the envelope of its regime at that height', () => {
    const r = okResult(name);
    for (const d of r.designs) {
      if (!d.feasible) continue;
      const env = r.envelopes[d.regime];
      for (const s of d.storeys.filter((x) => x.index >= 0)) {
        // Envelope slice at this storey's top. If the design uses a different storey grid, fall back to the
        // slice just below (footprint(h) ⊆ footprint(lower h), so this is a necessary condition — no false FAILs).
        const maxTop = Math.max(...env.storeys.map((e) => e.zTopM));
        expect(s.zTopM, `${d.id} storey ${s.index} (top ${s.zTopM} m) is above the ${d.regime} envelope (max ${maxTop} m)`).toBeLessThanOrEqual(maxTop + 1e-3);
        const exact = env.storeys.find((e) => Math.abs(e.zTopM - s.zTopM) <= 1e-3);
        const below = env.storeys.filter((e) => e.zTopM < s.zTopM).sort((a, b) => b.zTopM - a.zTopM)[0];
        const slice = exact ?? below ?? env.storeys[0];
        expect(slice, `${d.id}: ${d.regime} envelope has no storeys`).toBeDefined();
        expect(s.grossM2 - s.balconyM2, `${d.id} storey ${s.index} area > envelope slice area`).toBeLessThanOrEqual(slice!.areaM2 + 0.05);
        const leak = areaOutside(s.geometry, slice!.geometry);
        expect(leak, `${d.id} storey ${s.index}: ${leak.toFixed(3)} m² outside the envelope`).toBeLessThan(0.1 + 0.001 * s.grossM2);
      }
    }
  });

  it('generated feasible designs carry an envelope-containment check that is not FAIL', () => {
    for (const d of designsOf(name)) {
      if (!d.feasible) continue;
      const c = d.checks.find((x) => /contain/i.test(x.id));
      expect(c, `${d.id} has no containment check (ids: ${d.checks.map((x) => x.id).join(', ')})`).toBeDefined();
      expect(c!.status, d.id).not.toBe('FAIL');
    }
  });
});

describe.each(VALID)('scenario %s — check honesty (D12)', (name) => {
  it('verdict is never stronger than the weakest check', () => {
    for (const d of designsOf(name)) {
      expect(verdictRank(d.verdict), `${d.id}: verdict ${d.verdict} vs checks`).toBeLessThanOrEqual(verdictRank(expectedVerdict(d.checks)));
    }
  });

  it('PASS only with a VERIFIED_PRIMARY rule and verified inputs', () => {
    for (const d of designsOf(name)) {
      for (const c of d.checks) {
        if (c.status !== 'PASS') continue;
        expect(c.ruleConfidence, `${d.id}/${c.id}`).toBe('VERIFIED_PRIMARY');
        for (const inp of c.inputsUsed) expect(VERIFIED_SOURCES, `${d.id}/${c.id} input ${inp.name}`).toContain(inp.source);
      }
    }
  });

  it('every non-PASS check says why; every check is cited', () => {
    for (const d of designsOf(name)) {
      for (const c of d.checks) {
        if (c.status === 'CONDITIONAL' || c.status === 'FAIL' || c.status === 'UNRESOLVED') {
          expect(c.reasons.length, `${d.id}/${c.id} ${c.status} without reasons`).toBeGreaterThan(0);
        }
        expect(c.title).toMatch(/\S/);
        if (c.status !== 'NOT_APPLICABLE') expect(c.citations.length, `${d.id}/${c.id} uncited`).toBeGreaterThan(0);
      }
    }
  });

  it('FAR check is not PASS when the land area is only drawn (D14)', () => {
    const r = okResult(name);
    if (r.plot!.areaForFarSource !== 'drawn') return;
    for (const d of r.designs) {
      const far = d.checks.find((c) => c.id === 'far' || /(^|_)far(_|$)/.test(c.id));
      if (far) expect(far.status, d.id).not.toBe('PASS');
    }
  });

  it('rules panel: every rule has a value, a citation (instrument + clause) and a confidence tag', () => {
    const r = okResult(name);
    expect(r.rules.length).toBeGreaterThan(0);
    for (const rule of r.rules) {
      expect(rule.valueText, rule.id).toMatch(/\S/);
      expect(rule.citations.length, `${rule.id} uncited`).toBeGreaterThan(0);
      for (const c of rule.citations) {
        expect(c.instrument, rule.id).toMatch(/\S/);
        expect(c.clause, rule.id).toMatch(/\S/);
        expect(['VERIFIED_PRIMARY', 'SECONDARY_ONLY', 'INTERPRETATION', 'UNVERIFIED']).toContain(c.confidence);
      }
    }
  });

  it('usesUnverifiedInputs flag is raised whenever a frontage source is unverified', () => {
    const r = okResult(name);
    const fr = SCENARIOS[name]!.frontages;
    const unverified = fr.some((f) => !VERIFIED_SOURCES.includes(f.rowWidthSource) || !VERIFIED_SOURCES.includes(f.isPublicSource));
    if (unverified) expect(r.flags.usesUnverifiedInputs).toBe(true);
  });
});

describe('at least two designs for an ordinary plot (acceptance §4)', () => {
  it.each(['soi22_gis', 'soi22_surveyed', 'concave_l', 'big_square_condo'])('%s', (name) => {
    const ds = designsOf(name);
    expect(ds.length).toBeGreaterThanOrEqual(2);
    expect(ds.filter((d) => d.feasible).length, `${name}: feasible designs`).toBeGreaterThanOrEqual(1);
    const regimes = new Set(ds.map((d) => d.regime));
    expect(regimes.has('low_rise') && regimes.has('high_rise'), `${name}: both regimes offered`).toBe(true);
  });
});

describe('concave L plot (holes/splits allowed)', () => {
  it('drawn area ≈ 60×60 − 30×30 m², envelope smaller than plot at every storey', () => {
    const r = okResult('concave_l');
    expect(r.plot!.areaDrawnM2).toBeGreaterThan(2400);
    expect(r.plot!.areaDrawnM2).toBeLessThan(3000);
    for (const regime of REGIMES) {
      for (const s of r.envelopes[regime].storeys) expect(s.areaM2).toBeLessThan(r.plot!.areaDrawnM2);
    }
    // a 6 m band on every edge of the L leaves a concave footprint, still non-empty at ground
    expect(r.envelopes.high_rise.storeys[0]?.areaM2 ?? 0).toBeGreaterThan(0);
  });

  it('two frontages: each frontage gets its own road-setback treatment and the 2:1 plane (all_frontages mode)', () => {
    const one = okResult('concave_l');
    const two = okResult('concave_l_two_frontages');
    expect(approx(one.plot!.areaDrawnM2, two.plot!.areaDrawnM2, 1e-6)).toBe(true);
    const layer = (r: typeof one) => r.envelopes.low_rise.ruleLayers.filter((l) => l.ruleId === 'road_setback').reduce((a, l) => a + l.areaM2, 0);
    expect(layer(two), 'second frontage adds road-setback area').toBeGreaterThan(layer(one));
  });
});
