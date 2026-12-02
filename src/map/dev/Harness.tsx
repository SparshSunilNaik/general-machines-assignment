/**
 * DEV-ONLY harness for <SiteMap/>: open http://localhost:5173/src/map/dev/harness.html under `npx vite`.
 * Not wired into src/main.tsx. Uses a FAKE envelope/design (dev/fakeEnvelope.ts), never the engine.
 */
import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import SiteMap from '../index';
import type { EnvelopeRuleId, LngLat } from '../../contracts/engine';
import type { SiteMapProps } from '../../contracts/map';
import { SOI22_RING, CONCAVE_L_RING } from '../../contracts/fixtures/plots';
import { fakeDesign, fakeEnvelope } from './fakeEnvelope';

type Mode = SiteMapProps['cameraPreset']['mode'];

function Harness() {
  const q = new URLSearchParams(location.search);
  const [plot, setPlot] = useState<LngLat[] | null>(q.get('empty') ? null : SOI22_RING);
  const [frontage, setFrontage] = useState<number[]>([3]);
  const [drawId, setDrawId] = useState(0);
  const [showEnvelope, setShowEnvelope] = useState(q.get('env') !== '0');
  const [showDesign, setShowDesign] = useState(q.get('design') === '1');
  const [showZoning, setShowZoning] = useState(q.get('zoning') === '1');
  const [showContext, setShowContext] = useState(true);
  const [basemap, setBasemap] = useState<'streets' | 'satellite'>(q.get('sat') ? 'satellite' : 'streets');
  const [rules, setRules] = useState<Partial<Record<EnvelopeRuleId, boolean>>>(q.get('rules') ? { road_setback: true, bma_all_round_space: true } : {});
  const [cam, setCam] = useState<{ id: number; mode: Mode }>({ id: 0, mode: 'plot_overview' });
  const [info, setInfo] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [edits, setEdits] = useState(0);

  const envelope = useMemo(() => (plot && plot.length >= 3 ? fakeEnvelope(plot, frontage) : null), [plot, frontage]);
  const design = useMemo(() => (plot && plot.length >= 3 ? fakeDesign(plot) : null), [plot]);

  const btn = (label: string, on: () => void, active = false) => (
    <button onClick={on} style={{ padding: '4px 8px', fontWeight: active ? 700 : 400, background: active ? '#dbeafe' : '#fff', border: '1px solid #cbd5e1', borderRadius: 4 }}>
      {label}
    </button>
  );
  const camBtn = (m: Mode) => btn(m, () => setCam((c) => ({ id: c.id + 1, mode: m })));

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr auto', height: '100vh', fontFamily: 'system-ui', fontSize: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: 8, borderBottom: '1px solid #e2e8f0' }} data-testid="toolbar">
        <strong style={{ alignSelf: 'center' }}>SiteMap harness (DEV FAKE envelope)</strong>
        {btn('Draw', () => setDrawId((d) => d + 1))}
        {btn('Soi 22', () => {
          setPlot(SOI22_RING);
          setFrontage([3]);
        })}
        {btn('Concave L', () => {
          setPlot(CONCAVE_L_RING);
          setFrontage([0]);
        })}
        {btn('Envelope', () => setShowEnvelope((v) => !v), showEnvelope)}
        {btn('Design', () => setShowDesign((v) => !v), showDesign)}
        {btn('Zoning', () => setShowZoning((v) => !v), showZoning)}
        {btn('Context', () => setShowContext((v) => !v), showContext)}
        {btn('Satellite', () => setBasemap((b) => (b === 'satellite' ? 'streets' : 'satellite')), basemap === 'satellite')}
        {btn('Rules', () => setRules((r) => (r.road_setback ? {} : { road_setback: true, bma_all_round_space: true, height_plane_2to1: false })), !!rules.road_setback)}
        {camBtn('plot_overview')}
        {camBtn('top_down')}
        {camBtn('street_level')}
        {camBtn('fit_envelope')}
      </div>
      <div style={{ position: 'relative', minHeight: 0 }}>
        <SiteMap
          plot={plot}
          onPlotChange={(r) => {
            (window as unknown as { __lastRing?: LngLat[] }).__lastRing = r;
            setPlot(r);
            setEdits((n) => n + 1);
          }}
          drawRequestId={drawId}
          frontageEdges={frontage}
          onEdgeClick={(i) => setFrontage((f) => (f.includes(i) ? f.filter((x) => x !== i) : [...f, i]))}
          highlightedEdges={[]}
          envelope={envelope}
          showEnvelope={showEnvelope}
          design={design}
          showDesign={showDesign}
          visibleRuleLayers={rules}
          showZoning={showZoning}
          showContext={showContext}
          basemap={basemap}
          cameraPreset={cam}
          onFeatureInfo={(i) => setInfo(i ? `${i.kind}: ${JSON.stringify(i.properties)}` : '')}
          onStatus={(s) => setStatus(`${s.state}${s.message ? ': ' + s.message : ''}`)}
        />
      </div>
      <div style={{ padding: '4px 8px', borderTop: '1px solid #e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        <span data-testid="status">{status}</span> · edits <span data-testid="edits">{edits}</span> · frontage [{frontage.join(',')}] ·{' '}
        <span data-testid="info">{info}</span>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Harness />
  </StrictMode>,
);
