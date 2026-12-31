// 进度 and 下一步 on a task's page, at both sizes: how far a batch is, whom it waits for, and what can be done next, from a
// ledger over the tasks of the bundle, and above them its road from start to close and the session that works on it; a new
// event shows without a reload; what the page says when a source is missing, and
// when it stays as the bundle has it. The case answers GET /api/live (./channel.ts). The bundle is served with krepi 0.1
// switched to the ledger too, and with what the records of its two tasks write of batches, which the fixture's do not. The
// rules are tested in tests/ledger/advance.test.ts and tests/site/{task-board,route}.test.ts.
// Screenshots: <output folder>/screens/task-live-<size>-<theme>.png, and task-live-next-… of a task that can go on.

import type { Page } from '@playwright/test';
import type { Core, Entity, HistoryRecord } from '../shared/model.ts';
import { RECENT } from '../src/data/live.ts';
import { accounts, session, topic } from '../tests/fixtures/sessions/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith, type Served } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const FLYING = 'krepi/0.1/F00/T02', NEXT = 'kalyx/0.2/F03/T01';
const pathOf = (task: string, name: string) => `progress/history/${task.split('/')[0]}/2026-11-12-${task.split('/').slice(2).join('-').toLowerCase()}-${name}.md`;

const isRecord = (e: Entity): e is HistoryRecord => e.kind === 'record' && 'recordKind' in e;

function served(core: Core): Core {
  const like = core.entities.filter(isRecord).find(r => r.recordKind === 'start')!;
  const record = (name: string, more: Partial<HistoryRecord>): HistoryRecord => ({ ...like, id: pathOf(FLYING, name), path: pathOf(FLYING, name), title: name, task: FLYING, tasks: [FLYING], ...more });
  const planned = { batchPlan: { 1: [], 2: ['D1', 'D2'] }, reviewLimits: { 2: 2 }, budgetUsed: 1 };
  return {
    ...core,
    ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] },
    entities: [
      ...core.entities.map(e => (isRecord(e) && e.task === NEXT ? { ...e, ...planned } : e.id === FLYING ? { ...e, records: ['start', 'batch1'].map(n => pathOf(FLYING, n)) } as Entity : e)),
      record('start', { recordKind: 'start', day: '2026-11-06', addedAt: '2026-11-06T09:00:00-08:00', batchPlan: { 1: ['D1'], 2: ['D2', 'D3'], 3: [] }, reviewLimits: { 1: 3, 2: 3 } }),
      record('batch1', { recordKind: 'batch', day: '2026-11-08', addedAt: '2026-11-08T09:00:00-08:00', batch: 1, checked: ['D1'], budgetUsed: 1 }),
    ],
  };
}

const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: subject.split('/')[0], subject, payload });
const claim = (verb: string, task: string, kind: string, name: string, values: Record<string, unknown> = {}, more: Record<string, unknown> = {}) =>
  ev(`claim.${verb}`, task, { claim: kind, record: pathOf(task, name), values, ...more });
const confirm = (task: string, kind: string, name: string, values?: Record<string, unknown>) => claim('confirm', task, kind, name, values, { commit: 'c'.repeat(40) });
const closed = (task: string, criteria: string[]) => [
  confirm(task, 'start', 'start'), confirm(task, 'checked', 'close', { criteria_checked: criteria }), confirm(task, 'close', 'close', { result: 'PASS' }),
];
const open = (task: string, batch: number, criteria: string[], reviewers = 1) => ev('batch.open', task, { batch, criteria, agents: { writers: 1, reviewers, verifiers: 1 } });
const phase = (batch: number, name: string, more: Record<string, unknown> = {}) => ev('batch.phase', FLYING, { batch, phase: name, ...more });

const DRAFTS: EventDraft[] = [
  ...closed('krepi/0.1/F00/T00', ['D1', 'D2', 'D3']), ...closed('krepi/0.1/F00/T01', ['D1', 'D2']), ...closed('kalyx/0.2/F03/T00', ['D1', 'D2']),
  confirm(NEXT, 'start', 'start'), open(NEXT, 1, [], 2),
  confirm(FLYING, 'start', 'start'), open(FLYING, 1, ['D1']), confirm(FLYING, 'checked', 'batch1', { criteria_checked: ['D1'] }),
  open(FLYING, 2, ['D2', 'D3']), phase(2, 'implementing'), phase(2, 'review', { round: 1, edge: 'out' }), phase(2, 'review', { round: 1, edge: 'back' }), phase(2, 'fixing'),
  claim('reject', FLYING, 'checked', 'batch2', { criteria_checked: ['D2'] }, { reason: '记录中 D2 未勾' }),
  claim('propose', FLYING, 'checked', 'batch2', { criteria_checked: ['D3'] }),
  ev('notice.send', FLYING, { to: ['kalyx', 'kosmo'], about: 'koine#1844', kind: 'shared-page' }),
  phase(2, 'review', { round: 2, edge: 'out' }),
];
/** Then this one comes. */
const LATER = phase(2, 'awaiting-owner');
const timed = (drafts: EventDraft[]) => chain(drafts.map((d, i) => ({ ...d, at: new Date(Date.now() - (drafts.length + 5 - i) * 60_000).toISOString() })));
const all = timed([...DRAFTS, LATER]);
const HEAD = DRAFTS.length;
const events = all.slice(0, HEAD);

const github = {
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [],
  pulls: [{ repo: 'casxi-lab/koine', number: 1844, state: 'open', branch: 'docs/krepi-0.1-f00-t02-batch2', checks: { total: 9, running: 0, failed: ['build', 'vitest'], failures: 2, cancelled: 0 } }],
};

/** The page of a task once it has read the ledger. */
async function follow(page: Page, task: string, query = '', more: Partial<Served> = {}) {
  const channel = await openWith(page, `/e/${task}${query}`, { events, topics: { github }, core: served, ...more });
  await quiet(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  return channel;
}
const parts = (page: Page) => ({ progress: page.getByTestId('task-progress'), next: page.getByTestId('task-advance') });

/** The page of a task as the bundle has it: the status page's 下一步 item, and none of the two blocks. */
async function asBefore(page: Page) {
  await expect(page.locator('main header').first()).toContainText('完成剩余判据');
  await expect(page.locator('main #batches')).toContainText('下一步');
  for (const block of Object.values(parts(page))) await expect(block).toHaveCount(0);
}

/** Each stop of the road of a task, with where it stands. */
const road = (page: Page) => page.getByTestId('task-route').locator('li').evaluateAll(stops => stops.map(s => `${s.getAttribute('data-stop')} ${s.getAttribute('data-state')}`));

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a batch in flight: how far it is, whom it waits for and why nothing can be done; a new event shows without a reload', async ({ page, isMobile, viewport }) => {
  const channel = await follow(page, FLYING);
  const { progress, next } = parts(page);

  await expect(progress.locator('[data-cell="batch"]')).toHaveText('第 2 批，共 3 批');
  await expect(progress.locator('[data-cell="state"]')).toContainText('第 2 轮审查');
  await expect(progress.locator('[data-cell="waits"]')).toHaveText('在等审查代理');
  const node = (name: string) => progress.locator(`[data-phase="${name}"]`);
  await expect(progress.locator('[data-phase]')).toHaveCount(8);
  for (const name of ['opened', 'implementing']) await expect(node(name)).toHaveAttribute('data-state', 'done');
  await expect(node('review')).toHaveAttribute('data-state', 'now');
  for (const name of ['fixing', 'verifying', 'awaiting-owner', 'ready', 'recording']) await expect(node(name)).toHaveAttribute('data-state', 'ahead');
  await expect(node('fixing')).toContainText('第 1 轮时');
  await expect(progress.locator('[data-cell="review"]')).toHaveText('审查：第 2 轮 / 至多 3 轮，审查在跑');
  await expect(progress.locator('[data-cell="notice"]')).toContainText('koine#1844 已告知 0/2');
  await expect(progress.locator('[data-cell="pulls"]')).toContainText('koine#1844 CI 没过：build 等 2 项');
  await expect(progress.locator('[data-criterion="D2"]')).toContainText('记录中 D2 未勾');
  for (const [key, state] of [['D2', 'rejected'], ['D3', 'pending']]) await expect(progress.locator(`[data-criterion="${key}"]`)).toHaveAttribute('data-state', state);

  await expect(next).toHaveAttribute('data-step', 'in-flight');
  await expect(next).toHaveAttribute('data-can', '0');
  await expect(next.locator('[data-cell="text"]')).toHaveText('等第 2 批做完：第 2 轮审查，在等审查代理');
  await expect(next.getByRole('button')).toHaveText('推进');
  await expect(next.getByRole('button')).toBeDisabled();
  await expect(next).toContainText('第 2 批还没有做完');
  await expect(next).toContainText('可以推进的时候，这里给出发给会话的全文');
  // What comes next is on the first screen, on a phone in one line above the two blocks.
  const said = isMobile ? page.getByTestId('task-next-line') : next.locator('[data-cell="text"]');
  await expect(said).toBeVisible();
  const box = await said.boundingBox();
  expect(box!.y + box!.height).toBeLessThan(viewport!.height);

  // The criteria section counts what the ledger counts, and the page has one next step.
  const criteria = page.locator('main #criteria');
  await expect(criteria.getByTestId('criteria-count')).toHaveText('1/3');
  await expect(criteria.locator('#criterion-D2').getByTestId('criterion-reason')).toContainText('记录中 D2 未勾');
  await criteria.getByRole('radio', { name: '待证 1' }).click();
  await expect(page).toHaveURL(/crit=pending/);
  await expect(criteria.locator('ol[data-list="criteria"] > li')).toHaveCount(1);
  await expect(page.locator('main header').first()).not.toContainText('完成剩余判据');
  await expect(page.locator('main #batches')).not.toContainText('下一步');
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: all.slice(HEAD) } });
  await expect(node('awaiting-owner')).toHaveAttribute('data-state', 'now');
  await expect(node('verifying')).toHaveAttribute('data-state', 'skipped');
  await expect(progress.locator('[data-cell="waits"]')).toHaveText('在等你');
  await expect(next.locator('[data-cell="text"]')).toHaveText('等第 2 批做完：等你批准');
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // Cut off, the page keeps what it read and says from when it is.
  await (await channel.asked(after(HEAD + 1))).abort('connectionreset');
  await expect(progress.getByTestId('task-live-note')).toHaveText(/^已中断，照 .*\d\d:\d\d 的数据$/);
  await expect(node('awaiting-owner')).toHaveAttribute('data-state', 'now');
});

test('the whole road from start to close with where it is, and the session that works on it as it changes', async ({ page }) => {
  const at = (more: Parameters<typeof session>[1]) => ({ ...topic, accounts: accounts.map(a => ({ ...a, read: 'ok', short: a.name === '账号 1' ? 'alpha' : null })), questions: [], sessions: [session('Krepi 0.1 F00/T02', { link: 'session_01krepi', ...more })] });
  const minutes = (n: number) => new Date(Date.now() - n * 60_000).toISOString().replace(/\.\d+/, '');
  const channel = await follow(page, FLYING, '', { topics: { github, sessions: at({ since: minutes(12) }) } });
  const stops = page.getByTestId('task-route'), line = page.locator('main header').first().locator('[data-cell="session"]');
  await expect.poll(() => road(page)).toEqual(['start done', '1 done', '2 now', '3 ahead', 'close ahead']);
  await expect(stops.locator('[data-stop="start"]')).toHaveText(/^开工做过了，11-06$/);
  await expect(stops.locator('[data-stop="1"]').getByRole('link')).toHaveAttribute('href', `/e/${pathOf(FLYING, 'batch1')}`);
  await expect(stops.locator('[data-stop="2"]')).toHaveText('批 2现在在这里，第 2 轮审查');
  await expect(stops.locator('[data-stop="2"]')).toHaveAttribute('aria-current', 'step');
  await expect(line).toHaveText(/^会话 Krepi 0\.1 F00\/T02 · Claude Code 1 · alpha · 忙 1\d 分钟$/);
  await expect(line.getByRole('link')).toHaveAttribute('href', 'https://claude.ai/code/session_01krepi');
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(2), topics: { sessions: at({ status: 'waiting', state: 'blocked', waitingFor: 'input', since: minutes(3) }) }, events: all.slice(HEAD) } });
  await expect(stops.locator('[data-stop="2"]')).toHaveText('批 2现在在这里，等你批准');
  await expect(line).toHaveText(/alpha · 等输入 \d+ 分钟$/);
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('what is older than the last events is said not to be read: the reason of a rejection, and the notices of the batch', async ({ page }) => {
  const others = Array.from({ length: RECENT }, () => ev('slots.set', 'krepi', { slots: 3, decision: 'OD-K01', date: '2026-11-12', stage: '0.1' }));
  await follow(page, FLYING, '', { events: timed([...DRAFTS, ...others]) });
  const { progress } = parts(page);
  await expect(progress.locator('[data-criterion="D2"]')).toHaveAttribute('data-state', 'rejected');
  await expect(progress.locator('[data-criterion="D2"]')).toContainText('驳回的原因没有读到');
  await expect(page.locator('main #criterion-D2').getByTestId('criterion-reason')).toHaveText('驳回的原因没有读到');
  // That on the task's open pull request is there without its event.
  await expect(progress.locator('[data-cell="notice"]')).toContainText('koine#1844 已告知 0/2');
  await expect(progress.locator('[data-cell="notices-cut"]')).toHaveText('更早的共享页面告知没有读到');
  await expect(progress.locator('[data-phase="opened"]')).toHaveAttribute('data-state', 'unknown');
});

test('one event that says both which criteria a batch has and how they stand is named once', async ({ page }) => {
  // The record of batch 1 is merged and not in the bundle yet: the criteria of batch 2 are those it was opened with, its last event.
  const until = DRAFTS.findIndex(d => d.type === 'batch.open' && d.payload.batch === 2) + 1;
  const core = (c: Core): Core => {
    const all = served(c), batch1 = pathOf(FLYING, 'batch1');
    return { ...all, entities: all.entities.filter(e => e.id !== batch1).map(e => (e.id === FLYING ? { ...e, records: [pathOf(FLYING, 'start')] } as Entity : e)) };
  };
  await follow(page, FLYING, '', { events: timed(DRAFTS.slice(0, until)), core });
  const criteria = parts(page).progress.locator('div', { has: page.getByRole('heading', { name: '本批判据', exact: true }) }).last();
  await expect(criteria).toBeVisible();
  await expect(parts(page).progress).toContainText('照开批时写的：');
  await expect(criteria.getByTestId('source-mark')).toHaveText([`台账#${until}`]);
});

test('a task that can go on: the next batch, its agents, each condition with its source, and the full text', async ({ page }) => {
  await follow(page, NEXT);
  const { next } = parts(page);
  await expect(next).toHaveAttribute('data-step', 'open-batch');
  await expect(next).toHaveAttribute('data-can', '1');
  await expect(next.locator('[data-cell="text"]')).toHaveText('开第 2 批：D1、D2');
  await expect(next.locator('[data-cell="crew"]')).toContainText('写作 1 名（强）、复核 2 名（强）、核对 1 名（中）');
  await expect(next.locator('[data-cell="crew"]')).toContainText('人数：照上一批');

  const conditions = next.locator('[data-condition]');
  await expect(conditions).toHaveCount(8);
  for (const c of await conditions.all()) {
    await expect(c).toHaveAttribute('data-holds', '1');
    await expect(c.getByTestId('source-mark')).toHaveText(/^(?:台账#\d+|\S+@[0-9a-f]{7})$/);
  }
  await expect(next.locator('[data-condition="budget"]')).toContainText('≤2 PR，用了 1');

  const brief = next.locator('[data-cell="brief"]');
  const short = await brief.boundingBox();
  await brief.getByRole('button', { name: '展开' }).press('Enter');
  await expect(brief.getByRole('button', { name: '收起' })).toHaveAttribute('aria-expanded', 'true');
  expect((await brief.boundingBox())!.height).toBeGreaterThan(short!.height * 2);
  await expect(brief).toContainText('- D1：混合运算表');
  await expect(brief).toContainText('- 审查：这一批至多 2 轮。');

  await expect(next.getByRole('button', { name: '开第 2 批' })).toBeDisabled();
  await expect(next).toContainText('签名还没有上线，现在点不了');
  await noSidewaysScroll(page);
});

test('DD-598: where the site takes commands, what can be done is signed here, and while it takes none says why', async ({ page }) => {
  await follow(page, NEXT, '', { topics: { github, commands: { open: false, why: 'silent', waiting: 0, recent: [] } } });
  const { next } = parts(page);
  await expect(next).not.toContainText('还没有上线');
  await expect(next.locator('[data-cell="says"]')).toHaveText('签完由你交给会话');
  await next.getByRole('button', { name: '开第 2 批' }).click();
  await expect(page.getByRole('dialog')).toContainText('Mac 没有来取命令');
  await page.keyboard.press('Escape');
  // What cannot be done says why, there as elsewhere.
  await follow(page, FLYING, '', { topics: { github, commands: { open: true, waiting: 0, recent: [] } } });
  await expect(next.getByTestId('next-acts')).toHaveCount(0);
});

test('a closed task has one line and no progress', async ({ page }) => {
  await follow(page, 'krepi/0.1/F00/T01');
  const { progress, next } = parts(page);
  await expect(next.locator('[data-cell="text"]')).toHaveText('已关闭，没有下一步');
  await expect(next.getByRole('button')).toHaveCount(0);
  await expect(progress).toHaveCount(0);
  await expect.poll(() => road(page)).toEqual(['start done', '1 done', 'close done']);
  await expect(page.locator('main header [data-cell="session"]')).toHaveCount(0);
});

test('without the pull requests it says so, and nothing reads as passed', async ({ page }) => {
  await follow(page, FLYING, '', { topics: { github: { state: 'empty' } } });
  const { progress } = parts(page);
  await expect(progress.locator('[data-cell="pulls"]')).toHaveText('PR 与 CI 还没有接上');
  await expect(progress).not.toContainText('CI 通过');
});

test('DD-608: a pull request of another repository is the task\'s by the session that opened it; before that is known the page names those of the project that belong to no task', async ({ page }) => {
  const checks = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
  const component = (number: number, branch: string) => ({ repo: 'casxi-lab/krepi', number, state: 'open', branch, checks });
  const of = (...pulls: unknown[]) => ({ ...github, repos: [...github.repos, { repo: 'casxi-lab/krepi', checks: true }], pulls });
  const by = (pulls?: string[]) => ({ ...topic, questions: [], sessions: [session('Krepi 0.1 F00/T02', pulls ? { pulls } : {})] });
  const channel = await follow(page, FLYING, '', { topics: { github: of(component(189, 'feat/system-call-table'), component(190, 'work/ci-shards')), sessions: by() } });
  const { progress } = parts(page), pulls = progress.locator('[data-cell="pulls"]'), loose = progress.locator('[data-cell="loose-pulls"]');
  await expect(pulls).toHaveText('没找到对应的 PR');
  await expect(loose).toContainText('krepi 还有 2 个开着的 PR 没有对上任务');
  await expect(loose.getByRole('link', { name: 'krepi#189' })).toHaveAttribute('href', 'https://github.com/casxi-lab/krepi/pull/189');
  await expect(loose.getByRole('link', { name: '2 个开着的 PR' })).toHaveAttribute('href', '/prs?p=krepi');
  await expect(loose.locator('li')).toHaveText(['krepi#189 CI 通过', 'krepi#190 CI 通过']);
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(2), topics: { sessions: by(['krepi#189']) }, events: [] } });
  await expect(pulls).toHaveText('krepi#189 CI 通过');
  await expect(loose).toHaveCount(0);
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('a server without the live channel: the page as the bundle has it', async ({ page }) => {
  await page.route(url => url.pathname.endsWith('/api/live'), route => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.goto(`/e/${NEXT}`);
  await quiet(page);
  await asBefore(page);
});

test('a project that is not switched: the page as the bundle has it', async ({ page }) => {
  await follow(page, FLYING, '', { core: c => c });
  await asBefore(page);
});

test('on a past day nothing is live', async ({ page }) => {
  await follow(page, FLYING, '?asof=2026-11-11');
  await expect(page.getByTestId('task-asof-note')).toBeVisible();
  for (const block of Object.values(parts(page))) await expect(block).toHaveCount(0);
  // Its road is there, as it was that day, and not who works on it now.
  await expect(page.getByTestId('task-route').locator('[data-stop="1"]')).toHaveAttribute('data-state', 'done');
  await expect(page.locator('main header [data-cell="session"]')).toHaveCount(0);
});

const THEMES = ['light', 'dark'] as const;
const PAGES: [name: string, task: string][] = [
  ['task-live', FLYING],
  ['task-live-next', NEXT],
];
for (const theme of THEMES) {
  for (const [name, task] of PAGES) {
    test(`${name} renders (${theme})`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', m => {
        if (m.type() === 'error') errors.push(m.text());
      });
      page.on('pageerror', e => errors.push(e.message));
      await follow(page, task, `?theme=${theme}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(parts(page).next).toBeVisible();
      await noSidewaysScroll(page);
      const { name: size, outputDir } = test.info().project;
      await page.screenshot({ path: `${outputDir}/screens/${name}-${size}-${theme}.png`, fullPage: true, animations: 'disabled' });
      expect(errors).toEqual([]);
    });
  }
}
