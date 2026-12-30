// The progress board (/board), the live channel on the timeline (/timeline) and 待你决定 (/decisions), at both sizes: the five
// columns with their tasks and the session that works on each, and on a phone the projects that are one line; an event moves a
// task from column to column, adds to the timeline and brings one that waits for the owner, and so does a session that begins
// to ask, all without a reload; what 待你决定 opens and shuts, and the addresses that lead to it and to the list of decisions; a
// page left open past midnight; and what a server without the channel shows.
// The case answers GET /api/live (./channel.ts) with a ledger over the tasks of the bundle, which is served with krepi 0.1
// switched to the ledger too. The rules are tested in tests/site/{columns,happenings,board,todo}.test.ts.
// Screenshots: <output folder>/screens/{progress-board,todo,todo-question}-<size>-<theme>.png.

import type { Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';
import type { GithubTopic } from '../src/board/github.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { accounts, asks, session, topic } from '../tests/fixtures/sessions/sample.ts';
import { after, BUILD, mark, openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const K = 'krepi/0.1', C = 'kalyx/0.2/F03';
/** krepi 0.1 is switched to the ledger, and the tasks of its second milestone need no other. */
const served = (core: Core): Core => ({
  ...core,
  ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] },
  entities: core.entities.map(e => (e.kind === 'task' && e.milestone === `${K}/F01` ? { ...e, deps: [], budget: { ...e.budget, raw: 'M，≤3 PR' } } : e)),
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
const sessions = {
  ...topic, accounts: accounts.map(a => ({ ...a, read: 'ok', short: a.name === '账号 1' ? 'alpha' : null })),
  sessions: [session('Kalyx 0.2 F03/T01', { link: 'session_01kalyx', since: ago(12) }), session('Krepi 0.1', { since: null })], questions: [],
};

/** On a phone a project in which nothing waits for the owner and nothing is held up is one line: open those. */
async function unfold(page: Page) {
  await expect(page.locator('[data-lane]').first()).toBeVisible();
  const shut = page.locator('[data-cell="fold"][aria-expanded="false"]');
  while ((await shut.count()) > 0) await shut.first().click();
}

/** The page once it holds the ledger up to HEAD and the topics; the board with every project open. */
async function follow(page: Page, path: string) {
  const channel = await openWith(page, path, { events: events.slice(0, HEAD), topics: { github: github(), sessions }, core: served });
  await quiet(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  if (path.startsWith('/board')) await unfold(page);
  await page.evaluate('window.sameDocument = true');
  return {
    /** How many requests the page has made. */
    asks: () => channel.count,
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

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark']) {
  test(`the five columns with their tasks, and which session works on each (${theme})`, async ({ page, isMobile }) => {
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
    const ci = cell('active', `${C}/T01`, 'ci');
    await expect(ci.getByRole('link')).toHaveText('koine#1845');
    await expect(ci.getByRole('img')).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项在跑');
    await expect(ci).toContainText('7/9');
    await expect(cell('yours', `${K}/F00/T02`, 'ci')).toContainText('build 等 2 项 没过');
    // What there is of a budget of which nothing is used yet.
    await expect(cell('start', `${K}/F01/T01`, 'budget')).toHaveText('≤3 PR');
    await expect(cell('active', `${C}/T01`, 'session')).toHaveText(/^会话 Kalyx 0\.2 F03\/T01 · Claude Code 1 · alpha · 忙 1\d 分钟$/);
    await expect(cell('active', `${C}/T01`, 'session').getByRole('link')).toHaveAttribute('href', 'https://claude.ai/code/session_01kalyx');
    // In the table the dot before the phase has the colour of the state; on a phone a label says the state, 等你 among them.
    await expect(cell('yours', `${K}/F00/T02`, 'waits')).toHaveText(isMobile ? [] : ['在等你']);
    await expect(cell('yours', `${K}/F00/T02`, 'state')).toHaveText(isMobile ? ['等你'] : []);
    await expect(page.locator('[data-tone]')).toHaveCount(isMobile ? 0 : 4);
    await expect(cell('yours', `${K}/F00/T02`, 'session')).toHaveText('项目会话 Krepi 0.1 · Claude Code 1 · alpha · 忙'); // since when, nobody says
    await expect(cell('blocked', `${K}/F00/T03`, 'waits')).toHaveText('在等新的板子');
    await expect(cell('blocked', `${K}/F00/T03`, 'ci')).toHaveCount(0); // that it has no pull request is not said
    await expect(cell('done', `${K}/F00/T00`, 'closed')).toHaveText(/^\d\d:\d\d 关闭$/);
    // The whole card leads to the task.
    await expect(card(page, 'yours', `${K}/F00/T02`).locator('[data-cell="title"] a')).toHaveAttribute('href', `/e/${K}/F00/T02`);

    await noSidewaysScroll(page);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/progress-board-${name}-${theme}.png`, animations: 'disabled' });
    expect(errors).toEqual([]);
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

test('a session that begins to ask moves its task to 等你 and is counted, without a reload', async ({ page }) => {
  const channel = await follow(page, '/board');
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
  await expect(page.getByTestId('waiting')).toHaveText('1');
  const asking = session('Kalyx 0.2 F03/T01', { status: 'waiting', state: 'blocked', waitingFor: 'input', since: ago(1), link: 'session_01kalyx' });
  await channel.next(0, { event: false, topics: { sessions: { ...sessions, sessions: [asking] } }, marks: [1, 2] });
  await expect(card(page, 'yours', `${C}/T01`).locator('[data-cell="waits"]')).toHaveText('在等你回答问题');
  await expect(page.locator('[data-count="yours"]')).toContainText('2');
  await expect(page.getByTestId('waiting')).toHaveText('2');
  expect(await sameDocument(page)).toBe(true);
});

test('of many tasks in one place the first are drawn, and the others behind a button', async ({ page, isMobile }) => {
  const four = ['T00', 'T01', 'T02', 'T03'].flatMap(t => closed(`${K}/F00/${t}`));
  await openWith(page, '/board', { events: chain(four.map((d, i) => ({ ...d, at: time(START + i * 1000) }))), topics: { github: github(), sessions }, core: served });
  await quiet(page);
  await unfold(page);
  const done = page.locator('[data-lane="krepi"] [data-col="done"]'), more = done.getByRole('button', { name: '另有 2 个' });
  await expect(done.locator('[data-card]')).toHaveCount(isMobile ? 4 : 2);
  if (isMobile) return;
  await more.click();
  await expect(done.locator('[data-card]')).toHaveCount(4);
  await done.getByRole('button', { name: '收起' }).click();
  await expect(done.locator('[data-card]')).toHaveCount(2);
});

test('on a phone a project in which nothing waits for the owner is one line, and stays open on the way back from a task', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the table has a row for each project');
  await openWith(page, '/board', { events: events.slice(0, HEAD), topics: { github: github(), sessions }, core: served });
  await quiet(page);
  const kalyx = page.locator('[data-lane="kalyx"]'), fold = kalyx.locator('[data-cell="fold"]');
  await expect(fold).toHaveText('进行中 1 · 今日完成 1');
  await expect(kalyx.locator('[data-card]')).toHaveCount(0);
  await expect(page.locator('[data-lane="krepi"] [data-cell="fold"]')).toHaveCount(0); // one waits for the owner
  await expect(page.locator('[data-lane="krepi"] [data-col]').first()).toHaveAttribute('data-col', 'yours');
  await fold.tap();
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
  await card(page, 'active', `${C}/T01`).locator('[data-cell="title"] a').tap();
  await expect(page).toHaveURL(url => url.pathname === `/e/${C}/T01`);
  await page.goBack();
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
  // The number of a column leads to the first place that has one, and opens it.
  await fold.tap();
  await expect(kalyx.locator('[data-card]')).toHaveCount(0);
  await page.locator('[data-count="active"]').tap();
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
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
  // The request that has waited since the day before is given up, and the page asks again.
  const asks = channel.asks();
  await page.clock.fastForward('24:00:00');
  await expect.poll(channel.asks).toBeGreaterThan(asks);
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

test('the overview says that nothing waits for the owner, and what goes on without him', async ({ page }) => {
  const approved = [...DRAFTS, phase(`${K}/F00/T02`, 2, 'ready')].map((d, i) => ({ ...d, at: time(START + i * 1000) }));
  await openWith(page, '/', { events: chain(approved), topics: { github: github(), sessions }, core: served });
  const asks = page.getByTestId('asks');
  await expect(asks.getByRole('heading', { level: 2 })).toHaveText('待你决定0');
  await expect(asks.locator('[data-ask]')).toHaveCount(0);
  await expect(asks.locator('[data-cell="none"]')).toHaveText('现在没有要你动手的。');
  await expect(asks.locator('[data-cell="rest"]')).toHaveText('另有 1 件可以开工，由项目会话做');
  await expect(page.getByTestId('waiting')).toHaveCount(0);
});

/** One thing that waits for the owner, by the task or the decision. */
const ask = (page: Page, id: string) => page.getByTestId('asks').locator(`[data-ask][data-id="${id}"]`);

test('待你决定: an event brings a merge to approve, with its pull request and its checks as they change', async ({ page }) => {
  const channel = await follow(page, '/decisions');
  await expect(page.locator('main h1')).toHaveText('待你决定');
  const heading = page.getByTestId('asks').getByRole('heading', { level: 2 }), counts = page.locator('[data-need-count]');
  const first = ask(page, `${K}/F00/T02`), merge = ask(page, `${C}/T01`);
  // The number is of those the owner has to act on; that a task can begin is not one.
  await expect(heading).toHaveText('现在等你的1');
  await expect(counts).toHaveText(['授权 1', '处置 0', '回答 0']);
  // The one that has waited longest is open.
  await expect(first.locator('[data-pull-item="koine#1844"]').getByRole('img')).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项没过：build、vitest');
  await expect(first.locator('[data-cell="lines"]')).toHaveText('head 与改动行数没有读数'); // an older server
  await expect(first.locator('[data-condition][data-holds="1"]')).toHaveCount(0);
  await first.locator('[data-cell="holding"]').click();
  await expect(first.locator('[data-condition="decisions"]')).toHaveAttribute('data-holds', '1');
  await expect(first.locator('[data-cell="app"]')).toHaveAttribute('href', /^https:\/\/claude\.ai\/code\/session_/); // the project's session
  await expect(first.locator('[data-cell="sign"]')).toBeDisabled();
  await expect(merge).toHaveCount(0);

  await channel.next(0, { marks: [1, 1] });
  await expect(heading).toHaveText('现在等你的2');
  await expect(counts).toHaveText(['授权 2', '处置 0', '回答 0']);
  await expect(merge.locator('[data-cell="why"]')).toHaveText('第 2 批审查过了，合并要你批准');
  await expect(page.getByTestId('todo-detail')).toHaveCount(1);
  await merge.getByRole('button', { name: /^展开/ }).press('Enter');
  await expect(page.getByTestId('todo-detail')).toHaveCount(1); // one at a time
  const ci = merge.locator('[data-pull-item="koine#1845"]').getByRole('img');
  await expect(ci).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项在跑');
  await channel.next(1, { event: false, topics: { github: later() }, marks: [1, 2] });
  await expect(ci).toHaveAccessibleName('CI，9 项检查：9 项通过');
  expect(await sameDocument(page)).toBe(true);
  await noSidewaysScroll(page);
});

test('待你决定: a session that asks something nobody could read has nothing for the left half, and what there is stands there', async ({ page }) => {
  // Before every event, however long after START the case runs: it has waited longest, and so it is open.
  const asking = session('Kalyx 0.3', { status: 'waiting', state: 'blocked', waitingFor: 'input', since: ago(5), link: 'session_01kalyx' });
  await openWith(page, '/decisions', { events: events.slice(0, HEAD), topics: { github: github(), sessions: { ...sessions, sessions: [asking] } }, core: served });
  await quiet(page);
  const item = page.locator('[data-ask]', { hasText: 'kalyx 0.3 项目会话' }), detail = item.getByTestId('todo-detail'), part = detail.locator('[data-part="session"]');
  await expect(part).toContainText('问的是什么没有读到，去 App 里看');
  await expect(detail.locator('[data-part]')).toHaveCount(1);
  const [box, inner] = [(await detail.boundingBox())!, (await part.boundingBox())!];
  expect([Math.round(inner.x - box.x), inner.y - box.y < 16]).toEqual([0, true]);
});

test('待你决定: an address with the number of one opens it, and an address of before leads to the list of decisions', async ({ page }) => {
  await openWith(page, '/', { events: events.slice(0, HEAD + 1), topics: { github: github(), sessions }, core: served });
  await quiet(page);
  const second = ask(page, `${C}/T01`);
  await second.getByRole('heading', { level: 3 }).getByRole('link').click();
  await expect(page).toHaveURL(url => url.pathname === '/decisions' && decodeURIComponent(url.hash) === `#${C}/T01`);
  await expect(second.getByTestId('todo-detail')).toBeVisible();
  await expect(ask(page, `${K}/F00/T02`).getByTestId('todo-detail')).toHaveCount(0);
  // Who comes back to the page finds it where he left it, not at the one of the address.
  const top = () => page.evaluate('Math.round(scrollY)');
  await page.evaluate('scrollTo(0, 0)');
  await page.getByTestId('to-list').dispatchEvent('click');
  await expect(page.locator('main h1')).toHaveText('决定清单');
  await page.goBack();
  await expect(second.getByTestId('todo-detail')).toBeVisible();
  await quiet(page);
  expect(await top()).toBe(0);
  // One that is over by now is said to be so, and the first is open.
  await page.goto(`/decisions#${encodeURIComponent(`${K}/F00/T00`)}`);
  await page.reload();
  await expect(page.locator('[data-cell="gone"]')).toContainText('现在没有在等你');
  await expect(ask(page, `${K}/F00/T02`).getByTestId('todo-detail')).toBeVisible();

  await page.getByTestId('to-list').click();
  await expect(page).toHaveURL(url => url.pathname === '/decisions/list');
  await expect(page.locator('main h1')).toHaveText('决定清单');
  await expect(page.getByTestId('od-card').first()).toBeVisible();
  await page.goto('/decisions?st=open&p=krepi&group=project');
  await expect(page).toHaveURL(url => url.pathname === '/decisions/list' && url.search === '?st=open&p=krepi&group=project');
  await expect(page.getByTestId('od-count')).toBeVisible();
});

test('DD-598: 待你决定 leads to the page 命令 for what can be signed there, and says of the rest that it is answered in the app', async ({ page }) => {
  const question = { ...ev('decision.open', 'OD-K90', { question: '先做哪一个？', options: ['抢占'], tasks: [`${K}/F01/T00`], criteria: [], asked_by: 'krepi-1' }), project: 'krepi' };
  const held = chain([...DRAFTS, question].map((d, i) => ({ ...d, at: time(START + i * 1000) })));
  const says = page.locator('main header').first(), sign = (id: string) => ask(page, id).locator('[data-cell="sign"]');
  // On a site that takes no commands nothing leads there.
  await openWith(page, '/decisions', { events: held, topics: { github: github(), sessions }, core: served });
  await expect(says).toContainText('等得最久的在前。现在到 App 里答。');
  for (const id of ['OD-K90', `${K}/F00/T02`]) await expect(sign(id)).toBeDisabled();
  await expect(page.locator('main a[href="/commands"]')).toHaveCount(0);

  await openWith(page, '/decisions', { events: held, topics: { github: github(), sessions, commands: { open: true, waiting: 0, recent: [] } }, core: served });
  await expect(says).toContainText('能在网站上签的题在“命令”页，其余的现在到 App 里答。');
  await expect(sign('OD-K90')).toHaveText('到“命令”页签');
  await expect(sign('OD-K90')).toHaveAttribute('href', '/commands');
  await expect(sign(`${K}/F00/T02`)).toBeDisabled();
  await expect(ask(page, `${K}/F00/T02`)).toContainText('这一项现在到 App 里答'); // it is open
  await noSidewaysScroll(page);
});

test('待你决定: what the project\'s sessions do is a line, with the tasks and the text for the session behind it', async ({ page }) => {
  await follow(page, '/decisions');
  const lead = page.locator('[data-fold="lead"]');
  await expect(lead).toContainText('不用你动手的：可以开工 1');
  await expect(lead.locator('[data-line]')).toHaveCount(0);
  await lead.getByRole('button').click();
  await expect(lead.locator('[data-line]')).toHaveCount(1);
  await lead.getByRole('button', { name: '给会话的说明' }).click();
  await expect(lead.locator('[data-brief] pre')).toContainText(`${K}/F01/T01`);
  await expect(lead.getByRole('button', { name: '复制全文' })).toBeVisible();
  await noSidewaysScroll(page);
});

for (const theme of ['light', 'dark']) {
  test(`待你决定: the question a session asks, a stopped task and a merge (${theme})`, async ({ page }) => {
    const stopped = ev('task.stop', `${K}/F01/T00`, { rule: 1, record: 'progress/history/krepi/2026-11-12-stop.md', until: '负责人决定' });
    const asking = session('Kalyx 0.2 F03/T01', { status: 'waiting', state: 'blocked', waitingFor: 'input', since: ago(0), link: 'session_01kalyx' });
    await openWith(page, `/decisions?theme=${theme}`, {
      events: chain([...DRAFTS, stopped].map((d, i) => ({ ...d, at: time(START + i * 1000) }))), core: served,
      topics: { github: github(), sessions: { ...sessions, sessions: [asking], questions: [{ session: asking.id, at: ago(0), items: asks }] } },
    });
    await quiet(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('[data-need-count]')).toHaveText(['授权 1', '处置 1', '回答 1']);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/todo-${name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    const question = ask(page, `${C}/T01`);
    await expect(question.getByRole('heading', { level: 3 })).toHaveText(`${asks[0].question}（另有 1 题）`);
    await question.getByRole('button', { name: /^展开/ }).click();
    await expect(question.locator('[data-part="session"]')).toContainText(asks[0].options[0].label);
    await expect(question.locator('[data-part="session"] h4')).toHaveText('会话 Kalyx 0.2 F03/T01 · Claude Code 1 · alpha');
    await expect(question.locator('[data-cell="app"]')).toHaveAttribute('href', 'https://claude.ai/code/session_01kalyx');
    await noSidewaysScroll(page);
    await page.screenshot({ path: `${outputDir}/screens/todo-question-${name}-${theme}.png`, fullPage: true, animations: 'disabled' });
  });
}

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
  // What only the ledger tells is not known, and not 0.
  for (const [column, n] of [['start', '—'], ['yours', '—'], ['active', '2'], ['blocked', '0']] as const) await expect(page.locator(`[data-count="${column}"]`)).toContainText(n);
});
