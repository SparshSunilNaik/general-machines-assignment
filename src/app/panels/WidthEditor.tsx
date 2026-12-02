import type { InputSource } from '../../contracts/engine';
import { InfoTip, NumberField, Segmented, SelectField } from '../components/ui';
import { interval } from '../lib/format';
import { ROW_SOURCES } from '../lib/labels';
import { GIS_TOLERANCE_M, UNKNOWN_ROW, widthToInterval, type WidthDraft } from '../store';

/** Plan road-list width classes (Bangkok Comprehensive Plan 2556, road lists 11–14). */
const PLAN_CLASSES: { label: string; min: number; max: number }[] = [
  { label: '10–11.99 m', min: 10, max: 11.99 },
  { label: '12–15.99 m', min: 12, max: 15.99 },
  { label: '16–29.99 m', min: 16, max: 29.99 },
  { label: '≥ 30 m', min: 30, max: 30 },
];

export function WidthEditor({ label, draft, onChange, testIdPrefix }: { label: string; draft: WidthDraft; onChange: (d: WidthDraft) => void; testIdPrefix?: string }) {
  const tid = (s: string) => (testIdPrefix ? `${testIdPrefix}-${s}` : undefined);
  const src = ROW_SOURCES.find((s) => s.id === draft.source) ?? ROW_SOURCES[0]!;
  const { interval: iv, known } = widthToInterval(draft);
  const set = (patch: Partial<WidthDraft>) => onChange({ ...draft, ...patch });

  let derivedNote: string;
  if (!known) derivedNote = `Unknown — evaluated across ${interval(UNKNOWN_ROW)}, worst case per rule`;
  else if (draft.mode === 'single' && draft.source === 'official_gis') derivedNote = `Indicative ±${GIS_TOLERANCE_M.toFixed(1)} m (D22)`;
  else if (draft.mode === 'range') derivedNote = 'Each rule takes its own worst case (D5)';
  else derivedNote = 'Exact value';

  return (
    <div className="stack-sm">
      <div className="row-between">
        <span className="field-label">
          {label}
          <InfoTip label="What is ROW width?" align="start">
            Legal right-of-way (เขตทาง) — boundary to boundary, including footpaths. Not the carriageway: OSM kerb-to-kerb widths understate it.
          </InfoTip>
        </span>
        <Segmented
          label={`${label}: single value or range`}
          value={draft.mode}
          onChange={(mode) => set({ mode, ...(mode === 'range' && draft.min == null && draft.value != null ? { min: draft.value, max: draft.value } : {}) })}
          options={[
            { id: 'single', label: 'Single' },
            { id: 'range', label: 'Range' },
          ]}
          className="seg--sm"
        />
      </div>
      {draft.mode === 'single' ? (
        <NumberField testId={tid('width')} label={`${label} (metres)`} hideLabel value={draft.value} onChange={(value) => set({ value })} unit="m" step={0.5} placeholder="e.g. 11.0" max={200} />
      ) : (
        <div className="grid-2">
           <NumberField testId={tid('min')} label="Minimum" value={draft.min} onChange={(min) => set({ min })} unit="m" step={0.5} max={200} />
           <NumberField testId={tid('max')} label="Maximum" value={draft.max} onChange={(max) => set({ max })} unit="m" step={0.5} max={200} />
        </div>
      )}
      <SelectField<InputSource>
        testId={tid('source')}
        label={
          <>
            Source
            <InfoTip label="About this source" align="start">
              {src.blurb}
            </InfoTip>
          </>
        }
        value={draft.source}
        onChange={(source) => set({ source })}
        options={ROW_SOURCES.map((s) => ({ id: s.id, label: s.label }))}
      />
      {draft.source === 'official_list' && (
        <div className="class-chips" role="group" aria-label="Plan road-list width class">
          {PLAN_CLASSES.map((c) => (
            <button
              key={c.label}
              type="button"
              className="class-chip"
              aria-pressed={draft.mode === 'range' && draft.min === c.min && draft.max === c.max}
              onClick={() => set({ mode: 'range', min: c.min, max: c.max })}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      <div className="derived" aria-live="polite">
        <span>{derivedNote}</span>
        <b>{interval(iv)}</b>
      </div>
    </div>
  );
}
