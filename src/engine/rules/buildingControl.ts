/**
 * Building-control rule data and pure functions (single source of truth for envelope + checker).
 * Thresholds are inclusive exactly as written (DECISIONS D24) and compared with a 1e-6 tolerance,
 * never rounded.
 */
import type { BuildingTypeId, EnvelopeRuleId, Interval } from '../../contracts/engine';

export const TOL = 1e-6;
/** a ≥ b with tolerance. */
export const gte = (a: number, b: number) => a >= b - TOL;
/** a > b strictly (beyond tolerance). */
export const gt = (a: number, b: number) => a > b + TOL;
export const lt = (a: number, b: number) => a < b - TOL;
export const lte = (a: number, b: number) => a <= b + TOL;

// ───────── classification (MR33 ข้อ 1, MR55 ข้อ 1) ─────────
export const HIGH_RISE_HEIGHT_M = 23.0; // H_class ≥ 23.00 (roof-deck floor)
export const EXTRA_LARGE_AREA_M2 = 10_000; // total or any storey ≥ 10,000.00
export const ACCESS_18M_GFA_M2 = 30_000; // > 30,000.00 ⇒ 18 m road
export const LARGE_BUILDING_AREA_M2 = 2_000; // > 2,000 (MR55 ข้อ 1 / BMA ข้อ 5(101))
export const LARGE_BUILDING_MIDSIZE_AREA_M2 = 1_000; // ≥ 15 m and > 1,000
export const LARGE_BUILDING_MIDSIZE_HEIGHT_M = 15;

export function isHighRise(hClassM: number): boolean {
  return gte(hClassM, HIGH_RISE_HEIGHT_M);
}
export function isExtraLarge(totalM2: number, largestStoreyM2: number): boolean {
  return gte(totalM2, EXTRA_LARGE_AREA_M2) || gte(largestStoreyM2, EXTRA_LARGE_AREA_M2);
}
export function isLargeBuilding(totalM2: number, largestStoreyM2: number, hClassM: number): boolean {
  if (gt(totalM2, LARGE_BUILDING_AREA_M2) || gt(largestStoreyM2, LARGE_BUILDING_AREA_M2)) return true;
  return gte(hClassM, LARGE_BUILDING_MIDSIZE_HEIGHT_M) && gt(totalM2, LARGE_BUILDING_MIDSIZE_AREA_M2);
}
/** MR33 ข้อ 2: required road ROW for the access route. */
export function accessRowRequiredM(gfaM2: number): number {
  return gt(gfaM2, ACCESS_18M_GFA_M2) ? 18 : 10;
}
export const ACCESS_FRONTAGE_MIN_M = 12;

// ───────── G1 road setback (MR55 ข้อ 41 ว.2 / BMA ข้อ 50) ─────────
/** Setback from the plot edge (= ROW edge, D13) for a road of ROW width W. */
export function roadSetbackM(W: number): number {
  if (lt(W, 10)) return Math.max(0, 6 - W / 2); // 6 m from the centreline
  if (lte(W, 20)) return W / 10; // 10 ≤ W ≤ 20 → W/10 from the ROW edge
  return 2; // W > 20 → 2 m from the ROW edge
}
/** Worst case (maximum setback) over a width interval: ends plus band boundaries inside it. */
export function roadSetbackWorst(w: Interval): { setbackM: number; atWidthM: number } {
  const cands = [w.min, w.max, 10, 20, 20 + 2 * TOL].filter((x) => x >= w.min - TOL && x <= w.max + TOL);
  let best = { setbackM: -Infinity, atWidthM: w.min };
  for (const W of cands) {
    const s = roadSetbackM(W);
    if (s > best.setbackM + 1e-12) best = { setbackM: s, atWidthM: W };
  }
  return best;
}

// ───────── G3 2:1 height plane (MR55 ข้อ 44 / BMA ข้อ 49) ─────────
/** At height h above road level, points within this distance of the ROW edge are excluded. Worst case W = W.min. */
export function heightPlaneBandM(hM: number, wMinM: number): number {
  return Math.max(0, hM / 2 - wMinM);
}

// ───────── G4 openings (MR55 ข้อ 50, buildings < 23 m) and BMA ข้อ 54 ─────────
/**
 * Distance of walls with openings/balconies from non-road plot boundaries. The 9 m threshold uses
 * H_top (D23, cautious). MR55 ข้อ 50 is building-level (applies to every storey of a building > 9 m);
 * BMA ข้อ 54 adds the per-storey rule (storey ≥ 3 ⇒ 3 m). The stricter of the two governs.
 * Returns null when the building is ≥ 23 m (H_class), where MR33 ข้อ 4 governs instead.
 */
export function boundaryOpeningsM(buildingHTopM: number, buildingHClassM: number, storeyCount: number): number | null {
  if (isHighRise(buildingHClassM)) return null;
  return lte(buildingHTopM, 9) && storeyCount <= 2 ? 2 : 3;
}

// ───────── G5 BMA all-round open space (BMA ข้อ 55) ─────────
export function bmaAllRoundM(buildingHTopM: number): number {
  return gt(buildingHTopM, 15) ? 2 : 1;
}

// ───────── G6 high-rise 6 m (MR33 ข้อ 4) ─────────
export const HIGH_RISE_DISTANCE_M = 6;

// ───────── G2 water setback (MR55 ข้อ 42) ─────────
export function waterSetbackM(kind: 'canal' | 'lake', widthM: number): number {
  if (kind === 'lake') return 12;
  return lt(widthM, 10) ? 3 : 6;
}

// ───────── capacity ─────────
export const MR33_FAR_CAP = 10;

/** Building-control open-space minimum rates (fraction). D19: hotels evaluated at the residential 30 %. */
export function openSpaceRates(type: BuildingTypeId): { worst: number; best: number } {
  if (type === 'condominium') return { worst: 0.3, best: 0.3 };
  if (type === 'hotel') return { worst: 0.3, best: 0.1 };
  return { worst: 0.1, best: 0.1 };
}

// ───────── parking (BMA ข้อ 84/85; MR7 for large buildings) ─────────
export const CONDO_PARKING_UNIT_MIN_M2 = 60;

export function hotelParking(rooms: number): number {
  if (rooms <= 0) return 0;
  if (rooms <= 30) return 10;
  if (rooms <= 100) return 10 + Math.ceil((rooms - 30) / 5);
  return 24 + Math.ceil((rooms - 100) / 10);
}

export interface ParkingInputs {
  type: BuildingTypeId;
  units: number;
  avgUnitNetM2: number;
  /** Net office area (excludes toilets, lifts — approximated by net-to-gross). */
  officeNetM2: number;
  /** Floor area basis for the 1-per-120 m² large-building rule. */
  basisM2: number;
  large: boolean;
}
export function parkingRequired(p: ParkingInputs): { required: number; perUse: number; perArea: number } {
  let perUse = 0;
  if (p.type === 'condominium') perUse = gte(p.avgUnitNetM2, CONDO_PARKING_UNIT_MIN_M2) ? p.units : 0;
  else if (p.type === 'hotel') perUse = hotelParking(p.units);
  else perUse = p.officeNetM2 > 0 ? Math.ceil(p.officeNetM2 / 60 - 1e-9) : 0;
  const perArea = p.large ? Math.ceil(p.basisM2 / 120 - 1e-9) : 0;
  return { required: Math.max(perUse, perArea), perUse, perArea };
}

// ───────── EIA (MoNRE 2566 Annex 4) ─────────
export function eiaTriggered(type: BuildingTypeId, units: number, gfaM2: number, hClassM: number, largestStoreyM2: number): boolean {
  if (type === 'condominium' || type === 'hotel') return units >= 80 || gte(gfaM2, 4000);
  return isHighRise(hClassM) || isExtraLarge(gfaM2, largestStoreyM2);
}

/** Which envelope rules apply in which regime. */
export const RULES_BY_REGIME: Record<'low_rise' | 'high_rise', EnvelopeRuleId[]> = {
  low_rise: ['road_setback', 'height_plane_2to1', 'boundary_openings', 'bma_all_round_space', 'water_setback'],
  high_rise: ['road_setback', 'height_plane_2to1', 'bma_all_round_space', 'highrise_6m', 'water_setback'],
};
