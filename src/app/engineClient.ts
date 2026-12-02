/**
 * Engine client: owns the Web Worker (src/engine/worker.ts) and implements the protocol
 *   → {type:'context', context}            once, before any analysis
 *   → {type:'analyze', id, input}          per request
 *   ← {id, result} | {id, error}
 *
 * Coalescing: at most one request in flight. While computing, only the LATEST pending input is kept
 * (intermediate drag positions are dropped). Round-trip time is measured with performance.now().
 *
 * FIXTURE MODE (dev only): while the engine is still being built, the worker throws
 * "engine not implemented" (or fails to load). In `import.meta.env.DEV` the client then answers from
 * src/app/fixtures/mockResult.ts and reports mode 'fixture'. The moment the real engine returns a result
 * the client latches `realEngineSeen` and never uses the fixture again. Production builds never use it.
 * `?engine=fixture` forces fixture mode in dev (used for screenshots).
 */
import type { EngineContext, EngineInput, EngineResult } from '../contracts/engine';
import type { EngineMode } from './store';

export interface EngineClientListener {
  onComputing: () => void;
  onResult: (result: EngineResult, roundTripMs: number, mode: EngineMode, tag: number) => void;
  onError: (message: string, mode: EngineMode) => void;
  onMode: (mode: EngineMode) => void;
}

type WorkerReply = { id: number; result?: EngineResult; error?: string };

const REQUEST_TIMEOUT_MS = 15_000;

function isFeatureCollection(x: unknown): x is GeoJSON.FeatureCollection {
  return !!x && typeof x === 'object' && (x as { type?: unknown }).type === 'FeatureCollection';
}

async function fetchCollection(url: string): Promise<GeoJSON.FeatureCollection | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    // The dev server answers unknown paths with index.html (200), so validate the body.
    const text = await res.text();
    const json: unknown = JSON.parse(text);
    return isFeatureCollection(json) ? json : null;
  } catch {
    return null;
  }
}

/** Baked public/data files; falls back to the corridor fixtures if they are missing. */
export async function loadEngineContext(): Promise<{ context: EngineContext; source: 'baked' | 'fixture' }> {
  const [zoning, platforms] = await Promise.all([
    fetchCollection('/data/zoning.geojson'),
    fetchCollection('/data/platforms.geojson'),
  ]);
  if (zoning && platforms) {
    return { context: { zoning, platforms } as unknown as EngineContext, source: 'baked' };
  }
  const fx = await import('../contracts/fixtures/plots');
  return {
    context: {
      zoning: (zoning as EngineContext['zoning'] | null) ?? fx.CORRIDOR_CONTEXT.zoning,
      platforms: (platforms as EngineContext['platforms'] | null) ?? fx.CORRIDOR_CONTEXT.platforms,
    },
    source: 'fixture',
  };
}

function looksNotImplemented(msg: string): boolean {
  return /not implemented/i.test(msg);
}

export class EngineClient {
  private worker: Worker | null = null;
  private workerBroken = false;
  private contextPosted = false;
  private nextId = 1;
  private inFlight: { id: number; input: EngineInput; tag: number; t0: number; timer: number } | null = null;
  private pending: { input: EngineInput; tag: number } | null = null;
  private realEngineSeen = false;
  private readonly forceFixture: boolean;
  private disposed = false;

  constructor(private readonly listener: EngineClientListener) {
    this.forceFixture =
      import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).get('engine') === 'fixture';
    if (this.forceFixture) {
      this.contextPosted = true;
      this.listener.onMode('fixture');
      return;
    }
    this.startWorker();
  }

  private startWorker() {
    try {
      this.worker = new Worker(new URL('../engine/worker.ts', import.meta.url), { type: 'module' });
    } catch {
      this.workerBroken = true;
      this.contextPosted = true;
      this.listener.onMode(import.meta.env.DEV ? 'fixture' : 'unavailable');
      return;
    }
    this.worker.addEventListener('message', (ev: MessageEvent<WorkerReply>) => this.onReply(ev.data));
    this.worker.addEventListener('error', (ev: ErrorEvent) => {
      ev.preventDefault();
      const msg = ev.message || 'The engine worker failed to load.';
      // A bare error event (no message) means the worker script failed to load: it will never answer.
      if (!ev.message) this.workerBroken = true;
      // An error with no in-flight request means the script itself failed to load or crashed at start.
      if (!this.inFlight) {
        this.workerBroken = true;
        return;
      }
      // A bare error event (no message) is a load failure; a message is an uncaught engine exception.
      this.fail(this.inFlight, msg, !ev.message);
    });
    this.worker.addEventListener('messageerror', () => {
      if (this.inFlight) this.fail(this.inFlight, 'The engine returned a message that could not be read.', false);
    });

    void loadEngineContext().then(({ context }) => {
      if (this.disposed || !this.worker) return;
      this.worker.postMessage({ type: 'context', context });
      this.contextPosted = true;
      if (this.pending && !this.inFlight) {
        const p = this.pending;
        this.pending = null;
        this.send(p.input, p.tag);
      }
    });
  }

  /** Submit an input. `tag` is echoed back (the app uses its input version). */
  request(input: EngineInput, tag: number) {
    if (this.disposed) return;
    this.listener.onComputing();
    if (this.inFlight || !this.contextPosted) {
      this.pending = { input, tag }; // keep only the latest
      return;
    }
    this.send(input, tag);
  }

  private send(input: EngineInput, tag: number) {
    const id = this.nextId++;
    const t0 = performance.now();
    const timer = window.setTimeout(() => {
      if (this.inFlight?.id === id) this.fail(this.inFlight, 'The engine did not respond within 15 s.', false);
    }, REQUEST_TIMEOUT_MS);
    this.inFlight = { id, input, tag, t0, timer };

    if (this.forceFixture || this.workerBroken || !this.worker) {
      // Defer to keep the call asynchronous like a real worker round trip.
      queueMicrotask(() => {
        if (this.inFlight?.id === id) this.fail(this.inFlight, 'engine not implemented (worker unavailable)', true);
      });
      return;
    }
    this.worker.postMessage({ type: 'analyze', id, input });
  }

  private onReply(msg: WorkerReply) {
    const cur = this.inFlight;
    if (!cur || !msg || msg.id !== cur.id) return; // stale
    if (msg.result) {
      window.clearTimeout(cur.timer);
      this.realEngineSeen = true;
      this.inFlight = null;
      this.listener.onResult(msg.result, performance.now() - cur.t0, 'engine', cur.tag);
      this.flush();
    } else {
      this.fail(cur, msg.error ?? 'The engine returned no result.', false);
    }
  }

  private fail(cur: NonNullable<EngineClient['inFlight']>, message: string, loadFailure: boolean) {
    window.clearTimeout(cur.timer);
    this.inFlight = null;
    const canUseFixture =
      import.meta.env.DEV && !this.realEngineSeen && (this.forceFixture || loadFailure || looksNotImplemented(message));
    if (canUseFixture) {
      void import('./fixtures/mockResult').then(({ mockResult }) => {
        const result = mockResult(cur.input);
        this.listener.onResult(result, performance.now() - cur.t0, 'fixture', cur.tag);
        this.flush();
      });
      return;
    }
    this.listener.onError(message, this.realEngineSeen ? 'engine' : 'unavailable');
    this.flush();
  }

  private flush() {
    if (this.pending && !this.inFlight && this.contextPosted) {
      const p = this.pending;
      this.pending = null;
      this.send(p.input, p.tag);
    }
  }

  dispose() {
    this.disposed = true;
    if (this.inFlight) window.clearTimeout(this.inFlight.timer);
    this.worker?.terminate();
    this.worker = null;
  }
}
