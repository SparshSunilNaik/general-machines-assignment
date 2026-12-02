/**
 * Status semantics come from spec/rules-spec.ts (checkStatus / overallVerdict). checkStatus is
 * re-exported unchanged; verdictOf mirrors overallVerdict over contract CheckResults (the spec's
 * CheckResult has a narrower id type) and is tested for equivalence in status.test.ts.
 */
import type { CheckResult, CheckStatus } from '../contracts/engine';
import { checkStatus } from '../../spec/rules-spec';

export { checkStatus };

export function verdictOf(checks: Pick<CheckResult, 'status'>[]): Exclude<CheckStatus, 'NOT_APPLICABLE'> {
  const s = checks.filter((c) => c.status !== 'NOT_APPLICABLE').map((c) => c.status);
  if (s.includes('FAIL')) return 'FAIL';
  if (s.includes('UNRESOLVED')) return 'UNRESOLVED';
  if (s.includes('CONDITIONAL')) return 'CONDITIONAL';
  return 'PASS';
}

/** Weakest of several confidences (VERIFIED_PRIMARY strongest). */
export function weakestConfidence(
  ...c: ('VERIFIED_PRIMARY' | 'SECONDARY_ONLY' | 'INTERPRETATION' | 'UNVERIFIED')[]
): 'VERIFIED_PRIMARY' | 'SECONDARY_ONLY' | 'INTERPRETATION' | 'UNVERIFIED' {
  const order = ['VERIFIED_PRIMARY', 'SECONDARY_ONLY', 'INTERPRETATION', 'UNVERIFIED'] as const;
  let w = 0;
  for (const x of c) w = Math.max(w, order.indexOf(x));
  return order[w]!;
}
