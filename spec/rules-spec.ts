/**
 * Typed rules specification — Bangkok plot feasibility tool.
 *
 * Status: RESEARCH ARTEFACT (2 Dec 2026). This file is the contract between the research
 * (docs/RESEARCH.md) and the implementation. It contains no UI or geometry code.
 *
 * Design principles (see docs/DECISIONS.md):
 *  1. Every rule carries its legal source and a confidence tag. Nothing is hard-coded elsewhere.
 *  2. Geometric envelope rules (setbacks, height planes) are separate from capacity / compliance
 *     checks (FAR, OSR, open space, parking, access, use permission). An envelope is NOT a design.
 *  3. Uncertain inputs are intervals with provenance. Each rule is evaluated at the worst case for
 *     that rule (setback grows with road width, the 2:1 plane shrinks with it).
 *  4. A check can only be PASS if every input it used is verified and the rule itself is
 *     VERIFIED_PRIMARY. Otherwise the best it can be is CONDITIONAL. Unknowns are UNRESOLVED.
 */

// ───────────────────────────── provenance & confidence ─────────────────────────────

/** How sure we are that the rule text is what the law says. */
export type RuleConfidence =
  | 'VERIFIED_PRIMARY' // read in the Gazette text or an official facsimile/consolidation
  | 'SECONDARY_ONLY' // professional consolidation (e.g. ASA) — not checked against the Gazette
  | 'INTERPRETATION' // law text verified, but how it applies here is our reading
  | 'UNVERIFIED'; // believed true, no adequate source yet

/** Where an input value came from. Ordered from most to least trustworthy. */
export type InputSource =
  | 'user_survey' // user typed it from a deed / survey and ticked "verified"
  | 'official_list' // e.g. the 2556 plan's road-width list (gives a class, not a number)
  | 'official_gis' // BMA ArcGIS zoning layer (reference copy of the legal map)
  | 'osm_measured' // derived from OpenStreetMap geometry/tags
  | 'estimated' // our heuristic (e.g. lanes × 3.25 m)
  | 'default'; // nothing known; a stated default

export interface Interval {
  min: number;
  max: number;
}

export interface Provenanced<T> {
  value: T;
  source: InputSource;
  note?: string;
}

export interface Citation {
  instrument: string; // e.g. 'กฎกระทรวงฉบับที่ 55 (พ.ศ. 2543)'
  clause: string; // e.g. 'ข้อ 41 วรรคสอง (1)–(3)'
  gazette?: string; // e.g. 'ราชกิจจานุเบกษา เล่ม 130 ตอนที่ 41 ก, 16 พ.ค. 2556'
  url: string;
  thai: string; // verbatim key text
  english: string; // our translation
}

// ───────────────────────────────────── inputs ─────────────────────────────────────

export type BuildingTypeId = 'condominium' | 'hotel' | 'office';

/** One plot edge (or chain of edges) that abuts a road. Plot edge == road ROW boundary (assumption A3). */
export interface RoadFrontage {
  edgeIndices: number[]; // indices into the plot ring
  roadName?: string;
  isPublicRoad: Provenanced<boolean>; // private soi ⇒ access checks fail/unresolved
  /** Legal right-of-way width (เขตทาง), NOT carriageway. An interval when not surveyed. */
  rowWidthM: Provenanced<Interval>;
}

export interface WaterFrontage {
  edgeIndices: number[];
  kind: 'canal' | 'lake';
  widthM: Provenanced<Interval>;
}

export interface PlotInput {
  /** WGS84 ring as drawn (closed, CCW after normalisation). Projected to UTM 47N (EPSG:32647) for all maths. */
  ringLngLat: [number, number][];
  /** Deed area if known (rai-ngan-wah converted). FAR legally uses land area; drawn area is an estimate. */
  deedAreaM2?: Provenanced<number>;
  roads: RoadFrontage[];
  water: WaterFrontage[];
  buildingType: BuildingTypeId;
}

// ───────────────────────────────────── zoning ─────────────────────────────────────

export type PlanVersion = 'BKK_2556'; // the draft 4th revision is NOT law (see RESEARCH §1)

export interface ZoneRules {
  plan: PlanVersion;
  zone: string; // 'ย.10'
  far: number; // max FAR (no bonus)
  osrPct: number; // min open space as % of total floor area
  permeableShareOfOpenSpace: number; // 0.5
  clause: Citation;
  /** Use restrictions keyed by building type. */
  use: Record<BuildingTypeId, UseRule>;
  /** FAR bonuses — never applied to a compliant result; shown as what-ifs only (DECISIONS D9). */
  bonuses: BonusRule[];
}

export type UseRule =
  | { kind: 'permitted'; citation: Citation }
  | {
      kind: 'conditional';
      /** e.g. hotel > 80 rooms needs ROW ≥ 12 m per ข้อ 36, or ≤ 500 m from a station platform (ข้อ 37). */
      thresholdDescription: string;
      appliesIf: { rooms?: number; gfaM2?: number };
      requires: { minRowWidthM?: number; orWithinStationM?: number };
      citation: Citation;
    }
  | { kind: 'prohibited'; citation: Citation };

export interface BonusRule {
  id: 'cl52_affordable' | 'cl53_public_open_space' | 'cl54_park_ride' | 'cl55_retention' | 'cl56_green';
  maxPctOfFar: number; // each ≤ 20; combined ≤ 20 (ข้อ 57)
  eligibleTypes: BuildingTypeId[] | 'public_buildings_only';
  confidence: RuleConfidence;
  citation: Citation;
}

/** Plot lies in more than one zone (by polygon intersection, not centroid). */
export interface ZoneLookupResult {
  parts: { zone: string; subzone: string; far: number; osrPct: number; areaShare: number }[];
  /** true if > 1 zone with share > 0.5 % OR plot within 2 m of a zone boundary → manual review. */
  requiresManualReview: boolean;
  source: 'official_gis';
  disclaimer: string; // GIS is a reference copy; the Gazette map/annex prevails
}

// ─────────────────────────────── envelope (geometry) ───────────────────────────────

/**
 * Envelope rules produce, for a height h (top of a storey), a region to REMOVE from the plot.
 * allowedFootprint(h) = plot − ⋃ exclusions(h). Results are MultiPolygons (may be split or holed).
 * Evaluated per storey; the envelope is the stack of allowed footprints.
 */
export type EnvelopeRule =
  | {
      id: 'road_setback';
      // MR55 ข้อ 41 ว.2 / BMA ข้อ 50. For buildings > 2 storeys or > 8 m.
      // W < 10: 6 m from road centreline  ⇒ (6 − W/2) m from the plot edge (assumes plot edge = ROW edge)
      // 10 ≤ W ≤ 20: W/10 from ROW edge;  W > 20: 2 m from ROW edge.
      worstCase: 'max_over_width_interval';
      confidence: 'VERIFIED_PRIMARY';
      citation: Citation;
    }
  | {
      id: 'water_setback'; // MR55 ข้อ 42: <10 m → 3; ≥10 m → 6; lake → 12 (from the waterway boundary)
      confidence: 'VERIFIED_PRIMARY';
      citation: Citation;
    }
  | {
      id: 'boundary_openings';
      // MR55 ข้อ 50 (H < 23 m): walls with openings/balconies ≥ 2 m (≤ 9 m) / ≥ 3 m (> 9 m or storey ≥ 3)
      // Assumption A6: condo façades have openings on all sides → apply the opening distance everywhere.
      confidence: 'VERIFIED_PRIMARY';
      citation: Citation;
    }
  | {
      id: 'bma_all_round_space'; // BMA: ≥ 1 m (H ≤ 15 m) / ≥ 2 m (H > 15 m) all round
      confidence: 'VERIFIED_PRIMARY';
      citation: Citation;
    }
  | {
      id: 'highrise_6m'; // MR33 ข้อ 4 (MR50): H ≥ 23 m or GFA ≥ 10,000 m² → 6 m from boundaries & roads, incl. basement
      confidence: 'SECONDARY_ONLY';
      citation: Citation;
    }
  | {
      id: 'height_plane_2to1';
      // MR55 ข้อ 44 / BMA ข้อ 49: H(p) ≤ 2 · d⊥(p, far ROW boundary of nearest public road)
      // Far boundary = frontage edge offset outward by W. ⇒ at height h exclude points within (h/2 − W) of the edge.
      // Worst case: W.min. Corner plots (ข้อ 46) — conservative v1 applies every frontage (DECISIONS D7).
      worstCase: 'min_over_width_interval';
      confidence: 'VERIFIED_PRIMARY';
      citation: Citation;
    };

/** Two envelopes are always computed: the 23 m / 10,000 m² threshold is the key Bangkok design decision. */
export type EnvelopeRegime = 'low_rise' /* H < 23 m and GFA < 10,000 m² */ | 'high_rise';

// ─────────────────────────────── compliance checks ───────────────────────────────

export type CheckStatus =
  | 'PASS' // rule VERIFIED_PRIMARY, every input verified, requirement met
  | 'CONDITIONAL' // met, but relies on an estimate, a secondary source, or an interpretation
  | 'FAIL' // not met even in the most favourable reading
  | 'UNRESOLVED' // cannot be decided (missing input / rule not implementable) — never shown as pass
  | 'NOT_APPLICABLE';

export type CheckId =
  | 'use_permitted'
  | 'far'
  | 'osr_open_space'
  | 'permeable_area'
  | 'building_control_open_space'
  | 'envelope_containment' // every storey of the design ⊂ allowed footprint at that storey's top
  | 'highrise_access_frontage' // MR33 ข้อ 2: ≥ 12 m frontage on public road ROW ≥ 10 m (≥ 18 m if GFA > 30,000)
  | 'fire_road_6m' // MR33 ข้อ 3 — ring continuity UNRESOLVED (B open question 4)
  | 'bma_frontage_facade' // BMA ข้อ 52(6), 53
  | 'parking_count'
  | 'eia_trigger' // informational: ≥ 80 units or ≥ 4,000 m² → EIA required (not a fail)
  | 'zone_split_review'
  | 'area_ordinances' // corridor ordinances not read; BTS safety-zone draft
  | 'deed_area_match';

export interface CheckResult {
  id: CheckId;
  status: CheckStatus;
  required?: string; // human-readable, with numbers
  provided?: string;
  reasons: string[]; // why CONDITIONAL / UNRESOLVED — shown in UI
  ruleConfidence: RuleConfidence;
  inputsUsed: { name: string; source: InputSource }[];
  citations: Citation[];
}

/** Overall verdict can never be stronger than its weakest check. */
export function overallVerdict(checks: CheckResult[]): 'PASS' | 'CONDITIONAL' | 'FAIL' | 'UNRESOLVED' {
  const s = checks.filter((c) => c.status !== 'NOT_APPLICABLE').map((c) => c.status);
  if (s.includes('FAIL')) return 'FAIL';
  if (s.includes('UNRESOLVED')) return 'UNRESOLVED';
  if (s.includes('CONDITIONAL')) return 'CONDITIONAL';
  return 'PASS';
}

/** Status of a single check from its parts (implementation must use this, not ad-hoc logic). */
export function checkStatus(args: {
  metInWorstCase: boolean;
  metInBestCase: boolean;
  decidable: boolean;
  ruleConfidence: RuleConfidence;
  inputSources: InputSource[];
}): CheckStatus {
  if (!args.decidable) return 'UNRESOLVED';
  if (!args.metInBestCase) return 'FAIL';
  if (!args.metInWorstCase) return 'UNRESOLVED'; // depends on where the true value lies in the interval
  const inputsVerified = args.inputSources.every((s) => s === 'user_survey' || s === 'official_list');
  return args.ruleConfidence === 'VERIFIED_PRIMARY' && inputsVerified ? 'PASS' : 'CONDITIONAL';
}

// ─────────────────────────────── floor-area accounting ───────────────────────────────

/**
 * GFA for FAR (DECISIONS D5). The 2556 plan does not define floor area; we follow BMA 2544 ข้อ 5(62):
 * gross area inside outer walls/beams of every storey people can enter, INCLUDING balconies,
 * parking floors, ramps and basements; EXCLUDING the open roof deck and shafts/voids.
 * Each line item is reported so "the floor areas add up" is auditable.
 */
export interface FloorAreaLine {
  storey: number; // 0 = ground; negative = basement
  use: 'residential' | 'hotel' | 'office' | 'lobby_amenity' | 'parking' | 'plant';
  grossM2: number; // polygon area of the slab outline
  balconyM2: number; // counted in GFA (INTERPRETATION)
  countsTowardFar: boolean;
  countsTowardFarConfidence: RuleConfidence;
}

// ─────────────────────────────── design assumptions ───────────────────────────────

/** Visible, editable defaults. None of these are law. */
export const DESIGN_DEFAULTS = {
  groundStoreyHeightM: 4.5,
  typicalStoreyHeightM: { condominium: 3.0, hotel: 3.2, office: 3.8 },
  netToGrossEfficiency: { condominium: 0.75, hotel: 0.7, office: 0.8 },
  avgUnitNetM2: { condominium: 35, hotel: 32 /* key */, office: Number.NaN },
  parkingGrossM2PerStall: 30, // stall 2.4×5.0 + share of 6 m aisle + ramps (estimate)
  thaiAreaUnits: { raiM2: 1600, nganM2: 400, sqWahM2: 4 },
} as const;
