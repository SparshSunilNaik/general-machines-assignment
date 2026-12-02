/**
 * Applying building-control distance rules to a concrete plot (shared by the envelope builder and
 * the independent checker — the checker shares this rule data, never the generator's numbers).
 */
import type { EnvelopeRuleId, FrontageInput, Regime } from '../contracts/engine';
import type { PlotEdge, PlotModel } from './plot';
import {
  HIGH_RISE_DISTANCE_M,
  bmaAllRoundM,
  boundaryOpeningsM,
  heightPlaneBandM,
  roadSetbackWorst,
} from './rules/buildingControl';

export interface ResolvedFrontage {
  input: FrontageInput;
  edge: PlotEdge;
  /** Engine edge index (into plot.edges). */
  engineIndex: number;
  isPublic: boolean;
  setback: { setbackM: number; atWidthM: number };
}

export function resolveFrontages(plot: PlotModel, frontages: FrontageInput[]): ResolvedFrontage[] {
  const out: ResolvedFrontage[] = [];
  for (const f of frontages) {
    const edge = plot.edgeByOrig.get(f.edgeIndex);
    if (!edge) continue;
    out.push({
      input: f,
      edge,
      engineIndex: plot.edges.indexOf(edge),
      isPublic: !!f.isPublic,
      setback: roadSetbackWorst(f.rowWidthM),
    });
  }
  return out;
}

export type CapsuleRuleId = Exclude<EnvelopeRuleId, 'height_plane_2to1'>;

export interface BuildingState {
  /** Rules for buildings ≥ 23 m or ≥ 10,000 m² (MR33) apply. */
  highRiseRules: boolean;
  /** Building-level heights (D23): H_top for the 9 m / 15 m thresholds, H_class for 23 m. */
  hTopM: number;
  hClassM: number;
  storeyCount: number;
}

/**
 * Per engine edge, the distance each capsule-type rule requires (0/absent ⇒ none).
 * Only enabled rules are returned.
 */
export function capsuleRuleDistances(
  plot: PlotModel,
  frontages: ResolvedFrontage[],
  state: BuildingState,
  enabled: Record<EnvelopeRuleId, boolean>,
): Map<CapsuleRuleId, number[]> {
  const n = plot.edges.length;
  const out = new Map<CapsuleRuleId, number[]>();
  const publicEdge = new Map<number, ResolvedFrontage>();
  for (const f of frontages) if (f.isPublic) publicEdge.set(f.engineIndex, f);

  if (enabled.road_setback && publicEdge.size > 0) {
    const d = new Array<number>(n).fill(0);
    for (const [i, f] of publicEdge) d[i] = Math.max(d[i]!, f.setback.setbackM);
    out.set('road_setback', d);
  }
  if (enabled.boundary_openings && !state.highRiseRules) {
    const s = boundaryOpeningsM(state.hTopM, state.hClassM, state.storeyCount);
    if (s !== null) {
      const d = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) if (!publicEdge.has(i)) d[i] = s;
      out.set('boundary_openings', d);
    }
  }
  if (enabled.bma_all_round_space) out.set('bma_all_round_space', new Array<number>(n).fill(bmaAllRoundM(state.hTopM)));
  if (enabled.highrise_6m && state.highRiseRules) out.set('highrise_6m', new Array<number>(n).fill(HIGH_RISE_DISTANCE_M));
  // water_setback: implemented in rules/buildingControl.waterSetbackM, but contract v1 has no water input.
  return out;
}

export function combinedDistances(map: Map<CapsuleRuleId, number[]>, n: number): number[] {
  const d = new Array<number>(n).fill(0);
  for (const arr of map.values()) for (let i = 0; i < n; i++) d[i] = Math.max(d[i]!, arr[i] ?? 0);
  return d;
}

/** Frontages that generate a 2:1 plane under the corner mode (D8). */
export function heightPlaneFrontages(frontages: ResolvedFrontage[], cornerMode: 'all_frontages' | 'wider_road_governs'): ResolvedFrontage[] {
  const pub = frontages.filter((f) => f.isPublic);
  if (cornerMode === 'all_frontages' || pub.length <= 1) return pub;
  // wider road governs (MR55 ข้อ 46, INTERPRETATION): widest by the interval's lower bound, ties by upper
  const widest = pub.reduce((a, b) =>
    b.input.rowWidthM.min > a.input.rowWidthM.min ||
    (b.input.rowWidthM.min === a.input.rowWidthM.min && b.input.rowWidthM.max > a.input.rowWidthM.max)
      ? b
      : a,
  );
  const w = widest.input.rowWidthM;
  return pub.filter((f) => f.input.rowWidthM.min === w.min && f.input.rowWidthM.max === w.max);
}

/** 2:1 band half-widths (worst case W = W.min, D5) at height h above road level. */
export function heightPlaneBands(planeFrontages: ResolvedFrontage[], hM: number): { f: ResolvedFrontage; s: number }[] {
  const out: { f: ResolvedFrontage; s: number }[] = [];
  for (const f of planeFrontages) {
    const s = heightPlaneBandM(hM, f.input.rowWidthM.min);
    if (s > 0) out.push({ f, s });
  }
  return out;
}

export function regimeState(regime: Regime, hTopM: number, hClassM: number, storeyCount: number): BuildingState {
  return { highRiseRules: regime === 'high_rise', hTopM, hClassM, storeyCount };
}
