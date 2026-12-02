import { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import './styles/app.css';
import { Logo, IconPanel } from './components/icons';
import { StatusChip } from './components/ui';
import { EngineClient } from './engineClient';
import { MapStage } from './MapStage';
import { InputsPanel } from './panels/InputsPanel';
import { ResultsPanel } from './panels/ResultsPanel';
import { buildEngineInput, useApp } from './store';

/**
 * Cheap, always-on hooks for the e2e/perf harness (tests/e2e/support.ts):
 *   window.__app.getState() → { input, result, inputSeq, resultSeq }   (resultSeq = inputSeq that produced `result`)
 *   window.__perf.computeMs  → worker round-trip times (ms), most recent last
 */
const perf = { computeMs: [] as number[] };
function installTestHooks() {
  const w = window as unknown as Record<string, unknown>;
  w.__perf = perf;
  w.__app = {
    getState: () => {
      const s = useApp.getState();
      return { input: buildEngineInput(s), result: s.result, inputSeq: s.inputVersion, resultSeq: s.resultForVersion };
    },
  };
}

/** Wires the store to the engine worker: every input change submits (coalesced) analysis. */
function useEngine() {
  const clientRef = useRef<EngineClient | null>(null);
  useEffect(() => {
    const st = useApp.getState;
    const client = new EngineClient({
      onComputing: () => st().engineComputing(),
      onResult: (r, t, mode, tag) => {
        perf.computeMs.push(t);
        if (perf.computeMs.length > 500) perf.computeMs.splice(0, perf.computeMs.length - 500);
        st().engineResult(r, t, mode, tag);
      },
      onError: (msg, mode) => st().engineError(msg, mode),
      onMode: (m) => st().setEngineMode(m),
    });
    clientRef.current = client;
    installTestHooks();
    const submit = () => {
      const s = st();
      const input = buildEngineInput(s);
      if (input) client.request(input, s.inputVersion);
    };
    submit();
    const unsub = useApp.subscribe((s, prev) => {
      if (s.inputVersion !== prev.inputVersion) submit();
    });
    return () => {
      unsub();
      client.dispose();
      clientRef.current = null;
    };
  }, []);
}

export default function App() {
  useEngine();
  const tab = useApp((s) => s.mobileTab);
  const setTab = useApp((s) => s.setMobileTab);
  const drawerOpen = useApp((s) => s.drawerOpen);
  const setDrawer = useApp((s) => s.setDrawerOpen);
  const mode = useApp((s) => s.engineMode);
  const verdict = useApp((s) => {
    const d = s.result?.designs.find((x) => x.id === s.selectedDesignId);
    return d ? (d.feasible ? d.verdict : 'FAIL') : null;
  });

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, setDrawer]);

  return (
    <div className="app" data-tab={tab} data-drawer={drawerOpen ? 'open' : 'closed'}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Logo />
          </div>
          <div className="brand-text">
            <span className="brand-title">Plot Feasibility</span>
            <span className="brand-sub">
              Bangkok · zone <span className="thai">ย.10</span> · Sukhumvit
            </span>
          </div>
        </div>
        <div className="topbar-spacer" />
        <div className="topbar-meta">
          {mode === 'fixture' && (
            <span className="devbadge" title="The engine is not available yet; results come from a development fixture (src/app/fixtures/mockResult.ts). Never used in production builds.">
              Fixture data · dev
            </span>
          )}
          <span className="asof" title="Legal baseline: Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556 (RG vol. 130 no. 41 ก, 16 May 2013), as amended B.E. 2569. The draft 4th revision is not law.">
            Rules as of <b>2 Dec 2026</b> — Bangkok Comprehensive Plan B.E. 2556
          </span>
          <button type="button" className="btn drawer-toggle" aria-expanded={drawerOpen} aria-controls="results-panel" onClick={() => setDrawer(!drawerOpen)}>
            <IconPanel size={14} /> Results
            {verdict && <StatusChip status={verdict} />}
          </button>
        </div>
      </header>

      <nav className="mobile-tabs seg" aria-label="Panels" role="tablist">
        {(['inputs', 'map', 'results'] as const).map((t) => (
          <button key={t} type="button" role="tab" className="seg-btn" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t === 'inputs' ? 'Inputs' : t === 'map' ? 'Map' : 'Results'}
          </button>
        ))}
      </nav>

      <div className="workspace">
        <aside className="panel panel--inputs" aria-label="Inputs">
          <InputsPanel />
        </aside>
        <main className="stage" aria-label="Site map">
          <MapStage />
        </main>
        {drawerOpen && <button type="button" className="drawer-scrim" aria-label="Close results" onClick={() => setDrawer(false)} />}
        <aside className="panel panel--results" id="results-panel" aria-label="Results">
          <ResultsPanel />
        </aside>
      </div>
    </div>
  );
}
