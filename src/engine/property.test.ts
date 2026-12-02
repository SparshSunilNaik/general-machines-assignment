/**
 * Property tests over random simple plots (star-shaped/radial, L and U shapes) around a point in
 * ย.10-7: no engine errors, envelope ⊂ plot, monotone high-rise storeys, floor areas add up, FAR
 * within limit, never a PASS from unverified inputs.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { EngineInput, InputSource } from '../contracts/engine';
import { CORRIDOR_CONTEXT } from '../contracts/fixtures/plots';
import { analyze } from './index';
import { Projector } from './geo/project';
import { difference } from './geo/clip';
import { mpolyArea } from './geo/polygon';
import { front, metricRing, mkInput } from './testUtil';

const arbStar = fc
  .array(fc.double({ min: 10, max: 55, noNaN: true }), { minLength: 3, maxLength: 11 })
  .map((radii) => ({
    pts: radii.map((r, i) => [r * Math.cos((2 * Math.PI * i) / radii.length), r * Math.sin((2 * Math.PI * i) / radii.length)] as [number, number]),
  }));

const arbL = fc
  .record({ w: fc.double({ min: 25, max: 90, noNaN: true }), h: fc.double({ min: 25, max: 90, noNaN: true }), fx: fc.double({ min: 0.25, max: 0.75, noNaN: true }), fy: fc.double({ min: 0.25, max: 0.75, noNaN: true }) })
  .map(({ w, h, fx, fy }) => ({
    pts: [
      [0, 0],
      [w, 0],
      [w, h * fy],
      [w * fx, h * fy],
      [w * fx, h],
      [0, h],
    ] as [number, number][],
  }));

const arbU = fc
  .record({ w: fc.double({ min: 40, max: 90, noNaN: true }), h: fc.double({ min: 30, max: 80, noNaN: true }), notch: fc.double({ min: 0.2, max: 0.5, noNaN: true }) })
  .map(({ w, h, notch }) => {
    const a = w * (0.5 - notch / 2);
    const b = w * (0.5 + notch / 2);
    return {
      pts: [
        [0, 0],
        [w, 0],
        [w, h],
        [b, h],
        [b, h * 0.4],
        [a, h * 0.4],
        [a, h],
        [0, h],
      ] as [number, number][],
    };
  });

const SOURCES: InputSource[] = ['user_survey', 'official_list', 'official_gis', 'osm_measured', 'estimated', 'default'];

const arbInput = fc
  .record({
    shape: fc.oneof(arbStar, arbL, arbU),
    edge: fc.nat(20),
    wMin: fc.double({ min: 3, max: 35, noNaN: true }),
    wSpan: fc.oneof(fc.constant(0), fc.double({ min: 0, max: 4, noNaN: true })),
    src: fc.constantFrom(...SOURCES),
    type: fc.constantFrom('condominium' as const, 'hotel' as const, 'office' as const),
    corner: fc.constantFrom('all_frontages' as const, 'wider_road_governs' as const),
    second: fc.boolean(),
  })
  .map(({ shape, edge, wMin, wSpan, src, type, corner, second }): EngineInput => {
    const ring = metricRing(shape.pts);
    const n = ring.length;
    const fronts = [front(edge % n, { min: wMin, max: wMin + wSpan }, src)];
    if (second) fronts.push(front((edge + 2) % n, { min: wMin + 5, max: wMin + 5 + wSpan }, src));
    return mkInput(ring, fronts, { buildingType: type, options: { enabledEnvelopeRules: mkInput([], []).options.enabledEnvelopeRules, cornerMode: corner } });
  });

describe('engine properties on random plots', () => {
  it(
    'well-formed results, envelope ⊂ plot, storeys monotone, Σ gross = GFA, FAR ≤ limit, no unearned PASS',
    () => {
      fc.assert(
        fc.property(arbInput, (inp) => {
          const r = analyze(inp, CORRIDOR_CONTEXT);
          const err = r.issues.find((i) => i.severity === 'error');
          if (err) throw new Error(`unexpected error: ${err.message}`);
          const proj = Projector.fromLngLat(inp.plot.ring[0]!);
          const plot = [[inp.plot.ring.map((p) => proj.toLocal(p))]];
          for (const regime of ['low_rise', 'high_rise'] as const) {
            const env = r.envelopes![regime];
            let prev = Infinity;
            for (const s of env.storeys) {
              const g = proj.mpolyFromLngLat(s.geometry);
              const leak = mpolyArea(difference(g, plot));
              if (leak > 0.01) throw new Error(`${regime} storey ${s.index} leaks ${leak} m²`);
              // only monotone rules act on the high-rise envelope (all-round distances + a growing 2:1 band)
              if (regime === 'high_rise' && s.areaM2 > prev + 1e-6) throw new Error(`high-rise storey ${s.index} grows`);
              prev = s.areaM2;
            }
          }
          const unverified = inp.frontages.some((f) => f.rowWidthSource !== 'user_survey' && f.rowWidthSource !== 'official_list');
          for (const d of r.designs) {
            const sum = d.storeys.filter((s) => s.countsTowardFar).reduce((a, s) => a + s.grossM2, 0);
            if (Math.abs(sum - d.metrics.gfaM2) > 1e-6 * Math.max(1, sum)) throw new Error(`${d.id}: Σ ${sum} ≠ GFA ${d.metrics.gfaM2}`);
            if (d.feasible && d.metrics.farAchieved > d.metrics.farLimit + 1e-9) throw new Error(`${d.id}: FAR ${d.metrics.farAchieved}`);
            if (d.feasible && d.checks.find((c) => c.id === 'envelope_containment')?.status === 'FAIL')
              throw new Error(`${d.id}: generated design fails its own containment check`);
            if (unverified && d.verdict === 'PASS') throw new Error(`${d.id}: PASS with unverified ROW`);
            if (!d.feasible && d.storeys.length > 0) throw new Error(`${d.id}: infeasible design with storeys`);
          }
          return true;
        }),
        { numRuns: 120, seed: 20261203 },
      );
    },
    240_000,
  );
});

describe('regression: polyclip robustness on overlapping bands', () => {
  it.each([8, 10, 12, 14, 20, 60])('%s m square plot never errors', (w) => {
    for (const W of [0, 5, 9.99, 10, 30]) {
      const r = analyze(
        mkInput(
          metricRing([
            [0, 0],
            [w, 0],
            [w, w],
            [0, w],
          ]),
          [front(3, W)],
        ),
        CORRIDOR_CONTEXT,
      );
      expect(r.issues.filter((i) => i.severity === 'error').map((i) => i.message)).toEqual(w * w < 50 ? [expect.stringMatching(/50 m²/)] : []);
    }
  });
});
