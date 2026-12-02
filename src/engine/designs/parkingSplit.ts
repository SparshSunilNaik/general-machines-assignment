/**
 * Size parking to the requirement instead of in whole storeys: the top parking storey is split by a
 * line parallel to the main frontage into a rear parking part (just enough whole stalls) and a front
 * part in the primary use. Both parts carry the same storey index (one floor, two uses).
 */
import type { BuildingTypeId, DesignParams, StoreyUse } from '../../contracts/engine';
import type { MPoly, Pt } from '../geo/types';
import { areaClippedByHalfPlanes, mpolyArea } from '../geo/polygon';
import { clipToConvexFast } from '../geo/fastclip';
import { type DesignStoreyModel, generatorParkingRequired, stallsFromGross } from './common';
import { halfPlaneRect } from './geomHelpers';

export function trimParking(
  storeys: DesignStoreyModel[],
  type: BuildingTypeId,
  p: DesignParams,
  primary: StoreyUse,
  /** Point on the main frontage line and the inward normal (into the plot). */
  o: Pt,
  n: Pt,
  big: number,
): DesignStoreyModel[] {
  // First release whole parking storeys (top down) that the requirement no longer needs.
  for (;;) {
    const idx = storeys.map((s, i) => (s.use === 'parking' ? i : -1)).filter((i) => i >= 0);
    if (idx.length === 0) return storeys;
    const lastIdx = idx[idx.length - 1]!;
    const cand = storeys.slice();
    cand[lastIdx] = { ...storeys[lastIdx]!, use: primary };
    const req = generatorParkingRequired(type, cand, p);
    const prov = cand.filter((s) => s.use === 'parking').reduce((a, s) => a + stallsFromGross(s.grossM2, p), 0);
    if (prov >= req) storeys = cand;
    else break;
  }
  const parkIdx = storeys.map((s, i) => (s.use === 'parking' ? i : -1)).filter((i) => i >= 0);
  if (parkIdx.length === 0) return storeys;
  const top = parkIdx[parkIdx.length - 1]!;
  const mixed = storeys[top]!;
  const below = parkIdx.slice(0, -1).reduce((a, i) => a + stallsFromGross(storeys[i]!.grossM2, p), 0);
  const geom = mixed.geometry;
  const full = mixed.grossM2;
  let tMax = 0;
  let tMin = Infinity;
  for (const poly of geom) for (const v of poly[0] ?? []) {
    const t = n[0] * (v[0] - o[0]) + n[1] * (v[1] - o[1]);
    tMax = Math.max(tMax, t);
    tMin = Math.min(tMin, t);
  }
  /** area of the rear part {n·(x−o) ≥ t} */
  const rearArea = (t: number) => areaClippedByHalfPlanes(geom, [[[o[0] + t * n[0], o[1] + t * n[1]], n]]);
  const split = (stalls: number): DesignStoreyModel[] | null => {
    const target = stalls * p.parkingGrossM2PerStall + 0.5;
    if (target >= full - 50) return null; // remainder too small to be useful: keep the whole storey
    let lo = tMin;
    let hi = tMax;
    for (let it = 0; it < 50 && hi - lo > 1e-4; it++) {
      const mid = (lo + hi) / 2;
      if (rearArea(mid) >= target) lo = mid;
      else hi = mid;
    }
    const rear: MPoly = clipToConvexFast(geom, halfPlaneRect(o, [-n[0], -n[1]], -lo, big));
    const front: MPoly = clipToConvexFast(geom, halfPlaneRect(o, n, lo, big));
    const ra = mpolyArea(rear);
    const fa = mpolyArea(front);
    if (stallsFromGross(ra, p) < stalls || fa < 50) return null;
    const out = storeys.slice();
    out.splice(top, 1, { ...mixed, use: 'parking', geometry: rear, grossM2: ra }, { ...mixed, use: primary, geometry: front, grossM2: fa });
    return out;
  };
  let need = generatorParkingRequired(type, storeys, p) - below;
  for (let iter = 0; iter < 6; iter++) {
    if (need <= 0) need = 1;
    const cand = split(need);
    if (!cand) return storeys;
    const req = generatorParkingRequired(type, cand, p);
    const prov = cand.filter((s) => s.use === 'parking').reduce((a, s) => a + stallsFromGross(s.grossM2, p), 0);
    if (prov >= req) return cand;
    need += req - prov;
  }
  return storeys;
}
