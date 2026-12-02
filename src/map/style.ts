/**
 * Basemap styles, attribution strings and the overlay layer stack.
 *
 * - 'streets': OpenFreeMap Liberty (no key). Its own 3D buildings are hidden; ours (baked, with provenance) replace them.
 * - 'satellite': Esri World Imagery raster inserted below the basemap labels, toggled by visibility so the
 *   style (and with it the drawing and 3D layers) never reloads.
 * - Fallback: a built-in minimal style (background + baked roads + buildings) if Liberty does not load in time.
 */
import type {
  FilterSpecification,
  LayerSpecification,
  Map as MLMap,
  StyleSpecification,
} from 'maplibre-gl';
import type { EnvelopeRuleId } from '../contracts/engine';

export const STREETS_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const STYLE_TIMEOUT_MS = 8_000;

export const ATTR = {
  osm: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  ofm: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>',
  bma: 'Zoning &amp; roads: BMA City Planning Dept (สำนักผังเมือง กทม.)',
  esri: 'Powered by <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> | Esri, Vantor, Earthstar Geographics, and the GIS User Community',
};

export const ESRI_TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Context building palette. Estimated heights are lighter and translucent so they read as uncertain. */
export const BUILDING_COLOURS = {
  measured: '#A8A29A',
  measuredOpacity: 0.92,
  estimated: '#D9D4CB',
  estimatedOpacity: 0.5,
};

/** Single source of truth for rule-band colours (the app legend and inputs import this). Muted so status colours stay loudest. */
export const RULE_COLOURS: Record<EnvelopeRuleId, string> = {
  road_setback: '#d98c4a',
  height_plane_2to1: '#c45a7a',
  boundary_openings: '#7c8fc4',
  bma_all_round_space: '#5aa39a',
  highrise_6m: '#8a6cc4',
  water_setback: '#4a95d9',
};

export const RULE_LABELS: Record<EnvelopeRuleId, string> = {
  road_setback: 'Road setback',
  height_plane_2to1: '2:1 height plane',
  boundary_openings: 'Boundary openings',
  bma_all_round_space: 'BMA all-round space',
  highrise_6m: 'High-rise 6 m',
  water_setback: 'Water setback',
};

export const FRONTAGE_COLOUR = '#F97316';
export const PLOT_COLOUR = '#0F172A';
export const ISSUE_COLOUR = '#DC2626';

/** Source ids */
export const SRC = {
  buildings: 'gm-buildings',
  roads: 'gm-roads',
  zoning: 'gm-zoning',
  plot: 'gm-plot',
  edges: 'gm-edges',
  rules: 'gm-rules',
  esri: 'gm-esri',
} as const;

/** Layer ids */
export const LYR = {
  esri: 'gm-esri',
  zoningFill: 'gm-zoning-fill',
  zoningLine: 'gm-zoning-line',
  roadsBand: 'gm-roads-band',
  roadsHit: 'gm-roads-hit',
  ruleFill: (r: EnvelopeRuleId) => `gm-rule-${r}`,
  ruleLine: (r: EnvelopeRuleId) => `gm-rule-${r}-line`,
  plotFill: 'gm-plot-fill',
  bldMeasured: 'gm-bld-measured',
  bldEstimated: 'gm-bld-estimated',
  bldNear: 'gm-bld-near',
  edgesHit: 'gm-edges-hit',
  edgesLine: 'gm-edges-line',
} as const;

/** Minimal offline style: our own data only, no external tiles or glyphs. */
export function fallbackStyle(): StyleSpecification {
  return {
    version: 8,
    name: 'gm-fallback',
    sources: {},
    layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#EEECE7' } }],
  };
}

export async function loadStreetsStyle(signal: AbortSignal): Promise<StyleSpecification> {
  const res = await fetch(STREETS_STYLE_URL, { signal });
  if (!res.ok) throw new Error(`Basemap style HTTP ${res.status}`);
  return (await res.json()) as StyleSpecification;
}

/** Hide the basemap's merged, id-less 3D buildings (85 % default to 5 m); ours carry real provenance. */
export function prepareStreetsStyle(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((l) => {
    if (l.type === 'fill-extrusion') return { ...l, layout: { ...(l.layout ?? {}), visibility: 'none' as const } };
    // Point-of-interest icons compete with the plot geometry; keep road and place labels only.
    if (l.type === 'symbol' && /^poi/.test(l.id)) return { ...l, layout: { ...(l.layout ?? {}), visibility: 'none' as const } };
    return l;
  });
  return { ...style, layers };
}

/** First symbol layer id (overlays and imagery go beneath the labels). */
export function firstSymbolLayer(map: MLMap): string | undefined {
  return map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
}

/** Metres → pixels at zoom z (512 px tiles) for line widths that track a real width. */
export function metresWidth(prop: unknown, lat: number): unknown {
  const mpp0 = (40_075_016.686 * Math.cos((lat * Math.PI) / 180)) / 512; // metres/pixel at z0
  return ['interpolate', ['exponential', 2], ['zoom'], 12, ['/', prop, mpp0 / 2 ** 12], 22, ['/', prop, mpp0 / 2 ** 22]];
}

export const measuredFilter: FilterSpecification = ['!=', ['get', 'heightSource'], 'estimated'];
export const estimatedFilter: FilterSpecification = ['==', ['get', 'heightSource'], 'estimated'];

export function buildingLayers(): LayerSpecification[] {
  const base = ['coalesce', ['get', 'minHeightM'], 0];
  return [
    {
      id: LYR.bldMeasured,
      type: 'fill-extrusion',
      source: SRC.buildings,
      filter: measuredFilter,
      minzoom: 13,
      paint: {
        'fill-extrusion-color': BUILDING_COLOURS.measured,
        'fill-extrusion-height': ['get', 'heightM'],
        'fill-extrusion-base': base as never,
        'fill-extrusion-opacity': BUILDING_COLOURS.measuredOpacity,
        'fill-extrusion-vertical-gradient': true,
      },
    },
    {
      // Buildings immediately around the plot, drawn faint so they never hide the envelope or design.
      // Membership is set by the controller via setFilter (fill-extrusion-opacity is not data-driven).
      id: LYR.bldNear,
      type: 'fill-extrusion',
      source: SRC.buildings,
      filter: ['==', ['get', 'id'], '__none__'],
      minzoom: 13,
      paint: {
        'fill-extrusion-color': BUILDING_COLOURS.measured,
        'fill-extrusion-height': ['get', 'heightM'],
        'fill-extrusion-base': base as never,
        'fill-extrusion-opacity': 0.28,
        'fill-extrusion-vertical-gradient': false,
      },
    },
    {
      id: LYR.bldEstimated,
      type: 'fill-extrusion',
      source: SRC.buildings,
      filter: estimatedFilter,
      minzoom: 13,
      paint: {
        'fill-extrusion-color': BUILDING_COLOURS.estimated,
        'fill-extrusion-height': ['get', 'heightM'],
        'fill-extrusion-base': base as never,
        'fill-extrusion-opacity': BUILDING_COLOURS.estimatedOpacity,
        'fill-extrusion-vertical-gradient': false,
      },
    },
  ];
}

/** Diagonal hatch pattern (premultiplied RGBA) for rule bands. */
export function hatchImage(hex: string, size = 16): { width: number; height: number; data: Uint8Array } {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = (x + y) % size;
      const stripe = d < 3 ? 1 : d < 4 ? 0.5 : 0;
      const a = stripe * 0.85 + 0.12; // light tint everywhere, strong stripes
      const i = (y * size + x) * 4;
      data[i] = Math.round(r * a);
      data[i + 1] = Math.round(g * a);
      data[i + 2] = Math.round(b * a);
      data[i + 3] = Math.round(255 * a);
    }
  }
  return { width: size, height: size, data };
}
