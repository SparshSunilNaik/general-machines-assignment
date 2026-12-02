import { useCallback, useMemo, useState, type ReactNode } from 'react';
import SiteMap from '../map';
import { IconChevron, IconCube, IconEye, IconGlobe, IconLayers, IconTarget, IconZone, IconBuilding, IconX } from './components/icons';
import { ms } from './lib/format';
import { ENVELOPE_RULES, ENVELOPE_RULE_ORDER, USES } from './lib/labels';
import { RULE_COLOURS } from './lib/ruleColours';
import { useApp, type CameraMode } from './store';

const CAMERAS: { id: CameraMode; label: string; title: string }[] = [
  { id: 'plot_overview', label: 'Overview', title: 'Oblique view of the plot and its neighbours' },
  { id: 'top_down', label: 'Top', title: 'Plan view from above' },
  { id: 'street_level', label: 'Street', title: 'Eye level from the frontage road' },
  { id: 'fit_envelope', label: 'Fit', title: 'Frame the full envelope' },
];

export function MapStage() {
  const ring = useApp((s) => s.ring);
  const setRing = useApp((s) => s.setRing);
  const drawRequestId = useApp((s) => s.drawRequestId);
  const frontages = useApp((s) => s.frontages);
  const toggleFrontage = useApp((s) => s.toggleFrontage);
  const result = useApp((s) => s.result);
  const regime = useApp((s) => s.regime);
  const setRegime = useApp((s) => s.setRegime);
  const selectedId = useApp((s) => s.selectedDesignId);
  const layers = useApp((s) => s.layers);
  const setLayer = useApp((s) => s.setLayer);
  const ruleLayers = useApp((s) => s.ruleLayers);
  const basemap = useApp((s) => s.basemap);
  const setBasemap = useApp((s) => s.setBasemap);
  const camera = useApp((s) => s.camera);
  const flyTo = useApp((s) => s.flyTo);
  const focusEdge = useApp((s) => s.focusEdge);
  const setMapStatus = useApp((s) => s.setMapStatus);
  const featureInfo = useApp((s) => s.featureInfo);
  const setFeatureInfo = useApp((s) => s.setFeatureInfo);

  const frontageEdges = useMemo(() => frontages.map((f) => f.edgeIndex), [frontages]);
  const highlightedEdges = useMemo(() => {
    const set = new Set<number>();
    for (const i of result?.issues ?? []) if (i.at?.edge != null) set.add(i.at.edge);
    if (focusEdge != null && (result?.issues ?? []).some((i) => i.at?.edge === focusEdge)) set.add(focusEdge);
    return [...set];
  }, [result, focusEdge]);
  const envelope = result?.envelopes?.[regime] ?? null;
  const design = result?.designs.find((d) => d.id === selectedId && d.feasible) ?? null;
  // Only show the design massing when it belongs to the regime being shown.
  const shownDesign = design && design.regime === regime ? design : null;

  const onStatus = useCallback((s: { state: 'loading' | 'ready' | 'error'; message?: string }) => setMapStatus(s), [setMapStatus]);
  const onFeatureInfo = useCallback((f: Parameters<typeof setFeatureInfo>[0]) => setFeatureInfo(f), [setFeatureInfo]);

  return (
    <>
      <div className="map-host">
        <SiteMap
          plot={ring}
          onPlotChange={setRing}
          drawRequestId={drawRequestId}
          frontageEdges={frontageEdges}
          onEdgeClick={toggleFrontage}
          highlightedEdges={highlightedEdges}
          envelope={envelope}
          showEnvelope={layers.envelope}
          design={shownDesign}
          showDesign={layers.design}
          visibleRuleLayers={ruleLayers}
          showZoning={layers.zoning}
          showContext={layers.context}
          basemap={basemap}
          cameraPreset={camera}
          onFeatureInfo={onFeatureInfo}
          onStatus={onStatus}
        />
      </div>

      <div className="map-toolbar" role="toolbar" aria-label="Map controls">
        <div className="glass toolgroup">
          <div className="seg" role="group" aria-label="Envelope regime">
            <button type="button" className="seg-btn" aria-pressed={regime === 'low_rise'} onClick={() => setRegime('low_rise')} title="Height to roof deck below 23 m and floor area below 10,000 m²">
              Low-rise<span className="lbl-long"> &lt; 23 m</span>
            </button>
            <button type="button" className="seg-btn" aria-pressed={regime === 'high_rise'} onClick={() => setRegime('high_rise')} title="MR33 high-rise rules apply">
              High-rise
            </button>
          </div>
        </div>

        <div className="glass toolgroup" role="group" aria-label="Layers">
          <ToolToggle on={layers.envelope} onChange={(v) => setLayer('envelope', v)} icon={<IconCube size={14} />} label="Envelope" />
          <ToolToggle on={layers.design} onChange={(v) => setLayer('design', v)} icon={<IconBuilding size={14} />} label="Design" />
          <ToolToggle on={layers.zoning} onChange={(v) => setLayer('zoning', v)} icon={<IconZone size={14} />} label="Zoning" />
          <ToolToggle on={layers.context} onChange={(v) => setLayer('context', v)} icon={<IconLayers size={14} />} label="Context" />
          <span className="toolsep" aria-hidden />
          <button
            type="button"
            className="toolbtn"
            aria-pressed={basemap === 'satellite'}
            onClick={() => setBasemap(basemap === 'satellite' ? 'streets' : 'satellite')}
            title="Toggle satellite imagery (Esri World Imagery, 5 Mar 2026)"
          >
            <IconGlobe size={14} />
            <span className="lbl">Satellite</span>
          </button>
        </div>

        <div className="glass toolgroup toolgroup--camera" role="group" aria-label="Camera">
          <IconEye size={14} style={{ margin: '0 4px', color: 'var(--ink-3)' }} />
          {CAMERAS.map((c) => (
            <button key={c.id} type="button" className="toolbtn" title={c.title} aria-pressed={camera.mode === c.id} onClick={() => flyTo(c.id)}>
              {c.id === 'fit_envelope' ? <IconTarget size={14} /> : null}
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {!ring && (
        <div className="glass map-hint" role="status">
          Click to place the plot’s corners · double-click to finish
        </div>
      )}

      {featureInfo && (
        <div className="glass feature-info" role="dialog" aria-label="Feature details">
          <div className="row-between" style={{ marginBottom: 6 }}>
            <b style={{ textTransform: 'capitalize' }}>{featureInfo.kind}</b>
            <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label="Close" onClick={() => setFeatureInfo(null)}>
              <IconX size={12} />
            </button>
          </div>
          <dl className="kv">
            {Object.entries(featureInfo.properties)
              .filter(([, v]) => v != null && v !== '')
              .slice(0, 10)
              .map(([k, v]) => (
                <FragmentKV key={k} k={k} v={String(v)} />
              ))}
          </dl>
        </div>
      )}

      <StatusPill />
      <Legend />
    </>
  );
}

function FragmentKV({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </>
  );
}

function ToolToggle({ on, onChange, icon, label }: { on: boolean; onChange: (v: boolean) => void; icon: ReactNode; label: string }) {
  return (
    <button type="button" className="toolbtn" aria-pressed={on} onClick={() => onChange(!on)} title={`${on ? 'Hide' : 'Show'} ${label.toLowerCase()}`}>
      {icon}
      <span className="lbl">{label}</span>
    </button>
  );
}

function StatusPill() {
  const status = useApp((s) => s.status);
  const lastMs = useApp((s) => s.lastMs);
  const error = useApp((s) => s.error);
  const mode = useApp((s) => s.engineMode);
  const mapStatus = useApp((s) => s.mapStatus);
  const ring = useApp((s) => s.ring);

  let dot = 'dot';
  let text: string;
  if (mapStatus.state === 'error') {
    dot = 'dot dot--err';
    text = `Map: ${mapStatus.message ?? 'failed to load'}`;
  } else if (status === 'error') {
    dot = 'dot dot--err';
    text = error ?? 'Engine error';
  } else if (!ring) {
    dot = 'dot dot--dev';
    text = 'Waiting for a plot';
  } else if (status === 'computing') {
    dot = 'dot dot--busy';
    text = 'Computing…';
  } else if (lastMs != null) {
    dot = mode === 'fixture' ? 'dot dot--dev' : 'dot';
    text = `Computed in ${ms(lastMs)}${mode === 'fixture' ? ' · fixture data' : ''}`;
  } else {
    dot = 'dot dot--busy';
    text = mode === 'connecting' ? 'Starting engine…' : 'Ready';
  }
  return (
    <div className="glass map-status" role="status" aria-live="polite" data-testid="compute-ms" data-ms={status === 'idle' && lastMs != null ? lastMs.toFixed(1) : undefined}>
      <span className={dot} aria-hidden />
      {text}
    </div>
  );
}

function Legend() {
  const ruleLayers = useApp((s) => s.ruleLayers);
  const layers = useApp((s) => s.layers);
  const visibleRules = ENVELOPE_RULE_ORDER.filter((id) => ruleLayers[id]);
  // Collapsed by default: an open legend over the map intercepts drawing clicks on ordinary laptop screens
  // (found by the e2e suite at 1366×768 — vertices were silently lost). Users open it when they need it.
  const [open] = useState(false);
  return (
    <details className="glass legend disclosure" open={open}>
      <summary>
        Legend <IconChevron size={11} />
      </summary>
      <ul>
        <li>
          <span className="sw sw--plot" /> Plot outline
        </li>
        <li>
          <span className="sw sw--frontage" /> Road frontage edge
        </li>
        {layers.envelope && (
          <li>
            <span className="sw sw--envelope" /> Allowed envelope
          </li>
        )}
        {visibleRules.map((id) => (
          <li key={id}>
            <span className="sw" style={{ background: RULE_COLOURS[id], opacity: 0.75 }} /> {ENVELOPE_RULES[id].label} band
          </li>
        ))}
        {layers.design && (
          <>
            <li className="legend-sep" aria-hidden />
            <li className="legend-grid">
              {(['residential', 'hotel', 'office', 'lobby_amenity', 'parking', 'plant'] as const).map((u) => (
                <span key={u} className="row" style={{ gap: 6 }}>
                  <span className="sw" style={{ background: USES[u].colour }} /> {USES[u].label}
                </span>
              ))}
            </li>
            <li>
              <span className="sw sw--basement" /> Basement outline
            </li>
          </>
        )}
        {layers.context && (
          <>
            <li className="legend-sep" aria-hidden />
            <li>
              <span className="sw sw--measured" /> Context: measured height
            </li>
            <li>
              <span className="sw sw--estimated" /> Context: estimated height
            </li>
          </>
        )}
      </ul>
    </details>
  );
}
