/**
 * Legal thresholds observed through the public `analyze` contract (D23, D24):
 *   high-rise at H_class ≥ 23.00 m; extra-large at GFA ≥ 10,000.00 m²; access 18 m only when GFA > 30,000.00 m².
 * Storey heights are steered through options.designParams so storey tops land exactly on/around 23 m.
 */
import { describe, expect, it } from 'vitest';
import type { DesignParams, EngineResult } from '../../src/contracts/engine';
import { SOI22_SURVEYED_INPUT } from '../../src/contracts/fixtures/plots';
import { CHECK_PATTERNS, findChecks, frontage, input, numbersIn, RECT_WEST_EDGE } from './helpers';
import { BIG_RING, run, runInput } from './scenarios';

const EPS = 1e-6;

function withStoreys(p: Partial<DesignParams>): EngineResult {
  return runInput({ ...SOI22_SURVEYED_INPUT, options: { ...SOI22_SURVEYED_INPUT.options, designParams: p } });
}

describe('23 m: H_class 22.99 is low-rise, 23.00 is high-rise', () => {
  // ground 4.99 + 6 × 3.00 = 22.99 ;  ground 5.00 + 6 × 3.00 = 23.00
  it('ground 4.99 m + 3.00 m typical: the low-rise envelope reaches a storey top of 22.99 m', () => {
    const r = withStoreys({ groundStoreyHeightM: 4.99, typicalStoreyHeightM: 3 });
    const tops = r.envelopes!.low_rise.storeys.map((s) => s.zTopM);
    expect(tops.some((t) => Math.abs(t - 22.99) < 1e-6), `low-rise storey tops: ${tops.join(', ')}`).toBe(true);
    expect(r.envelopes!.low_rise.maxHeightM).toBeLessThan(23);
  });

  it('ground 5.00 m + 3.00 m typical: the 7th storey (top exactly 23.00 m) is excluded from low-rise', () => {
    const r = withStoreys({ groundStoreyHeightM: 5, typicalStoreyHeightM: 3 });
    const tops = r.envelopes!.low_rise.storeys.map((s) => s.zTopM);
    expect(Math.max(...tops)).toBeCloseTo(20, 6);
    expect(tops.every((t) => t < 23 - EPS)).toBe(true);
    const hrTops = r.envelopes!.high_rise.storeys.map((s) => s.zTopM);
    expect(hrTops.some((t) => Math.abs(t - 23) < 1e-6), `high-rise tops: ${hrTops.join(', ')}`).toBe(true);
  });

  it('a design whose H_class is exactly 23.00 is classed high-rise', () => {
    const r = withStoreys({ groundStoreyHeightM: 5, typicalStoreyHeightM: 3 });
    for (const d of r.designs) {
      if (Math.abs(d.metrics.heightClassM - 23) < 1e-9) expect(d.metrics.isHighRise, d.id).toBe(true);
      if (d.regime === 'low_rise' && d.feasible) expect(d.metrics.heightClassM).toBeLessThan(23 - EPS);
    }
  });

  it('parapet/plant does not make a 22.99 m building high-rise (H_class, not H_top)', () => {
    const r = withStoreys({ groundStoreyHeightM: 4.99, typicalStoreyHeightM: 3, parapetAndPlantM: 3 });
    const lr = r.designs.filter((d) => d.regime === 'low_rise' && d.feasible);
    for (const d of lr) {
      expect(d.metrics.isHighRise, d.id).toBe(false);
      expect(d.metrics.heightTopM).toBeCloseTo(d.metrics.heightClassM + 3, 6);
    }
  });
});

describe('10,000 m² (extra-large) and 30,000 m² (18 m access)', () => {
  const ALL = ['soi22_gis', 'soi22_surveyed', 'concave_l', 'big_square_condo', 'big_square_office', 'big_square_hotel'];

  it('isExtraLarge ⇔ GFA ≥ 10,000.00 (or any storey ≥ 10,000.00) on every generated design', () => {
    for (const name of ALL) {
      for (const d of run(name).designs) {
        const anyStorey = d.storeys.some((s) => s.grossM2 >= 10_000 - EPS);
        if (d.metrics.gfaM2 >= 10_000 - EPS || anyStorey) expect(d.metrics.isExtraLarge, `${name}/${d.id}`).toBe(true);
        if (d.metrics.gfaM2 < 10_000 - EPS && !anyStorey && d.storeys.every((s) => s.countsTowardFar))
          expect(d.metrics.isExtraLarge, `${name}/${d.id}`).toBe(false);
      }
    }
  });

  it('a 100 × 100 m plot at FAR 8 produces at least one high-rise design above 30,000 m²', () => {
    const big = run('big_square_condo').designs.filter((d) => d.regime === 'high_rise' && d.feasible);
    expect(Math.max(0, ...big.map((d) => d.metrics.gfaM2))).toBeGreaterThan(30_000);
  });

  it('access requirement mentions 18 m iff GFA > 30,000 m² (else 10 m)', () => {
    let checked = 0;
    for (const name of ALL) {
      for (const d of run(name).designs) {
        for (const c of findChecks(d, CHECK_PATTERNS.access)) {
          if (c.status === 'NOT_APPLICABLE') continue;
          const nums = numbersIn(c.required);
          checked++;
          if (d.metrics.gfaM2 > 30_000 + EPS) {
            expect(nums, `${name}/${d.id} gfa=${d.metrics.gfaM2}: "${c.required}"`).toContain(18);
          } else {
            expect(nums, `${name}/${d.id} gfa=${d.metrics.gfaM2}: "${c.required}"`).toContain(10);
            expect(nums, `${name}/${d.id} gfa=${d.metrics.gfaM2}: "${c.required}"`).not.toContain(18);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('above 30,000 m²: a 30 m surveyed road satisfies the width part, a 12 m one FAILS', () => {
    const big = run('big_square_condo').designs.filter((d) => d.regime === 'high_rise' && d.feasible && d.metrics.gfaM2 > 30_000);
    expect(big.length).toBeGreaterThan(0);
    for (const d of big) for (const c of findChecks(d, CHECK_PATTERNS.access)) expect(['PASS', 'CONDITIONAL'], `${d.id}/${c.id}`).toContain(c.status);

    const narrow = runInput(input(BIG_RING, [frontage(RECT_WEST_EDGE, 12)]));
    const narrowBig = narrow.designs.filter((d) => d.regime === 'high_rise' && d.feasible && d.metrics.gfaM2 > 30_000);
    for (const d of narrowBig) {
      const access = findChecks(d, CHECK_PATTERNS.access);
      expect(access.length).toBeGreaterThan(0);
      for (const c of access) expect(c.status, `${d.id}/${c.id}: 12 m road, GFA ${d.metrics.gfaM2}`).toBe('FAIL');
    }
  });
});
