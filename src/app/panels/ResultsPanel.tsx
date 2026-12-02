import type { EngineResult, RuleDisplay } from '../../contracts/engine';
import { Citations } from '../components/CitationView';
import { Banner, Section, Segmented } from '../components/ui';
import { area, dist } from '../lib/format';
import { ENVELOPE_RULES, GROUPS, REGIME } from '../lib/labels';
import { ChecksList, DesignCards, FloorAreaTable, VerdictHeader } from '../results/DesignViews';
import { EnvelopeSummary } from '../results/EnvelopeSummary';
import { useApp } from '../store';

export function ResultsPanel() {
  const tab = useApp((s) => s.rightTab);
  const setTab = useApp((s) => s.setRightTab);
  const result = useApp((s) => s.result);
  const ring = useApp((s) => s.ring);
  const status = useApp((s) => s.status);
  const error = useApp((s) => s.error);
  const stale = useApp((s) => s.status === 'computing' && s.resultForVersion < s.inputVersion);

  return (
    <>
      <div className="results-tabs">
        <Segmented
          label="Results view"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'results', label: 'Designs & checks' },
            { id: 'rules', label: `Rules for this plot${result?.rules.length ? ` · ${result.rules.length}` : ''}` },
          ]}
        />
      </div>
      <div className="results-body stale" data-stale={stale}>
        {status === 'error' && error && (
          <div className="section">
            <Banner tone="error">
              <b>The engine could not analyse this input.</b> {error}
            </Banner>
          </div>
        )}
        {!ring ? (
          <div className="empty">
            <div className="empty-title">Draw a plot to begin</div>
            Click on the map to place the plot’s corners. Results appear as soon as the outline is closed.
          </div>
        ) : !result ? (
          <LoadingState />
        ) : tab === 'results' ? (
          <ResultsView r={result} />
        ) : (
          <RulesView r={result} />
        )}
      </div>
      <div className="footer-note">
        <b>Feasibility estimate, not a permit opinion.</b> Verify with the BMA and a licensed architect. Rules as of 2 Dec 2026 — Bangkok Comprehensive Plan B.E. 2556.
      </div>
    </>
  );
}

function LoadingState() {
  return (
    <div className="section stack" aria-busy="true" aria-label="Computing">
      <div className="skeleton" style={{ height: 22, width: '55%' }} />
      <div className="skeleton" style={{ height: 64 }} />
      <div className="skeleton" style={{ height: 120 }} />
      <div className="skeleton" style={{ height: 120 }} />
    </div>
  );
}

function GlobalBanners({ r }: { r: EngineResult }) {
  const errors = r.issues.filter((i) => i.severity === 'error');
  const warnings = r.issues.filter((i) => i.severity === 'warning');
  const setFocus = useApp((s) => s.setFocusEdge);
  if (!errors.length && !warnings.length && !r.flags.rulesDisabled.length) return null;
  return (
    <div className="section stack-sm">
      {r.flags.rulesDisabled.length > 0 && (
        <Banner tone="error">
          <b>Illustrative only — {r.flags.rulesDisabled.length} rule{r.flags.rulesDisabled.length > 1 ? 's' : ''} disabled:</b>{' '}
          {r.flags.rulesDisabled.map((id) => ENVELOPE_RULES[id].label).join(', ')}. These results do not describe what may legally be built.
        </Banner>
      )}
      {errors.map((i, k) => (
        <Banner key={`e${k}`} tone="error" testId="validation-error">
          <b>{i.message}</b>
          {i.at?.edge != null && (
            <>
              {' '}
              <button type="button" className="linkbtn" onClick={() => setFocus(i.at!.edge!)}>
                Edge {i.at.edge + 1} highlighted on the map
              </button>
            </>
          )}
          {i.at?.vertex != null && <> Vertex {i.at.vertex + 1}.</>}
        </Banner>
      ))}
      {warnings.map((i, k) => (
        <Banner key={`w${k}`} tone="warn">
          {i.message}
          {i.at?.edge != null && <> (edge {i.at.edge + 1})</>}
        </Banner>
      ))}
    </div>
  );
}

function ResultsView({ r }: { r: EngineResult }) {
  const selectedId = useApp((s) => s.selectedDesignId);
  const regime = useApp((s) => s.regime);
  const setRegime = useApp((s) => s.setRegime);
  const design = r.designs.find((d) => d.id === selectedId) ?? r.designs[0] ?? null;
  const env = r.envelopes?.[regime] ?? null;

  if (!r.ok) {
    return (
      <>
        <GlobalBanners r={r} />
        <div className="empty">
          <div className="empty-title">Fix the plot outline to see results</div>
          Envelopes and designs are computed once the outline is valid.
        </div>
      </>
    );
  }

  return (
    <>
      <GlobalBanners r={r} />
      {design && <VerdictHeader d={design} />}

      <Section title="Designs" aside={`${r.designs.filter((d) => d.feasible).length} of ${r.designs.length} feasible`} id="sec-designs">
        {r.designs.length ? <DesignCards designs={r.designs} /> : <div className="field-hint">No design could be generated for this plot.</div>}
      </Section>

      {design?.feasible && (
        <Section title={`Checks · ${design.name}`} aside={`${design.checks.filter((c) => c.status !== 'NOT_APPLICABLE').length} applicable`} id="sec-checks">
          <ChecksList checks={design.checks} />
        </Section>
      )}

      {design?.feasible && design.storeys.length > 0 && (
        <Section title="Floor areas" aside={`${design.storeys.length} storeys`} id="sec-floors">
          <FloorAreaTable d={design} />
        </Section>
      )}

      {env && (
        <Section
          title="Allowed envelope"
          aside={
            <Segmented
              label="Envelope regime"
              value={regime}
              onChange={setRegime}
              options={[
                { id: 'low_rise', label: 'Low-rise' },
                { id: 'high_rise', label: 'High-rise' },
              ]}
              className="seg--sm"
            />
          }
          id="sec-envelope"
        >
          {env.feasible ? (
            <div className="stack-sm">
              <EnvelopeSummary env={env} design={design} landM2={r.plot?.areaDrawnM2 ?? null} />
              <div className="stats">
                <div className="stat">
                  <div className="stat-label">Max height</div>
                  <div className="stat-value">{dist(env.maxHeightM)}</div>
                  <div className="stat-sub">{env.storeys.length} storeys</div>
                </div>
                <div className="stat">
                  <div className="stat-label">Geometric capacity</div>
                  <div className="stat-value">{area(env.geometricCapacityM2)}</div>
                  <div className="stat-sub">Not a design · not FAR-limited</div>
                </div>
              </div>
              <p className="field-hint" style={{ margin: 0 }}>
                {env.heightCapReason}
              </p>
            </div>
          ) : (
            <Banner tone="unres">
              <b>No {REGIME[env.regime].short.toLowerCase()} envelope.</b> {env.infeasibleReason}
            </Banner>
          )}
        </Section>
      )}

      <AssumptionsSection r={r} />
    </>
  );
}

function AssumptionsSection({ r }: { r: EngineResult }) {
  const selectedId = useApp((s) => s.selectedDesignId);
  const frontages = useApp((s) => s.frontages);
  const design = r.designs.find((d) => d.id === selectedId) ?? null;
  const global: string[] = [
    'Neighbouring heights: OpenStreetMap height where tagged, else levels × 3.3 m, else a visibly marked estimate (D15).',
    'The plot edge is taken to be the road ROW boundary; the far ROW boundary is the edge offset by the width (D13).',
    'Zone from the BMA GIS reference copy; the Gazette map and annex text prevail.',
    'FAR bonuses (plan ข้อ 52–57) are never included (D9).',
    'Floor area counts balconies, parking and basements (BMA ข้อ 5(62)) — an interpretation for the plan’s FAR (D10).',
    'Not modelled: fire-egress design, shadow and daylight, structure, cost, aviation limits.',
  ];
  if (frontages.some((f) => f.row.source === 'official_gis'))
    global.splice(1, 0, 'BMA GIS road widths are indicative: a single value v is evaluated as v ± 1.5 m and never counts as verified (D22).');
  if (frontages.length > 1) global.splice(1, 0, 'Corner plot: the 2 : 1 plane is applied against every frontage (conservative, D8).');
  if (r.flags.usesUnverifiedInputs) global.unshift('Some inputs are estimates or unverified, so no check that uses them can show PASS (D12).');
  return (
    <Section title="Assumptions & limitations" id="sec-assumptions">
      <div className="stack-sm">
        {design && design.assumptions.length > 0 && (
          <>
            <div className="subhead" style={{ margin: 0 }}>
              {design.name} (design assumptions)
            </div>
            <ul className="assumptions">
              {design.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </>
        )}
        <div className="subhead" style={{ margin: '8px 0 0' }}>
          Method
        </div>
        <ul className="assumptions">
          {global.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        {r.zoning?.disclaimer && <p className="field-hint" style={{ margin: 0 }}>{r.zoning.disclaimer}</p>}
        <p className="field-hint tnum" style={{ margin: 0 }}>
          Engine {r.engineVersion} · total {r.timingsMs.total.toFixed(1)} ms (envelope {r.timingsMs.envelope.toFixed(1)}, designs {r.timingsMs.designs.toFixed(1)}, checks{' '}
          {r.timingsMs.checks.toFixed(1)})
        </p>
      </div>
    </Section>
  );
}

// ───────────────────────────── rules tab ─────────────────────────────

function appliesLabel(a: RuleDisplay['appliesTo']): string {
  if (a === 'both') return 'Both regimes';
  return a.map((x) => REGIME[x].short).join(' · ');
}

function RulesView({ r }: { r: EngineResult }) {
  if (!r.rules.length)
    return (
      <>
        <GlobalBanners r={r} />
        <div className="empty">
          <div className="empty-title">No rules resolved</div>
          Rules are resolved once the plot is valid and inside a supported zone.
        </div>
      </>
    );
  return (
    <>
      <div className="section">
        <p className="field-hint" style={{ margin: 0 }}>
          Every rule that applies to this plot and building type, with its value for <b>this</b> plot and its legal source. Expand a source to read
          the Thai text and our English translation.
        </p>
      </div>
      {GROUPS.map((g) => {
        const items = r.rules.filter((x) => x.group === g.id);
        if (!items.length) return null;
        return (
          <Section key={g.id} title={g.label} aside={`${items.length}`} id={`rules-${g.id}`}>
            <div className="stack-sm">
              {items.map((rule) => (
                <article key={rule.id} className="rule-card">
                  <div className="rule-card-head">
                    <h3 className="rule-card-title" style={{ margin: 0 }}>
                      {rule.title}
                    </h3>
                    <span className="badge">{appliesLabel(rule.appliesTo)}</span>
                  </div>
                  <div className="rule-value">{rule.valueText}</div>
                  {rule.assumptions.length > 0 && (
                    <ul className="rule-assumptions">
                      {rule.assumptions.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  )}
                  <Citations items={rule.citations} />
                </article>
              ))}
            </div>
          </Section>
        );
      })}
    </>
  );
}

