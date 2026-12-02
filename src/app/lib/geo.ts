/**
 * Lightweight, UI-side plot geometry used for instant feedback while the engine computes, and for
 * remapping frontage edges when vertices are inserted/removed. The engine (UTM 47N) is authoritative:
 * whenever `result.plot` is available the panels show the engine's numbers instead.
 *
 * Local equirectangular projection about the ring centroid: < 0.05 % error at plot scale (≤ 1 km).
 */
import type { LngLat } from '../../contracts/engine';

const M_PER_DEG_LAT = 111_320;

export interface LocalEdge {
  index: number;
  lengthM: number;
  bearingDeg: number;
  midpoint: LngLat;
}

export interface LocalPlot {
  areaM2: number;
  perimeterM: number;
  edges: LocalEdge[];
  selfIntersects: boolean;
}

function projector(ring: LngLat[]) {
  const lat0 = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  const lng0 = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const kx = M_PER_DEG_LAT * Math.cos((lat0 * Math.PI) / 180);
  return (p: LngLat): [number, number] => [(p[0] - lng0) * kx, (p[1] - lat0) * M_PER_DEG_LAT];
}

function segmentsCross(a: number[], b: number[], c: number[], d: number[]): boolean {
  const o = (p: number[], q: number[], r: number[]) =>
    (q[0]! - p[0]!) * (r[1]! - p[1]!) - (q[1]! - p[1]!) * (r[0]! - p[0]!);
  const d1 = o(c, d, a);
  const d2 = o(c, d, b);
  const d3 = o(a, b, c);
  const d4 = o(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

export function measureRing(ring: LngLat[] | null): LocalPlot | null {
  if (!ring || ring.length < 3) return null;
  const proj = projector(ring);
  const pts = ring.map(proj);
  const n = pts.length;
  let twiceArea = 0;
  let perimeter = 0;
  const edges: LocalEdge[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % n]!;
    twiceArea += a[0] * b[1] - b[0] * a[1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    perimeter += len;
    const ra = ring[i]!;
    const rb = ring[(i + 1) % n]!;
    edges.push({
      index: i,
      lengthM: len,
      bearingDeg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360,
      midpoint: [(ra[0] + rb[0]) / 2, (ra[1] + rb[1]) / 2],
    });
  }
  let selfIntersects = false;
  for (let i = 0; i < n && !selfIntersects; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent via closure
      if (segmentsCross(pts[i]!, pts[(i + 1) % n]!, pts[j]!, pts[(j + 1) % n]!)) {
        selfIntersects = true;
        break;
      }
    }
  }
  return { areaM2: Math.abs(twiceArea) / 2, perimeterM: perimeter, edges, selfIntersects };
}

/** Distance in metres between two lng/lat points (local approximation). */
export function approxDistanceM(a: LngLat, b: LngLat): number {
  const kx = M_PER_DEG_LAT * Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180);
  return Math.hypot((a[0] - b[0]) * kx, (a[1] - b[1]) * M_PER_DEG_LAT);
}

/**
 * When the ring's vertex count changes (vertex inserted/deleted), edge indices shift. Map every old
 * frontage edge to the new edge whose midpoint is nearest the old midpoint and whose bearing is
 * similar. Returns null for an edge that has no plausible successor (> 25 m away).
 */
export function remapEdgeIndex(oldRing: LngLat[], newRing: LngLat[], oldIndex: number): number | null {
  const before = measureRing(oldRing);
  const after = measureRing(newRing);
  const src = before?.edges[oldIndex];
  if (!src || !after) return null;
  let best: { idx: number; score: number } | null = null;
  for (const e of after.edges) {
    const d = approxDistanceM(src.midpoint, e.midpoint);
    let dBearing = Math.abs(e.bearingDeg - src.bearingDeg) % 180;
    if (dBearing > 90) dBearing = 180 - dBearing;
    const score = d + dBearing * 0.5;
    if (!best || score < best.score) best = { idx: e.index, score };
  }
  return best && best.score < 25 ? best.idx : null;
}
