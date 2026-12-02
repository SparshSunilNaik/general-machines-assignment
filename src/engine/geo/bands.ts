/**
 * Exclusion bands ("everything within s of this edge"), DECISIONS E5.
 *
 * The exact region within s of a segment is a capsule (rectangle + two half-discs). Arcs are
 * polygonised with 16 segments per semicircle, CIRCUMSCRIBED (every polygon edge is tangent to
 * the true circle), so a band never under-covers: the allowed footprint is never larger than the
 * law permits. The checker uses the INSCRIBED variant where leniency is the safe direction.
 *
 * For speed the union of many capsules is built as edge rectangles plus vertex discs, with discs
 * only where the rectangles do not already cover the plot interior (see `edgeBands`).
 */
import type { MPoly, Poly, Pt, Ring } from './types';
import { cross, pointSegDist, ringSignedArea } from './polygon';
import { union } from './clip';

export const ARC_SEGMENTS_PER_SEMICIRCLE = 16;
export type ArcMode = 'circumscribed' | 'inscribed';

function unit(a: Pt, b: Pt): { u: Pt; n: Pt; len: number } {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const u: Pt = len > 0 ? [dx / len, dy / len] : [1, 0];
  return { u, n: [-u[1], u[0]], len };
}

/** Disc polygon, CCW. */
export function disk(c: Pt, s: number, mode: ArcMode = 'circumscribed'): Ring {
  const N = ARC_SEGMENTS_PER_SEMICIRCLE * 2;
  const step = (2 * Math.PI) / N;
  const out: Ring = [];
  if (mode === 'circumscribed') {
    const R = s / Math.cos(step / 2);
    for (let k = 0; k < N; k++) {
      const t = (k + 0.5) * step;
      out.push([c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)]);
    }
  } else {
    for (let k = 0; k < N; k++) {
      const t = k * step;
      out.push([c[0] + s * Math.cos(t), c[1] + s * Math.sin(t)]);
    }
  }
  return out;
}

/** Capsule = all points within s of segment ab (polygonised per `mode`). CCW. */
export function capsule(a: Pt, b: Pt, s: number, mode: ArcMode = 'circumscribed'): Poly {
  const { u, len } = unit(a, b);
  if (len === 0) return [disk(a, s, mode)];
  const k = ARC_SEGMENTS_PER_SEMICIRCLE;
  const step = Math.PI / k;
  const th = Math.atan2(u[1], u[0]);
  const pts: Ring = [];
  const cap = (c: Pt, start: number) => {
    pts.push([c[0] + s * Math.cos(start), c[1] + s * Math.sin(start)]);
    if (mode === 'circumscribed') {
      const R = s / Math.cos(step / 2);
      for (let i = 0; i < k; i++) {
        const t = start + (i + 0.5) * step;
        pts.push([c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)]);
      }
    } else {
      for (let i = 1; i < k; i++) {
        const t = start + i * step;
        pts.push([c[0] + s * Math.cos(t), c[1] + s * Math.sin(t)]);
      }
    }
    pts.push([c[0] + s * Math.cos(start + Math.PI), c[1] + s * Math.sin(start + Math.PI)]);
  };
  cap(b, th - Math.PI / 2);
  cap(a, th + Math.PI / 2);
  return [pts];
}

/**
 * Rectangle of half-width s around segment ab, optionally extended by `ext` beyond both ends
 * (a tiny extension keeps band boundaries off the plot's own vertices, which polyclip handles
 * badly; it only ever over-covers, by at most √(s² + ext²) − s). CCW.
 */
export function edgeRect(a: Pt, b: Pt, s: number, ext = 0): Ring {
  const { n, u } = unit(a, b);
  const A: Pt = [a[0] - ext * u[0], a[1] - ext * u[1]];
  const B: Pt = [b[0] + ext * u[0], b[1] + ext * u[1]];
  return [
    [A[0] - s * n[0], A[1] - s * n[1]],
    [B[0] - s * n[0], B[1] - s * n[1]],
    [B[0] + s * n[0], B[1] + s * n[1]],
    [A[0] + s * n[0], A[1] + s * n[1]],
  ];
}

/** End extension used for plot-edge band rectangles (1 mm, never more than the band itself). */
const BAND_END_EXT_M = 1e-3;

/**
 * Strip of half-width s around the LINE through ab, extended by `ext` beyond both ends. Used for the
 * 2:1 plane, which MR55 ข้อ 44 measures "perpendicular to the far boundary line" of the road.
 */
export function lineStrip(a: Pt, b: Pt, s: number, ext: number): Ring {
  const { u, n } = unit(a, b);
  const A: Pt = [a[0] - ext * u[0], a[1] - ext * u[1]];
  const B: Pt = [b[0] + ext * u[0], b[1] + ext * u[1]];
  return [
    [A[0] - s * n[0], A[1] - s * n[1]],
    [B[0] - s * n[0], B[1] - s * n[1]],
    [B[0] + s * n[0], B[1] + s * n[1]],
    [A[0] + s * n[0], A[1] + s * n[1]],
  ];
}

/**
 * Union of capsules of the ring's edges, edge i (ring[i] → ring[i+1]) with half-width dists[i]
 * (0 ⇒ no band). Equivalent, inside the ring, to ⋃ capsule(edge_i, dists[i]):
 *  - each edge contributes its rectangle;
 *  - a disc of radius max(s_prev, s_next) is added at a vertex if the vertex is reflex, the two
 *    distances differ, or a non-adjacent edge passes within 2r of it. At a convex vertex with equal
 *    distances every interior point within r of the vertex has its perpendicular foot on one of the
 *    two edges, so the rectangles already cover it.
 * The result is only meaningful intersected with (or subtracted from) the ring's polygon.
 */
export function edgeBands(ring: Ring, dists: number[], mode: ArcMode = 'circumscribed'): MPoly {
  const n = ring.length;
  const ccw = ringSignedArea(ring) > 0;
  const parts: Poly[] = [];
  for (let i = 0; i < n; i++) {
    const s = dists[i] ?? 0;
    if (s > 0) parts.push([edgeRect(ring[i]!, ring[(i + 1) % n]!, s, Math.min(s, BAND_END_EXT_M))]);
  }
  for (let i = 0; i < n; i++) {
    const sPrev = dists[(i + n - 1) % n] ?? 0;
    const sNext = dists[i] ?? 0;
    const r = Math.max(sPrev, sNext);
    if (r <= 0) continue;
    const prev = ring[(i + n - 1) % n]!;
    const v = ring[i]!;
    const next = ring[(i + 1) % n]!;
    const turn = cross(prev, v, next);
    const reflex = ccw ? turn < 0 : turn > 0;
    let need = reflex || Math.abs(sPrev - sNext) > 1e-12;
    if (!need) {
      for (let j = 0; j < n && !need; j++) {
        if (j === i || j === (i + n - 1) % n) continue;
        if (pointSegDist(v, ring[j]!, ring[(j + 1) % n]!) < 2 * r) need = true;
      }
    }
    if (need) parts.push([disk(v, r, mode)]);
  }
  if (parts.length === 0) return [];
  return union(...parts.map((p) => [p]));
}

/**
 * Same as edgeBands but for an arbitrary multipolygon (all rings, outer and holes), with one
 * distance for every edge. Used for the fire-road ring around a building footprint.
 */
export function uniformBands(mp: MPoly, s: number, mode: ArcMode = 'circumscribed'): MPoly {
  const parts: MPoly = [];
  for (const poly of mp) {
    for (const ring of poly) {
      const n = ring.length;
      for (let i = 0; i < n; i++) parts.push([edgeRect(ring[i]!, ring[(i + 1) % n]!, s, Math.min(s, BAND_END_EXT_M))]);
      for (let i = 0; i < n; i++) parts.push([disk(ring[i]!, s, mode)]);
    }
  }
  if (parts.length === 0) return [];
  return union(...parts.map((p) => [p]));
}
