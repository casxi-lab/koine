// Task, milestone, criterion and checkpoint pages on real ids: render without console errors or
// sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the owner asked
// for (which PRs/ADRs/artifacts a task produced, which findings it registered, which criteria each
// batch ticked), and keep their view state in the URL. Screenshots go to
// <output folder>/screens/task-<name>-<project>-<theme>.png.

import { expect, test, type Page } from '@playwright/test';

const THEMES = ['light', 'dark'] as const;

const entityPath = (id: string) => `/e/${id.split('/').map(encodeURIComponent).join('/')}`;

const PAGES: [name: string, id: string][] = [
  ['t09', 'krepi/0.1/F03/T09'],
  ['f00t03', 'krepi/0.1/F00/T03'],
  ['f04t08', 'krepi/0.1/F04/T08'],
  ['f00t04', 'krepi/0.1/F00/T04'],
  ['kalyx-t00', 'kalyx/0.2/F03/T00'],
  ['kyto-t00', 'kyto/0.1/H00/T00'],
  ['v00t00', 'krepi/0.1/V00/T00'],
  ['milestone', 'krepi/0.1/F03'],
  ['checkpoint', 'krepi@v0.1.0-dev.1'],
  ['checkpoint-tagged', 'kalyx@v0.1.0'],
  ['criterion', 'krepi/0.1/F03/T09#D2'],
  ['criterion-open', 'krepi/0.1/F04/T08#D5'],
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
  await page.goto(`${entityPath('krepi/0.1/F03/T09')}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  // 判据: D2 ticked in batch 1 with krepi#34.
  const d2 = main.locator('#criterion-D2');
  await expect(d2).toContainText('第 1 批勾选');
  await expect(d2.locator('a[data-entity="krepi#34"]')).toHaveCount(1);
  await expect(main.locator('#criteria')).toContainText('4/4');
  // Matrix: D2 is ticked in 批 1, D3 has counter progress 8/16 there.
  await expect(main.getByRole('button', { name: /D2 · 批 1.*本批勾选/ })).toBeVisible();
  await expect(main.getByRole('button', { name: /D3 · 批 1.*8\/16/ })).toBeVisible();
  // 批次: start, batch 1, close (batch 2) in order.
  const items = main.locator('#batches > ol > li');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText('开工');
  await expect(items.nth(1)).toContainText('批 1');
  await expect(items.nth(2)).toContainText('关闭');
  // 产出: both implementation PRs and the casxi-build record PRs.
  for (const pr of ['krepi#34', 'krepi#39', 'casxi-build#290', 'casxi-build#302']) {
    await expect(main.locator(`#outputs a[data-entity="${pr}"]`).first()).toBeVisible();
  }
  // 发现: KD-129 registered (batch 2) and owned elsewhere.
  await expect(main.locator('#findings')).toContainText('KD-129');
  // 原文: the plan row is highlighted in its section.
  await expect(main.locator('#source .md-hl').first()).toBeVisible();
  // 依赖: the graph link focuses the task.
  // The graph link opens the task level focused on (and selecting) this task.
  const graphLink = new URL((await main.locator('#deps a[href^="/graph?"]').first().getAttribute('href'))!, 'http://x');
  expect(graphLink.searchParams.get('focus')).toBe('krepi/0.1/F03/T09');
  expect(graphLink.searchParams.get('sel')).toBe('krepi/0.1/F03/T09');
  expect(graphLink.searchParams.get('level')).toBe('task');
  expect(errors).toEqual([]);
});

test('view state lives in the URL', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F04/T08')}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  await main.locator('#criteria').getByRole('radio', { name: /未勾选/ }).click();
  await expect(page).toHaveURL(/crit=open/);
  await expect(main.locator('#criteria ol[data-list="criteria"] > li')).toHaveCount(3);
  // Selecting a batch in the matrix marks it in the timeline and the URL.
  await main.getByRole('button', { name: /D5 · 批 2/ }).click();
  await expect(page).toHaveURL(/batch=2/);
  await expect(main.locator('#batch-2 article')).toHaveClass(/border-ink-1/);
  // Reload keeps the state.
  await page.reload();
  await settle(page);
  await expect(main.locator('#criteria ol[data-list="criteria"] > li')).toHaveCount(3);
  await expect(main.locator('#batch-2 article')).toHaveClass(/border-ink-1/);
  // Findings filter.
  await main.locator('#findings').getByRole('radio', { name: /归属/ }).click();
  await expect(page).toHaveURL(/find=owned/);
  await shot(page, 'state', 'light', false);
  expect(errors).toEqual([]);
});

test('active, blocked and planned tasks say so', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F04/T08')}?theme=light`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('活动位');
  await expect(page.locator('main #criteria')).toContainText('待勾选');
  await page.goto(`${entityPath('krepi/0.1/F00/T04')}?theme=light`);
  await settle(page);
  await expect(page.locator('main header').first()).toContainText('阻塞');
  await page.goto(`${entityPath('kyto/0.1/H00/T00')}?theme=light`);
  await settle(page);
  await expect(page.locator('main #batches')).toContainText('下一步');
  expect(errors).toEqual([]);
});

test('section nav jumps and follows the scroll', async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F03/T09')}?theme=light`);
  await settle(page);
  const nav = page.locator('nav[aria-label="本页章节"]:visible');
  await nav.getByRole('link', { name: /发现/ }).click();
  await expect(page).toHaveURL(/#findings$/);
  await expect(nav.locator('[aria-current="location"]')).toContainText('发现');
  const top = (await page.evaluate(`document.getElementById('findings').getBoundingClientRect().top`)) as number;
  expect(top).toBeGreaterThan(40);
  expect(top).toBeLessThan(isMobile ? 220 : 160);
  await shot(page, 'nav', 'light', false);
  // A shared link with a section hash opens at that section.
  await page.goto(`${entityPath('krepi/0.1/F04/T08')}?theme=light#deps`);
  await settle(page);
  await expect
    .poll(async () => (await page.evaluate(`document.getElementById('deps').getBoundingClientRect().top`)) as number)
    .toBeLessThan(isMobile ? 260 : 200);
  expect(errors).toEqual([]);
});

// Edge cases: cancelled task, stop/decision batches, proposals and ADRs, the longest batch list,
// another project, a milestone with its own records. Only errors and layout are checked here.
const SWEEP = [
  'krepi/0.1/V00/T01', 'krepi/0.1/F01/T02', 'krepi/0.1/F01/T01', 'krepi/0.1/V00/T00', 'kosmo/0.1/F04/T02',
  'kalyx/0.1/F01/T04', 'krepi/0.1/F01', 'kyto/0.1/H01', 'kalyx@v0.2.0', 'krepi/0.1/F01/T00#D3',
];

test('edge cases render without errors', async ({ page }) => {
  const errors = watchErrors(page);
  for (const id of SWEEP) {
    await page.goto(`${entityPath(id)}?theme=light`);
    await settle(page);
    await noSidewaysScroll(page);
  }
  await page.goto(`${entityPath('krepi/0.1/F01/T01')}?theme=light`);
  await settle(page);
  // A task that produced an ADR lists it with the criteria it delivers, and its proposal.
  await expect(page.locator('main #outputs a[data-entity="ADR-0021"]').first()).toBeVisible();
  await expect(page.locator('main #outputs')).toContainText('提案');
  expect(errors).toEqual([]);
});

test('milestone, criterion and checkpoint pages link back to tasks', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F03')}?theme=light`);
  await settle(page);
  await expect(page.locator('main a[data-entity="krepi/0.1/F03/T09"]').first()).toBeVisible();
  await page.goto(`${entityPath('krepi/0.1/F03/T09#D2')}?theme=light`);
  await settle(page);
  await expect(page.locator('main')).toContainText('第 1 批勾选');
  await expect(page.locator('main a[data-entity="krepi#34"]').first()).toBeVisible();
  await page.goto(`${entityPath('krepi@v0.1.0-dev.1')}?theme=light`);
  await settle(page);
  await expect(page.locator('main a[data-entity="krepi/0.1/F00/T03"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('as of a past day the task and milestone pages show that day', async ({ page }) => {
  const errors = watchErrors(page);
  // T09 started on 11-10 and closed on 11-11: on 11-09 it was planned, with nothing ticked.
  await page.goto(`${entityPath('krepi/0.1/F03/T09')}?theme=light&asof=2026-11-09`);
  await settle(page);
  const header = page.locator('main header').first();
  await expect(header.getByTestId('task-asof')).toContainText('2026-11-09');
  await expect(header.getByTestId('task-asof')).toContainText('现在');
  await expect(header).toContainText('未开工');
  await expect(page.getByTestId('task-asof-note')).toBeVisible();
  await expect(page.locator('main #criteria')).toContainText('0/4');
  await expect(page.locator('main #batches')).not.toContainText('批 1');
  // Dependencies show their state of that day (F01/T03 was in progress).
  await expect(page.locator('main #deps [data-dep="krepi/0.1/F01/T03"]')).toHaveAttribute('data-work', 'IN PROGRESS');
  await noSidewaysScroll(page);
  await shot(page, 'asof-t09', 'light', false);
  // F04/T08 was not on the status page before 11-03: the page says so and shows the latest data.
  await page.goto(`${entityPath('krepi/0.1/F04/T08')}?theme=light&asof=2026-11-02`);
  await settle(page);
  await expect(page.getByTestId('asof-absent')).toContainText('尚未列入状态页');
  // The milestone page counts the tasks of that day.
  await page.goto(`${entityPath('krepi/0.1/F03')}?theme=light&asof=2026-11-09`);
  await settle(page);
  await expect(page.getByTestId('asof-stamp')).toContainText('现在');
  await expect(page.getByTestId('entity-timeline')).toContainText('截至 2026-11-09');
  expect(errors).toEqual([]);
});

test('criteria matrix counts ticks made outside batch lines', async ({ page }) => {
  // data-adrs-records-5: the 判据 × 批次 matrix agrees with the header count. F00/T00 ticked D2–D5 in
  // its start record, F01/T00 ticked D3–D5 in the F01 decision record, kalyx F00/T02 has no batch.
  const cases: [id: string, offBatch: string][] = [
    ['krepi/0.1/F00/T00', 'start'],
    ['krepi/0.1/F01/T00', 'decision'],
    ['kalyx/0.1/F00/T02', 'directive'],
  ];
  for (const [id, offBatch] of cases) {
    await page.goto(entityPath(id));
    await settle(page);
    const matrix = page.getByTestId('criteria-matrix');
    await expect(matrix).toBeVisible();
    await expect(matrix.locator(`thead th[data-column="${offBatch}"]`)).toHaveCount(1);
    const head = (await page.getByTestId('criteria-count').textContent()) ?? '';
    const [checked, total] = head.match(/(\d+)\/(\d+)/)!.slice(1).map(Number);
    await expect(matrix.getByTestId('matrix-cumulative').last()).toContainText(`${checked}/${total}`);
    // Every checked criterion has exactly one tick cell.
    expect(await matrix.locator('tbody button[data-state="checked"]').count()).toBe(checked);
  }
  // Ticks read outside a batch line say how they were read.
  await page.goto(entityPath('krepi/0.1/F00/T00'));
  await settle(page);
  await expect(page.getByTestId('criteria-matrix').locator('button[data-via="start-results"]')).toHaveCount(4);
});

test('task and milestone pages list their owner decisions and ADRs', async ({ page }) => {
  // coverage-4: OD-U06 names kosmo/0.1/F06/T02; the F01 milestone's tasks produced ADR-0020–0022.
  await page.goto(entityPath('kosmo/0.1/F06/T02'));
  await settle(page);
  await expect(page.locator('#decisions [data-od="OD-U06"]')).toBeVisible();
  await page.goto(entityPath('krepi/0.1/F01'));
  await settle(page);
  for (const a of ['ADR-0020', 'ADR-0021', 'ADR-0022']) await expect(page.locator(`#adrs [data-adr="${a}"]`)).toBeVisible();
  await expect(page.locator('#decisions')).toBeVisible();
  await page.locator('#decisions').getByRole('button', { name: /已决定/ }).click();
  await expect(page.locator('#decisions [data-od="OD-K12"]')).toBeVisible();
});
