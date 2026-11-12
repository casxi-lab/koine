// Timeline page (/timeline) and the global as-of control: period presets and URL state, the
// histogram brush, summary cards filtering the feed, grouping, the virtualized feed, burn-up
// charts (tooltip, table view), compare A → B, the PR range, the entity history sheet, and as-of
// time travel (URL ?asof=, banner, reset, survives navigation). No console errors; no sideways
// scroll; screenshots at desktop and phone sizes in light and dark:
// <output folder>/screens/timeline-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type { Timeline } from '../shared/model.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const THEMES = ['light', 'dark'] as const;

function timeline(): Timeline {
  return JSON.parse(readFileSync(`${ROOT}public/data/timeline.json`, 'utf8')) as Timeline;
}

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

async function shot(page: Page, name: string, theme: string, fullPage = true) {
  const project = test.info().project.name;
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/timeline-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

const search = (page: Page) => new URL(page.url()).searchParams;

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  test(`default period, cards, feed (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}`);
    await settle(page);
    await expect(page.getByTestId('activity-histogram')).toBeVisible();
    await expect(page.getByTestId('summary-cards')).toBeVisible();
    await expect(page.getByTestId('period-label')).toContainText('天');
    await expect(page.getByTestId('event-row').first()).toBeVisible();
    // Virtualized: far fewer rows in the DOM than events in the period.
    const total = Number((await page.getByTestId('feed-count').innerText()).replace(/[^\d]/g, ''));
    expect(total).toBeGreaterThan(50);
    expect(await page.getByTestId('event-row').count()).toBeLessThan(total);
    await noSidewaysScroll(page);
    await shot(page, 'default', theme, false);
    // The feed is virtualized (a full-page shot would be mostly empty): scroll to it instead.
    await page.evaluate(`(() => { const el = document.querySelector('[data-testid="event-feed"]'); window.scrollBy(0, el.getBoundingClientRect().top - 64); })()`);
    await page.evaluate('window.scrollBy(0, 600)');
    await expect(page.getByTestId('feed-sticky-header')).toBeVisible();
    await shot(page, 'feed', theme, false);
    expect(errors).toEqual([]);
  });

  test(`burn-up charts and table (${theme})`, async ({ page, isMobile }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&p=all&tab=burnup`);
    await settle(page);
    const versions = Object.keys(timeline().burnup);
    await expect(page.getByTestId('burnup-card')).toHaveCount(versions.length);
    const card = page.locator('[data-testid="burnup-card"][data-version="krepi@0.1"]');
    await expect(card).toBeVisible();
    if (!isMobile) {
      await card.scrollIntoViewIfNeeded();
      const box = (await card.locator('svg.block').first().boundingBox())!;
      await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
      await expect(card.getByText('范围（任务总数）').first()).toBeVisible();
      await shot(page, 'burnup-hover', theme, false);
    }
    await noSidewaysScroll(page);
    await shot(page, 'burnup', theme);
    await page.getByRole('radio', { name: '表' }).click();
    await expect(card.locator('table')).toBeVisible();
    await expect(page).toHaveURL(/bv=table/);
    await shot(page, 'burnup-table', theme, false);
    expect(errors).toEqual([]);
  });

  test(`compare A → B (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&tab=compare&ca=2026-11-04&cb=2026-11-12`);
    await settle(page);
    await expect(page.getByTestId('compare')).toBeVisible();
    await expect(page.getByTestId('compare-row').first()).toBeVisible();
    await expect(page.getByTestId('compare-closed')).toBeVisible();
    await noSidewaysScroll(page);
    await shot(page, 'compare', theme);
    expect(errors).toEqual([]);
  });

  test(`as-of time travel (${theme})`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/timeline?theme=${theme}&asof=2026-11-08`);
    await settle(page);
    const banner = page.getByTestId('as-of-banner');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('2026-11-08');
    // The period ends at the as-of day.
    await expect(page.getByTestId('period-label')).toContainText('11月8日');
    await shot(page, 'asof', theme, false);
    // Navigation keeps ?asof= (links do not carry it; the control re-stamps the URL).
    await page.goto(`/tasks?theme=${theme}&asof=2026-11-08`);
    await settle(page);
    await expect(page.getByTestId('as-of-banner')).toBeVisible();
    await page.getByTestId('as-of-reset').click();
    await expect(page.getByTestId('as-of-banner')).toHaveCount(0);
    expect(search(page).get('asof')).toBeNull();
    expect(errors).toEqual([]);
  });
}

test('presets, brush and URL state', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light');
  await settle(page);
  await page.getByRole('radio', { name: isMobile ? '全部' : '全部' }).click();
  await expect(page).toHaveURL(/p=all/);
  await page.getByRole('radio', { name: '今天' }).click();
  await expect(page).toHaveURL(/p=today/);
  // Brush: drag across the middle of the histogram.
  const plot = page.locator('[data-testid="activity-histogram"] rect[role="slider"]');
  const box = (await plot.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.up();
  await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
  const from = search(page).get('from')!, to = search(page).get('to')!;
  expect(from < to).toBe(true);
  // Keyboard: → moves the selection one day.
  await plot.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => search(page).get('from')).not.toBe(from);
  // Group chips (the histogram legend) filter projects.
  await page.getByRole('radio', { name: '全部' }).click();
  await expect(page).toHaveURL(/p=all/);
  await page.getByTestId('group-krepi').click();
  await expect(page).toHaveURL(/proj=krepi/);
  await expect(page.getByTestId('event-row').first()).toHaveAttribute('data-project', 'krepi');
  for (const p of await page.getByTestId('event-row').evaluateAll(rows => rows.map(r => r.getAttribute('data-project')))) expect(p).toBe('krepi');
  // Reload keeps the state.
  await page.reload();
  await settle(page);
  await expect(page.getByTestId('group-krepi')).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('summary card filters the feed; grouping; history sheet', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light&p=30d');
  await settle(page);
  await page.getByTestId('metric-task-closed').click();
  await expect(page).toHaveURL(/m=task-closed/);
  const rows = page.getByTestId('event-row');
  await expect(rows.first()).toHaveAttribute('data-kind', 'task-status');
  for (const k of await rows.evaluateAll(els => els.map(e => e.getAttribute('data-kind')))) expect(k).toBe('task-status');
  await page.getByRole('radio', { name: '按项目' }).click();
  await expect(page).toHaveURL(/g=project/);
  await expect(page.getByTestId('feed-group-header').first()).toBeVisible();
  await page.getByTestId('event-history').first().click();
  await expect(page.getByTestId('history-sheet')).toBeVisible();
  await expect(page.getByTestId('entity-timeline-item').first()).toBeVisible();
  await expect(page).toHaveURL(/focus=/);
  await shot(page, 'history', 'light', false);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('history-sheet')).toHaveCount(0);
  // Kind filter + text search.
  await page.getByTestId('metric-task-closed').click();
  await page.getByTestId('feed-search').fill('kalyx');
  await expect(page).toHaveURL(/q=kalyx/);
  await expect(page.getByTestId('feed-count')).toContainText('/');
  await page.getByRole('radio', { name: '按类型' }).click();
  await expect(page).toHaveURL(/g=kind/);
  await expect(page.getByRole('radio', { name: '按类型' })).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('event-feed').scrollIntoViewIfNeeded();
  await shot(page, 'filtered', 'light', false);
  expect(errors).toEqual([]);
});

test('casxi-build PR range', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=dark&pra=330&prb=338');
  await settle(page);
  await expect(page.getByTestId('period-label')).toContainText('#330');
  await expect(page.getByTestId('period-label')).toContainText('#338');
  await expect(page.getByTestId('event-row').first()).toBeVisible();
  await page.getByTestId('custom-trigger').click();
  await expect(page.getByTestId('pr-from')).toHaveValue('330');
  await shot(page, 'custom', 'dark', false);
  await page.getByTestId('pr-from').fill('320');
  await page.getByTestId('pr-apply').click();
  await expect(page).toHaveURL(/pra=320/);
  await page.getByTestId('since-trigger').click();
  await page.getByTestId('since-item').first().click();
  await expect(page).toHaveURL(/since=/);
  expect(errors).toEqual([]);
});

test('as-of control sets the URL and the banner', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto('/timeline?theme=light');
  await settle(page);
  const trigger = page.getByTestId('as-of').locator('visible=true').first();
  await trigger.click();
  await expect(page.getByTestId('as-of-panel')).toBeVisible();
  await shot(page, 'asof-panel', 'light', false);
  await page.getByTestId('as-of-input').fill('2026-11-06');
  await expect(page).toHaveURL(/asof=2026-11-06/);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('as-of-banner')).toContainText('2026-11-06');
  // In-site navigation keeps the as-of day.
  if (!isMobile) {
    await page.getByRole('link', { name: '任务' }).first().click();
    await expect(page).toHaveURL(/\/tasks\?.*asof=2026-11-06/);
  }
  expect(errors).toEqual([]);
});
