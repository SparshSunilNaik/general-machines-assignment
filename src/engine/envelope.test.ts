import { describe, expect, it } from 'vitest';
import { SOI22_INPUT, CORRIDOR_CONTEXT } from '../contracts/fixtures/plots';
import { preparePlot, validateFrontages } from './plot';
import { resolveFrontages } from './rulesApply';
import { computeEnvelope, GeomCache } from './envelope';
import { resolveDesignParams } from './rules/defaults';
import { lookupZoning } from './zoning';

function envFor(input = SOI22_INPUT) {
  const { model } = preparePlot(input);
  if (!model) throw new Error('bad plot');
  const { valid } = validateFrontages(input, model);
  const frontages = resolveFrontages(model, valid);
  const params = resolveDesignParams(input.buildingType, input.options.designParams);
  const cache = new GeomCache();
  const inp = { plot: model, frontages, enabled: input.options.enabledEnvelopeRules, cornerMode: input.options.cornerMode, params };
  return { model, low: computeEnvelope('low_rise', inp, cache), high: computeEnvelope('high_rise', inp, cache) };
}

describe('envelope (Soi 22)', () => {
  it('computes both regimes', () => {
    const t0 = performance.now();
    const { model, low, high } = envFor();
    const t1 = performance.now();
    console.log('plot', model.areaM2.toFixed(1), 'env ms', (t1 - t0).toFixed(1));
    console.log('low', low.storeys.map((s) => s.areaM2.toFixed(0)).join(' '));
    console.log('high', high.storeys.length, high.storeys.map((s) => s.areaM2.toFixed(0)).join(' '), high.heightCapReason);
    const t2 = performance.now();
    lookupZoning(model, CORRIDOR_CONTEXT);
    const t3 = performance.now();
    lookupZoning(model, CORRIDOR_CONTEXT);
    console.log('zoning ms first', (t3 - t2).toFixed(1), 'second', (performance.now() - t3).toFixed(1));
    const t4 = performance.now();
    envFor();
    console.log('env warm ms', (performance.now() - t4).toFixed(1));
    expect(low.feasible).toBe(true);
    expect(high.feasible).toBe(true);
  });
});
