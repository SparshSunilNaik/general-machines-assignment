/**
 * Design (b) 'podium_tower' (high-rise regime): ground lobby/amenity storey, parking podium sized
 * by the parking fixed point (parking counts in GFA, D10), and a tower whose floorplate is the
 * largest inscribed rectangle (orientation 0–180° in 5° steps, depth ≤ towerMaxDepthM, both sides
 * ≥ 12 m). Each tower storey = rectangle ∩ that storey's allowed footprint, so the 2:1 plane cuts
 * the upper floors. Whole storeys only, stopping before GFA would exceed the FAR limit.
 */
import type { MPoly } from '../geo/types';
import { dropSlivers, mpolyArea, mpolyPerimeter } from '../geo/polygon';
import { intersection } from '../geo/clip';
import { inscribedRectCandidates, refineRect, type InscribedRect } from '../geo/inscribedRect';
import type { EnvelopeModel } from '../envelope';
import { HIGH_RISE_DISTANCE_M, MR33_FAR_CAP, TOL, openSpaceRates } from '../rules/buildingControl';
import { TOWER_MIN_STOREY_SHARE, TOWER_MIN_WIDTH_M } from '../rules/defaults';
import {
  type DesignContext,
  type DesignModel,
  type DesignStoreyModel,
  generatorParkingRequired,
  infeasible,
  primaryUse,
  stallsFromGross,
} from './common';
import { areaInConvex, clipToConvex, expandRect } from './geomHelpers';

const ID = 'podium_tower';
const NAME = 'Podium + tower (high-rise)';

export function generatePodiumTower(env: EnvelopeModel, ctx: DesignContext): DesignModel {
  const { plot, params: p, type } = ctx;
  const assumptions = [
    `Tower floorplate = largest inscribed rectangle in the high-rise allowed footprint (orientation searched 0–180° in 5° steps, depth ≤ ${p.towerMaxDepthM} m, both sides ≥ ${TOWER_MIN_WIDTH_M} m); upper storeys are that rectangle cut by each storey's envelope.`,
    'Podium = ground lobby/amenity storey plus whole parking storeys; the podium is grown around the tower until uncovered open space and the permeable share run out.',
    `Parking at ${p.parkingGrossM2PerStall} m² gross per stall, counted in GFA (D10); no basements (all parking above ground).`,
    `A tower storey smaller than ${Math.round(TOWER_MIN_STOREY_SHARE * 100)} % of the base floorplate is not built.`,
    'Fire road (MR33 ข้อ 3) assumed as a 6 m paved ring around the podium inside the 6 m band; its area is not permeable (D26).',
  ];
  if (!env.feasible) return infeasible(ID, NAME, 'high_rise', env.infeasibleReason ?? 'High-rise envelope is empty.', assumptions, true);
  if (ctx.zoneFar <= 0) return infeasible(ID, NAME, 'high_rise', `Zone FAR is ${ctx.zoneFar}: no floor area is permitted.`, assumptions);
  const farCap = Math.min(ctx.zoneFar, MR33_FAR_CAP) * ctx.areaForFarM2;
  const E = env.storeys;
  const E0 = E[0]!.geometry;
  const use = primaryUse(type);

  // Estimate the podium height to choose the tower level: parking ≈ GFA/120 stalls (large building).
  const estStalls = Math.ceil(farCap / 120);
  const lvl1 = E[1]?.areaM2 ?? E[0]!.areaM2;
  const kEst = Math.min(E.length - 2, Math.max(1, Math.ceil((estStalls * p.parkingGrossM2PerStall) / Math.max(1, 0.6 * lvl1))));
  const tb = Math.max(1, Math.min(E.length - 1, kEst + 1));
  const opt = { minSide: TOWER_MIN_WIDTH_M, maxDepth: p.towerMaxDepthM, angleStepDeg: 5, coarseRes: 1, fineRes: 0.25 };
  const baseGeom = E[tb]?.geometry ?? E0;
  const cands = inscribedRectCandidates(baseGeom, opt);
  if (cands.length === 0)
    return infeasible(ID, NAME, 'high_rise', `No inscribed ${TOWER_MIN_WIDTH_M} m-wide tower rectangle fits the high-rise footprint at ${E[tb]?.zTopM.toFixed(1) ?? '0'} m.`, assumptions, true);

  // Score each orientation by the tower GFA it can deliver from level tb up to the FAR budget.
  const budget = Math.max(0, farCap - (kEst + 1) * 0.6 * lvl1);
  const potential = (r: InscribedRect) => {
    let s = 0;
    for (let j = tb; j < E.length && s < budget; j++) {
      const a = areaInConvex(E[j]!.geometry, r.corners);
      if (a < TOWER_MIN_STOREY_SHARE * r.areaM2) break;
      s += a;
    }
    return Math.min(s, budget);
  };
  const scored = cands.map((c) => ({ c, s: potential(c) })).sort((a, b) => b.s - a.s || b.c.areaM2 - a.c.areaM2);
  let rect: InscribedRect | null = null;
  for (const { c } of scored.slice(0, 3)) {
    rect = refineRect(baseGeom, c, opt);
    if (rect) break;
  }
  if (!rect) return infeasible(ID, NAME, 'high_rise', `No inscribed ${TOWER_MIN_WIDTH_M} m-wide tower rectangle could be verified inside the footprint.`, assumptions, true);
  const R = rect;

  // Podium: E0 ∩ (rectangle grown by d), d maximal subject to open space and permeable share.
  const land = Math.max(plot.areaM2, ctx.areaForFarM2);
  const rate = openSpaceRates(type).worst;
  const osr = ctx.osrPct / 100;
  const r6 = HIGH_RISE_DISTANCE_M;
  const podiumAt = (d: number): MPoly => dropSlivers(intersection(E0, [[expandRect(R.corners, d)]]));
  const okPodium = (g: MPoly) => {
    const C = mpolyArea(g);
    const open = plot.areaM2 - C;
    const req = Math.max(osr * farCap, rate * land, rate * C);
    const ring = mpolyPerimeter(g) * r6 + Math.PI * r6 * r6;
    return open >= req * 1.001 && open - ring >= 0.5 * open * 1.01;
  };
  let podium = podiumAt(0);
  if (okPodium(podium)) {
    let lo = 0;
    let hi = Math.sqrt(plot.areaM2) * 2;
    if (okPodium(podiumAt(hi))) lo = hi;
    else
      for (let it = 0; it < 14 && hi - lo > 0.05; it++) {
        const mid = (lo + hi) / 2;
        if (okPodium(podiumAt(mid))) lo = mid;
        else hi = mid;
      }
    podium = podiumAt(lo);
  } else {
    assumptions.push('Even a podium no larger than the tower cannot meet the open-space and permeable minimums; see the checks.');
  }
  const podiumArea = mpolyArea(podium);
  if (podiumArea < 50) return infeasible(ID, NAME, 'high_rise', 'Podium footprint inside the high-rise envelope is below 50 m².', assumptions, true);
  const podiumGeoms = E.map((s) => {
    if (Math.abs(s.areaM2 - E[0]!.areaM2) <= 1e-6) return { g: podium, a: podiumArea };
    const g = dropSlivers(intersection(podium, s.geometry));
    return { g, a: mpolyArea(g) };
  });
  const towerCache = new Map<number, { g: MPoly; a: number }>();
  const towerAt = (j: number) => {
    let t = towerCache.get(j);
    if (!t) {
      const g = clipToConvex(E[j]!.geometry, R.corners, R.areaM2);
      t = { g, a: mpolyArea(g) };
      towerCache.set(j, t);
    }
    return t;
  };

  let k = 0;
  let storeys: DesignStoreyModel[] = [];
  let converged = false;
  for (let iter = 0; iter < 10; iter++) {
    storeys = [];
    let gfa = 0;
    const push = (i: number, u: DesignStoreyModel['use'], g: MPoly, a: number) => {
      storeys.push({ index: i, zBottomM: E[i]!.zBottomM, zTopM: E[i]!.zTopM, use: u, geometry: g, grossM2: a });
      gfa += a;
    };
    if (podiumArea > farCap + TOL) break;
    push(0, 'lobby_amenity', podium, podiumArea);
    let i = 1;
    for (; i <= k && i < E.length; i++) {
      const pg = podiumGeoms[i]!;
      if (pg.a < 50 || gfa + pg.a > farCap + TOL) break;
      push(i, 'parking', pg.g, pg.a);
    }
    if (i <= k) break; // podium cannot hold the parking
    for (; i < E.length; i++) {
      const t = towerAt(i);
      if (t.a < TOWER_MIN_STOREY_SHARE * R.areaM2) break;
      if (gfa + t.a > farCap + TOL) break;
      push(i, use, t.g, t.a);
    }
    const required = generatorParkingRequired(type, storeys, p);
    const provided = storeys.filter((s) => s.use === 'parking').reduce((s, x) => s + stallsFromGross(x.grossM2, p), 0);
    if (provided >= required) {
      converged = true;
      break;
    }
    let need = 0;
    let acc = 0;
    while (need + 1 < E.length && acc < required) acc += stallsFromGross(podiumGeoms[++need]!.a, p);
    k = Math.max(k + 1, need);
  }
  if (storeys.length === 0) return infeasible(ID, NAME, 'high_rise', 'The FAR limit is smaller than one podium storey.', assumptions);
  if (!storeys.some((s) => s.use === use))
    return infeasible(ID, NAME, 'high_rise', 'No tower storey fits under the FAR limit once the required parking is provided.', assumptions);
  if (!converged) assumptions.push('Parking did not converge within 10 iterations; see the parking check.');
  return { id: ID, name: NAME, regime: 'high_rise', feasible: true, storeys, assumptions };
}
