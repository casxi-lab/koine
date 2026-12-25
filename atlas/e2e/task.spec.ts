// Task, milestone, criterion and checkpoint pages: render without console errors or
// sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the owner asked
// for (which PRs/ADRs/artifacts a task produced, which findings it registered, which criteria each
// batch ticked), and keep their view state in the URL. Screenshots go to
// <output folder>/screens/task-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, quiet, test } from './quiet.ts';

const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

const PAGES: [name: string, id: string][] = [
  ['f00t01', 'krepi/0.1/F00/T01'],
  ['f00t03', 'krepi/0.1/F00/T03'],
  ['f00t02', 'krepi/0.1/F00/T02'],
  ['f01t00', 'krepi/0.1/F01/T00'],
  ['kalyx-t00', 'kalyx/0.2/F03/T00'],
  ['kalyx-t01', 'kalyx/0.2/F03/T01'],
  ['milestone', 'krepi/0.1/F00'],
  ['checkpoint', 'krepi@v0.0.1'],
  ['criterion', 'krepi/0.1/F00/T01#D2'],
  ['criterion-open', 'krepi/0.1/F00/T02#D2'],
];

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
  await quiet(page);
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
  await page.screenshot({ path: `${test.info().project.outputDir}/screens/task-${name}-${project}-${theme}.png`, fullPage, animations: 'disabled' });
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of THEMES) {
  for (const [name, id] of PAGES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      const errors = watchErrors(page);
      await page.goto(`${entityPath(id)}?theme=${theme}`);
      await settle(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await noSidewaysScroll(page);
      await shot(page, name, theme);
      expect(errors).toEqual([]);
    });
  }
}

test('task page answers what a task produced, registered and ticked', async ({ page }) => {
  const errors = watchErrors(page);
  const id = 'krepi/0.1/F00/T01';
  const entities = bundleEntities();
  const task = entities.find(e => e.id === id)!;
  const ticked = entities.filter(e => e.kind === 'criterion' && e.task === id && e.checked).length;
  await page.goto(`${entityPath(id)}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  // 判据: D2 is ticked, with the pull request the record ticked it with.
  const d2 = main.locator('#criterion-D2');
  await expect(d2).toContainText('已勾选');
  await expect(d2.locator('a[data-entity="krepi#12"]')).toHaveCount(1);
  await expect(main.getByTestId('criteria-count')).toHaveText(`${ticked}/${task.criteria!.length}`);
  // Matrix: D2 is ticked in 批 1, the closing one.
  await expect(main.getByRole('button', { name: /D2 · 批 1.*勾选/ })).toBeVisible();
  // 批次: the start, then its batches in order.
  const items = main.locator('#batches > ol > li');
  await expect(items).toHaveCount(1 + task.batches!.length);
  await expect(items.first()).toContainText('开工');
  await expect(items.last()).toContainText('关闭');
  // 产出: the implementation PRs.
  for (const pr of task.prs!) await expect(main.locator(`#outputs a[data-entity="${pr}"]`).first()).toBeVisible();
  // 发现: what its records registered.
  for (const finding of task.findings!) await expect(main.locator('#findings')).toContainText(finding);
  // 原文: the plan row is highlighted in its section.
  await expect(main.locator('#source .md-hl').first()).toBeVisible();
  // 依赖: the graph link opens the task level focused on (and selecting) this task.
  const graphLink = new URL((await main.locator('#deps a[href^="/graph?"]').first().getAttribute('href'))!, 'http://x');
  expect(graphLink.searchParams.get('focus')).toBe(id);
  expect(graphLink.searchParams.get('sel')).toBe(id);
  expect(graphLink.searchParams.get('level')).toBe('task');
  expect(errors).toEqual([]);
});

test('the matrix has the count of a criterion that is counted', async ({ page }) => {
  await page.goto(`${entityPath('kalyx/0.2/F03/T01')}?theme=light`);
  await settle(page);
  await expect(page.locator('main').getByRole('button', { name: /D1 · 批 1.*8\/16/ })).toBeVisible();
});

test('view state lives in the URL', async ({ page }) => {
  const errors = watchErrors(page);
  const id = 'krepi/0.1/F00/T01';
  const ticked = bundleEntities().filter(e => e.kind === 'criterion' && e.task === id && e.checked).length;
  await page.goto(`${entityPath(id)}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  const checked = main.locator('#criteria').getByRole('radio', { name: /已勾选/ });
  await checked.click();
  await expect(page).toHaveURL(/crit=checked/);
  // Drawn, before the next click: the router adds a param to those of the page as it was last drawn.
  await expect(checked).toHaveAttribute('aria-checked', 'true');
  await expect(main.locator('#criteria ol[data-list="criteria"] > li')).toHaveCount(ticked);
  // Selecting a batch in the matrix marks it in the timeline and the URL.
  await main.getByRole('button', { name: /D1 · 批 1/ }).click();
  await expect(page).toHaveURL(/batch=1/);
  await expect(main.locator('#batch-1 article')).toHaveClass(/border-ink-1/);
  // Reload keeps the state.
  await page.reload();
  await settle(page);
  await expect(checked).toHaveAttribute('aria-checked', 'true');
  await expect(main.locator('#batch-1 article')).toHaveClass(/border-ink-1/);
  // Findings filter.
  await main.locator('#findings').getByRole('radio', { name: /登记/ }).click();
  await expect(page).toHaveURL(/find=registered/);
  await shot(page, 'state', 'light', false);
  expect(errors).toEqual([]);
});

// The bundle is live data: pick the example tasks from it instead of naming ids that change state.
interface BundleEntity {
  id: string; kind: string; work?: string; active?: boolean; activeLabel?: string; task?: string; checked?: unknown; records?: string[];
  criteria?: string[]; batches?: unknown[]; prs?: string[]; findings?: string[];
}
function bundleEntities(): BundleEntity[] {
  return (JSON.parse(readFileSync(new URL('../public/data/core.json', import.meta.url), 'utf8')) as { entities: BundleEntity[] }).entities;
}

test('active, blocked and planned tasks say so', async ({ page }) => {
  const errors = watchErrors(page);
  const entities = bundleEntities();
  const open = new Set(entities.filter(e => e.kind === 'criterion' && !e.checked).map(e => e.task));
  const tasks = entities.filter(e => e.kind === 'task');
  const active = tasks.find(t => t.active && t.work !== 'COMPLETE' && open.has(t.id));
  const blocked = tasks.find(t => t.work === 'BLOCKED');
  // The batch timeline draws a dashed 下一步 node for an active task that has a 下一步 item.
  const fresh = tasks.find(t => t.active && t.activeLabel && t.work === 'PLANNED' && (t.records ?? []).length === 0);
  if (active) {
    await page.goto(`${entityPath(active.id)}?theme=light`);
    await settle(page);
    await expect(page.locator('main header').first()).toContainText('活动位');
    await expect(page.locator('main #criteria')).toContainText('待勾选');
  }
  if (blocked) {
    await page.goto(`${entityPath(blocked.id)}?theme=light`);
    await settle(page);
    await expect(page.locator('main header').first()).toContainText('阻塞');
  }
  if (fresh) {
    await page.goto(`${entityPath(fresh.id)}?theme=light`);
    await settle(page);
    await expect(page.locator('main #batches')).toContainText('下一步');
  }
  expect(active || blocked || fresh, 'the bundle has no active, blocked or fresh task to check').toBeTruthy();
  expect(errors).toEqual([]);
});

test('section nav jumps and follows the scroll', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F00/T01')}?theme=light`);
  await settle(page);
  const nav = page.locator('nav[aria-label="本页章节"]:visible');
  await nav.getByRole('link', { name: /产出/ }).click();
  await expect(page).toHaveURL(/#outputs$/);
  await expect(nav.locator('[aria-current="location"]')).toContainText('产出');
  const top = (await page.evaluate(`document.getElementById('outputs').getBoundingClientRect().top`)) as number;
  expect(top).toBeGreaterThan(40);
  expect(top).toBeLessThan(isMobile ? 220 : 160);
  await shot(page, 'nav', 'light', false);
  // A shared link with a section hash opens at that section.
  await page.goto(`${entityPath('kalyx/0.2/F03/T01')}?theme=light#batches`);
  await settle(page);
  await expect
    .poll(async () => (await page.evaluate(`document.getElementById('batches').getBoundingClientRect().top`)) as number)
    .toBeLessThan(isMobile ? 260 : 200);
  expect(errors).toEqual([]);
});

// Pages the cases above do not open: a closed task without a record of its own, a task with a prerequisite in another
// project and nothing done yet, milestones not begun and in another project, a criterion with a formula, one that was
// rejected. Only errors and layout are checked here.
const SWEEP = ['krepi/0.1/F00/T00', 'krepi/0.1/F01/T01', 'krepi/0.1/F01', 'kalyx/0.2/F03', 'krepi/0.1/F01/T00#D2', 'kalyx/0.2/F03/T01#D1'];

test('edge cases render without errors', async ({ page }) => {
  const errors = watchErrors(page);
  for (const id of SWEEP) {
    await page.goto(`${entityPath(id)}?theme=light`);
    await settle(page);
    await noSidewaysScroll(page);
  }
  expect(errors).toEqual([]);
});

test('milestone, criterion and checkpoint pages link back to tasks', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F00')}?theme=light`);
  await settle(page);
  await expect(page.locator('main a[data-entity="krepi/0.1/F00/T01"]').first()).toBeVisible();
  // A closed task whose records name no artifact says so.
  await page.goto(`${entityPath('krepi/0.1/F00/T01')}?theme=light`);
  await settle(page);
  await expect(page.locator('main #outputs')).toContainText('未能从记录中提取产物');
  // A ticked criterion names the PR its record ticked it with.
  await page.goto(`${entityPath('krepi/0.1/F00/T01#D2')}?theme=light`);
  await settle(page);
  await expect(page.locator('main')).toContainText('勾选依据');
  await expect(page.locator('main a[data-entity="krepi#12"]').first()).toBeVisible();
  await page.goto(`${entityPath('krepi@v0.0.1')}?theme=light`);
  await settle(page);
  await expect(page.locator('main a[data-entity="krepi/0.1/F00/T01"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('as of a past day the task and milestone pages show that day', async ({ page }) => {
  const errors = watchErrors(page);
  // F00/T01 started on 11-03 and closed on 11-05: on 11-02 it was planned, with nothing ticked.
  await page.goto(`${entityPath('krepi/0.1/F00/T01')}?theme=light&asof=2026-11-02`);
  await settle(page);
  const header = page.locator('main header').first();
  await expect(header.getByTestId('task-asof')).toContainText('2026-11-02');
  await expect(header.getByTestId('task-asof')).toContainText('现在');
  await expect(header).toContainText('尚未开工');
  await expect(page.getByTestId('task-asof-note')).toBeVisible();
  await expect(page.locator('main #criteria')).toContainText('0/2');
  await expect(page.locator('main #batches')).not.toContainText('批 1');
  await noSidewaysScroll(page);
  await shot(page, 'asof-f00t01', 'light', false);
  // Dependencies show their state of that day (F00/T01 was in progress on 11-04).
  await page.goto(`${entityPath('krepi/0.1/F00/T02')}?theme=light&asof=2026-11-04`);
  await settle(page);
  await expect(page.locator('main #deps [data-dep="krepi/0.1/F00/T01"]')).toHaveAttribute('data-work', 'IN PROGRESS');
  // Before 10-29 the task was not on the status page: the page says so and shows the latest data.
  await page.goto(`${entityPath('krepi/0.1/F00/T01')}?theme=light&asof=2026-10-28`);
  await settle(page);
  await expect(page.getByTestId('asof-absent')).toContainText('尚未列入状态页');
  // The milestone page counts the tasks of that day.
  await page.goto(`${entityPath('krepi/0.1/F00')}?theme=light&asof=2026-11-02`);
  await settle(page);
  await expect(page.getByTestId('asof-stamp')).toContainText('现在');
  await expect(page.getByTestId('entity-timeline')).toContainText('截至 2026-11-02');
  expect(errors).toEqual([]);
});
