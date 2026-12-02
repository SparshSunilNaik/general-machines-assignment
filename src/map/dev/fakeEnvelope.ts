/**
 * DEV-ONLY fake envelope / design for visual development of the map before the engine lands.
 * NOT the legal envelope: a convex half-plane inset of the plot with made-up setbacks, plus a deliberate
 * courtyard hole and a two-part split so that holes and multi-part storeys are exercised. Never import this
 * from app code.
 */
import type { Design, DesignStorey, Envelope, EnvelopeStorey, LngLat, MultiPolygonLngLat, StoreyUse } from '../../contracts/engine';
import { metresPerDegree, openRing, ringCentroid, signedAreaM2 } from '../geometry';

type XY = [number, number];

function toXY(ring: LngLat[], o: LngLat): XY[] {
  const m = metresPerDegree(o[1]);
  return ring.map((p) => [(p[0] - o[0]) * m.lon, (p[1] - o[1]) * m.lat]);
}
function toLL(ring: XY[], o: LngLat): LngLat[] {
  const m = metresPerDegree(o[1]);
  return ring.map((p) => [o[0] + p[0] / m.lon, o[1] + p[1] / m.lat]);
}

/** Sutherland–Hodgman clip of a polygon by the half-plane on the inner side of edge (a,b) offset by d. */
function clipHalfPlane(poly: XY[], a: XY, b: XY, d: number, ccw: boolean): XY[] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  // inward normal
  const nx = (ccw ? -dy : dy) / len;
  const ny = (ccw ? dx : -dx) / len;
  const f = (p: XY) => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny - d;
  const out: XY[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const fp = f(p);
    const fq = f(q);
    if (fp >= 0) out.push(p);
    if (fp >= 0 !== fq >= 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

function inset(ring: XY[], dists: number[], ccw: boolean): XY[] {
  let poly = ring;
  for (let i = 0; i < ring.length && poly.length >= 3; i++) {
    poly = clipHalfPlane(poly, ring[i]!, ring[(i + 1) % ring.length]!, dists[i]!, ccw);
  }
  return poly;
}

function area(r: XY[]): number {
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i]!;
    const q = r[(i + 1) % r.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a / 2);
}

function rect(cx: number, cy: number, w: number, h: number): XY[] {
  return [
    [cx - w / 2, cy - h / 2],
    [cx + w / 2, cy - h / 2],
    [cx + w / 2, cy + h / 2],
    [cx - w / 2, cy + h / 2],
  ];
}

/** Dev envelope: frontage edge steps back with a 2:1-like plane on an 11 m road; others 2 m (6 m above 23 m). */
export function fakeEnvelope(plotIn: LngLat[], frontageIn: number[], roadW = 11, regime: 'low_rise' | 'high_rise' = 'high_rise'): Envelope {
  const plot = openRing(plotIn);
  const frontage = frontageIn.filter((e) => e < plot.length);
  const o = ringCentroid(plot);
  const xy = toXY(plot, o);
  const ccw = signedAreaM2(plot) >= 0;
  const storeys: EnvelopeStorey[] = [];
  const maxH = regime === 'low_rise' ? 22.9 : 120;
  let z = 0;
  for (let i = 0; i < 40; i++) {
    const h = i === 0 ? 4.5 : 3.2;
    const top = z + h;
    if (top > maxH) break;
    const d = xy.map((_, e) => (frontage.includes(e) ? Math.max(2, top / 2 - roadW) : top >= 23 ? 6 : 2));
    const poly = inset(xy, d, ccw);
    let geometry: MultiPolygonLngLat = [];
    if (poly.length >= 3 && area(poly) > 4) {
      if (i >= 3 && i <= 6) {
        // courtyard hole (exercises holes)
        geometry = [[toLL(poly, o), toLL(rect(0, 0, 10, 10).reverse(), o)]];
      } else if (i >= 14) {
        // split into two towers (exercises multi-part storeys)
        const a = poly.map((p) => [Math.min(p[0], -4), p[1]] as XY);
        const b = poly.map((p) => [Math.max(p[0], 4), p[1]] as XY);
        geometry = [[toLL(a, o)], [toLL(b, o)]];
      } else geometry = [[toLL(poly, o)]];
    }
    storeys.push({
      index: i,
      zBottomM: z,
      zTopM: top,
      areaM2: area(poly),
      geometry,
      removedByRuleM2: {},
    });
    z = top;
  }
  // rule bands: a 2 m strip inside each frontage edge, and the BMA 1 m all-round strip elsewhere
  const band = (e: number, w: number): MultiPolygonLngLat => {
    const a = xy[e]!;
    const b = xy[(e + 1) % xy.length]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = ((ccw ? -dy : dy) / len) * w;
    const ny = ((ccw ? dx : -dx) / len) * w;
    return [[toLL([a, b, [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], o)]];
  };
  return {
    regime,
    feasible: true,
    storeys,
    maxHeightM: storeys.length ? storeys[storeys.length - 1]!.zTopM : 0,
    heightCapReason: 'DEV FAKE — not computed by the engine',
    geometricCapacityM2: storeys.reduce((s, x) => s + x.areaM2, 0),
    ruleLayers: [
      { ruleId: 'road_setback', geometry: frontage.flatMap((e) => band(e, 2)), areaM2: 0 },
      { ruleId: 'bma_all_round_space', geometry: xy.map((_, e) => e).filter((e) => !frontage.includes(e)).flatMap((e) => band(e, 1)), areaM2: 0 },
      { ruleId: 'height_plane_2to1', geometry: frontage.flatMap((e) => band(e, 6)), areaM2: 0 },
    ],
  };
}

/** Dev design: a podium + tower massing inside the fake envelope. */
export function fakeDesign(plotIn: LngLat[]): Design {
  const plot = openRing(plotIn);
  const o = ringCentroid(plot);
  const storeys: DesignStorey[] = [];
  const mk = (index: number, z0: number, z1: number, use: StoreyUse, w: number, h: number, cx = 0, cy = 0): DesignStorey => ({
    index,
    zBottomM: z0,
    zTopM: z1,
    use,
    geometry: [[toLL(rect(cx, cy, w, h), o)]],
    grossM2: w * h,
    balconyM2: 0,
    countsTowardFar: use !== 'plant',
  });
  storeys.push(mk(-1, -3.2, 0, 'parking', 44, 44));
  storeys.push(mk(0, 0, 4.5, 'lobby_amenity', 40, 40));
  let z = 4.5;
  // split floors: rear parking + front residential share one index/z (engine may emit this)
  for (let i = 1; i <= 2; i++, z += 3.2) {
    storeys.push(mk(i, z, z + 3.2, 'parking', 20, 40, 10, 0));
    storeys.push(mk(i, z, z + 3.2, 'residential', 20, 40, -10, 0));
  }
  for (let i = 3; i <= 20; i++, z += 3.2) storeys.push(mk(i, z, z + 3.2, 'residential', 22, 30, 3, 0));
  storeys.push(mk(21, z, z + 1.5, 'plant', 12, 12, 3, 0));
  return {
    id: 'dev_fake',
    name: 'DEV fake massing',
    summary: 'Dev-only',
    regime: 'high_rise',
    feasible: true,
    storeys,
    metrics: {
      gfaM2: 0,
      farAchieved: 0,
      farLimit: 8,
      heightClassM: z,
      heightTopM: z + 1.5,
      storeysAbove: 21,
      storeysBelow: 1,
      footprintM2: 1600,
      openSpaceM2: 0,
      openSpaceRequiredM2: 0,
      permeableM2: 0,
      permeableRequiredM2: 0,
      fireRoadPavedM2: 0,
      units: 0,
      parkingRequired: 0,
      parkingProvided: 0,
      isHighRise: true,
      isExtraLarge: false,
    },
    checks: [],
    verdict: 'UNRESOLVED',
    assumptions: ['DEV FAKE'],
  };
}
