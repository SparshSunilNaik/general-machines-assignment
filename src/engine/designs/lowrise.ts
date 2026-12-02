/**
 * Design (a) 'lowrise_block': fill the low-rise envelope (H_class < 23 m, GFA < 10,000 m²) with a
 * block whose ground coverage leaves the required uncovered open space.
 */
import type { Pt } from '../geo/types';
import { areaClippedByHalfPlanes, dropSlivers, mpolyArea } from '../geo/polygon';
import { intersection } from '../geo/clip';
import type { EnvelopeModel } from '../envelope';
import { EXTRA_LARGE_AREA_M2, TOL, openSpaceRates } from '../rules/buildingControl';
import {
  type DesignContext,
  type DesignModel,
  type DesignStoreyModel,
  generatorParkingRequired,
  infeasible,
  primaryUse,
  stallsFromGross,
} from './common';
import { halfPlaneRect } from './geomHelpers';

const ID = 'lowrise_block';
const NAME = 'Low-rise block (under 23 m)';

export function generateLowRise(env: EnvelopeModel, ctx: DesignContext): DesignModel {
  const { plot, params: p, type } = ctx;
  const assumptions = [
    'Footprint = low-rise allowed footprint, cut back parallel to the main frontage (from the rear) until the uncovered ground meets the open-space minimum.',
    `Storey heights: ground ${p.groundStoreyHeightM} m, typical ${p.typicalStoreyHeightM} m; H_class = roof-deck level of the top storey (< 23.00 m).`,
    `Parking in whole storeys from the ground up at ${p.parkingGrossM2PerStall} m² gross per stall (stall + aisle + ramp share); the lobby sits within the ground storey.`,
    'GFA is kept strictly below 10,000 m² (MR33 extra-large threshold) and at or below the zone FAR.',
  ];
  if (!env.feasible) return infeasible(ID, NAME, 'low_rise', env.infeasibleReason ?? 'Low-rise envelope is empty.', assumptions, true);
  if (ctx.zoneFar <= 0) return infeasible(ID, NAME, 'low_rise', `Zone FAR is ${ctx.zoneFar}: no floor area is permitted.`, assumptions);

  const farCap = ctx.zoneFar * ctx.areaForFarM2;
  const E = env.storeys;
  const E0 = E[0]!.geometry;
  const land = Math.max(plot.areaM2, ctx.areaForFarM2);
  const rate = openSpaceRates(type).worst;
  const osr = ctx.osrPct / 100;

  // Cut direction: inward normal of the longest public frontage (else of the longest edge).
  const pub = ctx.frontages.filter((f) => f.isPublic);
  const refEdge = (pub.length ? pub.map((f) => f.edge) : plot.edges).reduce((a, b) => (b.lengthM > a.lengthM ? b : a));
  const n: Pt = [-refEdge.outward[0], -refEdge.outward[1]];
  const o = refEdge.a;
  let tMax = 0;
  for (const v of plot.ring) tMax = Math.max(tMax, n[0] * (v[0] - o[0]) + n[1] * (v[1] - o[1]));
  const coverageAt = (t: number) => areaClippedByHalfPlanes(E0, [[[o[0] + t * n[0], o[1] + t * n[1]], [-n[0], -n[1]]]]);
  const gfaCap = Math.min(farCap, EXTRA_LARGE_AREA_M2);
  const ok = (C: number) => {
    const gEst = Math.min(gfaCap, C * E.length);
    const req = Math.max(osr * gEst, rate * land, rate * C);
    return plot.areaM2 - C >= req * 1.001;
  };
  let footprint = E0;
  const fullC = mpolyArea(E0);
  if (!ok(fullC)) {
    let lo = 0;
    let hi = tMax;
    for (let it = 0; it < 40 && hi - lo > 0.005; it++) {
      const mid = (lo + hi) / 2;
      if (ok(coverageAt(mid))) lo = mid;
      else hi = mid;
    }
    footprint = dropSlivers(intersection(E0, [[halfPlaneRect(o, n, lo, plot.perimeterM + tMax + 10)]]));
    if (mpolyArea(footprint) < 50)
      return infeasible(ID, NAME, 'low_rise', 'No low-rise footprint leaves the required open space.', assumptions);
  }
  const fArea = mpolyArea(footprint);

  // Storey geometries: footprint ∩ envelope storey (identical when the storey equals the ground storey).
  const geoms = E.map((s, i) => {
    if (i === 0 || Math.abs(s.areaM2 - E[0]!.areaM2) <= 1e-6) return { geometry: footprint, area: fArea };
    const g = dropSlivers(intersection(footprint, s.geometry));
    return { geometry: g, area: mpolyArea(g) };
  });

  const use = primaryUse(type);
  let k = 0;
  let storeys: DesignStoreyModel[] = [];
  let converged = false;
  for (let iter = 0; iter < 10; iter++) {
    storeys = [];
    let gfa = 0;
    for (let i = 0; i < E.length; i++) {
      const g = geoms[i]!;
      if (g.area < 50) break;
      if (gfa + g.area >= EXTRA_LARGE_AREA_M2 - TOL) break; // GFA < 10,000.00 (strict)
      if (gfa + g.area > farCap + TOL) break;
      gfa += g.area;
      const sh = E[i]!;
      storeys.push({ index: i, zBottomM: sh.zBottomM, zTopM: sh.zTopM, use: i < k ? 'parking' : use, geometry: g.geometry, grossM2: g.area });
    }
    const required = generatorParkingRequired(type, storeys, p);
    const provided = storeys.filter((s) => s.use === 'parking').reduce((s, x) => s + stallsFromGross(x.grossM2, p), 0);
    if (provided >= required) {
      converged = true;
      break;
    }
    let need = 0;
    let acc = 0;
    while (need < storeys.length && acc < required) acc += stallsFromGross(storeys[need++]!.grossM2, p);
    const next = Math.max(k + 1, need);
    if (next >= storeys.length) {
      k = storeys.length;
      break;
    }
    k = next;
  }
  if (storeys.length === 0) return infeasible(ID, NAME, 'low_rise', 'No storey fits within the low-rise limits.', assumptions);
  if (!storeys.some((s) => s.use === use))
    return infeasible(ID, NAME, 'low_rise', 'Required parking would occupy every low-rise storey.', assumptions);
  if (!converged) assumptions.push('Parking did not converge within 10 iterations; see the parking check.');
  return { id: ID, name: NAME, regime: 'low_rise', feasible: true, storeys, assumptions };
}
