import { USE_COLOURS } from '../../map/three-layer';
/**
 * Human-facing vocabulary. Wording follows docs/RESEARCH.md and docs/DECISIONS.md — keep it precise:
 * these strings are what a property developer reads to decide whether to trust a number.
 */
import type {
  BuildingTypeId,
  CheckStatus,
  EnvelopeRuleId,
  InputSource,
  Regime,
  RuleConfidence,
  RuleDisplay,
  StoreyUse,
} from '../../contracts/engine';

export type Tone = 'pass' | 'conditional' | 'fail' | 'unresolved' | 'na';

export const STATUS: Record<CheckStatus, { label: string; tone: Tone; blurb: string }> = {
  PASS: {
    label: 'Pass',
    tone: 'pass',
    blurb: 'Met on a verified primary rule, using verified inputs.',
  },
  CONDITIONAL: {
    label: 'Conditional',
    tone: 'conditional',
    blurb: 'Met, but relies on an estimate, a secondary source or an interpretation. Verify before relying on it.',
  },
  FAIL: {
    label: 'Fail',
    tone: 'fail',
    blurb: 'Not met, even in the most favourable reading of the inputs.',
  },
  UNRESOLVED: {
    label: 'Unresolved',
    tone: 'unresolved',
    blurb: 'Cannot be decided with the current inputs: the answer depends on where the true value lies.',
  },
  NOT_APPLICABLE: { label: 'N/A', tone: 'na', blurb: 'Does not apply to this design.' },
};

export const CONFIDENCE: Record<RuleConfidence, { label: string; short: string; blurb: string }> = {
  VERIFIED_PRIMARY: {
    label: 'Verified',
    short: 'VERIFIED',
    blurb: 'Read in the Royal Gazette text, an official facsimile, an official consolidation or an official live service.',
  },
  SECONDARY_ONLY: {
    label: 'Secondary',
    short: 'SECONDARY',
    blurb: 'From a professional consolidation (mostly the Association of Siamese Architects); not checked against the Gazette.',
  },
  INTERPRETATION: {
    label: 'Interpretation',
    short: 'INTERPRETATION',
    blurb: 'The law text is verified; how it applies to this plot is our reading.',
  },
  UNVERIFIED: {
    label: 'Unverified',
    short: 'UNVERIFIED',
    blurb: 'Believed true, but no adequate source has been found.',
  },
};

/** Sources the user can choose for a road width, in trust order (D4). */
export const ROW_SOURCES: { id: InputSource; label: string; blurb: string }[] = [
  {
    id: 'user_survey',
    label: 'Surveyed',
    blurb: 'Measured legal right-of-way (เขตทาง) from the title deed, a survey or the district office. The only source that can support a PASS on its own.',
  },
  {
    id: 'official_list',
    label: 'Plan road list',
    blurb: 'The width class in the Bangkok Comprehensive Plan B.E. 2556 road lists. Governs for listed roads; enter the class as a range.',
  },
  {
    id: 'official_gis',
    label: 'BMA GIS (indicative)',
    blurb: 'BMA road GIS ROAD_WIDTH. One averaged record per road with known errors, so a single value v is widened to v ± 1.5 m (decision D22) and never counts as verified.',
  },
  {
    id: 'osm_measured',
    label: 'OSM estimate',
    blurb: 'Derived from OpenStreetMap. OSM usually measures the carriageway, not the legal ROW — it can understate the ROW by many metres (Sukhumvit: 22 m vs 31 m). Least trustworthy.',
  },
];

export const SOURCE_LABEL: Record<InputSource, string> = {
  user_survey: 'Surveyed / user-verified',
  official_list: 'Plan road list',
  official_gis: 'BMA GIS (indicative)',
  osm_measured: 'OpenStreetMap',
  estimated: 'Estimate',
  default: 'Default (unknown)',
};

export const isVerifiedSource = (s: InputSource) => s === 'user_survey' || s === 'official_list';

export const BUILDING_TYPES: { id: BuildingTypeId; label: string; thai: string; unitWord: string }[] = [
  { id: 'condominium', label: 'Condominium', thai: 'อาคารชุด', unitWord: 'units' },
  { id: 'hotel', label: 'Hotel', thai: 'โรงแรม', unitWord: 'keys' },
  { id: 'office', label: 'Office', thai: 'สำนักงาน', unitWord: '' },
];

export const REGIME: Record<Regime, { label: string; short: string; blurb: string }> = {
  low_rise: {
    label: 'Low-rise < 23 m',
    short: 'Low-rise',
    blurb: 'Height to roof deck below 23.00 m and total floor area below 10,000 m², so the MR33 high-rise rules do not apply.',
  },
  high_rise: {
    label: 'High-rise',
    short: 'High-rise',
    blurb: 'Height ≥ 23.00 m or floor area ≥ 10,000 m²: adds the 6 m all-round distance (basements too), the 6 m fire road and the route-access test (MR33 as amended by MR50).',
  },
};

export const ENVELOPE_RULES: Record<EnvelopeRuleId, { label: string; source: string; blurb: string; regimes: Regime[] }> = {
  road_setback: {
    label: 'Road setback',
    source: 'MR55 ข้อ 41 · BMA ข้อ 50',
    blurb: 'ROW < 10 m: 6 m from the road centreline. 10–20 m: W/10 from the ROW edge. > 20 m: 2 m. Worst case across the width range.',
    regimes: ['low_rise', 'high_rise'],
  },
  height_plane_2to1: {
    label: '2 : 1 height plane',
    source: 'MR55 ข้อ 44 · BMA ข้อ 49',
    blurb: 'Height at any point ≤ 2 × the horizontal distance to the far side of the nearest public road. Uses the narrowest width in the range.',
    regimes: ['low_rise', 'high_rise'],
  },
  boundary_openings: {
    label: 'Openings to boundary',
    source: 'MR55 ข้อ 50',
    blurb: 'Walls with windows or balconies: 2 m (≤ 9 m high) or 3 m (> 9 m, < 23 m) from the boundary. Assumes openings on every side.',
    regimes: ['low_rise'],
  },
  bma_all_round_space: {
    label: 'All-round open space',
    source: 'BMA Building Control Ordinance 2544',
    blurb: 'At least 1 m (≤ 15 m high) or 2 m (> 15 m) around the building.',
    regimes: ['low_rise', 'high_rise'],
  },
  highrise_6m: {
    label: 'High-rise 6 m distance',
    source: 'MR33 ข้อ 4 (MR50)',
    blurb: 'The outermost part of a high-rise or extra-large building, above or below ground, ≥ 6 m from other land and public roads.',
    regimes: ['high_rise'],
  },
  water_setback: {
    label: 'Waterway setback',
    source: 'MR55 ข้อ 42',
    blurb: 'Waterway < 10 m wide: 3 m. ≥ 10 m: 6 m. Lake: 12 m. No waterway on the demo plot.',
    regimes: ['low_rise', 'high_rise'],
  },
};

export const ENVELOPE_RULE_ORDER: EnvelopeRuleId[] = [
  'road_setback',
  'height_plane_2to1',
  'boundary_openings',
  'bma_all_round_space',
  'highrise_6m',
  'water_setback',
];

export const GROUPS: { id: RuleDisplay['group']; label: string }[] = [
  { id: 'zoning', label: 'Zoning' },
  { id: 'envelope', label: 'Envelope' },
  { id: 'capacity', label: 'Capacity' },
  { id: 'access', label: 'Access' },
  { id: 'parking', label: 'Parking' },
  { id: 'environment', label: 'Environment' },
];

/** Uses — colours are shared with the legend and the storey table. */
export const USES: Record<StoreyUse, { label: string; colour: string }> = {
  residential: { label: 'Residential', colour: USE_COLOURS.residential },
  hotel: { label: 'Hotel', colour: USE_COLOURS.hotel },
  office: { label: 'Office', colour: USE_COLOURS.office },
  lobby_amenity: { label: 'Lobby / amenity', colour: USE_COLOURS.lobby_amenity },
  parking: { label: 'Parking', colour: USE_COLOURS.parking },
  plant: { label: 'Plant', colour: USE_COLOURS.plant },
};
