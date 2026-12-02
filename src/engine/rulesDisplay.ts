/** Rules panel: every rule resolved for THIS plot and building type, with citations. */
import type { BuildingTypeId, DesignParams, EngineInput, EnvelopeRuleId, RuleDisplay, ZoningResult } from '../contracts/engine';
import type { PlotModel } from './plot';
import { type ResolvedFrontage, heightPlaneFrontages } from './rulesApply';
import { cite } from './rules/citations';
import { Y10 } from './rules/zoning';
import { lowRiseStoreyCount, storeyHeight } from './envelope';
import { accessRowRequiredM, boundaryOpeningsM, bmaAllRoundM, openSpaceRates } from './rules/buildingControl';

const f2 = (x: number) => x.toFixed(2);
const m2 = (x: number) => `${Math.round(x).toLocaleString('en-US')} m²`;

export function buildRules(
  input: EngineInput,
  plot: PlotModel,
  frontages: ResolvedFrontage[],
  zoning: ZoningResult | null,
  params: DesignParams,
  areaForFar: { m2: number; source: 'deed' | 'drawn' },
): RuleDisplay[] {
  const type: BuildingTypeId = input.buildingType;
  const enabled = input.options.enabledEnvelopeRules;
  const off = (r: EnvelopeRuleId) => (enabled[r] ? '' : 'OFF (what-if, results illustrative) — ');
  const rules: RuleDisplay[] = [];
  const primary = zoning?.primary ?? null;
  const pub = frontages.filter((f) => f.isPublic);
  const src = (f: ResolvedFrontage) => f.input.rowWidthSource.replace('_', ' ');
  const wTxt = (f: ResolvedFrontage) =>
    f.input.rowWidthM.min === f.input.rowWidthM.max ? `${f2(f.input.rowWidthM.min)} m` : `${f2(f.input.rowWidthM.min)}–${f2(f.input.rowWidthM.max)} m`;

  // ── zoning ──
  rules.push({
    id: 'Z_zone',
    group: 'zoning',
    title: 'Zone (Bangkok Comprehensive Plan B.E. 2556)',
    valueText: primary
      ? `${zoning!.parts.map((p) => `${p.subzone} ${(p.share * 100).toFixed(1)} %`).join(', ')}${zoning!.requiresManualReview ? ' — manual review required' : ''}`
      : 'Outside the baked zoning data',
    appliesTo: 'both',
    citations: cite('plan_y10_far_osr'),
    assumptions: [zoning?.disclaimer ?? '', ...(zoning?.reviewReasons ?? [])].filter(Boolean),
  });
  const far = primary?.far ?? 0;
  rules.push({
    id: 'Z_far',
    group: 'capacity',
    title: 'Floor area ratio (FAR)',
    valueText: `FAR ${far} : 1 × ${m2(areaForFar.m2)} (${areaForFar.source === 'deed' ? 'title deed' : 'drawn, unverified'}) = ${m2(far * areaForFar.m2)} maximum GFA; bonuses (ข้อ 52–57) never applied`,
    numeric: { value: far, unit: ': 1' },
    appliesTo: 'both',
    citations: cite('plan_y10_far_osr', 'plan_def_far_osr', 'bma_cl5_62_floor_area'),
    assumptions: ['GFA counts every storey incl. balconies, parking and basements (BMA ข้อ 5(62), D10, interpretation).'],
  });
  const osr = primary?.osrPct ?? 0;
  rules.push({
    id: 'Z_osr',
    group: 'capacity',
    title: 'Open space ratio (OSR)',
    valueText: `Uncovered open space ≥ ${osr} % of GFA (${m2((osr / 100) * far * areaForFar.m2)} at full FAR), never below the building-control minimum`,
    numeric: { value: osr, unit: '% of GFA' },
    appliesTo: 'both',
    citations: cite('plan_y10_far_osr', 'plan_def_far_osr'),
    assumptions: [],
  });
  rules.push({
    id: 'Z_permeable',
    group: 'capacity',
    title: 'Permeable planted area',
    valueText: `≥ ${Y10.permeableShareOfOpenSpace * 100} % of the open space must be permeable ground for planting`,
    numeric: { value: 50, unit: '% of open space' },
    appliesTo: 'both',
    citations: cite('plan_y10_far_osr'),
    assumptions: ['The high-rise 6 m fire road is paved and does not count as permeable (D26).'],
  });
  rules.push({
    id: 'Z_use',
    group: 'zoning',
    title: 'Use permission',
    valueText:
      primary && zoning!.supported
        ? type === 'condominium'
          ? 'Condominium permitted in ย.10 with no size or road condition'
          : type === 'hotel'
            ? 'Hotel ≤ 80 rooms permitted; > 80 rooms only on a public road ROW ≥ 12 m (ข้อ 36) or within 500 m of a station platform (ข้อ 37)'
            : 'Office ≤ 10,000 m² permitted; larger only on a public road ROW ≥ 12 m (ข้อ 36) or within 500 m of a station platform (ข้อ 37)'
        : `Use rules for ${primary?.zone ?? 'this location'} not researched`,
    appliesTo: 'both',
    citations: cite('plan_y10_use', 'plan_cl36_road', 'plan_cl37_station'),
    assumptions: ['Station distance measured to the plot’s farthest point (D18).'],
  });

  // ── envelope ──
  const maxSet = pub.reduce((m, f) => Math.max(m, f.setback.setbackM), 0);
  rules.push({
    id: 'G1_road_setback',
    group: 'envelope',
    title: 'Road setback',
    valueText:
      pub.length === 0
        ? 'No public-road frontage selected — not applied'
        : off('road_setback') +
          pub
            .map(
              (f) =>
                `Edge ${f.input.edgeIndex + 1} (${f.input.roadName}): W ${wTxt(f)} (${src(f)}) → ${f2(f.setback.setbackM)} m from the ROW edge${f.input.rowWidthM.min !== f.input.rowWidthM.max ? ` (worst case at W ${f2(f.setback.atWidthM)} m)` : ''}`,
            )
            .join('; '),
    ...(pub.length ? { numeric: { value: maxSet, unit: 'm' } } : {}),
    appliesTo: 'both',
    citations: cite('mr55_cl41_road_setback', 'bma_cl50_road_setback'),
    assumptions: ['Plot edge = ROW boundary (D13). W < 10 m: 6 m from the centreline = 6 − W/2 from the edge.'],
  });
  rules.push({
    id: 'G2_water_setback',
    group: 'envelope',
    title: 'Waterway setback',
    valueText: 'Not applicable: no waterway input in this version (would be 3 m for < 10 m, 6 m for ≥ 10 m, 12 m for lakes)',
    appliesTo: 'both',
    citations: cite('mr55_cl42_water'),
    assumptions: ['No canal or water body frontage modelled.'],
  });
  const planes = heightPlaneFrontages(frontages, input.options.cornerMode);
  const ex = 30;
  rules.push({
    id: 'G3_height_plane_2to1',
    group: 'envelope',
    title: '2:1 height plane',
    valueText:
      planes.length === 0
        ? 'No public road — not applied (note: the 2:1 rule needs a public road)'
        : off('height_plane_2to1') +
          planes
            .map((f) => {
              const w = f.input.rowWidthM.min;
              return `Edge ${f.input.edgeIndex + 1}: height ≤ 2 × (distance + ${f2(w)} m ROW, worst case); clear of the plane up to ${f2(2 * w)} m, e.g. at ${ex} m keep ${f2(Math.max(0, ex / 2 - w))} m back`;
            })
            .join('; '),
    appliesTo: 'both',
    citations: cite('mr55_cl44_height_plane', 'bma_cl49_height_plane', ...(pub.length > 1 ? (['mr55_cl46_corner'] as const) : [])),
    assumptions: [
      'Measured perpendicular to the far ROW line (frontage edge offset by W.min), extended beyond the frontage.',
      `Each storey is checked at its top + ${params.parapetAndPlantM} m parapet/plant (H_top, D23).`,
      input.options.cornerMode === 'all_frontages' ? 'Corner plots: every frontage applies (conservative, D8).' : 'Wider road governs (MR55 ข้อ 46, interpretation); length along the narrower road ≤ 60 m.',
    ],
  });
  const nLow = lowRiseStoreyCount(params);
  const lowTop = storeyHeight(Math.max(0, nLow - 1), params).zTopM;
  const op = boundaryOpeningsM(lowTop + params.parapetAndPlantM, lowTop, nLow) ?? 3;
  rules.push({
    id: 'G4_boundary_openings',
    group: 'envelope',
    title: 'Openings to the boundary (under 23 m)',
    valueText: `${off('boundary_openings')}${op} m from non-road boundaries for a ${nLow}-storey low-rise building (H_top ${f2(lowTop + params.parapetAndPlantM)} m); 2 m only if ≤ 9 m and ≤ 2 storeys`,
    numeric: { value: op, unit: 'm' },
    appliesTo: ['low_rise'],
    citations: cite('mr55_cl50_openings', 'bma_cl54_openings'),
    assumptions: ['Openings or balconies assumed on every façade (A6).', 'Applied to the whole building (MR55 ข้อ 50 is building-level), not per storey.'],
  });
  const allRound = bmaAllRoundM(lowTop + params.parapetAndPlantM);
  rules.push({
    id: 'G5_bma_all_round_space',
    group: 'envelope',
    title: 'Open space all round (Bangkok)',
    valueText: `${off('bma_all_round_space')}${allRound} m on every edge (building H_top > 15 m ⇒ 2 m; ≤ 15 m ⇒ 1 m)`,
    numeric: { value: allRound, unit: 'm' },
    appliesTo: 'both',
    citations: cite('bma_cl55_all_round'),
    assumptions: ['Applied to every edge, including the road edge, at the building’s full height (D23).'],
  });
  rules.push({
    id: 'G6_highrise_6m',
    group: 'envelope',
    title: 'High-rise distance to boundaries',
    valueText: `${off('highrise_6m')}6 m from every boundary and public road, above and below ground (H_class ≥ 23 m or ≥ 10,000 m²)`,
    numeric: { value: 6, unit: 'm' },
    appliesTo: ['high_rise'],
    citations: cite('mr33_cl4_6m'),
    assumptions: [],
  });

  // ── capacity / access / parking / environment ──
  const rates = openSpaceRates(type);
  rules.push({
    id: 'C_open_space',
    group: 'capacity',
    title: 'Building-control open space',
    valueText: `≥ ${rates.worst * 100} % of land (${m2(rates.worst * Math.max(plot.areaM2, areaForFar.m2))}) and ≥ ${rates.worst * 100} % of the largest storey${type === 'hotel' ? ' (hotel at the residential rate; 10 % reading shown as UNRESOLVED, D19)' : ''}`,
    numeric: { value: rates.worst * 100, unit: '% of land' },
    appliesTo: 'both',
    citations: cite('bma_cl52_open_space', 'mr55_cl33_open_space', 'mr33_cl6_open_space'),
    assumptions: ['Uncovered ground = plot − union of all storey footprints.'],
  });
  rules.push({
    id: 'C_far_cap_10',
    group: 'capacity',
    title: 'National FAR cap for high-rise',
    valueText: `FAR ≤ 10 : 1 for high-rise / extra-large buildings (${far > 10 ? 'binding' : `not binding: zone FAR ${far}`})`,
    numeric: { value: 10, unit: ': 1' },
    appliesTo: ['high_rise'],
    citations: cite('mr33_cl5_far10'),
    assumptions: [],
  });
  rules.push({
    id: 'C_classification',
    group: 'capacity',
    title: 'High-rise / extra-large thresholds',
    valueText: `High-rise if roof-deck height H_class ≥ 23.00 m (low-rise stack: ${nLow} storeys, top ${f2(lowTop)} m); extra-large if GFA or any storey ≥ 10,000.00 m²`,
    numeric: { value: 23, unit: 'm' },
    appliesTo: 'both',
    citations: cite('mr33_cl1_definitions'),
    assumptions: [`H_top = H_class + ${params.parapetAndPlantM} m parapet/plant (D23).`],
  });
  const best = pub[0];
  rules.push({
    id: 'C_highrise_access',
    group: 'access',
    title: 'High-rise road access (route test)',
    valueText: best
      ? `Frontage ≥ 12 m on a public road with ROW ≥ ${accessRowRequiredM(0)} m (≥ 18 m above 30,000 m²), continuing to another such road; this plot: edge ${best.input.edgeIndex + 1} ${best.edge.lengthM.toFixed(1)} m, ROW ${wTxt(best)} (${src(best)})${best.input.connector ? `, connector ${best.input.connector.name}` : ', no connector entered'}`
      : 'No public-road frontage: high-rise access cannot be met',
    appliesTo: ['high_rise'],
    citations: cite('mr33_cl2_access', 'mr33_cl2_corridor'),
    assumptions: ['12 m clear strip to the building checked as frontage ≥ 12 m and building ≥ 6 m back (interpretation, D25).'],
  });
  rules.push({
    id: 'C_fire_road',
    group: 'access',
    title: 'Fire-engine road',
    valueText: '6 m paved, uncovered road all round a high-rise / extra-large building',
    numeric: { value: 6, unit: 'm' },
    appliesTo: ['high_rise'],
    citations: cite('mr33_cl3_fire_road'),
    assumptions: ['Modelled as a ring inside the 6 m band; paved, so not permeable (D26).'],
  });
  rules.push({
    id: 'C_facade_l8',
    group: 'access',
    title: 'Road-facing façade (Bangkok L/8)',
    valueText: pub.length ? 'Façade within 20 m of the public road longer than 1/8 of the building perimeter' : 'Not on a public road: 12 m front open space (ข้อ 52(6)) — not modelled',
    appliesTo: 'both',
    citations: cite('bma_cl53_frontage'),
    assumptions: ['Measured on the ground-storey outline (practice unverified).'],
  });
  rules.push({
    id: 'C_parking',
    group: 'parking',
    title: 'Parking',
    valueText:
      type === 'condominium'
        ? `1 per unit ≥ 60 m² (none at ${params.avgUnitNetM2} m² average); large building: 1 per 120 m² of floor area governs`
        : type === 'hotel'
          ? '10 for the first 30 rooms, +1 per 5 rooms to 100, +1 per 10 beyond; large building: max with 1 per 120 m²'
          : '1 per 60 m² of office area; large building: max with 1 per 120 m²',
    appliesTo: 'both',
    citations: cite('bma_cl84_parking', 'mr55_cl1_large_building'),
    assumptions: [`${params.parkingGrossM2PerStall} m² gross per stall incl. aisles and ramps (estimate).`, 'Whether the 1/120 m² basis excludes parking floors is unresolved: worst case includes them.'],
  });
  rules.push({
    id: 'E_eia',
    group: 'environment',
    title: 'Environmental impact assessment',
    valueText:
      type === 'office'
        ? 'EIA required for a private office in a high-rise (≥ 23 m) or ≥ 10,000 m² building'
        : `EIA required at ≥ 80 ${type === 'hotel' ? 'rooms' : 'units'} or ≥ 4,000 m² usable area`,
    appliesTo: 'both',
    citations: cite('eia_2566'),
    assumptions: ['Usable area approximated by GFA.'],
  });
  return rules;
}
