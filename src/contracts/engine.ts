/**
 * ENGINE CONTRACT — frozen v1 (2 Dec 2026). Owned by the coordinator.
 * Engine (src/engine) implements `analyze`. UI (src/app) and map (src/map) consume EngineResult.
 * Changes require a coordinator edit + DECISIONS.md note. Do NOT edit from an agent branch.
 *
 * Coordinates: all geometry crossing this boundary is WGS84 [lng, lat]. Heights in metres above
 * road/ground level. Internally the engine computes in UTM 47N (EPSG:32647) metres.
 */

export type LngLat = [number, number];
/** GeoJSON-style: polygons → rings (first = outer, rest = holes) → positions. */
export type MultiPolygonLngLat = LngLat[][][];

export interface Interval {
  min: number;
  max: number;
}

export type InputSource =
  | 'user_survey'
  | 'official_list'
  | 'official_gis'
  | 'osm_measured'
  | 'estimated'
  | 'default';

export type RuleConfidence = 'VERIFIED_PRIMARY' | 'SECONDARY_ONLY' | 'INTERPRETATION' | 'UNVERIFIED';

export type CheckStatus = 'PASS' | 'CONDITIONAL' | 'FAIL' | 'UNRESOLVED' | 'NOT_APPLICABLE';

export type BuildingTypeId = 'condominium' | 'hotel' | 'office';

export type Regime = 'low_rise' | 'high_rise';

export interface Citation {
  instrument: string; // 'กฎกระทรวงฉบับที่ 55 (พ.ศ. 2543)'
  instrumentEn: string; // 'Ministerial Regulation No. 55 (B.E. 2543)'
  clause: string; // 'ข้อ 41 วรรคสอง'
  url: string;
  thai: string;
  english: string;
  confidence: RuleConfidence;
}

// ─────────────────────────────── inputs ───────────────────────────────

export interface RoadConnector {
  /** The other public road the frontage road connects to (MR33 ข้อ 2 route test). */
  name: string;
  rowWidthM: Interval;
  source: InputSource;
  /** Minimum ROW along the frontage road between the plot and the connector. */
  continuousMinRowM: Interval;
  continuousSource: InputSource;
}

export interface FrontageInput {
  /** Edge i joins ring[i] → ring[(i+1) % n] of the (unclosed) plot ring. */
  edgeIndex: number;
  roadName: string;
  isPublic: boolean;
  isPublicSource: InputSource;
  /** Legal right-of-way width (เขตทาง), not carriageway. */
  rowWidthM: Interval;
  rowWidthSource: InputSource;
  connector: RoadConnector | null;
}

export type EnvelopeRuleId =
  | 'road_setback' // MR55 ข้อ 41 / BMA ข้อ 50
  | 'height_plane_2to1' // MR55 ข้อ 44 / BMA ข้อ 49
  | 'boundary_openings' // MR55 ข้อ 50 (H < 23 m)
  | 'bma_all_round_space' // BMA all-round 1 m / 2 m
  | 'highrise_6m' // MR33 ข้อ 4 (MR50)
  | 'water_setback'; // MR55 ข้อ 42

export interface DesignParams {
  groundStoreyHeightM: number; // 4.5
  typicalStoreyHeightM: number; // by type default
  parapetAndPlantM: number; // 1.5 — H_top = H_class + this
  netToGross: number;
  avgUnitNetM2: number; // condo unit / hotel key
  parkingGrossM2PerStall: number; // 30
  balconyShareOfResidentialGross: number; // 0.08
  towerMaxDepthM: number; // 22
  permeableShareOfOpenSpace: number; // designer intent, default 0.5
}

export interface EngineInput {
  plot: {
    /** Unclosed ring (first ≠ last), any orientation. Engine normalises. */
    ring: LngLat[];
    /** Deed area if the user entered one (from rai-ngan-wah). FAR uses it when present. */
    deedAreaM2: number | null;
  };
  frontages: FrontageInput[];
  buildingType: BuildingTypeId;
  options: {
    /** Visual/what-if toggles. A disabled rule produces a result flagged `rulesDisabled` — never PASS. */
    enabledEnvelopeRules: Record<EnvelopeRuleId, boolean>;
    cornerMode: 'all_frontages' | 'wider_road_governs';
    designParams?: Partial<DesignParams>;
  };
}

/** Context data loaded once into the engine (baked GeoJSON from public/data). */
export interface EngineContext {
  zoning: GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, ZoningProps>;
  platforms: GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.Polygon | GeoJSON.Point, PlatformProps>;
}

export interface ZoningProps {
  plan: 'BKK_2556';
  zone: string; // 'ย.10'
  subzone: string; // 'ย.10-7'
  far: number;
  osrPct: number;
  colour?: string;
}

export interface PlatformProps {
  station: string;
  network: string; // 'BTS' | 'MRT'
  approximate: boolean; // true if only a station node was available
}

// ─────────────────────────────── outputs ───────────────────────────────

export interface ValidationIssue {
  code:
    | 'TOO_FEW_VERTICES'
    | 'SELF_INTERSECTION'
    | 'DUPLICATE_VERTEX'
    | 'ZERO_AREA'
    | 'TOO_SMALL'
    | 'TOO_LARGE'
    | 'NO_FRONTAGE'
    | 'BAD_FRONTAGE_EDGE'
    | 'OUTSIDE_SUPPORTED_AREA'
    | 'MISSING_INPUT';
  severity: 'error' | 'warning';
  message: string;
  /** Vertex or edge index to highlight, if any. */
  at?: { vertex?: number; edge?: number };
}

export interface PlotSummary {
  areaDrawnM2: number;
  areaForFarM2: number;
  areaForFarSource: 'deed' | 'drawn';
  perimeterM: number;
  edges: { index: number; lengthM: number; bearingDeg: number; midpoint: LngLat }[];
  /** Thai units of areaForFarM2. */
  raiNganWah: { rai: number; ngan: number; sqWah: number };
}

export interface ZonePart {
  zone: string;
  subzone: string;
  far: number;
  osrPct: number;
  areaM2: number;
  share: number; // 0..1
}

export interface ZoningResult {
  parts: ZonePart[];
  primary: ZonePart | null; // largest share
  requiresManualReview: boolean;
  reviewReasons: string[];
  supported: boolean; // primary zone is one we have full rules for (ย.10)
  disclaimer: string;
}

/** A rule as shown in the rules panel, resolved for this plot + type. */
export interface RuleDisplay {
  id: string; // 'G1_road_setback', 'Z_far', …
  group: 'zoning' | 'envelope' | 'capacity' | 'access' | 'parking' | 'environment';
  title: string;
  /** Human-readable value for THIS plot, e.g. "W/10 = 1.10 m from ROW edge (Soi 22, ROW 9.5–12.5 m → worst case 1.25 m)". */
  valueText: string;
  numeric?: { value: number; unit: string };
  appliesTo: Regime[] | 'both';
  citations: Citation[];
  assumptions: string[];
}

export interface EnvelopeStorey {
  index: number; // 0 = ground
  zBottomM: number;
  zTopM: number; // H_class at this storey's roof slab
  areaM2: number;
  geometry: MultiPolygonLngLat; // may be empty, split, holed
  /** Area removed from the plot by each rule at this storey (for "each rule visibly changes it"). */
  removedByRuleM2: Partial<Record<EnvelopeRuleId, number>>;
}

export interface Envelope {
  regime: Regime;
  feasible: boolean;
  infeasibleReason?: string;
  storeys: EnvelopeStorey[];
  /** H_class cap of this regime (low-rise: < 23 m) or where the footprint vanishes / a display cap. */
  maxHeightM: number;
  heightCapReason: string;
  /** Total floor area if every allowed storey were built out (NOT a design, NOT FAR-limited). */
  geometricCapacityM2: number;
  /** Exclusion bands at ground level per rule, for map rule-layers. */
  ruleLayers: { ruleId: EnvelopeRuleId; geometry: MultiPolygonLngLat; areaM2: number }[];
}

export type StoreyUse = 'residential' | 'hotel' | 'office' | 'lobby_amenity' | 'parking' | 'plant';

export interface DesignStorey {
  index: number; // negative = basement
  zBottomM: number;
  zTopM: number;
  use: StoreyUse;
  geometry: MultiPolygonLngLat;
  grossM2: number;
  balconyM2: number;
  countsTowardFar: boolean;
}

export interface CheckResult {
  id: string; // 'far', 'open_space', 'highrise_access', …
  title: string;
  status: CheckStatus;
  required: string;
  provided: string;
  reasons: string[]; // why not PASS
  ruleConfidence: RuleConfidence;
  inputsUsed: { name: string; source: InputSource }[];
  citations: Citation[];
}

export interface DesignMetrics {
  gfaM2: number; // counts toward FAR
  farAchieved: number;
  farLimit: number;
  heightClassM: number; // to roof-deck floor
  heightTopM: number; // to highest point
  storeysAbove: number;
  storeysBelow: number;
  footprintM2: number;
  openSpaceM2: number;
  openSpaceRequiredM2: number;
  permeableM2: number;
  permeableRequiredM2: number;
  fireRoadPavedM2: number;
  units: number; // condo units / hotel keys / 0
  parkingRequired: number;
  parkingProvided: number;
  isHighRise: boolean;
  isExtraLarge: boolean;
}

export interface Design {
  id: string; // 'lowrise_block', 'podium_tower', …
  name: string;
  summary: string; // one line for the comparison card
  regime: Regime;
  feasible: boolean;
  infeasibleReason?: string;
  storeys: DesignStorey[];
  metrics: DesignMetrics;
  checks: CheckResult[];
  verdict: Exclude<CheckStatus, 'NOT_APPLICABLE'>;
  assumptions: string[];
}

export interface EngineResult {
  ok: boolean; // false ⇒ blocking validation errors; envelopes/designs empty
  issues: ValidationIssue[];
  plot: PlotSummary | null;
  zoning: ZoningResult | null;
  rules: RuleDisplay[];
  envelopes: Record<Regime, Envelope> | null;
  designs: Design[];
  /** Global flags shown as banners. */
  flags: {
    rulesDisabled: EnvelopeRuleId[]; // any toggled-off rule ⇒ results are illustrative only
    usesUnverifiedInputs: boolean;
  };
  timingsMs: { total: number; envelope: number; designs: number; checks: number };
  engineVersion: string;
}

/** The single entry point. Pure and synchronous; the UI runs it inside a Web Worker. */
export type Analyze = (input: EngineInput, context: EngineContext) => EngineResult;
