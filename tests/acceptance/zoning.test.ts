/**
 * Zoning by polygon intersection, not centroid (D3): mixed plots → manual review, shares from the
 * official layer, FAR not blended, and something UNRESOLVED so no design can PASS.
 */
import { describe, expect, it } from 'vitest';
import { STRADDLE_EXPECTED_SHARES } from '../../src/contracts/fixtures/plots';
import { run } from './scenarios';

describe('single-zone plots', () => {
  it.each([
    ['soi22_gis', 'ย.10-7'],
    ['concave_l', 'ย.10-7'],
    ['big_square_condo', 'ย.10-7'],
    ['soi27_31_no_frontage', 'ย.10-4'],
  ])('%s → %s, FAR 8, OSR 4 %, supported, no manual review', (name, subzone) => {
    const z = run(name).zoning!;
    expect(z.primary?.subzone).toBe(subzone);
    expect(z.primary?.zone).toBe('ย.10');
    expect(z.primary?.far).toBe(8);
    expect(z.primary?.osrPct).toBe(4);
    expect(z.parts).toHaveLength(1);
    expect(z.parts[0]!.share).toBeCloseTo(1, 6);
    expect(z.requiresManualReview).toBe(false);
    expect(z.supported).toBe(true);
    expect(z.disclaimer).toMatch(/\S/);
  });
});

describe('plot straddling ย.10-4 / พ.5-3 (STRADDLE_RING)', () => {
  it('requires manual review, with reasons', () => {
    const z = run('straddle').zoning!;
    expect(z.requiresManualReview).toBe(true);
    expect(z.reviewReasons.length).toBeGreaterThan(0);
  });

  it('parts ≈ ย.10-4 56.9 % / พ.5-3 43.1 % (±1.5 %), shares sum to 1, areas sum to the plot', () => {
    const r = run('straddle');
    const z = r.zoning!;
    for (const [subzone, share] of Object.entries(STRADDLE_EXPECTED_SHARES)) {
      const part = z.parts.find((p) => p.subzone === subzone);
      expect(part, `missing ${subzone}; got ${z.parts.map((p) => p.subzone).join(', ')}`).toBeDefined();
      expect(Math.abs(part!.share - share), `${subzone} share ${part!.share}`).toBeLessThanOrEqual(0.015);
    }
    expect(z.parts.reduce((a, p) => a + p.share, 0)).toBeCloseTo(1, 3);
    expect(z.parts.reduce((a, p) => a + p.areaM2, 0) / r.plot!.areaDrawnM2).toBeCloseTo(1, 2);
    expect(z.primary?.subzone).toBe('ย.10-4');
  });

  it('the พ.5 part carries its own FAR (10) — FAR is not blended', () => {
    const z = run('straddle').zoning!;
    expect(z.parts.find((p) => p.subzone === 'พ.5-3')?.far).toBe(10);
    expect(z.parts.find((p) => p.subzone === 'ย.10-4')?.far).toBe(8);
    for (const d of run('straddle').designs) {
      expect([8, 10], `${d.id} farLimit ${d.metrics.farLimit} looks blended`).toContain(d.metrics.farLimit);
    }
  });

  it('some check is UNRESOLVED and no design verdict is PASS or CONDITIONAL', () => {
    const r = run('straddle');
    expect(r.designs.length).toBeGreaterThan(0);
    for (const d of r.designs) {
      expect(d.checks.some((c) => c.status === 'UNRESOLVED'), `${d.id}: no UNRESOLVED check on a split plot`).toBe(true);
      expect(['UNRESOLVED', 'FAIL']).toContain(d.verdict);
    }
  });
});
