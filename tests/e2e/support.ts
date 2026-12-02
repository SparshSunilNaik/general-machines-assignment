/**
 * Shared e2e helpers. UI contract the app must honour (agreed selectors — see tests/e2e/README section
 * in the coordinator report):
 *
 *   text      "Computed in <N> ms"                 — shown after every completed recompute (ready signal)
 *   testid    compute-ms                            — element containing that text; optional data-ms="<N>"
 *   testid    plot-area                             — plot area text (changes whenever the ring changes)
 *   testid    gfa-total                             — GFA total of the selected design
 *   testid    design-card  [data-design-id]         — one per design
 *   testid    verdict-chip [data-status]            — inside each design card; data-status ∈ PASS|CONDITIONAL|FAIL|UNRESOLVED
 *   testid    check-row    [data-check-id][data-status] — one per check of the selected design
 *   testid    validation-error (role="alert")       — blocking geometry errors (e.g. self-intersection)
 *   testid    building-type  — <select> with option values condominium|hotel|office, OR a radiogroup of radios named Condominium/Hotel/Office
 *   testid    row-source     — <select> with InputSource option values (user_survey, official_gis, …)
 *   testid    row-min / row-max (or a single row-width) — numeric ROW inputs (m)
 *   button    accessible name /draw/i               — starts a new polygon (terra-draw polygon mode)
 *   canvas    canvas.maplibregl-canvas              — MapLibre canvas
 *
 * Optional window hooks (used when present; tests degrade to DOM-only checks otherwise):
 *   window.__map  : maplibregl.Map
 *   window.__app  : { getState(): { input: EngineInput|null; result: EngineResult|null; inputSeq: number; resultSeq: number } }
 *                   resultSeq = inputSeq of the input that produced `result` (so resultSeq === inputSeq ⇔ not stale)
 *   window.__perf : { computeMs: number[] }   — worker round-trip (postMessage → result) per completed analyze
 */
import { expect, type ConsoleMessage, type Locator, type Page, type TestInfo } from '@playwright/test';
import type { BuildingTypeId, EngineInput, EngineResult, InputSource, LngLat } from '../../src/contracts/engine';

export const READY_TEXT = /Computed in\s*[\d.,]+\s*ms/i;
export const MAP_LOAD_TIMEOUT = 60_000;

export interface AppState {
  input: EngineInput | null;
  result: EngineResult | null;
  inputSeq: number;
  resultSeq: number;
}

/** Hooks are read through a cast (not a global augmentation) so they cannot clash with the app's own typings. */
export interface HookWindow {
  __map?: { project(p: LngLat): { x: number; y: number }; loaded(): boolean; getContainer(): HTMLElement };
  __app?: { getState(): AppState };
  __perf?: { computeMs: number[] };
  __e2eMarker?: number;
}

/** Console errors and page errors, minus network failures of third-party hosts (tiles) — those are not app bugs. */
export function collectErrors(page: Page): { errors: string[]; external: string[] } {
  const errors: string[] = [];
  const external: string[] = [];
  const isLocal = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url) || url === '';
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() !== 'error') return;
    const url = m.location().url ?? '';
    const text = m.text();
    if (/Failed to load resource|AJAXError|net::ERR_/i.test(text) && !isLocal(url)) external.push(`${text} @ ${url}`);
    else errors.push(`${text}${url ? ` @ ${url}` : ''}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', (r) => {
    if (isLocal(r.url())) errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`);
    else external.push(`requestfailed: ${r.url()}`);
  });
  return { errors, external };
}

export function mapCanvas(page: Page): Locator {
  return page.locator('canvas.maplibregl-canvas').first();
}

/** Load the app and wait until the map canvas has a WebGL context and the first result is shown. */
export async function openApp(page: Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(mapCanvas(page)).toBeVisible({ timeout: MAP_LOAD_TIMEOUT });
  const hasGl = await mapCanvas(page).evaluate((c: HTMLCanvasElement) => !!(c.getContext('webgl2') ?? c.getContext('webgl')));
  expect(hasGl, 'MapLibre canvas has no WebGL context (SwiftShader flags?)').toBe(true);
  await expect(page.getByText(READY_TEXT).first()).toBeVisible({ timeout: MAP_LOAD_TIMEOUT });
  const hasMapHook = await page.evaluate(() => !!(window as unknown as HookWindow).__map);
  if (hasMapHook) await page.waitForFunction(() => (window as unknown as HookWindow).__map!.loaded(), null, { timeout: MAP_LOAD_TIMEOUT });
  await page.evaluate(() => {
    (window as unknown as HookWindow).__e2eMarker = Math.random();
  });
}

/** Proof that no reload happened since openApp(): the marker survives and there is a single navigation entry. */
export async function expectNoReload(page: Page): Promise<void> {
  const r = await page.evaluate(() => ({
    marker: typeof (window as unknown as HookWindow).__e2eMarker === 'number',
    navs: performance.getEntriesByType('navigation').length,
  }));
  expect(r.marker, 'page was reloaded (window marker lost)').toBe(true);
  expect(r.navs).toBe(1);
}

export async function appState(page: Page): Promise<AppState | null> {
  return page.evaluate(() => {
    const app = (window as unknown as HookWindow).__app;
    return app ? (JSON.parse(JSON.stringify(app.getState())) as AppState) : null;
  });
}

/** A string that changes whenever a new result is rendered. */
export async function resultSignature(page: Page): Promise<string> {
  return page.evaluate(() => {
    const t = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.textContent ?? '';
    const app = (window as unknown as HookWindow).__app;
      const seq = app ? String(app.getState().resultSeq) : '';
    const checks = [...document.querySelectorAll('[data-testid="check-row"]')]
      .map((e) => `${e.getAttribute('data-check-id')}:${e.getAttribute('data-status')}`)
      .join(',');
    return [seq, t('plot-area'), t('gfa-total'), t('compute-ms'), checks].join('|');
  });
}

/** Wait until the rendered result differs from `prev`; returns elapsed ms. */
export async function waitForResultChange(page: Page, prev: string, timeout = 5_000): Promise<number> {
  const t0 = Date.now();
  await page.waitForFunction(
    (p) => {
      const t = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.textContent ?? '';
      const app = (window as unknown as HookWindow).__app;
      const seq = app ? String(app.getState().resultSeq) : '';
      const checks = [...document.querySelectorAll('[data-testid="check-row"]')]
        .map((e) => `${e.getAttribute('data-check-id')}:${e.getAttribute('data-status')}`)
        .join(',');
      return [seq, t('plot-area'), t('gfa-total'), t('compute-ms'), checks].join('|') !== p;
    },
    prev,
    { timeout, polling: 'raf' },
  );
  return Date.now() - t0;
}

/** Wait until the latest input has been computed (resultSeq caught up) when the hook exists; else until the DOM is stable. */
export async function waitForSettled(page: Page, timeout = 10_000): Promise<void> {
  const hasHook = await page.evaluate(() => !!(window as unknown as HookWindow).__app);
  if (hasHook) {
    await page.waitForFunction(() => {
      const s = (window as unknown as HookWindow).__app!.getState();
      return s.result !== null && s.resultSeq === s.inputSeq;
    }, null, { timeout });
    return;
  }
  let last = await resultSignature(page);
  const deadline = Date.now() + timeout;
  for (;;) {
    await page.waitForTimeout(300);
    const now = await resultSignature(page);
    if (now === last) return;
    if (Date.now() > deadline) throw new Error('results never settled');
    last = now;
  }
}

/** Absolute page pixel of a map coordinate (needs (window as unknown as HookWindow).__map). */
export async function lngLatToPage(page: Page, p: LngLat): Promise<{ x: number; y: number } | null> {
  return page.evaluate((pt) => {
    const m = (window as unknown as HookWindow).__map;
    if (!m) return null;
    const px = m.project(pt);
    const r = m.getContainer().getBoundingClientRect();
    return { x: r.left + px.x, y: r.top + px.y };
  }, p);
}

/** Page pixels of the current plot vertices: from the hooks when available, else `fallback`. */
export async function vertexPixels(page: Page, fallback: { x: number; y: number }[]): Promise<{ x: number; y: number }[]> {
  const s = await appState(page);
  const ring = s?.input?.plot.ring;
  if (!ring) return fallback;
  const out: { x: number; y: number }[] = [];
  for (const v of ring) {
    const px = await lngLatToPage(page, v);
    if (!px) return fallback;
    out.push(px);
  }
  return out;
}

export async function canvasBox(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await mapCanvas(page).boundingBox();
  if (!box) throw new Error('map canvas has no bounding box');
  return box;
}

export async function startDrawing(page: Page): Promise<void> {
  await page.getByRole('button', { name: /draw/i }).first().click();
  await page.waitForTimeout(250);
}

/** Click vertices one by one (terra-draw needs distinct clicks), then close on the first vertex. */
export async function drawPolygon(page: Page, pts: { x: number; y: number }[]): Promise<void> {
  for (const p of pts) {
    await page.mouse.move(p.x, p.y, { steps: 4 });
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(180);
  }
  const first = pts[0]!;
  await page.mouse.move(first.x, first.y, { steps: 4 });
  await page.mouse.click(first.x, first.y);
  await page.waitForTimeout(300);
}

/** Drag a vertex with real pointer events. */
export async function dragVertex(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, steps = 8): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}

export async function selectBuildingType(page: Page, type: BuildingTypeId): Promise<void> {
  const label = { condominium: /condo/i, hotel: /hotel/i, office: /office/i }[type];
  const ctl = page.getByTestId('building-type');
  if ((await ctl.count()) > 0) {
    const tag = await ctl.first().evaluate((e) => e.tagName.toLowerCase());
    if (tag === 'select') {
      await ctl.first().selectOption(type);
      return;
    }
    await ctl.first().getByRole('radio', { name: label }).or(ctl.first().getByRole('button', { name: label })).or(ctl.first().getByRole('tab', { name: label })).first().click();
    return;
  }
  // Fallback: a segmented control labelled "Building type" (buttons with aria-pressed) or a radiogroup.
  const group = page.getByRole('group', { name: /building type/i }).or(page.getByRole('radiogroup', { name: /building type/i })).first();
  await group.getByRole('button', { name: label }).or(group.getByRole('radio', { name: label })).first().click();
}

/** Set the (first) frontage ROW to a surveyed single value. */
export async function setSurveyedRow(page: Page, widthM: number, source: InputSource = 'user_survey'): Promise<void> {
  const src = page.getByTestId('row-source');
  if ((await src.count()) > 0) await src.first().selectOption(source);
  else await page.getByRole('combobox', { name: /source/i }).first().selectOption(source);

  // Prefer a single-value mode when the editor offers "single value or range".
  const mode = page.getByRole('group', { name: /ROW width.*single value or range/i }).first();
  if ((await mode.count()) > 0) await mode.getByRole('button', { name: /single/i }).first().click();

  const single = page.getByTestId('row-width').or(page.getByLabel(/^ROW width \(metres\)$/i)).first();
  if ((await single.count()) > 0) {
    await single.fill(String(widthM));
    await single.press('Tab');
    return;
  }
  for (const id of ['row-min', 'row-max']) {
    const el = page.getByTestId(id).first();
    await el.fill(String(widthM));
    await el.press('Tab');
  }
}

/** The "rule applied" switch for an envelope rule (not the map-layer visibility switch). */
export function ruleToggle(page: Page, ruleId: string, name: RegExp): Locator {
  return page
    .getByTestId(`rule-toggle-${ruleId}`)
    .or(page.getByRole('switch', { name }))
    .or(page.getByRole('checkbox', { name }))
    .first();
}

export async function checkRows(page: Page): Promise<{ id: string; status: string; text: string }[]> {
  return page.getByTestId('check-row').evaluateAll((els) =>
    els.map((e) => ({
      id: e.getAttribute('data-check-id') ?? '',
      status: e.getAttribute('data-status') ?? '',
      text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(),
    })),
  );
}

export async function shot(page: Page, info: TestInfo, name: string): Promise<void> {
  const path = info.outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: false });
  await info.attach(name, { path, contentType: 'image/png' });
}

/** Read "Computed in N ms" as a number. */
export async function computedMs(page: Page): Promise<number | null> {
  const el = page.getByTestId('compute-ms');
  if ((await el.count()) > 0) {
    const attr = await el.first().getAttribute('data-ms');
    if (attr != null && attr !== '') return Number(attr);
  }
  const txt = (await page.getByText(READY_TEXT).first().textContent()) ?? '';
  const m = txt.match(/Computed in\s*([\d.,]+)\s*ms/i);
  return m ? Number(m[1]!.replace(/,/g, '')) : null;
}
