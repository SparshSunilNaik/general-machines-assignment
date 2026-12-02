/**
 * Named engine scenarios shared by the acceptance tests. Results are memoised and computed lazily
 * inside each test, so a missing/throwing engine fails tests one by one instead of at collection.
 */
import { analyze } from '../../src/engine';
import type { EngineInput, EngineResult } from '../../src/contracts/engine';
import {
  CONCAVE_L_RING,
  CORRIDOR_CONTEXT,
  SOI22_FRONTAGE,
  SOI22_INPUT,
  SOI22_RING,
  SOI22_SURVEYED_INPUT,
  SOI27_31_RING,
  STRADDLE_RING,
} from '../../src/contracts/fixtures/plots';
import { frontage, input, RECT_WEST_EDGE, rectRing } from './helpers';

export const CTX = CORRIDOR_CONTEXT;

/** 100 × 100 m square fully inside ย.10-7 (≥ 20 m from any zone boundary; checked with polyclip against the fixture). */
export const BIG_RING = rectRing(100.563, 13.728, 100, 100);
/** 6 × 6 m plot inside ย.10-7 (inside the Soi 22 plot). */
export const TINY_RING = rectRing(100.5653, 13.7324, 6, 6);
/** 3 m × 80 m north–south sliver inside ย.10-7. */
export const SLIVER_RING = rectRing(100.564, 13.73, 3, 80);
/** Concave L: edge 5 is the 60 m west edge. */
export const CONCAVE_L_WEST_EDGE = 5;

export const SCENARIOS: Record<string, EngineInput> = {
  soi22_gis: SOI22_INPUT,
  soi22_surveyed: SOI22_SURVEYED_INPUT,
  soi22_hotel: { ...SOI22_SURVEYED_INPUT, buildingType: 'hotel' },
  soi22_office: { ...SOI22_SURVEYED_INPUT, buildingType: 'office' },
  soi22_deed: { ...SOI22_SURVEYED_INPUT, plot: { ring: SOI22_RING, deedAreaM2: 3300 } },
  concave_l: input(CONCAVE_L_RING, [frontage(CONCAVE_L_WEST_EDGE, 12)]),
  concave_l_gis: input(CONCAVE_L_RING, [frontage(CONCAVE_L_WEST_EDGE, { min: 9.5, max: 12.5 }, 'official_gis')]),
  concave_l_two_frontages: input(CONCAVE_L_RING, [frontage(CONCAVE_L_WEST_EDGE, 12), frontage(0, 25)]),
  big_square_condo: input(BIG_RING, [frontage(RECT_WEST_EDGE, 30)]),
  big_square_office: input(BIG_RING, [frontage(RECT_WEST_EDGE, 30)], { buildingType: 'office' }),
  big_square_hotel: input(BIG_RING, [frontage(RECT_WEST_EDGE, 30)], { buildingType: 'hotel' }),
  straddle: input(STRADDLE_RING, [frontage(3, 20)]),
  soi27_31_no_frontage: input(SOI27_31_RING, []),
  tiny: input(TINY_RING, [frontage(RECT_WEST_EDGE, 12)]),
  sliver: input(SLIVER_RING, [frontage(RECT_WEST_EDGE, 12)]),
  narrow_soi_6m: input(SOI22_RING, [frontage(SOI22_FRONTAGE.edgeIndex, 6)]),
};

const cache = new Map<string, EngineResult>();

export function run(name: keyof typeof SCENARIOS | string): EngineResult {
  let r = cache.get(name);
  if (!r) {
    const inp = SCENARIOS[name];
    if (!inp) throw new Error(`unknown scenario ${name}`);
    r = analyze(inp, CTX);
    cache.set(name, r);
  }
  return r;
}

export function runInput(inp: EngineInput): EngineResult {
  return analyze(inp, CTX);
}

export const SCENARIO_NAMES = Object.keys(SCENARIOS);
