// 用量统计 (/usage, koine/0.4/A03/T03 D2, T04 D1, D2, D4–D6), at both sizes: the filters stand in the address and bring the same page back, on a phone they are in
// a panel that is one step of the history, the stretch before is the same in the cells, the charts and their tables, the charts of the days say by the
// arrow keys and by a click what their table says, a task's figures open beside the page and Back closes them, its batches, its phases and the tasks
// like it have their figures or the reason why not, the projects' own sessions read along the time as their table does, a product is chosen with its own
// accounts, what Antigravity did stands among the figures, in a line of its own and in no percent of a week of Claude Code's, other pages lead here, and
// a report that stands still, is not there or cannot be read says so in its own words. The case answers GET /api/usage with
// the invented report of tests/fixtures/usage, GET /api/live with the names of the accounts (./channel.ts), and the clock of the page stands a few minutes
// after the report. The sums are tested in tests/shared/tally.test.ts, the sentences in tests/site/usage-page.test.ts.
// Screenshots: <output folder>/screens/{usage,usage-task,usage-project,usage-compare,usage-both,usage-product}-<size>-<theme>.png, and usage-filter-phone-<theme>.png.

import type { Locator, Page, Request } from '@playwright/test';
import type { Core, Entity } from '../shared/model.ts';
import type { UsageReport } from '../shared/usage/tally.ts';
import { closing } from '../tests/fixtures/board/columns-sample.ts';
import { session, topic } from '../tests/fixtures/sessions/sample.ts';
import { H00, h, many, MORE, NOW, sample, stray, there, wide } from '../tests/fixtures/usage/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const C = 'kalyx/0.2/F03', K = 'krepi/0.1/F00';
const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: 'kalyx', subject, payload, at: '2026-12-28T15:00:00Z' });
const confirm = (task: string, claim: string, values = {}) => ev('claim.confirm', task, { claim, record: `progress/history/kalyx/2026-12-24-${claim}.md`, values, commit: 'c'.repeat(40) });
/** kalyx 0.2 alone is switched to the ledger: one task is closed, the other in its second batch, which the bundle does not know. */
const events = chain([
  confirm(`${C}/T00`, 'start'), confirm(`${C}/T00`, 'close', { result: 'PASS' }),
  confirm(`${C}/T01`, 'start'), ev('batch.open', `${C}/T01`, { batch: 2, criteria: [] }), ev('batch.phase', `${C}/T01`, { batch: 2, phase: 'review', round: 1 }),
]);
const SHORT: Record<string, string> = { '账号 1': 'alpha', '账号 2': 'north-2', '账号 3': 'gamma' };
const sessions = { ...topic, sessions: [], questions: [], accounts: topic.accounts.slice(0, 3).map(a => ({ ...a, short: SHORT[a.name] })) };
/** With the name of one of the two accounts of Antigravity that `wide` has. */
const named = { sessions: { ...sessions, antigravity: [{ name: 'Antigravity 1', short: 'west-1', at: null, why: null, lastAt: null, groups: [] }] } };

type Answer = { status: number; body: string } | UsageReport;
/** The page at `path`, with a server that gives `answer`, or whatever `serve` is given later. */
async function open(page: Page, path = '/usage', answer: Answer = sample, topics: Record<string, unknown> = { sessions }, core?: (core: Core) => Core) {
  let now = answer;
  const asked: Request[] = [];
  await page.clock.setFixedTime(NOW);
  await page.route(url => url.pathname.endsWith('/api/usage'), route => {
    asked.push(route.request());
    if ('status' in now) return route.fulfill({ status: now.status, contentType: 'application/json', body: now.body });
    const tag = `W/"${now.at} ${now.others.cost}"`;
    return route.request().headers()['if-none-match'] === tag ? route.fulfill({ status: 304 }) : route.fulfill({ json: now, headers: { etag: tag } });
  });
  await openWith(page, path, { events, topics, ...(core ? { core } : {}) });
  await quiet(page);
  return { asked, serve: (next: Answer) => { now = next; } };
}
/** The bundle with the tasks of `many` that it does not have, each closed by a record of 12-27. */
function closed(core: Core): Core {
  const like = core.entities.find(e => e.id === `${C}/T00`)!;
  const more = MORE.flatMap((id, i) => [{ ...like, id, title: `更多的第 ${i + 1} 个`, work: 'COMPLETE' }, closing(id, `2026-12-27T1${i}:00:00Z`, `progress/history/kalyx/2026-12-27-f04-t0${i}-close.md`)]);
  return { ...core, entities: [...core.entities, ...(more as unknown as Entity[])] };
}
const openMany = (page: Page, path = '/usage') => open(page, path, many, { sessions }, closed);
const error = (status: number, text: string) => ({ status, body: JSON.stringify({ error: text }) });

const lead = (page: Page) => page.getByTestId('usage-lead');
const tile = (page: Page, key: string) => page.locator(`section[aria-labelledby="usage-sum"] [data-tile="${key}"] b`);
const rows = (page: Page) => page.getByTestId('usage-tasks').locator('[data-task]');
const panel = (page: Page) => page.getByTestId('usage-panel');
const query = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);

/** The filters of a phone, and what opens them. */
const sheet = (page: Page) => page.getByRole('dialog', { name: '筛选' });
const opener = (page: Page) => page.getByTestId('usage-filters').getByRole('button', { name: /^筛选/ });
type Kind = 'radio' | 'button';
/** One of `group`, by a click in the card of a wide window, or in the panel of a phone, which is opened for it and closed after it. */
async function choose(page: Page, isMobile: boolean, group: string, name: string | RegExp, role: Kind = 'radio') {
  if (isMobile) await opener(page).tap();
  await (isMobile ? sheet(page) : page.getByTestId('usage-filters')).getByRole(role === 'radio' ? 'radiogroup' : 'group', { name: group }).getByRole(role, { name }).click();
  if (!isMobile) return;
  await sheet(page).getByRole('button', { name: '完成' }).tap();
  await expect(sheet(page)).toHaveCount(0);
}

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}
/** The same after the window or the letters have another size: the charts are measured again only after that, and are too wide until then. What stays so is still found. */
const fitsAgain = (page: Page) => expect(async () => noSidewaysScroll(page)).toPass({ timeout: 5_000 });

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark'] as const) {
  test(`how much was used, by day, project and task (${theme})`, async ({ page, isMobile }, info) => {
    const errors: string[] = [];
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', e => errors.push(e.message));
    await open(page, `/usage?theme=${theme}`);
    const shot = (name: string, fullPage: boolean) => page.screenshot({ path: `${info.project.outputDir}/screens/${name}-${info.project.name}-${theme}.png`, fullPage, animations: 'disabled' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('main h1')).toHaveText('用量统计');
    await expect(page.locator('main header')).toContainText('读到 12-28 08:03。');
    await expect(page.getByRole('link', { name: '还剩多少额度' })).toHaveAttribute('href', '/sessions');
    await expect(page.getByTestId('usage-notes')).toHaveCount(0);

    await expect(lead(page)).toHaveText('从 12-21 起一共 $1,428。krepi、kalyx、kosmo 在开出第一个任务会话之前，任务也在项目会话里做，两种分不开；不算那一段（$243，项目会话里占 41%），任务会话占 71%，项目会话占 29%。12-21 用得最多，占 39%；项目里 krepi 最多，占 49%。');
    await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile] b')).toHaveText(['$1,428', '$844', '$585', '78%', '—']);
    await expect(page.locator('[data-tile="taken"]')).toContainText('太少，不算'); // one is done, and whole
    await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile="all"]')).toContainText('约占一个号一周额度的 35%，不含 Claude Code 3 · gamma');
    // Of the projects only those that used something.
    await expect(page.locator('[data-share]')).toHaveText([/^krepi\$707\$530\$177$/, /^kalyx\$463\$269\$194$/, /^kyklo\$108没有\$108$/, /^koine\$76没有\$76$/, /^kosmo\$76\$45\$31$/]);

    // The names and the states are the board's: the ledger has kalyx's, the bundle krepi's, nobody that of kosmo.
    await expect(rows(page)).toHaveCount(isMobile ? 6 : 8);
    if (isMobile) await page.getByRole('button', { name: '另有 2 个' }).tap();
    await expect(rows(page).locator('[data-standing]')).toHaveText(['在做', '做完', '在做', '做完', '没有查到', '阻塞', '刚开始', '刚开始']);
    await expect(rows(page).locator('[data-of="amount"]')).toHaveText(['$432', '$174', '$95', '$63', '$45', '$19', '$8.5', '$7.5']);
    await expect(rows(page).first()).toContainText('公开仓库的 CI 分片');
    await expect(rows(page).first()).toContainText('Claude Code 2 · north-2');
    await expect(rows(page).nth(2).locator('[data-of="batches"]')).toHaveText('2');
    if (!isMobile) await expect(page.locator('#usage-tasks thead button')).toHaveText(['任务', '项目', '状态', '账号', '折算金额', '其中子代理占', '批数', '活动小时']);
    await expect(page.getByTestId('usage-table-notes')).toContainText('“刚开始”：会话已经开了，台账里还没写开工。');

    // Three sessions belong to nobody, which is less than a hundredth; one was told by the Mac's own list.
    const foot = page.getByTestId('usage-foot');
    await expect(foot).toContainText('3 个会话没有对上任务或项目，一共 $11，不在上面任何一个数里。另有 1 个会话的标题认不出，共 $31，是照对照表认的，已经算在里面。');
    await expect(foot).toContainText('Sonnet 5 照用量看板的价');
    await noSidewaysScroll(page);
    await shot('usage', true);
    await page.locator('#usage-leads').screenshot({ path: `${info.project.outputDir}/screens/usage-leads-${info.project.name}-${theme}.png`, animations: 'disabled' });

    await page.locator(`[data-open="${K}/T02"]`).click();
    await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('公开仓库的 CI 分片');
    await expect(panel(page)).toContainText('第 1 个，共 8 个');
    await expect(panel(page).locator('[data-tile] b')).toHaveText(['$432', '约 13%', '494 万', '1,858']);
    await expect(panel(page).locator('[data-session-line]')).toHaveText([/^第 1 个Claude Code 1 · alpha12-23 08:12 至 12-23 20:54\$330$/, /^第 2 个（证明）Claude Code 2 · north-212-24 03:12 至 12-24 09:54\$102$/]);
    await expect(panel(page)).toContainText('主会话最大到 38 万 token');
    await expect(panel(page).getByRole('link', { name: '看任务页' })).toHaveAttribute('href', `/e/${K}/T02`);
    const box = (await panel(page).boundingBox())!, wide = page.viewportSize()!.width;
    expect([box.x, box.x + box.width]).toEqual([isMobile ? 0 : wide - 592, wide]); // all of a phone's screen
    await noSidewaysScroll(page);
    await shot('usage-task', false);

    await page.goto(`/usage?theme=${theme}&project=krepi&time=d7`);
    await quiet(page);
    await expect(page.locator('#usage-leads h2')).toHaveText('krepi 的项目会话');
    await noSidewaysScroll(page);
    await shot('usage-project', true);
    expect(errors).toEqual([]);
  });
}

test('the filters stand in the address, and an address brings the same page back', async ({ page, isMobile }) => {
  await open(page);
  await choose(page, isMobile, '时间', /^7 天/);
  await choose(page, isMobile, '项目', 'krepi', 'button');
  await choose(page, isMobile, '账号', 'Claude Code 2 · north-2', 'button');
  await choose(page, isMobile, '单位', '占周额度');
  await page.getByRole('radiogroup', { name: '状态' }).getByRole('radio', { name: /^没做完/ }).click();
  if (isMobile) await page.getByLabel('排序', { exact: true }).selectOption({ label: '批数' });
  else await page.locator('[data-sort="batches"]').click();
  expect(query(page)).toEqual({ time: 'd7', project: 'krepi', account: '2', unit: 'week', state: 'open', sort: '-batches' });
  await expect(lead(page)).toHaveText('krepi，Claude Code 2 · north-2，近 7 天一共约占一个号一周额度的 2.0%。都是任务会话。12-24 用得最多，占 84%。');
  const read = async () => [await lead(page).textContent(), await page.locator('[data-tile]').allTextContents(), await page.locator('[data-share]').allTextContents(), await rows(page).allTextContents(), await page.getByTestId('usage-filters').textContent()];
  const before = await read(), address = page.url();
  expect(before[3]).toHaveLength(2);
  // The state and the order are no steps of the history: one back is before the unit.
  await page.goBack();
  await expect.poll(() => query(page)).toEqual({ time: 'd7', project: 'krepi', account: '2' });
  await page.goForward();
  await expect.poll(() => page.url()).toBe(address);

  await page.goto('about:blank');
  await page.goto(address);
  await quiet(page);
  expect(await read()).toEqual(before);

  // All of them go in one step, which leaves the time; one step back is one step less.
  if (isMobile) await opener(page).tap();
  await page.getByRole('button', { name: '清除全部筛选' }).click();
  if (isMobile) await sheet(page).getByRole('button', { name: '完成' }).tap();
  await expect(lead(page)).toContainText(/^近 7 天/);
  expect(query(page)).toEqual({ time: 'd7', unit: 'week', state: 'open', sort: '-batches' });
  await page.goBack();
  await expect(lead(page)).toContainText('krepi，Claude Code 2 · north-2，近 7 天');
  // What the page does not know counts as not chosen.
  await page.goto('/usage?time=2026-13-01&project=nobody&account=9&unit=euro&source=both');
  await expect(lead(page)).toContainText('从 12-21 起一共 $1,428。');
  // A day that was before all this is known, and has no figure, which is not 0.
  await page.goto('/usage?time=2026-11-01');
  await expect(lead(page)).toHaveText('11-01 没有数，数从 12-21 起。');
  await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile] b')).toHaveText(Array(5).fill('—'));
  await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile]')).toContainText(Array(5).fill('没有数'));
  await expect(page.getByRole('navigation', { name: '跳到' }).getByRole('link')).toHaveText(['每个任务按批、阶段、token 看', '项目会话按小时、按天看']);
  await noSidewaysScroll(page);
});

test('several projects and accounts at once, and one kind of session, laid out in a card', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has them in the panel');
  await open(page);
  const card = page.getByTestId('usage-filters'), project = (name: string) => card.getByRole('group', { name: /^项目/ }).getByRole('button', { name, exact: true }), clear = card.getByRole('button', { name: '清除全部筛选' });
  await expect(clear).toHaveAttribute('aria-disabled', 'true');
  // In the site's order, whichever was pressed first.
  await project('koine').click();
  await project('krepi').click();
  expect(query(page)).toEqual({ project: 'krepi,koine' });
  for (const [name, on] of [['krepi', 'true'], ['koine', 'true'], ['kalyx', 'false']]) await expect(project(name)).toHaveAttribute('aria-pressed', on);
  await expect(lead(page)).toContainText('krepi、koine，从 12-21 起一共 $783。');
  await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile] b').first()).toHaveText('$783');
  await expect(leads(page).locator('h2')).toHaveText('2 个项目的项目会话，按时间');
  await expect(page.locator('[data-share] button[aria-pressed="true"]')).toHaveText(['krepi', 'koine']);
  await expect(page.locator('[data-share]')).toHaveCount(5);
  await card.getByRole('group', { name: /^账号/ }).getByRole('button', { name: /^Claude Code 1/ }).click();
  await card.getByRole('radiogroup', { name: '来源' }).getByRole('radio', { name: '子代理' }).click();
  expect(query(page)).toEqual({ source: 'agents', project: 'krepi,koine', account: '1' });
  await expect(lead(page)).toContainText('krepi、koine，Claude Code 1 · alpha，只算子代理，从 12-21 起一共');
  // How much of it the agents used cannot be told then, for the rest is not counted.
  await expect(tile(page, 'agents')).toHaveText('—');
  await expect(rows(page).first().locator('[data-of="agents"]')).toHaveText('—');
  await expect(page.getByTestId('usage-table-notes')).toContainText('批数与活动小时是整个任务的，不随时间、来源与账号变。');
  // Each was a step; pressed once more one is taken away; and all of them together.
  await page.goBack();
  await expect.poll(() => query(page)).toEqual({ project: 'krepi,koine', account: '1' });
  await project('koine').click();
  expect(query(page)).toEqual({ project: 'krepi', account: '1' });
  await clear.click();
  expect(query(page)).toEqual({});
  await expect(clear).toHaveAttribute('aria-disabled', 'true');
  // It wraps, and stands out of nothing.
  for (const width of [768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await fitsAgain(page);
    const out = await card.evaluate(box => [...box.querySelectorAll('button, input, select')].filter(e => { const [a, b] = [e, box].map(x => x.getBoundingClientRect()); return a.right > b.right || a.left < b.left; }).map(e => e.textContent));
    expect(out, `${width}`).toEqual([]);
  }
});

test('the time goes back and on by a stretch, and one of one’s own has two ends', async ({ page, isMobile }) => {
  await open(page, '/usage?time=2026-12-22');
  const back = page.getByRole('button', { name: '往前一段' }), on = page.getByRole('button', { name: '往后一段' }), stretch = page.getByTestId('usage-stretch');
  await expect(stretch).toHaveText(isMobile ? '12-22 周二 全天' : '12-22 周二');
  await back.click();
  expect(query(page)).toEqual({ time: '2026-12-21' });
  // There is nothing before it.
  await expect(back).toHaveAttribute('aria-disabled', 'true');
  await back.click({ force: true });
  expect(query(page)).toEqual({ time: '2026-12-21' });
  for (let day = 22; day <= 27; day++) await on.click();
  expect(query(page)).toEqual({ time: '2026-12-27' });
  await on.click();
  expect(query(page)).toEqual({ time: 'today' });
  await expect(on).toHaveAttribute('aria-disabled', 'true');
  // A stretch that goes with the clock comes back to being one.
  await page.goto('/usage?time=h24&project=krepi');
  await back.click();
  expect(query(page)).toEqual({ time: 'custom', from: '2026-12-26T08', to: '2026-12-27T08', project: 'krepi' });
  await expect(stretch).toHaveText('12-26 08:00 至 12-27 08:00');
  await on.click();
  expect(query(page)).toEqual({ time: 'h24', project: 'krepi' });

  await page.goto('/usage?time=2026-12-24');
  if (isMobile) await opener(page).tap();
  const ends = page.getByTestId('usage-ends'), day = (word: string) => ends.getByLabel(`${word}的日期`), hour = (word: string) => ends.getByLabel(`${word}的钟点`);
  expect([await day('起').inputValue(), await hour('起').inputValue(), await day('止').inputValue(), await hour('止').inputValue()]).toEqual(['2026-12-24', '00', '2026-12-24', '24']);
  await hour('起').selectOption('09:00');
  await day('止').fill('2026-12-26');
  await hour('止').selectOption('12:00');
  expect(query(page)).toEqual({ time: 'custom', from: '2026-12-24T09', to: '2026-12-26T12' });
  await expect(lead(page)).toContainText('12-24 09:00 至 12-26 12:00 一共 $144。');
  // What is no stretch says so and changes nothing.
  await day('起').fill('2026-12-26');
  await hour('起').selectOption('12:00');
  expect([await day('起').inputValue(), await hour('起').inputValue()]).toEqual(['2026-12-26', '12']);
  await expect(ends.getByRole('alert')).toHaveText('起要早于止，数还是原来那一段的。');
  expect(query(page)).toEqual({ time: 'custom', from: '2026-12-26T09', to: '2026-12-26T12' });
  await day('起').fill('');
  await expect(ends.getByRole('alert')).toHaveText('日期没有写全，数还是原来那一段的。');
  await day('起').fill('2026-12-24');
  await expect(ends.getByRole('alert')).toHaveCount(0);
  await ends.getByRole('button', { name: '到现在' }).click();
  expect(query(page)).toEqual({ time: 'custom', from: '2026-12-24T12' });
  await expect(ends.getByLabel('止的日期')).toHaveCount(0);
  await expect(ends.getByRole('button', { name: '到现在' })).toHaveAttribute('aria-pressed', 'true');
  await ends.getByRole('button', { name: '到现在' }).click();
  expect(query(page)).toEqual({ time: 'custom', from: '2026-12-24T12', to: '2026-12-28T09' });
  await ends.getByRole('button', { name: '到现在' }).click();
  // A date that is typed is one step, however many days it was on the way.
  if (!isMobile) {
    await day('起').focus();
    await page.keyboard.type('12252026');
    await expect.poll(() => query(page)).toEqual({ time: 'custom', from: '2026-12-25T12' });
    await page.goBack();
    await expect.poll(() => query(page)).toEqual({ time: 'custom', from: '2026-12-24T12' });
    await expect(day('起')).toHaveValue('2026-12-24');
    // Back may come before the page has drawn what was written: a slow machine takes its time for that.
    const slow = await page.context().newCDPSession(page);
    await slow.send('Emulation.setCPUThrottlingRate', { rate: 20 });
    await page.evaluate(`new Promise(done => {
      const input = document.querySelector('[aria-label="起的日期"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '2026-12-25');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      const back = () => (location.search.includes('2026-12-25') ? (history.back(), done()) : queueMicrotask(back));
      back();
    })`);
    await expect.poll(() => query(page)).toEqual({ time: 'custom', from: '2026-12-24T12' });
    await slow.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await expect(day('起')).toHaveValue('2026-12-24');
  }
  await noSidewaysScroll(page);
});

test('the two ends stay in sight, with the focus, when they come to be those of today', async ({ page, isMobile }) => {
  await open(page, '/usage?time=2026-12-27');
  if (isMobile) await opener(page).tap();
  const times = (isMobile ? sheet(page) : page.getByTestId('usage-filters')).getByRole('radiogroup', { name: '时间' }), ends = page.getByTestId('usage-ends'), day = (word: string) => ends.getByLabel(`${word}的日期`), hour = (word: string) => ends.getByLabel(`${word}的钟点`);
  const today = async () => {
    await expect.poll(() => query(page)).toEqual({ time: '2026-12-28' });
    await expect(lead(page)).toHaveText('今天到 08:03 为止一共 $8.5。都是任务会话。');
    await expect(times.getByRole('radio', { name: /^自定义/ })).toHaveAttribute('aria-checked', 'true');
  };
  // From yesterday on to a part of today: on the way it is all of today.
  await day('起').fill('2026-12-28');
  await expect(ends.getByRole('alert')).toHaveText('起要早于止，数还是原来那一段的。');
  await day('止').fill('2026-12-28');
  await today();
  await expect(day('止')).toBeFocused();
  await hour('起').selectOption('06:00');
  await expect.poll(() => query(page)).toEqual({ time: 'custom', from: '2026-12-28T06', to: '2026-12-28T24' });
  // And from a part of today to all of it.
  await hour('起').focus();
  await hour('起').selectOption('00:00');
  await today();
  await expect(hour('起')).toBeFocused();
  expect([await day('起').inputValue(), await hour('起').inputValue(), await day('止').inputValue(), await hour('止').inputValue()]).toEqual(['2026-12-28', '00', '2026-12-28', '24']);
  // 今天 itself goes with the clock, and has no ends to write.
  await times.getByRole('radio', { name: /^今天/ }).click();
  await expect.poll(() => query(page)).toEqual({ time: 'today' });
  await expect(ends).toHaveCount(0);
});

/**
 * In the page: in how many lines the text of an element is. A box of its own has one rectangle however often its text folds, and two pieces of
 * text in a line need not have one top, by the font: one is in a new line when its middle is under the line before.
 */
const LINES = `(e => {
  const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), rects = [];
  while (walk.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(walk.currentNode);
    rects.push(...range.getClientRects());
  }
  let lines = 0, end = -Infinity;
  for (const { top, bottom } of rects.sort((a, b) => a.top - b.top)) if ((top + bottom) / 2 > end) [lines, end] = [lines + 1, bottom];
  return lines;
})`;
test('the row of a phone has its two ends in whole lines, however narrow it is', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a wide window has them laid out');
  await open(page, '/usage?time=custom&from=2026-12-26T09&to=2026-12-28T18&source=main&project=krepi');
  const stretch = page.getByTestId('usage-stretch');
  await expect(stretch).toHaveText('12-26 09:00 至 12-28 18:00');
  for (const width of [360, 375, 390, 393, 402]) {
    await page.setViewportSize({ width, height: 800 });
    await fitsAgain(page);
    // Each of the two in one line; both between the arrows where there is room, else in a line of their own; and nothing over anything else.
    const seen = await page.evaluate(`(() => {
      const box = document.querySelector('[data-testid="usage-stretch"]'), lines = [...box.children, box].map(${LINES}), card = box.parentElement.getBoundingClientRect();
      const all = [...box.children, ...box.parentElement.querySelectorAll('button')].map(e => e.getBoundingClientRect());
      const over = all.some((a, i) => a.left < card.left || a.right > card.right || all.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      return [lines, over, all[0].top > all[2].bottom];
    })()`);
    expect(seen, `${width}`).toEqual([[1, 1, width < 400 ? 1 : 2], false, width < 400]);
  }
});

test('the row of a phone has all its buttons in one line in January too, when its ends have their years', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a wide window has them laid out');
  await open(page, '/usage?time=d7&project=krepi');
  await page.clock.setFixedTime(Date.parse('2027-01-04T16:12:00Z'));
  await page.reload();
  const stretch = page.getByTestId('usage-stretch');
  await expect(stretch).toHaveText('2026-12-28 08:00 至现在');
  /** In how many lines each of the two is and both are, how many rows of buttons there are, and whether anything is over something else or out of the card. */
  const seen = () => page.evaluate(`(() => {
    const box = document.querySelector('[data-testid="usage-stretch"]'), card = box.parentElement.getBoundingClientRect(), of = list => [...list].map(e => e.getBoundingClientRect());
    const buttons = of(box.parentElement.querySelectorAll('button')), all = [...of(box.children), ...buttons];
    const over = all.some((a, i) => a.left < card.left || a.right > card.right || all.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom - 1 && b.top < a.bottom - 1));
    return [[...box.children, box].map(${LINES}), new Set(buttons.map(b => b.top)).size, over];
  })()`) as Promise<[lines: number[], rows: number, over: boolean]>;
  for (const [address, text] of [['time=d7', '2026-12-28 08:00 至现在'], ['time=d30', '2026-12-05 08:00 至现在'], ['time=2026-12-30', '2026-12-30 周三 全天'], ['time=custom&from=2026-12-26T09&to=2026-12-28T18', '2026-12-26 09:00 至 2026-12-28 18:00']]) {
    await page.goto(`/usage?${address}&project=krepi`);
    await expect(stretch).toHaveText(text);
    for (const width of [360, 390, 402, 430, 440, 480]) {
      await page.setViewportSize({ width, height: 800 });
      await fitsAgain(page);
      expect(await seen(), `${text} ${width}`).toEqual([[1, 1, width < 480 ? 1 : 2], 1, false]);
    }
  }
  // Nor do they fold between the arrows where all is written larger; there the buttons may need a second line.
  await page.setViewportSize({ width: 500, height: 800 });
  for (const size of ['130%', '150%']) {
    await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
    await fitsAgain(page);
    const [lines, , over] = await seen();
    expect([lines, over], size).toEqual([[1, 1, 2], false]);
  }
});

test('the panel shuts where a phone becomes wide, and is there again after a reload, one step in both', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a wide window has them laid out');
  const size = page.viewportSize()!;
  await open(page, '/usage?project=krepi');
  await opener(page).tap();
  await expect(sheet(page)).toHaveAccessibleDescription('管这一页上所有的数。选了就生效，“完成”只是收起。');
  await sheet(page).getByRole('radio', { name: /^7 天/ }).tap();
  await expect.poll(() => query(page)).toEqual({ project: 'krepi', time: 'd7' });
  await page.setViewportSize({ width: 1024, height: 600 });
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByTestId('usage-filters').getByRole('radio', { name: '7 天' })).toHaveAttribute('aria-checked', 'true');
  expect(query(page)).toEqual({ project: 'krepi', time: 'd7' });
  // It stays shut when it is narrow again.
  await page.setViewportSize(size);
  await expect(opener(page)).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await page.goBack();
  await expect.poll(() => query(page)).toEqual({ project: 'krepi' });

  await opener(page).tap();
  await sheet(page).getByRole('radio', { name: /^今天/ }).tap();
  await expect.poll(() => query(page)).toEqual({ project: 'krepi', time: 'today' });
  await page.reload();
  await expect(sheet(page).getByRole('radio', { name: /^今天/ })).toHaveAttribute('aria-checked', 'true');
  await sheet(page).getByRole('button', { name: '完成' }).tap();
  await expect(sheet(page)).toHaveCount(0);
  expect(query(page)).toEqual({ project: 'krepi', time: 'today' });
  await page.goBack();
  await expect.poll(() => query(page)).toEqual({ project: 'krepi' });
  await expect(sheet(page)).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`the panel of the filters of a phone is one step of the history (${theme})`, async ({ page, isMobile }, info) => {
    test.skip(!isMobile, 'a wide window has them laid out');
    await page.setViewportSize({ width: 402, height: 874 });
    await open(page, `/usage?theme=${theme}`);
    const list = sheet(page).getByRole('radiogroup', { name: '时间' }), done = sheet(page).getByRole('button', { name: '完成' }), clear = sheet(page).getByRole('button', { name: '清除全部筛选' });
    const several = (name: RegExp, one: string) => sheet(page).getByRole('group', { name }).getByRole('button', { name: one });
    // Why there is nothing to compare with stands on the page, for a finger has no title to read.
    await expect(page.getByRole('button', { name: '对比上一时段' })).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('usage-under')).toHaveText('“全部”没有上一时段可比');
    await opener(page).tap();
    await expect(list.getByRole('radio')).toHaveText([/^今天12-28 至现在$/, /^本周12-28 至现在$/, /^7 天12-21 08:00 至现在$/, /^30 天11-28 08:00 至现在$/, /^本月12-01 至现在$/, /^全部12-21 至现在$/, /^自定义自己选开始和结束$/]);
    await expect(list.getByRole('radio', { name: /^全部/ })).toBeFocused();
    await expect(clear).toHaveAttribute('aria-disabled', 'true');
    // The times, the comparison and the unit stand over the two buttons, each as high as a finger.
    const foot = (await done.boundingBox())!;
    for (const part of [...await list.getByRole('radio').all(), sheet(page).getByRole('button', { name: '对比上一时段' }), ...await sheet(page).getByRole('radiogroup', { name: '单位' }).getByRole('radio').all()]) {
      const box = (await part.boundingBox())!;
      expect([box.height >= 44, box.y + box.height < foot.y]).toEqual([true, true]);
    }
    expect(foot.y + foot.height).toBeLessThanOrEqual(874);
    // Each press has its effect at once, behind the panel, and what is behind it does not move.
    await list.getByRole('radio', { name: /^7 天/ }).tap();
    await expect(lead(page)).toContainText('近 7 天一共 $1,202。');
    await sheet(page).getByRole('button', { name: '对比上一时段' }).tap();
    await expect(page.locator('body')).toHaveAttribute('data-scroll-locked', /.*/);
    await page.screenshot({ path: `${info.project.outputDir}/screens/usage-filter-phone-${theme}.png`, animations: 'disabled' });
    await sheet(page).getByRole('radiogroup', { name: '来源' }).getByRole('radio', { name: '子代理' }).tap();
    await several(/^项目/, 'krepi').tap();
    await several(/^项目/, 'kosmo').tap();
    await several(/^账号/, 'Claude Code 1 · alpha').tap();
    await done.tap();
    await expect(sheet(page)).toHaveCount(0);
    await expect(opener(page)).toBeFocused();
    await expect(opener(page)).toHaveAccessibleName('筛选，选了 3 样');
    const chosen = { theme, time: 'd7', source: 'agents', project: 'krepi,kosmo', account: '1', cmp: '1' };
    expect(query(page)).toEqual(chosen);
    await expect(page.getByRole('list', { name: '选了的筛选' }).getByRole('button')).toHaveText(['只算子代理', 'krepi', 'kosmo', 'Claude Code 1 · alpha']);
    // Of the agents alone a task does not say which part of it is theirs.
    await expect(rows(page).first().locator('[data-of="hours"]')).toBeVisible();
    await expect(rows(page).locator('[data-of="agents"]')).toHaveCount(0);
    // All of it was one step, there and back, with the panel shut.
    await page.goBack();
    await expect.poll(() => query(page)).toEqual({ theme });
    await expect(sheet(page)).toHaveCount(0);
    await page.goForward();
    await expect.poll(() => query(page)).toEqual(chosen);
    await expect(sheet(page)).toHaveCount(0);

    // Back shuts it too, and takes back what was chosen in it.
    await opener(page).tap();
    await clear.tap();
    await expect.poll(() => query(page)).toEqual({ theme, time: 'd7', cmp: '1' });
    await expect(clear).toHaveAttribute('aria-disabled', 'true');
    await page.goBack();
    await expect(sheet(page)).toHaveCount(0);
    expect(query(page)).toEqual(chosen);
    await expect(opener(page)).toBeFocused();
    // Shut without a change, or with one that was taken back, it was no step at all; beside it, Escape and the handle do the same as the button.
    const handle = async () => {
      // The panel is not to be drawn while it still comes up, which it tells by the clock, and that stands still here.
      await page.clock.setFixedTime(NOW + 2_000);
      const box = (await sheet(page).boundingBox())!, cdp = await page.context().newCDPSession(page), x = box.x + box.width / 2;
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...ys: number[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: ys.map(y => ({ x, y })) });
      await touch('touchStart', box.y + 12);
      for (let i = 1; i <= 10; i++) await touch('touchMove', box.y + 12 + i * 45);
      await touch('touchEnd');
    };
    const ways: [way: string, out: () => Promise<void>][] = [['the button', () => done.tap()], ['Escape', () => page.keyboard.press('Escape')], ['beside it', () => page.touchscreen.tap(200, 30)], ['the handle', handle]];
    for (const [way, out] of ways) {
      await opener(page).tap();
      await expect(list.getByRole('radio', { name: /^7 天/ })).toBeFocused();
      await list.getByRole('radio', { name: /^今天/ }).tap();
      await expect.poll(() => query(page)).toMatchObject({ time: 'today' });
      await list.getByRole('radio', { name: /^7 天/ }).tap();
      await expect.poll(() => query(page)).toEqual(chosen);
      await out();
      await expect(sheet(page), way).toHaveCount(0);
      await expect(opener(page), way).toBeFocused();
      expect(query(page), way).toEqual(chosen);
    }
    await page.goBack();
    await expect.poll(() => query(page)).toEqual({ theme });
    await page.goForward();
    await expect.poll(() => query(page)).toEqual(chosen);

    // One of them can be taken away on the page itself, and the focus goes on to the next one, after the last to what opens them all.
    const drop = (word: string) => page.getByRole('button', { name: `去掉：${word}` });
    await drop('krepi').tap();
    await expect.poll(() => query(page)).toEqual({ ...chosen, project: 'kosmo' });
    await expect(drop('krepi')).toHaveCount(0);
    await expect(drop('kosmo')).toBeFocused();
    await drop('Claude Code 1 · alpha').tap();
    await expect(drop('Claude Code 1 · alpha')).toHaveCount(0);
    await expect(opener(page)).toBeFocused();
    await noSidewaysScroll(page);

    // The words of the two buttons stay in them, however large the letters are.
    await opener(page).tap();
    await expect(done).toBeVisible();
    for (const [width, size] of [[402, '130%'], [402, '200%'], [360, '200%']] as const) {
      await page.setViewportSize({ width, height: 874 });
      await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
      const out = await page.evaluate(`[...document.querySelectorAll('[role="dialog"] button')].filter(b => ['清除全部筛选', '完成'].includes(b.textContent)).map(b => {
        const range = document.createRange(), box = b.getBoundingClientRect();
        range.selectNodeContents(b);
        return [...range.getClientRects()].every(r => r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom);
      })`);
      expect(out, `${width} ${size}`).toEqual([true, true]);
    }
  });
}

// --- the stretch before -------------------------------------------------------------------------

for (const theme of ['light', 'dark'] as const) {
  test(`the stretch before is the same in the cells, the charts and their tables (${theme})`, async ({ page }, info) => {
    await open(page, `/usage?theme=${theme}&time=custom&from=2026-12-23T00&to=2026-12-24T24`);
    await expect(page.locator('[data-line]')).toHaveCount(0);
    await page.getByRole('button', { name: '对比上一时段' }).click();
    expect(query(page)).toMatchObject({ cmp: '1' });
    const change = (key: string) => page.locator(`section[aria-labelledby="usage-sum"] [data-tile="${key}"] [data-of="change"]`);
    await expect(change('all')).toHaveText('↓ 少了 21%，上一时段 $690');
    await expect(change('tasks')).toHaveText('↑ 多了 101%，上一时段 $237');
    await expect(change('leads')).toHaveText('↓ 少了 85%，上一时段 $453');
    await expect(page.locator('[data-of="change"]')).toHaveCount(3);
    const days = page.getByTestId('usage-days'), table = page.getByTestId('usage-day-numbers');
    await expect(days.getByTestId('usage-line-key')).toHaveText('上一时段 12-21 至 12-22。');
    await days.getByRole('button', { name: '看数字' }).click();
    await expect(table.locator('[data-of="previous"]')).toHaveText(['$174', '$377', '$63', '$76']);
    // What the line shows, by its height over each day, is what the table has.
    for (const [kind, name, figures] of [['tasks', '任务会话', [174, 63]], ['leads', '项目会话', [377, 76]]] as const) {
      const chart = days.locator(`[data-plot="${name}每天的用量"]`), d = (await chart.locator('[data-line]').getAttribute('d'))!, levels = [...d.matchAll(/(?:,|V)([\d.]+)H/g)].map(m => Number(m[1]));
      const zero = Number(/,([\d.]+)H/.exec((await chart.locator('path[stroke="var(--axis)"]').getAttribute('d'))!)![1]) - 0.5;
      expect(levels).toHaveLength(2);
      expect((zero - levels[0]) / (zero - levels[1]), name).toBeCloseTo(figures[0] / figures[1], 0);
      await chart.focus();
      for (const [key, i, day] of [['Home', 0, '12-21'], ['ArrowRight', 1, '12-22']] as const) {
        await page.keyboard.press(key);
        const line = page.getByTestId('usage-readout').locator('[data-read="previous"]');
        await expect(line).toHaveText(`上一时段 ${day}$${figures[i]}`);
        await expect(table.locator(`[data-row="2026-12-2${3 + i} ${kind}"] [data-of="previous"]`)).toHaveText(`$${figures[i]}`);
      }
      await page.keyboard.press('Escape');
    }
    // The projects' own sessions have it over their sum alone, by the hour.
    await expect(leads(page).locator('[data-line]')).toHaveCount(1);
    await expect(leads(page).locator('[data-lane="all"] + svg [data-line]')).toHaveCount(1);
    await expect(leads(page).getByTestId('usage-line-key')).toHaveText('上一时段 12-21 至 12-22。画在合计上。');
    await leads(page).getByRole('button', { name: '看数字' }).click();
    const sum = (await texts(page.getByTestId('usage-lane-numbers').locator('[data-of="previous"]'))).reduce((n, x) => n + (Number(x!.replace(/[$,]/g, '')) || 0), 0);
    expect(Math.abs(sum - 453)).toBeLessThan(8); // each of the hours is rounded
    await noSidewaysScroll(page);
    await page.screenshot({ path: `${info.project.outputDir}/screens/usage-compare-${info.project.name}-${theme}.png`, fullPage: true, animations: 'disabled' });
  });
}

test('a stretch before that is not all there, or none, says so and has no figure', async ({ page, isMobile }) => {
  await open(page, '/usage?time=custom&from=2026-12-24T09&cmp=1');
  const days = page.getByTestId('usage-days'), change = page.locator('[data-of="change"]'), compare = page.getByRole('button', { name: '对比上一时段' });
  await expect(change).toHaveText(Array(3).fill('上一时段的数不全（从 12-21 起才有），不算涨跌'));
  await expect(days.getByTestId('usage-line-key')).toHaveText('上一时段 12-20 09:00 至 12-24 08:03；数从 12-21 起，以前的没有线；它的最后一个小时按比例折算，是约数。');
  await days.getByRole('button', { name: '看数字' }).click();
  await expect(page.getByTestId('usage-day-numbers').locator('[data-of="previous"]')).toHaveText(['没有数', '没有数', '$174', '$377', '$63', '$76', '$330', '$53', '$71', '$4.0']);
  // Of all of it there is none: the switch is off and says why, and what is chosen after it has it again.
  await choose(page, isMobile, '时间', /^全部/);
  await expect(compare).toHaveAttribute('aria-disabled', 'true');
  await expect(compare).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId(isMobile ? 'usage-under' : 'usage-no-compare')).toHaveText('“全部”没有上一时段可比');
  await expect(change).toHaveCount(0);
  await expect(page.locator('[data-line]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '往前一段' })).toHaveCount(0);
  await choose(page, isMobile, '时间', /^本月/);
  await expect(compare).toHaveAttribute('aria-pressed', 'true');
  await expect(change).toHaveText(Array(3).fill('数从 12-21 起，不算涨跌'));

  // Where nothing is known of any of it there is no line, nor a word of one, and the columns keep their figures.
  await page.goto('/usage?time=2026-12-21&cmp=1');
  const figures = (chart: Locator) => chart.locator('text[font-weight="500"]'), sum = leads(page).locator('[data-lane="all"] + svg');
  await expect(days.getByTestId('usage-line-key')).toHaveText('上一时段 12-20 周日；数从 12-21 起，上一时段没有数，没有线。');
  await expect(leads(page).getByTestId('usage-line-key')).toHaveText('上一时段 12-20 周日；数从 12-21 起，上一时段没有数，没有线。');
  await expect(page.locator('[data-line]')).toHaveCount(0);
  await expect(figures(days.locator('[data-plot]').first())).not.toHaveCount(0);
  await expect(figures(sum)).not.toHaveCount(0);
  // The projects' own sessions used nothing in this one: that they did in the one before is said, for they have no chart.
  await page.goto('/usage?time=2026-12-25&project=krepi&cmp=1');
  await expect(page.getByTestId('usage-no-leads')).toHaveText('krepi，12-25 没有项目会话的用量。上一时段（12-24 周四）用了 $12。');
  await expect(days.locator('[data-line]')).toHaveCount(2);
});

test('less than two days are drawn by the hour', async ({ page }) => {
  await open(page, '/usage?time=2026-12-24&cmp=1');
  const days = page.getByTestId('usage-days'), chart = days.getByRole('slider', { name: /^任务会话每小时的用量/ }), table = page.getByTestId('usage-day-numbers');
  await expect(days.locator('h3')).toHaveText('每小时用了多少');
  await expect(chart).toHaveAttribute('aria-valuemax', '23');
  await expect(days.getByTestId('usage-line-key')).toHaveText('上一时段 12-23 周三。');
  await days.getByRole('button', { name: '看数字' }).click();
  await chart.focus();
  await page.keyboard.press('Home');
  await expect(page.getByTestId('usage-readout').locator('p').first()).toHaveText('12-24 00:00 起一小时，任务会话');
  for (let hour = 1; hour <= 9; hour++) await page.keyboard.press('ArrowRight');
  for (const key of ['all', 'previous', 'krepi']) await expect(table.locator(`[data-row="12-24 09:00 tasks"] [data-of="${key}"]`)).toHaveText((await page.getByTestId('usage-readout').locator(`[data-read="${key}"] b`).textContent())!);
  // An hour in which nothing was used in either of the two is not in the table.
  await expect(table.locator('[data-row="12-24 05:00 leads"]')).toHaveCount(0);
  // The same day by the address of before and as today: one stretch.
  await page.goto('/usage?time=2026-12-28&cmp=1');
  const today = await lead(page).textContent();
  await page.goto('/usage?time=today&cmp=1');
  await expect(lead(page)).toHaveText(today!);
  await expect(days.getByTestId('usage-line-key')).toHaveText('上一时段 12-27 00:00 至 08:03；它的最后一个小时按比例折算，是约数。');
  await expect(chart).toHaveAttribute('aria-valuemax', '8');
});

test('the charts of the days read out what their table has', async ({ page, isMobile }) => {
  await open(page);
  const days = page.getByTestId('usage-days'), chart = days.getByRole('slider', { name: /^任务会话每天的用量/ }), readout = page.getByTestId('usage-readout');
  await days.getByRole('button', { name: '看数字' }).click();
  const table = page.getByTestId('usage-day-numbers');
  await expect(table.locator('[data-row]')).toHaveCount(16);
  await expect(readout).toHaveCount(0);
  await chart.focus();
  for (const [key, day] of [['Home', '12-21'], ['ArrowRight', '12-22'], ['ArrowRight', '12-23'], ['ArrowRight', '12-24'], ['End', '12-28'], ['ArrowLeft', '12-27']]) {
    await page.keyboard.press(key);
    await expect(readout.locator('p').first()).toHaveText(`${day}，任务会话${day === '12-28' ? '，到 08:03 为止' : ''}`);
    const lines = await readout.locator('[data-read]').all();
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      const of = await line.getAttribute('data-read'), value = (await line.locator('b').textContent())!;
      await expect(table.locator(`[data-row="2026-${day} tasks"] [data-of="${of}"]`)).toHaveText(value);
      expect(await chart.getAttribute('aria-valuetext')).toContain(`${of === 'all' ? '合计' : of} ${value}`);
    }
  }
  await page.keyboard.press('Escape');
  await expect(readout).toHaveCount(0);

  // The fourth of the eight columns of the other chart: a click takes the day, a tap reads it first.
  await expect(table.locator('[data-of="before"]').filter({ hasText: '$' })).toHaveText(['$203', '$21', '$15', '$4.0']);
  const other = days.getByRole('slider', { name: /^项目会话每天的用量/ }), at = (await other.boundingBox())!;
  const place = { x: (at.width * 3.5) / 8, y: 80 };
  if (isMobile) {
    await other.tap({ position: place });
    await expect(readout).toContainText('12-24，项目会话');
    await expect(readout.locator('[data-read="before"] b')).toHaveText('$4.0');
    expect(query(page)).toEqual({});
    await readout.getByRole('button', { name: '只看这一天' }).tap();
  } else {
    await other.hover({ position: place });
    await expect(readout).toContainText('12-24，项目会话');
    await expect(readout.locator('[data-read="before"] b')).toHaveText('$4.0');
    await other.click({ position: place });
  }
  expect(query(page)).toEqual({ time: '2026-12-24' });
  await expect(lead(page)).toContainText('12-24 一共 $162。');
  await noSidewaysScroll(page);
});

test('a project, and an account, by a click on its line', async ({ page, isMobile }) => {
  await open(page);
  await page.locator('[data-share="koine"] button').click();
  expect(query(page)).toEqual({ project: 'koine' });
  await expect(tile(page, 'tasks')).toHaveText('没有');
  await expect(page.getByTestId('usage-no-tasks')).toHaveText('koine 还没有任务会话。');
  await expect(page.locator('[data-share]')).toHaveCount(5); // the others stay in sight
  // Another one is chosen in its place, not beside it.
  await page.locator('[data-share="kalyx"] button').click();
  expect(query(page)).toEqual({ project: 'kalyx' });
  await page.locator('[data-share="koine"] button').click();
  // Once more, and the page stays where it is now, not where it was when it last had all of them.
  await page.locator('[data-share="koine"]').evaluate((e: any) => e.scrollIntoView({ block: 'start' }));
  const at = (await page.locator('[data-share="koine"]').boundingBox())!.y;
  await page.locator('[data-share="koine"] button').evaluate((e: any) => e.click());
  expect(query(page)).toEqual({});
  await expect(page.getByTestId('usage-no-tasks')).toHaveCount(0);
  expect(Math.abs((await page.locator('[data-share="koine"]').boundingBox())!.y - at)).toBeLessThan(isMobile ? 110 : 60); // a line more above it, and on a phone the chip, but not the hundreds up to there
  await page.getByRole('radio', { name: '按账号' }).click();
  await choose(page, isMobile, '单位', '占周额度');
  await expect(page.locator('[data-share="账号 3"]')).toHaveText('Claude Code 3 · gamma没有读数没有读数没有');
  await page.locator('[data-share="账号 3"] button').click();
  await expect(tile(page, 'all')).toHaveText('没有读数'); // and not 0
  await expect(lead(page)).toContainText('说不出占周额度多少');
});

test("a task's figures: the course by the hour, the next one, and the way back", async ({ page, isMobile }) => {
  await open(page, '/usage?project=krepi&state=open');
  await expect(rows(page)).toHaveCount(4);
  await page.evaluate('window.sameDocument = true');
  await page.locator(`[data-open="${K}/T02"]`).click();
  const course = panel(page).getByRole('slider', { name: /^按小时的走势/ }), readout = panel(page).getByTestId('usage-readout');
  await panel(page).getByRole('button', { name: '看数字' }).click();
  await course.focus();
  await page.keyboard.press('Home');
  await expect(readout.locator('p').first()).toHaveText('12-23 08:00 起一小时');
  for (const key of ['all', 'main', 'agents']) await expect(panel(page).locator(`[data-row="0"] [data-of="${key}"]`)).toHaveText((await readout.locator(`[data-read="${key}"] b`).textContent())!);
  // The first Escape puts the reading away.
  await page.keyboard.press('Escape');
  await expect(readout).toHaveCount(0);
  await expect(panel(page)).toBeVisible();

  await panel(page).getByRole('button', { name: '下一个' }).click();
  await expect(panel(page)).toContainText('第 2 个，共 4 个');
  await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('远程构建缓存');
  await expect(panel(page).getByRole('button', { name: '上一个' })).toHaveAttribute('aria-disabled', 'false');
  for (const name of ['上一个', '下一个', '关闭']) {
    const { width, height } = (await panel(page).getByRole('button', { name }).boundingBox())!;
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  }
  // Back closes it, however many were looked at, and the filters are as they were.
  await page.goBack();
  await expect(panel(page)).toHaveCount(0);
  expect(query(page)).toEqual({ project: 'krepi', state: 'open' });
  await expect(rows(page)).toHaveCount(4);
  await page.locator(`[data-open="${K}/T03"]`).click();
  await panel(page).getByRole('button', { name: '关闭' }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator(`[data-open="${K}/T03"]`)).toBeFocused();
  expect(query(page)).toEqual({ project: 'krepi', state: 'open' });
  expect(await page.evaluate('window.sameDocument')).toBe(true);

  // By a link from elsewhere; of a task that was closed before all this there is nothing.
  await page.goto(`/usage?task=${K}/T01`);
  await expect(panel(page).getByTestId('usage-nothing')).toHaveText('它在 2026-11-05 关闭，这份数从 12-21 起，不含它。');
  await expect(panel(page).getByRole('button', { name: '下一个' })).toHaveCount(0);
  await panel(page).getByRole('button', { name: '关闭' }).click();
  await expect(panel(page)).toHaveCount(0);
  expect([new URL(page.url()).pathname, query(page)]).toEqual(['/usage', {}]);
  if (isMobile) await noSidewaysScroll(page);

  // The seventh is not in a phone's list yet: closing it leads to what opens the rest.
  if (!isMobile) return;
  await page.locator('[data-open]').first().tap();
  for (let i = 0; i < 6; i++) await panel(page).getByRole('button', { name: '下一个' }).tap();
  await expect(panel(page)).toContainText('第 7 个，共 8 个');
  await panel(page).getByRole('button', { name: '关闭' }).tap();
  await expect(page.getByRole('button', { name: '另有 2 个' })).toBeFocused();
});

test('the ways down the page keep their words in one line and within the button, whatever the size of the letters', async ({ page, isMobile }) => {
  await openMany(page);
  const ways = page.getByRole('navigation', { name: '跳到' }).getByRole('link');
  await expect(ways).toHaveCount(2);
  for (const size of ['100%', '130%', '200%']) {
    await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
    // Each run of text by itself: how many lines it has, and whether it stands out of what one sees as the button.
    const out = await ways.evaluateAll(all => all.flatMap(way => {
      const box = way.getBoundingClientRect(), range = way.ownerDocument.createRange();
      return [...way.childNodes].flatMap(node => {
        range.selectNodeContents(node);
        const lines = [...range.getClientRects()];
        return new Set(lines.map(r => Math.round(r.top))).size > 1 || lines.some(r => r.top < box.top || r.bottom > box.bottom || r.left < box.left || r.right > box.right) ? [node.textContent] : [];
      });
    }));
    expect(out, size).toEqual([]);
    await noSidewaysScroll(page);
  }
  if (isMobile) await expect(ways.first()).toHaveText(/^每个任务\s*\d+$/, { useInnerText: true });
});

test('a long name of an account, and larger letters, leave every name its room, and a figure without an account says so', async ({ page, isMobile }) => {
  const named = { ...sessions, accounts: sessions.accounts.map(a => (a.name === '账号 2' ? { ...a, short: 'over-the-hill' } : a)) };
  await open(page, '/usage?unit=week', { ...sample, accounts: sample.accounts.map(a => (a.name === '账号 2' ? { ...a, perPercent: null } : a)) }, { sessions: named });
  await expect(rows(page).first().locator('[data-of="without"]')).toHaveText('不含 Claude Code 2 · over-the-hill');
  for (const by of ['按项目', '按账号']) for (const size of isMobile ? ['100%', '130%', '200%'] : ['100%']) {
    await page.getByRole('radio', { name: by }).click();
    await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
    // Neither cut off nor under its bar.
    const cut = await page.evaluate(`[...document.querySelectorAll('[data-share]')].flatMap(row => {
      const name = row.querySelector('[role="rowheader"]'), at = name.getBoundingClientRect(), bar = row.querySelector('[data-bar]').getBoundingClientRect();
      return [...name.querySelectorAll('.truncate')].some(e => e.scrollWidth > e.clientWidth + 1) || (${isMobile} && bar.top < at.bottom) ? [name.textContent] : [];
    })`);
    expect(cut, `${by} ${size}`).toEqual([]);
    await noSidewaysScroll(page);
  }
});

test('more than a hundredth that belongs to nobody stands above all, and what stood still says since when', async ({ page }) => {
  await open(page, '/usage', { ...stray, at: '2026-12-28T14:40:00Z', readAt: '2026-12-28T13:10:00Z' });
  await expect(page.getByTestId('usage-notes').locator('p')).toHaveText([
    '数停在 12-28 06:40：Mac 上的采集程序从那以后没有再传来。', '用量的库停在 12-28 05:10：那以后的用量不在里面。', '没有对上任务或项目的有 $18，占全部的 1.2%，不在下面的数里。',
  ]);
});

test('no report yet, an older server, and one that cannot be read, each in its own words and none of them 0', async ({ page }) => {
  const { serve, asked } = await open(page, '/usage', error(404, 'no usage report yet'));
  const missing = page.getByTestId('usage-missing');
  await expect(missing).toContainText('还没有收到用量');
  await expect(page.locator('main')).not.toContainText('$0');
  for (const [answer, said] of [[error(404, 'not found'), '网站的服务还是旧的一版'], [{ status: 200, body: JSON.stringify({ ...sample, v: 3 }) }, '网站要更新'], [error(401, 'login required'), '登录过期了'], [error(500, 'x'), '现在读不到用量']] as const) {
    serve(answer);
    await page.reload();
    await expect(missing).toContainText(said);
  }
  serve(sample);
  await missing.getByRole('button', { name: '再试一次' }).click();
  await expect(lead(page)).toContainText('$1,428');
  // The page comes to the front again: nothing new, then nothing at all, and what was read stays.
  const front = () => page.evaluate("document.dispatchEvent(new Event('visibilitychange'))");
  const before = asked.length;
  await front();
  await expect.poll(() => asked.length).toBe(before + 1);
  expect(asked.at(-1)!.headers()['if-none-match']).toMatch(/^W\//);
  await expect(page.getByTestId('usage-notes')).toHaveCount(0);
  serve(error(500, 'x'));
  await front();
  await expect(page.getByTestId('usage-notes')).toHaveText('现在读不到新的一份，下面是 12-28 08:12 读到的一份。');
  await expect(lead(page)).toContainText('$1,428');
});

// --- Antigravity beside Claude Code -----------------------------------------------------------------

/** Those that are asked for of each product, as the card or the open panel has them. */
const accounts = (where: Locator) => where.getByRole('group', { name: '账号，可以选几个' });
for (const theme of ['light', 'dark'] as const) {
  test(`a product is chosen with its own accounts, and stands in the address and in the first sentence (${theme})`, async ({ page, isMobile }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await open(page, '/usage', wide, named);
    await expect(lead(page)).toContainText('从 12-21 起一共 $1,480。');
    await expect(tile(page, 'tasks')).toHaveText('$889');
    const shot = (name: string, fullPage: boolean) => page.screenshot({ path: `${info.project.outputDir}/screens/${name}-${info.project.name}-${theme}.png`, fullPage, animations: 'disabled' });
    await shot('usage-both', true);
    if (isMobile) await opener(page).tap();
    const where = isMobile ? sheet(page) : page.getByTestId('usage-filters'), product = (name: string) => where.getByRole('radiogroup', { name: '产品' }).getByRole('radio', { name, exact: true });
    await expect(where.getByRole('radiogroup').filter({ hasText: /Antigravity|子代理/ })).toHaveText(['全部Claude CodeAntigravity', '全部主会话子代理']); // before the kinds of session
    await expect(accounts(where).getByRole('group')).toHaveText([/^Claude CodeClaude Code 1 · alphaClaude Code 2 · north-2Claude Code 3 · gamma$/, /^AntigravityAntigravity 1 · west-1Antigravity 2$/]);
    await accounts(where).getByRole('button', { name: /^Claude Code 2/ }).click();
    await accounts(where).getByRole('button', { name: /^Antigravity 1/ }).click();
    expect(query(page)).toEqual({ account: '2,a1' });
    // Another product, and the account that is of none of it is chosen no more; the focus stays where it was pressed.
    await product('Antigravity').click();
    expect(query(page)).toEqual({ product: 'antigravity', account: 'a1' });
    await expect(product('Antigravity')).toBeFocused();
    await expect(accounts(where).getByRole('group')).toHaveCount(1);
    await shot('usage-product', false);
    await product('Claude Code').click();
    expect(query(page)).toEqual({ product: 'claude' });
    if (isMobile) {
      await sheet(page).getByRole('button', { name: '完成' }).tap();
      await expect(sheet(page)).toHaveCount(0);
      await expect(opener(page)).toHaveAccessibleName('筛选，选了 1 样');
    }
    await expect(lead(page)).toContainText('只算 Claude Code，从 12-21 起一共 $1,428。');
    await expect(tile(page, 'tasks')).toHaveText('$844');
    await noSidewaysScroll(page);
    // An address brings it back, and what takes all away takes this away.
    await page.goto('/usage?account=a1&product=antigravity');
    await expect(lead(page)).toContainText('Antigravity 1 · west-1，只算 Antigravity，从 12-21 起一共 $44。');
    if (isMobile) {
      await page.getByRole('button', { name: '去掉：只算 Antigravity' }).tap();
      expect(query(page)).toEqual({ account: 'a1' });
      await expect(page.getByRole('button', { name: '去掉：只算 Antigravity' })).toHaveCount(0); // the next one moves to its place
      await page.getByRole('button', { name: '去掉：Antigravity 1 · west-1' }).tap();
    } else await page.getByTestId('usage-filters').getByRole('button', { name: '清除全部筛选' }).click();
    await expect.poll(() => query(page)).toEqual({});
    await expect(lead(page)).toContainText('一共 $1,480。');
    // The accounts of two products wrap in the card, and stand out of nothing.
    if (!isMobile) for (const width of [768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await fitsAgain(page);
      expect(await page.getByTestId('usage-filters').evaluate(box => [...box.querySelectorAll('button')].filter(e => { const [a, b] = [e, box].map(x => x.getBoundingClientRect()); return a.right > b.right || a.left < b.left; }).length), `${width}`).toBe(0);
      // Those of the second product begin a line of their own where the first ones do, and the line between the two is cut off there.
      const [first, second] = await accounts(page.getByTestId('usage-filters')).getByRole('group').evaluateAll(all => all.map(e => { const { left, top } = e.querySelector('button')!.getBoundingClientRect(); return { left, top }; }));
      if (width !== 1024) expect(second.top > first.top, `${width}`).toBe(width === 768);
      if (second.top > first.top) expect(second.left, `${width}`).toBeCloseTo(first.left, 0);
      expect(await page.evaluate(`(() => {
        const box = document.querySelector('[data-testid="usage-filters"] [role="group"][aria-label^="账号"]');
        return [getComputedStyle(box).clipPath, getComputedStyle(box.lastElementChild, '::before').left];
      })()`)).toEqual(['inset(-8px)', '-12px']);
    }
  });
}

test('a percent of a week of the one product stands in no sum with the other, and what is not known is no 0', async ({ page, isMobile }) => {
  await open(page, '/usage?unit=week&by=account', wide, named);
  await expect(lead(page)).toContainText('只算 Claude Code，从 12-21 起一共约占一个号一周额度的 35%。');
  await expect(page.getByTestId('usage-aside')).toHaveText('Antigravity 另算，不与上面的相加：Gemini 一组约 3.3%（不含 Antigravity 2），Claude 与 GPT 一组约 1.0%（不含 Antigravity 1 · west-1）。');
  await expect(tile(page, 'all')).toHaveText('约 35%');
  await expect(page.locator('[data-share]')).toHaveCount(3);
  await expect(page.getByTestId('usage-shares-aside')).toHaveText('另算：Antigravity 1 · west-1 的 Gemini 一组约 3.3%，Claude 与 GPT 一组说不准；Antigravity 2 的 Gemini 一组说不准，Claude 与 GPT 一组约 1.0%。');
  await expect(rows(page)).toHaveCount(isMobile ? 6 : 8);
  await expect(page.getByTestId('usage-table-notes')).toContainText('另有 2 个任务只有 Antigravity 的会话，没有 Claude Code 的用量，这里不列。');
  await noSidewaysScroll(page);
  await page.goto('/usage?unit=week&by=account&account=a1');
  await expect(page.getByTestId('usage-shares-aside')).toContainText('Claude Code 的账号另算，这里不列。');
  await page.goto('/usage?unit=week&by=account');
  await choose(page, isMobile, '产品', 'Antigravity');
  await expect(lead(page)).toContainText('只算 Antigravity 的 Gemini 一组，从 12-21 起一共约占一个号一周额度的 3.3%。');
  await expect(page.getByTestId('usage-aside')).toHaveText('另算，不与上面的相加：Claude 与 GPT 一组约 1.0%（不含 Antigravity 1 · west-1）。');
  await expect(page.locator('[data-share]')).toHaveCount(2);
  await expect(page.locator('[data-share="Antigravity 2"] [data-of="all"]')).toHaveText('说不准');
  // The one of which nobody can say how much it is, chosen by its line.
  await page.locator('[data-share="Antigravity 2"] button').click();
  await expect(lead(page)).toContainText('占周额度多少说不准：Antigravity 2 的读数不够。');
  await expect(tile(page, 'all')).toHaveText('说不准');
  await choose(page, isMobile, '单位', '金额');
  await expect(page.getByTestId('usage-aside')).toHaveCount(0);
  await expect(tile(page, 'all')).toHaveText('$8.0');
});

test('the reviews of a task are a line of its figures, and one of its sessions that opens', async ({ page, isMobile }) => {
  const { serve } = await open(page, `/usage?task=${K}/T02`, wide, named);
  const drawer = panel(page), beside = drawer.getByTestId('usage-beside').first(), together = drawer.locator('[data-together="review"]');
  await expect(drawer.getByTestId('usage-task-said')).toHaveText('自己的会话从 12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 78%（Antigravity 审查算主会话）。');
  await expect(drawer.locator('[data-tile="cost"] b')).toHaveText('$450');
  await expect(beside.getByRole('listitem')).toHaveText(['Antigravity 审查2 个会话$17占这个任务 4%', 'Antigravity 别的会话1 个会话$1.0占这个任务不到 1%']);
  await expect(drawer.getByTestId('usage-tokens')).toHaveCount(2);
  await expect(drawer.locator('[data-product="antigravity"]').getByRole('row', { name: /^缓存写入/ })).toContainText('没有这一项');
  await expect(drawer.getByRole('heading', { name: '开过 5 个会话' })).toBeVisible();
  // Two of its own and two lines; each of the reviews after a press.
  await expect(drawer.locator('[data-session-line]')).toHaveCount(2);
  const button = together.getByRole('button', { name: /^Antigravity 审查 2 个/ });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(together.locator('[data-session-line]')).toHaveText([/^第 1 个Antigravity 1 · west-112-24 09:12 至 12-24 10:54\$14$/, /^第 2 个（照对照表认的）Antigravity 212-24 11:12 至 12-24 11:54\$3\.0$/]);
  await expect(button).toBeFocused();
  // The list told only one of the two apart; of what is all from the list the line itself says so, and none of them again.
  await expect(button).toHaveText('Antigravity 审查 2 个$17');
  const others = drawer.locator('[data-together="other"]');
  await expect(others.getByRole('button')).toHaveText('Antigravity 别的会话 1 个（照对照表认的）$1.0');
  await others.getByRole('button').click();
  await expect(others.locator('[data-session-line]')).toHaveText(/^第 1 个Antigravity 1 · west-112-24 12:12 至 12-24 12:54\$1\.0$/);
  if (isMobile) expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(together.locator('[data-session-line]')).toHaveCount(0);
  await noSidewaysScroll(page);

  // One that was only reviewed stands in the table with what it is, and in percent of a week goes by the weeks of what reviewed it.
  await page.goto('/usage?project=krepi');
  await expect(page.locator(`[data-task="${K}/T01"] [data-bare]`)).toHaveText('没有查到自己的会话');
  if (!isMobile) await expect(page.locator(`[data-task="${K}/T01"] [data-of="hours"]`)).toHaveText('—');
  await page.locator(`[data-open="${K}/T01"]`).click();
  await expect(drawer.getByTestId('usage-task-said')).toHaveText('没有查到自己的会话，只有 Antigravity 审查：12-25 09:12 至 12-25 09:54。');
  await expect(drawer.getByText('没有查到自己的会话', { exact: true })).toBeVisible();
  await expect(drawer.getByTestId('usage-peers')).toHaveText('没有查到自己的会话，不拿来比。');
  await page.goto(`/usage?unit=week&task=${K}/T01`);
  await expect(drawer.locator('[data-tile="week"]')).toHaveText('占一个号一周约 0.3%只算 Gemini 一组');
  await expect(drawer.getByRole('slider', { name: /^按小时的走势/ })).toBeVisible();
  await expect(drawer.getByTestId('usage-task-week')).toHaveCount(0);
  // Where that was by other models there is a sentence, and no empty chart.
  serve({ ...wide, at: '2026-12-28T16:06:00Z', antigravity: { ...wide.antigravity!, sessions: [there({ project: 'krepi', task: `${K}/T01`, hours: [[h(25, 9), 1, 4]] })] } });
  await page.reload();
  await expect(drawer.getByTestId('usage-task-week')).toHaveText('占周额度时这里只画 Gemini 一组的，它没有用。看走势与各批，把“单位”换成金额或输出 token。');
  await expect(drawer.getByRole('slider')).toHaveCount(0);
  serve(wide);
  await page.goto(`/usage?unit=week&product=antigravity&task=${H00}`);
  await expect(drawer.getByTestId('usage-task-week')).toHaveText('占周额度时下面只画 Gemini 一组的。');
  await expect(drawer.getByRole('slider', { name: /^按小时的走势/ })).toBeVisible();
});

test('what is of a whole task, or a whole project, goes by its own weeks, whatever product is chosen', async ({ page }) => {
  await open(page, `/usage?unit=week&task=${K}/T02`, wide, named);
  const drawer = panel(page), course = drawer.getByRole('slider', { name: /^按小时的走势/ }), whole = page.getByTestId('usage-whole');
  /** The figures, without what says that nothing that is chosen changes them. */
  const figures = async () => [await texts(drawer.locator('[data-tile], [data-part], [data-beside], [data-session-line], [data-testid="usage-peers"], [data-testid="usage-task-week"]')), await course.getAttribute('aria-valuemax')];
  await expect(drawer.locator('[data-tile="week"]')).toHaveText('占一个号一周约 13%只算 Claude Code；Gemini 一组约 1.3%（不含 Antigravity 2）');
  await expect(drawer.getByTestId('usage-task-week')).toHaveText('占周额度时下面只画 Claude Code 的。');
  await expect(drawer.locator('[data-beside="review"]')).toHaveText('Antigravity 审查2 个会话Gemini 一组约 1.2%（不含 Antigravity 2）');
  // From 12-23 08:00 to 12-24 09:00, when Claude Code had something to do; the reviews went on until 12:00.
  await expect(course).toHaveAttribute('aria-valuemax', '25');
  const was = await figures();
  for (const chosen of ['product=antigravity', 'account=a1']) {
    await page.goto(`/usage?unit=week&${chosen}&task=${K}/T02`);
    await expect(lead(page)).toContainText('只算 Antigravity 的 Gemini 一组');
    await expect(drawer.getByTestId('usage-task-said')).toContainText('下面是整个任务的，不随时间、产品、来源与账号变。');
    expect(await figures(), chosen).toEqual(was);
  }
  await page.goto('/usage?project=krepi');
  const week = await whole.locator('[data-tile="week"]').textContent();
  expect(week).toMatch(/^占一个号一周约 [\d.]+%$/);
  await page.goto('/usage?project=krepi&product=antigravity');
  await expect(whole.locator('[data-tile="week"]')).toHaveText(week!);
});
test('what Antigravity did for a project that has its own session is told by the weeks of that one', async ({ page }) => {
  const its = there({ project: 'krepi', hours: [[h(25, 9), 0, 4]] });
  await open(page, '/usage?unit=week&project=krepi&product=antigravity', { ...wide, antigravity: { ...wide.antigravity!, sessions: [...wide.antigravity!.sessions, its] } }, named);
  await expect(page.getByTestId('usage-whole').locator('[data-beside="review"]')).toHaveText('只认得出项目的 Antigravity 审查1 个会话Gemini 一组约 0.3%');
});

test('the stretch before is of the product that is chosen too', async ({ page }) => {
  // $4 and $5 on 12-25; $14, $3 and $1 on the day before.
  await open(page, '/usage?time=2026-12-25&cmp=1&product=antigravity', wide, named);
  await expect(tile(page, 'all')).toHaveText('$9.0');
  await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile="all"] [data-of="change"]')).toHaveText('↓ 少了 50%，上一时段 $18');
});

test('a project of which there are reviews that are of no known task says how much, and the foot says how all of it was worked out', async ({ page }) => {
  await open(page, '/usage?project=krino', wide, named);
  await expect(page.locator('[data-tile="leads"]')).toContainText('其中 $2.0 是只认得出项目的 Antigravity 审查');
  await expect(page.getByTestId('usage-leads-said')).toContainText('其中 $2.0 是只认得出项目的 Antigravity 审查。');
  await expect(page.getByTestId('usage-beside')).toHaveText('只认得出项目的 Antigravity 审查1 个会话$2.0占这一段 29%');
  await expect(page.getByTestId('usage-whole')).toContainText('活动 1.5 小时，只看它自己的会话，隔');
  const foot = page.getByTestId('usage-foot');
  await expect(foot).toContainText('Claude Code 有 3 个会话没有对上任务或项目，一共 $11；Antigravity 有 2 个会话没有对上任务或项目，一共 $3.0。');
  await expect(foot).toContainText('Gemini 4 Neon 照 Google 公布的价，2026-12-29 取的。Google 从 2027-01-12 起另收缓存写入');
  await expect(foot).toContainText('已经算在上面的数里');
});

test('a report without Antigravity by session has no product to choose, whatever the address says', async ({ page, isMobile }) => {
  await open(page, '/usage?product=antigravity&account=a1');
  await expect(lead(page)).toContainText('从 12-21 起一共 $1,428。');
  if (isMobile) await opener(page).tap();
  const where = isMobile ? sheet(page) : page.getByTestId('usage-filters');
  await expect(where.getByRole('radiogroup', { name: '来源' })).toBeVisible();
  await expect(where.getByRole('radiogroup', { name: '产品' })).toHaveCount(0);
  await expect(accounts(where).getByRole('button')).toHaveCount(3);
  await expect(page.locator('main').getByText('Antigravity')).toHaveCount(1); // the foot
});

test('it is only of now, whatever day is chosen above, and nothing asks for it before it is opened', async ({ page, isMobile }) => {
  const { asked } = await open(page, '/sessions?asof=2026-11-10');
  expect(asked).toHaveLength(0);
  if (isMobile) await page.getByTestId('bottom-nav-more').tap();
  await (isMobile ? page.getByRole('dialog') : page.getByRole('complementary', { name: '主导航' })).getByRole('link', { name: '用量统计', exact: true }).click();
  await expect(page.getByTestId('asof-note')).toContainText('这一页只有现在的情况，不随所选的日子变');
  await expect(lead(page)).toContainText('$1,428');
  expect(asked).toHaveLength(1);
});

// --- by batch and by phase, half a task, and the tasks like it ------------------------------------

const texts = (of: Locator) => of.evaluateAll(all => all.map(e => e.textContent));

test('the stages of the tasks, and the batches and the phases of one', async ({ page, isMobile }) => {
  await open(page);
  const stages = page.getByTestId('usage-stages');
  await expect(stages.locator('[data-stage]')).toHaveText([/^开批之前10% \$\d+$/, /^开了批，还没写阶段13% \$\d+$/, /^实现38% \$\d+$/, /^审查20% \$\d+$/, /^改正、核对、等合并10% \$\d+$/, /^写记录9% \$\d+$/]);
  await expect(stages).toContainText('另有 5 个任务没有批次数据，不算在内');
  // What is of no phase is drawn as such.
  await expect(stages.locator('[data-stage="opened"] i')).toHaveAttribute('style', /repeating-linear-gradient/);
  await expect(stages.locator('[data-stage="review"] i')).not.toHaveAttribute('style', /repeating-linear-gradient/);

  // By the account: only what it used, and the drawer says that its own figures are of the whole task.
  await page.locator(`[data-open="${K}/T02"]`).click();
  await expect(panel(page).locator('[data-parts="batch"] [data-part]')).toHaveText(['开批之前$338%', '第 1 批$25158%', '第 2 批$14734%']);
  await expect(panel(page).locator('[data-parts="phase"] [data-part] > span:first-child')).toHaveText(['开批之前', '开了批，还没写阶段', '实现', '审查', '改正', '等你批准', '写记录']);
  await expect(panel(page)).toContainText('第 1 批用得最多，占 58%。约数。');
  await page.goto(`/usage?project=krepi&account=2&task=${K}/T02`);
  await expect(panel(page)).toContainText('第 1 批用得最多，占 58%。约数，是整个任务的，不随时间、来源与账号变。');
  await panel(page).getByRole('button', { name: '关闭' }).click();
  await expect(stages.locator('[data-stage]')).toHaveCount(3);
  // The report has no times of them.
  await choose(page, isMobile, '时间', /^7 天/);
  await expect(stages).toContainText('选了时间就分不出阶段');
  await expect(stages.locator('[data-stage]')).toHaveCount(0);
});

test('the figures of the batches and the phases stay in the drawer, whatever the size of the letters', async ({ page }) => {
  await open(page, `/usage?task=${K}/T02`);
  for (const size of ['100%', '130%', '200%']) {
    await page.evaluate(`document.documentElement.style.fontSize = '${size}'`);
    const out = await panel(page).locator('[data-part]').evaluateAll(all => all.flatMap(line => {
      const box = line.closest('[data-parts]')!.getBoundingClientRect(), edge = Math.min(box.right, line.ownerDocument.documentElement.clientWidth);
      return [...line.children].filter(e => e.getBoundingClientRect().right > edge + 1 || e.scrollWidth > e.clientWidth + 1).map(e => `${line.textContent}: ${e.textContent}`);
    }));
    expect(out, size).toEqual([]);
  }
});

test('a task without batches has its reason, and never a 0', async ({ page }) => {
  const why = panel(page).getByTestId('usage-no-batches');
  await open(page, '/usage?task=krepi/0.1/F01/T00');
  await expect(why).toHaveText('还没有开批，用量都在开批之前。');
  await page.goto(`/usage?task=${K}/T00`);
  await expect(why).toHaveText(/^没有批次数据：.*接入台账以前做的/);
  await expect(panel(page).locator('[data-parts]')).toHaveCount(0);
  await page.goto('/usage?project=kosmo');
  await expect(page.getByTestId('usage-stages')).toContainText('这 1 个任务都没有批次数据，说不出花在哪个阶段。');
  await expect(page.locator('[data-stage]')).toHaveCount(0);
});

test('a ledger that was not read leaves no batches at all, and says so in each place', async ({ page }) => {
  await open(page, `/usage?task=${K}/T02`, { ...sample, ledgerAt: null, sessions: sample.sessions.map(s => ({ ...s, steps: null })), tasks: sample.tasks.map(x => ({ ...x, started: null, batched: null })) });
  await expect(panel(page).getByTestId('usage-no-batches')).toHaveText('没有批次数据：台账这一次没有读到，所以各任务的批与阶段都没有。');
  await panel(page).getByRole('button', { name: '关闭' }).click();
  await expect(page.getByTestId('usage-stages')).toContainText('台账这一次没有读到，说不出花在哪个阶段。');
  await expect(page.getByTestId('usage-foot')).toContainText('台账这一次没有读到，所以各任务的批与阶段都没有。');
  await expect(tile(page, 'taken')).toHaveText('—');
});

test('half a task says why, and is not among the ones that tell what a task takes', async ({ page, isMobile }) => {
  await openMany(page);
  await expect(tile(page, 'taken')).toHaveText('$120');
  await expect(page.locator('[data-tile="taken"]')).toContainText('从头算起的 5 个，中位数');
  await expect(page.getByTestId('usage-table-notes')).toContainText('“从半路算起”的 2 个：1 个先在项目会话里做了一段，那一段算在项目会话里；1 个的会话开在 12-21 00:00 以前，那以前的没有算。');
  if (isMobile) await page.locator('[data-more]').tap();
  const half = rows(page).filter({ has: page.locator('[data-half]') });
  expect(await half.evaluateAll(all => all.map(e => e.getAttribute('data-task')))).toEqual([MORE[4], `${K}/T00`]);
  await page.locator(`[data-open="${MORE[4]}"]`).click();
  await expect(panel(page).getByTestId('usage-half')).toHaveText('它的会话开在 12-21 00:00 以前，那以前的没有算。');
  await expect(panel(page).getByTestId('usage-peers')).toHaveText('是 kalyx 做完的 5 个任务中位数（$120）的 1.7 倍。它从半路算起，实际更多。');
  await page.goto(`/usage?task=${K}/T00`);
  await expect(panel(page).getByTestId('usage-half')).toHaveText('开工早于它自己的第一个会话：先在项目会话里做了一段，那一段算在项目会话里。');
});

test('a task beside those of its project that are done, one by one with the arrow keys', async ({ page, isMobile }) => {
  await openMany(page, `/usage?task=${MORE[2]}`);
  await expect(panel(page).getByTestId('usage-peers')).toHaveText('是 kalyx 做完的 5 个任务中位数（$120）的 2.5 倍。');
  const axis = panel(page).getByRole('slider', { name: /^和同项目做完的任务比/ }), readout = panel(page).getByTestId('usage-readout');
  await expect(axis.locator('[data-dot]')).toHaveCount(5);
  await expect(axis.locator('[data-own]')).toHaveAttribute('data-dot', MORE[2]);
  await axis.focus();
  const said: (string | null)[] = [];
  for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
    await page.keyboard.press(key);
    const value = (await readout.locator('[data-read="all"] b').textContent())!, name = (await readout.locator('p').first().textContent())!;
    await expect(axis).toHaveAttribute('aria-valuetext', `${name}：折算金额 ${value}`);
    said.push(`${name} ${value}`);
  }
  expect(said).toEqual(['更多的第 1 个 $40', '更多的第 4 个 $80', '更多的第 2 个 $120', 'Rational 加减乘除 $174', '这一个：更多的第 3 个 $300']);
  if (isMobile) {
    const at = (await axis.boundingBox())!;
    await axis.tap({ position: { x: at.width / 8, y: 48 } });
    await expect(readout).toContainText('更多的第 1 个');
    await expect(readout).toContainText('$40');
  }
  // Too few of krepi.
  await page.goto(`/usage?task=${K}/T02`);
  await expect(panel(page).getByTestId('usage-peers')).toHaveText('krepi 还没有从头算起又做完的任务，不拿来比。');
  await expect(axis).toHaveCount(0);
});

// --- the projects' own sessions along the time ----------------------------------------------------

const leads = (page: Page) => page.locator('#usage-leads');
const along = (page: Page) => leads(page).getByRole('slider', { name: /^项目会话按时间的用量/ });
/** The keys, and the table that is open, say the same of each of these columns. */
async function same(page: Page, keys: [key: string, title: string][]) {
  const readout = leads(page).getByTestId('usage-readout'), table = page.getByTestId('usage-lane-numbers');
  await along(page).focus();
  for (const [key, title] of keys) {
    await page.keyboard.press(key);
    await expect(readout.locator('p').first()).toHaveText(title);
    const at = await along(page).getAttribute('aria-valuenow'), lines = await readout.locator('[data-read]').all();
    if (lines.length === 1) await expect(table.locator(`[data-row="${at}"]`), title).toHaveCount(0); // nothing used: not in the table
    else for (const line of lines) await expect(table.locator(`[data-row="${at}"] [data-of="${await line.getAttribute('data-read')}"]`), title).toHaveText((await line.locator('b').textContent())!);
  }
}

/** The pictures of a line, each of one colour, as they stand on the page. */
const bars = (page: Page, project: string) => leads(page).locator(`[data-lane="${project}"] + svg path[style*="fill"]`).evaluateAll(all => all.map(e => {
  const { top, bottom } = e.getBoundingClientRect();
  return { top, bottom, fill: (globalThis as any).getComputedStyle(e).fill as string };
}));

test("the projects' own sessions by the day, where all of the time is too long for the hours", async ({ page, isMobile }) => {
  await open(page, '/usage?step=hour');
  await expect(leads(page).getByRole('radio', { name: '按天' })).toHaveAttribute('aria-checked', 'true');
  await expect(leads(page).getByRole('radio', { name: '按小时' })).toBeDisabled();
  await expect(page.getByTestId('usage-step-why')).toHaveText('“全部”有 8 天，按小时画不下，只能按天；要按小时，上面的“时间”选不超过 7 天的。');
  await expect(leads(page).locator('[data-lane]')).toHaveCount(6); // all, and five projects
  await expect(leads(page).locator('[data-lane="koine"]')).toContainText('还没有任务');
  await expect(leads(page).locator('[data-lane="kyklo"]')).toContainText('立项研究');
  // krepi, kosmo and kalyx have a first task, and so a pale part, two more colours than the others. No line could part it from what stands on it.
  await expect(leads(page).locator('svg [data-mark]')).toHaveCount(0);
  for (const [project, at] of [['krepi', '12-22 10:30'], ['kosmo', '12-24 14:12'], ['kalyx', '12-21 06:10']]) await expect(leads(page).locator(`[data-lane="${project}"]`)).toContainText(`${at} 起有任务会话`);
  await expect(leads(page)).toContainText('画淡：开出第一个任务会话之前的，立项研究不画淡');
  const colours = (project: string) => bars(page, project).then(all => new Set(all.map(b => b.fill)).size);
  expect([await colours('krepi'), await colours('kalyx'), await colours('koine'), await colours('kyklo')]).toEqual([4, 4, 2, 2]);
  await expect(page.getByTestId('usage-leads-said')).toContainText('里面混有做任务的用量，有多少没有查到');
  // On a phone the figure stays beside the name, however long what stands between them is.
  if (isMobile) for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const heads = await leads(page).locator('[data-lane]').evaluateAll(all => all.map(e => [...e.querySelectorAll('b')].map(b => Math.round(b.getBoundingClientRect().top))));
    for (const [name, value] of heads) expect(value, `${width}`).toBe(name);
  }
  await leads(page).getByRole('button', { name: '看数字' }).click();
  await same(page, [['Home', '12-21'], ['ArrowRight', '12-22'], ['ArrowRight', '12-23'], ['End', '12-28，到 08:03 为止'], ['ArrowLeft', '12-27']]);
  // One scale: the highest column of each line is as high as what it says of that day.
  const scales: number[] = [];
  for (const [project, row] of [['krepi', 0], ['kalyx', 0], ['kyklo', 0], ['koine', 1]] as const) {
    const all = await bars(page, project), said = (await page.getByTestId('usage-lane-numbers').locator(`[data-row="${row}"] [data-of="${project}"]`).textContent())!;
    scales.push((Math.max(...all.map(b => b.bottom)) - Math.min(...all.map(b => b.top))) / Number(said.replace(/[$,]/g, '')));
  }
  expect(Math.max(...scales) / Math.min(...scales)).toBeLessThan(1.15); // a column is some whole pixels, and its figure whole dollars
  await noSidewaysScroll(page);
});

test("the projects' own sessions by the hour, and one of them alone", async ({ page, isMobile }) => {
  await open(page, '/usage?time=d7');
  await expect(leads(page).getByRole('radio', { name: '按小时' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('usage-step-why')).toHaveCount(0);
  await expect(leads(page).locator('svg [data-mark]')).toHaveCount(2); // krepi's and kosmo's; kalyx had its own before
  await expect(leads(page).locator('[data-lane="krepi"]')).not.toContainText('起有任务会话');
  await leads(page).getByRole('button', { name: '看数字' }).click();
  await same(page, [['Home', '12-21 08:00 起一小时'], ...Array.from({ length: 11 }, (_, i): [string, string] => ['ArrowRight', `12-21 ${String(i + 9).padStart(2, '0')}:00 起一小时`]), ['End', '12-28 08:00 起一小时，到 08:03 为止']]);
  // Few shapes, however many the hours.
  const shapes = await leads(page).locator('svg path').count();
  expect(shapes).toBeLessThan(120);
  await page.keyboard.press('ArrowLeft');
  expect(await leads(page).locator('svg path').count()).toBe(shapes);
  if (isMobile) {
    const at = (await along(page).boundingBox())!;
    await along(page).tap({ position: { x: at.width * 0.9, y: 90 } });
    await expect(leads(page).getByTestId('usage-readout')).toBeInViewport();
    // In a window that is lower than the lines what they read is still in sight, above the bar at the bottom.
    const size = page.viewportSize()!;
    await page.setViewportSize({ ...size, height: 480 });
    await along(page).evaluate(e => e.scrollIntoView({ block: 'start' }));
    await along(page).tap({ position: { x: at.width * 0.8, y: 150 } });
    const lines = (await along(page).boundingBox())!, readout = (await leads(page).getByTestId('usage-readout').boundingBox())!;
    expect(lines.y + lines.height).toBeGreaterThan(520);
    expect(readout.y + readout.height).toBeLessThanOrEqual(480);
    await page.setViewportSize(size);
  }

  await leads(page).getByRole('radio', { name: '按天' }).click();
  expect(query(page)).toEqual({ time: 'd7', step: 'day' });
  await expect(along(page)).toHaveAttribute('aria-valuemax', '7');
  await leads(page).locator('[data-lane="krepi"] button').click();
  expect(query(page)).toEqual({ time: 'd7', step: 'day', project: 'krepi' });
  await expect(leads(page).locator('[data-lane]')).toHaveCount(1); // not once more as the sum
  await expect(leads(page).locator('h2')).toHaveText('krepi 的项目会话');
  await expect(leads(page)).toBeInViewport();
  await expect(leads(page).getByRole('button', { name: '看全部项目' })).toBeFocused();
  // The main session stands on the base line and its agents on it, each in the colour that the key gives it.
  const all = await bars(page, 'krepi'), base = Math.max(...all.map(b => b.bottom));
  const [main, agents] = await Promise.all(['主会话', '子代理'].map(async word => {
    const colour = await leads(page).getByText(word, { exact: true }).first().locator('i').evaluate(e => (globalThis as any).getComputedStyle(e).backgroundColor as string);
    return all.find(b => b.fill === colour)!;
  }));
  expect(main.bottom).toBeCloseTo(base, 0);
  expect(agents.bottom).toBeLessThan(base - 1);
  const whole = page.getByTestId('usage-whole');
  await expect(whole).toContainText('从 12-21 起的全部，不随时间、来源与账号变');
  await expect(whole.locator('[data-tile] b')).toHaveCount(4);
  await expect(whole.getByTestId('usage-tokens')).toBeVisible();
  await expect(whole.locator('[data-session-line]')).toHaveCount(1);
  // The state is of the tasks alone.
  const before = await leads(page).textContent();
  const done = page.getByRole('radiogroup', { name: '状态' }).getByRole('radio', { name: /^做完/ });
  await done.click();
  await expect(done).toHaveAttribute('aria-checked', 'true');
  expect(await leads(page).textContent()).toBe(before);
  await leads(page).getByRole('button', { name: '看全部项目' }).click();
  await expect(leads(page).locator('[data-lane="kalyx"]')).toBeVisible();
  await expect(leads(page).locator('[data-lane="krepi"] button')).toBeFocused();
  // A day without any, of a project that has used none on it.
  await page.goto('/usage?time=2026-12-25&project=krepi');
  await expect(page.getByTestId('usage-no-leads')).toHaveText('krepi，12-25 没有项目会话的用量。');
  await noSidewaysScroll(page);
});

test('an address with all that can be chosen brings the same page back', async ({ page }) => {
  const address = `/usage?time=custom&from=2026-12-21T06&to=2026-12-27T24&source=agents&project=krepi%2Ckalyx&account=1%2C2&cmp=1&unit=output&state=done&sort=-hours&by=account&step=day&task=${C}/T00`;
  await open(page, address);
  const read = async () => [await lead(page).textContent(), await texts(page.locator('[data-tile]')), await texts(page.locator('[data-share]')), await texts(rows(page)), await leads(page).textContent(), await panel(page).textContent()];
  await expect(panel(page)).toBeVisible();
  const before = await read();
  expect(before.flat().length).toBeGreaterThan(15);
  await page.goto('about:blank');
  await page.goto(address);
  await quiet(page);
  await expect(panel(page)).toBeVisible();
  expect(await read()).toEqual(before);
  expect(query(page)).toEqual({
    time: 'custom', from: '2026-12-21T06', to: '2026-12-27T24', source: 'agents', project: 'krepi,kalyx', account: '1,2', cmp: '1', unit: 'output', state: 'done', sort: '-hours', by: 'account', step: 'day', task: `${C}/T00`,
  });
});

// --- what is small ------------------------------------------------------------------------------

test('two clicks at once go two tasks on, and closing what a link opened leaves the page where it is', async ({ page }) => {
  await open(page);
  await page.locator('[data-open]').first().click();
  const next = panel(page).getByRole('button', { name: '下一个' });
  await next.evaluate((b: any) => { b.click(); b.click(); });
  await expect(panel(page)).toContainText('第 3 个，共 8 个');
  // By a link from elsewhere, to a task that is not in the list, after the page was scrolled down.
  await page.goto(`/usage?task=${K}/T01`);
  await expect(panel(page)).toBeVisible();
  const at = await page.evaluate('window.scrollY');
  await panel(page).getByRole('button', { name: '关闭' }).click();
  await expect(panel(page)).toHaveCount(0);
  expect(await page.evaluate('window.scrollY')).toBe(at);
});

test('which one used the most is a table, whose bars cover nothing at any width', async ({ page, isMobile }) => {
  await open(page);
  const shares = page.getByTestId('usage-shares').getByRole('table');
  for (const by of ['按项目', '按账号']) {
    await page.getByRole('radio', { name: by }).click();
    await expect(shares.getByRole('columnheader')).toHaveText([by.slice(1), '合计', '任务会话', '项目会话']);
    await expect(shares.getByRole('row').nth(1).getByRole('cell')).toHaveCount(3);
    await expect(shares.getByRole('row').nth(1).getByRole('rowheader')).toHaveCount(1);
    for (const width of isMobile ? [320, 390] : [768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await fitsAgain(page);
      const over = await page.evaluate(`(() => {
        const box = e => e.getBoundingClientRect(), rows = [...document.querySelectorAll('[data-share]')], meet = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const words = row => [...row.querySelectorAll('[data-of], [role="rowheader"]')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
        return rows.flatMap((row, i) => {
          const bar = box(row.querySelector('[data-bar]')), said = words(row), next = rows[i + 1];
          return [...said.filter(w => meet(w, bar)).map(() => 'bar'), ...said.flatMap((a, k) => said.slice(k + 1).filter(b => meet(a, b)).map(() => 'word')), ...(next && box(next).top < box(row).bottom - 1 ? ['row'] : [])].map(what => row.dataset.share + ' ' + what);
        });
      })()`);
      expect(over, `${by} at ${width}`).toEqual([]);
    }
  }
  if (isMobile) return;
  // Where the table has no room its filters go under the title.
  await page.setViewportSize({ width: 768, height: 900 });
  await fitsAgain(page);
  const title = (await page.locator('#usage-tasks h2').boundingBox())!, state = (await page.getByRole('radiogroup', { name: '状态' }).boundingBox())!;
  expect(state.y).toBeGreaterThanOrEqual(title.y + title.height);
});

test('an output of nothing is 0, and of a few it has its unit', async ({ page }) => {
  const mute = { ...sample, sessions: sample.sessions.filter(s => s.project === 'kosmo').map(s => ({ ...s, tokens: s.tokens.map(() => [0, 0, 0, 0]) as typeof s.tokens, hours: s.hours.map(([hour, main, agents]): typeof s.hours[number] => [hour, main, agents, 0, 0]) })) };
  const { serve } = await open(page, '/usage?unit=output', { ...mute, tasks: sample.tasks.filter(x => x.task.startsWith('kosmo')), projects: sample.projects.filter(p => p.project === 'kosmo') });
  await expect(tile(page, 'all')).toHaveText('0');
  await expect(lead(page)).toHaveText('从 12-21 起一共 0 输出 token。');
  serve({ ...sample, sessions: sample.sessions.filter(s => s.project === 'kosmo').map((s, i) => ({ ...s, hours: s.hours.map(([hour, main, agents]): typeof s.hours[number] => [hour, main, agents, i === 0 ? 1_000 : 0, 0]) })) });
  await page.reload();
  await expect(lead(page)).toContainText('一共 6,000 输出 token。');
  await expect(lead(page).locator('b').first()).toHaveText('6,000');
});

// --- the ways here --------------------------------------------------------------------------------

test.describe('leads here', () => {
  const at = (page: Page) => [new URL(page.url()).pathname, query(page)];
  const roomy = async (link: Locator, isMobile: boolean) => {
    // The room of a small link is its ::after.
    const high = await link.evaluate(e => Math.max((e as any).getBoundingClientRect().height, parseFloat((globalThis as any).getComputedStyle(e, '::after').height) || 0));
    if (isMobile) expect(high).toBeGreaterThanOrEqual(44);
  };
  test('the overview, by a task', async ({ page, isMobile }) => {
    const { asked } = await open(page, '/');
    const link = page.getByTestId('now').getByRole('link', { name: '用量：F03/T01' });
    await roomy(link, isMobile);
    expect(asked).toHaveLength(0);
    await link.click();
    expect(at(page)).toEqual(['/usage', { task: `${C}/T01` }]);
    await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('Rational 与整数的混合运算');
    // Back leads to where the link was, and closing the panel stays here.
    await panel(page).getByRole('button', { name: '关闭' }).click();
    expect(at(page)).toEqual(['/usage', {}]);
    await page.goBack();
    expect(at(page)[0]).toBe('/');
  });
  test('the overview, by a project', async ({ page, isMobile }) => {
    const { asked } = await open(page, '/');
    const card = page.locator('[data-project-card="kalyx"]'), link = card.getByRole('link', { name: /^用量：/ });
    if (isMobile) await card.getByRole('button', { name: /展开$/ }).tap(); // with the card's other links
    await roomy(link, isMobile);
    expect(asked).toHaveLength(0);
    await link.click();
    expect(at(page)).toEqual(['/usage', { project: 'kalyx' }]);
    await expect(leads(page).locator('h2')).toHaveText('kalyx 的项目会话');
  });
  test('the sessions, by a task and by a project', async ({ page, isMobile }) => {
    const live = { ...sessions, sessions: [session('Kalyx 0.2 F03/T01'), session('Kalyx 0.2')] };
    const { asked } = await open(page, '/sessions', sample, { sessions: live });
    const ways = page.locator('#sessions [data-cell="usage"]');
    await page.getByRole('button', { name: /^项目会话 1 个/ }).click();
    await expect(ways).toHaveCount(2);
    for (const link of await ways.all()) await roomy(link, isMobile);
    expect(asked).toHaveLength(0);
    await page.getByRole('link', { name: '用量：kalyx F03/T01' }).click();
    expect(at(page)).toEqual(['/usage', { task: `${C}/T01` }]);
    await page.goBack();
    await page.getByRole('link', { name: '用量：kalyx 的项目会话' }).click(); // the list is as it was left
    expect(at(page)).toEqual(['/usage', { project: 'kalyx' }]);
  });
  test('the page of a task', async ({ page, isMobile }) => {
    const { asked } = await open(page, `/e/${C}/T01`);
    const link = page.getByRole('link', { name: '这个任务的用量' });
    await roomy(link, isMobile);
    expect(asked).toHaveLength(0);
    await link.click();
    expect(at(page)).toEqual(['/usage', { task: `${C}/T01` }]);
    await expect(panel(page)).toBeVisible();
  });
  test('the quotas', async ({ page, isMobile }) => {
    const { asked } = await open(page, '/sessions');
    const link = page.locator('#quota').getByRole('link', { name: '用量统计：每个任务用了多少' });
    if (isMobile) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(asked).toHaveLength(0);
    await link.click();
    expect(at(page)).toEqual(['/usage', {}]);
  });
});
