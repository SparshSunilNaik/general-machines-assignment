/**
 * Design defaults (NOT law) — from spec/rules-spec.ts DESIGN_DEFAULTS and the engine contract.
 * Every value here is a visible, editable assumption.
 */
import type { BuildingTypeId, DesignParams } from '../../contracts/engine';

export const THAI_AREA_UNITS = { raiM2: 1600, nganM2: 400, sqWahM2: 4 } as const;

const TYPICAL_STOREY_HEIGHT_M: Record<BuildingTypeId, number> = { condominium: 3.0, hotel: 3.2, office: 3.8 };
const NET_TO_GROSS: Record<BuildingTypeId, number> = { condominium: 0.75, hotel: 0.7, office: 0.8 };
const AVG_UNIT_NET_M2: Record<BuildingTypeId, number> = { condominium: 35, hotel: 32, office: 0 };

export function defaultDesignParams(type: BuildingTypeId): DesignParams {
  return {
    groundStoreyHeightM: 4.5,
    typicalStoreyHeightM: TYPICAL_STOREY_HEIGHT_M[type],
    parapetAndPlantM: 1.5,
    netToGross: NET_TO_GROSS[type],
    avgUnitNetM2: AVG_UNIT_NET_M2[type],
    parkingGrossM2PerStall: 30,
    balconyShareOfResidentialGross: 0.08,
    towerMaxDepthM: 22,
    permeableShareOfOpenSpace: 0.5,
  };
}

/** Merge user overrides, ignoring non-finite or non-positive numbers (except shares that may be 0). */
export function resolveDesignParams(type: BuildingTypeId, overrides: Partial<DesignParams> | undefined): DesignParams {
  const d = defaultDesignParams(type);
  if (!overrides) return d;
  const out: DesignParams = { ...d };
  (Object.keys(d) as (keyof DesignParams)[]).forEach((k) => {
    const v = overrides[k];
    if (typeof v !== 'number' || !Number.isFinite(v)) return;
    const shareKey = k === 'balconyShareOfResidentialGross' || k === 'permeableShareOfOpenSpace' || k === 'parapetAndPlantM';
    if (shareKey ? v >= 0 : v > 0) out[k] = v;
  });
  if (type === 'office') out.avgUnitNetM2 = overrides.avgUnitNetM2 && overrides.avgUnitNetM2 > 0 ? overrides.avgUnitNetM2 : 0;
  return out;
}

/** Minimum storey footprint the envelope keeps stacking (below this nothing useful is buildable). */
export const MIN_STOREY_AREA_M2 = 50;
/** Display cap for the high-rise envelope. */
export const HIGH_RISE_DISPLAY_CAP_M = 300;
/** Minimum tower floorplate dimension (both sides). */
export const TOWER_MIN_WIDTH_M = 12;
/** A tower storey smaller than this share of the base floorplate is not added (stubby crown). */
export const TOWER_MIN_STOREY_SHARE = 0.3;
