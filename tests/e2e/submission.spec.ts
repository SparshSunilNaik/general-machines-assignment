import { expect, test } from '@playwright/test';

/** The submission document (doc_url) must be a real, public page with the seven required parts in order. */
const REQUIRED = ['Live link', 'Repo', 'One-pager', 'Transcripts', 'Your setup', 'Your best project', 'About you'];

test('submission page: HTTP 200 on direct navigation, seven parts in the required order', async ({ page, request }) => {
  for (const path of ['/submission', '/submission/']) {
    const r = await request.get(path);
    expect(r.status(), path).toBe(200);
    expect(await r.text()).toContain('id="one-pager"');
  }
  await page.goto('/submission');
  const headings = (await page.locator('section.part h2').allTextContents()).map((t) => t.replace(/^\s*\d+\s*/, '').trim());
  expect(headings).toEqual(REQUIRED);
  await expect(page.getByRole('link', { name: /general-machines-assignment-tau\.vercel\.app/ }).first()).toBeVisible();
});

test('submission page: no personal contact data or credentials', async ({ request }) => {
  const html = await (await request.get('/submission')).text();
  expect(html).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/); // no email addresses
  expect(html).not.toMatch(/\+?\d[\d\s-]{9,}\d/); // no phone-like numbers
  expect(html).not.toMatch(/\b[0-9a-f]{32}\b/); // no 32-hex access-key-shaped strings
});

test('submission page: print layout hides navigation and keeps all seven parts', async ({ page }) => {
  await page.goto('/submission');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('nav.toc')).toBeHidden();
  await expect(page.locator('section.part')).toHaveCount(7);
});
