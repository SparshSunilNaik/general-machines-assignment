// DEV-ONLY: draw shapes in the harness with real pointer events and print the resulting ring length.
//   node src/map/dev/drawcheck.mjs [baseUrl]
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5247';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
page.on('console', (m) => {
  if (m.text().startsWith('[dbg]')) console.log(m.text());
});

async function draw(pts) {
  await page.getByRole('button', { name: /draw/i }).first().click();
  await page.waitForTimeout(250);
  for (const p of pts) {
    const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? `${e.tagName}.${e.className}` : 'none'; }, [p.x, p.y]);
    console.log('click at', Math.round(p.x), Math.round(p.y), 'hits', hit);
    await page.mouse.move(p.x, p.y, { steps: 4 });
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(180);
  }
  await page.mouse.move(pts[0].x, pts[0].y, { steps: 4 });
  await page.mouse.click(pts[0].x, pts[0].y);
  await page.waitForTimeout(600);
}

const APP = process.env.APP === '1';
await page.goto(APP ? `${base}/?mapdebug` : `${base}/src/map/dev/harness.html?env=0&mapdebug`);
if (APP) await page.getByText(/Computed in/).first().waitFor({ timeout: 60000 });
// HIDE_OVERLAYS=1: remove app overlays sitting on the map, to tell map bugs from overlay interception
if (process.env.HIDE_OVERLAYS === '1') await page.addStyleTag({ content: 'details.legend { display: none !important; }' });
else await page.waitForFunction(() => /ready/.test(document.querySelector('[data-testid=status]')?.textContent ?? ''), null, { timeout: 30000 });
await page.waitForTimeout(1500);
const box = await page.locator('canvas.maplibregl-canvas').boundingBox();
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
const s = Math.min(80, box.width / 6, box.height / 6);
const ringLen = () => page.evaluate(() => window.__lastRing?.length ?? window.__app?.getState().input?.plot.ring.length ?? -1);

await draw([
  { x: cx - s, y: cy - s },
  { x: cx, y: cy - s },
  { x: cx, y: cy },
  { x: cx + s, y: cy },
  { x: cx + s, y: cy + s },
  { x: cx - s, y: cy + s },
]);
console.log('L ring length', await ringLen());
await page.screenshot({ path: process.argv[3] ?? '/tmp/drawcheck-L.png' });

await draw([
  { x: cx - 70, y: cy - 70 },
  { x: cx + 70, y: cy + 70 },
  { x: cx + 70, y: cy - 70 },
  { x: cx - 70, y: cy + 70 },
]);
console.log('bow-tie ring length', await ringLen());
await browser.close();
