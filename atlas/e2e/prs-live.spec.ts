// 开着的 PR at the top of /prs, a table on the desktop and a block each on a phone: each with its checks one by one, its review,
// whether it can be merged, what its merge makes effective, whom it waits for and what of its budget is used, from GitHub's side of the live channel and a ledger over the
// tasks of the bundle; a change shows without a reload; those of strangers apart, without a word of theirs; what the page
// says when a source is missing. The case answers GET /api/live (./channel.ts). The rules are tested in
// tests/site/open-pulls.test.ts.
// Screenshots: <output folder>/screens/prs-live-<size>-<theme>.png.

import type { Page } from '@playwright/test';
import type { Core } from '../shared/model.ts';
import { session, topic as sessions } from '../tests/fixtures/sessions/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith, type Served } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const K = 'krepi/0.1/F00/T02', C = 'kalyx/0.2/F03/T01';
const RECORD = 'progress/history/krepi/2026-11-12-f00-t02-batch2.md';
/** The bundle with krepi 0.1 switched to the ledger too. */
const served = (core: Core): Core => ({ ...core, ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] } });

const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: subject.startsWith('KD-') ? 'krepi' : subject.split('/')[0], subject, payload });
const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) => ev('claim.confirm', task, { claim, record: `progress/history/${task.split('/')[0]}/2026-11-12-${claim}.md`, values, commit: 'c'.repeat(40) });
const started = (task: string, batch: number) => [
  confirm(task, 'start'), ev('batch.open', task, { batch, criteria: [] }),
];
const phase = (task: string, batch: number, name: string, round?: number) => ev('batch.phase', task, { batch, phase: name, ...(round ? { round } : {}) });
const DRAFTS: EventDraft[] = [
  // What the two rest on is closed: else they would wait for it.
  ...['kalyx/0.2/F03/T00', 'krepi/0.1/F00/T00', 'krepi/0.1/F00/T01'].flatMap(t => [confirm(t, 'start'), confirm(t, 'close', { result: 'PASS' })]),
  ...started(C, 2), phase(C, 2, 'review', 1), phase(C, 2, 'ready'),
  ...started(K, 2), phase(K, 2, 'review', 1),
  ev('finding.open', 'KD-72', { stage: 'krepi/0.1', date: '2026-11-08', severity: '中', origin: '样例', text: '样例', suggestion: '样例', assignees: [K] }),
  ev('claim.propose', K, { claim: 'checked', record: RECORD, values: { criteria_checked: ['D2', 'D3'] } }),
  ev('claim.propose', 'KD-72', { claim: 'finding', record: RECORD, values: { resolves: ['KD-72'] } }),
];
/** Then this one comes. */
const LATER = phase(K, 2, 'awaiting-owner');
const all = chain([...DRAFTS, LATER].map((d, i) => ({ ...d, at: new Date(Date.now() - (30 - i) * 60_000).toISOString() })));
const HEAD = DRAFTS.length;
const events = all.slice(0, HEAD);

const NAMES = ['changes', 'extractor', 'image', 'vitest 1/4', 'vitest 2/4', 'vitest 3/4', 'vitest 4/4'];
const passed = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
const runs = (first: string) => [...['build', 'e2e-smoke'].map(n => [n, first]), ...NAMES.map(n => [n, 'passed'])];
const pull = (number: number, branch: string, more: Record<string, unknown> = {}) => ({ repo: 'casxi-lab/koine', number, state: 'open', branch, checks: passed, runs: runs('passed'), ...more });
/** What the server never sends of a stranger's; were it there, the page would not show it. */
const LOUD = 'MERGE ME NOW';
const fork = (repo: string, number: number, failed: number) => ({ repo, number, state: 'open', checks: { total: 3, running: 0, failed, cancelled: 0 }, title: LOUD, branch: LOUD, runs: [[LOUD, 'failed']] });
const topic = {
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }, { repo: 'casxi-lab/krepi', checks: false }], mains: [],
  pulls: [
    pull(1844, 'docs/krepi-0.1-f00-t02-batch2', { checks: { ...passed, failed: ['build', 'e2e-smoke'], failures: 2 }, runs: runs('failed') }),
    pull(1845, 'docs/kalyx-0.2-f03-t01-batch2', { review: 'approved' }),
    pull(1846, 'docs/kalyx-0.2-status', { state: 'draft' }),
    pull(14, 'work/ci-shards', { repo: 'casxi-lab/krepi', checks: { ...passed, total: 0 }, runs: [] }),
  ],
  forks: [fork('casxi-lab/koine', 1900, 2), fork('casxi-lab/krepi', 21, 0)],
};
const later = { ...topic, pulls: [pull(1844, 'docs/krepi-0.1-f00-t02-batch2'), ...topic.pulls.slice(1)], forks: [] };

/** The page once it has read the ledger and the topic. */
async function follow(page: Page, query = '', more: Partial<Served> = {}) {
  const channel = await openWith(page, `/prs${query}`, { events, topics: { github: topic }, core: served, ...more });
  await quiet(page);
  await expect(page.locator('main h1').first()).toBeVisible();
  return channel;
}
const section = (page: Page) => page.getByTestId('open-pulls');
const row = (page: Page, label: string) => section(page).locator(`[data-pull-row="${label}"]`);
const runsOf = (page: Page, label: string) => section(page).locator(`[data-pull-runs="${label}"]`);
const cell = (page: Page, label: string, name: string) => row(page, label).locator(`[data-cell="${name}"]`);
async function order(page: Page, labels: string[]) {
  const rows = section(page).locator('[data-pull-row]');
  await expect(rows).toHaveCount(labels.length);
  for (const [i, label] of labels.entries()) await expect(rows.nth(i)).toHaveAttribute('data-pull-row', label);
}

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('each open pull request with its checks, its review and what its merge does; a change shows without a reload', async ({ page, isMobile }) => {
  const channel = await follow(page);
  await expect(section(page).locator('[data-cell="count"]')).toHaveText('4');
  // What is wrong, what can be merged, what cannot be told, the draft.
  await order(page, ['koine#1844', 'koine#1845', 'krepi#14', 'koine#1846']);

  await expect(cell(page, 'koine#1844', 'title').getByRole('link', { name: '公开仓库的 CI 分片' })).toHaveAttribute('href', `/e/${K}`);
  // Whose each is, which the number of one of koine's does not say.
  for (const [label, whose] of [['koine#1844', 'krepiF00/T02'], ['koine#1845', 'kalyxF03/T01'], ['krepi#14', 'krepi'], ['koine#1846', 'kalyx']]) await expect(cell(page, label, 'whose')).toHaveText(whose);
  await expect(section(page).getByTestId('open-pulls-table')).toHaveCount(isMobile ? 0 : 1);
  // The squares of the board: one a check, and the names of those that failed.
  await expect(cell(page, 'koine#1844', 'ci').locator('[data-square]')).toHaveCount(9);
  await expect(cell(page, 'koine#1844', 'ci').getByRole('img')).toHaveAccessibleName('CI，9 项检查：7 项通过，2 项没过：build、e2e-smoke');
  await expect(cell(page, 'koine#1844', 'ci')).toContainText('build 等 2 项 没过');
  await expect(cell(page, 'koine#1844', 'batch')).toHaveText('批 2');
  await expect(cell(page, 'koine#1844', 'review')).toContainText('第 2 批 · 第 1 轮审查');
  await expect(cell(page, 'koine#1844', 'review').getByTestId('source-mark')).toHaveText(/^台账#\d+$/);
  await expect(cell(page, 'koine#1844', 'merge')).toContainText('检查没过');
  await expect(cell(page, 'koine#1844', 'effects')).toContainText('勾选 D2、D3；处置发现 KD-72');
  await expect(cell(page, 'koine#1844', 'effects').getByTestId('source-mark')).toHaveText(`台账#${HEAD}`);
  // Its review goes on too, but the checks come first; the other's are over and so is its review.
  await expect(cell(page, 'koine#1844', 'whom').locator('[data-who]')).toHaveAttribute('data-who', 'ci');
  await expect(cell(page, 'koine#1844', 'waits')).toHaveText(isMobile ? '在等 CI' : 'CI');
  await expect(cell(page, 'koine#1845', 'whom').locator('[data-who]')).toHaveAttribute('data-who', 'session');
  await expect(cell(page, 'koine#1845', 'waits')).toHaveText(isMobile ? '在等会话' : '会话');
  // Without a task nothing says it.
  await expect(cell(page, 'krepi#14', 'waits')).toHaveCount(0);

  await expect(cell(page, 'koine#1845', 'review')).toContainText('第 2 批 · 审查过了（第 1 轮）');
  await expect(cell(page, 'koine#1845', 'review')).toContainText('GitHub 上已批准');
  await expect(cell(page, 'koine#1845', 'merge')).toContainText('可以合并，有没有冲突以 GitHub 为准');
  await expect(cell(page, 'koine#1845', 'effects')).toContainText('没有待生效的');
  await expect(cell(page, 'koine#1846', 'merge')).toContainText('还是草稿');
  await expect(cell(page, 'koine#1846', 'effects')).toContainText('没有对上任务，不知道');
  await expect(cell(page, 'krepi#14', 'title')).toHaveText('work/ci-shards');
  await expect(cell(page, 'krepi#14', 'merge')).toContainText('CI 读不到');
  await expect(cell(page, 'krepi#14', 'effects')).toHaveText(isMobile ? [] : ['']); // it carries no record
  await expect(row(page, 'krepi#14').getByRole('button')).toHaveCount(0);

  // The checks one by one, by the keyboard, those that failed first.
  const button = row(page, 'koine#1844').getByRole('button');
  await expect(button).toHaveAccessibleName(/^koine#1844 的检查/);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.press('Enter');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const checks = runsOf(page, 'koine#1844').locator('[data-run]');
  await expect(checks).toHaveCount(9);
  await expect(checks.nth(0)).toHaveText('build没过');
  await expect(checks.nth(0)).toHaveAttribute('data-state', 'failed');
  await expect(checks.nth(2)).toHaveText('changes通过');
  // In a block a click anywhere in its head opens it too.
  if (isMobile) {
    const label = cell(page, 'koine#1845', 'merge').locator('dt');
    await label.evaluate(el => el.scrollIntoView({ block: 'center' })); // clear of the bar at the bottom
    const box = (await label.boundingBox())!;
    await page.mouse.click(box.x + 2, box.y + 2);
    await expect(runsOf(page, 'koine#1845').locator('[data-run]')).toHaveCount(9);
  }
  await noSidewaysScroll(page);

  const forks = page.getByTestId('fork-pulls');
  await expect(forks.locator('[data-pull]')).toHaveCount(2);
  await expect(forks.locator('[data-pull="koine#1900"]')).toContainText('CI 没过 2 项');
  await expect(forks.locator('[data-pull="krepi#21"]')).toContainText('CI 读不到');
  await expect(page.locator('main')).not.toContainText(LOUD);

  await page.evaluate('window.sameDocument = true');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(2), topics: { github: later }, events: all.slice(HEAD) } });
  await expect(row(page, 'koine#1844')).toHaveAttribute('data-you', '1');
  await expect(cell(page, 'koine#1844', 'waits')).toHaveText(isMobile ? '在等你' : '你');
  await expect(cell(page, 'koine#1844', 'waits').locator('svg')).toHaveCount(1);
  await expect(cell(page, 'koine#1844', 'ci')).toContainText('CI 9/9');
  await expect(cell(page, 'koine#1844', 'review')).toContainText('第 2 批 · 审查过了（第 1 轮）');
  await expect(cell(page, 'koine#1844', 'merge')).toContainText('可以合并');
  await expect(runsOf(page, 'koine#1844').locator('[data-run="build"]')).toHaveAttribute('data-state', 'passed'); // still open
  await expect(forks).toHaveCount(0);
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // Cut off, the page keeps what it read and says from when it is.
  await (await channel.asked(after(HEAD + 1, 2))).abort('connectionreset');
  await expect(section(page).locator('[data-cell="note"]')).toHaveText(/^已中断，照 .*\d\d:\d\d 的数据$/);
  await expect(row(page, 'koine#1844')).toHaveAttribute('data-you', '1');
});

test('DD-608: one of another repository has the task whose session opened it, and with an older collector its branch as before', async ({ page, isMobile }) => {
  const by = (pulls?: string[]) => ({ ...sessions, questions: [], sessions: [session('Krepi 0.1 F00/T02 证明', pulls ? { pulls } : {})] });
  const channel = await follow(page, '', { topics: { github: topic, sessions: by() } });
  await expect(cell(page, 'krepi#14', 'title')).toHaveText('work/ci-shards');
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(2), topics: { sessions: by(['krepi#14']) }, events: [] } });
  await expect(cell(page, 'krepi#14', 'title').getByRole('link', { name: '公开仓库的 CI 分片' })).toHaveAttribute('href', `/e/${K}`);
  await expect(cell(page, 'krepi#14', 'whose')).toHaveText('krepiF00/T02');
  // The record of the batch is open beside it: this is not the code whose review the ledger has.
  await expect(cell(page, 'krepi#14', 'review')).toContainText('第 2 批的 PR 是另一个，台账里没有它的审查');
  await expect(cell(page, 'krepi#14', 'merge')).toContainText('CI 读不到');
  await expect(cell(page, 'krepi#14', 'effects')).toHaveText(isMobile ? [] : ['']);
  await noSidewaysScroll(page);
});

test('the filters by repository and project hold for the open ones too, the others do not', async ({ page }) => {
  await follow(page, '?r=krepi&q=nothing');
  await order(page, ['krepi#14']);
  await expect(section(page)).toContainText('照下面所选的仓库与项目');
  await expect(page.getByTestId('fork-pulls').locator('[data-pull]')).toHaveCount(1);
});

/** More checks and more of strangers' pull requests than the server gives. */
const many = { ...topic, pulls: [pull(1844, 'docs/krepi-0.1-f00-t02-batch2', { more: 3 })], forks: [fork('casxi-lab/koine', 1900, 2)], moreForks: 4 };
test('what the server left out is said', async ({ page }) => {
  await follow(page, '', { topics: { github: many } });
  const forks = page.getByTestId('fork-pulls');
  await expect(forks.getByRole('heading')).toHaveText('外部人开的 5');
  await expect(forks).toContainText('另有 4 个没有列出');
  await row(page, 'koine#1844').getByRole('button').click();
  await expect(cell(page, 'koine#1844', 'ci')).toContainText('逐项 12');
  await expect(runsOf(page, 'koine#1844')).toContainText('另有 3 项没有列出，到 GitHub 看');
});

test('and with a repository chosen that has none of those given', async ({ page }) => {
  await follow(page, '?r=krepi', { topics: { github: many } });
  const forks = page.getByTestId('fork-pulls');
  await expect(section(page).locator('[data-cell="none"]')).toHaveText('所选的仓库与项目现在没有开着的 PR');
  await expect(forks.locator('[data-pull]')).toHaveCount(0);
  await expect(forks).toContainText('另有 4 个没有列出，不知道是哪个仓库的');
});

test('more than twelve are folded', async ({ page }) => {
  const pulls = Array.from({ length: 14 }, (_, i) => pull(1850 + i, `fix/${i}`));
  await follow(page, '', { topics: { github: { ...topic, pulls } } });
  const rows = section(page).locator('[data-pull-row]');
  await expect(rows).toHaveCount(12);
  await section(page).getByRole('button', { name: '另有 2 个' }).press('Enter');
  await expect(rows).toHaveCount(14);
});

const SAID: [name: string, topics: Record<string, unknown>, said: string][] = [
  ['no such topic', {}, 'PR 与 CI 还没有接上'],
  ['a run table without a row', { github: { state: 'empty' } }, 'PR 与 CI 还没有接上'],
  ['a run table that cannot be read', { github: { state: 'unusable' } }, 'PR 与 CI 现在读不到'],
  ['no open pull request', { github: { ...topic, pulls: [], forks: [] } }, '现在没有开着的 PR'],
];
for (const [name, topics, said] of SAID) {
  test(`${name}: the page says so`, async ({ page }) => {
    await follow(page, '', { topics });
    await expect(section(page).locator('[data-cell="none"]')).toHaveText(said);
    await expect(section(page).locator('[data-pull-row]')).toHaveCount(0);
    await expect(page.getByTestId('fork-pulls')).toHaveCount(0);
  });
}

test('a server without the live channel, and a past day: the merged ones as before', async ({ page, isMobile }) => {
  const list = page.getByTestId(isMobile ? 'pr-cards' : 'pr-table');
  await page.route(url => url.pathname.endsWith('/api/live'), route => route.fulfill({ status: 404, json: { error: 'not found' } }));
  await page.goto('/prs');
  await quiet(page);
  await expect(section(page)).toContainText('PR 与 CI 还没有接上');
  await expect(page.getByRole('heading', { name: '已合并的 PR' })).toBeVisible();
  await expect(list).toBeVisible();
  await page.goto('/prs?asof=2026-11-11');
  await quiet(page);
  await expect(page.getByRole('heading', { name: '已合并的 PR' })).toBeVisible();
  await expect(list).toBeVisible();
  await expect(section(page)).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
  test(`prs-live renders (${theme})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', e => errors.push(e.message));
    const channel = await follow(page, `?theme=${theme}`);
    await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: all.slice(HEAD) } });
    await expect(row(page, 'koine#1844')).toHaveAttribute('data-you', '1');
    await row(page, 'koine#1844').getByRole('button').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await noSidewaysScroll(page);
    const { name, outputDir } = test.info().project;
    await page.screenshot({ path: `${outputDir}/screens/prs-live-${name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}
