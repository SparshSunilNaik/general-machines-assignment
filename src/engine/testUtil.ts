/** Test helpers (not imported by production code). */
import type { EngineInput, FrontageInput, InputSource, LngLat } from '../contracts/engine';
import { ALL_RULES_ON } from '../contracts/fixtures/plots';
import { fromUtm, toUtm } from './geo/project';

/** A point inside ย.10-7 (≥ 60 m from zone boundaries) used as the origin of synthetic plots. */
export const ORIGIN_LNGLAT: LngLat = [100.5635, 13.7285];

/** Metric offsets (east, north) from the origin → WGS84. */
export function metricRing(pts: [number, number][], origin: LngLat = ORIGIN_LNGLAT): LngLat[] {
  const o = toUtm(origin);
  return pts.map(([x, y]) => fromUtm([o[0] + x, o[1] + y]));
}

export function rect(w: number, h: number, origin?: LngLat): LngLat[] {
  return metricRing(
    [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ],
    origin,
  );
}

export function front(edgeIndex: number, w: number | { min: number; max: number }, src: InputSource = 'user_survey', extra: Partial<FrontageInput> = {}): FrontageInput {
  const iv = typeof w === 'number' ? { min: w, max: w } : w;
  return {
    edgeIndex,
    roadName: 'Test road',
    isPublic: true,
    isPublicSource: 'user_survey',
    rowWidthM: iv,
    rowWidthSource: src,
    connector: { name: 'Connector', rowWidthM: { min: 30, max: 30 }, source: 'official_list', continuousMinRowM: iv, continuousSource: src },
    ...extra,
  };
}

export function mkInput(ring: LngLat[], frontages: FrontageInput[], over: Partial<EngineInput> = {}): EngineInput {
  return {
    plot: { ring, deedAreaM2: null },
    frontages,
    buildingType: 'condominium',
    options: { enabledEnvelopeRules: { ...ALL_RULES_ON }, cornerMode: 'all_frontages' },
    ...over,
  };
}
