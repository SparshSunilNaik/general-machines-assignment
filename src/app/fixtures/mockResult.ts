/**
 * DEV-ONLY FIXTURE. Produces a plausible EngineResult so the UI can be designed while the real engine
 * (src/engine, Agent 1) is being built. It is loaded lazily by engineClient.ts only when
 * `import.meta.env.DEV` and the worker reports "engine not implemented" (or fails to load), and is never
 * used again once the real engine has answered. Production builds never reach it.
 *
 * It is deliberately simple: convex per-edge insets in a local metric frame, rough design stacking.
 * Numbers are internally consistent (storeys sum to GFA) but are NOT the engine's numbers.
 */
import type {
  BuildingTypeId,
  CheckResult,
  CheckStatus,
  Citation,
  Design,
  DesignStorey,
  EngineInput,
  EngineResult,
  Envelope,
  EnvelopeRuleId,
  EnvelopeStorey,
  InputSource,
  LngLat,
  MultiPolygonLngLat,
  Regime,
  RuleConfidence,
  RuleDisplay,
  StoreyUse,
  ValidationIssue,
} from '../../contracts/engine';
import { toRaiNganWah } from '../lib/format';
import { measureRing } from '../lib/geo';

// ───────────────────────────── citations (from docs/RESEARCH.md) ─────────────────────────────

const PLAN_URL = 'http://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf';
const MR55_URL = 'https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf';
const MR33_URL = 'https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf';
const BMA_URL = 'https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf';
const EIA_URL = 'https://www.onep.go.th/wp-content/uploads/2024/11/eiathailand2567.pdf';

const PLAN = 'กฎกระทรวงให้ใช้บังคับผังเมืองรวมกรุงเทพมหานคร พ.ศ. 2556';
const PLAN_EN = 'Bangkok Comprehensive Plan B.E. 2556 (Ministerial Regulation)';
const MR55 = 'กฎกระทรวงฉบับที่ 55 (พ.ศ. 2543)';
const MR55_EN = 'Ministerial Regulation No. 55 (B.E. 2543)';
const MR33 = 'กฎกระทรวงฉบับที่ 33 (พ.ศ. 2535) แก้ไขโดยฉบับที่ 50 (พ.ศ. 2540)';
const MR33_EN = 'Ministerial Regulation No. 33 (B.E. 2535), as amended by No. 50 (B.E. 2540)';
const BMA = 'ข้อบัญญัติกรุงเทพมหานคร เรื่อง ควบคุมการก่อสร้างอาคาร พ.ศ. 2544';
const BMA_EN = 'Bangkok Building Control Ordinance B.E. 2544';

const C: Record<string, Citation> = {
  far: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 17 (1)',
    url: PLAN_URL,
    thai: 'มีอัตราส่วนพื้นที่อาคารรวมต่อพื้นที่ดินไม่เกิน ๘ : ๑',
    english: 'The ratio of total floor area to land area shall not exceed 8 : 1.',
    confidence: 'VERIFIED_PRIMARY',
  },
  osr: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 17 (2)',
    url: PLAN_URL,
    thai: 'มีอัตราส่วนของที่ว่างต่อพื้นที่อาคารรวมไม่น้อยกว่าร้อยละสี่ … และให้มีพื้นที่น้ำซึมผ่านได้เพื่อปลูกต้นไม้ไม่น้อยกว่าร้อยละห้าสิบของพื้นที่ว่าง',
    english: 'Open space of at least 4 % of total floor area, never below the building-control minimum, and at least 50 % of the open space permeable for planting.',
    confidence: 'VERIFIED_PRIMARY',
  },
  use: {
    instrument: PLAN,
    instrumentEn: PLAN_EN,
    clause: 'ข้อ 17 วรรคสอง; ข้อ 36; ข้อ 37',
    url: PLAN_URL,
    thai: 'ภายในระยะ ๕๐๐ เมตร จากบริเวณโดยรอบสถานีรถไฟฟ้าขนส่งมวลชน',
    english: 'Hotels over 80 rooms and offices over 10,000 m² need a public road with ROW ≥ 12 m, or a location within 500 m of a mass-transit station platform.',
    confidence: 'VERIFIED_PRIMARY',
  },
  setback: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 41 วรรคสอง (1)–(3)',
    url: MR55_URL,
    thai: '(๑) ถ้าถนนสาธารณะนั้นมีความกว้างน้อยกว่า ๑๐ เมตร ให้ร่นแนวอาคารห่างจากกึ่งกลางถนนสาธารณะอย่างน้อย ๖ เมตร (๒) … ตั้งแต่ ๑๐ เมตรขึ้นไป แต่ไม่เกิน ๒๐ เมตร ให้ร่นแนวอาคารห่างจากเขตถนนสาธารณะอย่างน้อย ๑ ใน ๑๐ ของความกว้างของถนนสาธารณะ (๓) … เกิน ๒๐ เมตรขึ้นไป … อย่างน้อย ๒ เมตร',
    english: 'Road < 10 m: set back 6 m from the road centreline. 10–20 m: W/10 from the road boundary. > 20 m: 2 m from the road boundary.',
    confidence: 'VERIFIED_PRIMARY',
  },
  plane: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 44',
    url: MR55_URL,
    thai: 'ความสูงของอาคารไม่ว่าจากจุดหนึ่งจุดใด ต้องไม่เกินสองเท่าของระยะราบ วัดจากจุดนั้นไปตั้งฉากกับแนวเขตด้านตรงข้ามของถนนสาธารณะที่อยู่ใกล้อาคารนั้นที่สุด',
    english: 'The height of a building at any point shall not exceed twice the horizontal distance from that point, measured perpendicularly, to the opposite boundary of the nearest public road.',
    confidence: 'VERIFIED_PRIMARY',
  },
  openings: {
    instrument: MR55,
    instrumentEn: MR55_EN,
    clause: 'ข้อ 50',
    url: MR55_URL,
    thai: '(1) อาคารที่มีความสูงไม่เกิน 9 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 2 เมตร (2) อาคารที่มีความสูงเกิน 9 เมตร แต่ไม่ถึง 23 เมตร … ไม่น้อยกว่า 3 เมตร',
    english: 'Walls with openings or balconies: at least 2 m from the boundary for buildings ≤ 9 m high, 3 m for buildings > 9 m and < 23 m.',
    confidence: 'VERIFIED_PRIMARY',
  },
  allRound: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 50–54',
    url: BMA_URL,
    thai: 'มิให้มีส่วนของอาคารล้ำเข้ามาในแนวร่นดังกล่าว ยกเว้นรั้วหรือกำแพงกั้นแนวเขตที่สูงไม่เกิน 2 เมตร',
    english: 'No part of the building may project into the setback, except a boundary fence or wall up to 2 m high. Open space of ≥ 1 m (≤ 15 m) or ≥ 2 m (> 15 m) all round.',
    confidence: 'VERIFIED_PRIMARY',
  },
  hr6m: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 4',
    url: MR33_URL,
    thai: 'ส่วนที่เป็นขอบเขตนอกสุดของอาคารสูงหรืออาคารขนาดใหญ่พิเศษ ไม่ว่าจะอยู่ในระดับเหนือพื้นดินหรือต่ำกว่าระดับพื้นดินต้องห่างจากเขตที่ดินของผู้อื่นหรือถนนสาธารณะไม่น้อยกว่า ๖.๐๐ เมตร',
    english: 'The outermost extent of a high-rise or extra-large building, above or below ground, shall be at least 6.00 m from other land and public roads.',
    confidence: 'VERIFIED_PRIMARY',
  },
  access: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 2',
    url: MR33_URL,
    thai: '…ต้องมีด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า ๑๒.๐๐ เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร ยาวต่อเนื่องกันโดยตลอดจนไปเชื่อมต่อกับถนนสาธารณะอื่นที่มีเขตทางกว้างไม่น้อยกว่า ๑๐.๐๐ เมตร',
    english: 'One side of the plot of at least 12.00 m must abut a public road with ROW ≥ 10.00 m that continues at that width until it joins another public road of ≥ 10.00 m (18.00 m if GFA > 30,000 m²).',
    confidence: 'VERIFIED_PRIMARY',
  },
  fireRoad: {
    instrument: MR33,
    instrumentEn: MR33_EN,
    clause: 'ข้อ 3',
    url: MR33_URL,
    thai: 'ต้องจัดให้มีถนนที่มีผิวการจราจรกว้างไม่น้อยกว่า ๖.๐๐ เมตร ที่ปราศจากสิ่งปกคลุมโดยรอบอาคาร เพื่อให้รถดับเพลิงสามารถเข้าออกได้โดยสะดวก',
    english: 'A paved, uncovered road at least 6.00 m wide around the building so that fire engines can enter and leave easily.',
    confidence: 'VERIFIED_PRIMARY',
  },
  openSpaceBc: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 52 (1)',
    url: BMA_URL,
    thai: 'อาคารอยู่อาศัย ต้องมีที่ว่างไม่น้อยกว่า 30 ใน 100 ส่วนของพื้นที่ที่ดิน',
    english: 'A residential building must have open space of at least 30 % of the land area (10 % for non-residential buildings).',
    confidence: 'VERIFIED_PRIMARY',
  },
  parking: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 84 (3), (16)',
    url: BMA_URL,
    thai: 'อาคารขนาดใหญ่ ให้มีที่จอดรถ 1 คันต่อพื้นที่อาคาร 120 ตารางเมตร หรือให้มีที่จอดรถตามจำนวนที่กำหนดของแต่ละประเภทของอาคาร … ให้ถือที่จอดรถจำนวนที่มากกว่าเป็นเกณฑ์บังคับ',
    english: 'A large building needs 1 space per 120 m² of floor area, or the sum required for each use, whichever is greater.',
    confidence: 'VERIFIED_PRIMARY',
  },
  eia: {
    instrument: 'ประกาศกระทรวงทรัพยากรธรรมชาติและสิ่งแวดล้อม (EIA) พ.ศ. 2561',
    instrumentEn: 'MoNRE Notification on projects requiring an EIA (2018), Annex 4',
    clause: 'บัญชีท้าย ลำดับที่ 31',
    url: EIA_URL,
    thai: 'อาคารอยู่อาศัยรวม … ตั้งแต่ ๘๐ ห้อง หรือพื้นที่ใช้สอยตั้งแต่ ๔,๐๐๐ ตารางเมตร',
    english: 'Condominiums of 80 units or more, or with usable area of 4,000 m² or more, require an Environmental Impact Assessment.',
    confidence: 'VERIFIED_PRIMARY',
  },
  gfa: {
    instrument: BMA,
    instrumentEn: BMA_EN,
    clause: 'ข้อ 5 (62)',
    url: BMA_URL,
    thai: 'พื้นที่ของพื้นของอาคารทุกชั้นที่บุคคลเข้าอยู่หรือเข้าใช้สอยได้ภายในขอบเขตด้านนอกของคาน … และหมายความรวมถึงเฉลียงหรือระเบียงด้วย',
    english: 'Floor area is the area of every storey people can occupy, to the outer edge of beams or walls, including verandas and balconies. Applying it to the plan’s FAR is our interpretation (D10).',
    confidence: 'INTERPRETATION',
  },
};

// ───────────────────────────── local geometry ─────────────────────────────

type P = [number, number];

function frame(ring: LngLat[]) {
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const lng0 = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const ky = 111_320;
  const kx = ky * Math.cos((lat0 * Math.PI) / 180);
  return {
    to: (p: LngLat): P => [(p[0] - lng0) * kx, (p[1] - lat0) * ky],
    from: (p: P): LngLat => [lng0 + p[0] / kx, lat0 + p[1] / ky],
  };
}

const signedArea = (pts: P[]) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % pts.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

/** Convex per-edge inset. d[i] applies to edge i (pts[i] → pts[i+1]). Returns null when it collapses. */
function inset(pts: P[], d: number[]): P[] | null {
  const n = pts.length;
  const lines = pts.map((p, i) => {
    const q = pts[(i + 1) % n]!;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const u: P = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const nrm: P = [-u[1], u[0]]; // inward for CCW
    const di = d[i] ?? 0;
    return { p: [p[0] + nrm[0] * di, p[1] + nrm[1] * di] as P, u };
  });
  const out: P[] = [];
  for (let i = 0; i < n; i++) {
    const a = lines[(i - 1 + n) % n]!;
    const b = lines[i]!;
    const den = a.u[0] * b.u[1] - a.u[1] * b.u[0];
    if (Math.abs(den) < 1e-9) out.push(b.p);
    else {
      const t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / den;
      out.push([a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t]);
    }
  }
  // Collapse check: every edge must keep its direction.
  for (let i = 0; i < n; i++) {
    const p = out[i]!;
    const q = out[(i + 1) % n]!;
    const u = lines[i]!.u;
    if ((q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1] <= 0.05) return null;
  }
  return signedArea(out) > 1 ? out : null;
}

function shrinkTo(pts: P[], targetArea: number): P[] {
  const a = Math.abs(signedArea(pts));
  if (a <= targetArea) return pts;
  const k = Math.sqrt(targetArea / a);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map((p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]);
}

function edgeLineDistance(pts: P[], edge: number, x: P): number {
  const p = pts[edge]!;
  const q = pts[(edge + 1) % pts.length]!;
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return Math.abs((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])) / len;
}

// ───────────────────────────── helpers ─────────────────────────────

const f0 = (n: number) => Math.round(n).toLocaleString('en-GB');
const f2 = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const verified = (s: InputSource) => s === 'user_survey' || s === 'official_list';

function status(args: { metWorst: boolean; metBest: boolean; decidable?: boolean; conf: RuleConfidence; inputs: InputSource[] }): CheckStatus {
  if (args.decidable === false) return 'UNRESOLVED';
  if (!args.metBest) return 'FAIL';
  if (!args.metWorst) return 'UNRESOLVED';
  return args.conf === 'VERIFIED_PRIMARY' && args.inputs.every(verified) ? 'PASS' : 'CONDITIONAL';
}

function verdictOf(checks: CheckResult[]): Design['verdict'] {
  const s = checks.filter((c) => c.status !== 'NOT_APPLICABLE').map((c) => c.status);
  if (s.includes('FAIL')) return 'FAIL';
  if (s.includes('UNRESOLVED')) return 'UNRESOLVED';
  if (s.includes('CONDITIONAL')) return 'CONDITIONAL';
  return 'PASS';
}

const roadSetback = (w: number) => (w < 10 ? 6 - w / 2 : w <= 20 ? w / 10 : 2);

const TYPE_DEFAULTS: Record<BuildingTypeId, { storey: number; eff: number; unit: number; residentialUse: StoreyUse }> = {
  condominium: { storey: 3.0, eff: 0.75, unit: 35, residentialUse: 'residential' },
  hotel: { storey: 3.2, eff: 0.7, unit: 32, residentialUse: 'hotel' },
  office: { storey: 3.8, eff: 0.8, unit: Number.NaN, residentialUse: 'office' },
};

// ───────────────────────────── main ─────────────────────────────

export function mockResult(input: EngineInput): EngineResult {
  const t0 = performance.now();
  const ring = input.plot.ring;
  const measured = measureRing(ring);
  const issues: ValidationIssue[] = [];

  if (!measured || ring.length < 3) {
    issues.push({ code: 'TOO_FEW_VERTICES', severity: 'error', message: 'A plot needs at least 3 vertices.' });
  } else if (measured.selfIntersects) {
    issues.push({
      code: 'SELF_INTERSECTION',
      severity: 'error',
      message: 'The plot outline crosses itself. Drag a vertex so that no two edges cross.',
      at: { edge: 0 },
    });
  } else if (measured.areaM2 < 50) {
    issues.push({ code: 'TOO_SMALL', severity: 'error', message: 'The plot is smaller than 50 m²; nothing can be built.' });
  }
  const rulesDisabled = (Object.entries(input.options.enabledEnvelopeRules) as [EnvelopeRuleId, boolean][])
    .filter(([, on]) => !on)
    .map(([id]) => id);

  const emptyTimings = { total: performance.now() - t0, envelope: 0, designs: 0, checks: 0 };
  if (issues.some((i) => i.severity === 'error') || !measured) {
    return {
      ok: false,
      issues,
      plot: null,
      zoning: null,
      rules: [],
      envelopes: null,
      designs: [],
      flags: { rulesDisabled, usesUnverifiedInputs: true },
      timingsMs: emptyTimings,
      engineVersion: 'fixture-dev',
    };
  }

  const n = ring.length;
  const fr = frame(ring);
  let pts = ring.map(fr.to);
  let ccwMap = (i: number) => i;
  if (signedArea(pts) < 0) {
    pts = pts.slice().reverse();
    // edge i (ring[i]→ring[i+1]) becomes reversed edge n-2-i (mod n)
    ccwMap = (i: number) => (((n - 2 - i) % n) + n) % n;
  }
  const toLL = (poly: P[] | null): MultiPolygonLngLat => (poly ? [[poly.map(fr.from)]] : []);

  const landDrawn = measured.areaM2;
  const deed = input.plot.deedAreaM2;
  const land = deed ?? landDrawn;
  const enabled = input.options.enabledEnvelopeRules;

  const validFrontages = input.frontages.filter((f) => f.edgeIndex >= 0 && f.edgeIndex < n);
  for (const f of input.frontages) {
    if (f.edgeIndex >= n)
      issues.push({ code: 'BAD_FRONTAGE_EDGE', severity: 'warning', message: `Frontage edge ${f.edgeIndex + 1} no longer exists on this plot.` });
  }
  if (validFrontages.length === 0)
    issues.push({
      code: 'NO_FRONTAGE',
      severity: 'warning',
      message: 'No edge is marked as road frontage. Road setback, the 2 : 1 plane and access cannot be evaluated.',
    });
  if (deed && Math.abs(deed - landDrawn) / deed > 0.03)
    issues.push({
      code: 'MISSING_INPUT',
      severity: 'warning',
      message: `Drawn area (${f0(landDrawn)} m²) differs from the deed (${f0(deed)} m²) by ${((Math.abs(deed - landDrawn) / deed) * 100).toFixed(1)} %. FAR uses the deed area.`,
    });

  const frontageCcw = new Map<number, (typeof validFrontages)[number]>();
  for (const f of validFrontages) frontageCcw.set(ccwMap(f.edgeIndex), f);
  const front = validFrontages[0] ?? null;
  const wMin = front ? Math.min(...validFrontages.map((f) => f.rowWidthM.min)) : 0;
  const wMax = front ? front.rowWidthM.max : 0;
  const setbackWorst = (f: (typeof validFrontages)[number]) => {
    const samples = [f.rowWidthM.min, f.rowWidthM.max, Math.min(Math.max(10, f.rowWidthM.min), f.rowWidthM.max), Math.max(Math.min(20, f.rowWidthM.max), f.rowWidthM.min)];
    if (f.rowWidthM.min < 10 && f.rowWidthM.max >= 10) samples.push(9.9999);
    return Math.max(...samples.map(roadSetback));
  };

  /** Per-edge distance for one rule at storey top h. */
  const ruleDist = (rule: EnvelopeRuleId, regime: Regime, h: number, i: number): number => {
    const f = frontageCcw.get(i);
    switch (rule) {
      case 'road_setback':
        return f ? setbackWorst(f) : 0;
      case 'height_plane_2to1':
        return f ? Math.max(0, h / 2 - f.rowWidthM.min) : 0;
      case 'boundary_openings':
        return regime === 'low_rise' && !f ? (h <= 9 ? 2 : 3) : 0;
      case 'bma_all_round_space':
        return h <= 15 ? 1 : 2;
      case 'highrise_6m':
        return regime === 'high_rise' ? 6 : 0;
      case 'water_setback':
        return 0;
    }
  };
  const ALL: EnvelopeRuleId[] = ['road_setback', 'height_plane_2to1', 'boundary_openings', 'bma_all_round_space', 'highrise_6m', 'water_setback'];
  const dists = (regime: Regime, h: number, only?: EnvelopeRuleId) =>
    pts.map((_, i) =>
      Math.max(0, ...(only ? [only] : ALL).filter((r) => enabled[r]).map((r) => ruleDist(r, regime, h, i))),
    );

  const tdef = TYPE_DEFAULTS[input.buildingType];
  const dp = input.options.designParams ?? {};
  const g = dp.groundStoreyHeightM ?? 4.5;
  const typ = dp.typicalStoreyHeightM ?? tdef.storey;
  const parapet = dp.parapetAndPlantM ?? 1.5;
  const eff = dp.netToGross ?? tdef.eff;
  const unitNet = dp.avgUnitNetM2 ?? tdef.unit;
  const stallM2 = dp.parkingGrossM2PerStall ?? 30;
  const balconyShare = dp.balconyShareOfResidentialGross ?? 0.08;
  const towerDepth = dp.towerMaxDepthM ?? 22;
  const permShare = dp.permeableShareOfOpenSpace ?? 0.5;

  const topOf = (k: number) => g + k * typ; // storey k (0 = ground) roof-slab height

  // ── envelopes ──
  const tEnv = performance.now();
  const buildEnvelope = (regime: Regime): Envelope => {
    const storeys: EnvelopeStorey[] = [];
    const cap = regime === 'low_rise' ? 23 : 150;
    for (let k = 0; k < 60; k++) {
      const zTop = topOf(k);
      if (regime === 'low_rise' && zTop >= 23 - 1e-6) break;
      if (zTop > cap) break;
      const poly = inset(pts, dists(regime, zTop));
      if (!poly) break;
      const a = Math.abs(signedArea(poly));
      if (a < 40) break;
      const removed: Partial<Record<EnvelopeRuleId, number>> = {};
      for (const r of ALL) {
        if (!enabled[r]) continue;
        const only = inset(pts, dists(regime, zTop, r));
        const rem = landDrawn - (only ? Math.abs(signedArea(only)) : 0);
        if (rem > 0.5) removed[r] = rem;
      }
      storeys.push({ index: k, zBottomM: k === 0 ? 0 : topOf(k - 1), zTopM: zTop, areaM2: a, geometry: toLL(poly), removedByRuleM2: removed });
    }
    const last = storeys[storeys.length - 1];
    const maxHeightM = regime === 'low_rise' ? Math.min(23, last?.zTopM ?? 0) : (last?.zTopM ?? 0);
    const ruleLayers = ALL.filter((r) => enabled[r])
      .map((r) => {
        const inner = inset(pts, dists(regime, g, r));
        const outerLL = pts.map(fr.from);
        const geometry: MultiPolygonLngLat = inner ? [[outerLL, inner.map(fr.from).reverse()]] : [[outerLL]];
        const areaM2 = landDrawn - (inner ? Math.abs(signedArea(inner)) : 0);
        return { ruleId: r, geometry, areaM2 };
      })
      .filter((l) => l.areaM2 > 0.5);
    return {
      regime,
      feasible: storeys.length > 0,
      ...(storeys.length ? {} : { infeasibleReason: 'The combined setbacks leave no buildable footprint on this plot.' }),
      storeys,
      maxHeightM,
      heightCapReason:
        regime === 'low_rise'
          ? `Low-rise regime: height to roof deck must stay below 23.00 m (MR33 ข้อ 1). ${storeys.length} storeys fit at ${f2(g)} m ground + ${f2(typ)} m typical.`
          : `Fixture display cap: the footprint is cut by the 2 : 1 plane from ${front ? front.roadName || 'the frontage road' : 'the road'} (narrowest ROW ${f2(wMin)} m) until it falls below 40 m² at ${f2(maxHeightM)} m.`,
      geometricCapacityM2: storeys.reduce((s, x) => s + x.areaM2, 0),
      ruleLayers,
    };
  };
  const envelopes = { low_rise: buildEnvelope('low_rise'), high_rise: buildEnvelope('high_rise') };
  const envMs = performance.now() - tEnv;

  const farLimit = 8;
  const farCapM2 = farLimit * land;
  const typeLabel = input.buildingType === 'condominium' ? 'units' : input.buildingType === 'hotel' ? 'keys' : '';
  const openSpaceRate = input.buildingType === 'office' ? 0.1 : 0.3;

  // ── designs ──
  const tDes = performance.now();
  const designs: Design[] = [];
  const unitsFrom = (resGross: number) => (Number.isFinite(unitNet) && unitNet > 0 ? Math.floor((resGross * (1 - balconyShare) * eff) / unitNet) : 0);
  const parkingReq = (gfa: number, units: number) => {
    if (input.buildingType === 'condominium') return Math.max(Math.ceil(gfa / 120), 0) || units;
    if (input.buildingType === 'hotel') return Math.max(Math.ceil(gfa / 120), units <= 30 ? 10 : 10 + Math.ceil((Math.min(units, 100) - 30) / 5) + Math.ceil(Math.max(0, units - 100) / 10));
    return Math.max(Math.ceil(gfa / 120), Math.ceil((gfa * 0.8) / 60));
  };

  const makeStorey = (index: number, poly: P[], use: StoreyUse, zB: number, zT: number): DesignStorey => {
    const slab = Math.abs(signedArea(poly));
    const res = use === 'residential' || use === 'hotel';
    const balcony = res ? slab * balconyShare : 0;
    return {
      index,
      zBottomM: zB,
      zTopM: zT,
      use,
      geometry: toLL(poly),
      grossM2: slab + balcony, // contract: grossM2 includes balconyM2
      balconyM2: balcony,
      countsTowardFar: true,
    };
  };

  // Design A — low-rise block
  {
    const env = envelopes.low_rise;
    const top = env.storeys[env.storeys.length - 1];
    if (!env.feasible || !top) {
      designs.push(infeasible('lowrise_block', 'Low-rise block', 'low_rise', env.infeasibleReason ?? 'No low-rise envelope.'));
    } else {
      const nAbove = env.storeys.length;
      const topPoly = inset(pts, dists('low_rise', top.zTopM + parapet))!;
      // basement count by parking fixed point
      let fp = Math.min(Math.abs(signedArea(topPoly ?? [])), land * (1 - openSpaceRate));
      let nBase = 1;
      for (let it = 0; it < 6; it++) {
        const total = nAbove + nBase;
        fp = Math.min(fp, 9_900 / (total + (nAbove - 1) * balconyShare), farCapM2 / (total + (nAbove - 1) * balconyShare));
        const res = fp * (nAbove - 1);
        const req = parkingReq(fp * total, unitsFrom(res));
        const need = Math.ceil((req * stallM2) / fp);
        if (need === nBase) break;
        nBase = Math.max(1, Math.min(4, need));
      }
      const poly = shrinkTo(topPoly ?? pts, fp);
      const basePoly = shrinkTo(inset(pts, pts.map(() => 1)) ?? pts, fp);
      const storeys: DesignStorey[] = [];
      for (let b = nBase; b >= 1; b--) storeys.push(makeStorey(-b, basePoly, 'parking', -3.2 * b, -3.2 * (b - 1)));
      for (let k = 0; k < nAbove; k++) storeys.push(makeStorey(k, poly, k === 0 ? 'lobby_amenity' : tdef.residentialUse, k === 0 ? 0 : topOf(k - 1), topOf(k)));
      designs.push(finishDesign('lowrise_block', 'Low-rise block', `${nAbove} storeys under 23 m, ${nBase} basement parking level${nBase > 1 ? 's' : ''}; stays outside the high-rise rules.`, 'low_rise', storeys));
    }
  }

  // Design B — podium + tower
  {
    const env = envelopes.high_rise;
    if (!env.feasible || !front) {
      designs.push(
        infeasible(
          'podium_tower',
          'Podium + tower',
          'high_rise',
          !front ? 'No public-road frontage is marked, so the high-rise access test (MR33 ข้อ 2) cannot be met and the 2 : 1 plane has no reference road.' : (env.infeasibleReason ?? 'No high-rise envelope.'),
        ),
      );
    } else {
      const fe = ccwMap(front.edgeIndex);
      const depth = Math.max(...pts.map((p) => edgeLineDistance(pts, fe, p)));
      const towerFront = Math.max(6, depth - 6 - towerDepth);
      const d = pts.map((_, i) => (i === fe ? towerFront : 6));
      const towerPoly = inset(pts, d);
      const basePoly = inset(pts, pts.map(() => 6));
      if (!towerPoly || !basePoly) {
        designs.push(infeasible('podium_tower', 'Podium + tower', 'high_rise', 'After the 6 m high-rise distance the plot is too narrow for a tower floorplate.'));
      } else {
        const tf = Math.abs(signedArea(towerPoly));
        const bf = Math.abs(signedArea(basePoly));
        // Max height from the 2:1 plane at the tower front.
        const hTopMax = 2 * (towerFront + wMin);
        let nAbove = 1;
        while (topOf(nAbove) + parapet <= hTopMax && nAbove < 60) nAbove++;
        let nBase = 2;
        for (let it = 0; it < 8; it++) {
          // cap storeys so GFA ≤ FAR × land
          while (nAbove > 2 && nAbove * tf + (nAbove - 1) * tf * balconyShare + nBase * bf > farCapM2) nAbove--;
          const res = tf * (nAbove - 1);
          const req = parkingReq(nAbove * tf + nBase * bf, unitsFrom(res));
          const need = Math.max(1, Math.min(5, Math.ceil((req * stallM2) / bf)));
          if (need === nBase) break;
          nBase = need;
        }
        const storeys: DesignStorey[] = [];
        for (let b = nBase; b >= 1; b--) storeys.push(makeStorey(-b, basePoly, 'parking', -3.2 * b, -3.2 * (b - 1)));
        for (let k = 0; k < nAbove; k++) storeys.push(makeStorey(k, towerPoly, k === 0 ? 'lobby_amenity' : tdef.residentialUse, k === 0 ? 0 : topOf(k - 1), topOf(k)));
        designs.push(
          finishDesign(
            'podium_tower',
            'Tower + basement',
            `${nAbove}-storey tower set back ${f2(towerFront)} m from ${front.roadName ? front.roadName.split(' (')[0] : 'the road'}; ${nBase} basement parking levels.`,
            'high_rise',
            storeys,
          ),
        );
      }
    }
  }

  // Design C — full-FAR slab (honest about infeasibility)
  {
    const env = envelopes.high_rise;
    const needFloor = farCapM2 / Math.max(1, env.storeys.length);
    const short = env.storeys.find((s) => s.areaM2 * 0.7 < needFloor);
    designs.push(
      infeasible(
        'fullfar_slab',
        'Full-FAR slab',
        'high_rise',
        short
          ? `Reaching FAR ${f2(farLimit)} (${f0(farCapM2)} m²) needs about ${f0(needFloor)} m² per storey across the envelope, but after 30 % open space the envelope allows only ${f0(short.areaM2 * 0.7)} m² from storey ${short.index + 1} (${f2(short.zTopM)} m) upward.`
          : 'Not attempted for this plot.',
      ),
    );
  }
  const desMs = performance.now() - tDes;

  function infeasible(id: string, name: string, regime: Regime, reason: string): Design {
    return {
      id,
      name,
      summary: reason,
      regime,
      feasible: false,
      infeasibleReason: reason,
      storeys: [],
      metrics: {
        gfaM2: 0,
        farAchieved: 0,
        farLimit,
        heightClassM: 0,
        heightTopM: 0,
        storeysAbove: 0,
        storeysBelow: 0,
        footprintM2: 0,
        openSpaceM2: 0,
        openSpaceRequiredM2: 0,
        permeableM2: 0,
        permeableRequiredM2: 0,
        fireRoadPavedM2: 0,
        units: 0,
        parkingRequired: 0,
        parkingProvided: 0,
        isHighRise: regime === 'high_rise',
        isExtraLarge: false,
      },
      checks: [],
      verdict: 'FAIL',
      assumptions: [],
    };
  }

  function finishDesign(id: string, name: string, summary: string, regime: Regime, storeys: DesignStorey[]): Design {
    const gfa = storeys.filter((x) => x.countsTowardFar).reduce((s, x) => s + x.grossM2, 0);
    const above = storeys.filter((s) => s.index >= 0);
    const below = storeys.filter((s) => s.index < 0);
    const topSt = above[above.length - 1]!;
    const hClass = topSt.zTopM;
    const hTop = hClass + parapet;
    const ground = above[0]!;
    const footprint = ground.grossM2 - ground.balconyM2;
    const resGross = storeys.filter((s) => s.use === 'residential' || s.use === 'hotel').reduce((a, s) => a + s.grossM2 - s.balconyM2, 0);
    const units = unitsFrom(resGross);
    const parkingProvided = Math.floor(below.reduce((a, s) => a + s.grossM2, 0) / stallM2);
    const parkingRequired = parkingReq(gfa, units);
    const openSpace = Math.max(0, landDrawn - footprint);
    const isHighRise = hClass >= 23 - 1e-6 || gfa >= 10_000 - 1e-6;
    const fireRoad = isHighRise ? Math.min(openSpace, 6 * Math.sqrt(footprint) * 4 + 144) : 0;
    const permeable = Math.max(0, Math.min(openSpace * permShare, openSpace - fireRoad));
    const osReq = Math.max(0.04 * gfa, openSpaceRate * land);
    const permReq = 0.5 * openSpace;
    const farAchieved = gfa / land;
    const rowSrc = front?.rowWidthSource ?? 'default';
    const landSrc: InputSource = deed ? 'user_survey' : 'estimated';

    const checks: CheckResult[] = [];
    const add = (c: CheckResult) => checks.push(c);

    add({
      id: 'use_permitted',
      title: input.buildingType === 'condominium' ? 'Use permitted in ย.10 (condominium)' : `Use permitted in ย.10 (${input.buildingType})`,
      status: 'CONDITIONAL',
      required:
        input.buildingType === 'condominium'
          ? 'Condominium: no size or road-width condition in ย.10'
          : input.buildingType === 'hotel'
            ? '> 80 rooms: ROW ≥ 12 m route (ข้อ 36) or ≤ 500 m from a station platform (ข้อ 37)'
            : '> 10,000 m²: ROW ≥ 12 m route (ข้อ 36) or ≤ 500 m from a station platform (ข้อ 37)',
      provided:
        input.buildingType === 'condominium'
          ? 'Zone ย.10-7 (BMA GIS)'
          : `ROW ${f2(wMin)}–${f2(wMax)} m; farthest point ≈ 490 m from BTS Phrom Phong platform`,
      reasons:
        input.buildingType === 'condominium'
          ? ['Zone taken from the BMA GIS reference copy of the legal map; the Gazette map prevails.']
          : [
              `The ROW route fails or is unresolved (${f2(wMin)}–${f2(wMax)} m against 12 m), so the station route is relied on.`,
              'Station distance uses OSM platform geometry and the plot’s farthest point (D18): about 10 m of margin.',
            ],
      ruleConfidence: input.buildingType === 'condominium' ? 'VERIFIED_PRIMARY' : 'INTERPRETATION',
      inputsUsed: [
        { name: 'Zone', source: 'official_gis' },
        ...(input.buildingType === 'condominium' ? [] : [{ name: 'Station platform', source: 'osm_measured' as InputSource }]),
      ],
      citations: [C.use!],
    });

    add({
      id: 'far',
      title: 'Floor area ratio',
      status: status({ metWorst: gfa <= farCapM2 + 1e-6, metBest: gfa <= farCapM2 + 1e-6, conf: 'VERIFIED_PRIMARY', inputs: [landSrc, 'official_gis'] }),
      required: `≤ ${f2(farLimit)} × ${f0(land)} m² = ${f0(farCapM2)} m²`,
      provided: `${f0(gfa)} m² (FAR ${f2(farAchieved)})`,
      reasons: [
        ...(deed ? [] : ['Land area is the drawn polygon (±8.5 m imagery accuracy), not the deed. Enter the deed area to firm this up.']),
        'FAR limit from the BMA GIS reference copy of the zoning map.',
        'Floor area counts balconies, parking and basements (BMA ข้อ 5(62)) — an interpretation for the plan’s FAR (D10).',
      ],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [
        { name: 'Land area', source: landSrc },
        { name: 'Zone FAR', source: 'official_gis' },
      ],
      citations: [C.far!, C.gfa!],
    });

    add({
      id: 'open_space',
      title: 'Open space (OSR and building control)',
      status: status({ metWorst: openSpace >= osReq, metBest: openSpace >= osReq, conf: 'VERIFIED_PRIMARY', inputs: [landSrc] }),
      required: `max(4 % × GFA = ${f0(0.04 * gfa)}, ${Math.round(openSpaceRate * 100)} % × land = ${f0(openSpaceRate * land)}) = ${f0(osReq)} m²`,
      provided: `${f0(openSpace)} m² uncovered`,
      reasons: deed ? [] : ['Land area is drawn, not from the deed.'],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [{ name: 'Land area', source: landSrc }],
      citations: [C.osr!, C.openSpaceBc!],
    });

    add({
      id: 'permeable',
      title: 'Permeable planted area',
      status: status({ metWorst: permeable >= permReq - 0.5, metBest: permeable >= permReq - 0.5, conf: 'VERIFIED_PRIMARY', inputs: ['default'] }),
      required: `≥ 50 % of open space = ${f0(permReq)} m²`,
      provided: `${f0(permeable)} m²${fireRoad > 0 ? ` (after ${f0(fireRoad)} m² paved fire road)` : ''}`,
      reasons: [
        `Permeable share of open space is a design assumption (${Math.round(permShare * 100)} %), not a drawn landscape plan.`,
        ...(fireRoad > 0 ? ['The 6 m fire road must be paved, so it cannot count as permeable (D26).'] : []),
      ],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [{ name: 'Permeable share', source: 'default' }],
      citations: [C.osr!],
    });

    add({
      id: 'envelope_containment',
      title: 'Inside the allowed envelope',
      status: status({ metWorst: true, metBest: true, conf: 'VERIFIED_PRIMARY', inputs: [rowSrc] }),
      required: 'Every storey within the allowed footprint at its height',
      provided: `${above.length} of ${above.length} storeys contained`,
      reasons: verified(rowSrc) ? [] : [`Road width is ${rowSrc === 'official_gis' ? 'indicative BMA GIS (±1.5 m)' : 'not verified'}; the envelope uses each rule’s worst case.`],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [{ name: 'Road ROW', source: rowSrc }],
      citations: [C.setback!, C.plane!],
    });

    if (isHighRise) {
      const need = gfa > 30_000 ? 18 : 10;
      const frontLen = front ? (measured!.edges[front.edgeIndex]?.lengthM ?? 0) : 0;
      const metBest = !!front && front.isPublic && frontLen >= 12 && wMax >= need && (front.connector?.continuousMinRowM.max ?? 0) >= need;
      const metWorst = !!front && front.isPublic && frontLen >= 12 && wMin >= need && (front.connector?.continuousMinRowM.min ?? 0) >= need;
      add({
        id: 'highrise_access',
        title: 'High-rise access route',
        status: status({ metWorst, metBest, decidable: !!front?.connector || !front, conf: 'VERIFIED_PRIMARY', inputs: [rowSrc, front?.connector?.continuousSource ?? 'default'] }),
        required: `≥ 12.00 m frontage on a public road with ROW ≥ ${f2(need)} m, continuous to another ≥ ${f2(need)} m public road`,
        provided: front
          ? `${f2(frontLen)} m on ${front.roadName.split(' (')[0] || 'road'}, ROW ${f2(wMin)}–${f2(wMax)} m; connector ${front.connector?.name.split(' (')[0] ?? '—'}`
          : 'No frontage marked',
        reasons:
          metWorst && metBest
            ? []
            : [`The ROW range ${f2(wMin)}–${f2(wMax)} m straddles the ${f2(need)} m threshold: a surveyed width would resolve this.`, 'Continuity along the soi to Sukhumvit uses the same unverified width.'],
        ruleConfidence: 'VERIFIED_PRIMARY',
        inputsUsed: [
          { name: 'Frontage ROW', source: rowSrc },
          { name: 'Route continuity', source: front?.connector?.continuousSource ?? 'default' },
          { name: 'Connector road', source: front?.connector?.source ?? 'default' },
        ],
        citations: [C.access!],
      });
      add({
        id: 'fire_road',
        title: '6 m fire road around the building',
        status: 'UNRESOLVED',
        required: 'Paved, uncovered road ≥ 6.00 m wide around the building',
        provided: `${f0(fireRoad)} m² paved ring inside the 6 m band`,
        reasons: ['Whether the ring must be complete, and how it meets the frontage, is not settled in the text; the tool cannot draw a fire-access plan.'],
        ruleConfidence: 'INTERPRETATION',
        inputsUsed: [],
        citations: [C.fireRoad!],
      });
    } else {
      add({
        id: 'highrise_access',
        title: 'High-rise access route',
        status: 'NOT_APPLICABLE',
        required: 'Applies at H ≥ 23 m or GFA ≥ 10,000 m²',
        provided: `H ${f2(hClass)} m, GFA ${f0(gfa)} m²`,
        reasons: [],
        ruleConfidence: 'VERIFIED_PRIMARY',
        inputsUsed: [],
        citations: [C.access!],
      });
    }

    add({
      id: 'parking',
      title: 'Parking spaces',
      status: status({ metWorst: parkingProvided >= parkingRequired, metBest: parkingProvided >= parkingRequired, conf: 'VERIFIED_PRIMARY', inputs: ['default'] }),
      required: `${f0(parkingRequired)} spaces (max of 1 per 120 m² and per-use rate)`,
      provided: `${f0(parkingProvided)} spaces at ${f0(stallM2)} m² per stall`,
      reasons: ['Stall count is derived from parking floor area at an assumed gross area per stall, not a drawn layout.', 'Whether the 120 m² basis includes parking floors is unresolved; parking is included here.'],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [{ name: 'Gross m² per stall', source: 'default' }],
      citations: [C.parking!],
    });

    const eiaTriggered = input.buildingType === 'office' ? hClass >= 23 || gfa >= 10_000 : units >= 80 || gfa * eff >= 4_000;
    add({
      id: 'eia',
      title: 'Environmental impact assessment',
      status: eiaTriggered ? 'CONDITIONAL' : 'NOT_APPLICABLE',
      required: input.buildingType === 'office' ? '≥ 23 m or ≥ 10,000 m² → EIA' : `≥ 80 ${typeLabel} or ≥ 4,000 m² usable → EIA`,
      provided: eiaTriggered ? `EIA required (${units ? `${f0(units)} ${typeLabel}, ` : ''}${f0(gfa * eff)} m² usable)` : 'Below thresholds',
      reasons: eiaTriggered ? ['Not a failure: an approved EIA report is needed before the building permit.'] : [],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [],
      citations: [C.eia!],
    });

    add({
      id: 'highrise_classification',
      title: 'High-rise / extra-large classification',
      status: 'PASS',
      required: 'High-rise at H ≥ 23.00 m (to roof deck); extra-large at GFA ≥ 10,000 m²',
      provided: `H ${f2(hClass)} m, GFA ${f0(gfa)} m² → ${isHighRise ? 'high-rise rules apply' : 'outside the high-rise rules'}`,
      reasons: [],
      ruleConfidence: 'VERIFIED_PRIMARY',
      inputsUsed: [],
      citations: [C.hr6m!],
    });
    if (rulesDisabled.length)
      add({
        id: 'rules_disabled',
        title: 'All envelope rules applied',
        status: 'UNRESOLVED',
        required: 'Every envelope rule on',
        provided: `${rulesDisabled.length} disabled (what-if)`,
        reasons: ['A rule was switched off: this design is illustrative only and cannot pass.'],
        ruleConfidence: 'VERIFIED_PRIMARY',
        inputsUsed: [],
        citations: [],
      });
    const verdict = verdictOf(checks);
    return {
      id,
      name,
      summary,
      regime,
      feasible: true,
      storeys,
      metrics: {
        gfaM2: gfa,
        farAchieved,
        farLimit,
        heightClassM: hClass,
        heightTopM: hTop,
        storeysAbove: above.length,
        storeysBelow: below.length,
        footprintM2: footprint,
        openSpaceM2: openSpace,
        openSpaceRequiredM2: osReq,
        permeableM2: permeable,
        permeableRequiredM2: permReq,
        fireRoadPavedM2: fireRoad,
        units,
        parkingRequired,
        parkingProvided,
        isHighRise,
        isExtraLarge: gfa >= 10_000,
      },
      checks,
      verdict: rulesDisabled.length && verdict === 'PASS' ? 'CONDITIONAL' : verdict,
      assumptions: [
        `Storey heights: ground ${f2(g)} m, typical ${f2(typ)} m; parapet and plant ${f2(parapet)} m above the roof deck.`,
        ...(Number.isFinite(unitNet) ? [`Average ${input.buildingType === 'hotel' ? 'key' : 'unit'} ${f0(unitNet)} m² net at ${Math.round(eff * 100)} % net-to-gross.`] : []),
        `Balconies ${Math.round(balconyShare * 100)} % of residential gross, counted in GFA.`,
        `Parking ${f0(stallM2)} m² gross per stall (stall, aisle and ramps).`,
      ],
    };
  }

  // ── rules panel ──
  const sb = front ? setbackWorst(front) : null;
  const rules: RuleDisplay[] = [
    {
      id: 'Z_far',
      group: 'zoning',
      title: 'Floor area ratio (FAR)',
      valueText: `≤ 8 : 1 → ${f0(farCapM2)} m² on ${f0(land)} m² (${deed ? 'deed' : 'drawn'} area)`,
      numeric: { value: farCapM2, unit: 'm²' },
      appliesTo: 'both',
      citations: [C.far!],
      assumptions: deed ? [] : ['Uses the drawn area until a deed area is entered.'],
    },
    {
      id: 'Z_osr',
      group: 'zoning',
      title: 'Open space ratio (OSR)',
      valueText: `≥ 4 % of total floor area; at full FAR that is ${f0(0.04 * farCapM2)} m² (${((0.04 * farCapM2 * 100) / land).toFixed(0)} % of the land)`,
      appliesTo: 'both',
      citations: [C.osr!],
      assumptions: [],
    },
    {
      id: 'Z_use',
      group: 'zoning',
      title: 'Use permission',
      valueText:
        input.buildingType === 'condominium'
          ? 'Condominium permitted with no size or road-width condition in ย.10.'
          : input.buildingType === 'hotel'
            ? 'Hotel > 80 rooms needs a ≥ 12 m ROW route or ≤ 500 m from a station platform.'
            : 'Office > 10,000 m² needs a ≥ 12 m ROW route or ≤ 500 m from a station platform.',
      appliesTo: 'both',
      citations: [C.use!],
      assumptions: [],
    },
    {
      id: 'G1_road_setback',
      group: 'envelope',
      title: 'Road setback',
      valueText: front && sb != null ? `${f2(sb)} m from the ROW edge (${front.roadName.split(' (')[0] || 'road'}, ROW ${f2(wMin)}–${f2(wMax)} m → worst case)` : 'No frontage marked.',
      ...(sb != null ? { numeric: { value: sb, unit: 'm' } } : {}),
      appliesTo: 'both',
      citations: [C.setback!],
      assumptions: ['The plot edge is taken as the road ROW boundary (D13).'],
    },
    {
      id: 'G3_plane',
      group: 'envelope',
      title: '2 : 1 height plane',
      valueText: front ? `H ≤ 2 × (d + ${f2(wMin)} m): a ${f2(2 * wMin)} m wall at the frontage, rising 2 m per metre of setback` : 'No frontage marked.',
      appliesTo: 'both',
      citations: [C.plane!],
      assumptions: ['Uses the narrowest width in the range (worst case for this rule, D5).', 'Height measured to the highest part (H_top, D23).'],
    },
    {
      id: 'G4_openings',
      group: 'envelope',
      title: 'Openings to boundary',
      valueText: '2.00 m (≤ 9 m) / 3.00 m (9–23 m) from side and rear boundaries',
      appliesTo: ['low_rise'],
      citations: [C.openings!],
      assumptions: ['Assumes windows or balconies on every side (A6).'],
    },
    {
      id: 'G5_all_round',
      group: 'envelope',
      title: 'All-round open space',
      valueText: '1.00 m (≤ 15 m) / 2.00 m (> 15 m) on every side',
      appliesTo: 'both',
      citations: [C.allRound!],
      assumptions: [],
    },
    {
      id: 'G6_hr6m',
      group: 'envelope',
      title: 'High-rise 6 m distance',
      valueText: '6.00 m from every boundary and road, basements included',
      numeric: { value: 6, unit: 'm' },
      appliesTo: ['high_rise'],
      citations: [C.hr6m!],
      assumptions: [],
    },
    {
      id: 'C_open_space',
      group: 'capacity',
      title: 'Building-control open space',
      valueText: `${Math.round(openSpaceRate * 100)} % of land = ${f0(openSpaceRate * land)} m²${input.buildingType === 'hotel' ? ' (hotel evaluated at the residential 30 % rate, D19)' : ''}`,
      appliesTo: 'both',
      citations: [C.openSpaceBc!],
      assumptions: [],
    },
    {
      id: 'A_access',
      group: 'access',
      title: 'High-rise access route',
      valueText: front
        ? `Needs ≥ 12 m frontage on ROW ≥ 10 m continuing to another ≥ 10 m road. Here: ROW ${f2(wMin)}–${f2(wMax)} m to ${front.connector?.name.split(' (')[0] ?? '—'}`
        : 'No frontage marked.',
      appliesTo: ['high_rise'],
      citations: [C.access!],
      assumptions: [],
    },
    {
      id: 'A_fire_road',
      group: 'access',
      title: '6 m fire road',
      valueText: 'Paved, uncovered ≥ 6.00 m road around a high-rise building',
      appliesTo: ['high_rise'],
      citations: [C.fireRoad!],
      assumptions: ['Modelled as a paved ring inside the 6 m band (D26).'],
    },
    {
      id: 'P_parking',
      group: 'parking',
      title: 'Parking',
      valueText: input.buildingType === 'office' ? '1 per 60 m² office area; large building: ≥ 1 per 120 m²' : input.buildingType === 'hotel' ? '10 for the first 30 rooms, 1 per 5 up to 100, then 1 per 10; large building: ≥ 1 per 120 m²' : '1 per unit ≥ 60 m²; large building: ≥ 1 per 120 m² of floor area',
      appliesTo: 'both',
      citations: [C.parking!],
      assumptions: [],
    },
    {
      id: 'E_eia',
      group: 'environment',
      title: 'EIA threshold',
      valueText: input.buildingType === 'office' ? '≥ 23 m or ≥ 10,000 m²' : `≥ 80 ${typeLabel} or ≥ 4,000 m² usable area`,
      appliesTo: 'both',
      citations: [C.eia!],
      assumptions: [],
    },
  ];

  const total = performance.now() - t0;
  return {
    ok: true,
    issues,
    plot: {
      areaDrawnM2: landDrawn,
      areaForFarM2: land,
      areaForFarSource: deed ? 'deed' : 'drawn',
      perimeterM: measured.perimeterM,
      edges: measured.edges,
      raiNganWah: toRaiNganWah(land),
    },
    zoning: {
      parts: [{ zone: 'ย.10', subzone: 'ย.10-7', far: 8, osrPct: 4, areaM2: landDrawn, share: 1 }],
      primary: { zone: 'ย.10', subzone: 'ย.10-7', far: 8, osrPct: 4, areaM2: landDrawn, share: 1 },
      requiresManualReview: false,
      reviewReasons: [],
      supported: true,
      disclaimer: 'Zone from the BMA GIS reference copy (queried 2 Dec 2026). The Gazette map and annex text prevail.',
    },
    rules,
    envelopes,
    designs,
    flags: {
      rulesDisabled,
      usesUnverifiedInputs: validFrontages.some((f) => !verified(f.rowWidthSource)) || !deed,
    },
    timingsMs: { total, envelope: envMs, designs: desMs, checks: Math.max(0, total - envMs - desMs) },
    engineVersion: 'fixture-dev',
  };
}
