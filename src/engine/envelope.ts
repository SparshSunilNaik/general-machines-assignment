/**
 * Per-storey allowed footprints (DECISIONS E6): allowed(h) = plot − ⋃ exclusion bands(h).
 * Two regimes are always computed (D7). Building-level distance rules (MR55 ข้อ 50, BMA ข้อ 55,
 * road setback) are evaluated at the regime's maximum building height and applied to EVERY storey,
 * because the law applies them to the whole building, not per storey; only the 2:1 plane varies
 * with each storey's own top height (H_top of that storey = zTop + parapet/plant, conservative).
 */
import type { DesignParams, EnvelopeRuleId, Regime } from '../contracts/engine';
import type { MPoly, Pt } from './geo/types';
import { areaClippedByHalfPlanes, dropSlivers, mpolyArea } from './geo/polygon';
import { difference, intersection, union } from './geo/clip';
import { edgeBands, lineStrip } from './geo/bands';
import { erodeConvexSet, isConvexSet, subtractStripsFast } from './geo/fastclip';
import type { PlotModel } from './plot';
import {
  type CapsuleRuleId,
  type ResolvedFrontage,
  capsuleRuleDistances,
  combinedDistances,
  heightPlaneBands,
  heightPlaneFrontages,
  regimeState,
} from './rulesApply';
import { HIGH_RISE_HEIGHT_M, RULES_BY_REGIME, lt } from './rules/buildingControl';
import { HIGH_RISE_DISPLAY_CAP_M, MIN_STOREY_AREA_M2 } from './rules/defaults';

export interface StoreyHeight {
  index: number;
  zBottomM: number;
  zTopM: number;
}

/** zTop of storey i = ground + i × typical (computed directly, no accumulation drift). */
export function storeyHeight(i: number, p: Pick<DesignParams, 'groundStoreyHeightM' | 'typicalStoreyHeightM'>): StoreyHeight {
  const zBottom = i === 0 ? 0 : p.groundStoreyHeightM + (i - 1) * p.typicalStoreyHeightM;
  const zTop = p.groundStoreyHeightM + i * p.typicalStoreyHeightM;
  return { index: i, zBottomM: zBottom, zTopM: zTop };
}

/** Number of storeys whose roof-deck (H_class) stays strictly below 23.00 m. */
export function lowRiseStoreyCount(p: Pick<DesignParams, 'groundStoreyHeightM' | 'typicalStoreyHeightM'>): number {
  let n = 0;
  while (lt(storeyHeight(n, p).zTopM, HIGH_RISE_HEIGHT_M)) n++;
  return n;
}

export interface EnvelopeStoreyModel extends StoreyHeight {
  /** Allowed footprint (slivers < 0.5 m² dropped from geometry, not from areaM2). */
  geometry: MPoly;
  /** Exact allowed area before sliver removal. */
  areaM2: number;
  removedByRuleM2: Partial<Record<EnvelopeRuleId, number>>;
  /** 2:1 bands active at this storey (half-widths at its top + parapet). */
  planeBands: { f: ResolvedFrontage; s: number }[];
}

export interface EnvelopeModel {
  regime: Regime;
  feasible: boolean;
  infeasibleReason?: string;
  storeys: EnvelopeStoreyModel[];
  maxHeightM: number;
  heightCapReason: string;
  geometricCapacityM2: number;
  ruleLayers: { ruleId: EnvelopeRuleId; geometry: MPoly; areaM2: number }[];
  /** Per-edge capsule distances actually applied (for the checker / display). */
  distances: Map<CapsuleRuleId, number[]>;
  /**
   * Allowed ground region shrunk by DESIGN_INSET_M on every band (and the plot edge), so designs
   * built inside it sit strictly inside the envelope rather than sharing its edges.
   */
  designBase: MPoly;
  /** F ∩ allowed(storey i) for F ⊂ designBase, with the 2:1 cut also moved DESIGN_INSET_M inward. */
  clipForDesign: (F: MPoly, i: number) => MPoly;
  /** Building-level heights the regime was evaluated at. */
  buildingHTopM: number;
  notes: string[];
}

export interface EnvelopeInputs {
  plot: PlotModel;
  frontages: ResolvedFrontage[];
  enabled: Record<EnvelopeRuleId, boolean>;
  cornerMode: 'all_frontages' | 'wider_road_governs';
  params: DesignParams;
}

/** Memo of boolean results shared across both regimes within one analyze() call. */
export class GeomCache {
  private m = new Map<string, MPoly>();
  get(key: string, make: () => MPoly): MPoly {
    let v = this.m.get(key);
    if (!v) {
      v = make();
      this.m.set(key, v);
    }
    return v;
  }
}

const keyOf = (d: number[]) => d.map((x) => x.toFixed(9)).join(',');

function plotMP(plot: PlotModel): MPoly {
  return [[plot.ring]];
}

/** Exclusion strips (2:1) for a set of bands as polygons. */
/** Designs keep this clearance inside every envelope boundary (robust containment, never shared edges). */
export const DESIGN_INSET_M = 0.001;

function stripPolys(plot: PlotModel, bands: { f: ResolvedFrontage; s: number }[]): MPoly {
  const ext = plot.perimeterM + 10;
  return bands.map(({ f, s }) => [lineStrip(f.edge.a, f.edge.b, s, ext)]);
}

/** mp − ⋃ strips, exact; convex fast path (no polyclip) when mp is a set of convex polygons. */
function subtractBands(plot: PlotModel, mp: MPoly, bands: { f: ResolvedFrontage; s: number }[]): MPoly {
  return subtractStripsFast(
    mp,
    bands.map((b) => [b.f.edge.a, [-b.f.edge.outward[0], -b.f.edge.outward[1]] as Pt, b.s] as [Pt, Pt, number]),
    () => stripPolys(plot, bands).map((p) => p[0]!),
  );
}

/** Exact area of plot ∩ ⋃ strips (single strip by half-plane clipping, several by polyclip). */
function stripRemovedArea(plot: PlotModel, bands: { f: ResolvedFrontage; s: number }[], cache: GeomCache): number {
  if (bands.length === 0) return 0;
  if (bands.length === 1) {
    const { f, s } = bands[0]!;
    const n: Pt = [-f.edge.outward[0], -f.edge.outward[1]]; // inward normal of the edge line
    const a = f.edge.a;
    const planes: [Pt, Pt][] = [
      [[a[0] - s * n[0], a[1] - s * n[1]], n],
      [[a[0] + s * n[0], a[1] + s * n[1]], [-n[0], -n[1]]],
    ];
    return areaClippedByHalfPlanes(plotMP(plot), planes);
  }
  const key = 'strips|' + bands.map((b) => `${b.f.engineIndex}:${b.s.toFixed(9)}`).join(';');
  return mpolyArea(cache.get(key, () => intersection(plotMP(plot), union(...stripPolys(plot, bands).map((p) => [p])))));
}

export function computeEnvelope(regime: Regime, inp: EnvelopeInputs, cache: GeomCache): EnvelopeModel {
  const { plot, params, enabled } = inp;
  const notes: string[] = [];
  const regimeRules = new Set(RULES_BY_REGIME[regime]);
  const on = (r: EnvelopeRuleId) => enabled[r] && regimeRules.has(r);
  const enabledHere = { ...enabled };
  (Object.keys(enabledHere) as EnvelopeRuleId[]).forEach((r) => (enabledHere[r] = on(r)));

  // nominal stack (independent of areas) → building-level heights
  const nLow = lowRiseStoreyCount(params);
  let nominalTop: StoreyHeight;
  let nominalCount: number;
  if (regime === 'low_rise') {
    nominalCount = nLow;
    nominalTop = storeyHeight(Math.max(0, nLow - 1), params);
  } else {
    let i = 0;
    while (storeyHeight(i + 1, params).zTopM <= HIGH_RISE_DISPLAY_CAP_M) i++;
    nominalCount = i + 1;
    nominalTop = storeyHeight(i, params);
  }
  const hTop = nominalTop.zTopM + params.parapetAndPlantM;
  const state = regimeState(regime, hTop, nominalTop.zTopM, nominalCount);

  const dists = capsuleRuleDistances(plot, inp.frontages, state, enabledHere);
  const n = plot.edges.length;
  const P = plotMP(plot);

  // per-rule ground bands (layers) and constant removed areas
  const ruleLayers: EnvelopeModel['ruleLayers'] = [];
  const removedConst: Partial<Record<EnvelopeRuleId, number>> = {};
  for (const [rule, d] of dists) {
    const k = `layer|${keyOf(d)}`;
    const layer = cache.get(k, () => intersection(P, edgeBands(plot.ring, d)));
    const a = mpolyArea(layer);
    removedConst[rule] = a;
    ruleLayers.push({ ruleId: rule, geometry: dropSlivers(layer), areaM2: a });
  }
  const combined = combinedDistances(dists, n);
  const base = combined.some((x) => x > 0)
    ? cache.get(`base|${keyOf(combined)}`, () => difference(P, edgeBands(plot.ring, combined)))
    : P;

  const planeFrontages = on('height_plane_2to1') ? heightPlaneFrontages(inp.frontages, inp.cornerMode) : [];
  if (enabled.height_plane_2to1 && !inp.frontages.some((f) => f.isPublic))
    notes.push('2:1 height plane not applied: no public-road frontage selected (MR55 ข้อ 44 measures from a public road).');
  if (on('height_plane_2to1')) {
    const g = heightPlaneBands(planeFrontages, storeyHeight(0, params).zTopM + params.parapetAndPlantM);
    const geom = g.length ? intersection(P, union(...stripPolys(plot, g).map((p) => [p]))) : [];
    ruleLayers.push({ ruleId: 'height_plane_2to1', geometry: dropSlivers(geom), areaM2: mpolyArea(geom) });
  }

  const storeys: EnvelopeStoreyModel[] = [];
  let capReason = '';
  const maxCount = regime === 'low_rise' ? nLow : nominalCount;
  for (let i = 0; i < maxCount; i++) {
    const sh = storeyHeight(i, params);
    const h = sh.zTopM + params.parapetAndPlantM;
    const bands = heightPlaneBands(planeFrontages, h);
    let allowed: MPoly;
    if (bands.length === 0) allowed = base;
    else {
      const key = 'storey|' + keyOf(combined) + '|' + bands.map((b) => `${b.f.engineIndex}:${b.s.toFixed(9)}`).join(';');
      allowed = cache.get(key, () => subtractBands(plot, base, bands));
    }
    const area = mpolyArea(allowed);
    if (area < MIN_STOREY_AREA_M2) {
      capReason =
        i === 0
          ? `Ground-storey allowed footprint is ${area.toFixed(1)} m² (< ${MIN_STOREY_AREA_M2} m²).`
          : `Allowed footprint falls below ${MIN_STOREY_AREA_M2} m² above ${storeyHeight(i - 1, params).zTopM.toFixed(2)} m (2:1 plane and setbacks).`;
      break;
    }
    const removed: Partial<Record<EnvelopeRuleId, number>> = { ...removedConst };
    if (on('height_plane_2to1')) removed.height_plane_2to1 = stripRemovedArea(plot, bands, cache);
    storeys.push({ ...sh, geometry: dropSlivers(allowed), areaM2: area, removedByRuleM2: removed, planeBands: bands });
  }
  if (!capReason)
    capReason =
      regime === 'low_rise'
        ? `Low-rise regime: roof-deck height H_class must stay below 23.00 m (MR33 ข้อ 1), so ${maxCount} storeys.`
        : `Display cap of ${HIGH_RISE_DISPLAY_CAP_M} m reached.`;

  const feasible = storeys.length > 0;
  const top = storeys[storeys.length - 1];
  const env: EnvelopeModel = {
    regime,
    feasible,
    storeys,
    maxHeightM: top ? top.zTopM : 0,
    heightCapReason: capReason,
    geometricCapacityM2: storeys.reduce((s, x) => s + x.areaM2, 0),
    ruleLayers,
    distances: dists,
    buildingHTopM: hTop,
    notes,
    designBase: [],
    clipForDesign: () => [],
  };
  const inset = combined.map((x) => x + DESIGN_INSET_M);
  // Convex base: eroding by DESIGN_INSET_M is exact as the intersection of inward-shifted edge
  // half-planes (the base boundary is ≥ the required distance from the plot, so this keeps designs
  // ≥ 1 mm inside every band). Otherwise rebuild it from the plot with inflated bands.
  env.designBase = !feasible
    ? []
    : isConvexSet(base)
      ? erodeConvexSet(base, DESIGN_INSET_M)
      : cache.get(`dbase|${keyOf(inset)}`, () => dropSlivers(difference(P, edgeBands(plot.ring, inset))));
  env.clipForDesign = (F, i) => {
    const st = storeys[i];
    if (!st || F.length === 0) return [];
    if (st.planeBands.length === 0) return F;
    return subtractBands(
      plot,
      F,
      st.planeBands.map((b) => ({ f: b.f, s: b.s + DESIGN_INSET_M })),
    );
  };
  if (!feasible) env.infeasibleReason = `${regime === 'low_rise' ? 'Low-rise' : 'High-rise'} envelope: ${capReason}`;
  return env;
}
