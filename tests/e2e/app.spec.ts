/**
 * Real-browser acceptance: real Chromium, real MapLibre (SwiftShader WebGL), real terra-draw pointer
 * events, real Web Worker. No mocks. Screenshots land in test-results/ (gitignored).
 */
import { expect, test } from '@playwright/test';
import {
  appState,
  canvasBox,
  checkRows,
  collectErrors,
  computedMs,
  dragVertex,
  drawPolygon,
  expectNoReload,
  mapCanvas,
  openApp,
  READY_TEXT,
  resultSignature,
  ruleToggle,
  selectBuildingType,
  setSurveyedRow,
  shot,
  startDrawing,
  vertexPixels,
  waitForResultChange,
  waitForSettled,
} from './support';

const STATUSES = /^(PASS|CONDITIONAL|FAIL|UNRESOLVED)$/;

/** An L-shaped plot of ~160 px around the canvas centre, in click order (reflex corner at index 2). */
function concaveL(c: { x: number; y: number; width: number; height: number }) {
  const cx = c.x + c.width / 2;
  const cy = c.y + c.height / 2;
  const s = Math.min(80, c.width / 6, c.height / 6);
  return [
    { x: cx - s, y: cy - s },
    { x: cx, y: cy - s },
    { x: cx, y: cy },
    { x: cx + s, y: cy },
    { x: cx + s, y: cy + s },
    { x: cx - s, y: cy + s },
  ];
}

test.describe('feasibility app — real browser', () => {
  test('loads: map canvas visible, demo plot results without reload, no console errors', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    await shot(page, info, '01-loaded');

    const cards = page.getByTestId('design-card');
    await expect(cards.first()).toBeVisible();
    expect(await cards.count(), 'at least two designs for the demo plot').toBeGreaterThanOrEqual(2);
    const chips = await page.getByTestId('verdict-chip').evaluateAll((els) => els.map((e) => e.getAttribute('data-status') ?? e.textContent?.trim() ?? ''));
    expect(chips.length).toBeGreaterThanOrEqual(2);
    for (const c of chips) expect(c).toMatch(STATUSES);
    // Demo plot uses the GIS ROW for Soi 22 ⇒ nothing may be an unconditional PASS (D12, D22)
    expect(chips).not.toContain('PASS');

    const rows = await checkRows(page);
    expect(rows.length, 'checklist rows for the selected design').toBeGreaterThan(3);
    for (const r of rows) expect(r.status).toMatch(/^(PASS|CONDITIONAL|FAIL|UNRESOLVED|NOT_APPLICABLE)$/);
    await expect(page.getByTestId('gfa-total').first()).toBeVisible();
    const ms = await computedMs(page);
    expect(ms, 'Computed in N ms').not.toBeNull();

    await expectNoReload(page);
    if (errs.external.length) info.annotations.push({ type: 'external-network', description: errs.external.slice(0, 5).join('\n') });
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });

  test('draw a concave plot by clicking the map → results update; drag a vertex → update < 500 ms, no reload', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    const box = await canvasBox(page);
    const pts = concaveL(box);

    const before = await resultSignature(page);
    await startDrawing(page);
    await drawPolygon(page, pts);
    await waitForResultChange(page, before, 10_000);
    await waitForSettled(page);
    await shot(page, info, '02-drawn-concave');

    const state = await appState(page);
    if (state?.input) expect(state.input.plot.ring.length, 'ring has the 6 clicked vertices').toBe(6);
    await expect(page.getByTestId('plot-area').first()).toBeVisible();
    await expect(page.getByTestId('validation-error')).toHaveCount(0);

    // Drag the concave corner (vertex 2) outward by 30 px.
    const vx = await vertexPixels(page, pts);
    const v = vx[2]!;
    const prev = await resultSignature(page);
    const tStart = Date.now();
    await dragVertex(page, v, { x: v.x + 30, y: v.y + 20 });
    const elapsedFromUp = await waitForResultChange(page, prev, 2_000);
    info.annotations.push({ type: 'drag→result ms (from mouseup)', description: String(elapsedFromUp) });
    info.annotations.push({ type: 'drag→result ms (from mousedown)', description: String(Date.now() - tStart) });
    expect(elapsedFromUp, 'results must update within 500 ms of releasing the vertex').toBeLessThan(500);
    await waitForSettled(page);
    await shot(page, info, '03-vertex-dragged');

    const after = await appState(page);
    if (state?.input && after?.input) {
      expect(after.input.plot.ring).not.toEqual(state.input.plot.ring);
      expect(after.result?.plot?.areaDrawnM2).not.toBe(state.result?.plot?.areaDrawnM2);
    }
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });

  test('building type condo → hotel → office changes the checklist', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    const snapshot = async () => (await checkRows(page)).map((r) => `${r.id}:${r.status}:${r.text}`).join('\n');

    await selectBuildingType(page, 'condominium');
    await waitForSettled(page);
    const condo = await snapshot();

    let prev = await resultSignature(page);
    await selectBuildingType(page, 'hotel');
    await waitForResultChange(page, prev);
    await waitForSettled(page);
    const hotel = await snapshot();
    await shot(page, info, '04-hotel');

    prev = await resultSignature(page);
    await selectBuildingType(page, 'office');
    await waitForResultChange(page, prev);
    await waitForSettled(page);
    const office = await snapshot();
    await shot(page, info, '05-office');

    expect(hotel).not.toBe(condo);
    expect(office).not.toBe(hotel);
    expect(office).not.toBe(condo);
    // a parking (or use-permission) row must exist and its requirement must differ by type
    const parking = (s: string) => s.split('\n').filter((l) => /parking|use/i.test(l)).join('\n');
    expect(parking(condo).length, 'no parking/use rows in the checklist').toBeGreaterThan(0);
    expect(parking(office)).not.toBe(parking(condo));

    const st = await appState(page);
    if (st?.input) expect(st.input.buildingType).toBe('office');
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });

  test('surveyed ROW + verified route resolves the UNRESOLVED access check (survey alone does not)', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    // The demo plot's ROW comes from BMA GIS (indicative ±1.5 m ⇒ 9.5–12.5 m straddles 10 m ⇒ UNRESOLVED).
    // Select a high-rise design so the MR33 access check is in the list.
    const hr = page.getByTestId('design-card').filter({ hasText: /high-rise|tower|podium/i }).first();
    if ((await hr.count()) > 0) await hr.click();
    await waitForSettled(page);
    let rows = await checkRows(page);
    const accessBefore = rows.filter((r) => /access/i.test(r.id));
    expect(accessBefore.length, `no access row; ids: ${rows.map((r) => r.id).join(', ')}`).toBeGreaterThan(0);
    expect(accessBefore.some((r) => r.status === 'UNRESOLVED'), JSON.stringify(accessBefore)).toBe(true);
    await shot(page, info, '06-row-gis');

    let prev = await resultSignature(page);
    await setSurveyedRow(page, 11);
    await waitForResultChange(page, prev);
    await waitForSettled(page);
    // Honesty rule (MR33 ข้อ 2 as amended by MR50): a survey at the plot does not prove the ROW along the
    // whole route to the connector, so access must stay UNRESOLVED until the route is verified too.
    rows = await checkRows(page);
    const accessMid = rows.filter((r) => /access/i.test(r.id));
    expect(accessMid.some((r) => r.status === 'UNRESOLVED'), JSON.stringify(accessMid)).toBe(true);

    prev = await resultSignature(page);
    await page.getByTestId('route-verified').first().check();
    await waitForResultChange(page, prev);
    await waitForSettled(page);
    rows = await checkRows(page);
    const accessAfter = rows.filter((r) => /access/i.test(r.id));
    expect(accessAfter.length).toBeGreaterThan(0);
    for (const r of accessAfter) expect(r.status, JSON.stringify(r)).not.toBe('UNRESOLVED');
    await shot(page, info, '07-row-surveyed');
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });

  test('drawing a bow-tie shows a visible validation error', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    const b = await canvasBox(page);
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const s = 70;
    await startDrawing(page);
    // TL → BR → TR → BL: edges 0 and 2 cross
    await drawPolygon(page, [
      { x: cx - s, y: cy - s },
      { x: cx + s, y: cy + s },
      { x: cx + s, y: cy - s },
      { x: cx - s, y: cy + s },
    ]);
    const err = page.getByTestId('validation-error').or(page.getByRole('alert')).first();
    await expect(err).toBeVisible({ timeout: 10_000 });
    await expect(err).toContainText(/self[- ]?intersect|cross(es)? itself|intersect|cross(es)? or overlap/i);
    await shot(page, info, '08-bowtie-error');
    // no stale "feasible" designs left on screen with a verdict for the invalid plot
    const st = await appState(page);
    if (st?.result) expect(st.result.ok).toBe(false);
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });

  test('rapid interaction: 30 vertex drags + type toggles in ~3 s → responsive, final result matches final input', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    const box = await canvasBox(page);
    const pts = concaveL(box);
    let prev = await resultSignature(page);
    await startDrawing(page);
    await drawPolygon(page, pts);
    await waitForResultChange(page, prev, 10_000);
    await waitForSettled(page);

    // long-frame monitor (main-thread stalls)
    await page.evaluate(() => {
      const g = window as unknown as { __gaps: number[]; __stop: boolean };
      g.__gaps = [];
      g.__stop = false;
      let last = performance.now();
      const tick = (t: number) => {
        g.__gaps.push(t - last);
        last = t;
        if (!g.__stop) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    const types = ['hotel', 'office', 'condominium'] as const;
    const t0 = Date.now();
    let v = (await vertexPixels(page, pts))[3]!;
    for (let i = 0; i < 30; i++) {
      const to = { x: v.x + (i % 2 === 0 ? 12 : -9), y: v.y + (i % 3 === 0 ? 7 : -5) };
      await dragVertex(page, v, to, 3);
      v = to;
      if (i % 10 === 9) await selectBuildingType(page, types[(i - 9) / 10]!);
    }
    const spent = Date.now() - t0;
    info.annotations.push({ type: 'rapid sequence ms', description: String(spent) });

    await waitForSettled(page, 10_000);
    const gaps = await page.evaluate(() => {
      const g = window as unknown as { __gaps: number[]; __stop: boolean };
      g.__stop = true;
      return g.__gaps;
    });
    const worst = Math.max(...gaps);
    info.annotations.push({ type: 'worst frame gap ms', description: worst.toFixed(1) });
    expect(worst, 'main thread blocked (frame gap)').toBeLessThan(500);
    await shot(page, info, '09-after-rapid');

    // final building type is condominium (last toggle), shown in the UI
    const st = await appState(page);
    if (st?.input && st.result) {
      expect(st.input.buildingType).toBe('condominium');
      expect(st.resultSeq, 'stale result: last input not computed').toBe(st.inputSeq);
      // result's plot = final ring: independent shoelace (local metres) vs reported area, ±1 %
      const ring = st.input.plot.ring;
      const lat0 = ring[0]![1];
      const kx = 111_320 * Math.cos((lat0 * Math.PI) / 180);
      const ky = 110_600;
      let a = 0;
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i]!;
        const q = ring[(i + 1) % ring.length]!;
        a += p[0] * kx * (q[1] * ky) - q[0] * kx * (p[1] * ky);
      }
      a = Math.abs(a) / 2;
      expect(Math.abs((st.result.plot?.areaDrawnM2 ?? 0) - a) / a).toBeLessThan(0.01);
      // final vertex position equals where the mouse left it (±3 px)
      const px = await vertexPixels(page, []);
      if (px.length > 3) {
        expect(Math.abs(px[3]!.x - v.x)).toBeLessThan(3);
        expect(Math.abs(px[3]!.y - v.y)).toBeLessThan(3);
      }
    } else {
      // DOM-only: the selected type control shows condominium and results are present
      await expect(page.getByText(READY_TEXT).first()).toBeVisible();
    }
    // still responsive: a fresh type toggle recomputes promptly
    prev = await resultSignature(page);
    await selectBuildingType(page, 'office');
    const ms = await waitForResultChange(page, prev, 3_000);
    expect(ms).toBeLessThan(1_000);
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });
});

test.describe('envelope rule toggles', () => {
  test('switching off the 2:1 plane flags results as illustrative, removes PASS and visibly changes the 3D view', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    await waitForSettled(page);
    await page.waitForTimeout(500); // let the 3D layer finish its first frames
    const before = await mapCanvas(page).screenshot();
    await shot(page, info, '11-rules-all-on');

    const prev = await resultSignature(page);
    const toggle = ruleToggle(page, 'height_plane_2to1', /(2\s*:\s*1|height plane).*(applied|enabled)/i);
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    await waitForResultChange(page, prev);
    await waitForSettled(page);
    await page.waitForTimeout(500);

    await expect(page.getByText(/illustrative|rules? (are )?(disabled|switched off|turned off)/i).first()).toBeVisible();
    const chips = await page.getByTestId('verdict-chip').evaluateAll((els) => els.map((e) => e.getAttribute('data-status') ?? ''));
    expect(chips).not.toContain('PASS');
    const after = await mapCanvas(page).screenshot();
    expect(after.equals(before), 'the 3D view did not change when a rule was toggled').toBe(false);
    await shot(page, info, '12-rule-2to1-off');

    const st = await appState(page);
    if (st?.result) expect(st.result.flags.rulesDisabled).toEqual(['height_plane_2to1']);
    await expectNoReload(page);
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });
});

test.describe('responsive', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

  test('390 × 844 renders without horizontal scroll', async ({ page }, info) => {
    const errs = collectErrors(page);
    await openApp(page);
    await shot(page, info, '10-mobile');
    const m = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      bodyW: document.body.scrollWidth,
      innerW: window.innerWidth,
    }));
    expect(m.scrollW, JSON.stringify(m)).toBeLessThanOrEqual(m.innerW);
    expect(m.bodyW, JSON.stringify(m)).toBeLessThanOrEqual(m.innerW);
    await expect(page.getByTestId('design-card').first()).toBeAttached();
    await expect(page.getByText(READY_TEXT).first()).toBeVisible();
    expect(errs.errors, errs.errors.join('\n')).toEqual([]);
  });
});
