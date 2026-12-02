import { useState, type ReactNode } from 'react';
import type { CheckResult, CheckStatus, Design } from '../../contracts/engine';
import { Citations } from '../components/CitationView';
import { IconChevron } from '../components/icons';
import { ConfidenceBadge, SourceTag, StatusChip } from '../components/ui';
import { CHECK_GROUP_ORDER, groupOfCheck } from '../lib/checkGroups';
import { area, dist, far, num0 } from '../lib/format';
import { BUILDING_TYPES, REGIME, STATUS, USES } from '../lib/labels';
import { useApp } from '../store';

// ───────────────────────────── verdict ─────────────────────────────

export function verdictWhy(d: Design): string {
  if (!d.feasible) return d.infeasibleReason ?? 'This design cannot be built on this plot.';
  const by = (s: CheckStatus) => d.checks.filter((c) => c.status === s);
  const fails = by('FAIL');
  const unres = by('UNRESOLVED');
  const cond = by('CONDITIONAL');
  const names = (cs: CheckResult[]) =>
    cs
      .slice(0, 2)
      .map((c) => c.title.toLowerCase())
      .join(' and ') + (cs.length > 2 ? ` and ${cs.length - 2} more` : '');
  if (d.verdict === 'FAIL' && fails.length) {
    const f = fails[0]!;
    return `Fails ${names(fails)}: provides ${f.provided || '—'} against ${f.required || 'the requirement'}.`;
  }
  if (d.verdict === 'UNRESOLVED' && unres.length)
    return `Cannot yet decide ${names(unres)}. ${unres[0]?.reasons[0] ?? 'More precise inputs are needed.'}`;
  if (d.verdict === 'CONDITIONAL')
    return `Meets every applicable rule, but ${cond.length} check${cond.length === 1 ? '' : 's'} rely on estimates, indicative data or interpretation — verify before relying on it.`;
  if (d.verdict === 'PASS') return 'Meets every applicable rule on verified rules and verified inputs.';
  return STATUS[d.verdict].blurb;
}

export function VerdictHeader({ d }: { d: Design }) {
  const tone = STATUS[d.feasible ? d.verdict : 'FAIL'].tone;
  const type = useApp((s) => s.buildingType);
  const unitWord = BUILDING_TYPES.find((b) => b.id === type)?.unitWord ?? '';
  const m = d.metrics;
  return (
    <div className="verdict" data-tone={tone} aria-live="polite">
      <div className="verdict-top">
        <div style={{ minWidth: 0 }}>
          <div className="dcard-regime">{REGIME[d.regime].label} · selected design</div>
          <div className="verdict-name">{d.name}</div>
        </div>
        {d.feasible ? <StatusChip status={d.verdict} large /> : <span className="chip chip--lg tone-na">Not feasible</span>}
      </div>
      <p className="verdict-why">{verdictWhy(d)}</p>
      {d.feasible && (
        <div className="stats stats--3 verdict-kpis">
          <div className="stat">
            <div className="stat-label">GFA</div>
            <div className="stat-value" data-testid="gfa-total">
              {area(m.gfaM2)}
            </div>
            <div className="stat-sub">
              FAR {far(m.farAchieved)} / {far(m.farLimit)}
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">Height</div>
            <div className="stat-value">{dist(m.heightClassM)}</div>
            <div className="stat-sub">top {dist(m.heightTopM)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">{unitWord ? unitWord[0]!.toUpperCase() + unitWord.slice(1) : 'Storeys'}</div>
            <div className="stat-value">{unitWord ? num0(m.units) : `${m.storeysAbove}`}</div>
            <div className="stat-sub">
              {m.storeysAbove} + {m.storeysBelow} B storeys
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ───────────────────────────── comparison cards ─────────────────────────────

function Metric({ label, children, sub }: { label: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div className="m-label">{label}</div>
      <div className="m-value">{children}</div>
      {sub}
    </div>
  );
}

export function DesignCards({ designs }: { designs: Design[] }) {
  const selected = useApp((s) => s.selectedDesignId);
  const select = useApp((s) => s.selectDesign);
  const type = useApp((s) => s.buildingType);
  const unitWord = BUILDING_TYPES.find((b) => b.id === type)?.unitWord ?? '';
  return (
    <div className="designs" role="list">
      {designs.map((d) => {
        const m = d.metrics;
        const farShare = m.farLimit > 0 ? m.farAchieved / m.farLimit : 0;
        return (
          <div role="listitem" key={d.id}>
            <button
              type="button"
              data-testid="design-card"
              data-design-id={d.id}
              data-status={d.verdict}
              className="dcard"
              aria-pressed={d.id === selected}
              data-feasible={d.feasible}
              onClick={() => select(d.id)}
              aria-label={`${d.name}, ${REGIME[d.regime].short}, ${d.feasible ? STATUS[d.verdict].label : 'not feasible'}`}
            >
              <div className="dcard-head">
                <div style={{ minWidth: 0 }}>
                  <div className="dcard-regime">{REGIME[d.regime].label}</div>
                  <div className="dcard-name">{d.name}</div>
                </div>
                {d.feasible ? (
                  <StatusChip status={d.verdict} testId="verdict-chip" />
                ) : (
                  <span className="chip tone-na" data-testid="verdict-chip" data-status={d.verdict}>
                    Not feasible
                  </span>
                )}
              </div>
              <p className="dcard-summary">{d.feasible ? d.summary : (d.infeasibleReason ?? d.summary)}</p>
              {d.feasible && (
                <div className="dcard-metrics">
                  <Metric
                    label="FAR"
                    sub={
                      <div className="bar" data-over={farShare > 1 + 1e-9} aria-hidden>
                        <span style={{ width: `${Math.min(100, farShare * 100)}%` }} />
                      </div>
                    }
                  >
                    {far(m.farAchieved)} <small>/ {far(m.farLimit)}</small>
                  </Metric>
                  <Metric label="GFA">{area(m.gfaM2)}</Metric>
                  <Metric label="Height">
                    {dist(m.heightClassM)} <small>{m.heightTopM ? `top ${num0(m.heightTopM)}` : ''}</small>
                  </Metric>
                  <Metric label="Storeys">
                    {m.storeysAbove}
                    <small> + {m.storeysBelow} B</small>
                  </Metric>
                  <Metric label={unitWord ? unitWord : 'Footprint'}>{unitWord ? num0(m.units) : area(m.footprintM2)}</Metric>
                  <Metric label="Parking">
                    {num0(m.parkingProvided)} <small>/ {num0(m.parkingRequired)}</small>
                  </Metric>
                  <Metric label="Open space">
                    {num0(m.openSpaceM2)} <small>/ {num0(m.openSpaceRequiredM2)} m²</small>
                  </Metric>
                  <Metric label="Permeable">
                    {num0(m.permeableM2)} <small>/ {num0(m.permeableRequiredM2)} m²</small>
                  </Metric>
                  <Metric label="Footprint">{area(m.footprintM2)}</Metric>
                </div>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// ───────────────────────────── checks ─────────────────────────────

export function ChecksList({ checks }: { checks: CheckResult[] }) {
  const groups = CHECK_GROUP_ORDER.map((g) => ({ ...g, items: checks.filter((c) => groupOfCheck(c) === g.id) })).filter((g) => g.items.length);
  return (
    <div>
      {groups.map((g) => {
        const tally = (['FAIL', 'UNRESOLVED', 'CONDITIONAL', 'PASS'] as const).map((s) => ({ s, n: g.items.filter((c) => c.status === s).length })).filter((x) => x.n);
        return (
          <div key={g.id} className="check-group">
            <div className="check-group-head">
              <h3 className="check-group-title" style={{ margin: 0 }}>
                {g.label}
              </h3>
              <div className="tally" aria-label={tally.map((t) => `${t.n} ${STATUS[t.s].label}`).join(', ')}>
                {tally.map((t) => (
                  <span key={t.s} className={`chip tone-${STATUS[t.s].tone}`}>
                    {t.n} {STATUS[t.s].label}
                  </span>
                ))}
              </div>
            </div>
            <ul className="checks">
              {g.items.map((c) => (
                <CheckRow key={c.id} c={c} />
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function CheckRow({ c }: { c: CheckResult }) {
  const [open, setOpen] = useState(false);
  const bodyId = `check-${c.id}`;
  const notPass = c.status !== 'PASS' && c.status !== 'NOT_APPLICABLE';
  return (
    <li className="check" data-testid="check-row" data-check-id={c.id} data-status={c.status}>
      <button type="button" className="check-btn" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
        <span style={{ minWidth: 0 }}>
          <span className="check-title">{c.title}</span>
          <div className="check-rp" title={c.required ? `Provided: ${c.provided}\nRequired: ${c.required}` : c.provided}>
            {c.provided}
          </div>
        </span>
        <span className={`chip tone-${STATUS[c.status].tone}`} style={{ marginTop: 1 }}>
          {STATUS[c.status].label}
        </span>
        <IconChevron size={12} />
      </button>
      {open && (
        <div className="check-body" id={bodyId}>
          <dl className="rp-table">
            <dt>Required</dt>
            <dd>{c.required || '—'}</dd>
            <dt>Provided</dt>
            <dd>{c.provided || '—'}</dd>
            <dt>Rule</dt>
            <dd>
              <ConfidenceBadge c={c.ruleConfidence} />
            </dd>
          </dl>
          {c.reasons.length > 0 && (
            <ul className="reasons">
              <li className="reasons-title">{notPass ? 'Why not PASS?' : 'Notes'}</li>
              {c.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
          {c.inputsUsed.length > 0 && (
            <div className="inputs-used">
              <span className="muted">Inputs:</span>
              {c.inputsUsed.map((i) => (
                <SourceTag key={i.name} name={i.name} source={i.source} />
              ))}
            </div>
          )}
          <Citations items={c.citations} />
        </div>
      )}
    </li>
  );
}

// ───────────────────────────── floor-area table ─────────────────────────────

const levelLabel = (i: number) => (i < 0 ? `B${-i}` : i === 0 ? 'G' : String(i));

export function FloorAreaTable({ d }: { d: Design }) {
  // Contract clarification (coordinator, 3 Dec): grossM2 already INCLUDES balconyM2.
  // GFA = Σ grossM2 over storeys that count toward FAR.
  const rows = [...d.storeys].sort((a, b) => b.index - a.index);
  const counted = (s: (typeof rows)[number]) => (s.countsTowardFar ? s.grossM2 : 0);
  const sumGross = rows.reduce((a, s) => a + s.grossM2, 0);
  const sumBal = rows.reduce((a, s) => a + s.balconyM2, 0);
  const total = rows.reduce((a, s) => a + counted(s), 0);
  const gfa = d.metrics.gfaM2;
  const ok = Math.abs(total - gfa) <= Math.max(0.5, gfa * 1e-6);
  return (
    <div className="ftable-wrap">
      <div className="ftable-scroll">
        <table className="ftable">
          <caption className="sr-only">Floor areas by storey for {d.name}</caption>
          <colgroup>
            <col style={{ width: 44 }} />
            <col />
            <col style={{ width: 76 }} />
            <col style={{ width: 70 }} />
            <col style={{ width: 52 }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">Use</th>
              <th scope="col">Gross m²</th>
              <th scope="col" title="Balcony area, already included in gross (counts toward FAR)">Balcony</th>
              <th scope="col">In FAR</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={`${s.index}-${s.use}-${i}`} data-basement={s.index < 0 || undefined} data-excluded={!s.countsTowardFar || undefined}>
                <td>{levelLabel(s.index)}</td>
                <td>
                  <span className="use-dot" style={{ background: USES[s.use].colour }} aria-hidden />
                  {USES[s.use].label}
                </td>
                <td>{num0(s.grossM2)}</td>
                <td>{s.balconyM2 ? num0(s.balconyM2) : '—'}</td>
                <td>{s.countsTowardFar ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}>Counted toward FAR</td>
              <td data-testid="floor-total">{num0(total)}</td>
              <td>{num0(sumBal)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="sum-check" data-ok={ok}>
        {ok ? (
          <>
            ✓ Floor areas add up: Σ {rows.filter((r) => r.countsTowardFar).length} storeys = <b className="tnum">{area(total)}</b> = GFA
            {sumGross !== total ? ` (${area(sumGross - total)} excluded)` : ''}
          </>
        ) : (
          <>
            ✕ Σ storeys {area(total)} ≠ reported GFA {area(gfa)} — difference {area(Math.abs(total - gfa))}
          </>
        )}
      </div>
    </div>
  );
}
