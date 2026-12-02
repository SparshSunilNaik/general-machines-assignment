/**
 * Shared design-generator types and helpers. The generator's own numbers are only used to make
 * design decisions; every number shown to the user is re-derived by the independent checker.
 */
import type { BuildingTypeId, DesignParams, Regime, StoreyUse } from '../../contracts/engine';
import type { MPoly } from '../geo/types';
import type { PlotModel } from '../plot';
import type { ResolvedFrontage } from '../rulesApply';
import { isExtraLarge, isLargeBuilding, parkingRequired } from '../rules/buildingControl';

export interface DesignStoreyModel {
  index: number;
  zBottomM: number;
  zTopM: number;
  use: StoreyUse;
  geometry: MPoly;
  grossM2: number;
}

export interface DesignModel {
  id: string;
  name: string;
  regime: Regime;
  feasible: boolean;
  infeasibleReason?: string;
  /** true if infeasibility could disappear at the favourable end of an input interval. */
  infeasibleDependsOnIntervals?: boolean;
  storeys: DesignStoreyModel[];
  assumptions: string[];
}

export interface DesignContext {
  plot: PlotModel;
  frontages: ResolvedFrontage[];
  params: DesignParams;
  type: BuildingTypeId;
  /** Zone FAR × area for FAR (before the MR33 10:1 cap). */
  zoneFar: number;
  osrPct: number;
  areaForFarM2: number;
}

export function primaryUse(type: BuildingTypeId): StoreyUse {
  return type === 'condominium' ? 'residential' : type === 'hotel' ? 'hotel' : 'office';
}

/** Units (condo units / hotel keys) from a primary-use gross area. */
export function unitsFromGross(type: BuildingTypeId, grossPrimaryM2: number, p: DesignParams): number {
  if (type === 'office' || p.avgUnitNetM2 <= 0) return 0;
  return Math.floor((grossPrimaryM2 * p.netToGross) / p.avgUnitNetM2 + 1e-9);
}

export function stallsFromGross(parkingGrossM2: number, p: DesignParams): number {
  return Math.floor(parkingGrossM2 / p.parkingGrossM2PerStall + 1e-9);
}

/** Generator-side parking requirement (worst case: 1/120 m² basis = total GFA incl. parking). */
export function generatorParkingRequired(
  type: BuildingTypeId,
  storeys: DesignStoreyModel[],
  p: DesignParams,
): number {
  const gfa = storeys.reduce((s, x) => s + x.grossM2, 0);
  const largest = storeys.reduce((m, x) => Math.max(m, x.grossM2), 0);
  const hClass = storeys.reduce((m, x) => Math.max(m, x.zTopM), 0);
  const primary = storeys.filter((s) => s.use === primaryUse(type)).reduce((s, x) => s + x.grossM2, 0);
  const units = unitsFromGross(type, primary, p);
  return parkingRequired({
    type,
    units,
    avgUnitNetM2: p.avgUnitNetM2,
    officeNetM2: type === 'office' ? primary * p.netToGross : 0,
    basisM2: gfa,
    large: isLargeBuilding(gfa, largest, hClass) || isExtraLarge(gfa, largest),
  }).required;
}

export function infeasible(id: string, name: string, regime: Regime, reason: string, assumptions: string[], dependsOnIntervals = false): DesignModel {
  return { id, name, regime, feasible: false, infeasibleReason: reason, infeasibleDependsOnIntervals: dependsOnIntervals, storeys: [], assumptions };
}
