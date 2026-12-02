/**
 * Application state (zustand). Holds the editable EngineInput pieces (as UI drafts), UI state, and the
 * latest EngineResult. `buildEngineInput` is the single place where drafts become the frozen contract.
 */
import { create } from 'zustand';
import type {
  BuildingTypeId,
  DesignParams,
  EngineInput,
  EngineResult,
  EnvelopeRuleId,
  FrontageInput,
  InputSource,
  Interval,
  LngLat,
  Regime,
} from '../contracts/engine';
import type { SiteMapProps } from '../contracts/map';
import { ALL_RULES_ON, SOI22_FRONTAGE, SOI22_INPUT } from '../contracts/fixtures/plots';
import { DESIGN_DEFAULTS } from '../../spec/rules-spec';
import { fromRaiNganWah, type RaiNganWah } from './lib/format';
import { measureRing, remapEdgeIndex } from './lib/geo';

// ───────────────────────────── drafts (UI-side input shapes) ─────────────────────────────

export interface WidthDraft {
  mode: 'single' | 'range';
  value: number | null;
  min: number | null;
  max: number | null;
  source: InputSource;
}

export interface ConnectorDraft {
  name: string;
  row: WidthDraft;
  /** When true the narrowest ROW en route takes the frontage ROW's VALUE (the route usually runs along it). */
  continuitySameAsFrontage: boolean;
  /** Source of the route width when linked. Independent of the frontage source: a survey at the plot does not
   *  establish the width along the whole route (MR33 ข้อ 2). Never 'user_survey' unless routeVerified. */
  continuitySource: InputSource;
  /** User explicitly confirms the route keeps at least this width all the way (survey/title). */
  routeVerified: boolean;
  continuity: WidthDraft;
}

/** Route-continuity width draft actually evaluated (value linked or own; source independent). */
export function continuityDraft(f: FrontageDraft): WidthDraft | null {
  const c = f.connector;
  if (!c) return null;
  const base: WidthDraft = c.continuitySameAsFrontage ? { ...f.row, source: c.continuitySource } : c.continuity;
  return c.routeVerified ? { ...base, source: 'user_survey' } : base;
}

export interface FrontageDraft {
  edgeIndex: number;
  roadName: string;
  isPublic: boolean;
  isPublicSource: InputSource;
  row: WidthDraft;
  connector: ConnectorDraft | null;
}

/** D22: an indicative BMA GIS width v becomes [v − 1.5, v + 1.5] m. */
export const GIS_TOLERANCE_M = 1.5;
/** A width nobody has entered is evaluated across a wide plausible range (each rule at its worst case). */
export const UNKNOWN_ROW: Interval = { min: 3, max: 40 };

export function widthToInterval(d: WidthDraft): { interval: Interval; known: boolean } {
  if (d.mode === 'single') {
    if (d.value == null || !Number.isFinite(d.value) || d.value <= 0) return { interval: UNKNOWN_ROW, known: false };
    if (d.source === 'official_gis') {
      return {
        interval: { min: Math.max(0, d.value - GIS_TOLERANCE_M), max: d.value + GIS_TOLERANCE_M },
        known: true,
      };
    }
    return { interval: { min: d.value, max: d.value }, known: true };
  }
  const lo = d.min;
  const hi = d.max;
  if (lo == null || hi == null || !Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0 || hi <= 0)
    return { interval: UNKNOWN_ROW, known: false };
  return { interval: { min: Math.min(lo, hi), max: Math.max(lo, hi) }, known: true };
}

function draftToFrontage(f: FrontageDraft): FrontageInput {
  const row = widthToInterval(f.row);
  return {
    edgeIndex: f.edgeIndex,
    roadName: f.roadName,
    isPublic: f.isPublic,
    isPublicSource: f.isPublicSource,
    rowWidthM: row.interval,
    rowWidthSource: row.known ? f.row.source : 'default',
    connector: f.connector
      ? (() => {
          const c = widthToInterval(f.connector.row);
          const contDraft = continuityDraft(f)!;
          const k = widthToInterval(contDraft);
          return {
            name: f.connector.name,
            rowWidthM: c.interval,
            source: c.known ? f.connector.row.source : 'default',
            continuousMinRowM: k.interval,
            continuousSource: k.known ? contDraft.source : 'default',
          };
        })()
      : null,
  };
}

/** Demo frontage, expressed as the draft a user would have typed (11.0 m from BMA GIS ⇒ 9.5–12.5 m). */
export function demoFrontageDraft(): FrontageDraft {
  const f = SOI22_FRONTAGE;
  return {
    edgeIndex: f.edgeIndex,
    roadName: f.roadName,
    isPublic: f.isPublic,
    isPublicSource: f.isPublicSource,
    row: { mode: 'single', value: 11, min: f.rowWidthM.min, max: f.rowWidthM.max, source: 'official_gis' },
    connector: f.connector
      ? {
          name: f.connector.name,
          row: { mode: 'range', value: 31, min: f.connector.rowWidthM.min, max: f.connector.rowWidthM.max, source: f.connector.source },
          continuitySameAsFrontage: true,
          continuitySource: f.connector.continuousSource,
          routeVerified: false,
          continuity: { mode: 'single', value: 11, min: 9.5, max: 12.5, source: f.connector.continuousSource },
        }
      : null,
  };
}

function newFrontageDraft(edgeIndex: number): FrontageDraft {
  return {
    edgeIndex,
    roadName: '',
    isPublic: true,
    isPublicSource: 'default',
    row: { mode: 'single', value: null, min: null, max: null, source: 'user_survey' },
    connector: null,
  };
}

// ───────────────────────────── design parameters ─────────────────────────────

export function defaultDesignParams(t: BuildingTypeId): DesignParams {
  return {
    groundStoreyHeightM: DESIGN_DEFAULTS.groundStoreyHeightM,
    typicalStoreyHeightM: DESIGN_DEFAULTS.typicalStoreyHeightM[t],
    parapetAndPlantM: 1.5,
    netToGross: DESIGN_DEFAULTS.netToGrossEfficiency[t],
    avgUnitNetM2: DESIGN_DEFAULTS.avgUnitNetM2[t],
    parkingGrossM2PerStall: DESIGN_DEFAULTS.parkingGrossM2PerStall,
    balconyShareOfResidentialGross: 0.08,
    towerMaxDepthM: 22,
    permeableShareOfOpenSpace: 0.5,
  };
}

// ───────────────────────────── state ─────────────────────────────

export type EngineMode = 'connecting' | 'engine' | 'fixture' | 'unavailable';
export type CameraMode = SiteMapProps['cameraPreset']['mode'];

export interface Layers {
  envelope: boolean;
  design: boolean;
  zoning: boolean;
  context: boolean;
}

export interface AppState {
  // inputs
  ring: LngLat[] | null;
  deed: RaiNganWah | null;
  frontages: FrontageDraft[];
  buildingType: BuildingTypeId;
  enabledRules: Record<EnvelopeRuleId, boolean>;
  cornerMode: EngineInput['options']['cornerMode'];
  designOverrides: Partial<DesignParams>;
  inputVersion: number;

  // UI
  regime: Regime;
  selectedDesignId: string | null;
  layers: Layers;
  ruleLayers: Partial<Record<EnvelopeRuleId, boolean>>;
  basemap: SiteMapProps['basemap'];
  camera: SiteMapProps['cameraPreset'];
  drawRequestId: number;
  rightTab: 'results' | 'rules';
  mobileTab: 'inputs' | 'map' | 'results';
  drawerOpen: boolean;
  focusEdge: number | null;
  mapStatus: { state: 'loading' | 'ready' | 'error'; message?: string };
  featureInfo: { kind: 'building' | 'road' | 'zone'; properties: Record<string, unknown> } | null;

  // engine
  result: EngineResult | null;
  resultForVersion: number;
  status: 'idle' | 'computing' | 'error';
  error: string | null;
  lastMs: number | null;
  engineMode: EngineMode;
}

export interface AppActions {
  setRing: (ring: LngLat[]) => void;
  requestDraw: () => void;
  loadDemo: () => void;
  setDeed: (d: RaiNganWah | null) => void;
  toggleFrontage: (edgeIndex: number) => void;
  updateFrontage: (edgeIndex: number, patch: Partial<FrontageDraft>) => void;
  setBuildingType: (t: BuildingTypeId) => void;
  setDesignParam: <K extends keyof DesignParams>(k: K, v: DesignParams[K] | undefined) => void;
  resetDesignParams: () => void;
  setRuleEnabled: (id: EnvelopeRuleId, on: boolean) => void;
  enableAllRules: () => void;
  setRuleLayer: (id: EnvelopeRuleId, on: boolean) => void;
  setCornerMode: (m: EngineInput['options']['cornerMode']) => void;

  setRegime: (r: Regime) => void;
  selectDesign: (id: string) => void;
  setLayer: (k: keyof Layers, on: boolean) => void;
  setBasemap: (b: SiteMapProps['basemap']) => void;
  flyTo: (mode: CameraMode) => void;
  setRightTab: (t: AppState['rightTab']) => void;
  setMobileTab: (t: AppState['mobileTab']) => void;
  setDrawerOpen: (open: boolean) => void;
  setFocusEdge: (e: number | null) => void;
  setMapStatus: (s: AppState['mapStatus']) => void;
  setFeatureInfo: (f: AppState['featureInfo']) => void;

  engineComputing: () => void;
  engineResult: (r: EngineResult, ms: number, mode: EngineMode, forVersion: number) => void;
  engineError: (message: string, mode?: EngineMode) => void;
  setEngineMode: (m: EngineMode) => void;
}

const bump = (s: AppState) => ({ inputVersion: s.inputVersion + 1 });

const demoInputs = () => ({
  ring: SOI22_INPUT.plot.ring.map((p) => [p[0], p[1]] as LngLat),
  deed: null,
  frontages: [demoFrontageDraft()],
  buildingType: SOI22_INPUT.buildingType,
  enabledRules: { ...ALL_RULES_ON } as Record<EnvelopeRuleId, boolean>,
  cornerMode: SOI22_INPUT.options.cornerMode,
  designOverrides: {},
});

export const useApp = create<AppState & AppActions>()((set, get) => ({
  ...demoInputs(),
  inputVersion: 1,

  regime: 'high_rise',
  selectedDesignId: null,
  layers: { envelope: true, design: true, zoning: false, context: true },
  ruleLayers: {},
  basemap: 'streets',
  camera: { id: 1, mode: 'plot_overview' },
  drawRequestId: 0,
  rightTab: 'results',
  mobileTab: 'map',
  drawerOpen: false,
  focusEdge: null,
  mapStatus: { state: 'loading' },
  featureInfo: null,

  result: null,
  resultForVersion: 0,
  status: 'idle',
  error: null,
  lastMs: null,
  engineMode: 'connecting',

  setRing: (ring) =>
    set((s) => {
      const prev = s.ring;
      let frontages = s.frontages;
      if (prev && prev.length !== ring.length) {
        // Vertex inserted/removed: keep each frontage on the edge that now occupies its place.
        const seen = new Set<number>();
        frontages = s.frontages.flatMap((f) => {
          const idx = remapEdgeIndex(prev, ring, f.edgeIndex);
          if (idx == null || seen.has(idx)) return [];
          seen.add(idx);
          return [{ ...f, edgeIndex: idx }];
        });
      }
      return { ring, frontages, ...bump(s) };
    }),

  requestDraw: () =>
    set((s) => ({
      ring: null,
      frontages: [],
      deed: null,
      drawRequestId: s.drawRequestId + 1,
      result: null,
      selectedDesignId: null,
      mobileTab: 'map',
      ...bump(s),
    })),

  loadDemo: () =>
    set((s) => ({
      ...demoInputs(),
      camera: { id: s.camera.id + 1, mode: 'plot_overview' },
      selectedDesignId: null,
      ...bump(s),
    })),

  setDeed: (deed) => set((s) => ({ deed, ...bump(s) })),

  toggleFrontage: (edgeIndex) =>
    set((s) => {
      const exists = s.frontages.some((f) => f.edgeIndex === edgeIndex);
      const frontages = exists
        ? s.frontages.filter((f) => f.edgeIndex !== edgeIndex)
        : [...s.frontages, newFrontageDraft(edgeIndex)].sort((a, b) => a.edgeIndex - b.edgeIndex);
      return { frontages, focusEdge: exists ? null : edgeIndex, ...bump(s) };
    }),

  updateFrontage: (edgeIndex, patch) =>
    set((s) => ({
      frontages: s.frontages.map((f) => (f.edgeIndex === edgeIndex ? { ...f, ...patch } : f)),
      ...bump(s),
    })),

  setBuildingType: (buildingType) =>
    set((s) => (s.buildingType === buildingType ? s : { buildingType, designOverrides: {}, ...bump(s) })),

  setDesignParam: (k, v) =>
    set((s) => {
      const next = { ...s.designOverrides };
      if (v === undefined) delete next[k];
      else next[k] = v;
      return { designOverrides: next, ...bump(s) };
    }),
  resetDesignParams: () => set((s) => ({ designOverrides: {}, ...bump(s) })),

  setRuleEnabled: (id, on) => set((s) => ({ enabledRules: { ...s.enabledRules, [id]: on }, ...bump(s) })),
  enableAllRules: () => set((s) => ({ enabledRules: { ...ALL_RULES_ON }, ...bump(s) })),
  setRuleLayer: (id, on) => set((s) => ({ ruleLayers: { ...s.ruleLayers, [id]: on } })),
  setCornerMode: (cornerMode) => set((s) => ({ cornerMode, ...bump(s) })),

  setRegime: (regime) =>
    set((s) => {
      // Keep the selected design consistent with the regime being shown.
      const d = s.result?.designs.find((x) => x.id === s.selectedDesignId);
      if (d && d.regime === regime) return { regime };
      const match = s.result?.designs.find((x) => x.regime === regime && x.feasible) ?? s.result?.designs.find((x) => x.regime === regime);
      return { regime, selectedDesignId: match?.id ?? s.selectedDesignId };
    }),
  selectDesign: (id) =>
    set((s) => {
      const d = s.result?.designs.find((x) => x.id === id);
      return { selectedDesignId: id, regime: d?.regime ?? s.regime };
    }),
  setLayer: (k, on) => set((s) => ({ layers: { ...s.layers, [k]: on } })),
  setBasemap: (basemap) => set({ basemap }),
  flyTo: (mode) => set((s) => ({ camera: { id: s.camera.id + 1, mode } })),
  setRightTab: (rightTab) => set({ rightTab }),
  setMobileTab: (mobileTab) => set({ mobileTab }),
  setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
  setFocusEdge: (focusEdge) => set({ focusEdge }),
  setMapStatus: (mapStatus) => set({ mapStatus }),
  setFeatureInfo: (featureInfo) => set({ featureInfo }),

  engineComputing: () => set({ status: 'computing' }),
  engineResult: (result, ms, engineMode, forVersion) =>
    set((s) => {
      let selectedDesignId = s.selectedDesignId;
      let regime = s.regime;
      if (!result.designs.some((d) => d.id === selectedDesignId)) {
        const pick =
          result.designs.find((d) => d.regime === regime && d.feasible) ??
          result.designs.find((d) => d.feasible) ??
          result.designs[0];
        selectedDesignId = pick?.id ?? null;
        regime = pick?.regime ?? regime;
      }
      return {
        result,
        resultForVersion: forVersion,
        lastMs: ms,
        engineMode,
        status: get().inputVersion === forVersion ? 'idle' : 'computing',
        error: null,
        selectedDesignId,
        regime,
      };
    }),
  engineError: (error, mode) => set((s) => ({ status: 'error', error, engineMode: mode ?? s.engineMode })),
  setEngineMode: (engineMode) => set({ engineMode }),
}));

// ───────────────────────────── derived ─────────────────────────────

export function deedAreaM2(deed: RaiNganWah | null): number | null {
  if (!deed) return null;
  const m2 = fromRaiNganWah(deed);
  return m2 > 0 ? m2 : null;
}

/** Drafts → the frozen EngineInput contract. Returns null when there is no plot to analyse. */
export function buildEngineInput(s: AppState): EngineInput | null {
  if (!s.ring || s.ring.length < 3) return null;
  const overrides = Object.keys(s.designOverrides).length ? { ...s.designOverrides } : undefined;
  return {
    plot: { ring: s.ring, deedAreaM2: deedAreaM2(s.deed) },
    frontages: s.frontages.map(draftToFrontage),
    buildingType: s.buildingType,
    options: {
      enabledEnvelopeRules: { ...s.enabledRules },
      cornerMode: s.cornerMode,
      ...(overrides ? { designParams: overrides } : {}),
    },
  };
}

/** UI-side plot measures (instant), preferring the engine's authoritative summary when present. */
export function useLocalPlot() {
  const ring = useApp((s) => s.ring);
  return measureRing(ring);
}
