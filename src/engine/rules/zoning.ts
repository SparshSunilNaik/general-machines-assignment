/** Zone ย.10 rules (Bangkok Comprehensive Plan B.E. 2556, ข้อ 17) — the one fully researched zone (D2). */
export const SUPPORTED_ZONE = 'ย.10';

export const Y10 = {
  zone: 'ย.10',
  far: 8,
  osrPct: 4,
  permeableShareOfOpenSpace: 0.5,
  hotelRoomsThreshold: 80, // > 80 rooms ⇒ conditional
  officeGfaThresholdM2: 10_000, // > 10,000 m² ⇒ conditional
  conditionalRoadRowM: 12, // ข้อ 36 (2)
  conditionalRoadOtherEndRowM: 8,
  conditionalFrontageM: 12,
  stationDistanceM: 500, // ข้อ 37, from the platform boundary
} as const;

/** D3: zone boundary within this distance of the plot ⇒ manual review. */
export const ZONE_BOUNDARY_REVIEW_M = 2;
/** D3: a second zone part with share above this ⇒ manual review. */
export const ZONE_SPLIT_SHARE = 0.005;

export const ZONING_DISCLAIMER =
  'Zone from the BMA City Planning GIS layer (reference copy of the Bangkok Comprehensive Plan B.E. 2556 map, queried 2 Dec 2026). ' +
  'The GIS carries no accuracy statement or licence; the legal map is 1:75,000 (a 0.5 mm line ≈ 37 m on the ground) and the ' +
  'Gazette map and written boundary descriptions prevail. Confirm with a land-use certificate from BMA before relying on it.';
