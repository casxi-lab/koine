// The overview (/) as it follows the ledger, at both sizes: what is wrong now, the figures of 合计, what waits for the owner,
// and where each task in hand stands, from a ledger over the tasks of the bundle; the figures, the rows and the progress board
// change together with an event, or a session that begins to ask; the tasks in progress on the project and version pages, with
// the dots of the milestones and the links of the stage gate; a new event shows without a reload; what the page says when
// a source is missing. The case answers GET /api/live (./channel.ts). The bundle is served with krepi 0.1 switched to the
// ledger too and with the diagnostic of an export that lags. The rules are tested in tests/site/{board*,totals,dots,gate}.test.ts.
// Screenshots: <output folder>/screens/{board,board-version,board-project}-<size>-<theme>.png.

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ACTIVE_PROJECTS, configureProjects } from '../shared/config.ts';
import type { Core, Doc, OwnerDecision } from '../shared/model.ts';
import { accounts, session, topic } from '../tests/fixtures/sessions/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith } from './channel.ts';
import { expect, quiet, rest, test } from './quiet.ts';

const read = <T>(file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')) as T;
let coreCache: Core | undefined;
const core = () => (coreCache ??= read<Core>('public/data/core.json'));
const titleOf = (id: string) => core().entities.find(e => e.id === id)!.title;
/** The open decisions the bundle has of the projects that are not `switched`. */
const bundleAsks = (switched: string[]) =>
  core().entities.filter((e): e is OwnerDecision => e.kind === 'owner-decision' && e.state === 'open' && e.present && !switched.includes(e.project));
/** Whether the bundle has a task in progress that waits for it: the others can wait. */
const holds = (d: OwnerDecision) =>
  core().entities.some(e => e.kind === 'task' && d.tasks.includes(e.id) && (e.work === 'IN PROGRESS' || (e.work === 'BLOCKED' && !!e.started)));

const K = 'krepi/0.1', C = 'kalyx/0.2/F03';
const project = (subject: string) => (subject.startsWith('OD-K') ? 'krepi' : subject.split('/')[0]);
const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: project(subject), subject, payload });
const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) =>
  ev('claim.confirm', task, { claim, record: `progress/history/${project(task)}/2026-11-12-${claim}.md`, values, commit: 'c'.repeat(40) });
const closed = (task: string) => [confirm(task, 'start'), confirm(task, 'close', { result: 'PASS' })];
const opened = (task: string, batch: number) => [confirm(task, 'start'), ev('batch.open', task, { batch, criteria: [] })];
const phase = (task: string, batch: number, name: string, round?: number) => ev('batch.phase', task, { batch, phase: name, ...(round ? { round } : {}) });

const DRAFTS: EventDraft[] = [
  ...closed(`${K}/F00/T00`), ...closed(`${K}/F00/T01`), ...closed(`${C}/T00`),
  ...opened(`${K}/F00/T02`, 2), phase(`${K}/F00/T02`, 2, 'awaiting-owner'),
  ev('decision.open', 'OD-K05', { question: '远程缓存是否使用托管服务', options: ['用', '不用'], tasks: [`${K}/F00/T03`], criteria: [], asked_by: 'krepi' }),
  ev('decision.open', 'OD-K90', { question: '首个分片放在哪台机器上？', options: ['甲', '乙'], tasks: [], criteria: [], asked_by: 'krepi' }), // the bundle does not have it
  ...opened(`${K}/F01/T00`, 1), ev('task.stop', `${K}/F01/T00`, { rule: 1, record: 'progress/history/krepi/2026-11-12-stop.md', until: '负责人决定' }),
  ...opened(`${C}/T01`, 2), phase(`${C}/T01`, 2, 'review', 1),
];
/** Then this one comes. */
const NEXT = phase(`${C}/T01`, 2, 'awaiting-owner');
const START = Date.now() - 30 * 60_000;
/** The events of DRAFTS and these after them. */
const stored = (...then: EventDraft[]) => chain([...DRAFTS, ...then].map((d, i) => ({ ...d, at: new Date(START + i * 60_000).toISOString() })));
const events = stored(NEXT);
const HEAD = DRAFTS.length;
/** The seq of the last event of a type about a subject before NEXT. */
const seqOf = (type: string, subject: string) => events.slice(0, HEAD).findLast(e => e.type === type && e.subject === subject)!.seq;

const checks = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
const github = {
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [{ repo: 'casxi-lab/koine', head: 'd'.repeat(40), checks }],
  pulls: [
    { repo: 'casxi-lab/koine', number: 1844, state: 'open', branch: 'docs/krepi-0.1-f00-t02-batch2', checks: { ...checks, failed: ['build', 'vitest'], failures: 2 }, head: 'a1b2c3d4e', lines: [120, 8, 6] },
    { repo: 'casxi-lab/koine', number: 1845, state: 'open', branch: 'docs/kalyx-0.2-f03-t01-batch2', checks: { ...checks, running: 2 } },
    { repo: 'casxi-lab/koine', number: 1846, state: 'open', branch: 'docs/kalyx-0.2-status', checks },
  ],
};
const topics = () => ({
  github, mac: { state: 'offline', last: new Date(Date.now() - 12 * 60_000).toISOString() },
  status: { pusher: { failures: 3, since: '2026-11-12T08:00:00Z', lastError: null, receivedAt: null }, current: null },
});

/** A page after it has loaded the ledger, and its last events too. `also`: the stage switched beside the bundle's own. */
async function follow(page: Page, path = '/', facts: Record<string, unknown> = topics(), also = [{ project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }]) {
  const channel = await openWith(page, path, {
    events: events.slice(0, HEAD), topics: facts,
    core: served => {
      const lag = { level: 'info' as const, code: 'ledger-export-lag', message: 'the export is reconciled through 00000000' };
      return { ...served, ledger: { ...served.ledger!, switched: [...served.ledger!.switched, ...also] }, diagnostics: [...served.diagnostics.filter(d => d.code !== lag.code), lag] };
    },
  });
  await quiet(page);
  return channel;
}
const cell = (page: Page, task: string, name: string) => page.locator(`[data-row="${task}"] [data-cell="${name}"]`);
/** A figure of 合计: its cell, the number in it as it is read out, and what it is made of. */
const kpi = (page: Page, key: string) => page.locator(`[data-kpi="${key}"]`);
const value = (page: Page, key: string) => kpi(page, key).locator('[data-cell="value"] .sr-only');
const made = (page: Page, key: string) => kpi(page, key).locator('[data-cell="made"]');
/** The dot of a task on the card of its milestone. */
const dot = (page: Page, task: string) => page.locator(`[data-dot="${task}"]`);

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('what is wrong, what waits for the owner and where each task stands; a new event shows without a reload', async ({ page, isMobile }) => {
  const channel = await follow(page);
  // In this order, and the figures in theirs.
  const parts = [...['alerts', 'kpis', 'asks', 'now'].map(id => page.getByTestId(id)), page.locator('[data-project-card]').first()];
  const places = await Promise.all(parts.map(async part => (await part.boundingBox())!.y));
  expect(places).toEqual([...places].sort((a, b) => a - b));
  expect(await page.locator('[data-kpi]').evaluateAll(cells => cells.map(c => c.getAttribute('data-kpi')))).toEqual(['done', 'total', 'hands', 'progress', 'blocked', 'todos', 'unchecked', 'findings']);

  if (!isMobile) {
    await expect(page.locator('aside nav a')).toHaveText(['总览', '进度看板', '路线图', '依赖图', '时间线', '任务', /^待你决定/, 'PR', 'ADR', '发现', '文档', '会话与用量', '用量统计', '命令', '数据质量']);
  }

  const alerts = page.getByTestId('alerts');
  await expect(alerts.locator('[data-alert="mac"]')).toContainText(/这台 Mac 已 1[23] 分钟没有联系服务器/);
  // Said once: the shell's banner leaves it to this line.
  await expect(alerts.locator('[data-alert="updates"]')).toContainText('数据更新连续失败 3 次');
  await expect(page.getByText(/数据更新连续失败 3 次/)).toHaveCount(1);
  // The first two, and how many more there are.
  await expect(alerts.locator('[data-alert]')).toHaveCount(2);
  await alerts.getByRole('button', { name: '另有 2 条' }).press('Enter');
  await expect(alerts.locator('[data-alert="ci"]')).toContainText('CI 没过：koine#1844（build 等 2 项）');
  await expect(alerts.locator('[data-alert="export"] a').first()).toHaveAttribute('href', '/quality');

  const asks = page.getByTestId('asks');
  // Those that wait for the owner to act, the longest first, and the same number in the bars: a merge to approve and a stopped task.
  await expect(asks.getByRole('heading', { level: 2 })).toHaveText('待你决定2');
  await expect(page.getByTestId('waiting')).toHaveText('2');
  await expect(asks.locator('[data-ask]')).toHaveCount(2);
  const merge = asks.locator('[data-ask]').nth(0), stopped = asks.locator('[data-ask]').nth(1);
  await expect(merge).toHaveAttribute('data-id', `${K}/F00/T02`);
  await expect(merge.locator('[data-cell="need"]')).toHaveText('授权');
  await expect(merge.locator('[data-cell="why"]')).toHaveText('第 2 批审查过了，合并要你批准');
  await expect(merge.locator('[data-cell="waited"]')).toHaveText(/^(?:刚刚|等了 \d+ 分钟)$/);
  await expect(merge.getByRole('link', { name: titleOf(`${K}/F00/T02`) })).toHaveAttribute('href', `/decisions#${encodeURIComponent(`${K}/F00/T02`)}`);
  await expect(stopped).toHaveAttribute('data-id', `${K}/F01/T00`);
  await expect(stopped.locator('[data-cell="need"]')).toHaveText('处置');
  await expect(stopped.locator('[data-cell="why"]')).toHaveText('停下了，在等：负责人决定');
  // Of the questions that nobody waits for, only how many there are.
  await expect(asks.locator('[data-cell="rest"]')).toHaveText(`不急的题 ${2 + bundleAsks(['krepi', 'kalyx']).length}`);

  // One opens in its place, and shuts the one before it.
  const detail = page.getByTestId('todo-detail');
  await expect(detail).toHaveCount(0);
  await merge.getByRole('button', { name: /^展开/ }).press('Enter');
  await expect(merge.getByRole('button', { name: /^收起/ })).toHaveAttribute('aria-expanded', 'true');
  const pull = detail.locator('[data-pull-item="koine#1844"]');
  await expect(pull.getByRole('img')).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项没过：build、vitest');
  await expect(pull.locator('[data-square]')).toHaveCount(9);
  await expect(pull.locator('[data-cell="head"]')).toHaveText('a1b2c3d4e');
  await expect(pull.locator('[data-cell="lines"]')).toHaveText('+120 −8，6 个文件');
  await expect(pull.locator('[data-cell="review"]')).toContainText('第 2 批 · 审查过了');
  await expect(detail.locator('[data-part="basis"]').getByTestId('source-mark').first()).toHaveText(`台账#${seqOf('batch.phase', `${K}/F00/T02`)}`);
  // A phone holds too little yet to say what has to hold, and says so.
  if (isMobile) await expect(detail.locator('[data-part="conditions"]')).toContainText('这里只载了一部分数据');
  else {
    // Those that do not hold; the others behind a line.
    await expect(detail.locator('[data-condition][data-holds="1"]')).toHaveCount(0);
    await detail.locator('[data-cell="holding"]').click();
    await expect(detail.locator('[data-condition="decisions"]')).toHaveAttribute('data-holds', '1');
  }
  await expect(merge.locator('[data-cell="sign"]')).toBeDisabled();
  await expect(merge.locator('[data-cell="app"]')).toHaveCount(0); // no session is known
  await noSidewaysScroll(page);
  await stopped.getByRole('button', { name: /^展开/ }).press('Enter');
  await expect(detail).toHaveCount(1);
  await expect(stopped.getByTestId('todo-detail')).toContainText('停止条件第 1 条');

  for (const [key, ...numbers] of [['done', '3'], ['total', '3'], ['hands', '3', '0'], ['progress', '3'], ['blocked', '0'], ['todos', '2'], ['unchecked', '0']]) await expect(value(page, key)).toHaveText(numbers);
  await expect(made(page, 'progress')).toHaveText('在走 1 等你 2');
  await expect(made(page, 'todos')).toHaveText(/^最早的一件(?:刚刚|等了 \d+ 分钟)$/);
  const now = page.getByTestId('now'), others = now.locator('[data-cell="others"]');
  await expect(now.getByRole('heading', { level: 2 })).toHaveText('现在在做的3');
  // On a phone those that do not wait for the owner are behind a button.
  await expect(others).toHaveCount(isMobile ? 1 : 0);
  if (isMobile) {
    await expect(cell(page, `${C}/T01`, 'phase')).toHaveCount(0);
    await expect(others).toHaveText('另有 1 个');
    await others.tap();
  }
  await expect(now.locator('[data-row]')).toHaveCount(3);
  await expect(now.locator('[data-row][data-you="1"]')).toHaveCount(2);
  // Each row has its project in sight, the second of one project too.
  for (const id of [`${K}/F00/T02`, `${K}/F01/T00`]) expect((await now.locator(`[data-row="${id}"]`).getByText('krepi', { exact: true }).boundingBox())!.height).toBeGreaterThan(8);
  await expect(page.getByTestId('now-table')).toHaveCount(isMobile ? 0 : 1);
  const approve = now.locator(`[data-row="${K}/F00/T02"]`);
  await expect(cell(page, `${K}/F00/T02`, 'number')).toHaveText('F00/T02');
  await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('第 2 批 · 等你批准');
  await expect(approve.locator('[data-step]')).toHaveAttribute('data-step', '6');
  await expect(cell(page, `${K}/F00/T02`, 'since')).toHaveText(/^这一步 \d+ 分钟$/);
  await expect(cell(page, `${K}/F00/T02`, 'budget')).toHaveText('PR 0/≤4');
  await expect(cell(page, `${K}/F00/T02`, 'ci')).toContainText('build 等 2 项 没过');
  await expect(cell(page, `${K}/F00/T02`, 'ci').getByRole('link')).toHaveText('koine#1844');
  await expect(cell(page, `${K}/F00/T02`, 'waits')).toHaveText(isMobile ? '在等你' : '你'); // the table says 在等谁 above it
  await expect(cell(page, `${K}/F00/T02`, 'next')).toHaveText('你批准后合并');
  await expect(approve.getByRole('link', { name: '去看：F00/T02' })).toHaveAttribute('href', `/decisions#${encodeURIComponent(`${K}/F00/T02`)}`);
  await expect(cell(page, `${K}/F01/T00`, 'next')).toHaveText('等到负责人决定');
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('第 2 批 · 第 1 轮审查');
  await expect(cell(page, `${C}/T01`, 'ci').getByRole('img')).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项在跑');
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText(isMobile ? '在等审查代理' : '审查代理');
  await expect(cell(page, `${C}/T01`, 'next')).toHaveText('审完照意见改');
  await expect(cell(page, `${C}/T01`, 'session')).toHaveText('会话：没有读数'); // the server gave none
  await expect(now.locator('[data-cell="idle"]')).toHaveText(/^没有在做的：/);
  // The milestones are on the pages of the project and the version.
  await expect(page.locator('[data-milestone]')).toHaveCount(0);
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: events.slice(HEAD) } });
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('第 2 批 · 等你批准');
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText(isMobile ? '在等你' : '你');
  await expect(made(page, 'progress')).toHaveText('在走 0 等你 3');
  await expect(value(page, 'todos')).toHaveText('3');
  await expect(asks.locator(`[data-ask="approve"][data-id="${C}/T01"]`)).toContainText('第 2 批审查过了，合并要你批准');
  await expect(stopped.getByTestId('todo-detail')).toBeVisible(); // what is open stays so
  await expect(asks.getByRole('heading', { level: 2 })).toHaveText('待你决定3');
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // Cut off, the page keeps what it read and says from when it is.
  await (await channel.asked(after(HEAD + 1))).abort('connectionreset');
  await expect(asks).toContainText(/已中断，照 .*\d\d:\d\d 的数据/);
  await expect(page.getByRole('heading', { level: 2, name: '合计' }).locator('xpath=..')).toContainText(/已中断，照 .*\d\d:\d\d 的数据/);
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('第 2 批 · 等你批准');
});

/** Two tasks in hand and one that is blocked, none of which waits for the owner; then an event each, and at last a session that begins to ask. */
const QUIET: EventDraft[] = [
  ...closed(`${K}/F00/T00`), ...closed(`${K}/F00/T01`), ...closed(`${C}/T00`), confirm(`${K}/F00/T02`, 'start'),
  ...opened(`${K}/F01/T00`, 1), phase(`${K}/F01/T00`, 1, 'implementing'), ...opened(`${C}/T01`, 2), phase(`${C}/T01`, 2, 'review', 1),
];
interface Figures { going: number; yours: number; blocked: number; done: number }
const STEPS: [event: EventDraft, then: Figures][] = [
  [ev('batch.open', `${K}/F00/T02`, { batch: 2, criteria: [] }), { going: 2, yours: 0, blocked: 1, done: 3 }],
  [phase(`${K}/F00/T02`, 2, 'awaiting-owner'), { going: 1, yours: 1, blocked: 1, done: 3 }],
  [ev('task.stop', `${K}/F01/T00`, { rule: 1, record: 'progress/history/krepi/2026-11-12-stop.md', until: '负责人决定' }), { going: 1, yours: 2, blocked: 0, done: 3 }],
  [confirm(`${K}/F00/T02`, 'close', { result: 'PASS' }), { going: 1, yours: 1, blocked: 0, done: 4 }],
];

test('合计, the rows below it and the board have one count: each event changes them together, and so does a session that begins to ask', async ({ page, isMobile }) => {
  const flow = chain([...QUIET, ...STEPS.map(([e]) => e)].map((d, i) => ({ ...d, at: new Date(START + i * 60_000).toISOString() }))), begun = QUIET.length;
  const at = (asks: boolean) => ({
    ...topic, accounts: accounts.map(a => ({ ...a, read: 'ok' })), questions: [], sessions: [session('Kalyx 0.2 F03/T01', asks ? { status: 'waiting', state: 'blocked', waitingFor: 'input', since: new Date(START).toISOString() } : {})],
  });
  const channel = await openWith(page, '/', {
    events: flow.slice(0, begun), topics: { sessions: at(false) },
    core: served => ({ ...served, ledger: { ...served.ledger!, switched: [...served.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] } }),
  });
  await quiet(page);
  await page.evaluate('window.sameDocument = true');
  const now = page.getByTestId('now'), others = now.getByRole('button', { name: /^另有 \d+ 个$/ });
  /** What waits for the owner is 待你决定 as well: the title, the figure and the number in the bars. */
  const has = async ({ going, yours, blocked, done }: Figures) => {
    for (const [key, n] of [['progress', going + yours], ['blocked', blocked], ['todos', yours], ['done', done], ['total', done]] as const) await expect(value(page, key)).toHaveText(String(n));
    await expect(made(page, 'progress')).toHaveText(`在走 ${going} 等你 ${yours}`);
    await expect(page.getByTestId('asks').getByRole('heading', { level: 2 })).toHaveText(`待你决定${yours}`);
    await expect(page.getByTestId('waiting')).toHaveText(yours > 0 ? [String(yours)] : []);
    await expect(now.getByRole('heading', { level: 2 })).toHaveText(`现在在做的${going + yours}`);
    if ((await others.count()) > 0) await others.tap(); // on a phone; they stay open
    await expect(now.locator('[data-row]')).toHaveCount(going + yours);
    await expect(now.locator('[data-row][data-you="1"]')).toHaveCount(yours);
  };
  /** The same on the board, where the figure leads, and the way back. */
  const onBoard = async ({ going, yours, blocked }: Figures) => {
    await kpi(page, 'progress').click();
    await expect(page).toHaveURL(url => url.pathname === '/board');
    for (const [column, n] of [['active', going], ['yours', yours], ['blocked', blocked]] as const) await expect(page.locator(`[data-count="${column}"] .tabular`)).toHaveText(String(n));
    await page.goBack();
    await expect(now).toBeVisible();
  };

  await has({ going: 2, yours: 0, blocked: 1, done: 3 });
  await expect(page.getByTestId('asks').locator('[data-cell="none"]')).toHaveText('现在没有要你动手的。');
  for (const [i, [event, then]] of STEPS.entries()) {
    await (await channel.asked(after(begun + i))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: flow.slice(begun + i, begun + i + 1) } });
    if (event.type === 'batch.open') await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('第 2 批 · 开了批'); // the task was in hand already: its row alone changes
    await has(then);
    if (event.type === 'task.stop') await onBoard(then);
  }
  await expect(now.locator(`[data-row="${K}/F00/T02"]`)).toHaveCount(0); // it is closed

  const HELD = begun + STEPS.length, asked: Figures = { going: 0, yours: 2, blocked: 0, done: 4 };
  await (await channel.asked(after(HELD))).fulfill({ json: { build: BUILD, mark: mark(2), topics: { sessions: at(true) }, events: [] } });
  await has(asked);
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText(isMobile ? '在等你回答问题' : '你回答问题');
  await onBoard(asked);
  await has(asked);
  // The card of a project has the numbers of the board too, on a phone once it is open.
  if (isMobile) await page.getByRole('button', { name: 'kalyx：展开', exact: true }).tap();
  await expect(page.locator('[data-project-card="kalyx"] [data-cell="counts"]')).toHaveText('完成 1在做 1阻塞 0可开工 0还不能开工 0');
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('version page: its tasks in progress, a dot for each task and the links of its gate; a new event shows without a reload', async ({ page }) => {
  const channel = await follow(page, '/e/krepi@0.1');
  await expect(page.locator('main section[id]').first()).toHaveAttribute('id', 'slots');
  await expect(page.locator('#slots [data-row]')).toHaveCount(2);
  await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('等你批准');
  await expect(cell(page, `${K}/F00/T02`, 'batch')).toHaveText('批 2');
  await expect(cell(page, `${K}/F00/T02`, 'ci')).toHaveText('koine#1844 CI 没过：build 等 2 项');
  await expect(cell(page, `${K}/F00/T02`, 'waits')).toHaveText('在等你');
  // Blocked without a start, so without a row.
  await expect(page.locator(`#slots [data-slot="${K}/F00/T03"]`)).toBeVisible();

  await expect(page.locator('#milestones [data-milestone]')).toHaveCount(2);
  for (const [task, state] of [['F00/T00', 'done'], ['F00/T01', 'done'], ['F00/T02', 'you'], ['F00/T03', 'held'], ['F01/T00', 'you'], ['F01/T01', 'planned']]) {
    await expect(dot(page, `${K}/${task}`)).toHaveAttribute('data-state', state);
  }
  await expect(dot(page, `${K}/F00/T02`)).toHaveAttribute('data-phase', 'awaiting-owner');
  await expect(dot(page, `${K}/F00/T02`)).toHaveText('T02等你批准');
  await expect(page.getByTestId('task-legend')).toContainText('圈内填得越满，离这一批收尾越近');
  /** The number of closed tasks: on the ring, on the tile and in the first milestone. */
  const closedAre = async (n: number) => {
    const all = { name: new RegExp(`已完成 ${n} / 共 6`) };
    await expect(page.locator('main header').getByRole('img', all)).toHaveCount(1);
    await expect(page.locator('[data-kpi="tasks"]').getByRole('img', all)).toBeVisible();
    await expect(page.locator(`[data-milestone="${K}/F00"]`).getByRole('img', { name: new RegExp(`已完成 ${n} / 共 4`) })).toBeVisible();
  };
  await closedAre(2);
  await expect(page.locator('[data-kpi="slots"]')).toContainText('阻塞 2');

  // The gate links and does not judge.
  const gate = page.getByTestId('gate');
  await gate.scrollIntoViewIfNeeded();
  await expect(gate.locator('[data-gate-item]')).toHaveCount(3);
  await expect(page.locator('#gate')).toContainText('只列链接；是否满足，过门时写进记录');
  await expect(gate).not.toContainText('满足');
  const item = (n: number) => gate.locator(`[data-gate-item="${n}"]`);
  await expect(item(1)).toContainText('点名 3 个任务，已关闭 2 个');
  await expect(item(2)).toContainText('点名 1 个里程碑');
  await expect(item(3)).toContainText('没有点名任务，见计划原文');
  for (const n of [1, 2]) await item(n).locator('summary').press('Enter');
  const plan = core().entities.find((e): e is Doc => e.kind === 'doc' && e.id === 'plans/krepi-0.1.md')!;
  const text = read<Record<string, string>>(`public/data/docs/${plan.contentShard}.json`)[plan.id].split('\n');
  for (const [n, begins] of [[1, '1. **可重复的检查。**'], [2, '2. `krepi/0.1/F01` 关闭'], [3, '3. 标签由负责人授权才打']] as const) {
    await expect(item(n).getByRole('link', { name: '计划原文' })).toHaveAttribute('href', `/e/${plan.id}?lines=${text.findIndex(l => l.startsWith(begins)) + 1}`);
  }
  const named = item(1).locator(`[data-named="${K}/F00/T01"]`);
  await expect(named.getByRole('link', { name: titleOf(`${K}/F00/T01`) })).toHaveAttribute('href', `/e/${K}/F00/T01`);
  await expect(named.getByRole('link', { name: '关闭记录' })).toHaveAttribute('href', '/e/progress/history/krepi/2026-11-05-f00-t01-close.md');
  await expect(item(1).getByRole('link', { name: '关闭记录' })).toHaveCount(1);
  await expect(item(2).locator(`[data-named="${K}/F01"] a`)).toHaveAttribute('href', `/e/${K}/F01`);
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  const more = stored(...opened(`${K}/F01/T01`, 1), phase(`${K}/F01/T01`, 1, 'review', 1), confirm(`${K}/F00/T02`, 'close', { result: 'PASS' })).slice(HEAD);
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: more } });
  await expect(dot(page, `${K}/F01/T01`)).toHaveAttribute('data-state', 'going');
  await expect(dot(page, `${K}/F01/T01`)).toHaveAttribute('data-phase', 'review');
  await expect(dot(page, `${K}/F01/T01`)).toHaveText('T01第 1 轮审查');
  await expect(cell(page, `${K}/F01/T01`, 'phase')).toHaveText('第 1 轮审查');
  await expect(dot(page, `${K}/F00/T02`)).toHaveAttribute('data-state', 'done');
  await expect(page.locator(`[data-row="${K}/F00/T02"]`)).toHaveCount(0);
  await closedAre(3);
  await expect(item(1)).toContainText('点名 3 个任务，已关闭 3 个');
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('project page: its tasks in progress and pull requests first, then the milestones; a new event shows without a reload', async ({ page }) => {
  const channel = await follow(page, '/e/kalyx');
  await expect(page.locator('main section[id]').first()).toHaveAttribute('id', 'slots');
  await expect(page.locator('#slots [data-row]')).toHaveCount(1);
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('第 1 轮审查');
  await expect(cell(page, `${C}/T01`, 'ci')).toHaveText('koine#1845 CI 在跑 7/9');
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText('在等审查代理');
  await expect(page.locator('#slots').getByTestId('rest-pulls')).toContainText('koine#1846 CI 通过');
  await expect(page.locator('[data-milestone]')).toHaveCount(1);
  await expect(dot(page, `${C}/T00`)).toHaveAttribute('data-state', 'done');
  await expect(dot(page, `${C}/T01`)).toHaveAttribute('data-phase', 'review');
  await expect(page.locator('[data-kpi="current"]')).toContainText('1/2');
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: events.slice(HEAD) } });
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('等你批准');
  await expect(dot(page, `${C}/T01`)).toHaveAttribute('data-state', 'you');
  await expect(dot(page, `${C}/T01`)).toHaveAttribute('data-phase', 'awaiting-owner');
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // Cut off, it says from when it is beside the rows.
  await (await channel.asked(after(HEAD + 1))).abort('connectionreset');
  await expect(page.locator('#slots h2')).toContainText(/已中断，照 .*\d\d:\d\d 的数据/);
});

for (const theme of ['light', 'dark']) {
  for (const [name, path] of [['version', '/e/krepi@0.1'], ['project', '/e/krepi']]) {
    test(`the ${name} page renders (${theme})`, async ({ page }) => {
      await follow(page, `${path}?theme=${theme}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      if (name === 'version') {
        await page.getByTestId('gate').scrollIntoViewIfNeeded();
        await page.locator('[data-gate-item="1"] summary').press('Enter');
        await page.evaluate('window.scrollTo(0, 0)');
      }
      await noSidewaysScroll(page);
      const project = test.info().project;
      await page.screenshot({ path: `${project.outputDir}/screens/board-${name}-${project.name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    });
  }
}

for (const theme of ['light', 'dark']) {
  test(`the board renders, what waits for the owner on the first screen (${theme})`, async ({ page, viewport }) => {
    const errors: string[] = [];
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', e => errors.push(e.message));
    await follow(page, `/?theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const heading = await page.getByTestId('asks').getByRole('heading', { level: 2 }).boundingBox();
    expect(heading!.y + heading!.height).toBeLessThan(viewport!.height);
    // Dark on yellow in both themes.
    await expect(page.getByTestId('waiting')).toHaveCSS('background-color', 'rgb(250, 178, 25)');
    await expect(page.getByTestId('waiting')).toHaveCSS('color', 'rgb(11, 11, 11)');
    await noSidewaysScroll(page);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/board-${name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}

test('the rest of the overview: freshness, a card per active project, stages and registers', async ({ page }) => {
  await follow(page);
  await rest(page);
  const fresh = page.getByTestId('freshness');
  await expect(fresh).toContainText('数据包');
  await fresh.getByRole('button', { name: /个仓库的提交$/ }).click();
  await expect(page.locator('a[href*="/commit/"]').first()).toHaveText(/^[0-9a-f]{7}$/);
  await page.keyboard.press('Escape');
  configureProjects(core().ids?.founded); // which projects are active, as the site takes them from the bundle
  const active = core().entities.filter(e => e.kind === 'project' && ACTIVE_PROJECTS.includes(e.id));
  expect(active.length).toBeGreaterThan(0);
  await expect(page.locator('[data-project-card]')).toHaveCount(active.length);
  await expect(page.locator('[data-stage]')).toHaveCount(core().entities.filter(e => e.kind === 'stage').length);
  await expect(page.locator('[data-kpi]')).toHaveCount(8);
  await expect(page.getByTestId('to-decisions')).toHaveAttribute('href', '/decisions/list');
  await expect(page.getByTestId('prs')).toBeVisible();
});

test('a project that is not switched: its tasks as the bundle has them', async ({ page, isMobile }) => {
  await follow(page, '/', topics(), []);
  await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('看不到阶段');
  await expect(page.locator(`[data-row="${K}/F00/T02"] [data-step]`)).toHaveCount(0);
  await expect(cell(page, `${K}/F00/T02`, 'next')).toHaveText(isMobile ? [] : ['']); // nor what comes next
  // What of it can begin the ledger alone tells.
  if (isMobile) await page.getByRole('button', { name: 'krepi：展开', exact: true }).tap();
  await expect(page.locator('[data-project-card="krepi"] [data-cell="counts"]')).toHaveText('完成 2在做 1阻塞 0');
  await expect(made(page, 'progress')).toHaveText('在走 2 等你 0');
  // Nor has its page a phase.
  await page.locator('[data-project-card="krepi"] a[href="/e/krepi"]').first().click();
  const going = page.locator('#slots');
  await expect(going.getByRole('heading')).toContainText('进行中');
  await expect(going.getByTestId('unswitched')).toContainText('还没有接入台账，看不到阶段。');
  await expect(going.locator(`[data-slot="${K}/F00/T02"]`)).toBeVisible();
  await page.locator('#current').getByRole('link', { name: '版本页' }).click();
  await expect(page.locator('main h1')).toHaveText('krepi 0.1');
  await expect(going.getByTestId('unswitched')).toContainText('还没有接入台账，看不到阶段。');
  await expect(page.locator('[data-kpi="slots"]')).toContainText('进行中');
});

test('without the pull requests and before the Mac\'s first contact it says so, and nothing reads as passed', async ({ page }) => {
  await follow(page, '/', { github: { state: 'empty' }, mac: { state: 'unknown', since: new Date().toISOString() } });
  const alerts = page.getByTestId('alerts');
  await expect(alerts).toContainText('还不知道 Mac 在不在线 · PR 与 CI 还没有接上');
  await expect(alerts.locator('[data-alert="ci"]')).toHaveCount(0);
  await expect(cell(page, `${K}/F00/T02`, 'ci')).toHaveText('PR：没有读数');
  // Nor are the sessions read, which may wait for the owner too.
  await expect(page.getByTestId('asks').locator('[data-cell="unread"]')).toContainText('会话在 App 里等你的可能不全');
  await expect(page.getByTestId('overview')).not.toContainText('CI 通过');
});

test('a server without the live channel: the bundle\'s open decisions and its slots', async ({ page }) => {
  await page.route(url => url.pathname.endsWith('/api/live'), route => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.goto('/');
  await quiet(page);
  // Whether the bundle itself has an export that lags is not this case's matter.
  await expect(page.getByTestId('overview')).toContainText('还不知道 Mac 在不在线 · 还没有读到台账 · PR 与 CI 还没有接上');
  await expect(page.getByTestId('asks')).toContainText('读不到台账，只列数据包里还开着的决定');
  // How many wait for the owner to act is not known, which is not to say that there are none.
  await expect(page.getByTestId('asks').getByRole('heading', { level: 2 })).toHaveText('待你决定');
  await expect(page.getByTestId('asks')).not.toContainText('现在没有要你动手的');
  await expect(page.getByTestId('waiting')).toHaveCount(0);
  await expect(page.locator('[data-ask]')).toHaveCount(Math.min(bundleAsks([]).filter(holds).length, 3));
  const later = bundleAsks([]).filter(d => !holds(d)).length;
  if (later > 0) await expect(page.locator('[data-cell="rest"]')).toHaveText(`不急的题 ${later}`);
  // The tasks in hand as the bundle has them; the figures it cannot give are left out, and not 0.
  await expect(page.getByTestId('now')).toContainText('读不到台账，下面照数据包里的状态，看不到阶段');
  await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('看不到阶段');
  await expect(made(page, 'progress')).toHaveText('在走 2');
  for (const key of ['hands', 'todos', 'unchecked']) await expect(kpi(page, key)).toHaveCount(0);

  await page.goto('/decisions');
  await expect(page.getByTestId('needs')).toBeAttached();
  await expect(page.locator('[data-need-count]').filter({ hasText: / 0$/ })).toHaveCount(0);
  await expect(page.getByTestId('asks').getByRole('heading', { level: 2 })).toHaveText('现在等你的');
});

test('on a past day nothing is live', async ({ page }) => {
  await follow(page, '/?asof=2026-11-11');
  await expect(page.locator('[data-project-card]').first()).toBeVisible();
  for (const block of ['alerts', 'asks', 'now', 'waiting']) await expect(page.getByTestId(block)).toHaveCount(0);
  await expect(page.getByTestId('only-now')).toContainText('只有现在的情况');
  await expect(page.getByTestId('only-now').getByRole('link')).toHaveAttribute('href', '/decisions/list?st=open');
  await expect(page.locator('[data-kpi]')).toHaveCount(5);
  // Nor has 待你决定, which says so and leads to the decisions as they were that day.
  await page.goto('/decisions?asof=2026-11-11');
  await expect(page.getByTestId('todo-past')).toContainText('这里只有现在的情况');
  await expect(page.getByTestId('asks')).toHaveCount(0);
  await expect(page.getByTestId('to-list')).toHaveAttribute('href', '/decisions/list?asof=2026-11-11');
});
