import type { MPoly, Pt, Ring } from '../geo/types';
import { areaClippedByHalfPlanes, convexRingHalfPlanes, dist, dropSlivers, mpolyArea } from '../geo/polygon';
import { intersection } from '../geo/clip';

/** Exact area of mp ∩ convex CCW ring. */
export function areaInConvex(mp: MPoly, convex: Ring): number {
  return areaClippedByHalfPlanes(mp, convexRingHalfPlanes(convex));
}

/** mp ∩ convex ring as clean geometry; skips the boolean when the convex ring lies inside mp. */
export function clipToConvex(mp: MPoly, convex: Ring, convexArea?: number): MPoly {
  const a = areaInConvex(mp, convex);
  const full = convexArea ?? areaInConvex([[convex]], convex);
  if (Math.abs(a - full) <= 1e-9 * Math.max(1, full)) return [[convex.slice()]];
  return dropSlivers(intersection(mp, [[convex]]));
}

/** Rectangle (CCW corners c0..c3) grown by d on every side. */
export function expandRect(c: Ring, d: number): Ring {
  const [c0, c1, , c3] = c as [Pt, Pt, Pt, Pt];
  const L = dist(c0, c1);
  const D = dist(c0, c3);
  const u: Pt = [(c1[0] - c0[0]) / L, (c1[1] - c0[1]) / L];
  const v: Pt = [(c3[0] - c0[0]) / D, (c3[1] - c0[1]) / D];
  const p = (base: Pt, su: number, sv: number): Pt => [base[0] + su * u[0] + sv * v[0], base[1] + su * u[1] + sv * v[1]];
  return [p(c0, -d, -d), p(c0, L + d, -d), p(c0, L + d, D + d), p(c0, -d, D + d)];
}

/** Large CCW rectangle covering {p : n·(p − o) ∈ [−big, t]} — a half-plane clipped to a big box. */
export function halfPlaneRect(o: Pt, nInward: Pt, t: number, big: number): Ring {
  const u: Pt = [nInward[1], -nInward[0]]; // along the line, so that u × n = +1
  const at = (along: number, across: number): Pt => [o[0] + along * u[0] + across * nInward[0], o[1] + along * u[1] + across * nInward[1]];
  // CCW in (u, n) frame: u × n = +1
  return [at(-big, -big), at(big, -big), at(big, t), at(-big, t)];
}

export function mpArea(mp: MPoly): number {
  return mpolyArea(mp);
}
