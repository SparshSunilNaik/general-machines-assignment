/**
 * Imperative owner of the MapLibre map, the terra-draw editor, the overlay layers and the three.js massing
 * layer. The React component (SiteMap.tsx) only forwards props here; `update()` diffs them and touches only
 * what changed.
 */
import {
  LngLat as MLLngLat,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  ScaleControl,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatBoundsLike,
  type Map as MLMap,
  type MapGeoJSONFeature,
  type StyleSpecification,
  type FilterSpecification,
} from 'maplibre-gl';
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, type HexColor } from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import type { EnvelopeRuleId, LngLat } from '../contracts/engine';
import type { SiteMapProps } from '../contracts/map';
import {
  boundsOf,
  closeRing,
  interiorPoint,
  multiPolygonPoints,
  offsetLngLat,
  openRing,
  ringCentroid,
  ringEdges,
  sameRing,
  type EdgeInfo,
} from './geometry';
import {
  ATTR,
  buildingLayers,
  ESRI_TILES,
  fallbackStyle,
  firstSymbolLayer,
  FRONTAGE_COLOUR,
  hatchImage,
  ISSUE_COLOUR,
  loadStreetsStyle,
  LYR,
  metresWidth,
  PLOT_COLOUR,
  prepareStreetsStyle,
  RULE_COLOURS,
  SRC,
  measuredFilter,
  estimatedFilter,
  STYLE_TIMEOUT_MS,
} from './style';
import { MassingLayer } from './three-layer';
// MapLibre 6 locates its worker next to its own module; bundlers move that module, so point at it explicitly.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

setWorkerUrl(maplibreWorkerUrl);

const DEMO_CENTER: LngLat = [100.5654, 13.7325];
/** Edges shorter than this get a number-only label. */
const SHORT_EDGE_M = 8;
const DEBUG = typeof location !== 'undefined' && /[?&]mapdebug\b/.test(location.search);
const RULE_IDS: EnvelopeRuleId[] = [
  'road_setback',
  'height_plane_2to1',
  'boundary_openings',
  'bma_all_round_space',
  'highrise_6m',
  'water_setback',
];
const DATA_BASE = `${import.meta.env.BASE_URL}data/`;
const EMPTY_FC: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

type Props = SiteMapProps;

export function webgl2Available(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export class SiteMapController {
  private readonly container: HTMLElement;
  private props: Props;
  private map: MLMap | null = null;
  private draw: TerraDraw | null = null;
  private readonly massing = new MassingLayer();
  private destroyed = false;
  private ready = false;
  private usingFallbackStyle = false;

  // drawing state
  private featureId: string | number | null = null;
  private lastEmitted: LngLat[] | null = null;
  private drawing = false;
  /** The click that closes a polygon also reaches MapLibre's click handler; ignore it. */
  private finishedAt = 0;
  private ringBeforeDraw: LngLat[] | null = null;
  private emitRaf = 0;
  private lastDrawRequest: number;
  private lastCameraPreset: number;

  // derived
  private edges: EdgeInfo[] = [];
  private edgeMarkers: Marker[] = [];
  private zoneMarkers: Marker[] = [];
  private selectedBuilding: string | number | null = null;
  private zoningData: GeoJSON.FeatureCollection | null = null;

  constructor(container: HTMLElement, props: Props) {
    this.container = container;
    this.props = props;
    this.lastDrawRequest = props.drawRequestId;
    this.lastCameraPreset = props.cameraPreset.id;
    void this.init();
  }

  private get cb() {
    return this.props;
  }

  // ───────────────────────────── lifecycle ─────────────────────────────

  private async init() {
    this.cb.onStatus?.({ state: 'loading' });
    if (!webgl2Available()) {
      this.fail('WebGL 2 is not available in this browser, so the 3D map cannot be shown. Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration enabled.');
      return;
    }

    const dataPromise = this.loadData();
    let style: StyleSpecification;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), STYLE_TIMEOUT_MS);
    try {
      style = prepareStreetsStyle(await loadStreetsStyle(ctl.signal));
    } catch {
      style = fallbackStyle();
      this.usingFallbackStyle = true;
    } finally {
      clearTimeout(timer);
    }
    if (this.destroyed) return;

    const start = this.props.plot?.length ? ringCentroid(this.props.plot) : DEMO_CENTER;
    let map: MLMap;
    try {
      map = new MapLibreMap({
        container: this.container,
        style,
        center: start,
        zoom: 17,
        pitch: 55,
        bearing: -17,
        maxPitch: 85,
        attributionControl: { compact: false, customAttribution: [ATTR.osm, ATTR.bma] },
        canvasContextAttributes: { antialias: true },
        fadeDuration: 0,
      });
    } catch (e) {
      this.fail(`The map could not start: ${String((e as Error)?.message ?? e)}`);
      return;
    }
    this.map = map;
    // Test/debug hook (always on): the e2e suite projects plot vertices to pixels through it.
    (window as unknown as { __map?: MLMap }).__map = map;
    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-right');
    map.on('move', () => this.placeEdgeLabels());

    // If the style itself fails to load (e.g. glyph/sprite/tiles down), keep going: our layers are independent.
    let loaded = false;
    const styleTimer = setTimeout(() => {
      if (!loaded && !this.destroyed && !this.usingFallbackStyle) {
        this.usingFallbackStyle = true;
        map.setStyle(fallbackStyle());
        map.once('style.load', () => void this.onStyleReady(dataPromise));
      }
    }, STYLE_TIMEOUT_MS);
    map.once('load', () => {
      loaded = true;
      clearTimeout(styleTimer);
      void this.onStyleReady(dataPromise);
    });
  }

  private styleReadyOnce = false;
  private async onStyleReady(dataPromise: Promise<void>) {
    if (this.styleReadyOnce || this.destroyed || !this.map) return;
    this.styleReadyOnce = true;
    const map = this.map;
    this.addSourcesAndLayers();
    this.initDraw();
    this.bindEvents();
    try {
      await dataPromise;
    } catch (e) {
      this.cb.onStatus?.({ state: 'error', message: `Context data failed to load: ${String((e as Error)?.message ?? e)}` });
    }
    if (this.destroyed) return;
    this.ready = true;
    this.applyAll();
    map.triggerRepaint();
    if (!this.dataError) {
      this.cb.onStatus?.({
        state: 'ready',
        ...(this.usingFallbackStyle ? { message: 'Basemap unavailable — showing the built-in offline map (baked roads and buildings).' } : {}),
      });
    }
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.emitRaf);
    for (const m of this.edgeMarkers) m.remove();
    for (const m of this.zoneMarkers) m.remove();
    try {
      this.draw?.stop();
    } catch {
      /* already stopped */
    }
    const w = window as unknown as { __map?: MLMap };
    if (this.map && w.__map === this.map) delete w.__map;
    this.map?.remove();
    this.map = null;
  }

  private fail(message: string) {
    const div = document.createElement('div');
    div.className = 'gm-map-error';
    div.setAttribute('role', 'alert');
    div.textContent = message;
    this.container.appendChild(div);
    this.cb.onStatus?.({ state: 'error', message });
  }

  // ───────────────────────────── data ─────────────────────────────

  private dataError = false;
  private data: { buildings: GeoJSON.FeatureCollection; roads: GeoJSON.FeatureCollection; zoning: GeoJSON.FeatureCollection } | null = null;

  private async loadData() {
    const get = async (f: string) => {
      const r = await fetch(DATA_BASE + f);
      if (!r.ok) throw new Error(`${f}: HTTP ${r.status}`);
      return (await r.json()) as GeoJSON.FeatureCollection;
    };
    const [buildings, roads, zoning] = await Promise.allSettled([get('buildings.geojson'), get('roads.geojson'), get('zoning.geojson')]);
    const val = (r: PromiseSettledResult<GeoJSON.FeatureCollection>) => (r.status === 'fulfilled' ? r.value : EMPTY_FC);
    this.data = { buildings: val(buildings), roads: val(roads), zoning: val(zoning) };
    this.zoningData = this.data.zoning;
    const failed = [buildings, roads, zoning].filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
    if (failed.length) {
      this.dataError = true;
      this.cb.onStatus?.({ state: 'error', message: `Some context data failed to load (${failed.map((f) => String(f.reason?.message ?? f.reason)).join('; ')}). The map still works.` });
    }
    if (this.map?.getSource(SRC.buildings)) this.pushData();
  }

  private pushData() {
    const map = this.map;
    if (!map || !this.data) return;
    (map.getSource(SRC.buildings) as GeoJSONSource | undefined)?.setData(this.data.buildings);
    (map.getSource(SRC.roads) as GeoJSONSource | undefined)?.setData(this.data.roads);
    (map.getSource(SRC.zoning) as GeoJSONSource | undefined)?.setData(this.data.zoning);
    this.buildZoneMarkers();
    this.nearCentre = null;
    this.refreshNearBuildings(this.props?.plot ?? null);
  }

  // ───────────────────────── near-plot context fade ─────────────────────────

  /** Buildings whose footprint centroid lies within NEAR_RADIUS_M of the plot centroid are drawn faint. */
  private nearCentre: LngLat | null = null;
  private refreshNearBuildings(plot: LngLat[] | null) {
    const map = this.map;
    if (!map || !this.data || !map.getLayer(LYR.bldNear)) return;
    const NEAR_RADIUS_M = 75;
    const c = plot && plot.length >= 3 ? ringCentroid(plot) : null;
    if (c && this.nearCentre) {
      const dx = (c[0] - this.nearCentre[0]) * 111_320 * Math.cos((c[1] * Math.PI) / 180);
      const dy = (c[1] - this.nearCentre[1]) * 110_574;
      if (Math.hypot(dx, dy) < 5) return; // unchanged enough — avoid re-filtering every drag frame
    }
    this.nearCentre = c;
    const ids: string[] = [];
    if (c) {
      const kx = 111_320 * Math.cos((c[1] * Math.PI) / 180);
      for (const f of this.data.buildings.features) {
        const g = f.geometry;
        const ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0]?.[0] : undefined;
        if (!ring || !ring.length) continue;
        let x = 0, y = 0;
        for (const pt of ring) { x += pt[0]!; y += pt[1]!; }
        x /= ring.length; y /= ring.length;
        if (Math.hypot((x - c[0]) * kx, (y - c[1]) * 110_574) <= NEAR_RADIUS_M) ids.push(String(f.properties?.id ?? ''));
      }
    }
    const inNear = ['in', ['get', 'id'], ['literal', ids]] as unknown as FilterSpecification;
    map.setFilter(LYR.bldNear, ids.length ? inNear : ['==', ['get', 'id'], '__none__']);
    map.setFilter(LYR.bldMeasured, ['all', measuredFilter, ['!', inNear]] as unknown as FilterSpecification);
    map.setFilter(LYR.bldEstimated, ['all', estimatedFilter, ['!', inNear]] as unknown as FilterSpecification);
  }

  // ───────────────────────────── layers ─────────────────────────────

  private addSourcesAndLayers() {
    const map = this.map!;
    const beforeLabels = firstSymbolLayer(map);
    const lat = DEMO_CENTER[1];

    map.addSource(SRC.esri, {
      type: 'raster',
      tiles: [ESRI_TILES],
      tileSize: 256,
      maxzoom: 19,
      attribution: ATTR.esri,
    });
    map.addLayer({ id: LYR.esri, type: 'raster', source: SRC.esri, layout: { visibility: 'none' } }, beforeLabels);

    map.addSource(SRC.zoning, { type: 'geojson', data: EMPTY_FC, attribution: ATTR.bma });
    map.addLayer(
      {
        id: LYR.zoningFill,
        type: 'fill',
        source: SRC.zoning,
        layout: { visibility: 'none' },
        paint: { 'fill-color': ['coalesce', ['get', 'colour'], '#8A5A2E'], 'fill-opacity': 0.16 },
      },
      beforeLabels,
    );
    map.addLayer(
      {
        id: LYR.zoningLine,
        type: 'line',
        source: SRC.zoning,
        layout: { visibility: 'none', 'line-join': 'round' },
        paint: { 'line-color': ['coalesce', ['get', 'colour'], '#8A5A2E'], 'line-width': 1.6, 'line-opacity': 0.8, 'line-dasharray': [3, 2] },
      },
      beforeLabels,
    );

    map.addSource(SRC.roads, { type: 'geojson', data: EMPTY_FC, attribution: ATTR.bma });
    // Legal ROW as a band (only in the offline style, where there is no basemap road network).
    map.addLayer(
      {
        id: LYR.roadsBand,
        type: 'line',
        source: SRC.roads,
        layout: { visibility: this.usingFallbackStyle ? 'visible' : 'none', 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#FFFFFF',
          'line-width': metresWidth(['coalesce', ['get', 'rowWidthM'], ['get', 'surfaceWidthM'], 6], lat) as never,
        },
      },
      beforeLabels,
    );
    map.addLayer({
      id: LYR.roadsHit,
      type: 'line',
      source: SRC.roads,
      paint: { 'line-color': '#000000', 'line-opacity': 0, 'line-width': 10 },
    });

    map.addSource(SRC.rules, { type: 'geojson', data: EMPTY_FC });
    for (const r of RULE_IDS) {
      const img = `gm-hatch-${r}`;
      if (!map.hasImage(img)) map.addImage(img, hatchImage(RULE_COLOURS[r]), { pixelRatio: 2 });
      map.addLayer({
        id: LYR.ruleFill(r),
        type: 'fill',
        source: SRC.rules,
        filter: ['==', ['get', 'ruleId'], r],
        layout: { visibility: 'none' },
        paint: { 'fill-pattern': img, 'fill-opacity': 0.9 },
      });
      map.addLayer({
        id: LYR.ruleLine(r),
        type: 'line',
        source: SRC.rules,
        filter: ['==', ['get', 'ruleId'], r],
        layout: { visibility: 'none' },
        paint: { 'line-color': RULE_COLOURS[r], 'line-width': 1.2, 'line-opacity': 0.9 },
      });
    }

    map.addSource(SRC.plot, { type: 'geojson', data: EMPTY_FC });
    map.addLayer({
      id: LYR.plotFill,
      type: 'fill',
      source: SRC.plot,
      paint: { 'fill-color': '#2563EB', 'fill-opacity': 0.07 },
    });

    map.addSource(SRC.buildings, { type: 'geojson', data: EMPTY_FC, attribution: ATTR.osm, promoteId: 'id' });
    for (const l of buildingLayers()) map.addLayer(l);
    map.setPaintProperty(LYR.bldMeasured, 'fill-extrusion-color', [
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      '#F59E0B',
      '#A8A29A',
    ]);
    map.setPaintProperty(LYR.bldEstimated, 'fill-extrusion-color', [
      'case',
      ['boolean', ['feature-state', 'selected'], false],
      '#FBBF24',
      '#D9D4CB',
    ]);

    map.addLayer(this.massing);

    map.addSource(SRC.edges, { type: 'geojson', data: EMPTY_FC });
    map.addLayer({
      id: LYR.edgesLine,
      type: 'line',
      source: SRC.edges,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['case', ['get', 'issue'], ISSUE_COLOUR, ['get', 'frontage'], FRONTAGE_COLOUR, PLOT_COLOUR],
        'line-width': ['case', ['get', 'frontage'], 6, ['get', 'issue'], 4, 2],
        'line-opacity': 0.95,
      },
    });
    map.addLayer({
      id: LYR.edgesHit,
      type: 'line',
      source: SRC.edges,
      paint: { 'line-color': '#000000', 'line-opacity': 0, 'line-width': 16 },
    });

    if (this.data) this.pushData();
  }

  // ───────────────────────────── drawing ─────────────────────────────

  private initDraw() {
    const map = this.map!;
    const c = (s: string) => s as HexColor;
    const draw = new TerraDraw({
      adapter: new TerraDrawMapLibreGLAdapter({ map, coordinatePrecision: 9 }),
      modes: [
        new TerraDrawPolygonMode({
          styles: {
            fillColor: c('#2563EB'),
            fillOpacity: 0.12,
            outlineColor: c('#1D4ED8'),
            outlineWidth: 2,
            closingPointColor: c('#FFFFFF'),
            closingPointOutlineColor: c('#1D4ED8'),
            closingPointWidth: 6,
            closingPointOutlineWidth: 2,
            coordinatePointColor: c('#FFFFFF'),
            coordinatePointOutlineColor: c('#1D4ED8'),
            coordinatePointWidth: 4,
            coordinatePointOutlineWidth: 2,
          },
          showCoordinatePoints: false,
        }),
        new TerraDrawSelectMode({
          allowManualDeselection: false,
          keyEvents: { deselect: null, delete: null, rotate: null, scale: null },
          dragEventThrottle: 0,
          flags: {
            polygon: {
              feature: {
                draggable: true,
                selfIntersectable: true,
                coordinates: { draggable: true, midpoints: true, deletable: true },
              },
            },
          },
          styles: {
            selectedPolygonColor: c('#2563EB'),
            selectedPolygonFillOpacity: 0.04,
            selectedPolygonOutlineColor: c('#1D4ED8'),
            selectedPolygonOutlineWidth: 1,
            selectionPointColor: c('#FFFFFF'),
            selectionPointOutlineColor: c('#0F172A'),
            selectionPointWidth: 5,
            selectionPointOutlineWidth: 2,
            midPointColor: c('#1D4ED8'),
            midPointOutlineColor: c('#FFFFFF'),
            midPointWidth: 3,
            midPointOutlineWidth: 1,
          },
        }),
      ],
    });
    draw.start();
    this.draw = draw;

    draw.on('finish', (id, ctx) => {
      if (DEBUG) console.log('[dbg] finish', id, JSON.stringify(ctx), JSON.stringify(draw.getSnapshotFeature(id)?.geometry));
      if (ctx.mode === 'polygon') {
        this.drawing = false;
        this.finishedAt = performance.now();
        // Keep exactly one plot feature.
        // (only other plot polygons — never terra-draw's own guidance/coordinate points)
        const others = draw
          .getSnapshot()
          .filter((f) => f.id !== id && f.geometry.type === 'Polygon' && f.properties.mode === 'polygon')
          .map((f) => f.id!);
        if (others.length) draw.removeFeatures(others);
        this.featureId = id;
        draw.setMode('select');
        draw.selectFeature(id);
        this.emitFromDraw(true);
        this.refreshEdges();
      } else if (ctx.mode === 'select') {
        this.emitFromDraw(true);
      }
    });
    draw.on('change', (ids, type, ctx) => {
      if (DEBUG) console.log('[dbg] change', type, JSON.stringify(ids), JSON.stringify(ctx ?? {}), draw.getMode());
      if (ctx && 'origin' in ctx && ctx.origin === 'api') return; // our own programmatic edits
      if (this.drawing || type !== 'update' || this.featureId === null || !ids.includes(this.featureId)) return;
      this.emitFromDraw(false);
    });

    // Esc while drawing restores the previous plot.
    this.container.addEventListener('keydown', this.onKeyDown);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this.drawing || !this.draw) return;
    this.drawing = false;
    this.draw.setMode('select');
    this.featureId = null;
    this.syncDrawFromProps(this.ringBeforeDraw);
    this.refreshEdges();
  };

  private readRing(): LngLat[] | null {
    if (!this.draw || this.featureId === null) return null;
    const f = this.draw.getSnapshotFeature(this.featureId);
    if (!f || f.geometry.type !== 'Polygon') return null;
    const ring = (f.geometry.coordinates[0] ?? []) as LngLat[];
    return openRing(ring.map((p) => [p[0], p[1]] as LngLat));
  }

  /** Emit the edited ring, throttled to one call per animation frame (immediate on finish). */
  private emitFromDraw(immediate: boolean) {
    const send = () => {
      this.emitRaf = 0;
      const ring = this.readRing();
      if (!ring || ring.length < 3) return;
      if (sameRing(ring, this.lastEmitted)) return;
      this.lastEmitted = ring;
      this.props.onPlotChange(ring);
    };
    if (immediate) {
      cancelAnimationFrame(this.emitRaf);
      send();
    } else if (!this.emitRaf) {
      this.emitRaf = requestAnimationFrame(send);
    }
  }

  /** Make the terra-draw feature match `ring` (external change such as "load demo"). */
  private syncDrawFromProps(ring: LngLat[] | null) {
    const draw = this.draw;
    if (!draw) return;
    if (!ring || ring.length < 3) {
      if (this.featureId !== null && draw.hasFeature(this.featureId)) draw.removeFeatures([this.featureId]);
      this.featureId = null;
      return;
    }
    const geometry: GeoJSON.Polygon = { type: 'Polygon', coordinates: [closeRing(ring)] };
    if (this.featureId !== null && draw.hasFeature(this.featureId)) {
      try {
        draw.updateFeatureGeometry(this.featureId, geometry);
      } catch (e) {
        // terra-draw may be mid-gesture on this feature; the next prop update will reconcile.
        if (DEBUG) console.log('[dbg] updateFeatureGeometry skipped', String(e));
        return;
      }
    } else {
      if (draw.getMode() !== 'select') draw.setMode('select');
      const id = draw.getFeatureId();
      const res = draw.addFeatures([{ id, type: 'Feature', geometry, properties: { mode: 'polygon' } }]);
      if (!res[0]?.valid) {
        // Self-intersecting or otherwise invalid for terra-draw: still show edges/3D, just not editable.
        this.featureId = null;
        return;
      }
      this.featureId = id;
    }
    if (draw.getMode() !== 'select') draw.setMode('select');
    try {
      draw.selectFeature(this.featureId!);
    } catch {
      /* already selected */
    }
    this.lastEmitted = ring;
  }

  private startDrawing() {
    const draw = this.draw;
    if (!draw) return;
    this.ringBeforeDraw = this.props.plot;
    if (this.featureId !== null && draw.hasFeature(this.featureId)) {
      try {
        draw.deselectFeature(this.featureId);
      } catch {
        /* not selected */
      }
      draw.removeFeatures([this.featureId]);
    }
    this.featureId = null;
    this.drawing = true;
    draw.setMode('polygon');
    this.refreshEdges();
    this.container.focus({ preventScroll: true });
  }

  // ───────────────────────────── events ─────────────────────────────

  private bindEvents() {
    const map = this.map!;
    const hoverLayers = [LYR.edgesHit, LYR.bldMeasured, LYR.bldEstimated, LYR.roadsHit];
    for (const l of hoverLayers) {
      map.on('mouseenter', l, () => {
        if (!this.drawing) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', l, () => {
        map.getCanvas().style.cursor = '';
      });
    }
    map.on('click', (e) => {
      if (this.drawing || performance.now() - this.finishedAt < 400) return;
      const layers: string[] = [LYR.edgesHit, LYR.bldMeasured, LYR.bldEstimated, LYR.roadsHit];
      if (this.props.showZoning) layers.push(LYR.zoningFill);
      const present = layers.filter((l) => map.getLayer(l));
      const feats = map.queryRenderedFeatures(e.point, { layers: present });
      const pick = (ids: string[]) => feats.find((f) => ids.includes(f.layer.id));
      const edge = pick([LYR.edgesHit]);
      if (edge) {
        this.props.onEdgeClick(Number(edge.properties.index));
        return;
      }
      const bld = pick([LYR.bldMeasured, LYR.bldEstimated]);
      if (bld) {
        this.selectBuilding(bld);
        this.props.onFeatureInfo?.({ kind: 'building', properties: { ...bld.properties } });
        return;
      }
      this.selectBuilding(null);
      const road = pick([LYR.roadsHit]);
      if (road) {
        this.props.onFeatureInfo?.({ kind: 'road', properties: { ...road.properties } });
        return;
      }
      const zone = pick([LYR.zoningFill]);
      if (zone) {
        this.props.onFeatureInfo?.({ kind: 'zone', properties: { ...zone.properties } });
        return;
      }
      this.props.onFeatureInfo?.(null);
    });
  }

  private selectBuilding(f: MapGeoJSONFeature | null) {
    const map = this.map!;
    if (this.selectedBuilding !== null) map.setFeatureState({ source: SRC.buildings, id: this.selectedBuilding }, { selected: false });
    this.selectedBuilding = f?.id ?? null;
    if (this.selectedBuilding !== null) map.setFeatureState({ source: SRC.buildings, id: this.selectedBuilding }, { selected: true });
  }

  // ───────────────────────────── props ─────────────────────────────

  update(next: Props) {
    const prev = this.props;
    this.props = next;
    if (!this.ready) return;
    try {
      this.apply(prev, next);
    } catch (e) {
      // Never take the React tree down because of one bad geometry; report it instead.
      console.error('[SiteMap] update failed', e);
      this.props.onStatus?.({ state: 'error', message: `Map update failed: ${String((e as Error)?.message ?? e)}` });
    }
  }

  private applyAll() {
    const p = this.props;
    this.syncDrawFromProps(p.plot);
    this.apply(null, p);
    if (p.drawRequestId !== this.lastDrawRequest) {
      this.lastDrawRequest = p.drawRequestId;
      this.startDrawing();
    }
  }

  private apply(prev: Props | null, p: Props) {
    const map = this.map!;
    const changed = <K extends keyof Props>(k: K) => !prev || prev[k] !== p[k];

    if (prev && p.drawRequestId !== this.lastDrawRequest) {
      this.lastDrawRequest = p.drawRequestId;
      this.startDrawing();
    }

    if (changed('plot')) {
      if (!this.drawing && !sameRing(p.plot, this.lastEmitted)) this.syncDrawFromProps(p.plot);
      if (p.plot && p.plot.length >= 3) this.massing.setOrigin(ringCentroid(p.plot));
      this.refreshNearBuildings(p.plot);
    }
    if (changed('plot') || changed('frontageEdges') || changed('highlightedEdges')) this.refreshEdges();

    if (changed('envelope') || changed('design')) {
      this.massing.setEnvelope(p.envelope);
      this.massing.setDesign(p.design);
    }
    if (changed('showEnvelope') || changed('showDesign')) this.massing.setVisibility(p.showEnvelope, p.showDesign);

    if (changed('envelope') || changed('visibleRuleLayers')) this.refreshRules();

    if (changed('showZoning')) {
      const v = p.showZoning ? 'visible' : 'none';
      map.setLayoutProperty(LYR.zoningFill, 'visibility', v);
      map.setLayoutProperty(LYR.zoningLine, 'visibility', v);
      for (const m of this.zoneMarkers) m.getElement().style.display = p.showZoning ? '' : 'none';
    }
    if (changed('showContext')) {
      const v = p.showContext ? 'visible' : 'none';
      map.setLayoutProperty(LYR.bldMeasured, 'visibility', v);
      map.setLayoutProperty(LYR.bldEstimated, 'visibility', v);
      map.setLayoutProperty(LYR.bldNear, 'visibility', v);
    }
    if (changed('basemap')) map.setLayoutProperty(LYR.esri, 'visibility', p.basemap === 'satellite' ? 'visible' : 'none');

    if (prev && p.cameraPreset.id !== this.lastCameraPreset) {
      this.lastCameraPreset = p.cameraPreset.id;
      this.flyTo(p.cameraPreset.mode);
    } else if (!prev) {
      this.lastCameraPreset = p.cameraPreset.id;
    }
  }

  private refreshEdges() {
    const map = this.map;
    if (!map) return;
    const p = this.props;
    const ring = this.drawing ? null : p.plot && p.plot.length >= 3 ? openRing(p.plot) : null;
    const frontage = new Set(p.frontageEdges);
    const issues = new Set(p.highlightedEdges ?? []);
    this.edges = ring ? ringEdges(ring, 5) : [];
    const fc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: this.edges.map((e) => ({
        type: 'Feature',
        properties: { index: e.index, frontage: frontage.has(e.index), issue: issues.has(e.index), lengthM: e.lengthM },
        geometry: { type: 'LineString', coordinates: [e.a, e.b] },
      })),
    };
    (map.getSource(SRC.edges) as GeoJSONSource | undefined)?.setData(fc);
    (map.getSource(SRC.plot) as GeoJSONSource | undefined)?.setData(
      ring
        ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [closeRing(ring)] } }
        : EMPTY_FC,
    );

    // DOM labels (crisp, Thai-safe, need no glyph server, keyboard-focusable buttons). Displayed 1-based
    // ("Edge 4" = edgeIndex 3); onEdgeClick still receives the 0-based index.
    while (this.edgeMarkers.length > this.edges.length) this.edgeMarkers.pop()!.remove();
    this.edges.forEach((e, i) => {
      let m = this.edgeMarkers[i];
      if (!m) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'gm-edge-label';
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.props.onEdgeClick(Number(el.dataset.index));
        });
        m = new Marker({ element: el, anchor: 'center' }).setLngLat(e.midpoint).addTo(map);
        this.edgeMarkers[i] = m;
      } else m.setLngLat(e.midpoint);
      const el = m.getElement() as HTMLButtonElement;
      el.dataset.index = String(e.index);
      const isF = frontage.has(e.index);
      const isI = issues.has(e.index);
      const short = e.lengthM < SHORT_EDGE_M;
      el.classList.toggle('is-frontage', isF);
      el.classList.toggle('is-issue', isI);
      el.classList.toggle('is-short', short);
      // Short edges get a number-only chip so neighbouring labels don't collide.
      el.textContent = short ? `${e.index + 1}` : `Edge ${e.index + 1} · ${e.lengthM.toFixed(1)} m`;
      el.title = `Edge ${e.index + 1}, ${e.lengthM.toFixed(2)} m${isF ? ' — road frontage' : ''}${isI ? ' — has an issue' : ''}. Click to ${isF ? 'unmark' : 'mark'} as frontage.`;
      el.setAttribute('aria-label', el.title);
      el.setAttribute('aria-pressed', String(isF));
    });
    this.placeEdgeLabels();
  }

  /** Push each label outward from its edge in screen space (never on the frontage line), whatever the bearing/pitch. */
  private placeEdgeLabels() {
    const map = this.map;
    if (!map || !this.edgeMarkers.length) return;
    this.edges.forEach((e, i) => {
      const m = this.edgeMarkers[i];
      if (!m) return;
      const a = map.project(e.midpoint);
      const b = map.project(e.labelAt);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const el = m.getElement();
      const halfW = (el.offsetWidth || 60) / 2;
      const halfH = (el.offsetHeight || 20) / 2;
      const ux = dx / len;
      const uy = dy / len;
      // gap + the chip's half-extent along the outward direction, so its box clears the line
      const d = 6 + Math.abs(ux) * halfW + Math.abs(uy) * halfH;
      m.setOffset([ux * d, uy * d]);
    });
  }

  private refreshRules() {
    const map = this.map!;
    const p = this.props;
    const layers = p.envelope?.ruleLayers ?? [];
    const fc: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: layers
        .filter((l) => l.geometry.length)
        .map((l) => ({
          type: 'Feature',
          properties: { ruleId: l.ruleId, areaM2: l.areaM2 },
          geometry: { type: 'MultiPolygon', coordinates: l.geometry.map((poly) => poly.map((r) => closeRing(r))) },
        })),
    };
    (map.getSource(SRC.rules) as GeoJSONSource | undefined)?.setData(fc);
    for (const r of RULE_IDS) {
      const v = p.visibleRuleLayers[r] ? 'visible' : 'none';
      map.setLayoutProperty(LYR.ruleFill(r), 'visibility', v);
      map.setLayoutProperty(LYR.ruleLine(r), 'visibility', v);
    }
  }

  private buildZoneMarkers() {
    const map = this.map;
    if (!map || !this.zoningData) return;
    for (const m of this.zoneMarkers) m.remove();
    this.zoneMarkers = [];
    for (const f of this.zoningData.features) {
      const g = f.geometry;
      const props = f.properties ?? {};
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      // label the largest part
      let best: LngLat[][] | null = null;
      let bestN = -1;
      for (const poly of polys) {
        const n = poly[0]?.length ?? 0;
        const b = boundsOf((poly[0] ?? []) as LngLat[]);
        const size = b ? (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) : 0;
        if (size > bestN) {
          bestN = size;
          best = poly as LngLat[][];
        }
        void n;
      }
      if (!best) continue;
      const at = interiorPoint(best);
      if (!at) continue;
      const el = document.createElement('div');
      el.className = 'gm-zone-label';
      el.textContent = String(props.subzone ?? props.zone ?? '');
      el.title = `${props.subzone} — FAR ${props.far}:1, OSR ${props.osrPct} % (BMA plan 2556)`;
      el.style.setProperty('--zone', String(props.colour ?? '#8A5A2E'));
      el.style.display = this.props.showZoning ? '' : 'none';
      this.zoneMarkers.push(new Marker({ element: el, anchor: 'center' }).setLngLat(at).addTo(map));
    }
  }

  // ───────────────────────────── camera ─────────────────────────────

  private frontageEdge(): EdgeInfo | null {
    const f = this.props.frontageEdges;
    if (!this.edges.length) return null;
    const cands = this.edges.filter((e) => f.includes(e.index));
    const list = cands.length ? cands : this.edges;
    return list.reduce((a, b) => (b.lengthM > a.lengthM ? b : a));
  }

  private flyTo(mode: Props['cameraPreset']['mode']) {
    const map = this.map;
    const plot = this.props.plot;
    if (!map) return;
    const ring = plot && plot.length >= 3 ? openRing(plot) : null;
    const fe = this.frontageEdge();
    // Look at the plot from across the frontage road: camera bearing = outward normal + 180°.
    const bearing = fe ? ((fe.outwardAzimuth + 180) % 360) - (((fe.outwardAzimuth + 180) % 360) > 180 ? 360 : 0) : map.getBearing();
    const padding = { top: 80, bottom: 80, left: 80, right: 80 };
    const fit = (pts: LngLat[], pitch: number, brg: number, extraZoom = 0) => {
      const b = boundsOf(pts);
      if (!b) return;
      const cam = map.cameraForBounds(b as LngLatBoundsLike, { padding, bearing: brg, pitch });
      if (!cam) return;
      map.flyTo({ ...cam, zoom: Math.min(19.5, (cam.zoom ?? 17) + extraZoom), pitch, bearing: brg, duration: 1400, essential: true });
    };
    switch (mode) {
      case 'plot_overview':
        if (ring) fit(this.paddedPts(ring, 25), 55, bearing);
        else map.flyTo({ center: DEMO_CENTER, zoom: 17, pitch: 55, bearing: -17, duration: 1400 });
        break;
      case 'top_down':
        if (ring) fit(this.paddedPts(ring, 15), 0, 0);
        else map.flyTo({ center: DEMO_CENTER, zoom: 17, pitch: 0, bearing: 0, duration: 1200 });
        break;
      case 'street_level': {
        if (!fe || !ring) break;
        // Stand in the road at eye level, ~40 m along it from the frontage midpoint and a few metres off the
        // plot line, looking back at the plot: the facade plane and any stepping read in perspective.
        const az = (fe.outwardAzimuth * Math.PI) / 180;
        const out = [Math.sin(az), Math.cos(az)] as const; // east, north
        const along = [out[1], -out[0]] as const; // along the edge
        // Eye on the far side of the soi, past the frontage's end; aim just inside the frontage so the sight
        // line stays in the road corridor (side neighbours would otherwise block it).
        const alongM = fe.lengthM / 2 + 28;
        const from = offsetLngLat(fe.midpoint, out[0] * 8 + along[0] * alongM, out[1] * 8 + along[1] * alongM);
        const to = offsetLngLat(fe.midpoint, -out[0] * 6, -out[1] * 6);
        // Place the eye exactly (camera position + look direction), rather than deriving it from a clamped pitch.
        const dE = (to[0] - from[0]) * Math.cos((to[1] * Math.PI) / 180);
        const dN = to[1] - from[1];
        const lookBearing = (Math.atan2(dE, dN) * 180) / Math.PI;
        const cam = map.calculateCameraOptionsFromCameraLngLatAltRotation(new MLLngLat(from[0], from[1]), 2.5, lookBearing, 85);
        map.flyTo({ ...cam, duration: 1600, essential: true });
        break;
      }
      case 'fit_envelope': {
        const env = this.props.envelope;
        const pts = env ? env.storeys.flatMap((s) => multiPolygonPoints(s.geometry)) : [];
        const base = pts.length ? pts : ring ?? [];
        if (!base.length) break;
        const h = env?.maxHeightM ?? Math.max(0, ...(env?.storeys.map((s) => s.zTopM) ?? [0]));
        // A tall envelope needs a wider frame: pad the footprint by ~0.7 × height.
        fit(this.paddedPts(base, Math.max(20, h * 0.6)), 50, bearing);
        break;
      }
    }
  }

  private paddedPts(pts: LngLat[], m: number): LngLat[] {
    const b = boundsOf(pts);
    if (!b) return pts;
    return [offsetLngLat(b[0], -m, -m), offsetLngLat(b[1], m, m)];
  }
}
