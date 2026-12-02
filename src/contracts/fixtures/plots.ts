/**
 * Shared test fixtures (coordinator-owned). Real geometry from OpenStreetMap (© OSM contributors, ODbL).
 * Zoning: BMA GIS extract (2556 plan), queried 2 Dec 2026. Platforms: OSM railway=platform.
 */
import type { EngineContext, EngineInput, FrontageInput, LngLat } from '../engine';
import zoning from './zoning-corridor.json';
import platforms from './platforms-corridor.json';

export const CORRIDOR_CONTEXT = { zoning, platforms } as unknown as EngineContext;

/** Vacant plot, Soi Sukhumvit 22 (OSM way/1306270757), ~3,350 m², zone ย.10-7. Edge 3 (SW→NW) faces Soi 22. */
export const SOI22_RING: LngLat[] = [
  [100.5651884, 13.7327413],
  [100.5657255, 13.7327074],
  [100.5656896, 13.7321736],
  [100.5651753, 13.7322125],
];

/** Soi 22: BMA road GIS ROW 11.0 m (indicative ⇒ [9.5, 12.5], D22). Connector: Sukhumvit, listed ≥ 30 m, GIS 31.0 m. */
export const SOI22_FRONTAGE: FrontageInput = {
  edgeIndex: 3,
  roadName: 'ซอยสุขุมวิท 22 (Soi Sukhumvit 22)',
  isPublic: true,
  isPublicSource: 'official_gis',
  rowWidthM: { min: 9.5, max: 12.5 },
  rowWidthSource: 'official_gis',
  connector: {
    name: 'ถนนสุขุมวิท (Sukhumvit Road)',
    rowWidthM: { min: 30, max: 31 },
    source: 'official_list',
    continuousMinRowM: { min: 9.5, max: 12.5 },
    continuousSource: 'official_gis',
  },
};

export const ALL_RULES_ON = {
  road_setback: true,
  height_plane_2to1: true,
  boundary_openings: true,
  bma_all_round_space: true,
  highrise_6m: true,
  water_setback: true,
} as const;

export const SOI22_INPUT: EngineInput = {
  plot: { ring: SOI22_RING, deedAreaM2: null },
  frontages: [SOI22_FRONTAGE],
  buildingType: 'condominium',
  options: { enabledEnvelopeRules: { ...ALL_RULES_ON }, cornerMode: 'all_frontages' },
};

/** Same plot with a surveyed 11.0 m ROW (resolves width-dependent checks). */
export const SOI22_SURVEYED_INPUT: EngineInput = {
  ...SOI22_INPUT,
  frontages: [
    {
      ...SOI22_FRONTAGE,
      rowWidthM: { min: 11, max: 11 },
      rowWidthSource: 'user_survey',
      connector: { ...SOI22_FRONTAGE.connector!, continuousMinRowM: { min: 11, max: 11 }, continuousSource: 'user_survey' },
    },
  ],
};

/** Car park between Soi 27 and 31 (OSM way/769801856), ~2,200 m², ย.10-4, no public-road frontage. */
export const SOI27_31_RING: LngLat[] = [
  [100.5653535, 13.7383274],
  [100.5653449, 13.7382795],
  [100.565317, 13.738139],
  [100.5652238, 13.7376734],
  [100.5654957, 13.7376226],
  [100.5656253, 13.7382766],
];

/** Synthetic concave L-shaped plot inside ย.10-7 near Soi 22 (~60 × 60 m with a 30 × 30 m notch). */
export const CONCAVE_L_RING: LngLat[] = [
  [100.56519, 13.73274],
  [100.56546, 13.73274],
  [100.56546, 13.73247],
  [100.56573, 13.73247],
  [100.56573, 13.73220],
  [100.56519, 13.73220],
];

/** Plot straddling พ.5-3 / ย.10-4 (~108 × 111 m). BMA GIS polygon query (2 Dec 2026): ย.10-4 56.9 %, พ.5-3 43.1 %. */
export const STRADDLE_RING: LngLat[] = [
  [100.563, 13.7365],
  [100.564, 13.7365],
  [100.564, 13.7375],
  [100.563, 13.7375],
];
export const STRADDLE_EXPECTED_SHARES = { 'ย.10-4': 0.569, 'พ.5-3': 0.431 } as const;

/** Self-intersecting bow-tie. */
export const BOWTIE_RING: LngLat[] = [
  [100.56519, 13.73274],
  [100.56573, 13.73220],
  [100.56573, 13.73274],
  [100.56519, 13.73220],
];
