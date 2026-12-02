import * as pc from 'polyclip-ts';
import type { MPoly, Poly, Pt } from './types';
import { dedupeRing, mpolyArea, orientPoly, translateMPoly } from './polygon';

type PcRing = [number, number][];
type PcMulti = PcRing[][];

function toPc(mp: MPoly): PcMulti {
  const out: PcMulti = [];
  for (const poly of mp) {
    const rings: PcRing[] = [];
    for (const r of poly) {
      if (r.length < 3) continue;
      const closed: PcRing = r.map((p) => [p[0], p[1]]);
      const f = r[0]!;
      closed.push([f[0], f[1]]);
      rings.push(closed);
    }
    if (rings.length > 0) out.push(rings);
  }
  return out;
}

function fromPc(m: PcMulti): MPoly {
  const out: MPoly = [];
  for (const poly of m) {
    const rings: Poly = [];
    for (const r of poly) {
      const open = dedupeRing(r as Pt[], 0);
      if (open.length >= 3) rings.push(open);
      else if (rings.length === 0) break; // degenerate outer ⇒ drop polygon
    }
    if (rings.length > 0) out.push(orientPoly(rings));
  }
  return out;
}

type Op = 'union' | 'difference' | 'intersection';

function run(op: Op, a: PcMulti, rest: PcMulti[]): PcMulti {
  switch (op) {
    case 'union':
      return pc.union(a, ...rest) as PcMulti;
    case 'difference':
      return pc.difference(a, ...rest) as PcMulti;
    case 'intersection':
      return pc.intersection(a, ...rest) as PcMulti;
  }
}

/**
 * polyclip-ts (exact bignumber arithmetic by default) occasionally throws "Unable to complete output
 * ring" on near-degenerate input: segments collinear to ~1e-9 m but not exactly. Retries: a tiny
 * irrational translation (exactly undone afterwards), then polyclip's own snapping precision
 * (eps 1e-9 to 1e-6 m, which merges such near-coincident points and segments). The precision is a
 * module global, so it is set only for the duration of one synchronous call and always reset.
 */
const ATTEMPTS: { dx: number; dy: number; eps?: number }[] = [
  { dx: 0, dy: 0 },
  { dx: 1.2345e-7, dy: 2.7183e-7 },
  { dx: 0, dy: 0, eps: 1e-9 },
  { dx: 0, dy: 0, eps: 1e-8 },
  { dx: -3.1416e-7, dy: 1.4142e-7, eps: 1e-7 },
  { dx: 0, dy: 0, eps: 1e-6 },
  { dx: 5.7721e-6, dy: -6.931e-6, eps: 1e-6 },
];

function attempt(op: Op, a: MPoly, rest: MPoly[], dx: number, dy: number): MPoly {
  const shift = dx !== 0 || dy !== 0;
  const A = toPc(shift ? translateMPoly(a, dx, dy) : a);
  const R = rest.map((g) => toPc(shift ? translateMPoly(g, dx, dy) : g)).filter((g) => g.length > 0);
  let res: MPoly;
  if (A.length === 0) {
    if (op === 'union' && R.length > 0) {
      const [first, ...more] = R;
      res = fromPc(run('union', first!, more));
    } else return [];
  } else if (R.length === 0) res = fromPc(op === 'union' ? run('union', A, []) : A);
  else res = fromPc(run(op, A, R));
  const out = shift ? translateMPoly(res, -dx, -dy) : res;
  if (!plausible(op, a, rest, out)) throw new Error(`implausible ${op} result (area check)`);
  return out;
}

/**
 * polyclip-ts can also return silently wrong output (e.g. a self-overlapping ring) on
 * near-degenerate input. Reject results whose area is impossible for the operation.
 */
function plausible(op: Op, a: MPoly, rest: MPoly[], out: MPoly): boolean {
  const A = mpolyArea(a);
  const Rs = rest.map(mpolyArea);
  const O = mpolyArea(out);
  const tol = 1e-6 * Math.max(1, A, ...Rs) + 1e-6;
  if (O < -tol) return false;
  if (op === 'union') {
    const all = [A, ...Rs];
    return O >= Math.max(...all) - tol && O <= all.reduce((x, y) => x + y, 0) + tol;
  }
  if (op === 'intersection') return O <= Math.min(A, ...Rs) + tol;
  return O <= A + tol && O >= A - Rs.reduce((x, y) => x + y, 0) - tol;
}

function safe(op: Op, a: MPoly, rest: MPoly[]): MPoly {
  let lastErr: unknown;
  for (const { dx, dy, eps } of ATTEMPTS) {
    try {
      if (eps) pc.setPrecision(eps);
      return attempt(op, a, rest, dx, dy);
    } catch (e) {
      lastErr = e;
    } finally {
      if (eps) pc.setPrecision();
    }
  }
  throw new Error(`Polygon boolean ${op} failed after retries: ${String(lastErr)}`);
}

export function union(...geoms: MPoly[]): MPoly {
  const [first, ...rest] = geoms;
  if (!first) return [];
  try {
    return safe('union', first, rest);
  } catch (e) {
    if (rest.length === 0) throw e;
    // Fallback: fold pairwise (each step retried independently).
    let acc = first;
    for (const g of rest) acc = safe('union', acc, [g]);
    return acc;
  }
}

export function difference(a: MPoly, ...subtract: MPoly[]): MPoly {
  if (subtract.every((s) => s.length === 0)) return a.map((p) => p.map((r) => r.slice()));
  try {
    return safe('difference', a, subtract);
  } catch (e) {
    // Fallback: subtract one polygon at a time.
    const parts = subtract.flat();
    if (parts.length <= 1) throw e;
    let acc = a;
    for (const poly of parts) {
      if (acc.length === 0) break;
      acc = safe('difference', acc, [[poly]]);
    }
    return acc;
  }
}

export function intersection(a: MPoly, ...others: MPoly[]): MPoly {
  if (a.length === 0 || others.some((o) => o.length === 0)) return [];
  return safe('intersection', a, others);
}
