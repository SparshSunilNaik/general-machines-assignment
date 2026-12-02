/**
 * Independent checker (DECISIONS E7). Re-derives every number from the design's storey polygons
 * (re-projected from WGS84) and the shared rule data. It never reads the generator's areas, units
 * or parking numbers. Statuses come from the spec's checkStatus() / overallVerdict() semantics.
 */
import type {
  CheckResult,
  Citation,
  DesignMetrics,
  DesignParams,
  DesignStorey,
  EngineInput,
  EnvelopeRuleId,
  InputSource,
  Regime,
  RuleConfidence,
  ZoningResult,
} from '../../contracts/engine';
import type { MPoly, Pt } from '../geo/types';
import { cross, dist, mpolyArea, pointInRing, pointSegDist, polyArea, ringPerimeter, segSegDist } from '../geo/polygon';
import { union } from '../geo/clip';
import type { PlotModel } from '../plot';
import { type ResolvedFrontage, capsuleRuleDistances, combinedDistances, heightPlaneFrontages } from '../rulesApply';
import {
  ACCESS_FRONTAGE_MIN_M,
  HIGH_RISE_DISTANCE_M,
  MR33_FAR_CAP,
  accessRowRequiredM,
  eiaTriggered,
  gte,
  heightPlaneBandM,
  isExtraLarge,
  isHighRise,
  isLargeBuilding,
  lte,
  openSpaceRates,
  parkingRequired,
  roadSetbackM,
} from '../rules/buildingControl';
import { Y10 } from '../rules/zoning';
import { cite } from '../rules/citations';
import { checkStatus, verdictOf } from '../status';
import type { StationDistance } from '../zoning';

export interface CheckerContext {
  plot: PlotModel;
  frontages: ResolvedFrontage[];
  zoning: ZoningResult;
  station: StationDistance | null;
  input: EngineInput;
  params: DesignParams;
  enabled: Record<EnvelopeRuleId, boolean>;
  rulesDisabled: EnvelopeRuleId[];
  areaForFarM2: number;
  areaForFarSource: 'deed' | 'drawn';
}

export interface DesignUnderCheck {
  id: string;
  regime: Regime;
  feasible: boolean;
  infeasibleReason?: string;
  infeasibleDependsOnIntervals?: boolean;
  storeys: DesignStorey[];
}

const PLOT_INPUT = { name: 'Plot boundary (drawn on imagery)', source: 'estimated' as InputSource };
const fmt = (x: number, d = 0) => x.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const m2 = (x: number) => `${fmt(x)} m²`;

function zoningInput(): { name: string; source: InputSource } {
  return { name: 'Zone (BMA GIS)', source: 'official_gis' };
}
function areaInput(ctx: CheckerContext): { name: string; source: InputSource } {
  return ctx.areaForFarSource === 'deed'
    ? { name: 'Land area (title deed)', source: 'user_survey' }
    : { name: 'Land area (drawn polygon)', source: 'estimated' };
}

function mk(
  id: string,
  title: string,
  status: CheckResult['status'],
  required: string,
  provided: string,
  reasons: string[],
  ruleConfidence: RuleConfidence,
  inputsUsed: CheckResult['inputsUsed'],
  citations: Citation[],
): CheckResult {
  const r = status === 'PASS' || status === 'NOT_APPLICABLE' ? reasons : reasons.length ? reasons : ['See requirement.'];
  return { id, title, status, required, provided, reasons: r, ruleConfidence, inputsUsed, citations };
}

/** Explain a checkStatus result when the reasons list is otherwise empty. */
function statusReasons(status: CheckResult['status'], reasons: string[], inputs: CheckResult['inputsUsed'], conf: RuleConfidence): string[] {
  if (status === 'PASS' || status === 'NOT_APPLICABLE') return reasons;
  const out = [...reasons];
  if (status === 'CONDITIONAL') {
    const unv = inputs.filter((i) => i.source !== 'user_survey' && i.source !== 'official_list');
    if (unv.length) out.push(`Depends on unverified inputs: ${unv.map((i) => `${i.name} (${i.source})`).join(', ')}.`);
    if (conf !== 'VERIFIED_PRIMARY') out.push(`Rule application is ${conf.replace('_', ' ').toLowerCase()}.`);
  }
  if (out.length === 0) out.push(status === 'FAIL' ? 'Requirement not met.' : 'Cannot be decided from the inputs.');
  return out;
}

/** Union of storey footprints, skipping storeys already contained in the accumulated set. */
function unionOfStoreys(geoms: MPoly[]): MPoly {
  const sorted = geoms.filter((g) => g.length > 0).sort((a, b) => mpolyArea(b) - mpolyArea(a));
  const kept: MPoly[] = [];
  for (const g of sorted) {
    const accSet: MPoly = kept.flat();
    if (kept.length > 0 && containedIn(g, accSet)) continue;
    kept.push(g);
  }
  if (kept.length === 0) return [];
  if (kept.length === 1) return kept[0]!;
  return union(...kept);
}

function containedIn(g: MPoly, acc: MPoly): boolean {
  for (const poly of g)
    for (const v of poly[0] ?? []) {
      let inside = acc.some((ap) => ap[0] && pointInRing(v, ap[0]) && !ap.slice(1).some((h) => pointInRing(v, h)));
      if (!inside) {
        let dmin = Infinity;
        for (const [a, b] of segs(acc)) dmin = Math.min(dmin, pointSegDist(v, a, b));
        inside = dmin <= 1e-6;
      }
      if (!inside) return false;
    }
  for (const [p, q] of segs(g)) for (const [a, b] of segs(acc)) if (properCross(p, q, a, b)) return false;
  return true;
}

function properCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const scale = Math.max(1e-12, dist(a, b) * dist(c, d)) * 1e-9;
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > scale && d2 < -scale) || (d1 < -scale && d2 > scale)) && ((d3 > scale && d4 < -scale) || (d3 < -scale && d4 > scale));
}

function* segs(mp: MPoly): Iterable<[Pt, Pt]> {
  for (const p of mp) for (const r of p) for (let i = 0; i < r.length; i++) yield [r[i]!, r[(i + 1) % r.length]!];
}

/** Region-to-segment distance for a region inside the plot (nearest point lies on its boundary). */
function regionSegDist(mp: MPoly, a: Pt, b: Pt): number {
  let m = Infinity;
  for (const [p, q] of segs(mp)) m = Math.min(m, segSegDist(p, q, a, b));
  return m;
}

function insidePlot(mp: MPoly, plot: PlotModel): boolean {
  for (const poly of mp)
    for (const r of poly)
      for (const v of r) {
        if (pointInRing(v, plot.ring)) continue;
        let dmin = Infinity;
        for (const e of plot.edges) dmin = Math.min(dmin, pointSegDist(v, e.a, e.b));
        if (dmin > 1e-4) return false;
      }
  for (const [p, q] of segs(mp)) for (const e of plot.edges) if (properCross(p, q, e.a, e.b)) return false;
  return true;
}

interface LocalStorey {
  s: DesignStorey;
  mp: MPoly;
  area: number;
}

export function checkDesign(d: DesignUnderCheck, ctx: CheckerContext): { metrics: DesignMetrics; checks: CheckResult[] } {
  const { plot, params: p, zoning } = ctx;
  const type = ctx.input.buildingType;
  const primary = zoning.primary;
  const farRatio = primary?.far ?? 0;
  const osrPct = primary?.osrPct ?? 0;

  const L: LocalStorey[] = d.storeys.map((s) => {
    const mp = plot.proj.mpolyFromLngLat(s.geometry);
    return { s, mp, area: mpolyArea(mp) };
  });
  const above = L.filter((x) => x.s.index >= 0);
  const below = L.filter((x) => x.s.index < 0);
  const occupied = above.filter((x) => x.s.use !== 'plant');
  const gfa = L.reduce((a, x) => a + x.area, 0);
  const largest = L.reduce((m, x) => Math.max(m, x.area), 0);
  const hClass = occupied.reduce((m, x) => Math.max(m, x.s.zTopM), 0);
  const hTop = hClass > 0 ? hClass + p.parapetAndPlantM : 0;
  const HR = isHighRise(hClass);
  const XL = isExtraLarge(gfa, largest);
  const mr33 = HR || XL;

  // footprint = union of above-ground storeys (overhangs cover the ground)
  const distinct = new Map<string, MPoly>();
  for (const x of above) distinct.set(JSON.stringify(x.s.geometry), x.mp);
  const footprint = unionOfStoreys([...distinct.values()]);
  const footprintArea = mpolyArea(footprint);
  const openSpace = Math.max(0, plot.areaM2 - footprintArea);
  const land = Math.max(plot.areaM2, ctx.areaForFarM2);
  const rates = openSpaceRates(type);
  const reqParts = (rate: number) => {
    const parts = [
      { k: `OSR ${osrPct} % × GFA (plan ข้อ 17)`, v: (osrPct / 100) * gfa },
      { k: `${rate * 100} % of land (BMA ข้อ 52${mr33 ? ', MR33 ข้อ 6' : ''})`, v: rate * land },
      { k: `${rate * 100} % of largest storey (MR55 ข้อ 33)`, v: rate * largest },
    ];
    return parts.reduce((a, b) => (b.v > a.v ? b : a));
  };
  const reqWorst = reqParts(rates.worst);
  const reqBest = reqParts(rates.best);
  const outerPerimeter = footprint.reduce((s, poly) => s + (poly[0] ? ringPerimeter(poly[0]) : 0), 0);
  const fireRoad = mr33 && footprint.length ? Math.min(openSpace, outerPerimeter * HIGH_RISE_DISTANCE_M + footprint.length * Math.PI * HIGH_RISE_DISTANCE_M ** 2) : 0;
  const permeableRequired = 0.5 * Math.max(openSpace, reqWorst.v);
  const permeable = Math.max(0, Math.min(openSpace - fireRoad, p.permeableShareOfOpenSpace * openSpace));

  const primaryUse = type === 'condominium' ? 'residential' : type;
  const primaryGross = L.filter((x) => x.s.use === primaryUse).reduce((a, x) => a + x.area, 0);
  const parkingGross = L.filter((x) => x.s.use === 'parking').reduce((a, x) => a + x.area, 0);
  const units = type === 'office' || p.avgUnitNetM2 <= 0 ? 0 : Math.floor((primaryGross * p.netToGross) / p.avgUnitNetM2 + 1e-9);
  const parkingProvided = L.filter((x) => x.s.use === 'parking').reduce((a, x) => a + Math.floor(x.area / p.parkingGrossM2PerStall + 1e-9), 0);
  const large = isLargeBuilding(gfa, largest, hClass) || XL;
  const pk = (basis: number) =>
    parkingRequired({ type, units, avgUnitNetM2: p.avgUnitNetM2, officeNetM2: type === 'office' ? primaryGross * p.netToGross : 0, basisM2: basis, large });
  const parkWorst = pk(gfa);
  const parkBest = pk(gfa - parkingGross);

  const metrics: DesignMetrics = {
    gfaM2: gfa,
    farAchieved: ctx.areaForFarM2 > 0 ? gfa / ctx.areaForFarM2 : 0,
    farLimit: farRatio,
    heightClassM: hClass,
    heightTopM: hTop,
    storeysAbove: new Set(above.map((x) => x.s.index)).size,
    storeysBelow: new Set(below.map((x) => x.s.index)).size,
    footprintM2: footprintArea,
    openSpaceM2: d.feasible ? openSpace : 0,
    openSpaceRequiredM2: d.feasible ? reqWorst.v : 0,
    permeableM2: d.feasible ? permeable : 0,
    permeableRequiredM2: d.feasible ? permeableRequired : 0,
    fireRoadPavedM2: fireRoad,
    units,
    parkingRequired: d.feasible ? parkWorst.required : 0,
    parkingProvided,
    isHighRise: HR,
    isExtraLarge: XL,
  };

  const checks: CheckResult[] = [];
  const frontageInputs = (fs: ResolvedFrontage[]) =>
    fs.flatMap((f) => [
      { name: `ROW width, edge ${f.input.edgeIndex + 1} (${f.input.roadName})`, source: f.input.rowWidthSource },
      { name: `Public road status, edge ${f.input.edgeIndex + 1}`, source: f.input.isPublicSource },
    ]);

  // ── zone split / rules disabled / deed: apply to every design ──
  const zoneSplit = zoning.requiresManualReview
    ? mk('zone_split_review', 'Zone boundary / split plot', 'UNRESOLVED', 'Plot wholly inside one zone, clear of zone boundaries (D3)', zoning.parts.map((z) => `${z.subzone} ${(z.share * 100).toFixed(1)} %`).join(', ') || 'no zone data', zoning.reviewReasons, 'VERIFIED_PRIMARY', [zoningInput()], cite('plan_def_far_osr'))
    : mk('zone_split_review', 'Zone boundary / split plot', 'NOT_APPLICABLE', 'Plot wholly inside one zone', primary ? `${primary.subzone} 100 %` : '—', [], 'VERIFIED_PRIMARY', [zoningInput()], cite('plan_def_far_osr'));
  const rulesDisabledCheck =
    ctx.rulesDisabled.length > 0
      ? mk('rules_disabled', 'Envelope rules switched off', 'UNRESOLVED', 'All envelope rules applied', `Off: ${ctx.rulesDisabled.join(', ')}`, ['One or more envelope rules are switched off; results are illustrative only.'], 'VERIFIED_PRIMARY', [], cite('mr55_cl41_road_setback'))
      : mk('rules_disabled', 'Envelope rules switched off', 'NOT_APPLICABLE', 'All envelope rules applied', 'All on', [], 'VERIFIED_PRIMARY', [], cite('mr55_cl41_road_setback'));

  if (!d.feasible) {
    const st = d.infeasibleDependsOnIntervals && ctx.frontages.some((f) => f.input.rowWidthM.max > f.input.rowWidthM.min) ? 'UNRESOLVED' : 'FAIL';
    checks.push(
      mk('feasibility', 'A design fits the envelope', st, 'A buildable design within the rules', 'None', [d.infeasibleReason ?? 'No feasible design.'], 'VERIFIED_PRIMARY', [PLOT_INPUT, ...frontageInputs(ctx.frontages)], cite(d.regime === 'high_rise' ? 'mr33_cl4_6m' : 'mr55_cl50_openings')),
      zoneSplit,
      rulesDisabledCheck,
    );
    return { metrics, checks };
  }

  // ── use_permitted (plan ข้อ 17 วรรคสอง, ข้อ 36, ข้อ 37) ──
  {
    const inputs = [zoningInput()];
    const reasons: string[] = [];
    let status: CheckResult['status'];
    let required = 'Use permitted in the zone';
    let provided: string = type;
    let conf: RuleConfidence = 'VERIFIED_PRIMARY';
    if (!primary) {
      status = 'UNRESOLVED';
      reasons.push('Plot is outside the baked zoning data.');
    } else if (!zoning.supported) {
      status = 'UNRESOLVED';
      reasons.push(`Use rules for zone ${primary.zone} have not been researched (only ย.10).`);
    } else {
      const conditional =
        (type === 'hotel' && units > Y10.hotelRoomsThreshold) || (type === 'office' && gfa > Y10.officeGfaThresholdM2 + 1e-6);
      if (!conditional) {
        status = checkStatus({ metInWorstCase: true, metInBestCase: true, decidable: true, ruleConfidence: 'VERIFIED_PRIMARY', inputSources: inputs.map((i) => i.source) });
        provided = type === 'hotel' ? `${units} keys (≤ 80)` : type === 'office' ? `${m2(gfa)} (≤ 10,000 m²)` : 'Condominium — no size or road condition in ย.10';
      } else {
        required = `${type === 'hotel' ? 'Hotel > 80 rooms' : 'Office > 10,000 m²'}: public road ROW ≥ 12 m (ข้อ 36) or whole plot ≤ 500 m from a station platform (ข้อ 37)`;
        let aW = false;
        let aB = false;
        for (const f of ctx.frontages.filter((x) => x.isPublic)) {
          const c = f.input.connector;
          const len = f.edge.lengthM >= Y10.conditionalFrontageM - 1e-6;
          inputs.push(...frontageInputs([f]));
          if (c) inputs.push({ name: `Connector ROW (${c.name})`, source: c.source }, { name: 'Continuous ROW to connector', source: c.continuousSource });
          aW ||= len && gte(f.input.rowWidthM.min, 12) && !!c && gte(c.rowWidthM.min, 12) && gte(c.continuousMinRowM.min, 12);
          aB ||= len && gte(f.input.rowWidthM.max, 12) && (!c || (gte(c.rowWidthM.max, 12) && gte(c.continuousMinRowM.max, 12)));
        }
        let bW = false;
        let bB = false;
        if (ctx.station) {
          inputs.push({ name: `Station platform (${ctx.station.station})`, source: 'osm_measured' });
          bW = bB = lte(ctx.station.farthestM, Y10.stationDistanceM);
          if (ctx.station.approximate) reasons.push(`${ctx.station.station} platform position is approximate (station node only).`);
          reasons.push(`Farthest plot point is ${fmt(ctx.station.farthestM)} m from the ${ctx.station.network} ${ctx.station.station} platform (D18: whole plot within 500 m).`);
        } else {
          bB = true;
          reasons.push('No station platform data near the plot.');
        }
        reasons.push('ข้อ 36 also needs the road’s other end to meet a public road ≥ 8 m; the contract models one connector only, so this is assumed.');
        conf = 'INTERPRETATION';
        status = checkStatus({ metInWorstCase: aW || bW, metInBestCase: aB || bB, decidable: true, ruleConfidence: conf, inputSources: inputs.map((i) => i.source) });
        provided = `Road route ${aW ? 'met' : aB ? 'depends on ROW' : 'not met'}; station route ${bW ? 'met' : 'not met'}`;
      }
    }
    checks.push(mk('use_permitted', 'Use permitted in zone', status, required, provided, statusReasons(status, reasons, inputs, conf), conf, inputs, cite('plan_y10_use', 'plan_cl36_road', 'plan_cl37_station')));
  }

  // ── far ──
  {
    const inputs = [zoningInput(), areaInput(ctx)];
    const reasons: string[] = [];
    const capRatio = mr33 ? Math.min(farRatio, MR33_FAR_CAP) : farRatio;
    const limitM2 = capRatio * ctx.areaForFarM2;
    if (ctx.areaForFarSource === 'drawn') reasons.push('Land area is the drawn polygon; enter the title-deed area (D14).');
    if (primary && !zoning.supported) reasons.push(`Zone ${primary.zone}: FAR/OSR from the GIS; other zone rules beyond FAR/OSR not researched.`);
    if (zoning.requiresManualReview) reasons.push('Plot spans or touches more than one zone; FAR is taken from the largest part, not blended.');
    reasons.push('Floor area counted per BMA ข้อ 5(62) incl. balconies and parking (D10, interpretation); FAR bonuses never applied (D9).');
    const met = gfa <= limitM2 + 1e-6;
    const status = checkStatus({ metInWorstCase: met, metInBestCase: met, decidable: !!primary, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
    checks.push(
      mk('far', 'Floor area ratio', status, `GFA ≤ ${capRatio} × ${m2(ctx.areaForFarM2)} = ${m2(limitM2)}${mr33 && farRatio > MR33_FAR_CAP ? ' (MR33 10:1 cap)' : ''}`, `${m2(gfa)} (FAR ${(gfa / Math.max(1, ctx.areaForFarM2)).toFixed(2)})`, statusReasons(status, reasons, inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cite('plan_y10_far_osr', 'plan_def_far_osr', 'bma_cl5_62_floor_area', 'mr33_cl5_far10')),
    );
  }

  // ── open_space ──
  {
    const inputs = [zoningInput(), areaInput(ctx), PLOT_INPUT];
    const reasons: string[] = [];
    const metW = openSpace >= reqWorst.v - 1e-6;
    const metB = openSpace >= reqBest.v - 1e-6;
    if (type === 'hotel' && !metW && metB) reasons.push('Passes only at the 10 % non-residential rate; hotels are evaluated at 30 % (D19).');
    reasons.push(`Governing minimum: ${reqWorst.k}.`);
    const status = checkStatus({ metInWorstCase: metW, metInBestCase: metB, decidable: !!primary, ruleConfidence: 'VERIFIED_PRIMARY', inputSources: inputs.map((i) => i.source) });
    checks.push(mk('open_space', 'Uncovered open space', status, `≥ ${m2(reqWorst.v)} (${reqWorst.k})`, `${m2(openSpace)} uncovered (plot ${m2(plot.areaM2)} − footprint ${m2(footprintArea)})`, statusReasons(status, reasons, inputs, 'VERIFIED_PRIMARY'), 'VERIFIED_PRIMARY', inputs, cite('plan_y10_far_osr', 'bma_cl52_open_space', 'mr55_cl33_open_space', 'mr33_cl6_open_space', 'mr33_def_open_space')));
  }

  // ── permeable ──
  {
    const inputs = [zoningInput(), PLOT_INPUT, { name: 'Permeable share of open space (designer intent)', source: 'estimated' as InputSource }];
    const met = permeable >= permeableRequired - 1e-6;
    const reasons = ['Depends on the landscape design: permeable, planted ground is not modelled.'];
    if (fireRoad > 0) reasons.push(`The MR33 fire road (${m2(fireRoad)}, 6 m paved ring) is not permeable (D26).`);
    const status = checkStatus({ metInWorstCase: met, metInBestCase: met, decidable: true, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
    checks.push(mk('permeable', 'Permeable planted area', status, `≥ 50 % of open space = ${m2(permeableRequired)}`, `${m2(permeable)} available (open ${m2(openSpace)} − fire road ${m2(fireRoad)})`, statusReasons(status, reasons, inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cite('plan_y10_far_osr', 'mr33_cl3_fire_road')));
  }

  // ── envelope_containment (distance-based, independent of the envelope polygons) ──
  checks.push(containmentCheck(d, L, ctx, { HR: mr33, hTop, hClass, storeyCount: above.length }));

  // ── highrise_classification ──
  {
    const provided = `H_class ${hClass.toFixed(2)} m (${HR ? '≥' : '<'} 23.00); GFA ${m2(gfa)}, largest storey ${m2(largest)} (${XL ? '≥' : '<'} 10,000)`;
    const cls = HR ? 'High-rise' : XL ? 'Extra-large' : 'Not high-rise / extra-large';
    if (d.regime === 'low_rise' && mr33)
      checks.push(mk('highrise_classification', 'High-rise / extra-large classification', 'FAIL', 'Low-rise regime: H_class < 23.00 m and GFA < 10,000 m²', provided, [`${cls}: the low-rise regime does not apply.`], 'VERIFIED_PRIMARY', [], cite('mr33_cl1_definitions')));
    else checks.push(mk('highrise_classification', 'High-rise / extra-large classification', 'NOT_APPLICABLE', 'Informational', `${cls}. ${provided}`, [], 'VERIFIED_PRIMARY', [], cite('mr33_cl1_definitions')));
  }

  // ── highrise_access (MR33 ข้อ 2 route test, D25) ──
  {
    const T = accessRowRequiredM(gfa);
    const required = `Plot side ≥ 12 m on a public road with ROW ≥ ${T} m, continuing at ≥ ${T} m to another public road of ROW ≥ ${T} m; a 12 m clear strip from that frontage to the building (building ≥ 6 m back)`;
    if (!mr33) {
      checks.push(mk('highrise_access', 'High-rise road access', 'NOT_APPLICABLE', required, 'Not high-rise or extra-large', [], 'VERIFIED_PRIMARY', [], cite('mr33_cl2_access')));
    } else if (ctx.frontages.length === 0) {
      checks.push(mk('highrise_access', 'High-rise road access', 'UNRESOLVED', required, 'No road frontage selected', ['Select the edge that faces a public road; a plot with no public-road frontage cannot satisfy MR33 ข้อ 2.'], 'VERIFIED_PRIMARY', [PLOT_INPUT], cite('mr33_cl2_access', 'mr33_cl2_corridor')));
    } else {
      const inputs: CheckResult['inputsUsed'] = [PLOT_INPUT];
      const reasons: string[] = [];
      let w = false;
      let b = false;
      const parts: string[] = [];
      for (const f of ctx.frontages) {
        const c = f.input.connector;
        inputs.push(...frontageInputs([f]));
        if (c) inputs.push({ name: `Connector ROW (${c.name})`, source: c.source }, { name: 'Continuous ROW to connector', source: c.continuousSource });
        const lenOk = gte(f.edge.lengthM, ACCESS_FRONTAGE_MIN_M);
        const back = regionSegDist(footprint, f.edge.a, f.edge.b);
        const corridor = lenOk && gte(back, HIGH_RISE_DISTANCE_M);
        const fw = f.isPublic && lenOk && corridor && gte(f.input.rowWidthM.min, T) && !!c && gte(c.rowWidthM.min, T) && gte(c.continuousMinRowM.min, T);
        const fb = f.isPublic && lenOk && corridor && gte(f.input.rowWidthM.max, T) && (!c || (gte(c.rowWidthM.max, T) && gte(c.continuousMinRowM.max, T)));
        w ||= fw;
        b ||= fb;
        parts.push(`edge ${f.input.edgeIndex + 1}: ${f.isPublic ? 'public' : 'private'}, ${fmt(f.edge.lengthM, 1)} m long, ROW ${fmt(f.input.rowWidthM.min, 2)}–${fmt(f.input.rowWidthM.max, 2)} m, building ${fmt(back, 1)} m back`);
        if (!f.isPublic) reasons.push(`Edge ${f.input.edgeIndex + 1} is not a public road.`);
        if (!lenOk) reasons.push(`Edge ${f.input.edgeIndex + 1} is ${fmt(f.edge.lengthM, 2)} m, shorter than 12 m.`);
        if (f.isPublic && !gte(f.input.rowWidthM.max, T)) reasons.push(`ROW ${fmt(f.input.rowWidthM.max, 2)} m < ${T} m.`);
        else if (f.isPublic && !gte(f.input.rowWidthM.min, T)) reasons.push(`ROW interval ${fmt(f.input.rowWidthM.min, 2)}–${fmt(f.input.rowWidthM.max, 2)} m straddles ${T} m; survey the ROW (D22).`);
        if (!c) reasons.push(`No connector road entered for edge ${f.input.edgeIndex + 1}; the route to another ≥ ${T} m public road is unknown.`);
        else if (!gte(c.continuousMinRowM.min, T)) reasons.push(`Continuous ROW to ${c.name} may fall below ${T} m.`);
        if (lenOk && !corridor) reasons.push(`Building is ${fmt(back, 2)} m from edge ${f.input.edgeIndex + 1}; a 12 m clear access strip needs it set back (interpretation: ≥ 6 m).`);
      }
      reasons.push('The 12 m clear strip to the building is checked as frontage ≥ 12 m and building ≥ 6 m back (interpretation).');
      const status = checkStatus({ metInWorstCase: w, metInBestCase: b, decidable: true, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
      checks.push(mk('highrise_access', 'High-rise road access', status, required, parts.join('; '), statusReasons(status, reasons, inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cite('mr33_cl2_access', 'mr33_cl2_corridor')));
    }
  }

  // ── fire_road (MR33 ข้อ 3) ──
  {
    const required = '6 m uncovered, paved road all round the building (inside the plot)';
    if (!mr33) checks.push(mk('fire_road', 'Fire-engine road', 'NOT_APPLICABLE', required, 'Not high-rise or extra-large', [], 'VERIFIED_PRIMARY', [], cite('mr33_cl3_fire_road')));
    else {
      let minD = Infinity;
      for (const e of plot.edges) minD = Math.min(minD, regionSegDist(footprint, e.a, e.b));
      const fits = gte(minD, HIGH_RISE_DISTANCE_M);
      const inputs = [PLOT_INPUT];
      const reasons = fits
        ? ['A 6 m ring fits geometrically; it must be paved, kept uncovered and reachable by fire trucks. Whether it must be a complete loop is unresolved in practice.']
        : [`The building comes within ${fmt(minD, 2)} m of the plot boundary; no 6 m ring fits.`];
      const status = checkStatus({ metInWorstCase: fits, metInBestCase: fits, decidable: true, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
      checks.push(mk('fire_road', 'Fire-engine road', status, required, `Clearance to boundary ≥ ${fmt(minD, 2)} m; ring ≈ ${m2(fireRoad)}`, statusReasons(status, reasons, inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cite('mr33_cl3_fire_road')));
    }
  }

  // ── bma_frontage_facade (BMA ข้อ 53 / 52(6)) ──
  checks.push(frontageFacadeCheck(footprint, new Set(above.map((x) => x.s.index)).size, ctx));

  // ── parking ──
  {
    const inputs = [
      { name: 'Parking gross area per stall', source: 'estimated' as InputSource },
      { name: 'Average unit size', source: 'estimated' as InputSource },
    ];
    const metW = parkingProvided >= parkWorst.required;
    const metB = parkingProvided >= parkBest.required;
    const reasons: string[] = [];
    if (large) reasons.push(`Large building: max(1 per 120 m², per-use) = max(${parkWorst.perArea}, ${parkWorst.perUse}).`);
    if (type === 'condominium' && p.avgUnitNetM2 < 60) reasons.push(`Units average ${p.avgUnitNetM2} m² (< 60 m²), so BMA ข้อ 84(3) per-unit parking does not apply.`);
    if (metB && !metW) reasons.push('Met only if the 1/120 m² basis excludes parking floors (practice; no primary text).');
    reasons.push('Stall count = parking gross area ÷ area per stall (layout not drawn).');
    const status = checkStatus({ metInWorstCase: metW, metInBestCase: metB, decidable: true, ruleConfidence: 'VERIFIED_PRIMARY', inputSources: inputs.map((i) => i.source) });
    checks.push(mk('parking', 'Parking spaces', status, `≥ ${parkWorst.required} stalls (basis incl. parking floors)${parkBest.required !== parkWorst.required ? `; ${parkBest.required} if parking floors are excluded` : ''}`, `${parkingProvided} stalls in ${m2(parkingGross)}`, statusReasons(status, reasons, inputs, 'VERIFIED_PRIMARY'), 'VERIFIED_PRIMARY', inputs, cite('bma_cl84_parking', 'mr55_cl1_large_building')));
  }

  // ── eia ──
  {
    const trig = eiaTriggered(type, units, gfa, hClass, largest);
    const required =
      type === 'office' ? 'EIA if high-rise (≥ 23 m) or ≥ 10,000 m²' : `EIA if ≥ 80 ${type === 'hotel' ? 'rooms' : 'units'} or ≥ 4,000 m² usable area`;
    checks.push(
      trig
        ? mk('eia', 'Environmental impact assessment', 'CONDITIONAL', required, `${units} ${type === 'office' ? '' : 'units/keys, '}${m2(gfa)}`, ['EIA required before permit (approval needed before the building permit can issue).', 'Usable area approximated by GFA.'], 'VERIFIED_PRIMARY', [{ name: 'Units and floor area (design)', source: 'estimated' }], cite('eia_2566'))
        : mk('eia', 'Environmental impact assessment', 'NOT_APPLICABLE', required, `${units} units, ${m2(gfa)}`, [], 'VERIFIED_PRIMARY', [], cite('eia_2566')),
    );
  }

  checks.push(zoneSplit);

  // ── deed_area ──
  {
    const deed = ctx.input.plot.deedAreaM2;
    if (ctx.areaForFarSource === 'drawn')
      checks.push(mk('deed_area', 'Land area for FAR', 'CONDITIONAL', 'Title-deed area', `Drawn ${m2(plot.areaM2)}`, ['FAR uses the drawn area (imagery ±8.5 m); enter the deed area in rai-ngan-wah.'], 'VERIFIED_PRIMARY', [areaInput(ctx)], cite('plan_def_far_osr')));
    else {
      const diff = Math.abs(plot.areaM2 - (deed ?? 0)) / Math.max(1, deed ?? 1);
      const ok = diff <= 0.05;
      const inputs = [areaInput(ctx)];
      const reasons = ok ? [] : [`Drawn area differs from the deed by ${(diff * 100).toFixed(1)} %; check the outline.`];
      const status = ok ? checkStatus({ metInWorstCase: true, metInBestCase: true, decidable: true, ruleConfidence: 'VERIFIED_PRIMARY', inputSources: inputs.map((i) => i.source) }) : 'CONDITIONAL';
      checks.push(mk('deed_area', 'Land area for FAR', status, 'Title-deed area, consistent with the drawn outline (±5 %)', `Deed ${m2(deed ?? 0)}, drawn ${m2(plot.areaM2)}`, reasons, 'VERIFIED_PRIMARY', inputs, cite('plan_def_far_osr')));
    }
  }

  checks.push(rulesDisabledCheck);

  // ── corner_length (MR55 ข้อ 46, only in wider_road_governs mode) ──
  if (ctx.input.options.cornerMode === 'wider_road_governs') {
    const pub = ctx.frontages.filter((f) => f.isPublic);
    const gov = new Set(heightPlaneFrontages(ctx.frontages, 'wider_road_governs'));
    const narrow = pub.filter((f) => !gov.has(f));
    if (narrow.length === 0)
      checks.push(mk('corner_length', 'Length along the narrower road', 'NOT_APPLICABLE', '≤ 60 m along the narrower road', 'Not a corner of unequal roads', [], 'INTERPRETATION', [], cite('mr55_cl46_corner')));
    else {
      let worst = 0;
      for (const f of narrow) {
        const u: Pt = [(f.edge.b[0] - f.edge.a[0]) / f.edge.lengthM, (f.edge.b[1] - f.edge.a[1]) / f.edge.lengthM];
        let lo = Infinity;
        let hi = -Infinity;
        for (const poly of footprint) for (const v of poly[0] ?? []) {
          const t = u[0] * v[0] + u[1] * v[1];
          lo = Math.min(lo, t);
          hi = Math.max(hi, t);
        }
        worst = Math.max(worst, hi - lo);
      }
      const met = lte(worst, 60);
      const inputs = [PLOT_INPUT, ...frontageInputs(pub)];
      const status = checkStatus({ metInWorstCase: met, metInBestCase: met, decidable: true, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
      checks.push(mk('corner_length', 'Length along the narrower road', status, '≤ 60 m along the narrower road (wider road governs the 2:1 plane)', `${fmt(worst, 1)} m`, statusReasons(status, ['Corner-plot method is an interpretation (D8).'], inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cite('mr55_cl46_corner')));
    }
  }

  return { metrics, checks };
}

function containmentCheck(
  d: DesignUnderCheck,
  L: LocalStorey[],
  ctx: CheckerContext,
  b: { HR: boolean; hTop: number; hClass: number; storeyCount: number },
): CheckResult {
  const { plot, params: p } = ctx;
  const evalCase = (best: boolean) => {
    const fronts = ctx.frontages.map((f) => ({
      ...f,
      setback: best ? { setbackM: minSetback(f.input.rowWidthM), atWidthM: f.input.rowWidthM.min } : f.setback,
    }));
    const state = { highRiseRules: b.HR, hTopM: b.hTop, hClassM: b.hClass, storeyCount: b.storeyCount };
    const above = combinedDistances(capsuleRuleDistances(plot, fronts, state, ctx.enabled), plot.edges.length);
    const belowMap = capsuleRuleDistances(plot, fronts, { ...state, highRiseRules: b.HR }, { ...ctx.enabled, boundary_openings: false, bma_all_round_space: false });
    const below = combinedDistances(belowMap, plot.edges.length);
    const planes = ctx.enabled.height_plane_2to1 ? heightPlaneFrontages(fronts, ctx.input.options.cornerMode) : [];
    const problems: string[] = [];
    for (const x of L) {
      if (x.mp.length === 0) continue;
      if (!insidePlot(x.mp, plot)) {
        problems.push(`Storey ${x.s.index} extends outside the plot.`);
        continue;
      }
      const req = x.s.index >= 0 ? above : below;
      plot.edges.forEach((e, i) => {
        const r = req[i] ?? 0;
        if (r <= 0) return;
        const dd = regionSegDist(x.mp, e.a, e.b);
        if (dd < r - 1e-4) problems.push(`Storey ${x.s.index} is ${dd.toFixed(2)} m from edge ${e.orig + 1} (needs ${r.toFixed(2)} m).`);
      });
      if (x.s.index >= 0)
        for (const f of planes) {
          const W = best ? f.input.rowWidthM.max : f.input.rowWidthM.min;
          const s = heightPlaneBandM(x.s.zTopM + p.parapetAndPlantM, W);
          if (s <= 0) continue;
          const n: Pt = [-f.edge.outward[0], -f.edge.outward[1]];
          // per polygon part: a part that straddles the ROW line is at distance 0
          let dd = Infinity;
          for (const poly of x.mp) {
            let lo = Infinity;
            let hi = -Infinity;
            for (const v of poly[0] ?? []) {
              const t = n[0] * (v[0] - f.edge.a[0]) + n[1] * (v[1] - f.edge.a[1]);
              lo = Math.min(lo, t);
              hi = Math.max(hi, t);
            }
            dd = Math.min(dd, lo < 0 && hi > 0 ? 0 : Math.min(Math.abs(lo), Math.abs(hi)));
          }
          if (dd < s - 1e-4) problems.push(`Storey ${x.s.index} (top ${x.s.zTopM.toFixed(2)} m) is ${dd.toFixed(2)} m from the edge-${f.input.edgeIndex + 1} ROW line; the 2:1 plane needs ${s.toFixed(2)} m.`);
        }
    }
    return problems;
  };
  const worst = evalCase(false);
  const bestP = worst.length ? evalCase(true) : [];
  const inputs: CheckResult['inputsUsed'] = [PLOT_INPUT, ...ctx.frontages.map((f) => ({ name: `ROW width, edge ${f.input.edgeIndex + 1}`, source: f.input.rowWidthSource }))];
  const status = checkStatus({ metInWorstCase: worst.length === 0, metInBestCase: bestP.length === 0, decidable: true, ruleConfidence: 'VERIFIED_PRIMARY', inputSources: inputs.map((i) => i.source) });
  const reasons = worst.length ? worst.slice(0, 8) : [];
  if (ctx.rulesDisabled.length) reasons.push(`Checked against enabled rules only (off: ${ctx.rulesDisabled.join(', ')}).`);
  reasons.push('Re-derived from storey polygons: distances to every plot edge and to each road line, at each storey’s top + parapet.');
  return mk('envelope_containment', 'Every storey inside the allowed envelope', status, `${d.regime === 'high_rise' ? 'High-rise' : 'Low-rise'} setbacks, distances and the 2:1 plane at every storey`, worst.length ? `${worst.length} violation(s)` : `All ${L.length} storeys inside`, statusReasons(status, reasons, inputs, 'VERIFIED_PRIMARY'), 'VERIFIED_PRIMARY', inputs, cite('mr55_cl41_road_setback', 'mr55_cl44_height_plane', 'mr55_cl50_openings', 'bma_cl55_all_round', 'mr33_cl4_6m'));
}

function minSetback(w: { min: number; max: number }): number {
  const c = [w.min, w.max, 10].filter((x) => x >= w.min && x <= w.max);
  return Math.min(...c.map(roadSetbackM));
}

function frontageFacadeCheck(footprint: MPoly, storeysAbove: number, ctx: CheckerContext): CheckResult {
  const pub = ctx.frontages.filter((f) => f.isPublic);
  const cites = cite('bma_cl53_frontage');
  const deep = storeysAbove > 3 ? 12 : 6;
  const required = `ข้อ 53: building face within 20 m of the public road longer than 1/8 of the outer perimeter; otherwise ข้อ 52(6): a ≥ ${deep} m front open space along ≥ 1/6 of the perimeter, linked to the road`;
  const title = 'Road-facing façade (BMA L/8 or L/6)';
  if (footprint.length === 0) return mk('bma_frontage_facade', title, 'NOT_APPLICABLE', required, '—', [], 'INTERPRETATION', [], cites);
  if (pub.length === 0)
    return mk('bma_frontage_facade', title, 'UNRESOLVED', required, 'No public-road frontage', [`Not on a public road: the ข้อ 52(6) front open space (≥ ${deep} m deep along 1/6 of the perimeter, with a ≥ 6 m internal road to the public road) cannot be located without the access route.`], 'INTERPRETATION', [PLOT_INPUT], cites);
  let P = 0;
  let front = 0; // faces the road within 20 m (ข้อ 53)
  let openFront = 0; // faces the road with ≥ deep m clear to it (ข้อ 52(6))
  for (const poly of footprint) {
    const r = poly[0];
    if (!r) continue;
    for (let i = 0; i < r.length; i++) {
      const a = r[i]!;
      const b = r[(i + 1) % r.length]!;
      const len = dist(a, b);
      P += len;
      if (len === 0) continue;
      const out: Pt = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]; // outer rings are CCW
      const k = Math.max(1, Math.ceil(len / 0.5));
      for (let j = 0; j < k; j++) {
        const t = (j + 0.5) / k;
        const m: Pt = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
        let f53 = false;
        let f526 = false;
        for (const f of pub) {
          if (out[0] * f.edge.outward[0] + out[1] * f.edge.outward[1] <= Math.SQRT1_2) continue;
          const d = pointSegDist(m, f.edge.a, f.edge.b);
          if (d <= 20) f53 = true;
          if (d >= deep - 1e-6) f526 = true;
        }
        if (f53) front += len / k;
        if (f526) openFront += len / k;
      }
    }
  }
  const met53 = front > P / 8;
  const met526 = openFront >= P / 6 - 1e-6;
  const met = met53 || met526;
  const inputs = [PLOT_INPUT];
  const reasons = [
    met53
      ? `ข้อ 53 met: ${fmt(front, 1)} m of road-facing façade within 20 m > P/8 = ${fmt(P / 8, 1)} m.`
      : `ข้อ 53 not met (${fmt(front, 1)} m within 20 m ≤ P/8 = ${fmt(P / 8, 1)} m); ข้อ 52(6) alternative: ${fmt(openFront, 1)} m of façade faces a ≥ ${deep} m-deep front open space (needs P/6 = ${fmt(P / 6, 1)} m)${met526 ? ' — met; keep that space open and provide a ≥ 6 m drive to the road.' : '.'}`,
    'Measured on the outline of the whole building at ground (podium); façades facing the road within 45° count (interpretation).',
  ];
  const status = checkStatus({ metInWorstCase: met, metInBestCase: met, decidable: true, ruleConfidence: 'INTERPRETATION', inputSources: inputs.map((i) => i.source) });
  return mk('bma_frontage_facade', title, status, required, `${fmt(front, 1)} m within 20 m; ${fmt(openFront, 1)} m behind a ≥ ${deep} m front space; perimeter ${fmt(P, 1)} m`, statusReasons(status, reasons, inputs, 'INTERPRETATION'), 'INTERPRETATION', inputs, cites);
}

export { verdictOf };
