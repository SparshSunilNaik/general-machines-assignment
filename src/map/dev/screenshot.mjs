// DEV-ONLY visual check for the SiteMap harness.
//   node src/map/dev/screenshot.mjs [baseUrl] [outDir] [query...]
// Each query string produces one screenshot, e.g. "design=1" "zoning=1&rules=1" "sat=1".
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:5191';
const out = process.argv[3] ?? '/tmp';
const queries = process.argv.slice(4);
if (!queries.length) queries.push('');

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(`[console.${m.type()}]`, m.text().slice(0, 300));
});
page.on('pageerror', (e) => console.log('[pageerror]', e.message, (e.stack ?? '').split('\n').slice(1, 6).join(' | ')));

for (const [i, q] of queries.entries()) {
  await page.unrouteAll();
  // "offline" in the query: block the basemap provider to exercise the built-in fallback style
  if (q.includes('offline')) await page.route(/openfreemap\.org|arcgisonline\.com/, (r) => r.abort());
  const url = `${base}/src/map/dev/harness.html${q ? '?' + q.split('#')[0] : ''}`;
  await page.goto(url);
  await page.waitForFunction(() => /ready|error/.test(document.querySelector('[data-testid=status]')?.textContent ?? ''), null, { timeout: 30_000 }).catch(() => console.log('status timeout'));
  console.log(i, q, '→', await page.textContent('[data-testid=status]'));
  // optional actions after '#': cam=<mode>, click=<x>,<y>
  const actions = (q.split('#')[1] ?? '').split(';').filter(Boolean);
  await page.waitForTimeout(2500);
  for (const a of actions) {
    const [k, v] = a.split('=');
    if (k === 'cam') await page.click(`button:has-text("${v}")`);
    if (k === 'btn') await page.click(`button:has-text("${v}")`);
    if (k === 'click') {
      const [x, y] = v.split(',').map(Number);
      await page.mouse.click(x, y);
    }
    if (k === 'drag') {
      const [x0, y0, x1, y1] = v.split(',').map(Number);
      await page.mouse.move(x0, y0);
      await page.mouse.down();
      for (let s = 1; s <= 10; s++) await page.mouse.move(x0 + ((x1 - x0) * s) / 10, y0 + ((y1 - y0) * s) / 10);
      await page.mouse.up();
    }
    if (k === 'wait') await page.waitForTimeout(Number(v));
    await page.waitForTimeout(1800);
  }
  const file = `${out}/map-${i}.png`;
  await page.screenshot({ path: file });
  console.log('  info:', (await page.textContent('[data-testid=info]'))?.slice(0, 300), '| edits:', await page.textContent('[data-testid=edits]'));
  console.log('  saved', file);
}
await browser.close();
