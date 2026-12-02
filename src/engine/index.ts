/**
 * Engine entry point: analyze(input, context) — pure and synchronous (runs inside a Web Worker).
 * Pipeline: validate/project → zoning → envelopes (both regimes) → designs → independent checks.
 */
import type {
  Analyze,
  Design,
  DesignStorey,
  EngineContext,
  EngineInput,
  EngineResult,
  Envelope,
  EnvelopeRuleId,
  InputSource,
  Regime,
  ValidationIssue,
} from '../contracts/engine';
import { plotSummary, preparePlot, validateFrontages, type PlotModel } from './plot';
import { lookupZoning, stationDistance } from './zoning';
import { resolveFrontages } from './rulesApply';
import { computeEnvelope, GeomCache, type EnvelopeModel } from './envelope';
import { resolveDesignParams } from './rules/defaults';
import { generateLowRise, generateSlab } from './designs/lowrise';
import { generatePodiumTower } from './designs/podiumTower';
import type { DesignContext, DesignModel } from './designs/common';
import { checkDesign, type CheckerContext } from './checks/checker';
import { verdictOf } from './status';
import { buildRules } from './rulesDisplay';
import { mpolyArea } from './geo/polygon';

export const ENGINE_VERSION = '1.0.0';

const RULE_IDS: EnvelopeRuleId[] = ['road_setback', 'height_plane_2to1', 'boundary_openings', 'bma_all_round_space', 'highrise_6m', 'water_setback'];
const VERIFIED: InputSource[] = ['user_survey', 'official_list'];

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function emptyResult(issues: ValidationIssue[], t0: number, extra: Partial<EngineResult> = {}): EngineResult {
  return {
    ok: false,
    issues,
    plot: null,
    zoning: null,
    rules: [],
    envelopes: null,
    designs: [],
    flags: { rulesDisabled: [], usesUnverifiedInputs: true },
    timingsMs: { total: now() - t0, envelope: 0, designs: 0, checks: 0 },
    engineVersion: ENGINE_VERSION,
    ...extra,
  };
}

function toEnvelope(m: EnvelopeModel, plot: PlotModel): Envelope {
  const env: Envelope = {
    regime: m.regime,
    feasible: m.feasible,
    storeys: m.storeys.map((s) => ({
      index: s.index,
      zBottomM: s.zBottomM,
      zTopM: s.zTopM,
      areaM2: s.areaM2,
      geometry: plot.proj.mpolyToLngLat(s.geometry),
      removedByRuleM2: { ...s.removedByRuleM2 },
    })),
    maxHeightM: m.maxHeightM,
    heightCapReason: m.heightCapReason,
    geometricCapacityM2: m.geometricCapacityM2,
    ruleLayers: m.ruleLayers.map((l) => ({ ruleId: l.ruleId, geometry: plot.proj.mpolyToLngLat(l.geometry), areaM2: l.areaM2 })),
  };
  if (m.infeasibleReason) env.infeasibleReason = m.infeasibleReason;
  return env;
}

function designStoreys(dm: DesignModel, plot: PlotModel, balconyShare: number): DesignStorey[] {
  return dm.storeys.map((s) => {
    const gross = mpolyArea(s.geometry);
    return {
      index: s.index,
      zBottomM: s.zBottomM,
      zTopM: s.zTopM,
      use: s.use,
      geometry: plot.proj.mpolyToLngLat(s.geometry),
      grossM2: gross,
      balconyM2: s.use === 'residential' ? gross * balconyShare : 0,
      countsTowardFar: true,
    };
  });
}

function summaryOf(d: Design): string {
  if (!d.feasible) return `Not feasible: ${d.infeasibleReason ?? 'no design fits'}`;
  const m = d.metrics;
  const unit = d.storeys.length && d.storeys.some((s) => s.use === 'hotel') ? 'keys' : 'units';
  return `${m.storeysAbove} storeys, H ${m.heightClassM.toFixed(1)} m, GFA ${Math.round(m.gfaM2).toLocaleString('en-US')} m² (FAR ${m.farAchieved.toFixed(2)})${m.units ? `, ${m.units} ${unit}` : ''}, ${m.parkingProvided} parking`;
}

function runAnalyze(input: EngineInput, context: EngineContext, t0: number): EngineResult {
  const prep = preparePlot(input);
  const issues = [...prep.issues];
  if (!prep.model) return emptyResult(issues, t0);
  const plot = prep.model;
  const fv = validateFrontages(input, plot);
  issues.push(...fv.issues);
  if (issues.some((i) => i.severity === 'error')) return emptyResult(issues, t0);

  const enabledRaw = input.options?.enabledEnvelopeRules ?? ({} as Record<EnvelopeRuleId, boolean>);
  const enabled = Object.fromEntries(RULE_IDS.map((r) => [r, enabledRaw[r] !== false])) as Record<EnvelopeRuleId, boolean>;
  const rulesDisabled = RULE_IDS.filter((r) => !enabled[r]);
  const cornerMode = input.options?.cornerMode === 'wider_road_governs' ? 'wider_road_governs' : 'all_frontages';
  const params = resolveDesignParams(input.buildingType, input.options?.designParams);

  const zoning = lookupZoning(plot, context);
  if (!zoning.primary)
    issues.push({ code: 'OUTSIDE_SUPPORTED_AREA', severity: 'warning', message: 'The plot is outside the baked Bangkok zoning data; zone rules cannot be applied.' });
  else if (!zoning.supported)
    issues.push({
      code: 'OUTSIDE_SUPPORTED_AREA',
      severity: 'warning',
      message: `Primary zone is ${zoning.primary.subzone}; only ย.10 is fully researched. FAR/OSR come from the GIS layer and other zone rules are not checked.`,
    });
  const summary = plotSummary(plot, input.plot.ring, input.plot.deedAreaM2);
  const station = stationDistance(plot, context);
  const frontages = resolveFrontages(plot, fv.valid);

  const tEnv0 = now();
  const cache = new GeomCache();
  const envIn = { plot, frontages, enabled, cornerMode, params } as const;
  const envModels: Record<Regime, EnvelopeModel> = {
    low_rise: computeEnvelope('low_rise', envIn, cache),
    high_rise: computeEnvelope('high_rise', envIn, cache),
  };
  const tEnv1 = now();

  const dctx: DesignContext = {
    plot,
    frontages,
    params,
    type: input.buildingType,
    zoneFar: zoning.primary?.far ?? 0,
    osrPct: zoning.primary?.osrPct ?? 0,
    areaForFarM2: summary.areaForFarM2,
  };
  const models: DesignModel[] = [
    generateLowRise(envModels.low_rise, dctx),
    generatePodiumTower(envModels.high_rise, dctx),
    generateSlab(envModels.high_rise, dctx),
  ];
  const tDes1 = now();

  const cctx: CheckerContext = {
    plot,
    frontages,
    zoning,
    station,
    input,
    params,
    enabled,
    rulesDisabled,
    areaForFarM2: summary.areaForFarM2,
    areaForFarSource: summary.areaForFarSource,
  };
  const designs: Design[] = models.map((dm) => {
    const storeys = designStoreys(dm, plot, params.balconyShareOfResidentialGross);
    const { metrics, checks } = checkDesign(
      {
        id: dm.id,
        regime: dm.regime,
        feasible: dm.feasible,
        ...(dm.infeasibleReason ? { infeasibleReason: dm.infeasibleReason } : {}),
        infeasibleDependsOnIntervals: !!dm.infeasibleDependsOnIntervals,
        storeys,
      },
      cctx,
    );
    const d: Design = {
      id: dm.id,
      name: dm.name,
      summary: '',
      regime: dm.regime,
      feasible: dm.feasible,
      storeys,
      metrics,
      checks,
      verdict: verdictOf(checks),
      assumptions: dm.assumptions,
    };
    if (dm.infeasibleReason) d.infeasibleReason = dm.infeasibleReason;
    d.summary = summaryOf(d);
    return d;
  });
  const tChk1 = now();

  const rules = buildRules(input, plot, frontages, zoning, params, { m2: summary.areaForFarM2, source: summary.areaForFarSource });
  // Zoning is always the BMA GIS reference copy (official_gis), so this is true unless a future
  // context carries a verified zone source; frontage and land-area sources are listed for clarity.
  const unverifiedFrontage = fv.valid.some(
    (f) =>
      !VERIFIED.includes(f.rowWidthSource) ||
      !VERIFIED.includes(f.isPublicSource) ||
      (f.connector !== null && (!VERIFIED.includes(f.connector.source) || !VERIFIED.includes(f.connector.continuousSource))),
  );
  const zoningFromGis = true;
  const usesUnverifiedInputs = zoningFromGis || unverifiedFrontage || summary.areaForFarSource === 'drawn';

  return {
    ok: true,
    issues,
    plot: summary,
    zoning,
    rules,
    envelopes: { low_rise: toEnvelope(envModels.low_rise, plot), high_rise: toEnvelope(envModels.high_rise, plot) },
    designs,
    flags: { rulesDisabled, usesUnverifiedInputs },
    timingsMs: { total: now() - t0, envelope: tEnv1 - tEnv0, designs: tDes1 - tEnv1, checks: tChk1 - tDes1 },
    engineVersion: ENGINE_VERSION,
  };
}

export const analyze: Analyze = (input, context) => {
  const t0 = now();
  try {
    return runAnalyze(input, context, t0);
  } catch (e) {
    return emptyResult(
      [{ code: 'MISSING_INPUT', severity: 'error', message: `Engine error (please report): ${e instanceof Error ? e.message : String(e)}` }],
      t0,
    );
  }
};

/**
 * Re-run the independent checker on an arbitrary (e.g. user-edited or mutated) design for the same
 * input. Returns null if the input itself is invalid. Pure; used by tests and available to the UI.
 */
export function recheckDesign(
  input: EngineInput,
  context: EngineContext,
  design: Pick<Design, 'id' | 'regime' | 'feasible' | 'storeys'> & { infeasibleReason?: string },
): Pick<Design, 'metrics' | 'checks' | 'verdict'> | null {
  const prep = preparePlot(input);
  if (!prep.model) return null;
  const plot = prep.model;
  const fv = validateFrontages(input, plot);
  if (fv.issues.some((i) => i.severity === 'error')) return null;
  const enabledRaw = input.options?.enabledEnvelopeRules ?? ({} as Record<EnvelopeRuleId, boolean>);
  const enabled = Object.fromEntries(RULE_IDS.map((r) => [r, enabledRaw[r] !== false])) as Record<EnvelopeRuleId, boolean>;
  const summary = plotSummary(plot, input.plot.ring, input.plot.deedAreaM2);
  const { metrics, checks } = checkDesign(
    { id: design.id, regime: design.regime, feasible: design.feasible, storeys: design.storeys, ...(design.infeasibleReason ? { infeasibleReason: design.infeasibleReason } : {}) },
    {
      plot,
      frontages: resolveFrontages(plot, fv.valid),
      zoning: lookupZoning(plot, context),
      station: stationDistance(plot, context),
      input,
      params: resolveDesignParams(input.buildingType, input.options?.designParams),
      enabled,
      rulesDisabled: RULE_IDS.filter((r) => !enabled[r]),
      areaForFarM2: summary.areaForFarM2,
      areaForFarSource: summary.areaForFarSource,
    },
  );
  return { metrics, checks, verdict: verdictOf(checks) };
}
