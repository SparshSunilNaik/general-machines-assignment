/**
 * Number formatting. Conventions (product rule): areas 0 dp, distances 2 dp, FAR 2 dp,
 * thousands separators everywhere, units always shown.
 */
import type { Interval } from '../../contracts/engine';

const nf0 = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const finite = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);

export const num0 = (n: number | null | undefined) => (finite(n) ? nf0.format(n) : '—');
export const num1 = (n: number | null | undefined) => (finite(n) ? nf1.format(n) : '—');
export const num2 = (n: number | null | undefined) => (finite(n) ? nf2.format(n) : '—');

/** "3,352 m²" */
export const area = (m2: number | null | undefined) => (finite(m2) ? `${nf0.format(m2)} m²` : '—');
/** "11.00 m" */
export const dist = (m: number | null | undefined) => (finite(m) ? `${nf2.format(m)} m` : '—');
/** "7.98" */
export const far = (x: number | null | undefined) => (finite(x) ? nf2.format(x) : '—');
export const pct = (share: number | null | undefined, dp = 1) =>
  finite(share) ? `${(share * 100).toFixed(dp)} %` : '—';
export const ms = (t: number | null | undefined) => (finite(t) ? `${t < 10 ? t.toFixed(1) : nf0.format(t)} ms` : '—');

/** "9.50–12.50 m" or "11.00 m" */
export function interval(i: Interval | null | undefined, unit = 'm'): string {
  if (!i || !finite(i.min) || !finite(i.max)) return '—';
  if (Math.abs(i.max - i.min) < 1e-9) return `${nf2.format(i.min)} ${unit}`;
  return `${nf2.format(i.min)}–${nf2.format(i.max)} ${unit}`;
}

// ───────────────────────────── Thai land units ─────────────────────────────
// 1 rai = 1,600 m² · 1 ngan = 400 m² · 1 square wah = 4 m²

export const RAI_M2 = 1600;
export const NGAN_M2 = 400;
export const WAH_M2 = 4;

export interface RaiNganWah {
  rai: number;
  ngan: number;
  sqWah: number;
}

export function toRaiNganWah(m2: number): RaiNganWah {
  const safe = Math.max(0, m2);
  const rai = Math.floor(safe / RAI_M2 + 1e-9);
  const rem1 = safe - rai * RAI_M2;
  const ngan = Math.floor(rem1 / NGAN_M2 + 1e-9);
  const rem2 = rem1 - ngan * NGAN_M2;
  return { rai, ngan, sqWah: rem2 / WAH_M2 };
}

export function fromRaiNganWah(r: Partial<RaiNganWah>): number {
  return (r.rai ?? 0) * RAI_M2 + (r.ngan ?? 0) * NGAN_M2 + (r.sqWah ?? 0) * WAH_M2;
}

/** "2 rai 0 ngan 38.0 sq wah" */
export function rnw(m2: number | null | undefined): string {
  if (!finite(m2)) return '—';
  const r = toRaiNganWah(m2);
  return `${r.rai} rai ${r.ngan} ngan ${nf1.format(r.sqWah)} sq wah`;
}

/** Compact Thai deed notation "2-0-38.0" (rai-ngan-wah). */
export function rnwCompact(m2: number | null | undefined): string {
  if (!finite(m2)) return '—';
  const r = toRaiNganWah(m2);
  return `${r.rai}-${r.ngan}-${nf1.format(r.sqWah)}`;
}
