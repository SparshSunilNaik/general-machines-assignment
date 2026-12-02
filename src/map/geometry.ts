/**
 * Small planar helpers for the map (display only — the engine does the real maths in UTM 47N).
 * Local metres use an equirectangular approximation about a reference latitude, which is accurate to
 * well under a centimetre over a single plot. 3D meshes use MapLibre's own Mercator transform instead
 * (see three-layer.ts) so that they line up exactly with the basemap.
 */
import type { LngLat, MultiPolygonLngLat } from '../contracts/engine';

const R = 6_378_137;
const DEG = Math.PI / 180;

export function metresPerDegree(lat: number): { lon: number; lat: number } {
  return { lon: R * DEG * Math.cos(lat * DEG), lat: R * DEG };
}

/** Haversine distance in metres. */
export function distanceM(a: LngLat, b: LngLat): number {
  const dLat = (b[1] - a[1]) * DEG;
  const dLon = (b[0] - a[0]) * DEG;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * DEG) * Math.cos(b[1] * DEG) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/** Drop a duplicated closing vertex, if any. */
export function openRing(ring: LngLat[]): LngLat[] {
  if (ring.length > 1) {
    const f = ring[0]!;
    const l = ring[ring.length - 1]!;
    if (f[0] === l[0] && f[1] === l[1]) return ring.slice(0, -1);
  }
  return ring;
}

export function closeRing(ring: LngLat[]): LngLat[] {
  const r = openRing(ring);
  return r.length ? [...r, r[0]!] : r;
}

/** Signed area in local m² (positive = counter-clockwise). */
export function signedAreaM2(ring: LngLat[]): number {
  const r = openRing(ring);
  if (r.length < 3) return 0;
  const m = metresPerDegree(r[0]![1]);
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i]!;
    const q = r[(i + 1) % r.length]!;
    a += p[0] * m.lon * (q[1] * m.lat) - q[0] * m.lon * (p[1] * m.lat);
  }
  return a / 2;
}

/** Area-weighted centroid (falls back to the vertex mean for degenerate rings). */
export function ringCentroid(ring: LngLat[]): LngLat {
  const r = openRing(ring);
  if (!r.length) return [0, 0];
  const o = r[0]!;
  let cx = 0;
  let cy = 0;
  let a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i]!;
    const q = r[(i + 1) % r.length]!;
    const px = p[0] - o[0];
    const py = p[1] - o[1];
    const qx = q[0] - o[0];
    const qy = q[1] - o[1];
    const c = px * qy - qx * py;
    a += c;
    cx += (px + qx) * c;
    cy += (py + qy) * c;
  }
  // Degenerate or self-cancelling rings (e.g. a bow-tie) have ~zero signed area: use the vertex mean.
  const b = boundsOf(r);
  const bboxArea = b ? (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) : 0;
  if (Math.abs(a) / 2 < Math.max(1e-18, bboxArea * 0.05)) {
    const s = r.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]], [0, 0]);
    return [s[0] / r.length, s[1] / r.length];
  }
  return [o[0] + cx / (3 * a), o[1] + cy / (3 * a)];
}

export interface EdgeInfo {
  index: number;
  a: LngLat;
  b: LngLat;
  midpoint: LngLat;
  lengthM: number;
  /** Azimuth (degrees clockwise from north) of the outward normal of the edge. */
  outwardAzimuth: number;
  /** Label anchor: midpoint pushed outward by `offsetM`. */
  labelAt: LngLat;
}

/** Edge i joins ring[i] → ring[(i+1) % n]. Outward = away from the polygon interior, for either winding. */
export function ringEdges(ringIn: LngLat[], offsetM = 4): EdgeInfo[] {
  const ring = openRing(ringIn);
  const n = ring.length;
  if (n < 2) return [];
  const ccw = signedAreaM2(ring) >= 0;
  const m = metresPerDegree(ring[0]![1]);
  const out: EdgeInfo[] = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    const dx = (b[0] - a[0]) * m.lon;
    const dy = (b[1] - a[1]) * m.lat;
    const len = Math.hypot(dx, dy) || 1;
    // For a CCW ring the interior is on the left, so the outward normal is (dy, -dx).
    const nx = (ccw ? dy : -dy) / len;
    const ny = (ccw ? -dx : dx) / len;
    const mid: LngLat = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    out.push({
      index: i,
      a,
      b,
      midpoint: mid,
      lengthM: distanceM(a, b),
      outwardAzimuth: (Math.atan2(nx, ny) / DEG + 360) % 360,
      labelAt: [mid[0] + (nx * offsetM) / m.lon, mid[1] + (ny * offsetM) / m.lat],
    });
  }
  return out;
}

/** Offset a point by metres east / north. */
export function offsetLngLat(p: LngLat, eastM: number, northM: number): LngLat {
  const m = metresPerDegree(p[1]);
  return [p[0] + eastM / m.lon, p[1] + northM / m.lat];
}

export function boundsOf(points: LngLat[]): [LngLat, LngLat] | null {
  if (!points.length) return null;
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const [x, y] of points) {
    if (x < w) w = x;
    if (x > e) e = x;
    if (y < s) s = y;
    if (y > n) n = y;
  }
  return [
    [w, s],
    [e, n],
  ];
}

export function multiPolygonPoints(mp: MultiPolygonLngLat): LngLat[] {
  const pts: LngLat[] = [];
  for (const poly of mp) for (const ring of poly) for (const p of ring) pts.push(p);
  return pts;
}

/** Cheap structural equality for rings (to tell our own echoes from external plot changes). */
export function sameRing(a: LngLat[] | null, b: LngLat[] | null, eps = 1e-9): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const ra = openRing(a);
  const rb = openRing(b);
  if (ra.length !== rb.length) return false;
  for (let i = 0; i < ra.length; i++) {
    if (Math.abs(ra[i]![0] - rb[i]![0]) > eps || Math.abs(ra[i]![1] - rb[i]![1]) > eps) return false;
  }
  return true;
}

/** Representative label point inside a polygon: the interior point of a horizontal scanline at the centroid. */
export function interiorPoint(rings: LngLat[][]): LngLat | null {
  const outer = rings[0];
  if (!outer || outer.length < 3) return null;
  const c = ringCentroid(outer);
  // scan at the centroid latitude; take the widest interior span midpoint
  const xs: number[] = [];
  for (const ring of rings) {
    const r = openRing(ring);
    for (let i = 0; i < r.length; i++) {
      const p = r[i]!;
      const q = r[(i + 1) % r.length]!;
      if (p[1] > c[1] !== q[1] > c[1]) xs.push(p[0] + ((c[1] - p[1]) * (q[0] - p[0])) / (q[1] - p[1]));
    }
  }
  xs.sort((x, y) => x - y);
  let best: LngLat | null = null;
  let bestW = -1;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const w = xs[i + 1]! - xs[i]!;
    if (w > bestW) {
      bestW = w;
      best = [(xs[i]! + xs[i + 1]!) / 2, c[1]];
    }
  }
  return best ?? c;
}
