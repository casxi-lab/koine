// The progress board (/board), the live channel on the timeline (/timeline) and 待你决定 (/decisions), at both sizes: the five
// columns with their cards and the session that works on each; an event moves a card from column to column, adds to the
// timeline and brings a card that waits for the owner, all without a reload; a page left open past midnight; and what a
// server without the channel shows.
// The case answers GET /api/live (./channel.ts) with a ledger over the tasks of the bundle, which is served with krepi 0.1
// switched to the ledger too. The rules are tested in tests/site/{columns,happenings,board}.test.ts.
// Screenshots: <output folder>/screens/progress-board-<size>-<theme>.png.

import type { Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';
import type { GithubTopic } from '../src/board/github.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { accounts, session, topic } from '../tests/fixtures/sessions/sample.ts';
import { after, BUILD, mark, openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const K = 'krepi/0.1', C = 'kalyx/0.2/F03';
/** krepi 0.1 is switched to the ledger, and the tasks of its second milestone need no other. */
const served = (core: Core): Core => ({
  ...core,
  ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] },
  entities: core.entities.map(e => (e.kind === 'task' && e.milestone === `${K}/F01` ? { ...e, deps: [] } : e)),
});

const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: subject.split('/')[0], subject, payload });
const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) =>
  ev('claim.confirm', task, { claim, record: `progress/history/${task.split('/')[0]}/2026-11-12-${claim}.md`, values, commit: 'c'.repeat(40) });
const closed = (task: string) => [confirm(task, 'start'), confirm(task, 'close', { result: 'PASS' })];
const opened = (task: string, batch: number) => [confirm(task, 'start'), ev('batch.open', task, { batch, criteria: [] })];
const phase = (task: string, batch: number, name: string, round?: number) => ev('batch.phase', task, { batch, phase: name, ...(round ? { round } : {}) });
const DRAFTS: EventDraft[] = [
  ...closed(`${K}/F00/T00`), ...closed(`${K}/F00/T01`), ...closed(`${C}/T00`),
  ...opened(`${K}/F00/T02`, 2), phase(`${K}/F00/T02`, 2, 'awaiting-owner'),
  confirm(`${K}/F00/T03`, 'start'), ev('wait.set', `${K}/F00/T03`, { reason: 'prerequisite', criteria: ['D1'], on: '新的板子', until: '板子到货' }),
  ...opened(`${K}/F01/T00`, 1), phase(`${K}/F01/T00`, 1, 'implementing'),
  ...opened(`${C}/T01`, 2), phase(`${C}/T01`, 2, 'review', 1),
];
/** Then these come, one after the other. */
const THEN = [
  phase(`${C}/T01`, 2, 'awaiting-owner'), confirm(`${C}/T01`, 'close', { result: 'PASS' }),
  { ...ev('decision.open', 'OD-K90', { question: '先做哪一个？', options: ['抢占'], tasks: [`${K}/F01/T01`], criteria: [], asked_by: 'krepi-1' }), project: 'krepi' },
];
const START = Date.now() - 60_000; // within a minute, so that what is closed is closed today
const time = (ms: number) => new Date(ms).toISOString().replace(/\.\d+/, '');
const events = chain([...DRAFTS, ...THEN].map((d, i) => ({ ...d, at: time(START + i * 1000) })));
const HEAD = DRAFTS.length;

const ago = (minutes: number) => time(Date.now() - minutes * 60_000);
const checks = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
const pull = (number: number, branch: string, more: Partial<GithubTopic['pulls'][number]>): GithubTopic['pulls'][number] =>
  ({ repo: 'casxi-lab/koine', number, state: 'open', branch, checks, ...more });
const github = (): GithubTopic => ({
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [{ repo: 'casxi-lab/koine', head: 'd'.repeat(40), checks, at: ago(40) }],
  pulls: [
    pull(1844, 'docs/krepi-0.1-f00-t02-batch2', { checks: { ...checks, failed: ['build', 'vitest'], failures: 2 }, at: ago(5) }),
    pull(1845, 'docs/kalyx-0.2-f03-t01-batch2', { checks: { ...checks, running: 2 }, at: ago(3) }),
  ],
  ended: [{ repo: 'casxi-lab/koine', number: 1843, state: 'merged', at: ago(20) }],
});
/** Then the checks of koine#1845 have passed, and koine#1842 is closed. */
const later = (): GithubTopic => {
  const was = github();
  return {
    ...was, pulls: [was.pulls[0], pull(1845, 'docs/kalyx-0.2-f03-t01-batch2', { at: ago(0) })],
    ended: [{ repo: 'casxi-lab/koine', number: 1842, state: 'closed', at: ago(0) }, ...was.ended!],
  };
};
const sessions = { ...topic, accounts: accounts.map(a => ({ ...a, read: 'ok' })), sessions: [session('Kalyx 0.2 F03/T01', { link: 'session_01kalyx' }), session('Krepi 0.1')], questions: [] };

/** The page once it holds the ledger up to HEAD and the topics. */
async function follow(page: Page, path: string) {
  const channel = await openWith(page, path, { events: events.slice(0, HEAD), topics: { github: github(), sessions }, core: served });
  await quiet(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.evaluate('window.sameDocument = true');
  return {
    /** Answer the waiting request with the event after the `n`-th of THEN, or with a topic alone. */
    async next(n: number, more: { event?: boolean; topics?: Record<string, unknown>; marks: [held: number, given: number] }) {
      const { event = true, topics = {}, marks: [held, given] } = more;
      await (await channel.asked(after(HEAD + n, held))).fulfill({ json: { build: BUILD, mark: mark(given), topics, events: event ? events.slice(HEAD + n, HEAD + n + 1) : [] } });
    },
  };
}
const sameDocument = (page: Page) => page.evaluate('window.sameDocument');
/** The card of a task in a column of the board. */
const card = (page: Page, column: string, task: string) => page.locator(`[data-lane="${task.split('/')[0]}"] [data-col="${column}"] [data-card="${task}"]`);

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

async function probe(page: Page, name: string, at?: string) {
  const { name: size, outputDir } = test.info().project;
  for (const theme of ['light', 'dark']) {
    await page.evaluate(`document.documentElement.setAttribute('data-theme', '${theme}')`);
    if (at) await page.getByTestId(at).evaluate('e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90)').catch(() => {});
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outputDir}/screens/${name}-${size}-${theme}.png`, animations: 'disabled', fullPage: !at });
  }
  await page.evaluate(`document.documentElement.setAttribute('data-theme', 'light')`);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark']) {
  test(`the five columns with their cards, and which session works on each (${theme})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', e => errors.push(e.message));
    await follow(page, `/board?theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('main h1')).toHaveText('进度看板');

    for (const [column, tasks] of [
      ['start', [`${K}/F01/T01`]], ['active', [`${K}/F01/T00`, `${C}/T01`]], ['yours', [`${K}/F00/T02`]], ['blocked', [`${K}/F00/T03`]],
      ['done', [`${K}/F00/T00`, `${K}/F00/T01`, `${C}/T00`]],
    ] as const) {
      await expect(page.locator(`[data-count="${column}"]`)).toContainText(String(tasks.length));
      await expect(page.locator(`[data-col="${column}"] [data-card]`)).toHaveCount(tasks.length);
      for (const task of tasks) await expect(card(page, column, task)).toBeVisible();
    }
    const cell = (column: string, task: string, name: string) => card(page, column, task).locator(`[data-cell="${name}"]`);
    await expect(cell('active', `${C}/T01`, 'number')).toHaveText('F03/T01');
    await expect(cell('active', `${C}/T01`, 'phase')).toHaveText('第 2 批 · 第 1 轮审查');
    await expect(cell('active', `${C}/T01`, 'waits')).toHaveText('在等审查代理');
    await expect(cell('active', `${C}/T01`, 'ci')).toHaveText('koine#1845 CI 在跑 7/9');
    await expect(cell('active', `${C}/T01`, 'session')).toHaveText('会话 Kalyx 0.2 F03/T01 · 账号 1 · 忙');
    await expect(cell('active', `${C}/T01`, 'session').getByRole('link')).toHaveAttribute('href', 'https://claude.ai/code/session_01kalyx');
    await expect(cell('yours', `${K}/F00/T02`, 'waits')).toHaveText('在等你');
    await expect(cell('yours', `${K}/F00/T02`, 'session')).toHaveText('没有自己的会话，项目会话 Krepi 0.1 · 账号 1 · 忙');
    await expect(cell('blocked', `${K}/F00/T03`, 'waits')).toHaveText('在等新的板子');
    await expect(cell('blocked', `${K}/F00/T03`, 'ci')).toHaveCount(0); // that it has no pull request is not said
    await expect(cell('done', `${K}/F00/T00`, 'closed')).toHaveText(/^\d\d:\d\d 关闭$/);
    // The whole card leads to the task.
    await expect(card(page, 'yours', `${K}/F00/T02`).locator('[data-cell="title"] a')).toHaveAttribute('href', `/e/${K}/F00/T02`);

    await noSidewaysScroll(page);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/progress-board-${name}-${theme}.png`, animations: 'disabled' });
    expect(errors).toEqual([]);
    if (theme === 'light') await probe(page, 'probe-board');
  });
}

test('an event moves a card from 进行中 to 等你, the next one to 今日完成, without a reload', async ({ page }) => {
  const channel = await follow(page, '/board');
  const cards = page.locator(`[data-card="${C}/T01"]`);
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();

  await channel.next(0, { marks: [1, 1] });
  await expect(card(page, 'yours', `${C}/T01`).locator('[data-cell="phase"]')).toHaveText('第 2 批 · 等你批准');
  await expect(cards).toHaveCount(1);
  await expect(page.locator('[data-count="yours"]')).toContainText('2');

  await channel.next(1, { marks: [1, 1] });
  await expect(card(page, 'done', `${C}/T01`)).toBeVisible();
  await expect(cards).toHaveCount(1);
  await expect(page.locator('[data-count="done"]')).toContainText('4');
  expect(await sameDocument(page)).toBe(true);
});

test('what cannot begin is counted beside the project, with the way to it', async ({ page }) => {
  const channel = await follow(page, '/board');
  const later = page.locator('[data-lane="krepi"] [data-cell="later"]');
  await expect(later).toBeEmpty();
  // A question that names a task which could begin: it cannot until the owner has answered.
  for (const n of [0, 1, 2]) await channel.next(n, { marks: [1, 1] });
  await expect(later).toHaveText('还有 1 个不能开工，其中 1 个等你回答');
  await expect(later.getByRole('link')).toHaveAttribute('href', '/tasks?v=krepi%400.1&w=PLANNED');
  await expect(page.locator(`[data-card="${K}/F01/T01"]`)).toHaveCount(0);
});

test('a board left open past midnight empties 今日完成; one opened for a past day says that it is of now', async ({ page }) => {
  await page.clock.install();
  await follow(page, '/board');
  await expect(page.locator('[data-col="done"] [data-card]')).toHaveCount(3);
  await page.clock.fastForward('24:00:00');
  await expect(page.locator('[data-col="done"] [data-card]')).toHaveCount(0);
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
  expect(await sameDocument(page)).toBe(true);

  await page.goto('/board?asof=2026-11-11');
  await expect(page.getByText('看板只有现在的情况，不随所选的日子变。')).toBeVisible();
});

test('a timeline left open past midnight goes on with the next day', async ({ page }) => {
  await page.clock.install();
  const channel = await follow(page, '/timeline?kinds=ci');
  const row = page.locator('[data-testid="event-row"][data-kind="ci"]').filter({ hasText: 'koine#1845' });
  await expect(row).toContainText('CI 在跑 7/9');
  await page.clock.fastForward('24:00:00');
  const tomorrow = { ...github(), pulls: [pull(1845, 'docs/kalyx-0.2-f03-t01-batch2', { at: time(Date.now() + 86_400_000) })] };
  await channel.next(0, { event: false, topics: { github: tomorrow }, marks: [1, 2] });
  await expect(row).toContainText('CI 通过');
  expect(await sameDocument(page)).toBe(true);
});

test('the timeline: an event of the ledger, a pull request and its checks come in without a reload, and no count of the bundle moves', async ({ page }) => {
  const channel = await follow(page, '/timeline?p=all&kinds=batch-phase,ci,pr-ended');
  const rows = page.getByTestId('event-row');
  const row = (kind: string, text: string) => page.locator(`[data-testid="event-row"][data-kind="${kind}"]`).filter({ hasText: text });
  // A batch in each of three tasks; the checks of the main and of two pull requests; one that was merged.
  await expect(rows).toHaveCount(7);
  await expect(page.getByTestId('event-live')).toHaveCount(7);
  await expect(row('batch-phase', '第 2 批：第 1 轮审查').getByTestId('source-mark')).toHaveText(`台账#${HEAD}`);
  await expect(row('ci', 'koine#1844')).toContainText('CI 没过：build 等 2 项');
  await expect(row('ci', 'koine#1845')).toContainText('CI 在跑 7/9');
  await expect(row('ci', 'koine 的 main')).toContainText('CI 通过');
  await expect(row('pr-ended', 'koine#1843').getByTestId('event-github')).toHaveAttribute('href', 'https://github.com/casxi-lab/koine/pull/1843');
  await expect(page.getByTestId('feed-live-note')).toContainText('标“实时”的来自实时通道，数据包里还没有');
  const counted = () => Promise.all(['metric-task-closed', 'metric-transitions', 'period-label'].map(id => page.getByTestId(id).innerText()));
  const before = await counted();
  await noSidewaysScroll(page);

  await channel.next(0, { topics: { github: later() }, marks: [1, 2] });
  const batch = row('batch-phase', '第 2 批：等你批准').filter({ hasText: `台账#${HEAD + 1}` });
  await expect(batch).toHaveCount(1);
  await expect(row('ci', 'koine#1845')).toContainText('CI 通过');
  await expect(row('pr-ended', 'koine#1842')).toContainText('已关闭，没有合并');
  await expect(rows).toHaveCount(8); // the phases of a batch stay one row, and so do the checks of a pull request
  await batch.getByTestId('event-steps').click();
  await expect(batch.getByTestId('event-step-list').locator('li')).toHaveText([/等你批准/, /第 1 轮审查/]);
  await noSidewaysScroll(page);
  await page.locator('[data-testid="feed-live-note"]').evaluate('e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90)');
  await probe(page, 'probe-timeline', 'feed-live-note');
  expect(await counted()).toEqual(before);
  expect(await sameDocument(page)).toBe(true);

  // Under a number of the bundle's stand the events it counts and no others.
  await page.getByRole('button', { name: '全部清除' }).click();
  await expect(page.getByTestId('feed-count')).not.toContainText('/'); // drawn again: until then a click builds on the old address
  await page.getByTestId('metric-task-closed').click();
  await expect(page.getByTestId('event-live')).toHaveCount(0);
  await expect(rows).toHaveCount(Number.parseInt(before[0], 10));
});

test('the timeline of a past day has nothing of the live channel', async ({ page }) => {
  await follow(page, '/timeline?p=all&asof=2026-11-11');
  await expect(page.getByTestId('event-row').first()).toBeVisible();
  await expect(page.getByTestId('event-live')).toHaveCount(0);
  await expect(page.getByTestId('feed-live-note')).toHaveCount(0);
});

test('待你决定: an event brings a merge to approve, with its pull request and its checks as they change', async ({ page }) => {
  const channel = await follow(page, '/decisions');
  await expect(page.locator('main h1')).toHaveText('待你决定');
  const asks = page.getByTestId('asks');
  const merge = asks.locator(`[data-ask="approve"][data-id="${C}/T01"]`);
  await expect(asks.locator(`[data-ask="approve"][data-id="${K}/F00/T02"] [data-cell="ci"]`)).toHaveText('koine#1844 CI 没过：build 等 2 项');
  await expect(merge).toHaveCount(0);
  // The number is of those the owner has to act on; that a task can begin is not one.
  const heading = asks.getByRole('heading', { level: 2 });
  await expect(heading).toHaveText('现在等你的1');
  await expect(asks.locator('[data-ask-group="3"] [data-cell="by"]')).toHaveText('由项目会话做，不用你动手');

  await channel.next(0, { marks: [1, 1] });
  await expect(heading).toHaveText('现在等你的2');
  await expect(merge).toContainText('等你批准合并');
  await expect(asks.locator('[data-ask-group="1"]').locator(`[data-id="${C}/T01"]`)).toHaveCount(1);
  await expect(merge.locator('[data-cell="ci"]')).toHaveText('koine#1845 CI 在跑 7/9');
  await channel.next(1, { event: false, topics: { github: later() }, marks: [1, 2] });
  await expect(merge.locator('[data-cell="ci"]')).toHaveText('koine#1845 CI 通过');
  expect(await sameDocument(page)).toBe(true);
  // The list of all the decisions is below.
  await expect(page.getByRole('heading', { name: '决定清单' })).toBeVisible();
  await expect(page.getByTestId('od-card').first()).toBeVisible();
  await probe(page, 'probe-decisions');
  await noSidewaysScroll(page);
});

test('a server without the live channel: the board has the tasks in progress as the bundle has them, and says so', async ({ page }) => {
  await page.route(url => url.pathname.endsWith('/api/live'), route => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.goto('/board');
  await quiet(page);
  await expect(page.getByTestId('board-note')).toHaveText('读不到台账，下面照数据包里的状态');
  await expect(card(page, 'active', `${K}/F00/T02`)).toBeVisible();
  // It is BLOCKED and has not begun: not one of the tasks in hand.
  await expect(page.locator(`[data-card="${K}/F00/T03"]`)).toHaveCount(0);
  await expect(page.locator('[data-col="start"] [data-card]')).toHaveCount(0);
  await expect(page.locator('[data-lane="krepi"] [data-cell="later"]')).toContainText('看不到阶段和可开工的任务');
});
