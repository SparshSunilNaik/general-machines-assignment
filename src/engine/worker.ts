/**
 * Web Worker wrapper. Messages in: {type:'context', context} | {type:'analyze', id, input}.
 * Messages out: {id, result}, or {id, error} if something throws (analyze() itself catches and
 * returns ok=false, so this is a last resort).
 */
import type { EngineContext, EngineInput, EngineResult } from '../contracts/engine';
import { analyze, ENGINE_VERSION } from './index';

type InMsg = { type: 'context'; context: EngineContext } | { type: 'analyze'; id: number | string; input: EngineInput };

let context: EngineContext | null = null;

function missingContext(): EngineResult {
  return {
    ok: false,
    issues: [{ code: 'MISSING_INPUT', severity: 'error', message: 'Engine context (zoning and platform data) has not been loaded yet.' }],
    plot: null,
    zoning: null,
    rules: [],
    envelopes: null,
    designs: [],
    flags: { rulesDisabled: [], usesUnverifiedInputs: true },
    timingsMs: { total: 0, envelope: 0, designs: 0, checks: 0 },
    engineVersion: ENGINE_VERSION,
  };
}

self.onmessage = (ev: MessageEvent<InMsg>) => {
  const msg = ev.data;
  if (!msg || typeof msg !== 'object') return;
  if (msg.type === 'context') {
    context = msg.context;
    return;
  }
  if (msg.type === 'analyze') {
    try {
      const result = context ? analyze(msg.input, context) : missingContext();
      self.postMessage({ id: msg.id, result });
    } catch (e) {
      self.postMessage({ id: msg.id, error: e instanceof Error ? e.message : String(e) });
    }
  }
};
