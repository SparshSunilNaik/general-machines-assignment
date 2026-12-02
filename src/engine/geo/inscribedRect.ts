/**
 * Largest inscribed rectangle in a (multi)polygon, searched over orientations.
 *
 * For each orientation the region is rotated so the rectangle is axis-aligned, rasterised
 * conservatively (a cell counts only if three scanlines through it lie inside and no polygon vertex
 * falls inside it), and the maximal rectangle with depth ≤ maxDepth and both sides ≥ minSide is found
 * with the histogram-stack method. The winner is verified exactly with a polygon difference and
 * refined at a finer resolution.
 */
import type { MPoly, Pt, Ring } from './types';
import { mpolyArea } from './polygon';
import { difference } from './clip';

export interface InscribedRect {
  /** CCW corners in the original frame. */
  corners: Ring;
  /** Side along the orientation (unconstrained length). */
  lengthM: number;
  /** Side across the orientation (≤ maxDepth). */
  depthM: number;
  angleDeg: number;
  areaM2: number;
}

export interface RectSearchOptions {
  minSide: number;
  maxDepth: number;
  angleStepDeg?: number;
  coarseRes?: number;
  fineRes?: number;
  /** Extra orientations to search (e.g. plot edge directions), in degrees. */
  extraAnglesDeg?: number[];
  /** Optional tie-breaker added to area (keep it small, e.g. ≤ 1 m²). */
  bonus?: (r: InscribedRect) => number;
}

function rot(p: Pt, c: number, s: number): Pt {
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}

/** Inside x-intervals of the rotated region along the horizontal line y (even–odd over all rings). */
function scan(rings: Ring[], y: number): number[] {
  const xs: number[] = [];
  for (const r of rings) {
    const n = r.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = r[i]!;
      const b = r[j]!;
      if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
    }
  }
  xs.sort((p, q) => p - q);
  return xs;
}

function covered(xs: number[], x0: number, x1: number): boolean {
  for (let k = 0; k + 1 < xs.length; k += 2) if (xs[k]! <= x0 && x1 <= xs[k + 1]!) return true;
  return false;
}

interface GridBest {
  area: number;
  x0: number;
  y0: number;
  w: number;
  h: number;
}

function searchAngle(rings: Ring[], res: number, minSide: number, maxDepth: number, window?: { x0: number; y0: number; x1: number; y1: number }): GridBest | null {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const r of rings)
    for (const p of r) {
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
    }
  if (window) {
    minX = Math.max(minX, window.x0);
    minY = Math.max(minY, window.y0);
    maxX = Math.min(maxX, window.x1);
    maxY = Math.min(maxY, window.y1);
  }
  const nx = Math.floor((maxX - minX) / res);
  const ny = Math.floor((maxY - minY) / res);
  if (nx <= 0 || ny <= 0) return null;
  const minCells = Math.ceil(minSide / res - 1e-9);
  const maxCells = Math.floor(maxDepth / res + 1e-9);
  if (nx < minCells || ny < minCells) return null;
  const verts: Pt[] = [];
  for (const r of rings) for (const p of r) verts.push(p);
  const heights = new Int32Array(nx);
  const stack = new Int32Array(nx + 1);
  let best: GridBest | null = null;
  const inside = new Uint8Array(nx);
  for (let j = 0; j < ny; j++) {
    const yb = minY + j * res;
    const yt = yb + res;
    const s0 = scan(rings, yb + 1e-9);
    const s1 = scan(rings, yb + res / 2);
    const s2 = scan(rings, yt - 1e-9);
    for (let i = 0; i < nx; i++) {
      const x0 = minX + i * res;
      const x1 = x0 + res;
      inside[i] = covered(s0, x0, x1) && covered(s1, x0, x1) && covered(s2, x0, x1) ? 1 : 0;
    }
    for (const v of verts) {
      if (v[1] > yb && v[1] < yt) {
        const i = Math.floor((v[0] - minX) / res);
        if (i >= 0 && i < nx) inside[i] = 0;
      }
    }
    for (let i = 0; i < nx; i++) heights[i] = inside[i] ? Math.min(heights[i]! + 1, maxCells) : 0;
    // largest rectangle in histogram; bars capped at maxCells
    let sp = 0;
    for (let i = 0; i <= nx; i++) {
      const hi = i < nx ? heights[i]! : 0;
      while (sp > 0 && heights[stack[sp - 1]!]! >= hi) {
        const top = stack[--sp]!;
        const h = heights[top]!;
        const left = sp > 0 ? stack[sp - 1]! + 1 : 0;
        const w = i - left;
        if (h >= minCells && w >= minCells) {
          const area = w * h * res * res;
          if (!best || area > best.area + 1e-9) best = { area, x0: minX + left * res, y0: yb + res - h * res, w: w * res, h: h * res };
        }
      }
      stack[sp++] = i;
    }
  }
  return best;
}

function toRect(b: GridBest, angleDeg: number): InscribedRect {
  const t = (angleDeg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const local: Pt[] = [
    [b.x0, b.y0],
    [b.x0 + b.w, b.y0],
    [b.x0 + b.w, b.y0 + b.h],
    [b.x0, b.y0 + b.h],
  ];
  // rotate back by +angle
  return { corners: local.map((p) => rot(p, c, s)), lengthM: b.w, depthM: b.h, angleDeg, areaM2: b.w * b.h };
}

function rotatedRings(mp: MPoly, angleDeg: number): Ring[] {
  const t = (-angleDeg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const rings: Ring[] = [];
  for (const poly of mp) for (const r of poly) rings.push(r.map((p) => rot(p, c, s)));
  return rings;
}

/** Best rectangle for every searched orientation (useful for callers that score candidates). */
export function inscribedRectCandidates(mp: MPoly, opt: RectSearchOptions): InscribedRect[] {
  const step = opt.angleStepDeg ?? 5;
  const res = opt.coarseRes ?? 1;
  const out: InscribedRect[] = [];
  if (mpolyArea(mp) < opt.minSide * opt.minSide) return out;
  const angles: number[] = [];
  for (let a = 0; a < 180 - 1e-9; a += step) angles.push(a);
  for (const x of opt.extraAnglesDeg ?? []) {
    const a = ((x % 180) + 180) % 180;
    if (!angles.some((y) => Math.abs(y - a) < 1e-6)) angles.push(a);
  }
  for (const a of angles) {
    const b = searchAngle(rotatedRings(mp, a), res, opt.minSide, opt.maxDepth);
    if (b) out.push(toRect(b, a));
  }
  return out;
}

/** Refine one candidate at a finer resolution around its position, then verify exactly. */
export function refineRect(mp: MPoly, cand: InscribedRect, opt: RectSearchOptions): InscribedRect | null {
  const fine = opt.fineRes ?? 0.25;
  const rings = rotatedRings(mp, cand.angleDeg);
  const b = searchAngle(rings, fine, opt.minSide, opt.maxDepth);
  const r = b ? toRect(b, cand.angleDeg) : cand;
  return verifyRect(mp, r) ? r : verifyRect(mp, cand) ? cand : null;
}

export function verifyRect(mp: MPoly, r: InscribedRect): boolean {
  const outside = mpolyArea(difference([[r.corners]], mp));
  return outside <= 1e-6;
}

export function largestInscribedRect(mp: MPoly, opt: RectSearchOptions): InscribedRect | null {
  const cands = inscribedRectCandidates(mp, opt);
  const score = (r: InscribedRect) => r.areaM2 + (opt.bonus ? opt.bonus(r) : 0);
  cands.sort((a, b) => score(b) - score(a));
  for (const c of cands.slice(0, 4)) {
    const r = refineRect(mp, c, opt);
    if (r) return r;
  }
  return null;
}
