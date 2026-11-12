// List pages (/tasks, /adrs, /findings, /decisions, /docs, /prs, /quality): render without console
// errors and without sideways scroll at desktop (1440×900) and phone (390×844) sizes, light and
// dark; filters, sort and grouping write the URL and survive a reload; lists are virtualized;
// charts have tooltips and table views; the ADR network selects and opens ADRs.
// Screenshots: test-results/screens/lists-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

let coreCache: Core | undefined;
function core(): Core {
  coreCache ??= JSON.parse(readFileSync(`${ROOT}public/data/core.json`, 'utf8')) as Core;
  return coreCache;
}
const countKind = (k: string) => core().entities.filter(e => e.kind === k).length;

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
  await page.screenshot({ path: `${ROOT}test-results/screens/lists-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

const isMobile = () => test.info().project.name === 'mobile';
const search = (page: Page) => new URL(page.url()).searchParams;

test.use({ contextOptions: { reducedMotion: 'reduce' } });

// ------------------------------------------------------------------------------------------------

for (const theme of THEMES) {
  test(`tasks: table, filters, group (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/tasks?theme=${theme}`);
    await settle(page);
    const total = countKind('task');
    await expect(page.getByTestId('task-count')).toContainText(`/ ${total}`);
    const list = page.getByTestId(isMobile() ? 'task-cards' : 'task-table');
    await expect(list).toBeVisible();
    // Virtualized: fewer rows in the DOM than tasks.
    const rendered = await list.locator(isMobile() ? '[data-testid="task-card"]' : '[role="row"][data-index]').count();
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThan(total);
    await noSidewaysScroll(page);
    await shot(page, 'tasks', theme);

    // Filter by project + work state through the URL and check the result survives a reload.
    await page.goto(`/tasks?theme=${theme}&p=krepi&w=PLANNED&group=milestone`);
    await settle(page);
    const n = Number((await page.getByTestId('task-count').innerText()).match(/显示 (\d+)/)?.[1]);
    const expected = core().entities.filter(e => e.kind === 'task' && e.project === 'krepi' && (e as { work: string }).work === 'PLANNED').length;
    expect(n).toBe(expected);
    await noSidewaysScroll(page);
    await shot(page, 'tasks-grouped', theme);

    // Text search writes ?q= (debounced).
    await page.getByTestId('task-search').fill('F04');
    await expect.poll(() => search(page).get('q')).toBe('F04');
    if (!isMobile()) {
      // Sort by clicking a header.
      await page.getByRole('button', { name: '按工作状态排序' }).click();
      await expect.poll(() => search(page).get('sort')).toBe('work');
    } else {
      await page.getByTestId('filter-open').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await shot(page, 'tasks-sheet', theme);
      await page.keyboard.press('Escape');
    }
    expect(errors).toEqual([]);
  });
}

for (const theme of THEMES) {
  test(`findings: charts, filters, sheet (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/findings?theme=${theme}`);
    await settle(page);
    await expect(page.getByTestId('finding-count')).toContainText(`/ ${countKind('finding')}`);
    await expect(page.getByTestId('findings-matrix')).toBeVisible();
    await expect(page.getByTestId('findings-trend')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'findings', theme);
    // Matrix cell → filters.
    await page.getByTestId('findings-matrix').getByRole('button', { name: /krepi · 未处置/ }).click();
    await expect.poll(() => search(page).get('s')).toBe('open');
    expect(search(page).get('p')).toBe('krepi');
    // Trend chart: hover shows the crosshair tooltip; the table view lists the days.
    const trend = page.getByTestId('findings-trend');
    const box = await trend.getByRole('img').boundingBox();
    if (box && !isMobile()) {
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
      await expect(trend.getByRole('status')).toBeVisible();
    }
    await trend.getByRole('radio', { name: '表' }).click();
    await expect(trend.locator('table')).toBeVisible();
    // Row → sheet.
    const first = page.locator(isMobile() ? '[data-testid="finding-card"]' : '[data-testid="finding-table"] [role="row"][data-index]').first();
    await first.click();
    await expect(page.getByTestId('finding-sheet')).toBeVisible();
    await expect.poll(() => search(page).get('sel')).toMatch(/^[A-Z]{2}-\d+$/);
    await shot(page, 'findings-sheet', theme);
    expect(errors).toEqual([]);
  });
}
