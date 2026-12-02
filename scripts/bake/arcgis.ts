/**
 * BMA ArcGIS REST (cpudgiapp.bangkok.go.th): zoning (comprehensive plan 2556) and road GIS.
 * GET only — POST triggers a CORS preflight the server rejects, and GET keeps the bake reproducible.
 */
import type { BakedRoadProps } from '../../src/contracts/map.ts';
import type { ZoningProps } from '../../src/contracts/engine.ts';
import { BBOX, clipLine, fetchJson, log, roundCoords, simplify, sleep, thaiDigits } from './util.ts';

const CLIP: [number, number, number, number] = [BBOX[0] - 0.002, BBOX[1] - 0.002, BBOX[2] + 0.002, BBOX[3] + 0.002];

type Geom = GeoJSON.Geometry;
interface FC {
  type: 'FeatureCollection';
  features: { type: 'Feature'; geometry: Geom | null; properties: Record<string, unknown> | null }[];
  exceededTransferLimit?: boolean;
  properties?: { exceededTransferLimit?: boolean };
}

export const ZONING_URL =
  'https://cpudgiapp.bangkok.go.th/arcgis/rest/services/GI_Platform/BMAGI_Planing/MapServer/1/query';
export const ROAD_URL = 'https://cpudgiapp.bangkok.go.th/arcgis/rest/services/ROAD/ROAD_BMA/MapServer/{layer}/query';

/** Query an ArcGIS MapServer layer by bbox envelope, paging with resultOffset. */
async function queryAll(base: string, outFields: string, label: string): Promise<FC['features']> {
  const all: FC['features'] = [];
  const pageSize = 1000;
  for (let offset = 0; offset < 50_000; offset += pageSize) {
    const params = new URLSearchParams({
      where: '1=1',
      geometry: BBOX.join(','),
      geometryType: 'esriGeometryEnvelope',
      inSR: '4326',
      spatialRel: 'esriSpatialRelIntersects',
      outFields,
      returnGeometry: 'true',
      outSR: '4326',
      orderByFields: 'OBJECTID',
      resultOffset: String(offset),
      resultRecordCount: String(pageSize),
      f: 'geojson',
    });
    const fc = await fetchJson<FC & { error?: unknown }>(`${base}?${params}`, { label: `${label} offset ${offset}` });
    if (!fc || !Array.isArray(fc.features)) throw new Error(`${label}: unexpected response ${JSON.stringify(fc).slice(0, 200)}`);
    all.push(...fc.features);
    const more = fc.exceededTransferLimit || fc.properties?.exceededTransferLimit;
    log(`  ${label}: +${fc.features.length} (total ${all.length})${more ? ', more…' : ''}`);
    if (!more || fc.features.length === 0) break;
    await sleep(800);
  }
  return all;
}

/** Thai colour names in LUP_COLOUR → display hex roughly matching the official plan legend. */
const ZONE_COLOURS: Record<string, string> = {
  เขตสีแดง: '#D7372F', // commercial พ.
  เขตสีน้ำตาล: '#8A5A2E', // high-density residential ย.8–ย.10
  เขตสีส้ม: '#E8873A', // medium-density residential ย.5–ย.7
  เขตสีเหลือง: '#E6C84A', // low-density residential ย.1–ย.4
  เขตสีน้ำเงิน: '#2F64B0', // government / institutional ส.
  เขตสีม่วง: '#7B4FA0', // industrial อ.
  เขตสีเขียว: '#4E9A4E', // rural / agricultural
};

function simplifyPolygonCoords(g: Geom): Geom {
  const tol = 0.25; // metres — far below the GIS's own accuracy, removes collinear noise
  if (g.type === 'Polygon') return { type: 'Polygon', coordinates: g.coordinates.map((r) => simplify(r, tol)) };
  if (g.type === 'MultiPolygon')
    return { type: 'MultiPolygon', coordinates: g.coordinates.map((p) => p.map((r) => simplify(r, tol))) };
  return g;
}

export async function bakeZoning() {
  log('zoning: BMA comprehensive plan 2556 layer');
  const raw = await queryAll(ZONING_URL, 'OBJECTID,LUP_ZONE,LUP_SUBZON,LUP_FAR,LUP_OSR,LUP_COLOUR', 'zoning');
  const features: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, ZoningProps>[] = [];
  for (const f of raw) {
    const g = f.geometry;
    const p = f.properties ?? {};
    if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) continue;
    const colourName = String(p.LUP_COLOUR ?? '').trim();
    const props: ZoningProps = {
      plan: 'BKK_2556',
      zone: thaiDigits(String(p.LUP_ZONE ?? '').trim()),
      subzone: thaiDigits(String(p.LUP_SUBZON ?? '').trim()),
      far: Number(p.LUP_FAR ?? 0),
      osrPct: Number(p.LUP_OSR ?? 0),
    };
    const hex = ZONE_COLOURS[colourName];
    if (hex) props.colour = hex;
    features.push({
      type: 'Feature',
      id: Number(p.OBJECTID),
      geometry: roundCoords(simplifyPolygonCoords(g)) as GeoJSON.Polygon | GeoJSON.MultiPolygon,
      properties: props,
    });
  }
  features.sort((a, b) => a.properties.subzone.localeCompare(b.properties.subzone));
  return { type: 'FeatureCollection' as const, features };
}

/**
 * Roads named in the 2556 plan's road lists (RESEARCH §6), matched on BMA's ROAD_NAME exactly
 * (optionally followed by a parenthetical alias). Connector lanes such as
 * "ซอยสุขุมวิท 21 เชื่อมสุขุมวิท 23" are deliberately NOT matched.
 */
function listedClass(name: string): BakedRoadProps['listedClass'] {
  const n = name.replace(/\s+/g, ' ').trim();
  const soi = (k: number) => new RegExp(`^(?:ถนน|ซอย|ซ\\.) ?สุขุมวิท ?${k}(?: ?\\([^)]*\\))?$`).test(n);
  if (n === 'ถนนสุขุมวิท') return '>=30';
  if (/^ถนนพระราม ?(?:ที่ ?)?4$/.test(n)) return '>=30';
  if (/^ถนนรัชดาภิเษก$/.test(n)) return '>=30'; // the Sukhumvit–Rama III section is the one in the bbox
  if (n === 'ถนนอโศกมนตรี' || soi(21)) return '16-29.99';
  if (soi(39)) return '16-29.99';
  return null;
}

const EN_NAMES: Record<string, string> = {
  ถนนสุขุมวิท: 'Sukhumvit Road',
  ถนนอโศกมนตรี: 'Asok Montri Road (Soi Sukhumvit 21)',
  'ถนนสุขุมวิท 21 (อโศก)': 'Asok Montri Road (Soi Sukhumvit 21)',
  'ถนนสุขุมวิท 39 (ซอยพร้อมพงษ์)': 'Soi Sukhumvit 39 (Phrom Phong)',
  'ถนนสุขุมวิท 55 (ซอยทองหล่อ)': 'Thong Lo Road (Soi Sukhumvit 55)',
  'ซอยสุขุมวิท 22 (ซอยสายน้ำทิพย์)': 'Soi Sukhumvit 22 (Sai Nam Thip)',
  ถนนรัชดาภิเษก: 'Ratchadaphisek Road',
  ถนนเพชรบุรีตัดใหม่: 'New Phetchaburi Road',
  ถนนเพลินจิต: 'Phloen Chit Road',
  ถนนวิทยุ: 'Witthayu (Wireless) Road',
  ถนนดวงพิทักษ์: 'Duang Phithak Road',
  ซอยพร้อมจิตร: 'Soi Phrom Chit',
  ซอยพร้อมศรี: 'Soi Phrom Si',
};

/** Light transliteration for common names so the UI can show an English label. */
function englishName(name: string): string | undefined {
  const n = name.replace(/\s+/g, ' ').trim();
  if (EN_NAMES[n]) return EN_NAMES[n];
  if (/^ถนนพระราม ?(?:ที่ ?)?4$/.test(n)) return 'Rama IV Road';
  let m = /^(?:ถนน|ซอย|ซ\.)? ?สุขุมวิท ?(\d+(?:\/\d+)?)(?: ?\(.+\))?$/.exec(n);
  if (m) return `Soi Sukhumvit ${m[1]}`;
  m = /^(?:ซอย)?ทองหล่อ ?(\d+)$/.exec(n);
  if (m) return `Soi Thong Lo ${m[1]}`;
  return undefined;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? Math.round(x * 100) / 100 : null;
}

export async function bakeRoads() {
  log('roads: BMA road GIS layers 0–2');
  const features: GeoJSON.Feature<GeoJSON.LineString | GeoJSON.MultiLineString, BakedRoadProps>[] =
    [];
  for (const layer of [0, 1, 2]) {
    const raw = await queryAll(
      ROAD_URL.replace('{layer}', String(layer)),
      'OBJECTID,ROAD_NAME,ROAD_START,ROAD_END,ROAD_WIDTH,SURFACE_WIDTH',
      `roads/${layer}`,
    );
    for (const f of raw) {
      const g = f.geometry;
      const p = f.properties ?? {};
      if (!g || (g.type !== 'LineString' && g.type !== 'MultiLineString')) continue;
      const name = String(p.ROAD_NAME ?? '').replace(/\s+/g, ' ').trim();
      const props: BakedRoadProps = {
        id: `bma:${layer}/${p.OBJECTID}`,
        name,
        rowWidthM: num(p.ROAD_WIDTH),
        surfaceWidthM: num(p.SURFACE_WIDTH),
        listedClass: listedClass(name),
        source: 'bma_road_gis',
      };
      const en = englishName(name);
      if (en) props.nameEn = en;
      if (p.ROAD_START) props.roadStart = String(p.ROAD_START).trim();
      if (p.ROAD_END) props.roadEnd = String(p.ROAD_END).trim();
      // Clip to the bbox (+ ~200 m) — BMA records are whole roads that run far outside the study area.
      const lines = (g.type === 'LineString' ? [g.coordinates] : g.coordinates).flatMap((l) => clipLine(l, CLIP));
      if (!lines.length) continue;
      const simp = lines.map((l) => simplify(l, 0.3));
      const geom =
        simp.length === 1
          ? { type: 'LineString' as const, coordinates: simp[0]! }
          : { type: 'MultiLineString' as const, coordinates: simp };
      features.push({ type: 'Feature', geometry: roundCoords(geom), properties: props });
    }
    await sleep(800);
  }
  return { type: 'FeatureCollection' as const, features };
}
