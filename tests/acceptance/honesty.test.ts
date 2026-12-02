/**
 * Honesty invariants (D12, spec principle 4): estimates, unverified sources and disabled rules can
 * never produce a PASS. Property-tested with fast-check over input sources and ROW intervals.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { EngineInput, EnvelopeRuleId, FrontageInput, InputSource } from '../../src/contracts/engine';
import { ALL_RULES_ON, CONCAVE_L_RING, SOI22_INPUT, SOI22_RING, SOI22_SURVEYED_INPUT } from '../../src/contracts/fixtures/plots';
import { UNVERIFIED_SOURCES, VERIFIED_SOURCES, withRules } from './helpers';
import { CONCAVE_L_WEST_EDGE, runInput } from './scenarios';

const SOURCES: InputSource[] = ['user_survey', 'official_list', 'official_gis', 'osm_measured', 'estimated', 'default'];
const arbSource = fc.constantFrom(...SOURCES);
const arbInterval = fc
  .tuple(fc.double({ min: 3, max: 40, noNaN: true }), fc.double({ min: 0, max: 6, noNaN: true }))
  .map(([min, d]) => ({ min, max: min + d }));

const arbFrontage = (edgeIndex: number): fc.Arbitrary<FrontageInput> =>
  fc.record({
    edgeIndex: fc.constant(edgeIndex),
    roadName: fc.constant('Prop road'),
    isPublic: fc.boolean(),
    isPublicSource: arbSource,
    rowWidthM: arbInterval,
    rowWidthSource: arbSource,
    connector: fc.option(
      fc.record({
        name: fc.constant('Connector'),
        rowWidthM: arbInterval,
        source: arbSource,
        continuousMinRowM: arbInterval,
        continuousSource: arbSource,
      }),
      { nil: null },
    ),
  });

const arbCase = fc.oneof(
  fc.record({ ring: fc.constant(SOI22_RING), edge: fc.constant(3) }),
  fc.record({ ring: fc.constant(CONCAVE_L_RING), edge: fc.constant(CONCAVE_L_WEST_EDGE) }),
);

const arbInput: fc.Arbitrary<EngineInput> = arbCase.chain(({ ring, edge }) =>
  fc
    .record({
      f: arbFrontage(edge),
      type: fc.constantFrom('condominium' as const, 'hotel' as const, 'office' as const),
      deed: fc.option(fc.double({ min: 500, max: 5000, noNaN: true }), { nil: null }),
    })
    .map(({ f, type, deed }) => ({
      plot: { ring, deedAreaM2: deed },
      frontages: [f],
      buildingType: type,
      options: { enabledEnvelopeRules: { ...ALL_RULES_ON }, cornerMode: 'all_frontages' as const },
    })),
);

const isUnverified = (s: InputSource) => UNVERIFIED_SOURCES.includes(s);

describe('honesty property (fast-check)', () => {
  it(
    'any unverified ROW source ⇒ no design verdict PASS',
    () => {
      fc.assert(
        fc.property(arbInput, (inp) => {
          const r = runInput(inp);
          if (inp.frontages.some((f) => isUnverified(f.rowWidthSource))) {
            for (const d of r.designs) if (d.verdict === 'PASS') return false;
          }
          return true;
        }),
        { numRuns: 60, seed: 20261204 },
      );
    },
    120_000,
  );

  it(
    'a PASS check never lists an unverified input and always has a VERIFIED_PRIMARY rule',
    () => {
      fc.assert(
        fc.property(arbInput, (inp) => {
          const r = runInput(inp);
          for (const d of r.designs)
            for (const c of d.checks)
              if (c.status === 'PASS') {
                if (c.ruleConfidence !== 'VERIFIED_PRIMARY') return false;
                if (c.inputsUsed.some((i) => !VERIFIED_SOURCES.includes(i.source))) return false;
              }
          return true;
        }),
        { numRuns: 60, seed: 4 },
      );
    },
    120_000,
  );

  it(
    'checks that depend on the ROW declare it in inputsUsed with its true source',
    () => {
      fc.assert(
        fc.property(arbInput, (inp) => {
          const f = inp.frontages[0]!;
          if (!f.isPublic || f.connector === null) return true; // access may fail before the width is consulted
          const r = runInput(inp);
          const src = f.rowWidthSource;
          for (const d of r.designs) {
            const access = d.checks.filter((c) => /access/i.test(c.id) && c.status !== 'NOT_APPLICABLE');
            for (const c of access) if (!c.inputsUsed.some((i) => i.source === src)) return false;
          }
          return true;
        }),
        { numRuns: 30, seed: 7 },
      );
    },
    120_000,
  );

  it(
    'the engine never throws and never returns NaN metrics for valid plots',
    () => {
      fc.assert(
        fc.property(arbInput, (inp) => {
          const r = runInput(inp);
          for (const d of r.designs) for (const v of Object.values(d.metrics)) if (typeof v === 'number' && !Number.isFinite(v)) return false;
          return true;
        }),
        { numRuns: 40, seed: 99 },
      );
    },
    120_000,
  );
});

describe('the Soi 22 GIS fixture is honest', () => {
  it('official_gis ROW ⇒ usesUnverifiedInputs and no PASS verdict', () => {
    const r = runInput(SOI22_INPUT);
    expect(r.flags.usesUnverifiedInputs).toBe(true);
    for (const d of r.designs) expect(d.verdict, d.id).not.toBe('PASS');
  });
});

const RULE_IDS = Object.keys(ALL_RULES_ON) as EnvelopeRuleId[];

describe('disabled envelope rules (what-if toggles)', () => {
  it.each(RULE_IDS)('%s off ⇒ flags.rulesDisabled = [it] and no PASS verdict', (rule) => {
    const r = runInput(withRules(SOI22_SURVEYED_INPUT, { [rule]: false }));
    expect(r.flags.rulesDisabled).toEqual([rule]);
    for (const d of r.designs) expect(d.verdict, `${d.id} PASSes with ${rule} disabled`).not.toBe('PASS');
  });

  it('all rules on ⇒ rulesDisabled is empty', () => {
    expect(runInput(SOI22_SURVEYED_INPUT).flags.rulesDisabled).toEqual([]);
  });

  it.each(RULE_IDS)('%s off never shrinks either envelope', (rule) => {
    const on = runInput(SOI22_SURVEYED_INPUT);
    const off = runInput(withRules(SOI22_SURVEYED_INPUT, { [rule]: false }));
    for (const regime of ['low_rise', 'high_rise'] as const) {
      expect(off.envelopes![regime].geometricCapacityM2, regime).toBeGreaterThanOrEqual(on.envelopes![regime].geometricCapacityM2 - 1e-3);
    }
  });

  it.each([
    ['height_plane_2to1', 'high_rise'],
    ['highrise_6m', 'high_rise'],
  ] as const)('%s off visibly enlarges the %s envelope on Soi 22', (rule, regime) => {
    const on = runInput(SOI22_SURVEYED_INPUT);
    const off = runInput(withRules(SOI22_SURVEYED_INPUT, { [rule]: false }));
    expect(off.envelopes![regime].geometricCapacityM2).toBeGreaterThan(on.envelopes![regime].geometricCapacityM2 + 1);
  });

  // On Soi 22 (ROW 11 m) the road setback is W/10 = 1.1 m, which is dominated by the building-level BMA
  // all-round 2 m (building > 15 m) — so switching it off legitimately changes nothing there. Height-dependent
  // distances apply to the whole building at its height, not storey by storey (a 22.5 m building cannot put its
  // ground floor 1.1 m from the road). Assert the road setback's effect where it binds: a 6 m soi ⇒ 6 − 3 = 3 m > 2 m.
  it('road_setback off visibly enlarges the low_rise envelope on a 6 m soi (where it binds)', () => {
    const base: EngineInput = {
      ...SOI22_SURVEYED_INPUT,
      frontages: [{ ...SOI22_SURVEYED_INPUT.frontages[0]!, rowWidthM: { min: 6, max: 6 } }],
    };
    const on = runInput(base);
    const off = runInput(withRules(base, { road_setback: false }));
    expect(off.envelopes!.low_rise.geometricCapacityM2).toBeGreaterThan(on.envelopes!.low_rise.geometricCapacityM2 + 1);
  });

  it('every enabled rule that removes area reports it per storey (removedByRuleM2) and as a ground rule layer', () => {
    const r = runInput(SOI22_SURVEYED_INPUT);
    const hr = r.envelopes!.high_rise;
    expect(hr.ruleLayers.some((l) => l.ruleId === 'highrise_6m' && l.areaM2 > 0)).toBe(true);
    expect((hr.storeys[0]?.removedByRuleM2.highrise_6m ?? 0) > 0).toBe(true);
  });
});
