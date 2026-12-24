// The board of the overview (/), at both sizes: what is wrong now, what waits for the owner, and where each task in
// progress stands, from a ledger over the tasks of the bundle; a new event shows without a reload; what the page says when
// a source is missing. The case answers GET /api/live (./channel.ts). The bundle is served with krepi 0.1 switched to the
// ledger too and with the diagnostic of an export that lags. The rules are tested in tests/site/board*.test.ts.
// The project and version pages' cases are added here by batch 2 of koine/0.4/A01/T00.
// Screenshots: <output folder>/screens/board-<size>-<theme>.png.

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ACTIVE_PROJECTS, configureProjects } from '../shared/config.ts';
import { replay } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { Core, OwnerDecision } from '../shared/model.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, Channel, mark } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const read = <T>(file: string) => JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')) as T;
const spec = read<LedgerSpec>('tests/fixtures/ledger/spec.json');
let coreCache: Core | undefined;
const core = () => (coreCache ??= read<Core>('public/data/core.json'));
const titleOf = (id: string) => core().entities.find(e => e.id === id)!.title;
/** The open decisions the bundle has of the projects that are not `switched`. */
const bundleAsks = (switched: string[]) =>
  core().entities.filter((e): e is OwnerDecision => e.kind === 'owner-decision' && e.state === 'open' && e.present && !switched.includes(e.project));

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
const events = chain([...DRAFTS, NEXT].map((d, i) => ({ ...d, at: new Date(Date.now() - (30 - i) * 60_000).toISOString() })));
const HEAD = DRAFTS.length;
/** The seq of the last event of a type about a subject before NEXT. */
const seqOf = (type: string, subject: string) => events.slice(0, HEAD).findLast(e => e.type === type && e.subject === subject)!.seq;

const checks = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
const github = {
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [{ repo: 'casxi-lab/koine', head: 'd'.repeat(40), checks }],
  pulls: [
    { repo: 'casxi-lab/koine', number: 1844, state: 'open', branch: 'docs/krepi-0.1-f00-t02-batch2', checks: { ...checks, failed: ['build', 'vitest'], failures: 2 } },
    { repo: 'casxi-lab/koine', number: 1845, state: 'open', branch: 'docs/kalyx-0.2-f03-t01-batch2', checks: { ...checks, running: 2 } },
    { repo: 'casxi-lab/koine', number: 1846, state: 'open', branch: 'docs/kalyx-0.2-status', checks },
  ],
};
const topics = () => ({
  github, mac: { state: 'offline', last: new Date(Date.now() - 12 * 60_000).toISOString() },
  status: { pusher: { failures: 3, since: '2026-11-12T08:00:00Z', lastError: null, receivedAt: null }, current: null },
});

/** The overview after it has loaded the ledger, and its last events too. `also`: the stage switched beside the bundle's own. */
async function follow(page: Page, path = '/', facts: Record<string, unknown> = topics(), also = [{ project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }]) {
  await page.route('**/data/core.json', async route => {
    const response = await route.fetch();
    const served = (await response.json()) as Core;
    const switched = [...served.ledger!.switched, ...also];
    const lag = { level: 'info', code: 'ledger-export-lag', message: 'the export is reconciled through 00000000' };
    await route.fulfill({ response, json: { ...served, ledger: { ...served.ledger, switched }, diagnostics: [...served.diagnostics.filter(d => d.code !== lag.code), lag] } });
  });
  const channel = new Channel();
  await channel.open(page);
  await page.goto(path);
  const held = events.slice(0, HEAD), last = held[HEAD - 1];
  await (await channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics: facts, seq: HEAD, hash: last.hash, at: last.at, spec, projection: replay(spec, held) } });
  await (await channel.asked(after(0))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: held } });
  await quiet(page);
  return channel;
}
const cell = (page: Page, task: string, name: string) => page.locator(`[data-row="${task}"] [data-cell="${name}"]`);

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('what is wrong, what waits for the owner and where each task stands; a new event shows without a reload', async ({ page }) => {
  const channel = await follow(page);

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
  const count = 4 + bundleAsks(['krepi', 'kalyx']).length;
  await expect(asks.getByRole('heading', { level: 2 })).toHaveText(`待你决定${count}`);
  // What holds up work in progress comes first, then the questions nobody waits for yet.
  await expect(asks.locator('[data-ask]')).toHaveCount(3);
  for (const [i, id] of [`${K}/F00/T02`, `${K}/F01/T00`, 'OD-K05'].entries()) await expect(asks.locator('[data-ask]').nth(i)).toHaveAttribute('data-id', id);
  await expect(asks.locator('[data-id="OD-K05"]')).toContainText('要你回答（不急）');
  await expect(asks.locator('[data-id="OD-K05"]')).toContainText(`台账#${seqOf('decision.open', 'OD-K05')}`);
  await asks.getByRole('button', { name: `另有 ${count - 3} 项` }).press('Enter');
  await expect(asks.locator('[data-ask]')).toHaveCount(count);
  await expect(asks.locator('[data-id="OD-K90"]')).toContainText('首个分片放在哪台机器上？');
  const merge = asks.locator(`[data-ask="approve"][data-id="${K}/F00/T02"]`);
  await expect(merge).toContainText('等你批准合并');
  await expect(merge.getByRole('link', { name: titleOf(`${K}/F00/T02`) })).toHaveAttribute('href', `/e/${K}/F00/T02`);
  await expect(merge.getByTestId('source-mark')).toHaveText(`台账#${seqOf('batch.phase', `${K}/F00/T02`)}`);
  await expect(asks.locator(`[data-ask="stopped"][data-id="${K}/F01/T00"]`)).toContainText('停下了，等你处置');

  await expect(cell(page, `${K}/F00/T02`, 'number')).toHaveText('F00/T02');
  await expect(cell(page, `${K}/F00/T02`, 'phase')).toHaveText('等你批准');
  await expect(cell(page, `${K}/F00/T02`, 'batch')).toHaveText('批 2');
  await expect(cell(page, `${K}/F00/T02`, 'ci')).toHaveText('koine#1844 CI 没过：build 等 2 项');
  await expect(cell(page, `${K}/F00/T02`, 'waits')).toHaveText('在等你');
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('第 1 轮审查');
  await expect(cell(page, `${C}/T01`, 'ci')).toHaveText('koine#1845 CI 在跑 7/9');
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText('在等审查代理');
  await expect(page.locator('[data-project-card="kalyx"]').getByTestId('rest-pulls')).toContainText('koine#1846 CI 通过');
  await noSidewaysScroll(page);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: events.slice(HEAD) } });
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('等你批准');
  await expect(cell(page, `${C}/T01`, 'waits')).toHaveText('在等你');
  await expect(asks.locator(`[data-ask="approve"][data-id="${C}/T01"]`)).toContainText(`台账#${HEAD + 1}`);
  await expect(asks.getByRole('heading', { level: 2 })).toHaveText(`待你决定${count + 1}`);
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // Cut off, the page keeps what it read and says from when it is.
  await (await channel.asked(after(HEAD + 1))).abort('connectionreset');
  await expect(asks).toContainText(/已中断，照 .*\d\d:\d\d 的数据/);
  await expect(cell(page, `${C}/T01`, 'phase')).toHaveText('等你批准');
});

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
    await noSidewaysScroll(page);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/first-${name}-${theme}.png`, animations: 'disabled' });
    await page.screenshot({ path: `${outputDir}/screens/board-${name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}

test('the rest of the overview: freshness, a card per active project, stages and registers', async ({ page }) => {
  await follow(page);
  const fresh = page.getByTestId('freshness');
  await expect(fresh).toContainText('casxi-build');
  await expect(fresh.locator('a[href*="/commit/"]').first()).toHaveText(/^[0-9a-f]{7}$/);
  configureProjects(core().ids?.founded); // which projects are active, as the site takes them from the bundle
  const active = core().entities.filter(e => e.kind === 'project' && ACTIVE_PROJECTS.includes(e.id));
  expect(active.length).toBeGreaterThan(0);
  await expect(page.locator('[data-project-card]')).toHaveCount(active.length);
  await expect(page.locator('[data-stage]')).toHaveCount(core().entities.filter(e => e.kind === 'stage').length);
  await expect(page.locator('[data-kpi]')).toHaveCount(7);
  await expect(page.getByTestId('owner-decisions')).toBeVisible();
  await expect(page.getByTestId('prs')).toBeVisible();
});

test('a project that is not switched: its tasks as the bundle has them, and its pull requests', async ({ page }) => {
  await follow(page, '/', topics(), []);
  const krepi = page.locator('[data-project-card="krepi"]').getByTestId('unswitched');
  await expect(krepi).toContainText('还没有接入台账，看不到阶段。');
  await expect(krepi.locator(`[data-slot="${K}/F00/T02"]`)).toBeVisible();
  await expect(krepi.getByTestId('rest-pulls')).toContainText('koine#1844 CI 没过：build 等 2 项');
  await expect(page.locator('[data-row^="krepi/"]')).toHaveCount(0);
});

test('without the pull requests and before the Mac\'s first contact it says so, and nothing reads as passed', async ({ page }) => {
  await follow(page, '/', { github: { state: 'empty' }, mac: { state: 'unknown', since: new Date().toISOString() } });
  const alerts = page.getByTestId('alerts');
  await expect(alerts).toContainText('还不知道 Mac 在不在线 · PR 与 CI 还没有接上');
  await expect(alerts.locator('[data-alert="ci"]')).toHaveCount(0);
  await expect(cell(page, `${K}/F00/T02`, 'ci')).toHaveText('PR 与 CI 还没有接上');
  await expect(page.getByTestId('overview')).not.toContainText('CI 通过');
});

test('a server without the live channel: the bundle\'s open decisions and its slots', async ({ page }) => {
  await page.route(url => url.pathname.endsWith('/api/live'), route => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.goto('/');
  await quiet(page);
  // Whether the bundle itself has an export that lags is not this case's matter.
  await expect(page.getByTestId('alerts')).toContainText('还不知道 Mac 在不在线 · 还没有读到台账 · PR 与 CI 还没有接上');
  await expect(page.getByTestId('asks')).toContainText('读不到台账，只列数据包里还开着的决定');
  await expect(page.locator('[data-ask]')).toHaveCount(Math.min(bundleAsks([]).length, 3));
  await expect(page.getByTestId('live-rows')).toHaveCount(0);
  await expect(page.locator('[data-project-card] [data-slot]').first()).toBeVisible();
});

test('on a past day nothing is live', async ({ page }) => {
  await follow(page, '/?asof=2026-11-11');
  await expect(page.locator('[data-project-card]').first()).toBeVisible();
  for (const block of ['alerts', 'asks', 'live-rows']) await expect(page.getByTestId(block)).toHaveCount(0);
});
