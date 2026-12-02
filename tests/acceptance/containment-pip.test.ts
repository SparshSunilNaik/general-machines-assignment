/**
 * Coordinator's independent containment check — no polygon clipping at all.
 * Every vertex of every design storey must lie inside (or within 2 cm of) the envelope storey of the same index,
 * and inside the plot. Uses even-odd point-in-polygon on UTM-projected coordinates + point-segment distance.
 */
import proj4 from 'proj4';
import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/engine';
import type { EngineInput, LngLat, MultiPolygonLngLat } from '../../src/contracts/engine';
import { CONCAVE_L_RING, CORRIDOR_CONTEXT, SOI22_INPUT, SOI22_SURVEYED_INPUT } from '../../src/contracts/fixtures/plots';

const UTM = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
const p = (ll: LngLat) => proj4('WGS84', UTM, ll) as [number, number];

function segDist(q: [number, number], a: [number, number], b: [number, number]) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const L = vx * vx + vy * vy;
  const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L));
  return Math.hypot(q[0] - (a[0] + t * vx), q[1] - (a[1] + t * vy));
}
function inside(q: [number, number], mp: MultiPolygonLngLat, tol = 0.02): boolean {
  let parity = false, minD = Infinity;
  for (const poly of mp) for (const ring of poly) {
    const r = ring.map(p);
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i]!, [xj, yj] = r[j]!;
      if ((yi > q[1]) !== (yj > q[1]) && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi) parity = !parity;
      minD = Math.min(minD, segDist(q, r[j]!, r[i]!));
    }
  }
  return parity || minD <= tol;
}

const concave: EngineInput = {
  ...SOI22_SURVEYED_INPUT,
  plot: { ring: CONCAVE_L_RING, deedAreaM2: null },
  frontages: [{ ...SOI22_SURVEYED_INPUT.frontages[0]!, edgeIndex: 5 }],
};
const cases: [string, EngineInput][] = [
  ['soi22-gis', SOI22_INPUT],
  ['soi22-surveyed', SOI22_SURVEYED_INPUT],
  ['concave-L', concave],
  ['soi22-hotel', { ...SOI22_SURVEYED_INPUT, buildingType: 'hotel' }],
  ['soi22-office', { ...SOI22_SURVEYED_INPUT, buildingType: 'office' }],
];

describe('independent vertex containment (point-in-polygon, no clipping)', () => {
  it.each(cases)('%s: every design vertex lies inside its envelope storey and the plot', (_n, input) => {
    const r = analyze(input, CORRIDOR_CONTEXT);
    expect(r.ok).toBe(true);
    const plotMp: MultiPolygonLngLat = [[[...input.plot.ring, input.plot.ring[0]!]]];
    let checked = 0;
    for (const d of r.designs.filter((x) => x.feasible)) {
      const env = r.envelopes![d.regime];
      for (const s of d.storeys) {
        const es = env.storeys.find((e) => e.index === Math.max(0, s.index)); // basements share the ground band set
        for (const poly of s.geometry) for (const ring of poly) for (const v of ring) {
          const q = p(v);
          expect(inside(q, plotMp), `${d.id} storey ${s.index} vertex outside plot`).toBe(true);
          if (es && s.index >= 0) expect(inside(q, es.geometry), `${d.id} storey ${s.index} vertex outside envelope`).toBe(true);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
