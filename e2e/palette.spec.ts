// ⌘K palette (src/components/CommandPalette.tsx, src/data/search.ts): Enter opens the top hit of
// the query on screen, never an item left highlighted from an earlier query (review finding
// ux-desktop-1); entities the query names rank first (ux-desktop-5). Desktop only: the keyboard
// paths are the subject.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}
const has = (id: string) => core().entities.some(e => e.id === id);

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  return errors;
}

/** Open the palette and wait until its index answers queries. */
async function openPalette(page: Page) {
  await page.keyboard.press('ControlOrMeta+k');
  await expect(page.getByTestId('palette-input')).toBeVisible();
  await expect(page.getByLabel('正在建立索引')).toHaveCount(0, { timeout: 20_000 });
}

/** The highlighted item's value (an entity id for hits). */
const highlighted = (page: Page) => page.locator('[cmdk-item][data-selected="true"]').getAttribute('data-value');
const items = (page: Page) => page.getByTestId('palette-item');

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard paths are checked on desktop');
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
});

test('Enter opens the top hit of the current query, not a stale highlight', async ({ page }) => {
  const errors = watchErrors(page);
  test.skip(!has('KD-61'), 'needs the KD register of the real bundle');
  await openPalette(page);
  await page.keyboard.type('KD-6');
  await expect(items(page).first()).toBeVisible();
  // Move the highlight down the list of "KD-6".
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
  const stale = await highlighted(page);
  expect(stale).not.toBe('KD-61');
  // Then type the rest and press Enter at once, before the results of "KD-61" could be read.
  await page.keyboard.type('1');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/e\/KD-61$/);
  expect(errors).toEqual([]);
});

test('the highlight follows the results; arrows still choose', async ({ page }) => {
  const errors = watchErrors(page);
  await openPalette(page);
  await page.keyboard.type('F04/T08');
  await expect(items(page).first()).toBeVisible();
  await expect.poll(() => highlighted(page)).toBe(await items(page).first().getAttribute('data-value'));
  const second = await items(page).nth(1).getAttribute('data-value');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => highlighted(page)).toBe(second);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/e/${second!.replace(/[#@]/g, c => encodeURIComponent(c))}$`));
  expect(errors).toEqual([]);
});

test('entities the query names come first', async ({ page }) => {
  const errors = watchErrors(page);
  const cases: [string, string][] = [
    ['F04/T08', 'krepi/0.1/F04/T08'],
    ['krepi F04/T08', 'krepi/0.1/F04/T08'],
    ['kosmo 0.1', 'kosmo@0.1'],
    ['ADR-36', 'ADR-0036'],
    ['PR 338', 'casxi-build#338'],
    ['kd61', 'KD-61'],
  ];
  for (const [query, id] of cases) {
    if (!has(id)) continue;
    await openPalette(page);
    await page.getByTestId('palette-input').fill(query);
    await expect.poll(() => items(page).first().getAttribute('data-value'), { message: query }).toBe(id);
    await expect.poll(() => highlighted(page), { message: query }).toBe(id);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('palette-input')).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
