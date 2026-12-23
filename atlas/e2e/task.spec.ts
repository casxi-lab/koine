// Task, milestone, criterion and checkpoint pages on real ids: render without console errors or
// sideways scroll (desktop 1440×900, phone 390×844, light and dark), show the facts the owner asked
// for (which PRs/ADRs/artifacts a task produced, which findings it registered, which criteria each
// batch ticked), and keep their view state in the URL. Screenshots go to
// <output folder>/screens/task-<name>-<project>-<theme>.png.

import { readFileSync } from 'node:fs';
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
  // F04/T08 closed on 11-12 with all six criteria ticked.
  await main.locator('#criteria').getByRole('radio', { name: /已勾选/ }).click();
  await expect(page).toHaveURL(/crit=checked/);
  await expect(main.locator('#criteria ol[data-list="criteria"] > li')).toHaveCount(6);
  // Selecting a batch in the matrix marks it in the timeline and the URL.
  await main.getByRole('button', { name: /D5 · 批 2/ }).click();
  await expect(page).toHaveURL(/batch=2/);
  await expect(main.locator('#batch-2 article')).toHaveClass(/border-ink-1/);
  // Reload keeps the state.
  await page.reload();
  await settle(page);
  await expect(main.locator('#criteria ol[data-list="criteria"] > li')).toHaveCount(6);
  await expect(main.locator('#batch-2 article')).toHaveClass(/border-ink-1/);
  // Findings filter.
  await main.locator('#findings').getByRole('radio', { name: /归属/ }).click();
  await expect(page).toHaveURL(/find=owned/);
  await shot(page, 'state', 'light', false);
  expect(errors).toEqual([]);
});

// The bundle is live data: pick the example tasks from it instead of naming ids that change state.
interface BundleEntity { id: string; kind: string; work?: string; active?: boolean; activeLabel?: string; task?: string; checked?: unknown; records?: string[] }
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

test('a record’s own PRs, its mentions, the task’s ADRs and its budget as the records state them', async ({ page }) => {
  // coverage-2 / ux-desktop-9: the start record's PR is #326; "krepi #42", its baseline's, is only a mention (a bare
  // "#320" names no repository and is not one).
  // coverage-1 / ux-desktop-2: ADR-0040 is F04/T08's (its start record's `adrs`).
  // data-adrs-records-6: the budget use is the merged PRs of its batches (no record of it writes budget_used).
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F04/T08')}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  const start = main.locator('#record-2026-11-11-f04-t08-start');
  await expect(start.locator('a[data-entity="casxi-build#326"]')).toHaveCount(1);
  const mentioned = start.getByTestId('node-mentioned-prs');
  await expect(mentioned).toBeVisible();
  await expect(mentioned.locator('a[data-entity="krepi#42"]')).toHaveCount(1);
  // The PR row holds only the own PR: krepi#42 is under 提及 alone.
  await expect(start.locator('a[data-entity="krepi#42"]')).toHaveCount(1);
  const adr = main.locator('#outputs li').filter({ has: page.locator('a[data-entity="ADR-0040"]') }).first();
  await expect(adr.locator('[data-adr-via="record"]')).toBeVisible();
  const tile = main.getByTestId('budget-tile');
  await expect(tile).toContainText('实现 PR 数');
  await expect(tile).toContainText('/≤3');
  await expect(main.getByTestId('budget-scope')).toContainText('不含 koine 的 PR，不是预算用量');
  // KD-114 names F04/T08 only to say it was rejected at the start.
  await expect(main.locator('#findings [data-relation="rejected"]').first()).toBeVisible();
  await main.locator('#batches').scrollIntoViewIfNeeded();
  await shot(page, 'f04t08-outputs', 'light');
  expect(errors).toEqual([]);
});

test('ADRs are the task’s own; budget of one PR; artifacts the extractor could not read', async ({ page }) => {
  // data-adrs-records-1: F00/T00 gets no ADR from planning records; its records write no budget_used (their text says one).
  const errors = watchErrors(page);
  await page.goto(`${entityPath('krepi/0.1/F00/T00')}?theme=light`);
  await settle(page);
  const main = page.locator('main');
  await expect(main.locator('#outputs')).toContainText('没有本任务引入或为其交付判据的 ADR');
  await expect(main.locator('[data-target="outputs"]').filter({ hasText: 'ADR' })).toContainText('0');
  const tile = main.getByTestId('budget-tile');
  await expect(tile).toContainText('/≤1');
  await expect(tile).not.toContainText('按记录');
  await shot(page, 'f00t00', 'light');
  // data-adrs-records-4: an empty artifact list of a completed task says the extractor could not
  // read them (the bundle is live data: pick such a task from it, if any is left).
  const bare = bundleEntities().find(e => e.kind === 'task' && e.work === 'COMPLETE' && (e as { artifacts?: unknown[] }).artifacts?.length === 0
    && /^(krepi|kalyx|kosmo|kyto)\//.test(e.id));
  if (bare) {
    await page.goto(entityPath(bare.id));
    await settle(page);
    await expect(main.locator('#outputs')).toContainText('未能从记录中提取产物');
  }
  expect(errors).toEqual([]);
});

test('counters that fit no denominator figure show their text without a meter', async ({ page }) => {
  // data-adrs-records-7: F00/T03 D2's 7/128 and 90/128 fit no 分母清单 figure (confidence low).
  await page.goto(entityPath('krepi/0.1/F00/T03'));
  await settle(page);
  const main = page.locator('main');
  const cell = main.getByRole('button', { name: /D2 · 批 1.*7\/128.*只列原文/ });
  await expect(cell).toBeVisible();
  await expect(cell.locator('[data-text-only]')).toHaveCount(1);
  // D1's batch 1 "1/5、4/22、3/8" reads 4/22 (the denominator's), never a sum (8/35).
  await expect(main.getByRole('button', { name: /D1 · 批 1.*1\/5、4\/22、3\/8/ })).toContainText('4/22');
  const counters = main.locator('#batch-1 [data-counter="D2"]');
  await expect(counters).toHaveAttribute('data-text-only', 'true');
});

test('a file named without a commit links to its record’s own merge, else to @最新, never to a merge named for context', async ({ page }) => {
  // data-adrs-records-3: F03/T07's close lists V00/T06's merge d6eedb7 after its own (#38); the
  // site used to link every unpinned file at the task's last batch merge, where
  // capabilities/contract.md does not exist. Expectations come from the bundle: the naming record's
  // last merge in the file's repository that is not another PR's (shared/model.ts Artifact), else
  // the head.
  const errors = watchErrors(page);
  const T = 'krepi/0.1/F03/T07';
  interface Art { repo: string; path: string; sha?: string; record?: string }
  interface Ent { id: string; kind: string; repo?: string; sha?: string; pr?: string; prs?: string[]; merges?: string[]; artifacts?: Art[]; batches?: { merges: string[] }[] }
  const all = JSON.parse(readFileSync(new URL('../public/data/core.json', import.meta.url), 'utf8')) as { entities: Ent[]; repos: { key: string; head: string }[] };
  const byId = new Map(all.entities.map(e => [e.id, e]));
  const task = byId.get(T);
  test.skip(!task?.artifacts?.some(a => !a.sha), 'needs F03/T07 with unpinned artifacts in the bundle');
  const recordMerge = (rid: string | undefined, repo: string) => {
    const rec = byId.get(rid ?? '');
    for (const id of [...(rec?.merges ?? [])].reverse()) {
      const c = byId.get(id);
      const sha = c ? (c.repo === repo ? c.sha : undefined) : id.startsWith(`${repo}@`) ? id.slice(repo.length + 1) : undefined;
      if (sha && !(c?.pr && !(rec?.prs ?? []).includes(c.pr))) return sha;
    }
    return undefined;
  };
  const expected = new Map<string, string>();
  for (const a of task!.artifacts!) {
    const key = `${a.repo}:${a.path}`;
    if (a.sha || expected.has(key)) continue;
    const records = [...new Set(task!.artifacts!.filter(b => b.repo === a.repo && b.path === a.path).map(b => b.record))];
    const sha = records.reverse().map(r => recordMerge(r, a.repo)).find(x => !!x);
    expected.set(key, sha ? `@${sha.slice(0, 7)}` : '@最新');
  }
  // Context merges: in a batch's merges but neither a naming record's own merge nor a written commit.
  const own = new Set([...expected.values(), ...task!.artifacts!.filter(a => a.sha).map(a => `@${a.sha!.slice(0, 7)}`)]);
  const context = (task!.batches ?? []).flatMap(b => b.merges).map(m => `@${m.split('@')[1]?.slice(0, 7)}`).filter(m => !own.has(m));

  await page.goto(`${entityPath(T)}?theme=light`);
  await settle(page);
  const rows = (await page.evaluate(`[...document.querySelectorAll('#outputs li')]
    .map(li => ({ link: li.querySelector('a[target="_blank"], a[href^="/e/"]'), at: li.querySelector('[data-testid="artifact-at"]') }))
    .filter(r => r.link && r.at)
    .map(r => ({ path: r.link.textContent, at: r.at.textContent.replace('*', '').trim(), star: r.at.textContent.includes('*'), href: r.at.getAttribute('href') }))`)) as { path: string; at: string; star: boolean; href: string }[];
  const head = all.repos.find(r => r.key === 'krepi')?.head;
  let checked = 0;
  for (const r of rows) {
    const want = expected.get(`krepi:${r.path}`);
    if (!want) continue;
    checked++;
    expect(r.at, r.path).toBe(want);
    expect(r.star, r.path).toBe(want !== '@最新');
    if (want === '@最新' && head) expect(r.href, r.path).toContain(`/${head}/`);
  }
  expect(checked).toBeGreaterThan(0);
  // No artifact link on the page (产出 and the batch timeline) uses a merge named for context.
  const ats = (await page.locator('[data-testid="artifact-at"]').allTextContents()).map(t => t.replace('*', '').trim());
  for (const c of context) expect(ats, c).not.toContain(c);
  expect(errors).toEqual([]);
});
