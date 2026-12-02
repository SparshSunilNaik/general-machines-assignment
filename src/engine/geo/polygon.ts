import type { BBox, MPoly, Poly, Pt, Ring } from './types';

export const EPS = 1e-9;

export function ringSignedArea(r: Ring): number {
  let s = 0;
  const n = r.length;
  for (let i = 0; i < n; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % n]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

/** Area of a polygon = |outer| − Σ|holes| (orientation independent). */
export function polyArea(p: Poly): number {
  let s = 0;
  p.forEach((r, i) => {
    const a = Math.abs(ringSignedArea(r));
    s += i === 0 ? a : -a;
  });
  return s;
}

export function mpolyArea(mp: MPoly): number {
  let s = 0;
  for (const p of mp) s += polyArea(p);
  return s;
}

export function ringPerimeter(r: Ring): number {
  let s = 0;
  for (let i = 0; i < r.length; i++) s += dist(r[i]!, r[(i + 1) % r.length]!);
  return s;
}

export function mpolyPerimeter(mp: MPoly): number {
  let s = 0;
  for (const p of mp) for (const r of p) s += ringPerimeter(r);
  return s;
}

export function dist(a: Pt, b: Pt): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

export function sub(a: Pt, b: Pt): Pt {
  return [a[0] - b[0], a[1] - b[1]];
}

export function cross(o: Pt, a: Pt, b: Pt): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

/** Orient: outer CCW, holes CW. Returns new arrays. */
export function orientPoly(p: Poly): Poly {
  return p.map((r, i) => {
    const a = ringSignedArea(r);
    const wantPositive = i === 0;
    return (a > 0) === wantPositive ? r.slice() : r.slice().reverse();
  });
}

/** Remove consecutive duplicates (within tol) and the closing duplicate. */
export function dedupeRing(r: Ring, tol = 1e-9): Ring {
  const out: Ring = [];
  for (const p of r) {
    const last = out[out.length - 1];
    if (!last || dist(last, p) > tol) out.push(p);
  }
  while (out.length > 1 && dist(out[0]!, out[out.length - 1]!) <= tol) out.pop();
  return out;
}

export function bboxOfPoints(pts: Iterable<Pt>): BBox {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of pts) {
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
  }
  return { minX, minY, maxX, maxY };
}

export function* mpolyPoints(mp: MPoly): Iterable<Pt> {
  for (const p of mp) for (const r of p) for (const q of r) yield q;
}

export function bboxOfMPoly(mp: MPoly): BBox {
  return bboxOfPoints(mpolyPoints(mp));
}

export function bboxIntersects(a: BBox, b: BBox, pad = 0): boolean {
  return a.minX - pad <= b.maxX && b.minX - pad <= a.maxX && a.minY - pad <= b.maxY && b.minY - pad <= a.maxY;
}

/** Even-odd point in ring. */
export function pointInRing(p: Pt, r: Ring): boolean {
  let inside = false;
  const n = r.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const a = r[i]!;
    const b = r[j]!;
    if (a[1] > p[1] !== b[1] > p[1]) {
      const x = ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0];
      if (p[0] < x) inside = !inside;
    }
  }
  return inside;
}

export function pointInPoly(p: Pt, poly: Poly): boolean {
  if (!poly[0] || !pointInRing(p, poly[0])) return false;
  for (let i = 1; i < poly.length; i++) if (pointInRing(p, poly[i]!)) return false;
  return true;
}

export function pointInMPoly(p: Pt, mp: MPoly): boolean {
  return mp.some((poly) => pointInPoly(p, poly));
}

export function pointSegDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L2 = dx * dx + dy * dy;
  let t = L2 > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Proper or touching intersection test of closed segments ab and cd. */
export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt, eps = 1e-12): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  if (((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) && ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps)))
    return true;
  const onSeg = (p: Pt, q: Pt, r: Pt) =>
    Math.min(p[0], q[0]) - eps <= r[0] &&
    r[0] <= Math.max(p[0], q[0]) + eps &&
    Math.min(p[1], q[1]) - eps <= r[1] &&
    r[1] <= Math.max(p[1], q[1]) + eps;
  if (Math.abs(d1) <= eps && onSeg(c, d, a)) return true;
  if (Math.abs(d2) <= eps && onSeg(c, d, b)) return true;
  if (Math.abs(d3) <= eps && onSeg(a, b, c)) return true;
  if (Math.abs(d4) <= eps && onSeg(a, b, d)) return true;
  return false;
}

export function segSegDist(a: Pt, b: Pt, c: Pt, d: Pt): number {
  if (segmentsIntersect(a, b, c, d)) return 0;
  return Math.min(pointSegDist(a, c, d), pointSegDist(b, c, d), pointSegDist(c, a, b), pointSegDist(d, a, b));
}

/** All boundary segments of a multipolygon. */
export function* mpolySegments(mp: MPoly): Iterable<[Pt, Pt]> {
  for (const p of mp)
    for (const r of p)
      for (let i = 0; i < r.length; i++) yield [r[i]!, r[(i + 1) % r.length]!];
}

/** Minimum distance between a region's boundary and a segment (0 if they touch). */
export function mpolyBoundarySegDist(mp: MPoly, a: Pt, b: Pt): number {
  let m = Infinity;
  for (const [p, q] of mpolySegments(mp)) {
    const d = segSegDist(p, q, a, b);
    if (d < m) m = d;
    if (m === 0) break;
  }
  return m;
}

/**
 * Sutherland–Hodgman clip of a ring to the half-plane n·(p − o) ≥ 0. For a non-convex ring the output
 * may contain zero-width bridges along the clip line but its signed AREA is exact, which is all
 * this is used for (fast area queries inside searches). Geometry for output goes through polyclip.
 */
export function clipRingHalfPlane(r: Ring, o: Pt, n: Pt): Ring {
  const out: Ring = [];
  const len = r.length;
  if (len === 0) return out;
  const side = (p: Pt) => n[0] * (p[0] - o[0]) + n[1] * (p[1] - o[1]);
  for (let i = 0; i < len; i++) {
    const cur = r[i]!;
    const prev = r[(i + len - 1) % len]!;
    const sc = side(cur);
    const sp = side(prev);
    if (sc >= 0) {
      if (sp < 0) out.push(lerpAt(prev, cur, sp, sc));
      out.push(cur);
    } else if (sp >= 0) {
      out.push(lerpAt(prev, cur, sp, sc));
    }
  }
  return out;
}

function lerpAt(a: Pt, b: Pt, sa: number, sb: number): Pt {
  const t = sa / (sa - sb);
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}

/** Exact area of (mp ∩ convex region given as half-planes [origin, inward normal][]). */
export function areaClippedByHalfPlanes(mp: MPoly, planes: [Pt, Pt][]): number {
  let s = 0;
  for (const poly of mp) {
    poly.forEach((ring, i) => {
      let r = ring;
      for (const [o, n] of planes) {
        r = clipRingHalfPlane(r, o, n);
        if (r.length < 3) break;
      }
      if (r.length >= 3) {
        const a = Math.abs(ringSignedArea(r));
        s += i === 0 ? a : -a;
      }
    });
  }
  return s;
}

/** Half-planes of a convex CCW ring (inward normals). */
export function convexRingHalfPlanes(r: Ring): [Pt, Pt][] {
  const out: [Pt, Pt][] = [];
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    out.push([a, [-(b[1] - a[1]), b[0] - a[0]]]);
  }
  return out;
}

/** Drop polygons whose area is below minArea and holes below minArea. */
export function dropSlivers(mp: MPoly, minArea = 0.5): MPoly {
  const out: MPoly = [];
  for (const poly of mp) {
    const outer = poly[0];
    if (!outer || outer.length < 3) continue;
    if (polyArea(poly) < minArea) continue;
    const holes = poly.slice(1).filter((h) => h.length >= 3 && Math.abs(ringSignedArea(h)) >= minArea);
    out.push([outer, ...holes]);
  }
  return out;
}

export function translateMPoly(mp: MPoly, dx: number, dy: number): MPoly {
  return mp.map((p) => p.map((r) => r.map((q) => [q[0] + dx, q[1] + dy] as Pt)));
}

export function centroidOfRing(r: Ring): Pt {
  let cx = 0,
    cy = 0,
    a = 0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i]!;
    const q = r[(i + 1) % r.length]!;
    const c = p[0] * q[1] - q[0] * p[1];
    a += c;
    cx += (p[0] + q[0]) * c;
    cy += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-12) {
    const n = r.length || 1;
    return [r.reduce((s, p) => s + p[0], 0) / n, r.reduce((s, p) => s + p[1], 0) / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}
