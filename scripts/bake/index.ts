/**
 * Build-time data bake → public/data/*.geojson + manifest.json.
 *
 *   node --experimental-strip-types scripts/bake/index.ts [zoning] [roads] [osm]
 *
 * With no arguments every source is baked. Each source is independent: a failure keeps the previously
 * committed file and its manifest entry, so the app always has a working dataset.
 * BAKE_CACHE=<dir> caches the raw Overpass response there (to avoid re-querying while iterating).
 * OVERPASS_URL=<url> forces one Overpass endpoint.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import type { DataManifest } from '../../src/contracts/map.ts';
import { bakeRoads, bakeZoning, ROAD_URL, ZONING_URL } from './arcgis.ts';
import { bakeBuildings, bakePlatforms, loadOsm } from './osm.ts';
import { BBOX, log, OUT_DIR, writeJson, type ManifestSource } from './util.ts';

const BMA_LICENCE =
  'BMA Department of City Planning and Urban Development (สำนักผังเมือง กรุงเทพมหานคร) — public ArcGIS service, no licence stated; reference copy, the gazetted plan prevails';
const OSM_LICENCE = 'ODbL 1.0 — © OpenStreetMap contributors';

const want = new Set(process.argv.slice(2));
const all = want.size === 0;

function loadManifest(): DataManifest {
  const p = OUT_DIR + 'manifest.json';
  if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8')) as DataManifest;
  return { generatedAt: new Date().toISOString(), bbox: BBOX, sources: [] };
}

function upsert(m: DataManifest, s: ManifestSource) {
  const i = m.sources.findIndex((x) => x.file === s.file);
  if (i >= 0) m.sources[i] = s;
  else m.sources.push(s);
}

const kb = (b: number) => `${(b / 1024).toFixed(0)} kB`;

async function main() {
  const manifest = loadManifest();
  const failures: string[] = [];

  if (all || want.has('zoning')) {
    try {
      const fetchedAt = new Date().toISOString();
      const fc = await bakeZoning();
      const bytes = writeJson('zoning.geojson', fc);
      upsert(manifest, {
        file: 'zoning.geojson',
        source: 'BMA GIS — Bangkok Comprehensive Plan B.E. 2556 land-use zones (BMAGI_Planing/MapServer/1)',
        url: ZONING_URL,
        fetchedAt,
        licence: BMA_LICENCE,
        features: fc.features.length,
      });
      log(`zoning.geojson: ${fc.features.length} features, ${kb(bytes)}`);
    } catch (e) {
      failures.push(`zoning: ${String(e)}`);
    }
  }

  if (all || want.has('roads')) {
    try {
      const fetchedAt = new Date().toISOString();
      const fc = await bakeRoads();
      const bytes = writeJson('roads.geojson', fc);
      const listed = fc.features.filter((f) => f.properties.listedClass).length;
      const withRow = fc.features.filter((f) => f.properties.rowWidthM !== null).length;
      upsert(manifest, {
        file: 'roads.geojson',
        source: `BMA road GIS (ROAD_BMA/MapServer layers 0–2); ROW = ROAD_WIDTH (indicative, ${withRow}/${fc.features.length} non-null); listedClass from the 2556 plan road lists (${listed} segments)`,
        url: ROAD_URL.replace('{layer}', '{0,1,2}'),
        fetchedAt,
        licence: BMA_LICENCE,
        features: fc.features.length,
      });
      log(`roads.geojson: ${fc.features.length} features (${withRow} with ROW, ${listed} listed), ${kb(bytes)}`);
    } catch (e) {
      failures.push(`roads: ${String(e)}`);
    }
  }

  if (all || want.has('osm')) {
    try {
      const osm = await loadOsm();
      const { fc, stats } = bakeBuildings(osm);
      const bytes = writeJson('buildings.geojson', fc);
      const pct = (n: number) => ((100 * n) / Math.max(1, stats.total)).toFixed(1);
      const areaPct = ((100 * stats.footprintM2.measured) / Math.max(1, stats.footprintM2.total)).toFixed(1);
      upsert(manifest, {
        file: 'buildings.geojson',
        source:
          `${osm.source.name}: building=* and building:part=* (outlines replaced by their parts per Simple 3D Buildings). ` +
          `Height: height tag ${stats.osm_height} (${pct(stats.osm_height)} %), building:levels × 3.3 m ${stats.osm_levels} (${pct(stats.osm_levels)} %), ` +
          `ESTIMATED low-rise default ${stats.estimated} (${pct(stats.estimated)} %); measured share by footprint area ${areaPct} %. ` +
          `Dropped ${stats.droppedTiny} footprints < 15 m².` +
          (osm.source.note ? ` ${osm.source.note}` : ''),
        url: osm.source.url,
        fetchedAt: osm.source.fetchedAt,
        licence: OSM_LICENCE,
        features: fc.features.length,
      });
      log(`buildings.geojson: ${fc.features.length} features, ${kb(bytes)} — ${JSON.stringify(stats)}`);

      const pf = bakePlatforms(osm);
      const pbytes = writeJson('platforms.geojson', pf);
      upsert(manifest, {
        file: 'platforms.geojson',
        source: `${osm.source.name}: railway=platform ways (BTS/MRT), named by nearest station; underground stations without mapped platforms as station points (approximate=true)`,
        url: osm.source.url,
        fetchedAt: osm.source.fetchedAt,
        licence: OSM_LICENCE,
        features: pf.features.length,
      });
      log(`platforms.geojson: ${pf.features.length} features, ${kb(pbytes)}`);
      for (const f of pf.features) log(`  ${f.properties.network} ${f.properties.station}${f.properties.approximate ? ' (approx.)' : ''}`);
    } catch (e) {
      failures.push(`osm: ${String(e)}`);
    }
  }

  manifest.generatedAt = new Date().toISOString();
  manifest.bbox = BBOX;
  manifest.sources.sort((a, b) => a.file.localeCompare(b.file));
  writeJson('manifest.json', manifest);

  let total = 0;
  for (const s of manifest.sources) if (existsSync(OUT_DIR + s.file)) total += statSync(OUT_DIR + s.file).size;
  log(`total public/data: ${kb(total)}`);
  if (failures.length) {
    log('FAILURES (previous files kept):\n  ' + failures.join('\n  '));
    process.exitCode = 1;
  }
}

await main();
