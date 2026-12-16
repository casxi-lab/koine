// On touch devices the search index exists only while the palette is open: in WebKit it takes some
// 375 MB, which on a phone, added to a canvas page, exceeds what iOS allows a tab. Nothing fetches
// the search manifest (search.json) or a text shard (docs/search-*.json) before the first open, a
// search works once the palette is open (with hits of the new index, never the last session's) and
// the shards are fetched then, closing it ends the search worker, also in the middle of the shards and
// without a main-thread build after it (no request after the close), and the next open builds the
// index and fetches the shards again (koine/0.3/A04/T05).

import { expect, test, type Page } from '@playwright/test';

const searchWorkers = (page: Page) => page.workers().filter(w => /search/.test(w.url())).length;
const SEARCH_DATA = /\/data\/(?:search\.json|docs\/search-[^/]*\.json)$/;

test('touch: the search index is built only while the palette is open', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch devices only; desktop warms the index on idle (palette.spec.ts)');
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  const fetched: string[] = [];
  let last = Date.now();
  page.on('request', r => {
    last = Date.now();
    if (SEARCH_DATA.test(new URL(r.url()).pathname)) fetched.push(r.url());
  });
  let chunk = false;
  page.on('requestfinished', r => {
    if (/CommandPalette/.test(r.url())) chunk = true;
  });

  await page.goto('/roadmap?view=graph');
  await expect(page.locator('.react-flow__node').first()).toBeVisible();
  // The idle warm-up still loads the palette module, but builds no index: once the network has been
  // quiet for 2 s (a warm-up would request the worker right after the module).
  await expect.poll(() => chunk, { timeout: 15_000 }).toBe(true);
  await expect.poll(() => Date.now() - last, { timeout: 20_000 }).toBeGreaterThan(2000);
  expect(fetched).toEqual([]);
  expect(searchWorkers(page)).toBe(0);

  const input = page.getByTestId('palette-input');
  const building = page.getByLabel('正在建立索引');
  let before = 0;
  for (const [round, query] of [[1, '调度'], [2, 'krepi']] as const) {
    await page.getByTestId('search-button-mobile').click();
    await input.fill(query);
    // While the index builds, no hits are shown (not even the last session's).
    if ((await building.count()) > 0) await expect(page.getByTestId('palette-item')).toHaveCount(0);
    await expect(building).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByTestId('palette-item').first()).toBeVisible();
    // Opening fetches the manifest and then the shards; all are in once the line under the input goes.
    await expect(page.getByTestId('palette-text')).toHaveCount(0, { timeout: 20_000 });
    expect(fetched.length, `open ${round}`).toBeGreaterThan(before + 1);
    expect(fetched[before], `open ${round}`).toMatch(/\/data\/search\.json$/);
    before = fetched.length;
    expect(searchWorkers(page), `open ${round}`).toBe(1);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('palette')).toBeHidden();
    await expect.poll(() => searchWorkers(page), { message: `closed ${round}` }).toBe(0);
  }

  // Closing while the shards arrive ends the worker at once, and never falls back to a build on the
  // main thread (which would fetch search.json again): nothing is requested after the close.
  await page.route(/\/data\/docs\/search-[^/]*\.json$/, async route => {
    await new Promise(r => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  await page.getByTestId('search-button-mobile').click();
  await expect(input).toBeVisible();
  await expect.poll(() => searchWorkers(page)).toBe(1);
  await expect.poll(() => fetched.length).toBeGreaterThan(before + 1);
  await expect(page.getByTestId('palette-text')).toContainText('正在载入正文索引');
  await page.waitForTimeout(200);
  const issued = fetched.length;
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('palette')).toBeHidden();
  await expect.poll(() => searchWorkers(page), { timeout: 1000, message: 'aborted build' }).toBe(0);
  await page.waitForTimeout(2000);
  expect(searchWorkers(page)).toBe(0);
  expect(fetched.length, 'no request after the close').toBe(issued);
  expect(errors).toEqual([]);
});
