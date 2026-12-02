/**
 * Test-side oracle helpers. These do NOT import engine internals: they re-derive geometry
 * independently (proj4 → UTM 47N, polyclip-ts booleans) so the black-box tests can check
 * what the engine reports against what its own geometry says.
 */
import proj4 from 'proj4';
import * as polyclip from 'polyclip-ts';
import type {
  CheckResult,
  CheckStatus,
  Design,
  EngineInput,
  EngineResult,
  EnvelopeRuleId,
  FrontageInput,
  InputSource,
  LngLat,
  MultiPolygonLngLat,
} from '../../src/contracts/engine';
import { ALL_RULES_ON } from '../../src/contracts/fixtures/plots';

const UTM47N = '+proj=utm +zone=47 +datum=WGS84 +units=m +no_defs';
const toUtm = proj4('WGS84', UTM47N);

export type XY = [number, number];
type Ring = XY[];
type Poly = Ring[];
type MultiPoly = Poly[];

export function project(p: LngLat): XY {
  const [x, y] = toUtm.forward([p[0], p[1]]);
  return [x as number, y as number];
}

export function projectMulti(mp: MultiPolygonLngLat): MultiPoly {
  return mp.map((poly) => poly.map((ring) => close(ring.map(project))));
}

function close(r: Ring): Ring {
  if (r.length === 0) return r;
  const a = r[0]!;
  const b = r[r.length - 1]!;
  return a[0] === b[0] && a[1] === b[1] ? r : [...r, a];
}

/** Shoelace area (absolute) of a ring in metres. */
export function ringArea(r: Ring): number {
  let s = 0;
  for (let i = 0; i < r.length; i++) {
    const a = r[i]!;
    const b = r[(i + 1) % r.length]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) / 2;
}

/** Area of a MultiPolygon (outer minus holes). Rings from polyclip are well-formed. */
export function multiArea(mp: MultiPoly): number {
  let s = 0;
  for (const poly of mp) {
    poly.forEach((ring, i) => {
      s += i === 0 ? ringArea(ring) : -ringArea(ring);
    });
  }
  return s;
}

export function lngLatMultiArea(mp: MultiPolygonLngLat): number {
  return multiArea(projectMulti(mp));
}

export function plotAreaM2(ring: LngLat[]): number {
  return ringArea(ring.map(project));
}

export function edgeLengthM(ring: LngLat[], i: number): number {
  const a = project(ring[i]!);
  const b = project(ring[(i + 1) % ring.length]!);
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

/** Area of (a − b) in m², i.e. how much of `a` lies outside `b`. */
export function areaOutside(a: MultiPolygonLngLat, b: MultiPolygonLngLat): number {
  const pa = projectMulti(a);
  const pb = projectMulti(b);
  if (pa.length === 0) return 0;
  if (pb.length === 0) return multiArea(pa);
  const diff = polyclip.difference(pa as polyclip.Geom, pb as polyclip.Geom) as unknown as MultiPoly;
  return multiArea(diff);
}

// ───────────────────────────── input builders ─────────────────────────────

const M_PER_DEG_LAT = 110_600; // close enough near 13.7° N for building synthetic rings
const mPerDegLng = (lat: number) => 111_320 * Math.cos((lat * Math.PI) / 180);

/** Axis-aligned rectangle: SW corner at (lng, lat), w metres east, h metres north. CCW: SW, SE, NE, NW. */
export function rectRing(lng: number, lat: number, wM: number, hM: number): LngLat[] {
  const dx = wM / mPerDegLng(lat);
  const dy = hM / M_PER_DEG_LAT;
  return [
    [lng, lat],
    [lng + dx, lat],
    [lng + dx, lat + dy],
    [lng, lat + dy],
  ];
}

/** Rectangle frontage convention for rectRing: edge 3 is the west edge (NW → SW). */
export const RECT_WEST_EDGE = 3;

export function frontage(
  edgeIndex: number,
  row: number | { min: number; max: number },
  source: InputSource = 'user_survey',
  extra: Partial<FrontageInput> = {},
): FrontageInput {
  const iv = typeof row === 'number' ? { min: row, max: row } : row;
  return {
    edgeIndex,
    roadName: 'Test road',
    isPublic: true,
    isPublicSource: 'user_survey',
    rowWidthM: iv,
    rowWidthSource: source,
    connector: {
      name: 'Connector',
      rowWidthM: { min: 30, max: 30 },
      source: 'official_list',
      continuousMinRowM: iv,
      continuousSource: source,
    },
    ...extra,
  };
}

export function input(
  ring: LngLat[],
  frontages: FrontageInput[],
  overrides: Partial<Omit<EngineInput, 'plot' | 'frontages'>> & { deedAreaM2?: number | null } = {},
): EngineInput {
  const { deedAreaM2 = null, ...rest } = overrides;
  return {
    plot: { ring, deedAreaM2 },
    frontages,
    buildingType: 'condominium',
    options: { enabledEnvelopeRules: { ...ALL_RULES_ON }, cornerMode: 'all_frontages' },
    ...rest,
  };
}

export function withRules(base: EngineInput, rules: Partial<Record<EnvelopeRuleId, boolean>>): EngineInput {
  return {
    ...base,
    options: { ...base.options, enabledEnvelopeRules: { ...base.options.enabledEnvelopeRules, ...rules } },
  };
}

// ───────────────────────────── result helpers ─────────────────────────────

export const VERIFIED_SOURCES: readonly InputSource[] = ['user_survey', 'official_list'];
export const UNVERIFIED_SOURCES: readonly InputSource[] = ['official_gis', 'osm_measured', 'estimated', 'default'];

/** Strength order: PASS strongest. */
const RANK: Record<Exclude<CheckStatus, 'NOT_APPLICABLE'>, number> = {
  PASS: 3,
  CONDITIONAL: 2,
  UNRESOLVED: 1,
  FAIL: 0,
};

/** Mirror of spec/rules-spec.ts overallVerdict (kept local so the test is independent of the spec import). */
export function expectedVerdict(checks: CheckResult[]): Exclude<CheckStatus, 'NOT_APPLICABLE'> {
  const s = checks.filter((c) => c.status !== 'NOT_APPLICABLE').map((c) => c.status);
  if (s.includes('FAIL')) return 'FAIL';
  if (s.includes('UNRESOLVED')) return 'UNRESOLVED';
  if (s.includes('CONDITIONAL')) return 'CONDITIONAL';
  return 'PASS';
}

export function verdictRank(v: Exclude<CheckStatus, 'NOT_APPLICABLE'>): number {
  return RANK[v];
}

/** Check ids are free strings in the frozen contract ('highrise_access' vs spec 'highrise_access_frontage'), so match by pattern. */
export const CHECK_PATTERNS = {
  access: /access/i,
  containment: /contain|envelope/i,
  far: /^far$|(^|_)far(_|$)/i,
  openSpace: /open_space|osr/i,
  zoneSplit: /zone_split|split|zoning_review|manual_review/i,
  parking: /parking/i,
  use: /use/i,
} as const;

export function findChecks(d: Design, re: RegExp): CheckResult[] {
  return d.checks.filter((c) => re.test(c.id));
}

export function findCheck(d: Design, re: RegExp): CheckResult | undefined {
  return findChecks(d, re)[0];
}

export function allChecks(r: EngineResult): CheckResult[] {
  return r.designs.flatMap((d) => d.checks);
}

/** Numbers appearing in a string, e.g. "W/10 = 1.10 m" → [10, 1.1]. Handles thousands separators. */
export function numbersIn(text: string): number[] {
  return [...text.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/(?<![\d.])-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

export function approx(a: number, b: number, tol: number): boolean {
  return Math.abs(a - b) <= tol;
}

/** Deep-freeze an input so the engine cannot mutate it. */
export function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.freeze(o);
    for (const v of Object.values(o as object)) deepFreeze(v);
  }
  return o;
}

/** Result without timings, for determinism comparisons. */
export function stripTimings(r: EngineResult): Omit<EngineResult, 'timingsMs'> {
  const { timingsMs: _t, ...rest } = r;
  return rest;
}
