/**
 * OpenStreetMap context: buildings (with heights and provenance) and rail platforms / stations.
 * Source: one Overpass query per run (build time only — never at runtime), with mirrors and backoff.
 * Worst case: parse the research-time OSM XML extract (smaller bbox) and record that in the manifest.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { BakedBuildingProps } from '../../src/contracts/map.ts';
import type { PlatformProps } from '../../src/contracts/engine.ts';
import { BBOX, bboxContains, fetchText, log, ringAreaM2, roundCoords, sleep } from './util.ts';

// ─────────────────────────────── raw OSM model ───────────────────────────────

type Tags = Record<string, string>;
interface ONode { id: number; lat: number; lon: number; tags?: Tags }
interface OWay { id: number; nodes: number[]; tags?: Tags }
interface ORel { id: number; members: { type: 'node' | 'way' | 'relation'; ref: number; role: string }[]; tags?: Tags }
export interface OsmData {
  nodes: Map<number, ONode>;
  ways: Map<number, OWay>;
  rels: Map<number, ORel>;
  source: { name: string; url: string; fetchedAt: string; note?: string };
}

export const OVERPASS_ENDPOINTS = [
  { url: 'https://overpass-api.de/api/interpreter', timeoutMs: 60_000, retries: 1 },
  { url: 'https://overpass.kumi.systems/api/interpreter', timeoutMs: 60_000, retries: 1 },
  { url: 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', timeoutMs: 200_000, retries: 2 },
  { url: 'https://overpass.private.coffee/api/interpreter', timeoutMs: 200_000, retries: 1 },
];

export const RESEARCH_EXTRACT =
  '/private/tmp/claude-501/-Users-sparshsunilnaik-Documents-assi/7f19daab-f215-4451-adb9-7be580647799/scratchpad/research/data/osm_map.xml';

function overpassQuery(): string {
  const [w, s, e, n] = BBOX;
  const b = `${s},${w},${n},${e}`;
  // Platforms/stations use a slightly wider box so a station node just outside still names its platform.
  const bw = `${s - 0.004},${w - 0.004},${n + 0.004},${e + 0.004}`;
  return `[out:json][timeout:180];
(
  way["building"](${b});
  relation["building"](${b});
  way["building:part"](${b});
  relation["building:part"](${b});
  way["railway"="platform"](${bw});
  node["railway"="station"](${bw});
  way["railway"="station"](${bw});
  node["public_transport"="station"](${bw});
);
out body;
>;
out skel qt;`;
}

function fromOverpassJson(text: string): Omit<OsmData, 'source'> {
  const d = JSON.parse(text) as { elements: Record<string, unknown>[]; remark?: string };
  if (d.remark && /error|timed out|runtime/i.test(d.remark)) throw new Error(`Overpass remark: ${d.remark}`);
  const nodes = new Map<number, ONode>();
  const ways = new Map<number, OWay>();
  const rels = new Map<number, ORel>();
  for (const el of d.elements) {
    const id = el.id as number;
    if (el.type === 'node') {
      const prev = nodes.get(id);
      nodes.set(id, { id, lat: el.lat as number, lon: el.lon as number, tags: (el.tags as Tags) ?? prev?.tags });
    } else if (el.type === 'way') {
      const prev = ways.get(id);
      ways.set(id, { id, nodes: el.nodes as number[], tags: (el.tags as Tags) ?? prev?.tags });
    } else if (el.type === 'relation') {
      const prev = rels.get(id);
      rels.set(id, { id, members: el.members as ORel['members'], tags: (el.tags as Tags) ?? prev?.tags });
    }
  }
  return { nodes, ways, rels };
}

/** Minimal OSM XML reader (attributes in double or single quotes, as written by the OSM API). */
function fromOsmXml(xml: string): Omit<OsmData, 'source'> {
  const nodes = new Map<number, ONode>();
  const ways = new Map<number, OWay>();
  const rels = new Map<number, ORel>();
  const attr = (s: string, k: string) => {
    const m = new RegExp(`\\s${k}=["']([^"']*)["']`).exec(s);
    return m ? m[1]! : '';
  };
  const unesc = (s: string) =>
    s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const tagsOf = (body: string): Tags | undefined => {
    const t: Tags = {};
    let any = false;
    for (const m of body.matchAll(/<tag\s[^>]*>/g)) {
      t[unesc(attr(m[0], 'k'))] = unesc(attr(m[0], 'v'));
      any = true;
    }
    return any ? t : undefined;
  };
  const re = /<(node|way|relation)\s([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/g;
  for (const m of xml.matchAll(re)) {
    const kind = m[1];
    const head = ' ' + m[2];
    const body = m[4] ?? '';
    const id = Number(attr(head, 'id'));
    if (kind === 'node') nodes.set(id, { id, lat: Number(attr(head, 'lat')), lon: Number(attr(head, 'lon')), tags: tagsOf(body) });
    else if (kind === 'way')
      ways.set(id, { id, nodes: [...body.matchAll(/<nd\s[^>]*>/g)].map((x) => Number(attr(x[0], 'ref'))), tags: tagsOf(body) });
    else
      rels.set(id, {
        id,
        members: [...body.matchAll(/<member\s[^>]*>/g)].map((x) => ({
          type: attr(x[0], 'type') as 'node' | 'way' | 'relation',
          ref: Number(attr(x[0], 'ref')),
          role: attr(x[0], 'role'),
        })),
        tags: tagsOf(body),
      });
  }
  return { nodes, ways, rels };
}

export async function loadOsm(): Promise<OsmData> {
  const q = overpassQuery();
  const cacheFile = process.env.BAKE_CACHE ? `${process.env.BAKE_CACHE}/overpass.json` : null;
  if (cacheFile && existsSync(cacheFile)) {
    log(`osm: using cached Overpass response ${cacheFile}`);
    const cached = JSON.parse(readFileSync(cacheFile, 'utf8')) as { url: string; fetchedAt: string; text: string };
    return { ...fromOverpassJson(cached.text), source: { name: 'OpenStreetMap via Overpass API', url: cached.url, fetchedAt: cached.fetchedAt } };
  }
  const forced = process.env.OVERPASS_URL;
  const endpoints = process.env.OSM_EXTRACT_ONLY
    ? []
    : forced
      ? [{ url: forced, timeoutMs: 200_000, retries: 2 }]
      : OVERPASS_ENDPOINTS;
  for (const ep of endpoints) {
    try {
      log(`osm: Overpass ${ep.url}`);
      const text = await fetchText(ep.url, {
        method: 'POST',
        body: new URLSearchParams({ data: q }).toString(),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeoutMs: ep.timeoutMs,
        retries: ep.retries,
        label: 'overpass',
      });
      const data = fromOverpassJson(text);
      const fetchedAt = new Date().toISOString();
      if (cacheFile) writeFileSync(cacheFile, JSON.stringify({ url: ep.url, fetchedAt, text }));
      log(`  ok: ${data.nodes.size} nodes, ${data.ways.size} ways, ${data.rels.size} relations`);
      return {
        ...data,
        source: { name: 'OpenStreetMap via Overpass API', url: ep.url, fetchedAt },
      };
    } catch (e) {
      log(`  failed: ${String(e).slice(0, 200)}`);
      await sleep(3_000);
    }
  }
  if (existsSync(RESEARCH_EXTRACT)) {
    log('osm: all Overpass endpoints failed — falling back to the research extract (smaller bbox)');
    const data = fromOsmXml(readFileSync(RESEARCH_EXTRACT, 'utf8'));
    return {
      ...data,
      source: {
        name: 'OpenStreetMap (research-time API extract, bbox 100.555,13.728,100.575,13.742)',
        url: 'https://api.openstreetmap.org/api/0.6/map?bbox=100.555,13.728,100.575,13.742',
        fetchedAt: '2026-12-02T17:33:00Z',
        note: 'Fallback: Overpass unavailable at bake time; coverage limited to the research bbox.',
      },
    };
  }
  throw new Error('No OSM source available');
}

// ─────────────────────────────── geometry assembly ───────────────────────────────

type Pos = [number, number];

function wayCoords(d: OsmData, w: OWay): Pos[] | null {
  const out: Pos[] = [];
  for (const id of w.nodes) {
    const n = d.nodes.get(id);
    if (!n) return null;
    out.push([n.lon, n.lat]);
  }
  return out;
}

const samePt = (a: Pos, b: Pos) => a[0] === b[0] && a[1] === b[1];

/** Join open member ways into closed rings by endpoint matching. */
function assembleRings(parts: Pos[][]): Pos[][] {
  const rings: Pos[][] = [];
  const open = parts.filter((p) => p.length >= 2).map((p) => [...p]);
  while (open.length) {
    let cur = open.shift()!;
    let guard = 0;
    while (!samePt(cur[0]!, cur[cur.length - 1]!) && guard++ < 1000) {
      const end = cur[cur.length - 1]!;
      const i = open.findIndex((p) => samePt(p[0]!, end) || samePt(p[p.length - 1]!, end));
      if (i < 0) break;
      const nxt = open.splice(i, 1)[0]!;
      cur = cur.concat((samePt(nxt[0]!, end) ? nxt : [...nxt].reverse()).slice(1));
    }
    if (samePt(cur[0]!, cur[cur.length - 1]!) && cur.length >= 4) rings.push(cur);
  }
  return rings;
}

function pointInRing(pt: Pos, ring: Pos[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Signed area sign helper: make outer rings CCW and holes CW (GeoJSON RFC 7946 right-hand rule). */
function orient(ring: Pos[], ccw: boolean): Pos[] {
  let a = 0;
  for (let i = 0; i < ring.length - 1; i++) a += ring[i]![0] * ring[i + 1]![1] - ring[i + 1]![0] * ring[i]![1];
  return a > 0 === ccw ? ring : [...ring].reverse();
}

function relationPolygons(d: OsmData, r: ORel): Pos[][][] | null {
  const outers: Pos[][] = [];
  const inners: Pos[][] = [];
  for (const m of r.members) {
    if (m.type !== 'way') continue;
    const w = d.ways.get(m.ref);
    if (!w) continue;
    const c = wayCoords(d, w);
    if (!c) return null; // incomplete relation
    (m.role === 'inner' ? inners : outers).push(c);
  }
  const outerRings = assembleRings(outers);
  if (!outerRings.length) return null;
  const polys: Pos[][][] = outerRings.map((o) => [orient(o, true)]);
  for (const inner of assembleRings(inners)) {
    const host = polys.find((p) => pointInRing(inner[0]!, p[0]!));
    if (host) host.push(orient(inner, false));
  }
  return polys;
}

function centroidOf(ring: Pos[]): Pos {
  let x = 0;
  let y = 0;
  const n = ring.length - 1 || 1;
  for (let i = 0; i < n; i++) {
    x += ring[i]![0];
    y += ring[i]![1];
  }
  return [x / n, y / n];
}

// ─────────────────────────────── heights ───────────────────────────────

const STOREY_M = 3.3;

/** Parse an OSM length ("45", "45 m", "45.5m", "150'", "150 ft"). Returns metres or null. */
export function parseLength(v: string | undefined): number | null {
  if (!v) return null;
  const m = /^\s*(-?\d+(?:[.,]\d+)?)\s*(m|metres?|meters?|ft|feet|'|)\s*$/i.exec(v);
  if (!m) return null;
  let x = Number(m[1]!.replace(',', '.'));
  if (/^(ft|feet|')$/i.test(m[2]!)) x *= 0.3048;
  return Number.isFinite(x) ? x : null;
}

function parseLevels(v: string | undefined): number | null {
  if (!v) return null;
  const x = Number(v.replace(',', '.').trim());
  return Number.isFinite(x) && x >= 0 && x < 150 ? x : null;
}

/** Small ancillary structures get a lower estimate; everything else the low-rise default. */
const SMALL_TYPES = new Set(['roof', 'carport', 'canopy', 'shed', 'garage', 'garages', 'kiosk', 'hut', 'shelter', 'cabin', 'toilets', 'gatehouse', 'guardhouse']);
export const ESTIMATE_DEFAULT_M = 8;
export const ESTIMATE_SMALL_M = 4;

interface HeightInfo {
  heightM: number;
  heightSource: BakedBuildingProps['heightSource'];
  levels?: number;
  minHeightM: number;
}

function heightOf(t: Tags): HeightInfo {
  const levels = parseLevels(t['building:levels']);
  const minLevel = parseLevels(t['building:min_level']);
  const minH = parseLength(t['min_height']) ?? (minLevel !== null ? minLevel * STOREY_M : 0);
  const h = parseLength(t['height']);
  if (h !== null && h > 0 && h < 500) {
    return { heightM: h, heightSource: 'osm_height', ...(levels ? { levels } : {}), minHeightM: Math.max(0, Math.min(minH, h - 0.5)) };
  }
  if (levels !== null && levels > 0) {
    const roofH = parseLength(t['roof:height']) ?? (parseLevels(t['roof:levels']) ?? 0) * STOREY_M;
    const hh = levels * STOREY_M + Math.max(0, Math.min(roofH, 20));
    return { heightM: hh, heightSource: 'osm_levels', levels, minHeightM: Math.max(0, Math.min(minH, hh - 0.5)) };
  }
  const type = t['building'] ?? t['building:part'] ?? 'yes';
  const est = SMALL_TYPES.has(type) ? ESTIMATE_SMALL_M : ESTIMATE_DEFAULT_M;
  return { heightM: est, heightSource: 'estimated', minHeightM: Math.max(0, Math.min(minH, est - 0.5)) };
}

// ─────────────────────────────── buildings ───────────────────────────────

export type BuildingFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, BakedBuildingProps & { minHeightM?: number; part?: true }>;

export interface BuildingStats {
  total: number;
  osm_height: number;
  osm_levels: number;
  estimated: number;
  droppedTiny: number;
  droppedOutlinesWithParts: number;
  footprintM2: { total: number; measured: number };
}

export function bakeBuildings(d: OsmData, minAreaM2 = 15): { fc: GeoJSON.FeatureCollection; stats: BuildingStats } {
  interface Cand { id: string; tags: Tags; polys: Pos[][][]; area: number; isPart: boolean; c: Pos }
  const cands: Cand[] = [];
  const push = (id: string, tags: Tags, polys: Pos[][][], isPart: boolean) => {
    const area = polys.reduce((s, p) => s + ringAreaM2(p[0]!) - p.slice(1).reduce((h, r) => h + ringAreaM2(r), 0), 0);
    const c = centroidOf(polys[0]![0]!);
    if (!bboxContains(c[0], c[1])) return;
    cands.push({ id, tags, polys, area, isPart, c });
  };
  for (const w of d.ways.values()) {
    const t = w.tags;
    if (!t) continue;
    const isPart = !!t['building:part'] && t['building:part'] !== 'no';
    const isBuilding = !!t['building'] && t['building'] !== 'no';
    if (!isPart && !isBuilding) continue;
    const c = wayCoords(d, w);
    if (!c || c.length < 4 || !samePt(c[0]!, c[c.length - 1]!)) continue;
    push(`osm:way/${w.id}`, t, [[orient(c, true)]], isPart && !isBuilding);
  }
  for (const r of d.rels.values()) {
    const t = r.tags;
    if (!t) continue;
    const isPart = !!t['building:part'] && t['building:part'] !== 'no';
    const isBuilding = !!t['building'] && t['building'] !== 'no';
    if (!isPart && !isBuilding) continue;
    if (t['type'] !== 'multipolygon') continue; // type=building relations group parts; outlines are their own ways
    const polys = relationPolygons(d, r);
    if (!polys) continue;
    push(`osm:relation/${r.id}`, t, polys, isPart && !isBuilding);
  }

  // Simple 3D Buildings: an outline whose parts cover most of it is replaced by its parts.
  const parts = cands.filter((c) => c.isPart);
  const dropOutline = new Set<string>();
  for (const o of cands) {
    if (o.isPart) continue;
    let covered = 0;
    for (const p of parts) if (o.polys.some((poly) => pointInRing(p.c, poly[0]!))) covered += p.area;
    if (covered >= 0.5 * o.area) dropOutline.add(o.id);
  }

  const stats: BuildingStats = {
    total: 0,
    osm_height: 0,
    osm_levels: 0,
    estimated: 0,
    droppedTiny: 0,
    droppedOutlinesWithParts: dropOutline.size,
    footprintM2: { total: 0, measured: 0 },
  };
  const features: BuildingFeature[] = [];
  for (const c of cands) {
    if (dropOutline.has(c.id)) continue;
    if (c.area < minAreaM2) {
      stats.droppedTiny++;
      continue;
    }
    const h = heightOf(c.tags);
    const props: BuildingFeature['properties'] = {
      id: c.id,
      heightM: Math.round(h.heightM * 10) / 10,
      heightSource: h.heightSource,
    };
    const name = c.tags['name:en'] ?? c.tags['name'];
    if (name) props.name = name;
    if (h.levels) props.levels = h.levels;
    if (h.minHeightM > 0) props.minHeightM = Math.round(h.minHeightM * 10) / 10;
    if (c.isPart) props.part = true;
    const geometry =
      c.polys.length === 1
        ? ({ type: 'Polygon', coordinates: roundCoords(c.polys[0]!) } as GeoJSON.Polygon)
        : ({ type: 'MultiPolygon', coordinates: roundCoords(c.polys) } as GeoJSON.MultiPolygon);
    features.push({ type: 'Feature', geometry, properties: props });
    stats.total++;
    stats[h.heightSource]++;
    stats.footprintM2.total += c.area;
    if (h.heightSource !== 'estimated') stats.footprintM2.measured += c.area;
  }
  // Stable order (by id) so re-bakes diff cleanly.
  features.sort((a, b) => (a.properties.id < b.properties.id ? -1 : a.properties.id > b.properties.id ? 1 : 0));
  stats.footprintM2.total = Math.round(stats.footprintM2.total);
  stats.footprintM2.measured = Math.round(stats.footprintM2.measured);
  return { fc: { type: 'FeatureCollection', features }, stats };
}

// ─────────────────────────────── platforms & stations ───────────────────────────────

const STRONG_MRT = /\bMRT\b|MRTA|BEM|Blue Line|รถไฟฟ้ามหานคร|รถไฟใต้ดิน|ทางด่วนและรถไฟฟ้ากรุงเทพ/i;

function networkOf(t: Tags): string | null {
  const s = [t['network'], t['operator'], t['name:en'], t['name'], t['line'], t['route_ref']].filter(Boolean).join(' ');
  // BTSC's Thai operator name is ระบบขนส่งมวลชนกรุงเทพ; OSM often (mis)tags its elevated stations station=subway.
  if (/\bBTS\b|BTSC|รถไฟฟ้าบีทีเอส|ระบบขนส่งมวลชนกรุงเทพ|Sukhumvit Line|Silom Line/i.test(s)) return 'BTS';
  if (STRONG_MRT.test(s) || t['station'] === 'subway' || t['subway'] === 'yes') return 'MRT';
  if (/Airport Rail Link|ARL/i.test(s)) return 'ARL';
  if (/SRT|State Railway/i.test(s)) return 'SRT';
  return null;
}

function stationName(t: Tags): string {
  const raw = t['name:en'] ?? t['name'] ?? '';
  return raw
    .replace(/^(BTS|MRT)\s+/i, '')
    .replace(/\s+(BTS|MRT)?\s*(Station|station)$/i, '')
    .replace(/\s*\(.*\)\s*$/, '')
    .trim();
}

const M_LAT = 110_580;
const M_LON = 111_320 * Math.cos((13.734 * Math.PI) / 180);
const distM = (a: Pos, b: Pos) => Math.hypot((a[0] - b[0]) * M_LON, (a[1] - b[1]) * M_LAT);

export function bakePlatforms(d: OsmData): GeoJSON.FeatureCollection<GeoJSON.LineString | GeoJSON.Polygon | GeoJSON.Point, PlatformProps> {
  interface Station { name: string; network: string | null; p: Pos; tags: Tags }
  const stations: Station[] = [];
  for (const n of d.nodes.values()) {
    const t = n.tags;
    if (!t) continue;
    if (t['railway'] === 'station' || (t['public_transport'] === 'station' && (t['train'] === 'yes' || t['subway'] === 'yes' || t['monorail'] === 'yes' || t['light_rail'] === 'yes'))) {
      const name = stationName(t);
      if (name) stations.push({ name, network: networkOf(t), p: [n.lon, n.lat], tags: t });
    }
  }
  for (const w of d.ways.values()) {
    const t = w.tags;
    if (!t || t['railway'] !== 'station') continue;
    const c = wayCoords(d, w);
    if (!c) continue;
    const name = stationName(t);
    if (name) stations.push({ name, network: networkOf(t), p: centroidOf(c), tags: t });
  }

  const features: GeoJSON.Feature<GeoJSON.LineString | GeoJSON.Point, PlatformProps>[] = [];
  const covered = new Set<string>();
  for (const w of d.ways.values()) {
    const t = w.tags;
    if (!t || t['railway'] !== 'platform') continue;
    const c = wayCoords(d, w);
    if (!c || c.length < 2) continue;
    const ctr = centroidOf(c);
    let best: Station | null = null;
    let bestD = Infinity;
    for (const s of stations) {
      const dd = distM(s.p, ctr);
      if (dd < bestD) {
        bestD = dd;
        best = s;
      }
    }
    const network = networkOf(t) ?? (best && bestD < 400 ? best.network : null);
    const station = best && bestD < 400 ? best.name : stationName(t) || 'Unnamed platform';
    if (!network) continue; // not BTS/MRT/rail transit we can classify
    if (network !== 'BTS' && network !== 'MRT') continue;
    covered.add(`${network}:${station}`);
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: roundCoords(c) },
      properties: { station, network, approximate: false },
    });
  }
  // Underground (or unmapped) platforms: station node only, flagged approximate.
  const seen = new Set<string>();
  for (const s of stations) {
    if (s.network !== 'BTS' && s.network !== 'MRT') continue;
    const key = `${s.network}:${s.name}`;
    if (covered.has(key) || seen.has(key)) continue;
    // A node classed MRT only by station=subway, sharing its name with mapped BTS platforms, is the BTS station.
    if (s.network === 'MRT' && covered.has(`BTS:${s.name}`) && !STRONG_MRT.test(Object.values(s.tags).join(' '))) continue;
    seen.add(key);
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: roundCoords(s.p) },
      properties: { station: s.name, network: s.network, approximate: true },
    });
  }
  features.sort((a, b) => a.properties.network.localeCompare(b.properties.network) || a.properties.station.localeCompare(b.properties.station));
  return { type: 'FeatureCollection', features };
}
