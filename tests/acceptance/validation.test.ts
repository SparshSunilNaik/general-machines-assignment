/**
 * Break-it inputs: invalid geometry, missing inputs, out-of-area plots. The engine must never throw,
 * must say what is wrong, and must never fabricate a feasible / passing design.
 */
import { describe, expect, it } from 'vitest';
import type { EngineResult, LngLat, ValidationIssue } from '../../src/contracts/engine';
import { BOWTIE_RING, SOI22_INPUT, SOI22_RING } from '../../src/contracts/fixtures/plots';
import { CHECK_PATTERNS, findChecks, frontage, input, RECT_WEST_EDGE, rectRing } from './helpers';
import { run, runInput } from './scenarios';

function codes(r: EngineResult): ValidationIssue['code'][] {
  return r.issues.map((i) => i.code);
}

function expectRejected(r: EngineResult, code: ValidationIssue['code']) {
  expect(r.ok, JSON.stringify(r.issues)).toBe(false);
  expect(codes(r)).toContain(code);
  const issue = r.issues.find((i) => i.code === code)!;
  expect(issue.severity).toBe('error');
  expect(issue.message).toMatch(/\S/);
  expect(r.designs).toHaveLength(0);
  expect(r.envelopes).toBeNull();
}

describe('self-intersection', () => {
  it('bow-tie ring → ok=false with SELF_INTERSECTION', () => {
    expectRejected(runInput(input(BOWTIE_RING, [frontage(0, 12)])), 'SELF_INTERSECTION');
  });

  it('bow-tie flags the crossing edges or vertex for highlighting', () => {
    const r = runInput(input(BOWTIE_RING, [frontage(0, 12)]));
    const issue = r.issues.find((i) => i.code === 'SELF_INTERSECTION');
    expect(issue?.at, 'SELF_INTERSECTION should say where (at.edge / at.vertex)').toBeDefined();
  });

  it('a concave plot that folds back over itself (figure-8 with 6 vertices) → SELF_INTERSECTION', () => {
    const [a, b, c, d] = rectRing(100.5653, 13.7324, 40, 40) as [LngLat, LngLat, LngLat, LngLat];
    // a → b → d → c is a bow-tie; add two mid-points to make it look "ordinary"
    const mid = (p: LngLat, q: LngLat): LngLat => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    expectRejected(runInput(input([a, mid(a, b), b, d, mid(d, c), c], [frontage(0, 12)])), 'SELF_INTERSECTION');
  });
});

describe('degenerate rings', () => {
  it('empty ring → TOO_FEW_VERTICES', () => {
    expectRejected(runInput(input([], [])), 'TOO_FEW_VERTICES');
  });

  it('two vertices → TOO_FEW_VERTICES', () => {
    expectRejected(runInput(input(SOI22_RING.slice(0, 2), [])), 'TOO_FEW_VERTICES');
  });

  it('collinear triangle → ZERO_AREA (or TOO_SMALL)', () => {
    const r = runInput(
      input(
        [
          [100.5651, 13.7324],
          [100.5653, 13.7324],
          [100.5655, 13.7324],
        ],
        [],
      ),
    );
    expect(r.ok).toBe(false);
    expect(codes(r).some((c) => c === 'ZERO_AREA' || c === 'TOO_SMALL'), codes(r).join()).toBe(true);
  });

  it('non-finite coordinates are rejected, not thrown', () => {
    const ring: LngLat[] = [...SOI22_RING.slice(0, 3), [Number.NaN, 13.73]];
    const r = runInput(input(ring, []));
    expect(r.ok).toBe(false);
  });

  it('duplicate consecutive vertex: either cleaned (same area) or flagged DUPLICATE_VERTEX — never a crash', () => {
    const ring = [SOI22_RING[0]!, SOI22_RING[0]!, ...SOI22_RING.slice(1)];
    const r = runInput({ ...SOI22_INPUT, plot: { ring, deedAreaM2: null }, frontages: [{ ...SOI22_INPUT.frontages[0]!, edgeIndex: 4 }] });
    if (r.ok) {
      const base = run('soi22_gis');
      expect(r.plot!.areaDrawnM2).toBeCloseTo(base.plot!.areaDrawnM2, 3);
    } else {
      expect(codes(r)).toContain('DUPLICATE_VERTEX');
    }
  });

  it('a closed ring (first = last) is handled: same area as the unclosed ring, or a clear issue', () => {
    const ring = [...SOI22_RING, SOI22_RING[0]!];
    const r = runInput({ ...SOI22_INPUT, plot: { ring, deedAreaM2: null } });
    if (r.ok) expect(r.plot!.areaDrawnM2).toBeCloseTo(run('soi22_gis').plot!.areaDrawnM2, 3);
    else expect(r.issues.length).toBeGreaterThan(0);
  });
});

describe('plots too small / too thin for what is asked', () => {
  it('6 × 6 m plot: no fabricated feasible high-rise design', () => {
    const r = run('tiny');
    if (!r.ok) {
      expect(codes(r)).toContain('TOO_SMALL');
      return;
    }
    expect(r.envelopes!.high_rise.feasible).toBe(false);
    expect(r.envelopes!.high_rise.infeasibleReason).toMatch(/\S/);
    for (const d of r.designs.filter((x) => x.regime === 'high_rise')) {
      expect(!d.feasible || d.verdict === 'FAIL', `${d.id} claims a feasible high-rise on 36 m²`).toBe(true);
    }
    for (const d of r.designs.filter((x) => x.feasible)) expect(d.metrics.gfaM2).toBeLessThan(36 * 8 + 1e-6);
  });

  it('3 m × 80 m sliver: no feasible high-rise; any feasible design has a positive footprint inside the plot', () => {
    const r = run('sliver');
    if (!r.ok) {
      expect(codes(r).some((c) => c === 'TOO_SMALL' || c === 'ZERO_AREA')).toBe(true);
      return;
    }
    expect(r.envelopes!.high_rise.feasible).toBe(false);
    for (const s of r.envelopes!.high_rise.storeys) expect(s.areaM2).toBeLessThan(1e-6);
    for (const d of r.designs) {
      if (d.regime === 'high_rise') expect(!d.feasible || d.verdict === 'FAIL', d.id).toBe(true);
      if (d.feasible) expect(d.metrics.footprintM2).toBeGreaterThan(0);
    }
  });

  it('1 m² plot is rejected or yields no feasible design', () => {
    const r = runInput(input(rectRing(100.5653, 13.7324, 1, 1), [frontage(RECT_WEST_EDGE, 12)]));
    if (r.ok) expect(r.designs.filter((d) => d.feasible && d.verdict !== 'FAIL')).toHaveLength(0);
    else expect(codes(r).some((c) => c === 'TOO_SMALL' || c === 'ZERO_AREA')).toBe(true);
  });

  it('a 0 m ROW does not crash and never passes access', () => {
    const r = runInput(input(SOI22_RING, [frontage(3, 0)]));
    for (const d of r.designs) for (const c of findChecks(d, CHECK_PATTERNS.access)) expect(c.status, `${d.id}/${c.id}`).not.toBe('PASS');
  });
});

describe('missing inputs', () => {
  it('no frontage → NO_FRONTAGE warning; access never PASS/CONDITIONAL; no design verdict PASS', () => {
    const r = run('soi27_31_no_frontage');
    const nf = r.issues.find((i) => i.code === 'NO_FRONTAGE');
    expect(nf, codes(r).join()).toBeDefined();
    expect(nf!.severity).toBe('warning');
    expect(r.designs.length, 'designs should still be shown, with access unresolved').toBeGreaterThan(0);
    for (const d of r.designs) {
      expect(d.verdict, d.id).not.toBe('PASS');
      const access = findChecks(d, CHECK_PATTERNS.access);
      if (d.regime === 'high_rise') expect(access.length, `${d.id} has no access check`).toBeGreaterThan(0);
      for (const c of access) expect(['FAIL', 'UNRESOLVED', 'NOT_APPLICABLE'], `${d.id}/${c.id}`).toContain(c.status);
      if (d.regime === 'high_rise') expect(access.some((c) => c.status === 'FAIL' || c.status === 'UNRESOLVED')).toBe(true);
    }
  });

  it('frontage on a non-existent edge → BAD_FRONTAGE_EDGE', () => {
    const r = runInput({ ...SOI22_INPUT, frontages: [{ ...SOI22_INPUT.frontages[0]!, edgeIndex: 99 }] });
    expect(codes(r)).toContain('BAD_FRONTAGE_EDGE');
    for (const d of r.designs) expect(d.verdict).not.toBe('PASS');
  });

  it('private road frontage → high-rise access FAIL or UNRESOLVED', () => {
    const r = runInput({ ...SOI22_INPUT, frontages: [frontage(3, 12, 'user_survey', { isPublic: false })] });
    for (const d of r.designs.filter((x) => x.regime === 'high_rise' && x.feasible)) {
      const access = findChecks(d, CHECK_PATTERNS.access);
      expect(access.length).toBeGreaterThan(0);
      for (const c of access) expect(['FAIL', 'UNRESOLVED'], `${d.id}/${c.id}`).toContain(c.status);
    }
  });

  it('no connector road → high-rise access never PASS (route test D25)', () => {
    const r = runInput({ ...SOI22_INPUT, frontages: [frontage(3, 12, 'user_survey', { connector: null })] });
    for (const d of r.designs.filter((x) => x.regime === 'high_rise')) {
      for (const c of findChecks(d, CHECK_PATTERNS.access)) expect(['FAIL', 'UNRESOLVED', 'NOT_APPLICABLE'], `${d.id}/${c.id}`).toContain(c.status);
    }
  });
});

describe('outside the supported area', () => {
  it('a plot in Chiang Mai → OUTSIDE_SUPPORTED_AREA, zoning unsupported, no PASS', () => {
    const r = runInput(input(rectRing(98.98, 18.79, 40, 40), [frontage(RECT_WEST_EDGE, 12)]));
    expect(codes(r)).toContain('OUTSIDE_SUPPORTED_AREA');
    if (r.zoning) expect(r.zoning.supported).toBe(false);
    for (const d of r.designs) expect(d.verdict).not.toBe('PASS');
  });

  it('a plot in a park zone (ส.) is not "supported" and gets no PASS', () => {
    // inside ส.-54 (Benjakitti / Queen Sirikit area) per the fixture
    const r = runInput(input(rectRing(100.5668, 13.7300, 30, 30), [frontage(RECT_WEST_EDGE, 12)]));
    if (r.zoning) expect(r.zoning.supported).toBe(false);
    for (const d of r.designs) expect(d.verdict).not.toBe('PASS');
  });

  it('a 10 ha plot is either rejected (TOO_LARGE) or computed — never throws', () => {
    const r = runInput(input(rectRing(100.5630, 13.7215, 316, 316), [frontage(RECT_WEST_EDGE, 30)]));
    expect(typeof r.ok).toBe('boolean');
  });
});
