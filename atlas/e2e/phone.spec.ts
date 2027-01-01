// What a phone alone has: the bottom bar of four cells with the number that waits for the owner, the first screen of the
// overview and the board from little data (SMALL in src/data/bundle.ts) and what they do without it, and the list of decisions
// with more than are drawn. The case answers GET /api/live (./channel.ts); the bundle is served with krepi 0.1 switched to
// the ledger too. The rules are tested in tests/site/{live,small-start,board-part}.test.ts.
// Screenshots: <output folder>/screens/phone-<page>-<theme>.png, each the first screen.

import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import type { CDPSession, Page, Response, Route } from '@playwright/test';
import type { Core, OwnerDecision } from '../shared/model.ts';
import { published } from '../tests/fixtures/sessions/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BOARD, BUILD, Channel, mark, openWith, serveCore } from './channel.ts';
import { expect, quiet, rest, test } from './quiet.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });
test.skip(({ isMobile }) => !isMobile, 'what a phone alone has');

const core = () => JSON.parse(readFileSync(new URL('../public/data/core.json', import.meta.url), 'utf8')) as Core;
const K = 'krepi/0.1/F00', C = 'kalyx/0.2/F03';
const switched = (c: Core): Core =>
  ({ ...c, ledger: { ...c.ledger!, switched: [...c.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] } });

const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: subject.split('/')[0], subject, payload });
const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) =>
  ev('claim.confirm', task, { claim, record: `progress/history/${task.split('/')[0]}/2026-11-12-${claim}.md`, values, commit: 'c'.repeat(40) });
const opened = (task: string, batch: number) => [confirm(task, 'start'), ev('batch.open', task, { batch, criteria: [] })];
const phase = (task: string, batch: number, name: string, round?: number) => ev('batch.phase', task, { batch, phase: name, ...(round ? { round } : {}) });
const DRAFTS: EventDraft[] = [
  ...[`${K}/T00`, `${K}/T01`, `${C}/T00`].flatMap(t => [confirm(t, 'start'), confirm(t, 'close', { result: 'PASS' })]),
  ...opened(`${K}/T02`, 2), phase(`${K}/T02`, 2, 'awaiting-owner'),
  ...opened(`${C}/T01`, 2), phase(`${C}/T01`, 2, 'review', 1),
];
/** Then this one comes: the second that waits for the owner. */
const NEXT = phase(`${C}/T01`, 2, 'awaiting-owner');
const START = Date.now() - 60_000;
const dated = (drafts: EventDraft[]) => chain(drafts.map((d, i) => ({ ...d, at: new Date(START + i * 1000).toISOString().replace(/\.\d+/, '') })));
const events = dated([...DRAFTS, NEXT]);
const HEAD = DRAFTS.length;

const checks = { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 };
const topics = {
  github: {
    state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [{ repo: 'casxi-lab/koine', head: 'd'.repeat(40), checks }],
    pulls: [{ repo: 'casxi-lab/koine', number: 1845, state: 'open', branch: 'docs/kalyx-0.2-f03-t01-batch2', checks: { ...checks, running: 2 } }],
  },
};
const served = { events: events.slice(0, HEAD), topics, core: switched };

async function follow(page: Page, path: string): Promise<Channel> {
  const channel = await openWith(page, path, served);
  await quiet(page);
  await page.evaluate('window.sameDocument = true');
  return channel;
}
/** Answer the waiting request with NEXT, which a load from the top has from then on too. */
async function next(channel: Channel) {
  channel.held = { events, topics };
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: events.slice(HEAD) } });
}
const card = (page: Page, column: string, task: string) => page.locator(`[data-col="${column}"] [data-card="${task}"]`);

test('four cells; the number on 待你决定 follows the ledger; every other page is in 更多', async ({ page }) => {
  const channel = await follow(page, '/');
  const bar = page.getByRole('navigation', { name: '主导航' }).filter({ visible: true });
  await expect(bar.locator('a, button')).toHaveText(['总览', /^待你决定/, '看板', '更多']);
  const badge = page.getByTestId('waiting');
  await expect(badge).toHaveText('1');
  await expect(bar.getByRole('link', { name: /^待你决定\s?，1 件要你动手$/ })).toBeVisible();
  await next(channel);
  await expect(badge).toHaveText('2');
  await expect(bar.getByRole('link', { name: /^待你决定\s?，2 件要你动手$/ })).toBeVisible();
  // The number beside the title is the same one.
  await expect(page.getByTestId('asks').getByRole('heading', { level: 2 })).toHaveText('待你决定2');

  for (const [label, path] of [
    ['路线图', '/roadmap'], ['依赖图', '/graph'], ['时间线', '/timeline'], ['任务', '/tasks'], ['ADR', '/adrs'], ['发现', '/findings'],
    ['文档', '/docs'], ['PR', '/prs'], ['会话与用量', '/sessions'], ['用量统计', '/usage'], ['命令', '/commands'], ['数据质量', '/quality'],
  ]) {
    await bar.getByRole('button', { name: '更多' }).tap();
    await expect(page.getByRole('dialog').getByRole('navigation').getByRole('link')).toHaveCount(12);
    await page.getByRole('dialog').getByRole('link', { name: label, exact: true }).tap();
    await expect(page).toHaveURL(url => url.pathname === path);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.getByTestId('bottom-nav-more')).toHaveAttribute('aria-current', 'page');
  }
  await expect(badge).toHaveText('2');
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('no number where nothing waits for the owner, and none above 99', async ({ page }) => {
  const reviewed = [confirm(`${C}/T00`, 'start'), confirm(`${C}/T00`, 'close', { result: 'PASS' }), ...opened(`${C}/T01`, 2), phase(`${C}/T01`, 2, 'review', 1)];
  const questions = Array.from({ length: 100 }, (_, i) =>
    ev('decision.open', `OD-C${700 + i}`, { question: `第 ${i + 1} 个问题？`, options: ['甲', '乙'], tasks: [`${C}/T01`], criteria: [], asked_by: 'kalyx' }));
  const all = dated([...reviewed, ...questions]), begun = reviewed.length;
  const channel = await openWith(page, '/', { ...served, events: all.slice(0, begun) });
  await quiet(page);
  const cell = page.getByRole('navigation', { name: '主导航' }).filter({ visible: true }).locator('a[href$="/decisions"]');
  await expect(page.locator(`[data-row="${C}/T01"]`)).toBeVisible();
  await expect(cell).toHaveText('待你决定');
  await expect(page.getByTestId('waiting')).toHaveCount(0);

  await (await channel.asked(after(begun))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: all.slice(begun) } });
  await expect(page.getByTestId('waiting')).toHaveText('99+');
  await expect(cell).toHaveAccessibleName(/^待你决定\s?，100 件要你动手$/);
});

test('a channel that does not answer keeps the first screen back for some seconds only', async ({ page }) => {
  await serveCore(page, switched);
  const channel = new Channel();
  await channel.open(page);
  await page.goto('/');
  await expect(page.getByLabel('正在加载').first()).toBeVisible();
  await expect(page.locator('[data-project-card]').first()).toBeVisible(); // after PATIENCE of src/shell/DataGate.tsx
  await expect(page.getByTestId('waiting')).toHaveCount(0);
  await (await channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics } });
  await expect(page.getByTestId('asks')).toContainText('读不到台账');
});

/** The requests of the page for data, and how much came with the answers so far, compressed. */
function traffic(page: Page) {
  const asked: string[] = [];
  const answers: Response[] = [];
  const data = (url: string) => /^\/(data|api)\//.test(new URL(url).pathname);
  page.on('request', r => {
    if (data(r.url())) asked.push(new URL(r.url()).pathname + new URL(r.url()).search);
  });
  page.on('response', r => {
    if (data(r.url())) answers.push(r);
  });
  return { files: () => asked.filter(u => u.startsWith('/data/')), asked, bytes: async () => (await Promise.all(answers.map(r => r.body()))).reduce((sum, b) => sum + gzipSync(b).length, 0) };
}
const FIRST = ['/data/docs/board.json'];
/** All that a first screen asks for, the request that then waits for news among it. The bundle of the cases is so small that its size alone would not show more. */
const ALL = new Set([...FIRST, `/api/live${BOARD}`, `/api/live${after(HEAD)}`, '/api/status']);
const WHOLE = '/data/core.json';
/** From now on `window.gone` counts how often nothing matched `what` after a change of the page. */
const watchFor = (page: Page, what: string) =>
  page.evaluate(`window.gone = 0; new MutationObserver(() => { if (!document.querySelector(${JSON.stringify(what)})) window.gone++; }).observe(document.body, { childList: true, subtree: true })`);

test('the overview opens with little: what it cannot say yet is a button and not a 0, and an event still shows', async ({ page }) => {
  const seen = traffic(page);
  const channel = await follow(page, '/');
  // With nothing wrong there is no strip: one small line says so, and what cannot be seen.
  await expect(page.getByTestId('alerts')).toHaveCount(0);
  await expect(page.getByTestId('freshness').locator('[data-cell="said"]')).toHaveText('没有发现异常 · 还不知道 Mac 在不在线');
  await expect(page.getByTestId('asks').locator('[data-ask]').first()).toBeVisible();
  await expect(page.locator('[data-project-card="kalyx"]').getByRole('img', { name: /已完成 1 \/ 共 2/ }).first()).toBeVisible();
  // What does not wait for the owner is one line.
  await expect(page.locator('[data-row]')).toHaveCount(1);
  await page.getByTestId('now').locator('[data-cell="others"]').tap();
  await expect(page.locator(`[data-row="${C}/T01"] [data-cell="phase"]`)).toHaveText('第 2 批 · 第 1 轮审查');
  expect(new Set(seen.asked)).toEqual(ALL);
  expect(await seen.bytes(), 'bytes of data, compressed').toBeLessThanOrEqual(100_000);

  await next(channel);
  await expect(page.locator(`[data-row="${C}/T01"] [data-cell="phase"]`)).toHaveText('第 2 批 · 等你批准');
  // Every figure is there from the start, and that of all versions is the one the whole gives below.
  const figures = async () => page.locator('[data-kpi]').evaluateAll(cells => cells.map(c => `${c.getAttribute('data-kpi')} ${[...c.querySelectorAll('[data-cell="value"] .sr-only')].map(n => n.textContent).join('+')}`));
  const began = await figures();
  expect(began.map(f => f.split(' ')[0])).toEqual(['done', 'total', 'hands', 'progress', 'blocked', 'todos', 'unchecked', 'findings']);
  expect(seen.files()).toEqual(FIRST);

  // The rest of a card is behind its button.
  const krepi = page.locator('[data-project-card="krepi"]'), fold = krepi.getByRole('button', { name: 'krepi：展开', exact: true });
  await expect(krepi.locator('[data-cell="percent"] .sr-only').first()).toHaveText('33');
  await expect(krepi.locator('[data-cell="counts"]')).toHaveCount(0);
  await expect(krepi.getByRole('link', { name: '看板' })).toHaveCount(0);
  await fold.tap();
  await expect(krepi.getByRole('link', { name: '看板' })).toHaveAttribute('href', '/board');
  await expect(krepi.locator('[data-cell="counts"]')).toContainText('还不能开工');
  await krepi.getByRole('button', { name: 'krepi：收起', exact: true }).tap();
  await expect(fold).toBeVisible();

  await expect(page.getByTestId('overview-rest')).toContainText('MB');
  await expect(page.getByTestId('week')).toHaveCount(0);
  const top = () => page.evaluate(`document.querySelector('[data-project-card="kalyx"]').getBoundingClientRect().top + window.scrollY`) as Promise<number>;
  const before = await top();
  await watchFor(page, '[data-project-card="kalyx"]');
  await rest(page);
  await expect(page.getByTestId('week')).toBeVisible();
  expect(await figures()).toEqual(began);
  expect(seen.files()).toEqual(expect.arrayContaining([WHOLE, '/data/timeline.json']));
  // What was there stayed, where it was.
  expect(await page.evaluate('window.gone')).toBe(0);
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  await expect(page.locator(`[data-row="${C}/T01"] [data-cell="phase"]`)).toHaveText('第 2 批 · 等你批准');
});

test('koine/0.4/A03/T01, case 28: what it takes to say that a project\'s session is to be handed over comes only once there is one to ask about, and the first screen stays little', async ({ page }) => {
  const code: string[] = [], seen = traffic(page);
  page.on('request', r => {
    if (new URL(r.url()).pathname.endsWith('/board/handoff.ts')) code.push(r.url());
  });
  const report = published(4, Date.now()), steady = { ...report, accounts: report.accounts.map(a => (a.name === '账号 1' ? { ...a, hours: Array<number>(49).fill(85.3) } : a)) };
  const channel = await openWith(page, '/', { ...served, topics: { ...topics, sessions: steady } }), line = page.locator('[data-alert="handoff"]');
  await quiet(page);
  await expect(page.getByTestId('alerts')).toBeVisible();
  await expect(line).toHaveCount(0);
  expect(code).toEqual([]);
  channel.held = { events: served.events, topics: { ...topics, sessions: report } }; // for a load from the top, too
  await (await channel.asked(after(HEAD))).fulfill({ json: { build: BUILD, mark: mark(2), events: [], topics: channel.held.topics } });
  await expect(line).toHaveText(/^krepi 0\.1 项目会话该交接了：额度约.+ 用完，.+ 重置。照现在的做法交接。$/);
  await quiet(page);
  expect([code.length, seen.files()]).toEqual([1, FIRST]);
  expect(await seen.bytes(), 'bytes of data, compressed').toBeLessThanOrEqual(100_000);
  // The other page has to load the whole first, and then is where the line leads.
  await line.getByRole('link').tap();
  await expect(page.locator('#lead-00000001 [data-cell="handoff"]')).toBeInViewport();
});

/** Open kalyx on the board, where it is one line while nothing in it waits for the owner. */
const unfold = (page: Page) => page.locator('[data-lane="kalyx"] [data-cell="fold"]').tap();

test('the board opens with little; a card opens its task, which loads the whole, and the board is right after it', async ({ page }) => {
  const seen = traffic(page);
  const channel = await follow(page, '/board');
  await expect(card(page, 'yours', `${K}/T02`)).toBeVisible();
  await unfold(page);
  await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
  await expect(page.locator('[data-col="done"] [data-card]')).toHaveCount(3);
  expect(new Set(seen.asked)).toEqual(ALL);
  expect(await seen.bytes(), 'bytes of data, compressed').toBeLessThanOrEqual(100_000);
  await next(channel);
  await expect(card(page, 'yours', `${C}/T01`)).toBeVisible();
  expect(seen.files()).toEqual(FIRST);

  await card(page, 'yours', `${C}/T01`).locator('[data-cell="title"] a').tap();
  await expect(page).toHaveURL(url => url.pathname === `/e/${C}/T01`);
  await expect(page.locator('main h1').first()).toContainText(core().entities.find(e => e.id === `${C}/T01`)!.title);
  await expect(page.getByTestId('task-progress')).toBeVisible();
  await expect(page.locator('#criteria')).toBeVisible();
  expect(seen.files()).toContain(WHOLE);
  expect(seen.asked).toContain('/api/live');
  await page.goBack();
  await expect(card(page, 'yours', `${C}/T01`).locator('[data-cell="phase"]')).toHaveText('第 2 批 · 等你批准');
  await expect(page.locator('[data-col="done"] [data-card]')).toHaveCount(3);
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('the search, 截至 and a wider window load the whole; the board stays', async ({ page }) => {
  for (const act of [
    () => page.getByTestId('search-button-mobile').tap(),
    () => page.getByTestId('as-of').filter({ visible: true }).tap(),
    () => page.setViewportSize({ width: 844, height: 390 }),
  ]) {
    const seen = traffic(page);
    await follow(page, '/board');
    expect(seen.files()).toEqual(FIRST);
    await watchFor(page, '[data-card]');
    await act();
    await expect.poll(seen.files).toContain(WHOLE);
    await expect.poll(() => seen.asked).toContain('/api/live');
    await quiet(page);
    expect(await page.evaluate('window.gone')).toBe(0);
  }
});

test('a ledger that can no longer be read keeps no page back: it is drawn from the bundle, and with the ledger when that is there again', async ({ page }) => {
  await follow(page, '/board');
  await unfold(page);
  const live = (url: URL) => url.pathname === '/api/live';
  await page.route(live, route => route.fulfill({ status: 503, json: { error: 'the ledger cannot be read' } }));
  await card(page, 'active', `${C}/T01`).locator('[data-cell="title"] a').tap();
  await expect(page.locator('main h1').first()).toContainText(core().entities.find(e => e.id === `${C}/T01`)!.title);
  await expect(page.locator('#criteria')).toBeVisible();
  await expect(page.getByTestId('live-strip').filter({ visible: true })).toContainText('已中断');
  await expect(page.getByTestId('task-progress')).toHaveCount(0);
  // The board has what was read.
  await page.goBack();
  await expect(card(page, 'active', `${C}/T01`).locator('[data-cell="phase"]')).toHaveText('第 2 批 · 第 1 轮审查');
  // So has 待你决定, for the number in the bar is of the same cards.
  await page.getByRole('navigation', { name: '主导航' }).filter({ visible: true }).getByRole('link', { name: /^待你决定/ }).tap();
  await expect(page.getByTestId('asks').getByRole('heading', { level: 2 })).toHaveText('现在等你的1');
  await expect(page.getByTestId('waiting')).toHaveText('1');
  await page.goBack();
  await card(page, 'active', `${C}/T01`).locator('[data-cell="title"] a').tap();
  await expect(page.locator('#criteria')).toBeVisible();
  await page.unroute(live);
  await page.evaluate(`window.dispatchEvent(new Event('online'))`);
  await expect(page.getByTestId('task-progress')).toBeVisible();
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

/** Open a page that is in 更多. */
async function openMore(page: Page, label: string) {
  await page.getByTestId('bottom-nav-more').tap();
  await page.getByRole('dialog').getByRole('link', { name: label, exact: true }).tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('while the whole ledger is on its way a page says that it is read, and nothing of what the part has', async ({ page }) => {
  const channel = await follow(page, '/');
  channel.held = undefined;
  await openMore(page, 'PR');
  await channel.waits('');
  const pulls = page.getByTestId('open-pulls');
  await expect(pulls).toContainText('正在读 PR 与 CI…');
  await expect(pulls).not.toContainText('还没有读到台账');
});

for (const elsewhere of [false, true]) test(`a search that cannot be made for want of the whole bundle says so, and can be made when it is there${elsewhere ? ' (from a page that cannot be drawn either)' : ''}`, async ({ page }) => {
  await follow(page, '/');
  const whole = (url: URL) => url.pathname === WHOLE;
  await page.route(whole, route => route.fulfill({ status: 503, body: '' }));
  if (elsewhere) {
    await openMore(page, '任务');
    await expect(page.locator('main').getByRole('alert').first()).toBeVisible();
  }
  await page.getByTestId('search-button-mobile').tap();
  const palette = page.getByTestId('palette');
  await palette.locator('input').fill('krepi');
  await expect(palette).toContainText('没有取到全部数据，现在搜不了');
  await expect(palette.getByLabel('正在建立索引')).toHaveCount(0);
  await page.unroute(whole);
  await page.keyboard.press('Escape');
  await expect(palette).toBeHidden();
  await page.getByTestId('search-button-mobile').tap();
  await palette.locator('input').fill('krepi');
  await expect(palette.getByTestId('palette-item').first()).toBeVisible();
});

// Each half of the little data can be missing: the page then takes the whole of both.
const LOST: [what: string, url: (url: URL) => boolean, answer: (route: Route) => Promise<void>][] = [
  ['the bundle has no docs/board.json', url => url.pathname === FIRST[0], route => route.fulfill({ status: 404, body: '' })],
  ['docs/board.json has another schema', url => url.pathname === FIRST[0], route => route.fulfill({ json: { ...core(), schema: 2 } })],
  ['the server does not know view=board', url => url.search === BOARD, route => route.fulfill({ status: 400, json: { error: 'the query is empty, or after=<seq>&mark=<mark>, each once' } })],
];
for (const [what, url, answer] of LOST) {
  test(`${what}: the board and the overview from the whole`, async ({ page }) => {
    const seen = traffic(page);
    await serveCore(page, switched);
    const channel = new Channel();
    channel.held = served;
    await channel.open(page);
    await page.route(url, answer);
    await page.goto('/board');
    await channel.waits(after(HEAD));
    await unfold(page);
    await expect(card(page, 'active', `${C}/T01`)).toBeVisible();
    await expect.poll(seen.files).toContain(WHOLE);
    await expect.poll(() => seen.asked).toContain('/api/live');
    await quiet(page);
    await next(channel);
    await expect(card(page, 'yours', `${C}/T01`)).toBeVisible();
    await page.getByRole('link', { name: '总览', exact: true }).filter({ visible: true }).tap();
    await expect(page.locator('[data-kpi]')).toHaveCount(8);
    await expect(page.getByTestId('overview-rest')).toHaveCount(0);
  });
}

const DECISIONS = 1000;
const scrolled = (page: Page) => page.evaluate('Math.round(window.scrollY)') as Promise<number>;
/** Until three looks find the page at the same place. */
async function still(page: Page) {
  const at: number[] = [];
  await expect.poll(async () => at.push(await scrolled(page)) > 2 && new Set(at.slice(-3)).size === 1, { intervals: [200] }).toBe(true);
}
/**
 * One finger that moves by `by` px, up the screen where it is less than 0, again and again until the page is at `to`. Each
 * step waits until the page has taken it: the scroll gesture that Chromium makes by itself now and then ends after a few px.
 */
async function swipe(page: Page, cdp: CDPSession, by: number, to: number) {
  const steps = 10, from = 420 - by / 2;
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...ys: number[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: ys.map(y => ({ x: 195, y })) });
  await expect(async () => {
    await touch('touchStart', from);
    for (let i = 1; i <= steps; i++) await touch('touchMove', from + (by * i) / steps);
    await touch('touchEnd');
    const at = await scrolled(page);
    expect(by < 0 ? at >= to : at <= to, `the finger scrolls the page to ${to}, it is at ${at}`).toBe(true);
  }).toPass({ intervals: [0], timeout: 20_000 });
  await still(page);
}
/** The list with a thousand decisions of long texts more than the bundle has; how many that are. */
async function manyDecisions(page: Page): Promise<number> {
  const like = core().entities.filter((e): e is OwnerDecision => e.kind === 'owner-decision');
  const long = '一句比屏幕宽的话，说明要决定的是什么。'.repeat(20);
  const copies = Array.from({ length: DECISIONS }, (_, i): OwnerDecision => ({ ...like[i % like.length], id: `OD-K${1000 + i}`, number: `OD-K${1000 + i}`, question: long }));
  await serveCore(page, c => ({ ...c, entities: [...c.entities, ...copies] }));
  await page.goto('/decisions/list');
  await quiet(page);
  await expect(page.getByTestId('od-card').first()).toBeVisible();
  return like.length + DECISIONS;
}

test('the list of a thousand decisions draws those near the screen, reaches the last and keeps its place', async ({ page }) => {
  const count = await manyDecisions(page);
  const list = page.getByTestId('od-list'), cards = page.getByTestId('od-card');
  await expect(page.getByTestId('od-count')).toContainText(`/ ${count} 项`);
  expect(await cards.count()).toBeLessThanOrEqual(40);

  // The last of all: after the two headings, which are there wherever the reader is.
  const last = list.locator(`[data-index="${count + 2 - 1}"]`).getByTestId('od-card');
  await expect.poll(async () => {
    await page.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)');
    return last.isVisible();
  }).toBe(true);
  expect(await cards.count()).toBeLessThanOrEqual(40);
  await expect(list.getByRole('heading', { level: 3 })).toHaveCount(2);

  // In the middle: a card that opens pushes the next one down and stays where it is.
  await page.evaluate('window.scrollTo(0, 60000)');
  await still(page);
  await page.evaluate(`[...document.querySelectorAll('[data-testid="od-list"] [data-index]')].find(e => e.getBoundingClientRect().top > 80).setAttribute('data-e2e-target', '')`);
  const row = page.locator('[data-e2e-target]');
  const index = Number(await row.getAttribute('data-index'));
  const closed = (await row.boundingBox())!;
  await row.getByRole('button', { name: '展开' }).first().tap();
  await expect.poll(async () => (await row.boundingBox())!.height).toBeGreaterThan(closed.height + 40);
  await expect.poll(async () => {
    const box = (await row.boundingBox())!, below = (await list.locator(`[data-index="${index + 1}"]`).boundingBox())!;
    return Math.abs(box.y - closed.y) <= 1 && Math.abs(below.y - box.y - box.height - 10) <= 1;
  }, 'the card is where it was, and the next one 10 px under it').toBe(true);

  // To a decision and back. The card is put under the bar first: a tap on what is out of sight scrolls the page, and the place is that of leaving.
  await row.getByRole('button', { name: '收起' }).first().tap();
  await still(page);
  await page.evaluate(`window.scrollBy(0, document.querySelector('[data-e2e-target]').getBoundingClientRect().top - 120)`);
  await still(page);
  const id = (await row.getByRole('link').first().innerText()).trim(), link = row.getByRole('link', { name: id, exact: true });
  await expect(link).toBeInViewport({ ratio: 1 });
  const place = await scrolled(page);
  await link.tap();
  await expect(page).toHaveURL(url => url.pathname === `/e/${id}`);
  // The list is on the page until the decision's is there: only then is going back a way back.
  await expect(list).toHaveCount(0);
  await expect(page.locator('main h1').first()).toBeVisible();
  await page.goBack();
  await expect.poll(() => scrolled(page)).toBe(place);
  await expect(cards.filter({ hasText: id })).toBeVisible();
});

test('the list of decisions stands still under a finger that scrolls it up (DD-583)', async ({ page }) => {
  await manyDecisions(page);
  await page.evaluate('window.scrollTo(0, 20000)');
  await still(page);
  // From one frame to the next a card moves by what the finger scrolls. What the list scrolls by itself, to make up for a card
  // above that changed its height, is no move of a card; whatever is left is a jump, and window.jumps has those of 2 px and more.
  await page.evaluate(`(() => {
    const jumps = (window.jumps = []), scroll = window.scrollTo.bind(window);
    let own = 0, before = new Map();
    window.scrollTo = (...to) => { const y = window.scrollY; scroll(...to); own += window.scrollY - y; };
    const frame = () => {
      // The headings of the groups stay at the top of the screen: only the cards.
      const now = new Map([...document.querySelectorAll('[data-testid="od-list"] [data-index]')].filter(e => e.querySelector('[data-testid="od-card"]')).map(e => {
        const { top } = e.getBoundingClientRect();
        return [e.dataset.index, { top, at: top + window.scrollY }];
      }));
      const seen = [...now].find(([i, { top }]) => before.has(i) && top > 60 && top < 700);
      const jump = seen ? seen[1].at - before.get(seen[0]).at - own : 0;
      if (Math.abs(jump) >= 2) jumps.push(Math.round(jump));
      own = 0;
      before = now;
      requestAnimationFrame(frame);
    };
    frame();
  })()`);
  // Down, then up over cards that were drawn before, and on over new ones.
  const cdp = await page.context().newCDPSession(page);
  for (const [by, to] of [[-500, 24000], [500, 20000], [500, 17000]]) await swipe(page, cdp, by, to);
  expect(await page.evaluate('window.jumps')).toEqual([]);
});

for (const theme of ['light', 'dark']) {
  test(`the first screens (${theme})`, async ({ page }) => {
    for (const [name, path] of [['overview', '/'], ['board', '/board'], ['decisions', '/decisions']]) {
      await follow(page, `${path}?theme=${theme}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.getByTestId('waiting')).toHaveText('1');
      if (name === 'overview') {
        // Above the bar at the bottom stand all of 合计 and the title of the first thing that waits for the owner.
        const bar = (await page.getByRole('navigation', { name: '主导航' }).filter({ visible: true }).boundingBox())!;
        for (const what of [page.getByTestId('kpis'), page.locator('[data-ask] h3').first()]) {
          const box = (await what.boundingBox())!;
          expect(box.y + box.height).toBeLessThanOrEqual(bar.y);
        }
      }
      const { outputDir } = test.info().project;
      await page.screenshot({ path: `${outputDir}/screens/phone-${name}-${theme}.png`, animations: 'disabled' });
    }
  });
}
