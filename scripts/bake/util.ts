/**
 * Shared helpers for the build-time data bake (Node ≥ 22, run with --experimental-strip-types).
 * Network etiquette: generic User-Agent, sequential requests, pauses between calls, exponential backoff.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const USER_AGENT = 'gm-bake/0.1';

/** lon/lat bbox: [west, south, east, north]. Covers Asok–Phrom Phong plus a margin. */
export const BBOX: [number, number, number, number] = [100.548, 13.722, 100.582, 13.746];

export const OUT_DIR = new URL('../../public/data/', import.meta.url).pathname;

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface FetchOpts {
  method?: 'GET' | 'POST';
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  label?: string;
}

/** fetch with timeout + exponential backoff on network errors, 429 and 5xx. */
export async function fetchText(url: string, opts: FetchOpts = {}): Promise<string> {
  const { method = 'GET', body, headers = {}, timeoutMs = 90_000, retries = 3, label = url } = opts;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      const wait = 2_000 * 2 ** (attempt - 1);
      log(`  retry ${attempt}/${retries} for ${label} in ${wait / 1000}s`);
      await sleep(wait);
    }
    try {
      const res = await fetch(url, {
        method,
        body,
        headers: { 'User-Agent': USER_AGENT, ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await res.text();
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status}: ${text.slice(0, 160)}`);
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${label}: ${text.slice(0, 200)}`);
      return text;
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`${label} failed after ${retries + 1} attempts: ${String(lastErr)}`);
}

export async function fetchJson<T>(url: string, opts: FetchOpts = {}): Promise<T> {
  return JSON.parse(await fetchText(url, opts)) as T;
}

export function log(msg: string) {
  process.stdout.write(msg + '\n');
}

/** Thai digits ๐–๙ → ASCII 0–9. */
export function thaiDigits(s: string): string {
  return s.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50));
}

const R7 = 1e7;
export const round7 = (v: number) => Math.round(v * R7) / R7;

type Pos = number[];
/** Round every position in any GeoJSON geometry's coordinates to 7 decimals, dropping consecutive duplicates. */
export function roundCoords<T>(coords: T): T {
  if (!Array.isArray(coords)) return coords;
  if (typeof coords[0] === 'number') {
    return (coords as unknown as Pos).map((v, i) => (i < 2 ? round7(v) : v)) as unknown as T;
  }
  const out = (coords as unknown[]).map((c) => roundCoords(c));
  // dedupe consecutive identical positions at the position-list level
  if (Array.isArray(out[0]) && typeof (out[0] as unknown[])[0] === 'number') {
    const pts = out as Pos[];
    const dedup: Pos[] = [];
    for (const p of pts) {
      const q = dedup[dedup.length - 1];
      if (!q || q[0] !== p[0] || q[1] !== p[1]) dedup.push(p);
    }
    return dedup as unknown as T;
  }
  return out as unknown as T;
}

/** Equirectangular metres-per-degree at the bbox latitude (accurate to < 0.1 % over this extent). */
const LAT0 = ((BBOX[1] + BBOX[3]) / 2) * (Math.PI / 180);
export const M_PER_DEG_LAT = 110_574 + 1_110 * Math.sin(LAT0) ** 2; // ≈ 110,580 at 13.7°
export const M_PER_DEG_LON = 111_320 * Math.cos(LAT0);

/** Planar area (m²) of a ring of [lng, lat] (shoelace in local metres). */
export function ringAreaM2(ring: Pos[]): number {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % n]!;
    a += p[0]! * M_PER_DEG_LON * (q[1]! * M_PER_DEG_LAT) - q[0]! * M_PER_DEG_LON * (p[1]! * M_PER_DEG_LAT);
  }
  return Math.abs(a) / 2;
}

/** Ramer–Douglas–Peucker simplification in metres for a closed or open position list. */
export function simplify(pts: Pos[], tolM: number): Pos[] {
  if (pts.length <= 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  const xy = (p: Pos) => [p[0]! * M_PER_DEG_LON, p[1]! * M_PER_DEG_LAT] as const;
  while (stack.length) {
    const [s, e] = stack.pop()!;
    const [ax, ay] = xy(pts[s]!);
    const [bx, by] = xy(pts[e]!);
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let maxD = -1;
    let idx = -1;
    for (let i = s + 1; i < e; i++) {
      const [px, py] = xy(pts[i]!);
      let d: number;
      if (len2 === 0) d = Math.hypot(px - ax, py - ay);
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      }
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD > tolM && idx > 0) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  const out = pts.filter((_, i) => keep[i]);
  const closed = pts[0]![0] === pts[pts.length - 1]![0] && pts[0]![1] === pts[pts.length - 1]![1];
  return out.length >= (closed ? 4 : 2) ? out : pts;
}

export function writeJson(file: string, data: unknown): number {
  const path = OUT_DIR + file;
  mkdirSync(dirname(path), { recursive: true });
  const text = JSON.stringify(data);
  writeFileSync(path, text + '\n');
  return Buffer.byteLength(text);
}

export function bboxContains(lng: number, lat: number, b = BBOX): boolean {
  return lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3];
}

export interface ManifestSource {
  file: string;
  source: string;
  url: string;
  fetchedAt: string;
  licence: string;
  features: number;
}

/** Clip a polyline to a lon/lat box (Liang–Barsky per segment); returns the inside pieces. */
export function clipLine(line: Pos[], b: [number, number, number, number]): Pos[][] {
  const out: Pos[][] = [];
  let cur: Pos[] = [];
  const flush = () => {
    if (cur.length >= 2) out.push(cur);
    cur = [];
  };
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i]!;
    const c = line[i + 1]!;
    const dx = c[0]! - a[0]!;
    const dy = c[1]! - a[1]!;
    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [a[0]! - b[0], b[2] - a[0]!, a[1]! - b[1], b[3] - a[1]!];
    let ok = true;
    for (let k = 0; k < 4; k++) {
      if (p[k] === 0) {
        if (q[k]! < 0) ok = false;
      } else {
        const r = q[k]! / p[k]!;
        if (p[k]! < 0) t0 = Math.max(t0, r);
        else t1 = Math.min(t1, r);
      }
    }
    if (!ok || t0 > t1) {
      flush();
      continue;
    }
    const s: Pos = [a[0]! + t0 * dx, a[1]! + t0 * dy];
    const e: Pos = [a[0]! + t1 * dx, a[1]! + t1 * dy];
    const last = cur[cur.length - 1];
    if (!last || last[0] !== s[0] || last[1] !== s[1]) {
      flush();
      cur.push(s);
    }
    cur.push(e);
    if (t1 < 1) flush();
  }
  flush();
  return out;
}
