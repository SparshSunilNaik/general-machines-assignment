/**
 * MAP CONTRACT — frozen v1. Owned by the coordinator.
 * src/map exports a React component `<SiteMap {...SiteMapProps} />` (default export of src/map/index.ts).
 * The app (src/app) owns state; the map is controlled and reports user edits through callbacks.
 */
import type { Design, Envelope, EnvelopeRuleId, LngLat, MultiPolygonLngLat } from './engine';

export interface SiteMapProps {
  /** Current plot ring (unclosed). null ⇒ draw mode prompt. */
  plot: LngLat[] | null;
  /** Called on draw finish and on every vertex drag/insert/delete (throttle to rAF inside the map). */
  onPlotChange: (ring: LngLat[]) => void;
  /** Start a fresh polygon drawing. Incrementing this number triggers draw mode. */
  drawRequestId: number;

  /** Edges currently marked as road frontage; clicking an edge label calls onEdgeClick. */
  frontageEdges: number[];
  onEdgeClick: (edgeIndex: number) => void;
  /** Edge index → issue (e.g. self-intersection) to highlight in red. */
  highlightedEdges?: number[];

  envelope: Envelope | null; // the regime currently shown
  showEnvelope: boolean;
  design: Design | null; // selected design massing
  showDesign: boolean;
  /** Per-rule exclusion bands drawn on the ground. */
  visibleRuleLayers: Partial<Record<EnvelopeRuleId, boolean>>;

  showZoning: boolean;
  showContext: boolean; // neighbouring buildings
  basemap: 'streets' | 'satellite';

  /** Changing this value animates the camera (fly-to). */
  cameraPreset: { id: number; mode: 'plot_overview' | 'top_down' | 'street_level' | 'fit_envelope' };

  /** Optional: click on a context building or road shows its provenance (height source etc.). */
  onFeatureInfo?: (info: { kind: 'building' | 'road' | 'zone'; properties: Record<string, unknown> } | null) => void;
  /** Reports map readiness and data-loading problems to the app shell. */
  onStatus?: (s: { state: 'loading' | 'ready' | 'error'; message?: string }) => void;
}

/** Baked public/data files (produced by scripts/bake, consumed by map + engine). */
export interface BakedBuildingProps {
  id: string; // 'osm:way/123'
  name?: string;
  heightM: number;
  heightSource: 'osm_height' | 'osm_levels' | 'estimated';
  levels?: number;
}

export interface BakedRoadProps {
  id: string;
  name: string; // Thai name as published
  nameEn?: string;
  rowWidthM: number | null; // BMA ROAD_WIDTH (indicative)
  surfaceWidthM: number | null;
  roadStart?: string;
  roadEnd?: string;
  listedClass?: '10-11.99' | '12-15.99' | '16-29.99' | '>=30' | null; // plan 2556 road list
  source: 'bma_road_gis' | 'osm';
}

export interface DataManifest {
  generatedAt: string;
  bbox: [number, number, number, number];
  sources: { file: string; source: string; url: string; fetchedAt: string; licence: string; features: number }[];
}

export type { MultiPolygonLngLat };
