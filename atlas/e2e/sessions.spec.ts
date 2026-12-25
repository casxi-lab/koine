// 会话与用量 (/sessions), at both sizes: the sessions that wait for the owner stand first and lead to the app, a change shows
// without a reload, and a source that was not read says so. The case answers GET /api/live (./channel.ts) as a server
// without a ledger does, so that a task's state is the bundle's; the rules are tested in tests/site/sessions.test.ts.
// Screenshots: <output folder>/screens/sessions-<size>-<theme>.png.

import type { Page } from '@playwright/test';
import type { SessionReading, SessionsTopic } from '../src/board/sessions.ts';
import { accounts, asks, session, topic } from '../tests/fixtures/sessions/sample.ts';
import { after, BUILD, Channel, mark } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+/, '');
const at = (minutes: number, more: Partial<SessionReading> = {}): Partial<SessionReading> => ({ since: ago(minutes), ...more });
const idle = { kind: 'interactive', status: 'idle', state: null } as const;
/** Made anew for each case: the page says how long ago they are. */
const sample = () => {
  const asking = session('Krepi 0.1 F00/T02', at(12, { status: 'waiting', state: 'blocked', waitingFor: 'permission', link: 'session_01permission' }));
  const working = session('Krepi 0.1 F00/T03 证明', at(3, { account: '账号 2' }));
  const questioning = session('repository-90', at(95, { status: 'waiting', state: null, waitingFor: 'input', account: '账号 4', link: 'session_01input' }));
  const sessions = [
    session('Krepi 0.1', at(50, { ...idle, link: null })), working, asking, session('Kalyx 0.2 F03/T01', at(8, { account: '账号 2' })),
    session('一个名字很长、没有写明任务的会话，用来看窄的屏幕上怎样换行；看 $PATH 与 $HOME', at(200, { ...idle, link: null })),
    session('整理笔记', at(20, { state: 'blocked', account: '账号 2' })),
    questioning,
  ];
  return { asking, working, sessions, questions: [{ session: questioning.id, at: ago(95), items: asks }] };
};
type Parts = Extract<SessionsTopic, { state: 'ok' }>;
const read = (more: Partial<Parts> = {}, { sessions, questions } = sample()): Parts => ({
  state: 'ok', sessions, questions, accounts: accounts.map(a => ({ ...a, usageAt: a.usageAt && ago(3) })),
  heavy: {
    ...topic.heavy!, held: topic.heavy!.held.map((x, i) => ({ ...x, since: ago(14 - 9 * i) })), queue: topic.heavy!.queue.map(x => ({ ...x, since: ago(5) })),
  },
  ...more,
});

async function open(page: Page, topics: Record<string, unknown>) {
  const channel = new Channel();
  await channel.open(page);
  await page.goto('/sessions');
  await (await channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics } });
  await quiet(page);
  return channel;
}
const yours = (page: Page) => page.locator('#yours [data-session]');
const others = (page: Page) => page.locator('#others [data-session]');

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark'] as const) {
  test(`who waits for the owner, what the others do, what is left (${theme})`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    await open(page, { sessions: read() });

    // The longest first; one sentence for what, and the whole card leads to the session in the app.
    await expect(yours(page).locator('[data-cell="waits"]')).toHaveText(['等你回答问题', '停下了，等你处理', '等你批准一个操作']);
    await expect(yours(page).locator('[data-cell="waited"]')).toHaveText(['等了 1 小时', '等了 20 分钟', '等了 12 分钟']);
    await expect(yours(page).locator('[data-cell="status"]')).toHaveText(['停着']); // at a prompt the sentence says it
    const link = yours(page).nth(2).getByRole('link', { name: /^在 App 打开/ });
    await expect(link).toHaveAttribute('href', 'https://claude.ai/code/session_01permission');
    await expect(link).toHaveAttribute('target', '_blank');
    // The question it asks stands there to be read, every part of it, and the tap still leads to the app.
    await expect(yours(page).nth(0).locator('[data-cell="asks"]')).toContainText('用哪个账号？');
    await expect(yours(page).nth(0).locator('[data-cell="asks"] li')).toHaveCount(4);
    await expect(yours(page).nth(0).locator('[data-cell="asks"]').locator('button, input, a')).toHaveCount(0);
    await expect(yours(page).nth(1).locator('[data-cell="asks"]')).toHaveCount(0);
    // Every part of the card but the task's number, which leads to the task's page.
    const card = (await yours(page).nth(2).boundingBox())!;
    const hit = await page.evaluate(`document.elementFromPoint(${card.x + card.width - 12}, ${card.y + 14}).closest('a')?.getAttribute('href')`);
    expect(hit).toBe('https://claude.ai/code/session_01permission');
    await expect(yours(page).nth(2).getByRole('link', { name: 'krepi/0.1/F00/T02' })).toHaveAttribute('href', '/e/krepi/0.1/F00/T02');

    await expect(others(page).locator('[data-cell="status"]')).toHaveText(['空闲', '忙', '忙', '空闲']);
    await expect(others(page).locator('[data-cell="since"]')).toHaveText(['50 分钟', '3 分钟', '8 分钟', '3 小时']);
    await expect(others(page).locator('[data-cell="note"]')).toHaveText(['证明']);
    await expect(others(page).first()).toContainText('krepi 0.1 项目会话');
    await expect(others(page).first().locator('[data-cell="find"]')).toHaveText('没有链接，在 App 里找“Krepi 0.1”');
    await expect(others(page).last()).toContainText('不属于任务');
    await expect(others(page).last()).toContainText('看 $PATH 与 $HOME'); // as it is, not a formula
    const cut = `[...document.querySelectorAll('#others [data-session]')].at(-1).querySelectorAll('span')`;
    expect(await page.evaluate(`[...${cut}].filter(e => e.scrollWidth > e.clientWidth && getComputedStyle(e).overflow !== 'visible').length`), 'a name to look for is cut').toBe(0);
    await expect(others(page).last().locator('[data-cell="find"]')).toHaveText('没有链接，在 App 里找这个名字');

    await expect(page.locator('[data-account="账号 1"] [data-cell="week"]')).toHaveText('已用 43%');
    await expect(page.locator('[data-account="账号 2"] [data-cell="week"]')).toHaveText('已用 86.5%，不多了');
    await expect(page.locator('[data-account="账号 4"]')).toContainText('没有读数');
    await expect(page.locator('[data-account="账号 4"]')).not.toContainText('0%');
    await expect(page.locator('[data-cell="slots"]')).toHaveText('1 / 3 占着');
    await expect(page.locator('[data-cell="queue"]')).toHaveText('3 个：krepi 2、koine');
    await expect(page.getByTestId('sessions-notes')).toContainText('账号 3 的会话现在读不到');

    // The two lists follow each other, however long the column beside them is.
    if (info.project.name === 'desktop') {
      const [a, b] = [(await page.locator('#yours').boundingBox())!, (await page.locator('#others').boundingBox())!];
      expect(b.y - (a.y + a.height)).toBeLessThan(40);
    }

    const wide = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
    expect(wide, 'the page scrolls sideways').toBeLessThanOrEqual(1);
    await page.screenshot({ path: `${info.project.outputDir}/screens/sessions-${info.project.name}-${theme}.png`, fullPage: true });
  });
}

test('a change shows without a reload', async ({ page }) => {
  const { asking, working, sessions } = sample();
  const channel = await open(page, { sessions: read({ sessions }) });
  await expect(yours(page)).toHaveCount(3);
  const next = sessions.map(s => (s === working ? { ...s, ...at(0, { status: 'waiting', state: 'blocked', waitingFor: 'input' }) } : s === asking ? { ...s, ...at(0, { status: 'busy', state: 'working', waitingFor: null }) } : s));
  await (await channel.asked(after(0))).fulfill({ json: { build: BUILD, mark: mark(2), events: [], topics: { sessions: read({ sessions: next }) } } });
  await expect(yours(page).locator('[data-cell="waits"]')).toHaveText(['等你回答问题', '停下了，等你处理', '等你回答问题']);
  await expect(yours(page).last()).toContainText('krepi/0.1/F00/T03');
  await expect(others(page).filter({ hasText: 'krepi/0.1/F00/T02' }).locator('[data-cell="status"]')).toHaveText('忙');
});

test('what was not read is said', async ({ page }) => {
  const main = page.locator('main');
  const { accounts: some, heavy, sessions } = read({ accounts: accounts.map(a => ({ ...a, usageAt: a.usageAt && ago(33) })) });
  const last = ago(30);
  const channel = await open(page, {});
  await expect(main).toContainText('会话状态还没有接上');
  const say = async (n: number, sessions: SessionsTopic) =>
    (await channel.asked(after(0, n))).fulfill({ json: { build: BUILD, mark: mark(n + 1), events: [], topics: { sessions } } });
  await say(1, { state: 'unknown' });
  await expect(main).toContainText('还没有收到会话状态');
  const all = (state: 'ok' | 'failed') => some.map(a => ({ ...a, read: state }));
  await say(2, read({ heavy: null, sessions: [], accounts: all('ok') }));
  await expect(page.locator('#heavy')).toContainText('没有读数');
  await expect(page.locator('#yours')).toContainText('现在没有会话在等你');
  await say(3, read({ sessions: [] })); // one account was not read
  await expect(page.locator('#yours')).toHaveText('等你处理读到的账号里没有会话在等你。');
  await say(4, read({ sessions: [], accounts: all('failed') }));
  await expect(page.locator('#yours')).toHaveText('等你处理没有读数');
  await expect(page.locator('#others')).toHaveText('其余会话没有读数');
  await say(5, read({ sessions: [], accounts: [] }));
  await expect(page.locator('#yours')).toHaveText('等你处理没有读数');
  // Its last report is 30 minutes old: the sessions stay as they were then, and the usage is no reading any more.
  await say(6, { state: 'silent', last, accounts: some, heavy, sessions, questions: [] });
  await expect(page.getByTestId('sessions-notes')).toContainText('Mac 上的采集程序没有再上传');
  await expect(yours(page)).toHaveCount(3);
  await expect(page.locator('[data-account="账号 1"]')).toContainText('没有读数');
  await expect(page.locator('[data-account="账号 1"]')).toContainText('读数太旧');
  await expect(page.locator('[data-account="账号 1"]')).toContainText('33 分钟前读的');
});

test('the focus of the keyboard goes around the whole card', async ({ page }) => {
  await open(page, { sessions: read() });
  const link = yours(page).first().getByRole('link', { name: /^在 App 打开/ });
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  const ring = (await page.evaluate(`(s => [s.outlineStyle, s.outlineWidth, s.outlineOffset, s.width])(getComputedStyle(document.activeElement, '::after'))`)) as string[];
  expect(ring.slice(0, 3)).toEqual(['solid', '2px', '-2px']);
  expect(parseFloat(ring[3])).toBeCloseTo((await yours(page).first().boundingBox())!.width, -1);
});
