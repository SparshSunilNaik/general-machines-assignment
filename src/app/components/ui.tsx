import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { CheckStatus, InputSource, RuleConfidence } from '../../contracts/engine';
import { CONFIDENCE, SOURCE_LABEL, STATUS, isVerifiedSource } from '../lib/labels';
import { IconAlert, IconCheck, IconInfo, IconMinus, IconQuestion, IconX } from './icons';

// ───────────────────────────── status ─────────────────────────────

export function StatusIcon({ status, size = 12 }: { status: CheckStatus; size?: number }) {
  switch (status) {
    case 'PASS':
      return <IconCheck size={size} />;
    case 'CONDITIONAL':
      return <IconAlert size={size} />;
    case 'FAIL':
      return <IconX size={size} />;
    case 'UNRESOLVED':
      return <IconQuestion size={size} />;
    default:
      return <IconMinus size={size} />;
  }
}

export function StatusChip({ status, large = false, testId }: { status: CheckStatus; large?: boolean; testId?: string }) {
  const meta = STATUS[status];
  return (
    <span className={`chip tone-${meta.tone}${large ? ' chip--lg' : ''}`} title={meta.blurb} data-testid={testId} data-status={status}>
      <StatusIcon status={status} size={large ? 14 : 11} />
      {meta.label}
    </span>
  );
}

export function StatusDot({ status }: { status: CheckStatus }) {
  const meta = STATUS[status];
  return (
    <span className={`status-ico tone-${meta.tone}`} aria-label={meta.label} role="img">
      <StatusIcon status={status} size={11} />
    </span>
  );
}

export function ConfidenceBadge({ c }: { c: RuleConfidence }) {
  const meta = CONFIDENCE[c];
  const cls =
    c === 'VERIFIED_PRIMARY'
      ? 'badge--verified'
      : c === 'SECONDARY_ONLY'
        ? 'badge--secondary'
        : c === 'INTERPRETATION'
          ? 'badge--interpretation'
          : 'badge--unverified';
  return (
    <span className={`badge ${cls}`} title={meta.blurb}>
      {meta.short}
    </span>
  );
}

export function SourceTag({ source, name }: { source: InputSource; name?: string }) {
  const v = isVerifiedSource(source);
  return (
    <span className="badge badge--src" data-verified={v} title={v ? 'Verified source' : 'Not verified: caps the check at CONDITIONAL'}>
      {name ? `${name}: ` : ''}
      {SOURCE_LABEL[source]}
    </span>
  );
}

// ───────────────────────────── info tip ─────────────────────────────

export function InfoTip({ children, label = 'More information', align = 'center' }: { children: ReactNode; label?: string; align?: 'center' | 'start' | 'end' }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="tip" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="tip-btn"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        <IconInfo size={13} />
      </button>
      {open && (
        <span role="tooltip" id={id} className="tip-bubble" data-align={align}>
          {children}
        </span>
      )}
    </span>
  );
}

// ───────────────────────────── controls ─────────────────────────────

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
}: {
  value: T;
  options: { id: T; label: ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" className="seg-btn" aria-pressed={o.id === value} title={o.title} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  danger = false,
  hideLabel = false,
  testId,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  danger?: boolean;
  hideLabel?: boolean;
  testId?: string;
}) {
  return (
    <label className={`switch${danger ? ' switch--danger' : ''}`}>
      <input type="checkbox" role="switch" data-testid={testId} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track" aria-hidden />
      <span className={hideLabel ? 'sr-only' : 'switch-label'}>{label}</span>
    </label>
  );
}

/**
 * Numeric input that keeps the user's text while typing ("11.", "") and commits parsed numbers.
 * Commits null when emptied.
 */
export function NumberField({
  value,
  onChange,
  unit,
  label,
  hideLabel = false,
  step = 0.1,
  min = 0,
  max,
  placeholder,
  hint,
  invalid,
  testId,
}: {
  testId?: string;
  value: number | null;
  onChange: (v: number | null) => void;
  unit?: string;
  label: ReactNode;
  hideLabel?: boolean;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  hint?: ReactNode;
  invalid?: boolean;
}) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const focused = useRef(false);
  const id = useId();
  useEffect(() => {
    if (!focused.current) setText(value == null || !Number.isFinite(value) ? '' : String(Math.round(value * 1000) / 1000));
  }, [value]);
  const parsed = text.trim() === '' ? null : Number(text.replace(/,/g, ''));
  const bad = invalid || (parsed != null && (!Number.isFinite(parsed) || parsed < min || (max != null && parsed > max)));
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'field-label'}>
        {label}
      </label>
      <div className="input-wrap" data-invalid={bad || undefined}>
        <input
          id={id}
          data-testid={testId}
          inputMode="decimal"
          type="text"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          aria-invalid={bad || undefined}
          onFocus={() => (focused.current = true)}
          onBlur={() => {
            focused.current = false;
            setText(value == null || !Number.isFinite(value) ? '' : String(Math.round(value * 1000) / 1000));
          }}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            if (t.trim() === '') return onChange(null);
            const n = Number(t.replace(/,/g, ''));
            if (Number.isFinite(n) && n >= min && (max == null || n <= max)) onChange(n);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
            e.preventDefault();
            const cur = value ?? 0;
            const next = Math.round((cur + (e.key === 'ArrowUp' ? step : -step)) * 1000) / 1000;
            if (next >= min && (max == null || next <= max)) {
              onChange(next);
              setText(String(next));
            }
          }}
        />
        {unit && <span className="input-unit">{unit}</span>}
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function SelectField<T extends string>({
  value,
  options,
  onChange,
  label,
  hint,
  testId,
}: {
  testId?: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: ReactNode;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="input-wrap">
        <select id={id} data-testid={testId} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function TextField({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: ReactNode; placeholder?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="input-wrap">
        <input id={id} type="text" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  );
}

export function Banner({ tone, icon, children, testId }: { tone: 'warn' | 'error' | 'info' | 'unres'; icon?: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <div className={`banner banner--${tone}`} role={tone === 'error' ? 'alert' : 'status'} data-testid={testId}>
      {icon ?? (tone === 'info' ? <IconInfo /> : <IconAlert />)}
      <div>{children}</div>
    </div>
  );
}

export function Section({ title, aside, children, id }: { title: ReactNode; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-head">
        <h2 className="section-title" id={id}>
          {title}
        </h2>
        {aside && <div className="section-aside">{aside}</div>}
      </div>
      {children}
    </section>
  );
}
