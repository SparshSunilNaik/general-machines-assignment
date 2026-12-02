/**
 * Block designs that fill an envelope with one footprint cut back from the rear:
 *  (a) 'lowrise_block' — low-rise regime (H_class < 23 m, GFA < 10,000 m²); every storey count is
 *      tried and the variant with the most primary-use floor area is kept.
 *  (c) 'slab_stepped' — high-rise regime: a wide slab on the high-rise footprint whose upper
 *      storeys step back along the 2:1 plane (terraced), up to the FAR limit.
 * Ground coverage always leaves the required uncovered open space (and, for high-rise, a permeable
 * half once the 6 m fire road is paved).
 */
import type { MPoly, Pt } from '../geo/types';
import { areaClippedByHalfPlanes, dropSlivers, mpolyArea, mpolyPerimeter } from '../geo/polygon';
import { intersection } from '../geo/clip';
import type { EnvelopeModel } from '../envelope';
import { EXTRA_LARGE_AREA_M2, HIGH_RISE_DISTANCE_M, MR33_FAR_CAP, TOL, openSpaceRates } from '../rules/buildingControl';
import { TOWER_MIN_STOREY_SHARE } from '../rules/defaults';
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
import { clipToConvexFast } from '../geo/fastclip';
import { trimParking } from './parkingSplit';

interface BlockOptions {
  id: string;
  name: string;
  lowRise: boolean;
}

export function generateLowRise(env: EnvelopeModel, ctx: DesignContext): DesignModel {
  return generateBlock(env, ctx, { id: 'lowrise_block', name: 'Low-rise block (under 23 m)', lowRise: true });
}

export function generateSlab(env: EnvelopeModel, ctx: DesignContext): DesignModel {
  return generateBlock(env, ctx, { id: 'slab_stepped', name: 'Stepped slab (terraced along the 2:1 plane)', lowRise: false });
}

function generateBlock(env: EnvelopeModel, ctx: DesignContext, o: BlockOptions): DesignModel {
  const { plot, params: p, type } = ctx;
  const regime = o.lowRise ? 'low_rise' : 'high_rise';
  const assumptions = o.lowRise
    ? [
        'Footprint = low-rise allowed footprint, cut back parallel to the main frontage (from the rear) until the uncovered ground meets the open-space minimum; every storey count is tried and the variant with the most saleable area under the 10,000 m² cap is kept.',
        'GFA is kept strictly below 10,000 m² (MR33 extra-large threshold) and at or below the zone FAR.',
      ]
    : [
        'Footprint = high-rise allowed footprint (6 m from every boundary), cut back from the rear until open space and the permeable half (after a 6 m paved fire road) are met; each storey is that footprint cut by its own 2:1 plane, so the slab steps back as it rises.',
        `Storeys are added up to the FAR limit while a storey keeps at least ${Math.round(TOWER_MIN_STOREY_SHARE * 100)} % of the ground footprint.`,
      ];
  assumptions.push(
    `Storey heights: ground ${p.groundStoreyHeightM} m, typical ${p.typicalStoreyHeightM} m; H_class = roof-deck level of the top storey.`,
    `Parking from the ground up at ${p.parkingGrossM2PerStall} m² gross per stall (stall + aisle + ramp share), sized to the requirement: the top parking floor is split, with the front part in the main use. The lobby sits within the ground storey.`,
  );
  if (!env.feasible) return infeasible(o.id, o.name, regime, env.infeasibleReason ?? 'Envelope is empty.', assumptions, true);
  if (ctx.zoneFar <= 0) return infeasible(o.id, o.name, regime, `Zone FAR is ${ctx.zoneFar}: no floor area is permitted.`, assumptions);

  const farCap = (o.lowRise ? ctx.zoneFar : Math.min(ctx.zoneFar, MR33_FAR_CAP)) * ctx.areaForFarM2;
  const gfaCapStrict = o.lowRise ? Math.min(farCap + TOL, EXTRA_LARGE_AREA_M2 - TOL) : farCap + TOL;
  const E = env.storeys;
  const E0 = env.designBase;
  const land = Math.max(plot.areaM2, ctx.areaForFarM2);
  const rate = openSpaceRates(type).worst;
  const osr = ctx.osrPct / 100;

  // Cut direction: inward normal of the longest public frontage (else of the longest edge).
  const pub = ctx.frontages.filter((f) => f.isPublic);
  const refEdge = (pub.length ? pub.map((f) => f.edge) : plot.edges).reduce((a, b) => (b.lengthM > a.lengthM ? b : a));
  const n: Pt = [-refEdge.outward[0], -refEdge.outward[1]];
  const org = refEdge.a;
  let tMax = 0;
  for (const v of plot.ring) tMax = Math.max(tMax, n[0] * (v[0] - org[0]) + n[1] * (v[1] - org[1]));
  const big = plot.perimeterM + tMax + 10;
  const coverageAt = (t: number) => areaClippedByHalfPlanes(E0, [[[org[0] + t * n[0], org[1] + t * n[1]], [-n[0], -n[1]]]]);
  const cutAt = (t: number): MPoly => clipToConvexFast(E0, halfPlaneRect(org, n, t, big));
  const gEst = (C: number) => Math.min(o.lowRise ? Math.min(farCap, EXTRA_LARGE_AREA_M2) : farCap, C * E.length);
  const okArea = (C: number) => plot.areaM2 - C >= Math.max(osr * gEst(C), rate * land, rate * C) * 1.001;
  const okGeom = (g: MPoly) => {
    const C = mpolyArea(g);
    if (!okArea(C)) return false;
    if (o.lowRise) return true;
    const open = plot.areaM2 - C;
    const ring = mpolyPerimeter(g) * HIGH_RISE_DISTANCE_M + g.length * Math.PI * HIGH_RISE_DISTANCE_M ** 2;
    return open - ring >= 0.5 * open * 1.01;
  };
  const fullC = mpolyArea(E0);

  // Largest admissible cut (area-only test is exact and cheap; high-rise also needs the perimeter).
  let tBest = tMax;
  if (!(o.lowRise ? okArea(fullC) : okGeom(E0))) {
    let lo = 0;
    let hi = tMax;
    for (let it = 0; it < (o.lowRise ? 40 : 16) && hi - lo > 0.01; it++) {
      const mid = (lo + hi) / 2;
      if (o.lowRise ? okArea(coverageAt(mid)) : okGeom(cutAt(mid))) lo = mid;
      else hi = mid;
    }
    tBest = lo;
  }
  const cMax = tBest >= tMax ? fullC : coverageAt(tBest);
  /** Footprint of area ≈ target, cut parallel to the frontage from the rear. */
  const footprintFor = (target: number) => {
    if (target >= fullC - 1e-6) return E0;
    let lo = 0;
    let hi = tMax;
    for (let it = 0; it < 40 && hi - lo > 0.002; it++) {
      const mid = (lo + hi) / 2;
      if (coverageAt(mid) <= target) lo = mid;
      else hi = mid;
    }
    return cutAt(lo);
  };

  const use = primaryUse(type);
  const build = (footprint: MPoly) => {
    const fArea = mpolyArea(footprint);
    const geoms = E.map((s, i) => {
      if (s.planeBands.length === 0) return { geometry: footprint, area: fArea };
      const g = env.clipForDesign(footprint, i);
      return { geometry: g, area: mpolyArea(g) };
    });
    const minStorey = o.lowRise ? 50 : Math.max(50, TOWER_MIN_STOREY_SHARE * fArea);
    let k = 0;
    let storeys: DesignStoreyModel[] = [];
    let converged = false;
    for (let iter = 0; iter < 10; iter++) {
      storeys = [];
      let gfa = 0;
      for (let i = 0; i < E.length; i++) {
        const g = geoms[i]!;
        if (g.area < minStorey) break;
        if (o.lowRise ? gfa + g.area >= gfaCapStrict : gfa + g.area > gfaCapStrict) break;
        gfa += g.area;
        const sh = E[i]!;
        storeys.push({ index: i, zBottomM: sh.zBottomM, zTopM: sh.zTopM, use: i < k ? 'parking' : use, geometry: g.geometry, grossM2: g.area });
      }
      const required = generatorParkingRequired(type, storeys, p);
      const provided = storeys.filter((x) => x.use === 'parking').reduce((a, x) => a + stallsFromGross(x.grossM2, p), 0);
      if (provided >= required) {
        converged = true;
        break;
      }
      let need = 0;
      let acc = 0;
      while (need < storeys.length && acc < required) acc += stallsFromGross(storeys[need++]!.grossM2, p);
      const next = Math.max(k + 1, need);
      if (next >= storeys.length) break;
      k = next;
    }
    if (converged) storeys = trimParking(storeys, type, p, use, org, n, big);
    const primaryGross = converged ? storeys.filter((x) => x.use === use).reduce((a, x) => a + x.grossM2, 0) : -1;
    return { storeys, converged, primaryGross };
  };

  let best: ReturnType<typeof build> | null = null;
  if (o.lowRise) {
    // a smaller footprint over more storeys often yields more saleable area under the 10,000 m² cap
    const cap = Math.min(farCap, EXTRA_LARGE_AREA_M2 - 1);
    const tried = new Set<number>();
    for (let nS = E.length; nS >= 1; nS--) {
      const target = Math.min(cMax, cap / nS);
      const key = Math.round(target * 10);
      if (tried.has(key) || target < 50) continue;
      tried.add(key);
      const cand = build(footprintFor(target));
      if (cand.storeys.length > 0 && (!best || cand.primaryGross > best.primaryGross + 1e-6)) best = cand;
    }
  } else {
    const fp = tBest >= tMax ? E0 : cutAt(tBest);
    if (mpolyArea(fp) >= 50) best = build(fp);
  }
  if (!best || best.storeys.length === 0)
    return infeasible(o.id, o.name, regime, 'No footprint inside the envelope leaves the required open space.', assumptions);
  const { storeys, converged } = best;
  if (!storeys.some((x) => x.use === use))
    return infeasible(o.id, o.name, regime, 'Required parking would occupy every storey.', assumptions);
  if (!converged) assumptions.push('Parking did not converge within 10 iterations; see the parking check.');
  return { id: o.id, name: o.name, regime, feasible: true, storeys, assumptions };
}
