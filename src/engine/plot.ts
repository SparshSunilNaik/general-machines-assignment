/**
 * Plot preparation: projection to local UTM metres, cleaning, orientation, validation, summary.
 */
import type { EngineInput, FrontageInput, LngLat, PlotSummary, ValidationIssue } from '../contracts/engine';
import { Projector } from './geo/project';
import type { Pt, Ring } from './geo/types';
import { cross, dist, ringPerimeter, ringSignedArea, segmentsIntersect } from './geo/polygon';
import { THAI_AREA_UNITS } from './rules/defaults';

export const MIN_PLOT_AREA_M2 = 50;
export const MAX_PLOT_AREA_M2 = 200_000;
/** Vertices closer than this (after projection) are duplicates. */
export const DUPLICATE_TOL_M = 0.01;

export interface PlotEdge {
  /** Index of the edge in the user's ring (ring[i] → ring[i+1]). */
  orig: number;
  /** Endpoints in the engine's CCW orientation (interior on the left). */
  a: Pt;
  b: Pt;
  lengthM: number;
  /** Outward unit normal. */
  outward: Pt;
}

export interface PlotModel {
  proj: Projector;
  /** CCW, open, de-duplicated, local metres. */
  ring: Ring;
  /** edges[i] joins ring[i] → ring[i+1]. */
  edges: PlotEdge[];
  areaM2: number;
  perimeterM: number;
  /** Lookup from user edge index → engine edge (undefined if the user edge was degenerate). */
  edgeByOrig: Map<number, PlotEdge>;
  /** Number of vertices in the user's ring. */
  nOrig: number;
}

export interface PreparedPlot {
  model: PlotModel | null;
  issues: ValidationIssue[];
}

function isFiniteLngLat(p: LngLat | undefined): p is LngLat {
  return !!p && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
}

export function preparePlot(input: EngineInput): PreparedPlot {
  const issues: ValidationIssue[] = [];
  const raw = input.plot.ring ?? [];
  if (raw.length < 3) {
    issues.push({ code: 'TOO_FEW_VERTICES', severity: 'error', message: `The plot needs at least 3 vertices (got ${raw.length}).` });
    return { model: null, issues };
  }
  for (let i = 0; i < raw.length; i++) {
    if (!isFiniteLngLat(raw[i])) {
      issues.push({ code: 'MISSING_INPUT', severity: 'error', message: `Vertex ${i + 1} is not a valid [lng, lat] coordinate.`, at: { vertex: i } });
      return { model: null, issues };
    }
  }
  const proj = Projector.fromLngLat(raw[0]!);
  const local = raw.map((p) => proj.toLocal(p));
  const n = local.length;

  // Keep the last vertex of every run of (cyclically) consecutive duplicates; the kept vertex i
  // then starts the user's edge i (ring[i] → ring[i+1]), which is non-degenerate.
  const keptIdx: number[] = [];
  for (let i = 0; i < n; i++) {
    if (dist(local[i]!, local[(i + 1) % n]!) > DUPLICATE_TOL_M) keptIdx.push(i);
    else
      issues.push({
        code: 'DUPLICATE_VERTEX',
        severity: 'warning',
        message: `Vertex ${((i + 1) % n) + 1} duplicates vertex ${i + 1}; the zero-length edge ${i + 1} was removed.`,
        at: { vertex: (i + 1) % n, edge: i },
      });
  }
  if (keptIdx.length < 3) {
    issues.push({ code: 'TOO_FEW_VERTICES', severity: 'error', message: 'Fewer than 3 distinct vertices remain after removing duplicates.' });
    return { model: null, issues };
  }
  let ring: Ring = keptIdx.map((i) => local[i]!);
  let origOfEdge = keptIdx.slice(); // edge j: ring[j] → ring[j+1] is user edge keptIdx[j]

  const signed = ringSignedArea(ring);
  const area = Math.abs(signed);
  if (signed < 0) {
    const m = ring.length;
    ring = ring.slice().reverse();
    // new edge j: ring'[j] → ring'[j+1] = old ring[m−1−j] → old ring[m−2−j] = old edge (m−2−j) reversed
    origOfEdge = ring.map((_, j) => keptIdx[(m - 2 - j + m) % m]!);
  }

  // Self-intersection: any two non-adjacent edges touching, or adjacent edges folding back.
  const m = ring.length;
  const reported = new Set<string>();
  for (let i = 0; i < m; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % m]!;
    for (let j = i + 1; j < m; j++) {
      const adjacent = j === i + 1 || (i === 0 && j === m - 1);
      const c = ring[j]!;
      const d = ring[(j + 1) % m]!;
      let hit = false;
      if (adjacent) {
        // shared vertex; overlapping only if collinear and folding back
        const shared = j === i + 1 ? b : a;
        const p = j === i + 1 ? a : b;
        const q = j === i + 1 ? d : c;
        const cr = cross(shared, p, q);
        const dot = (p[0] - shared[0]) * (q[0] - shared[0]) + (p[1] - shared[1]) * (q[1] - shared[1]);
        hit = Math.abs(cr) <= 1e-9 * Math.max(1, dist(shared, p) * dist(shared, q)) && dot > 0;
      } else {
        hit = segmentsIntersect(a, b, c, d, 1e-9);
      }
      if (hit) {
        const ei = origOfEdge[i]!;
        const ej = origOfEdge[j]!;
        const key = `${Math.min(ei, ej)}-${Math.max(ei, ej)}`;
        if (!reported.has(key)) {
          reported.add(key);
          issues.push({
            code: 'SELF_INTERSECTION',
            severity: 'error',
            message: `Plot edges ${ei + 1} and ${ej + 1} cross or overlap. Drag a vertex to untangle the outline.`,
            at: { edge: ei },
          });
        }
      }
    }
  }
  if (reported.size > 0) return { model: null, issues };

  if (area < 0.01) {
    issues.push({ code: 'ZERO_AREA', severity: 'error', message: 'The plot has zero area.' });
    return { model: null, issues };
  }
  if (area < MIN_PLOT_AREA_M2) {
    issues.push({
      code: 'TOO_SMALL',
      severity: 'error',
      message: `The plot is ${area.toFixed(1)} m², below the ${MIN_PLOT_AREA_M2} m² minimum this tool analyses.`,
    });
    return { model: null, issues };
  }
  if (area > MAX_PLOT_AREA_M2) {
    issues.push({
      code: 'TOO_LARGE',
      severity: 'error',
      message: `The plot is ${Math.round(area).toLocaleString('en-US')} m², above the ${MAX_PLOT_AREA_M2.toLocaleString('en-US')} m² maximum this tool analyses.`,
    });
    return { model: null, issues };
  }

  const edges: PlotEdge[] = ring.map((a, j) => {
    const b = ring[(j + 1) % m]!;
    const len = dist(a, b);
    return { orig: origOfEdge[j]!, a, b, lengthM: len, outward: [(b[1] - a[1]) / len, -(b[0] - a[0]) / len] };
  });
  const edgeByOrig = new Map<number, PlotEdge>();
  for (const e of edges) edgeByOrig.set(e.orig, e);

  return {
    model: { proj, ring, edges, areaM2: area, perimeterM: ringPerimeter(ring), edgeByOrig, nOrig: n },
    issues,
  };
}

export function validateFrontages(input: EngineInput, plot: PlotModel): { issues: ValidationIssue[]; valid: FrontageInput[] } {
  const issues: ValidationIssue[] = [];
  const valid: FrontageInput[] = [];
  const seen = new Set<number>();
  for (const f of input.frontages ?? []) {
    const idx = f.edgeIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx >= plot.nOrig) {
      issues.push({ code: 'BAD_FRONTAGE_EDGE', severity: 'error', message: `Frontage edge ${idx + 1} does not exist (the plot has ${plot.nOrig} edges).` });
      continue;
    }
    if (!plot.edgeByOrig.has(idx)) {
      issues.push({ code: 'BAD_FRONTAGE_EDGE', severity: 'error', message: `Frontage edge ${idx + 1} has zero length.`, at: { edge: idx } });
      continue;
    }
    const w = f.rowWidthM;
    if (!w || !Number.isFinite(w.min) || !Number.isFinite(w.max) || w.min < 0 || w.max < w.min) {
      issues.push({
        code: 'MISSING_INPUT',
        severity: 'error',
        message: `Road width for frontage edge ${idx + 1} must be an interval with 0 ≤ min ≤ max.`,
        at: { edge: idx },
      });
      continue;
    }
    if (f.connector) {
      const c = f.connector;
      const ok = (i: { min: number; max: number }) => Number.isFinite(i.min) && Number.isFinite(i.max) && i.min >= 0 && i.max >= i.min;
      if (!ok(c.rowWidthM) || !ok(c.continuousMinRowM)) {
        issues.push({ code: 'MISSING_INPUT', severity: 'error', message: `Connector road widths for frontage edge ${idx + 1} are invalid.`, at: { edge: idx } });
        continue;
      }
    }
    if (w.min === 0)
      issues.push({ code: 'MISSING_INPUT', severity: 'warning', message: `Frontage edge ${idx + 1} has a 0 m right-of-way; enter the legal ROW width.`, at: { edge: idx } });
    if (seen.has(idx)) {
      issues.push({ code: 'BAD_FRONTAGE_EDGE', severity: 'warning', message: `Edge ${idx + 1} is selected as a frontage twice; the first entry is used.`, at: { edge: idx } });
      continue;
    }
    seen.add(idx);
    valid.push(f);
  }
  if (!valid.some((f) => f.isPublic)) {
    issues.push({
      code: 'NO_FRONTAGE',
      severity: 'warning',
      message:
        'No public-road frontage is selected. The road setback and 2:1 height plane cannot be applied (no public road), and high-rise access cannot be satisfied.',
    });
  }
  return { issues, valid };
}

export function plotSummary(plot: PlotModel, ringLngLat: LngLat[], deedAreaM2: number | null): PlotSummary {
  const n = ringLngLat.length;
  const edges: PlotSummary['edges'] = [];
  for (let i = 0; i < n; i++) {
    const a = plot.proj.toLocal(ringLngLat[i]!);
    const b = plot.proj.toLocal(ringLngLat[(i + 1) % n]!);
    const len = dist(a, b);
    const bearing = ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
    const mid = plot.proj.toLngLat([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    edges.push({ index: i, lengthM: len, bearingDeg: bearing, midpoint: mid });
  }
  const useDeed = deedAreaM2 !== null && Number.isFinite(deedAreaM2) && deedAreaM2 > 0;
  const areaForFar = useDeed ? deedAreaM2 : plot.areaM2;
  return {
    areaDrawnM2: plot.areaM2,
    areaForFarM2: areaForFar,
    areaForFarSource: useDeed ? 'deed' : 'drawn',
    perimeterM: plot.perimeterM,
    edges,
    raiNganWah: toRaiNganWah(areaForFar),
  };
}

export function toRaiNganWah(m2: number): { rai: number; ngan: number; sqWah: number } {
  const { raiM2, nganM2, sqWahM2 } = THAI_AREA_UNITS;
  const rai = Math.floor(m2 / raiM2);
  const rem = m2 - rai * raiM2;
  const ngan = Math.floor(rem / nganM2);
  const sqWah = Math.round(((rem - ngan * nganM2) / sqWahM2) * 10) / 10;
  return { rai, ngan, sqWah };
}
