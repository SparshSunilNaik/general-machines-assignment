import { useMemo } from 'react';
import type { DesignParams, EnvelopeRuleId } from '../../contracts/engine';
import { IconAlert, IconChevron, IconPencil, IconReset, IconRoad, IconX } from '../components/icons';
import { Banner, InfoTip, NumberField, Section, SelectField, SourceTag, Switch, TextField } from '../components/ui';
import { area, dist, far, fromRaiNganWah, interval, num0, pct, rnw } from '../lib/format';
import { measureRing } from '../lib/geo';
import { BUILDING_TYPES, ENVELOPE_RULES, ENVELOPE_RULE_ORDER, ROW_SOURCES, SOURCE_LABEL } from '../lib/labels';
import type { InputSource } from '../../contracts/engine';
import { RULE_COLOURS } from '../lib/ruleColours';
import { continuityDraft, defaultDesignParams, deedAreaM2, useApp, widthToInterval, type FrontageDraft } from '../store';
import { WidthEditor } from './WidthEditor';

const NO_ISSUES: never[] = [];

export function InputsPanel() {
  return (
    <>
      <PlotSection />
      <ZoneSection />
      <FrontageSection />
      <TypeSection />
      <AssumptionsSection />
      <RuleLayersSection />
    </>
  );
}

// ───────────────────────────── plot ─────────────────────────────

function PlotSection() {
  const ring = useApp((s) => s.ring);
  const deed = useApp((s) => s.deed);
  const setDeed = useApp((s) => s.setDeed);
  const requestDraw = useApp((s) => s.requestDraw);
  const loadDemo = useApp((s) => s.loadDemo);
  const enginePlot = useApp((s) => s.result?.plot ?? null);
  const local = useMemo(() => measureRing(ring), [ring]);

  // Engine numbers are authoritative (UTM 47N); local ones fill in while it computes.
  const drawn = enginePlot?.areaDrawnM2 ?? local?.areaM2 ?? null;
  const perimeter = enginePlot?.perimeterM ?? local?.perimeterM ?? null;
  const deedM2 = deedAreaM2(deed);
  const diff = deedM2 && drawn ? (drawn - deedM2) / deedM2 : null;

  const setPart = (k: 'rai' | 'ngan' | 'sqWah', v: number | null) => {
    const next = { rai: deed?.rai ?? 0, ngan: deed?.ngan ?? 0, sqWah: deed?.sqWah ?? 0, [k]: v ?? 0 };
    setDeed(fromRaiNganWah(next) > 0 ? next : null);
  };

  return (
    <Section title="Plot" aside={ring ? `${ring.length} vertices` : undefined} id="sec-plot">
      {ring && drawn != null ? (
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Drawn area</div>
            <div className="stat-value" data-testid="plot-area">
              {area(drawn)}
            </div>
            <div className="stat-sub">{rnw(drawn)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Perimeter</div>
            <div className="stat-value">{dist(perimeter)}</div>
            <div className="stat-sub">{ring.length} edges</div>
          </div>
        </div>
      ) : (
        <div className="empty" style={{ padding: '16px 8px' }}>
          <div className="empty-title">No plot yet</div>
          Click on the map to place vertices; double-click or click the first vertex to finish.
        </div>
      )}
      <div className="plot-actions">
        <button type="button" className="btn" onClick={requestDraw}>
          <IconPencil size={14} /> Draw new plot
        </button>
        <button type="button" className="btn" onClick={loadDemo}>
          <IconReset size={14} /> Load demo plot
        </button>
      </div>

      <div className="subhead row-between" style={{ marginBottom: 6 }}>
        <span className="row" style={{ gap: 4 }}>
          Deed area
          <InfoTip label="About deed area" align="start">
            FAR is legally based on land area. A polygon drawn on imagery (±8.5 m) is an estimate; the title-deed area governs when entered (D14).
          </InfoTip>
        </span>
        {deed && (
          <button type="button" className="linkbtn" onClick={() => setDeed(null)}>
            Clear
          </button>
        )}
      </div>
      <div className="rnw-inputs">
        <NumberField label="Rai" value={deed ? deed.rai : null} onChange={(v) => setPart('rai', v)} step={1} placeholder="0" />
        <NumberField label="Ngan" value={deed ? deed.ngan : null} onChange={(v) => setPart('ngan', v)} step={1} max={3} placeholder="0" />
        <NumberField label="Sq wah" value={deed ? deed.sqWah : null} onChange={(v) => setPart('sqWah', v)} step={1} max={99.99} placeholder="0" />
      </div>
      <div className="deed-result">
        <span>1 rai = 1,600 m² · 1 ngan = 400 m² · 1 sq wah = 4 m²</span>
      </div>
      <div className="derived" style={{ marginTop: 8 }}>
        <span>{deedM2 ? 'FAR uses deed area' : 'FAR uses drawn area'}</span>
        <b>{area(deedM2 ?? drawn)}</b>
      </div>
      {diff != null && Math.abs(diff) > 0.03 && (
        <div style={{ marginTop: 8 }}>
          <Banner tone="warn">
            <b>Drawn area differs from the deed by {pct(Math.abs(diff))}.</b> Check the outline or the deed figure; FAR uses the deed area ({area(deedM2)}).
          </Banner>
        </div>
      )}
    </Section>
  );
}

// ───────────────────────────── zone ─────────────────────────────

function ZoneSection() {
  const zoning = useApp((s) => s.result?.zoning ?? null);
  const primary = zoning?.primary ?? null;
  return (
    <Section title="Zone" id="sec-zone">
      {primary ? (
        <div className="stack-sm">
          <div className="zone-card">
            <div className="zone-swatch thai" aria-hidden>
              {primary.zone}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="zone-name thai">{primary.subzone}</div>
              <div className="zone-meta">High-density residential</div>
            </div>
            <div className="zone-nums">
              <div>
                <div className="zone-num-v">{far(primary.far)}</div>
                <div className="zone-num-l">FAR</div>
              </div>
              <div>
                <div className="zone-num-v">{num0(primary.osrPct)} %</div>
                <div className="zone-num-l">OSR</div>
              </div>
            </div>
          </div>
          {zoning && (zoning.requiresManualReview || zoning.parts.length > 1) && (
            <Banner tone="warn">
              <b>Plot spans {zoning.parts.length} zones — manual review.</b>{' '}
              {zoning.parts.map((p) => (
                <span key={p.subzone} className="thai">
                  {p.subzone} {pct(p.share)} ·{' '}
                </span>
              ))}
              FAR is not blended across zones (D3).
              {zoning.reviewReasons.length > 0 && (
                <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>
                  {zoning.reviewReasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </Banner>
          )}
          {zoning && !zoning.supported && (
            <Banner tone="error">
              <b>Outside the supported zone.</b> Full rules are implemented for ย.10 only; results here are not reliable.
            </Banner>
          )}
          <span className="asof asof--block">
            Rules as of <b>2 Dec 2026</b> — Bangkok Comprehensive Plan B.E. 2556
          </span>
          <div className="field-hint">{zoning?.disclaimer}</div>
        </div>
      ) : (
        <div className="field-hint">Zone appears once the plot is analysed.</div>
      )}
    </Section>
  );
}

// ───────────────────────────── frontage ─────────────────────────────

function FrontageSection() {
  const ring = useApp((s) => s.ring);
  const frontages = useApp((s) => s.frontages);
  const toggle = useApp((s) => s.toggleFrontage);
  const issues = useApp((s) => s.result?.issues) ?? NO_ISSUES;
  const enginePlot = useApp((s) => s.result?.plot ?? null);
  const local = useMemo(() => measureRing(ring), [ring]);
  const edges = enginePlot && ring && enginePlot.edges.length === ring.length ? enginePlot.edges : (local?.edges ?? []);
  const issueEdges = new Set(issues.map((i) => i.at?.edge).filter((e): e is number => e != null));

  return (
    <Section title="Road frontage" aside={frontages.length ? `${frontages.length} frontage${frontages.length > 1 ? 's' : ''}` : undefined} id="sec-frontage">
      {edges.length > 0 ? (
        <>
          <p className="field-hint" style={{ margin: '0 0 8px' }}>
            Mark each edge that faces a road. You can also click an edge label on the map.
          </p>
          <ul className="edge-list" aria-label="Plot edges">
            {edges.map((e) => {
              const isF = frontages.some((f) => f.edgeIndex === e.index);
              return (
                <li key={e.index} className="edge-item" data-frontage={isF} data-issue={issueEdges.has(e.index) || undefined}>
                  <span className="edge-idx">{e.index + 1}</span>
                  <span className="edge-len">
                    {dist(e.lengthM)}
                    <small>{compass(e.bearingDeg)}</small>
                  </span>
                  <Switch checked={isF} onChange={() => toggle(e.index)} label={`Edge ${e.index + 1} faces a road`} hideLabel />
                </li>
              );
            })}
          </ul>
          {frontages.length === 0 && (
            <div style={{ marginTop: 8 }}>
              <Banner tone="warn">
                <b>No road frontage marked.</b> Setbacks, the 2 : 1 plane and access cannot be evaluated.
              </Banner>
            </div>
          )}
          <div className="stack" style={{ marginTop: 12 }}>
            {frontages.map((f) => (
              <FrontageEditor key={f.edgeIndex} f={f} lengthM={edges.find((e) => e.index === f.edgeIndex)?.lengthM ?? null} />
            ))}
          </div>
        </>
      ) : (
        <div className="field-hint">Draw a plot to choose its frontage.</div>
      )}
    </Section>
  );
}

function compass(bearing: number): string {
  // bearing of the edge direction; label the edge by its orientation
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return `${dirs[Math.round(bearing / 45) % 8]}-bound · ${Math.round(bearing)}°`;
}

function FrontageEditor({ f, lengthM }: { f: FrontageDraft; lengthM: number | null }) {
  const firstEdge = useApp((s) => s.frontages[0]?.edgeIndex);
  const update = useApp((s) => s.updateFrontage);
  const toggle = useApp((s) => s.toggleFrontage);
  const set = (patch: Partial<FrontageDraft>) => update(f.edgeIndex, patch);
  return (
    <div className="frontage-card">
      <div className="frontage-card-head">
        <IconRoad size={14} />
        <span style={{ flex: 1 }}>
          Edge {f.edgeIndex + 1}
          {lengthM != null && <span className="tnum" style={{ fontWeight: 400 }}> · {dist(lengthM)}</span>}
        </span>
        <button type="button" className="btn btn--ghost btn--sm btn--icon" aria-label={`Remove frontage on edge ${f.edgeIndex + 1}`} onClick={() => toggle(f.edgeIndex)}>
          <IconX size={12} />
        </button>
      </div>
      <div className="frontage-card-body">
        <TextField label="Road name" value={f.roadName} onChange={(roadName) => set({ roadName })} placeholder="e.g. ซอยสุขุมวิท 22" />
        <div className="row-between">
          <Switch
            checked={f.isPublic}
            onChange={(isPublic) => set({ isPublic, isPublicSource: 'user_survey' })}
            label={
              <span className="row" style={{ gap: 4 }}>
                Public road
                <InfoTip label="Why public matters">A private soi does not count for setbacks to a public road, the 2 : 1 plane reference or the MR33 high-rise access test.</InfoTip>
              </span>
            }
          />
          <SourceTag source={f.isPublicSource} />
        </div>
        <WidthEditor label="ROW width" draft={f.row} onChange={(row) => set({ row })} testIdPrefix={f.edgeIndex === firstEdge ? 'row' : undefined} />
        <ConnectorEditor f={f} />
      </div>
    </div>
  );
}

function ConnectorEditor({ f }: { f: FrontageDraft }) {
  const update = useApp((s) => s.updateFrontage);
  const c = f.connector;
  return (
    <div className="subcard">
      <div className="row-between">
        <span className="subcard-title">
          Route to another public road
          <InfoTip label="About the route test" align="end">
            MR33 ข้อ 2 (as amended by MR50): a high-rise needs this road to keep a ROW ≥ 10 m (≥ 18 m above 30,000 m²) continuously until it joins another public road of the same width.
          </InfoTip>
        </span>
        <Switch
          checked={!!c}
          hideLabel
          label="Connector road known"
          onChange={(on) =>
            update(f.edgeIndex, {
              connector: on
                ? {
                    name: '',
                    row: { mode: 'single', value: null, min: null, max: null, source: 'official_list' },
                    continuitySameAsFrontage: true,
                    continuitySource: f.row.source === 'user_survey' ? 'default' : f.row.source,
                    routeVerified: false,
                    continuity: { ...f.row, source: f.row.source === 'user_survey' ? 'default' : f.row.source },
                  }
                : null,
            })
          }
        />
      </div>
      {c ? (
        <>
          <TextField label="Connector road" value={c.name} onChange={(name) => update(f.edgeIndex, { connector: { ...c, name } })} placeholder="e.g. ถนนสุขุมวิท" />
          <WidthEditor label="Connector ROW" draft={c.row} onChange={(row) => update(f.edgeIndex, { connector: { ...c, row } })} />
          <div className="row-between">
            <span className="field-label">
              Narrowest ROW en route
              <InfoTip label="About continuity" align="start">
                The narrowest right-of-way along the frontage road between this plot and the connector. Usually the frontage road itself.
              </InfoTip>
            </span>
          </div>
          <Switch
            checked={c.continuitySameAsFrontage}
            onChange={(on) =>
              update(f.edgeIndex, { connector: { ...c, continuitySameAsFrontage: on, continuity: on ? c.continuity : { ...f.row, source: c.continuitySource } } })
            }
            label="Same width as the frontage ROW"
          />
          {c.continuitySameAsFrontage ? (
            <SelectField<InputSource>
              label="Source for the route width"
              value={c.continuitySource}
              onChange={(continuitySource) => update(f.edgeIndex, { connector: { ...c, continuitySource } })}
              options={[
                ...ROW_SOURCES.filter((s) => s.id !== 'user_survey').map((s) => ({ id: s.id, label: s.label })),
                { id: 'default' as InputSource, label: 'Unknown' },
              ]}
            />
          ) : (
            <WidthEditor label="Narrowest ROW" draft={c.continuity} onChange={(continuity) => update(f.edgeIndex, { connector: { ...c, continuity } })} />
          )}
          {(() => {
            const cd = continuityDraft(f);
            const iv = cd ? widthToInterval(cd) : null;
            return (
              <div className="derived">
                <span>Route evaluated at {c.routeVerified ? '(verified)' : `(${SOURCE_LABEL[cd?.source ?? 'default']})`}</span>
                <b>{iv?.known ? interval(iv.interval) : `unknown`}</b>
              </div>
            );
          })()}
          <div className="stack-sm" style={{ gap: 4 }}>
            <Switch
              testId="route-verified"
              checked={c.routeVerified}
              onChange={(routeVerified) => update(f.edgeIndex, { connector: { ...c, routeVerified } })}
              label={`Route to ${c.name ? c.name.split(' (')[0] : 'the connector'} verified at ≥ this width (survey/title)`}
            />
            <span className="field-hint">A survey at your plot does not prove the width along the whole route (MR33 ข้อ 2).</span>
          </div>
        </>
      ) : (
        <span className="field-hint">Unknown — the high-rise access check will be unresolved.</span>
      )}
    </div>
  );
}

// ───────────────────────────── building type ─────────────────────────────

function TypeSection() {
  const t = useApp((s) => s.buildingType);
  const setT = useApp((s) => s.setBuildingType);
  return (
    <Section title="Building type" id="sec-type">
      <div className="seg seg--lg type-seg" role="radiogroup" aria-label="Building type" data-testid="building-type">
        {BUILDING_TYPES.map((b) => (
          <button
            key={b.id}
            type="button"
            role="radio"
            aria-checked={t === b.id}
            aria-label={b.label}
            className="seg-btn"
            tabIndex={t === b.id ? 0 : -1}
            onClick={() => setT(b.id)}
            onKeyDown={(e) => {
              const i = BUILDING_TYPES.findIndex((x) => x.id === t);
              const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
              if (!d) return;
              e.preventDefault();
              const next = BUILDING_TYPES[(i + d + BUILDING_TYPES.length) % BUILDING_TYPES.length]!;
              setT(next.id);
              (e.currentTarget.parentElement?.querySelector(`[aria-label="${next.label}"]`) as HTMLElement | null)?.focus();
            }}
          >
            <span>{b.label}</span>
            <span className="thai" aria-hidden>
              {b.thai}
            </span>
          </button>
        ))}
      </div>
    </Section>
  );
}

// ───────────────────────────── design assumptions ─────────────────────────────

const PARAMS: { k: keyof DesignParams; label: string; unit: string; pct?: boolean; step: number; hideFor?: string[] }[] = [
  { k: 'groundStoreyHeightM', label: 'Ground storey', unit: 'm', step: 0.1 },
  { k: 'typicalStoreyHeightM', label: 'Typical storey', unit: 'm', step: 0.1 },
  { k: 'parapetAndPlantM', label: 'Parapet + plant', unit: 'm', step: 0.1 },
  { k: 'avgUnitNetM2', label: 'Avg unit / key', unit: 'm²', step: 1, hideFor: ['office'] },
  { k: 'netToGross', label: 'Efficiency', unit: '%', pct: true, step: 1 },
  { k: 'balconyShareOfResidentialGross', label: 'Balcony share', unit: '%', pct: true, step: 1 },
  { k: 'parkingGrossM2PerStall', label: 'Parking per stall', unit: 'm²', step: 1 },
  { k: 'towerMaxDepthM', label: 'Max tower depth', unit: 'm', step: 1 },
  { k: 'permeableShareOfOpenSpace', label: 'Permeable share', unit: '%', pct: true, step: 5 },
];

function AssumptionsSection() {
  const t = useApp((s) => s.buildingType);
  const overrides = useApp((s) => s.designOverrides);
  const setParam = useApp((s) => s.setDesignParam);
  const reset = useApp((s) => s.resetDesignParams);
  const defaults = defaultDesignParams(t);
  const changed = Object.keys(overrides).length;
  return (
    <section className="section">
      <details className="disclosure">
        <summary className="section-head" style={{ marginBottom: 0 }}>
          <h2 className="section-title">
            <IconChevron size={12} /> Design assumptions
          </h2>
          <span className="section-aside">{changed ? `${changed} changed` : 'Defaults'}</span>
        </summary>
        <div style={{ marginTop: 12 }} className="stack-sm">
          <Banner tone="info">These are design assumptions, not law. They shape the concept designs, never the rules.</Banner>
          <div className="grid-2">
            {PARAMS.filter((p) => !p.hideFor?.includes(t)).map((p) => {
              const v = overrides[p.k] ?? defaults[p.k];
              const shown = p.pct ? v * 100 : v;
              return (
                <NumberField
                  key={p.k}
                  label={p.label}
                  unit={p.unit}
                  step={p.step}
                  max={p.pct ? 100 : 500}
                  value={Number.isFinite(shown) ? Math.round(shown * 100) / 100 : null}
                  onChange={(n) => setParam(p.k, n == null ? undefined : p.pct ? n / 100 : n)}
                />
              );
            })}
          </div>
          {changed > 0 && (
            <button type="button" className="linkbtn" onClick={reset}>
              <IconReset size={12} /> Reset to defaults for {BUILDING_TYPES.find((b) => b.id === t)?.label.toLowerCase()}
            </button>
          )}
        </div>
      </details>
    </section>
  );
}

// ───────────────────────────── rule layers + what-if ─────────────────────────────

function RuleLayersSection() {
  const ruleLayers = useApp((s) => s.ruleLayers);
  const setLayer = useApp((s) => s.setRuleLayer);
  const enabled = useApp((s) => s.enabledRules);
  const setEnabled = useApp((s) => s.setRuleEnabled);
  const enableAll = useApp((s) => s.enableAllRules);
  const regime = useApp((s) => s.regime);
  const envelope = useApp((s) => s.result?.envelopes?.[s.regime] ?? null);
  const disabled = ENVELOPE_RULE_ORDER.filter((id) => !enabled[id]);
  // Ground band from ruleLayers; for height-dependent rules, the largest removal at any storey.
  const effectOf = (id: EnvelopeRuleId): { m2: number; z: number | null } | null => {
    if (!envelope) return null;
    let best: { m2: number; z: number | null } | null = null;
    const ground = envelope.ruleLayers.find((l) => l.ruleId === id)?.areaM2;
    if (ground != null && ground > 0.5) best = { m2: ground, z: null };
    for (const st of envelope.storeys) {
      const v = st.removedByRuleM2[id];
      if (v != null && v > 0.5 && (!best || v > best.m2 + 0.5)) best = { m2: v, z: st.zTopM };
    }
    return best;
  };

  return (
    <Section title="Envelope rules" aside="Show band on map" id="sec-rules">
      <div>
        {ENVELOPE_RULE_ORDER.map((id) => {
          const meta = ENVELOPE_RULES[id];
          const eff = effectOf(id);
          const applies = meta.regimes.includes(regime);
          return (
            <div key={id} className="rule-row" style={{ opacity: applies ? 1 : 0.55 }}>
              <div style={{ minWidth: 0 }}>
                <div className="rule-name">
                  <span className="rule-swatch" style={{ background: RULE_COLOURS[id] }} aria-hidden />
                  {meta.label}
                  <InfoTip label={`About ${meta.label}`} align="start">
                    {meta.blurb}
                  </InfoTip>
                </div>
                <div className="rule-src">
                  <span className="thai">{meta.source}</span>
                  {envelope ? ' · ' : ''}
                  {!envelope ? null : !enabled[id] ? (
                    <span style={{ color: 'var(--fail)', fontWeight: 500 }}>disabled (what-if)</span>
                  ) : applies ? (
                    eff ? (
                      <span className="tnum">
                        removes {eff.z == null ? '' : 'up to '}
                        {area(eff.m2)}
                        {eff.z == null ? '' : ` (at ${dist(eff.z)})`}
                      </span>
                    ) : (
                      'no effect on this plot'
                    )
                  ) : (
                    `not in ${regime === 'low_rise' ? 'low-rise' : 'high-rise'}`
                  )}
                </div>
              </div>
              <Switch checked={!!ruleLayers[id]} onChange={(on) => setLayer(id, on)} label={`Show ${meta.label} band on map`} hideLabel />
            </div>
          );
        })}
      </div>

      <div className="whatif" style={{ marginTop: 12 }} role="group" aria-label="What-if: disable a rule">
        <div className="whatif-head">
          <IconAlert size={14} /> What-if: disable a rule
        </div>
        <div className="whatif-body">
          <span className="field-hint">
            Turning a rule off shows what it costs. Results become illustrative only and can never PASS.
          </span>
          {ENVELOPE_RULE_ORDER.map((id) => (
            <div key={id} className="row-between">
              <span style={{ fontSize: 'var(--fs-sm)' }}>{ENVELOPE_RULES[id].label}</span>
              <Switch danger testId={`rule-toggle-${id}`} checked={enabled[id]} onChange={(on) => setEnabled(id, on)} label={`${ENVELOPE_RULES[id].label} applied`} hideLabel />
            </div>
          ))}
          {disabled.length > 0 && (
            <button type="button" className="btn btn--sm" onClick={enableAll}>
              Re-enable all rules
            </button>
          )}
        </div>
      </div>
    </Section>
  );
}
