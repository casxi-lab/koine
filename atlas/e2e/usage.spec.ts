// 用量统计 (/usage, koine/0.4/A03/T03 D2), at both sizes: the filters stand in the address and bring the same page back, the charts of the days say by the
// arrow keys and by a click what their table says, a task's figures open beside the page and Back closes them, and a report
// that stands still, is not there or cannot be read says so in its own words. The case answers GET /api/usage with
// the invented report of tests/fixtures/usage, GET /api/live with the names of the accounts (./channel.ts), and the clock of the page stands a few minutes
// after the report. The sums are tested in tests/shared/tally.test.ts, the sentences in tests/site/usage-page.test.ts.
// Screenshots: <output folder>/screens/usage-<size>-<theme>.png and usage-task-<size>-<theme>.png.

import type { Page, Request } from '@playwright/test';
import type { UsageReport } from '../shared/usage/tally.ts';
import { topic } from '../tests/fixtures/sessions/sample.ts';
import { NOW, sample, stray } from '../tests/fixtures/usage/sample.ts';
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

type Answer = { status: number; body: string } | UsageReport;
/** The page at `path`, with a server that gives `answer`, or whatever `serve` is given later. */
async function open(page: Page, path = '/usage', answer: Answer = sample, topics: Record<string, unknown> = { sessions }) {
  let now = answer;
  const asked: Request[] = [];
  await page.clock.setFixedTime(NOW);
  await page.route(url => url.pathname.endsWith('/api/usage'), route => {
    asked.push(route.request());
    if ('status' in now) return route.fulfill({ status: now.status, contentType: 'application/json', body: now.body });
    const tag = `W/"${now.at} ${now.others.cost}"`;
    return route.request().headers()['if-none-match'] === tag ? route.fulfill({ status: 304 }) : route.fulfill({ json: now, headers: { etag: tag } });
  });
  await openWith(page, path, { events, topics });
  await quiet(page);
  return { asked, serve: (next: Answer) => { now = next; } };
}
const error = (status: number, text: string) => ({ status, body: JSON.stringify({ error: text }) });

const lead = (page: Page) => page.getByTestId('usage-lead');
const tile = (page: Page, key: string) => page.locator(`section[aria-labelledby="usage-sum"] [data-tile="${key}"] b`);
const rows = (page: Page) => page.getByTestId('usage-tasks').locator('[data-task]');
const panel = (page: Page) => page.getByTestId('usage-panel');
const query = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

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
    await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile] b')).toHaveText(['$1,428', '$844', '$585', '78%']);
    await expect(page.locator('section[aria-labelledby="usage-sum"] [data-tile="all"]')).toContainText('约占一个号一周额度的 35%，不含账号 3 · gamma');
    // Of the projects only those that used something.
    await expect(page.locator('[data-share]')).toHaveText([/^krepi\$707\$530\$177$/, /^kalyx\$463\$269\$194$/, /^kyklo\$108没有\$108$/, /^koine\$76没有\$76$/, /^kosmo\$76\$45\$31$/]);

    // The names and the states are the board's: the ledger has kalyx's, the bundle krepi's, nobody that of kosmo.
    await expect(rows(page)).toHaveCount(isMobile ? 6 : 8);
    if (isMobile) await page.getByRole('button', { name: '另有 2 个' }).tap();
    await expect(rows(page).locator('[data-standing]')).toHaveText(['在做', '做完', '在做', '做完', '没有查到', '阻塞', '刚开始', '刚开始']);
    await expect(rows(page).locator('[data-of="amount"]')).toHaveText(['$432', '$174', '$95', '$63', '$45', '$19', '$8.5', '$7.5']);
    await expect(rows(page).first()).toContainText('公开仓库的 CI 分片');
    await expect(rows(page).first()).toContainText('账号 2 · north-2');
    await expect(rows(page).nth(2).locator('[data-of="batches"]')).toHaveText('2');
    if (!isMobile) await expect(page.locator('#usage-tasks thead button')).toHaveText(['任务', '项目', '状态', '账号', '折算金额', '其中子代理占', '批数', '活动小时']);
    await expect(page.getByTestId('usage-table-notes')).toContainText('“刚开始”：会话已经开了，台账里还没写开工。');

    // Three sessions belong to nobody, which is less than a hundredth; one was told by the Mac's own list.
    const foot = page.getByTestId('usage-foot');
    await expect(foot).toContainText('3 个会话没有对上任务或项目，一共 $11，不在上面任何一个数里。另有 1 个会话的标题认不出，共 $31，是照对照表认的，已经算在里面。');
    await expect(foot).toContainText('Sonnet 5 照用量看板的价');
    await noSidewaysScroll(page);
    await shot('usage', true);

    await page.locator(`[data-open="${K}/T02"]`).click();
    await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('公开仓库的 CI 分片');
    await expect(panel(page)).toContainText('第 1 个，共 8 个');
    await expect(panel(page).locator('[data-tile] b')).toHaveText(['$432', '约 13%', '494 万', '1,858']);
    await expect(panel(page).locator('[data-session-line]')).toHaveText([/^第 1 个账号 1 · alpha12-23 08:12 至 12-23 20:54\$330$/, /^第 2 个（证明）账号 2 · north-212-24 03:12 至 12-24 09:54\$102$/]);
    await expect(panel(page)).toContainText('主会话最大到 38 万 token');
    await expect(panel(page).getByRole('link', { name: '看任务页' })).toHaveAttribute('href', `/e/${K}/T02`);
    const box = (await panel(page).boundingBox())!, wide = page.viewportSize()!.width;
    expect([box.x, box.x + box.width]).toEqual([isMobile ? 0 : wide - 592, wide]); // all of a phone's screen
    await noSidewaysScroll(page);
    await shot('usage-task', false);
    expect(errors).toEqual([]);
  });
}

test('the filters stand in the address, and an address brings the same page back', async ({ page, isMobile }) => {
  await open(page);
  await page.getByLabel('时间', { exact: true }).selectOption({ label: '近 7 天' });
  await page.getByLabel('项目', { exact: true }).selectOption({ label: 'krepi' });
  await page.getByLabel('账号', { exact: true }).selectOption({ label: '账号 2 · north-2' });
  await page.getByRole('radiogroup', { name: '单位' }).getByRole('radio', { name: '占周额度' }).click();
  await page.getByRole('radiogroup', { name: '状态' }).getByRole('radio', { name: /^没做完/ }).click();
  if (isMobile) await page.getByLabel('排序', { exact: true }).selectOption({ label: '批数' });
  else await page.locator('[data-sort="batches"]').click();
  expect(query(page)).toEqual({ time: 'd7', project: 'krepi', account: '2', unit: 'week', state: 'open', sort: '-batches' });
  await expect(lead(page)).toHaveText('krepi，账号 2 · north-2，近 7 天一共约占一个号一周额度的 2.0%。都是任务会话。12-24 用得最多，占 84%。');
  const read = async () => [await lead(page).textContent(), await page.locator('[data-tile]').allTextContents(), await page.locator('[data-share]').allTextContents(), await rows(page).allTextContents(), await page.getByLabel('账号', { exact: true }).inputValue()];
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

  // One step back is one filter less.
  await page.getByRole('button', { name: '清除' }).click();
  expect(query(page)).toEqual({ unit: 'week', state: 'open', sort: '-batches' });
  await page.goBack();
  await expect(lead(page)).toContainText('krepi，账号 2 · north-2，近 7 天');
  // What the page does not know counts as not chosen.
  await page.goto('/usage?time=2026-11-01&project=nobody&account=9&unit=euro');
  await expect(lead(page)).toContainText('从 12-21 起一共 $1,428。');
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
    await expect(readout.locator('p').first()).toHaveText(`${day}，任务会话${day === '12-28' ? '，到 08:05 为止' : ''}`);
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

test('a project, and an account, by a click on its line', async ({ page }) => {
  await open(page);
  await page.locator('[data-share="koine"] button').click();
  expect(query(page)).toEqual({ project: 'koine' });
  await expect(tile(page, 'tasks')).toHaveText('没有');
  await expect(page.getByTestId('usage-no-tasks')).toHaveText('koine 还没有任务会话。');
  await expect(page.locator('[data-share]')).toHaveCount(5); // the others stay in sight
  await page.locator('[data-share="koine"] button').click();
  expect(query(page)).toEqual({});
  await page.getByRole('radio', { name: '按账号' }).click();
  await page.getByRole('radio', { name: '占周额度' }).click();
  await expect(page.locator('[data-share="账号 3"]')).toHaveText('账号 3 · gamma没有读数没有读数没有');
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

test('a long name of an account, and larger letters, leave every name its room, and a figure without an account says so', async ({ page, isMobile }) => {
  const named = { ...sessions, accounts: sessions.accounts.map(a => (a.name === '账号 2' ? { ...a, short: 'over-the-hill' } : a)) };
  await open(page, '/usage?unit=week', { ...sample, accounts: sample.accounts.map(a => (a.name === '账号 2' ? { ...a, perPercent: null } : a)) }, { sessions: named });
  await expect(rows(page).first().locator('[data-of="without"]')).toHaveText('不含账号 2 · over-the-hill');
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
  for (const [answer, said] of [[error(404, 'not found'), '网站的服务还是旧的一版'], [{ ...sample, v: 2 }, '网站要更新'], [error(401, 'login required'), '登录过期了'], [error(500, 'x'), '现在读不到用量']] as const) {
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

test('it is only of now, whatever day is chosen above, and nothing asks for it before it is opened', async ({ page, isMobile }) => {
  const { asked } = await open(page, '/sessions?asof=2026-11-10');
  expect(asked).toHaveLength(0);
  if (isMobile) await page.getByTestId('bottom-nav-more').tap();
  await (isMobile ? page.getByRole('dialog') : page.getByRole('complementary', { name: '主导航' })).getByRole('link', { name: '用量统计', exact: true }).click();
  await expect(page.getByTestId('asof-note')).toContainText('这一页只有现在的情况，不随所选的日子变');
  await expect(lead(page)).toContainText('$1,428');
  expect(asked).toHaveLength(1);
});
