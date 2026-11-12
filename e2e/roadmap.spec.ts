// Roadmap (版本路线图): canvas and list render without console errors at desktop and phone sizes,
// light and dark; the ranks honour the dependency semantics; hover, selection, edge list,
// search, toggles and "as of" work. Screenshots: test-results/screens/roadmap-<name>-<project>-<theme>.png.

import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('requestfailed', r => {
    if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) errors.push(`request: ${r.url()} ${r.failure()?.errorText}`);
  });
  return errors;
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate('document.fonts.ready.then(() => undefined)');
}

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate(`(() => {
    const main = document.querySelector('main');
    const doc = document.documentElement;
    return { main: main.scrollWidth - main.clientWidth, doc: doc.scrollWidth - doc.clientWidth };
  })()`)) as { main: number; doc: number };
  expect(overflow.main, 'main content wider than the viewport').toBeLessThanOrEqual(1);
  expect(overflow.doc, 'page scrolls sideways').toBeLessThanOrEqual(1);
}

async function shot(page: Page, name: string, theme: string, fullPage = false) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${ROOT}test-results/screens/roadmap-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

const rankOf = async (page: Page, sel: string) => Number(await page.locator(sel).first().getAttribute('data-rank'));

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  test(`canvas renders with ranks, hover and panel (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(`/roadmap?view=graph&theme=${theme}`);
    await settle(page);
    const canvas = page.getByTestId('roadmap-canvas');
    await expect(canvas).toBeVisible();
    await expect(canvas.locator('.react-flow__node')).not.toHaveCount(0);
    expect(await canvas.locator('[data-card]').count()).toBeGreaterThan(20);

    // Dependency semantics on the real bundle.
    expect(await rankOf(page, '[data-card="system"]')).toBe(0);
    expect(await rankOf(page, '[data-card="kosmo@0.4"]')).toBe(await rankOf(page, '[data-card="krepi@0.2"]'));
    expect(await rankOf(page, '[data-card="kalyx@0.3"]')).toBeLessThan(await rankOf(page, '[data-unit="krepi@v0.1.0"]'));
    expect(await rankOf(page, '[data-unit="krepi@v0.1.0-dev.4"]')).toBeLessThan(await rankOf(page, '[data-unit="krepi@v0.1.0"]'));
    expect(await canvas.locator('[data-unit^="krepi@v0.1.0"]').count()).toBe(5);
    expect(await canvas.locator('[data-unit^="kosmo@v0.1.0"]').count()).toBe(2);
    await expect(canvas.locator('[data-testid="roadmap-edge-badge"]').first()).toBeVisible();

    await noSidewaysScroll(page);
    await shot(page, 'canvas', theme);

    if (!isMobile) {
      // Hover a card: the rest dims.
      await canvas.locator('[data-card="kalyx@0.1"] [data-testid="roadmap-card"]').hover();
      await expect(canvas.locator('[data-card][data-dim="1"]').first()).toBeAttached();
      await expect(canvas.locator('[data-card="kalyx@0.1"]')).not.toHaveAttribute('data-dim', '1');
      await shot(page, 'hover', theme);
      // Hover an edge badge: tooltip.
      await canvas.locator('[data-testid="roadmap-edge-badge"]').first().hover();
      await expect(page.getByTestId('roadmap-edge-tooltip')).toBeVisible();
      await page.mouse.move(5, 5);
    }

    // Select krepi 0.1: summary (side panel on desktop, sheet on phones).
    await canvas.locator('[data-card="krepi@0.1"] [data-testid="roadmap-card"]').click();
    await expect(page).toHaveURL(/sel=krepi%400\.1/);
    const summary = page.getByTestId('roadmap-summary');
    await expect(summary).toBeVisible();
    await expect(summary.getByText('前提（它等）')).toBeVisible();
    await expect(summary.getByTestId('summary-open-version')).toHaveAttribute('href', '/e/krepi%400.1');
    await expect(summary.getByTestId('summary-open-graph')).toHaveAttribute('href', '/graph?version=krepi%400.1');
    await page.waitForTimeout(400);
    await shot(page, 'panel', theme);
    await noSidewaysScroll(page);
    expect(errors).toEqual([]);
  });

  test(`list mode and sheet (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    // Phones default to the list.
    await page.goto(`/roadmap?theme=${theme}${isMobile ? '' : '&view=list'}`);
    await settle(page);
    const list = page.getByTestId('roadmap-list');
    await expect(list).toBeVisible();
    await expect(list.locator('[data-rank-section]')).not.toHaveCount(0);
    await expect(list.getByText('冻结来源')).toBeVisible();
    expect(await list.locator('[data-testid="roadmap-edge-chip"]').count()).toBeGreaterThan(10);
    await noSidewaysScroll(page);
    await shot(page, 'list', theme);
    await shot(page, 'list-full', theme, true);

    await list.locator('[data-card="kosmo@0.4"] [data-testid="roadmap-list-card"]').click();
    const summary = page.getByTestId('roadmap-summary');
    await expect(summary).toBeVisible();
    await expect(summary.getByText('配对', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(400);
    await shot(page, 'sheet', theme);
    expect(errors).toEqual([]);
  });
}

test('edge list, search, toggles and as-of', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/roadmap?view=graph&theme=light');
  await settle(page);

  // Edge list.
  await page.getByTestId('roadmap-edges-button').click();
  const edgeList = page.getByTestId('roadmap-edge-list');
  await expect(edgeList).toBeVisible();
  const rows = edgeList.getByTestId('roadmap-edge-row');
  expect(await rows.count()).toBeGreaterThan(15);
  await expect(rows.first()).toContainText('原文');
  await page.waitForTimeout(400);
  await shot(page, 'edges', 'light');
  await rows.nth(2).locator('button').first().click();
  await expect(page).toHaveURL(/edge=/);
  if (isMobile) await page.keyboard.press('Escape');
  else await page.getByRole('button', { name: '关闭' }).click();
  await expect(edgeList).toHaveCount(0);

  // Search dims non-matching cards and keeps the query in the URL.
  await page.getByTestId('roadmap-search').fill('CM5');
  await expect(page).toHaveURL(/q=CM5/);
  await expect(page.getByTestId('roadmap-match-count')).not.toHaveText('0 个');
  await expect(page.locator('[data-card][data-dim="1"]').first()).toBeAttached();
  await page.getByTestId('roadmap-search').fill('');

  // Toggle: hide uninstantiated versions.
  const before = await page.locator('.react-flow [data-card]').count();
  await page.getByTestId('roadmap-options').click();
  await page.getByTestId('option-future').click();
  await expect(page).toHaveURL(/future=0/);
  await page.keyboard.press('Escape');
  await expect.poll(() => page.locator('.react-flow [data-card]').count()).toBeLessThan(before);

  // Merging checkpoints creates cycles: the warning chip lists the dropped constraint.
  await page.goto('/roadmap?view=graph&theme=light&seg=0');
  await settle(page);
  await expect(page.getByTestId('roadmap-cycle-chip')).toBeVisible();
  await page.getByTestId('roadmap-cycle-chip').click();
  await expect(page.getByTestId('roadmap-dropped')).toBeVisible();
  await shot(page, 'cycles', 'light');
  await page.keyboard.press('Escape');

  // Keyboard: a focused card opens with Enter; Escape closes it again.
  if (!isMobile) {
    await page.goto('/roadmap?view=graph&theme=light');
    await settle(page);
    await page.locator('[data-card="kalyx@0.2"] [data-testid="roadmap-card"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/sel=kalyx%400\.2/);
    await expect(page.getByTestId('roadmap-summary')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).not.toHaveURL(/sel=/);
  }

  // Shared URL state: list mode filtered by a search.
  await page.goto('/roadmap?view=list&q=kalyx&theme=light');
  await settle(page);
  const cards = page.getByTestId('roadmap-list').locator('[data-card]');
  expect(await cards.count()).toBeGreaterThan(5);
  await expect(page.getByTestId('roadmap-list').locator('[data-card="kalyx@1.0+"]')).toBeVisible();
  await expect(page.getByTestId('roadmap-list').locator('[data-card="kyto@0.2+"]')).toHaveCount(0);
  await expect(page.getByTestId('roadmap-search')).toHaveValue('kalyx');

  // As of an earlier day: banner, and states re-evaluated (kalyx 0.1 was instantiated on 11-06).
  await page.goto('/roadmap?view=list&theme=dark');
  await settle(page);
  await page.getByTestId('as-of').filter({ visible: true }).first().click();
  await page.locator('input[type="date"]').fill('2026-11-05');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('roadmap-asof')).toContainText('2026-11-05');
  await expect(page.locator('[data-card="kalyx@0.1"]').first()).toContainText('远期');
  await shot(page, 'asof', 'dark');
  expect(errors).toEqual([]);
});
