/**
 * Harness self-test: proves the browser + server setup is sound independent of the app's state,
 * so a red app.spec.ts means the app, not the harness.
 */
import { expect, test } from '@playwright/test';

test('headless Chromium has hardware-free WebGL2 (SwiftShader/ANGLE)', async ({ page }) => {
  await page.setContent('<canvas id="c" width="64" height="64"></canvas>');
  const gl = await page.evaluate(() => {
    const c = document.getElementById('c') as HTMLCanvasElement;
    const ctx = c.getContext('webgl2');
    if (!ctx) return null;
    const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
    ctx.clearColor(1, 0, 0, 1);
    ctx.clear(ctx.COLOR_BUFFER_BIT);
    const px = new Uint8Array(4);
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, px);
    return {
      renderer: dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(ctx.getParameter(ctx.RENDERER)),
      maxTexture: Number(ctx.getParameter(ctx.MAX_TEXTURE_SIZE)),
      pixel: [...px],
    };
  });
  expect(gl, 'WebGL2 unavailable — MapLibre cannot render').not.toBeNull();
  console.log(`[harness] WebGL renderer: ${gl!.renderer}, MAX_TEXTURE_SIZE ${gl!.maxTexture}`);
  expect(gl!.pixel).toEqual([255, 0, 0, 255]);
  expect(gl!.maxTexture).toBeGreaterThanOrEqual(4096);
});

test('production build is served with the app shell', async ({ page, request }) => {
  const res = await request.get('/');
  expect(res.status()).toBe(200);
  expect(await res.text()).toContain('<div id="root">');
  await page.goto('/');
  await expect(page).toHaveTitle(/Plot Feasibility/i);
  await expect(page.locator('#root')).not.toBeEmpty();
});

test('module workers are supported (engine runs in a Web Worker)', async ({ page }) => {
  await page.goto('/');
  const ok = await page.evaluate(async () => {
    const src = 'self.onmessage = (e) => self.postMessage(e.data * 2);';
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const w = new Worker(url, { type: 'module' });
    const v = await new Promise<number>((res) => {
      w.onmessage = (e) => res(e.data as number);
      w.postMessage(21);
    });
    w.terminate();
    return v;
  });
  expect(ok).toBe(42);
});
