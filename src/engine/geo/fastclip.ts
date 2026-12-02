/**
 * Exact fast paths for the common convex cases (no bignumber booleans): clipping a convex polygon
 * by half-planes always yields a convex polygon, so Sutherland–Hodgman is exact and topologically
 * clean there. Anything non-convex or holed falls back to polyclip.
 */
import type { MPoly, Pt, Ring } from './types';
import { clipRingHalfPlane, convexRingHalfPlanes, cross, dedupeRing, dropSlivers, ringSignedArea } from './polygon';
import { difference, intersection } from './clip';

export function isConvexCCW(r: Ring): boolean {
  const n = r.length;
  if (n < 3 || ringSignedArea(r) <= 0) return false;
  for (let i = 0; i < n; i++) if (cross(r[i]!, r[(i + 1) % n]!, r[(i + 2) % n]!) < -1e-9) return false;
  return true;
}

/** A multipolygon made only of hole-free convex CCW polygons. */
export function isConvexSet(mp: MPoly): boolean {
  return mp.every((p) => p.length === 1 && isConvexCCW(p[0]!));
}

function clean(r: Ring): Ring | null {
  const d = dedupeRing(r, 1e-9);
  if (d.length < 3 || Math.abs(ringSignedArea(d)) < 1e-9) return null;
  return d;
}

/** mp ∩ convex ring. */
export function clipToConvexFast(mp: MPoly, convex: Ring): MPoly {
  if (!isConvexSet(mp) || !isConvexCCW(convex)) return dropSlivers(intersection(mp, [[convex]]));
  const planes = convexRingHalfPlanes(convex);
  const out: MPoly = [];
  for (const poly of mp) {
    let r: Ring = poly[0]!;
    for (const [o, n] of planes) {
      r = clipRingHalfPlane(r, o, n);
      if (r.length < 3) break;
    }
    const c = r.length >= 3 ? clean(r) : null;
    if (c) out.push([c]);
  }
  return dropSlivers(out);
}

/** mp minus a set of line strips {|n·(p − a)| < s} (n unit). Strips given as [a, n, s]. */
export function subtractStripsFast(mp: MPoly, strips: [Pt, Pt, number][], stripPolys: () => Ring[]): MPoly {
  if (!isConvexSet(mp)) {
    // subtract strips one at a time (unions of long overlapping strips are a polyclip weak spot)
    let acc = mp;
    for (const q of stripPolys()) {
      if (acc.length === 0) break;
      acc = difference(acc, [[q]]);
    }
    return dropSlivers(acc);
  }
  let pieces: Ring[] = mp.map((p) => p[0]!);
  for (const [a, n, s] of strips) {
    const next: Ring[] = [];
    for (const r of pieces) {
      const plus = clipRingHalfPlane(r, [a[0] + s * n[0], a[1] + s * n[1]], n);
      const minus = clipRingHalfPlane(r, [a[0] - s * n[0], a[1] - s * n[1]], [-n[0], -n[1]]);
      for (const q of [plus, minus]) {
        const c = q.length >= 3 ? clean(q) : null;
        if (c) next.push(c);
      }
    }
    pieces = next;
  }
  return dropSlivers(pieces.map((r) => [r]));
}
