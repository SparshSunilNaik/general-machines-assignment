import * as pc from 'polyclip-ts';
import type { MPoly, Poly, Pt } from './types';
import { dedupeRing, orientPoly, translateMPoly } from './polygon';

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
 * polyclip-ts occasionally throws "Unable to complete output ring" on near-degenerate input.
 * Retry with a tiny irrational translation (exactly undone afterwards) which perturbs the
 * floating-point snapping without changing the geometry beyond 1e-7 m.
 */
function safe(op: Op, a: MPoly, rest: MPoly[]): MPoly {
  const shifts: [number, number][] = [
    [0, 0],
    [1.2345e-7, 2.7183e-7],
    [-3.1416e-7, 1.4142e-7],
    [5.7721e-6, -6.931e-6],
  ];
  let lastErr: unknown;
  for (const [dx, dy] of shifts) {
    try {
      const A = toPc(dx || dy ? translateMPoly(a, dx, dy) : a);
      const R = rest.map((g) => toPc(dx || dy ? translateMPoly(g, dx, dy) : g)).filter((g) => g.length > 0);
      if (A.length === 0) {
        if (op === 'union' && R.length > 0) {
          const [first, ...more] = R;
          const res = fromPc(run('union', first!, more));
          return dx || dy ? translateMPoly(res, -dx, -dy) : res;
        }
        return [];
      }
      if (R.length === 0) {
        const res = fromPc(op === 'union' ? run('union', A, []) : A);
        return dx || dy ? translateMPoly(res, -dx, -dy) : res;
      }
      const res = fromPc(run(op, A, R));
      return dx || dy ? translateMPoly(res, -dx, -dy) : res;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Polygon boolean ${op} failed after retries: ${String(lastErr)}`);
}

export function union(...geoms: MPoly[]): MPoly {
  const [first, ...rest] = geoms;
  if (!first) return [];
  return safe('union', first, rest);
}

export function difference(a: MPoly, ...subtract: MPoly[]): MPoly {
  if (subtract.every((s) => s.length === 0)) return a.map((p) => p.map((r) => r.slice()));
  return safe('difference', a, subtract);
}

export function intersection(a: MPoly, ...others: MPoly[]): MPoly {
  if (a.length === 0 || others.some((o) => o.length === 0)) return [];
  return safe('intersection', a, others);
}
