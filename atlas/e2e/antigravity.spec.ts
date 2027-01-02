// A task in the Antigravity App, from the pages (koine/0.4/A02/T04; the numbers are rows of progress/data/koine-0.4/a02-t04-cases.tsv and, as `row`, of
// a02-t04-design.tsv), at both sizes: an account of the App is chosen and why no other can be, the next step goes into its session, a session is stopped and
// restarted, and what is not done there is there and shut. Each is signed with a passkey on a virtual authenticator and checked as the server has it (./signing.ts);
// the launcher's report is the case's (./launched.ts). What is given when is tested in tests/site/antigravity.test.ts, the whole way with an App in whole.spec.ts.
// Screenshots: <output folder>/screens/antigravity-<what>-<size>-<theme>.png. All of it is invented.

import type { Locator, Page } from '@playwright/test';
import type { AppReport, AppSession } from '../launcher/protocol.ts';
import { BATCH, card, center, confirmation, launcher, own, press, row, SESSION, sessions, shots, shownIsSigned, signed, start, START } from './launched.ts';
import { expect, test } from './quiet.ts';

const IN_APP = 'c0d1e2f3', SAYS = '这个会话在 Antigravity 里';
const its = (more: Partial<AppSession> = {}): AppSession => ({ session: IN_APP, task: BATCH, account: 1, status: 'idle', asked: 'sample-light', actual: 'sample-light', ...more });
/** What the launcher says where it has the App, and no session of Claude Code. */
const withApp = (app: Partial<AppReport> = {}, more: object = {}) => launcher({ sessions: [], antigravity: { app: 'on', account: 1, accounts: [1, 2], sessions: [], ...app }, ...more });
const named = (n: number, short: string | null) => ({ name: `Antigravity ${n}`, short, at: null, why: 'none', lastAt: null, groups: [] });
const mac = () => ({ ...sessions(), antigravity: [named(1, 'north'), named(2, null)], tasks: { read: 'ok', readAt: null, account: 'Antigravity 1', left: 0, sessions: [] } });
const begin = (page: Page, path: string, app?: Partial<AppReport>, more?: object) => start(page, path, { launcher: withApp(app, more), sessions: mac() });

const acts = (page: Page) => page.getByTestId('next-acts'), dialog = (page: Page) => page.getByRole('dialog');
const radio = (page: Page, name: RegExp) => card(page).getByRole('radio', { name });
const sign = (page: Page) => confirmation(page).getByRole('button', { name: '签名并发送' });
/** Shut for every hand: nothing opens, and nothing can be signed with the keyboard either. */
async function isShut(page: Page, button: Locator) {
  await expect(button).toBeDisabled();
  await button.evaluate((e: { focus(): void; click(): void }) => (e.focus(), e.click()));
  await expect(button, 'the keyboard does not get to it').not.toBeFocused();
  await button.click({ force: true });
  await expect(dialog(page)).toHaveCount(0);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a task is started in the App: its accounts stand under its name, and the command says that it is for that (rows 28 and 29)', async ({ page }) => {
  const { server, stands } = await begin(page, `/e/${START}`);
  await acts(page).getByRole('button', { name: '开工' }).click();
  for (const [name, n] of [['Claude Code', 3], ['Antigravity', 2]] as const) await expect(card(page).getByRole('group', { name, exact: true }).getByRole('radio')).toHaveCount(n);
  await expect(card(page).getByRole('radio', { checked: true })).toHaveCount(0);
  const go = card(page).getByRole('button', { name: '看一遍再签' });
  await expect(go).toBeDisabled();
  // No bound is said, for the App has none that is known; nor a week, which would be another product's.
  await expect(radio(page, /^Antigravity 1 · north.*调度程序开着 0 个$/)).toBeEnabled();
  await expect(radio(page, /^Antigravity 2.*App 现在登录的是 Antigravity 1 · north$/)).toBeDisabled();
  await card(page).getByText('Claude Code 1 · north').click();
  await radio(page, /^Antigravity 1/).check();
  await expect(card(page).getByRole('radio', { checked: true })).toHaveCount(1);
  await go.click();
  await expect(confirmation(page)).toContainText('Antigravity 1 · north（命令里是 Antigravity 的账号 1）');
  await expect(confirmation(page)).toContainText('新开一个');
  const { command, brief } = await shownIsSigned(page, server);
  expect(command).toMatchObject({ kind: 'dispatch', target: { task: START }, account: 1, body: { workspace: 'antigravity' } });
  expect([brief.split('\n')[0], brief.includes(SAYS)]).toEqual([`${START}：开工`, true]);
  await stands({ status: 'accepted', stage: { at: 'queued', reason: 'app-closed' } });
  await expect(signed(page)).toContainText('Mac 上的 Antigravity 没有开');
  await stands({ status: 'accepted', stage: { at: 'unknown', reason: 'app-open' } });
  await expect(signed(page)).toContainText('也可能在另一个账号里，换登录看一眼');
});

test('why no account of the App can be chosen is said, each in its own words, as it changes under the open card (case 39)', async ({ page }) => {
  const { server, say } = await begin(page, `/e/${START}`);
  await acts(page).getByRole('button', { name: '开工' }).click();
  const one = radio(page, /^Antigravity 1/), two = radio(page, /^Antigravity 2/), go = card(page).getByRole('button', { name: '看一遍再签' });
  await radio(page, /^Antigravity 1/).check();
  await expect(go).toBeEnabled();
  const all: [topic: object, why: string][] = [
    [withApp({ account: 'other' }), 'App 现在登录的是 Mac 的配置里没有的账号'], [withApp({ app: 'app-closed', account: null }), 'Mac 上的 Antigravity 没有开'], [withApp({ app: 'app-signed-out', account: null }), 'Antigravity 没有登录'],
    [withApp({ app: 'app-unread', account: null }), '读不到 Antigravity'], [withApp({ account: null }), '读不到 App 登录的是谁'], [withApp({}, { answers: false }), '调度程序没有答话，不知道 App 登录的是谁'],
  ];
  for (const [topic, why] of all) {
    await say({ launcher: topic });
    for (const r of [one, two]) {
      await expect(r.locator('xpath=..').locator('[data-cell="why"]')).toHaveText(why);
      await expect(r).toBeDisabled();
    }
    // What he had chosen is chosen no more.
    await expect(go).toBeDisabled();
  }
  await say({ launcher: withApp({ account: 2 }) });
  await expect(two).toBeEnabled();
  await expect(one.locator('xpath=..')).toContainText('App 现在登录的是 Antigravity 2');
  await one.locator('xpath=..').click({ force: true });
  await expect(one).not.toBeChecked();
  await expect(go).toBeDisabled();
  expect(server.tried).toBe(0);
});

test('while the confirmation is open another account is signed in, the App ends, or the task has a session: it says so, and nothing can be signed', async ({ page }) => {
  const { server, say } = await begin(page, `/e/${START}`);
  await acts(page).getByRole('button', { name: '开工' }).click();
  await radio(page, /^Antigravity 1/).check();
  await card(page).getByRole('button', { name: '看一遍再签' }).click();
  await expect(sign(page)).toBeEnabled();
  for (const [topic, why] of [
    [launcher({ sessions: [] }), 'Antigravity 1 现在选不了：Mac 没有说有它'], [withApp({ account: 2 }), 'Antigravity 1 · north 现在开不了：App 现在登录的是 Antigravity 2'], [withApp({ app: 'app-closed', account: null }), 'Antigravity 1 · north 现在开不了：Mac 上的 Antigravity 没有开'],
    ...[withApp({ sessions: [its({ task: START, status: 'busy' })] }), withApp({}, { sessions: [own({ task: START, status: 'busy' })] })].map(topic => [topic, '它的会话刚变了，关掉再打开'] as const),
  ] as const) {
    await say({ launcher: topic });
    await expect(confirmation(page)).toContainText(`${why}，现在不能签`);
    await expect(sign(page)).toBeDisabled();
    await page.keyboard.press('Enter');
    await say({ launcher: withApp() });
    await expect(sign(page)).toBeEnabled();
  }
  expect(server.tried).toBe(0);
});

test('the next step goes into its session; what is not done there is there and shut, with why beside it, and nothing stands in for it (rows 60 and 61)', async ({ page }) => {
  const { server, say } = await begin(page, `/e/${BATCH}`, { sessions: [its()] });
  await expect(acts(page).locator('[data-cell="own"]')).toHaveText('它的会话是调度程序开的：Antigravity 1 · north，空闲');
  const barred = acts(page).locator('[data-cell="barred"]');
  await expect(barred).toHaveText(['先停一下继续Antigravity 的会话收不到中途的话，要停就签停止', '发消息这一版不做，到 App 里说']);
  for (const name of ['先停一下', '继续', '发消息']) await isShut(page, acts(page).getByRole('button', { name, exact: true }));
  await acts(page).getByRole('button', { name: '别的动作' }).click();
  await expect(acts(page).locator('[data-cell="others"] [data-cell="barred"]')).toHaveText('写计划变更做没做看不出来，到 App 里说');
  await isShut(page, acts(page).getByRole('button', { name: '写计划变更' }));

  await acts(page).getByRole('button', { name: '开第 2 批' }).click();
  await expect(card(page).locator('[data-cell="where"]')).toHaveText(`送进它的会话：Antigravity 1 · north，编号 ${IN_APP}，空闲`);
  await expect(card(page).locator('[data-cell="waits"]')).toHaveCount(0);
  await say({ launcher: withApp({ sessions: [its({ status: 'busy' })] }) });
  await expect(card(page).locator('[data-cell="waits"]')).toHaveText('它现在在忙：签了先排着，空下来就送进去');
  await card(page).getByRole('button', { name: '看一遍再签' }).click();
  await expect(confirmation(page)).toContainText(`Antigravity 1 · north，编号 ${IN_APP}，现在忙`);
  // It can be signed all the same, and waits.
  await say({ launcher: withApp({ account: 2, sessions: [its({ status: 'unread' })] }) });
  await expect(confirmation(page).locator('[data-cell="told"]')).toContainText('App 现在登录的是 Antigravity 2：签了先排着，好了自己接着送');
  const { command } = await shownIsSigned(page, server);
  expect([command.kind, command.account, command.body.action]).toEqual(['advance', undefined, 'open-batch']);
});

test('a confirmation that was opened before the task had its session in the App does not sign what is not done there', async ({ page }) => {
  const { server, say } = await start(page, `/e/${BATCH}`, { launcher: withApp({}, { sessions: [own()] }), sessions: mac() });
  await acts(page).getByRole('button', { name: '先停一下' }).click();
  await expect(sign(page)).toBeEnabled();
  await say({ launcher: withApp({ sessions: [its()] }) });
  await expect(confirmation(page)).toContainText('Antigravity 的会话收不到中途的话，要停就签停止，现在不能签');
  await expect(sign(page)).toBeDisabled();
  await page.keyboard.press('Enter');
  expect(server.tried).toBe(0);
});

test('its session stands with those of Claude Code, and is stopped and restarted there; what cannot be read is not said to be at rest (rows 26 and 51)', async ({ page }) => {
  const { server, say, stands } = await begin(page, '/sessions', { sessions: [its({ status: 'busy' })] }, { sessions: [own({ task: START })] });
  const block = page.locator('#controlled'), one = block.locator(`[data-session="${IN_APP}"]`);
  await expect(block.locator('[data-session]')).toHaveCount(2);
  await expect(block.locator('[data-cell="in-app"]')).toHaveText('App 现在登录的是 Antigravity 1 · north，调度程序开着 1 个');
  await expect(one).toContainText('忙');
  await expect(one).toContainText(`Antigravity 1 · north · 编号 ${IN_APP}`);
  await isShut(page, one.getByRole('button', { name: '发消息' }));
  await one.getByRole('button', { name: '停止' }).click();
  await expect(confirmation(page)).toContainText('忙着也照停：正在做的一步会断，后台的命令也停掉。');
  await expect(confirmation(page)).toContainText('还没有送进去的命令当场了结，要做就重新签。');
  await say({ launcher: withApp({ app: 'app-closed', account: null, sessions: [its({ status: 'unread' })] }, { sessions: [own({ task: START })] }) });
  await expect(confirmation(page).locator('[data-cell="told"]')).toContainText('Mac 上的 Antigravity 没有开：先直接停；停不成就排着，满 5 分钟不做');
  await press(page);
  await expect.poll(() => server.got.length).toBe(1);
  expect(server.got[0].command).toMatchObject({ kind: 'stop', target: { session: IN_APP }, body: {} });
  await expect(one).toContainText('读不到它的状态');
  await expect(one.locator('[data-cell="care"]')).toContainText(['读不到：Mac 上的 Antigravity 没有开']);
  await expect(one).not.toContainText('空闲');
  await expect(block.locator('[data-cell="in-app"]')).toHaveText('Mac 上的 Antigravity 没有开：会话在做什么读不到，开工现在开不了');
  await stands({ status: 'accepted', stage: { at: 'done' } });
  await expect(one.getByTestId('signed')).toContainText('不用做什么。');
  // It is still there, and its seat was never one of Claude Code's.
  await expect(one.getByTestId('signed')).not.toContainText('位子');

  await say({ launcher: withApp({ sessions: [its()] }) });
  await one.getByRole('button', { name: '重启' }).click();
  await expect(confirmation(page)).toContainText('先停下，再送一句话让它接着做');
  await say({ launcher: withApp({ sessions: [its({ status: 'lost' })] }) });
  await expect(confirmation(page)).toContainText('App 里没有它了，现在不能签');
  await expect(sign(page)).toBeDisabled();
  await confirmation(page).getByRole('button', { name: '取消' }).click();
  await expect(one.getByRole('button', { name: '重启' })).toHaveCount(0);
  await expect(one.getByRole('button', { name: '停止' })).toBeEnabled();
  expect(server.tried).toBe(1);
});

test('one that was put away in the App is in the fold, and a restart takes it out', async ({ page }) => {
  const { server } = await begin(page, '/sessions', { sessions: [its({ task: 'krepi/0.1/F00/T02', archived: '2027-01-15T08:42:00Z' })] });
  const block = page.locator('#controlled'), fold = block.locator('[data-fold="put-away"]');
  await fold.getByRole('button', { name: /归档的 1 个/ }).click();
  await expect(fold.locator('[data-cell="put-in-app"]')).toContainText('重启就从归档里拿出来');
  // What is said there of Claude Code's is not so of it.
  await expect(fold).not.toContainText('不会自己收起');
  await expect(fold.getByRole('button', { name: '停止' })).toHaveCount(0);
  await fold.getByRole('button', { name: '重启' }).click();
  await expect(confirmation(page)).toContainText('从归档里拿出来，再送一句话，以后不再自动归档。');
  await press(page);
  await expect.poll(() => server.got.map(g => g.command)).toMatchObject([{ kind: 'restart', target: { session: IN_APP } }]);
});

test('命令 names the product of an account, and says why no session of the App is among those to write to', async ({ page }) => {
  const { server, say } = await start(page, '/commands', { launcher: withApp({ sessions: [its()] }, { sessions: [own({ task: START })], talk: true }), sessions: mac() });
  server.rows.push(row({ kind: 'dispatch', target: { task: BATCH }, account: 1, body: { workspace: 'antigravity' } }, { stage: { at: 'delivered' } }), row({ kind: 'dispatch', target: { task: START }, account: 2 }, { stage: { at: 'delivered' } }));
  await say({ commands: server.topic() });
  await expect(page.locator(`[data-command="${server.rows[0].number}"]`)).toContainText('Antigravity 1');
  await expect(page.locator(`[data-command="${server.rows[1].number}"]`)).toContainText('Claude Code 2');
  await expect(page.locator('[data-cell="in-app"]')).toHaveText('Antigravity 的会话不在里面：这一版不做，到 App 里说。');
});

test('a task whose session there the launcher did not open is handed on by him, and nothing is signed for it (case 41)', async ({ page }) => {
  const report = mac(), one = { project: 'kalyx', task: BATCH, role: 'task', status: 'idle', waitingFor: null, since: null };
  await start(page, `/e/${BATCH}`, { launcher: withApp(), sessions: { ...report, tasks: { ...report.tasks, sessions: [one] } } });
  await expect(acts(page)).toHaveAttribute('data-way', 'copy');
  await expect(acts(page).getByRole('button', { name: '复制说明' })).toBeEnabled();
  const link = acts(page).locator('a[data-cell="app"]');
  await expect(link).toHaveText('打开 Antigravity');
  await expect(link).toHaveAttribute('href', 'https://antigravity.google.com/');
  await expect(acts(page).getByRole('button', { name: '开第 2 批' })).toHaveCount(0);
});

test('where the launcher says nothing of an App, for it has none or is older, the pages are as they were (cases 40 and 47)', async ({ page }) => {
  await start(page, `/e/${BATCH}`, { sessions: mac() });
  await expect(acts(page).getByRole('button', { name: '先停一下' })).toBeEnabled();
  await expect(acts(page).locator('[data-cell="barred"]')).toHaveCount(0);
  await page.goto(`/e/${START}`);
  await acts(page).getByRole('button', { name: '开工' }).click();
  await expect(card(page).getByRole('radio')).toHaveCount(3);
  await expect(card(page)).not.toContainText('Antigravity');
  await page.goto('/sessions');
  await expect(page.locator(`#controlled [data-session="${SESSION}"]`)).toBeVisible();
  await expect(page.locator('#controlled')).not.toContainText('Antigravity');
});

for (const theme of ['light', 'dark'] as const) {
  test(`screens, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = shots(page, info, theme, 'antigravity');
    const { say } = await begin(page, `/e/${START}`);
    await acts(page).getByRole('button', { name: '开工' }).click();
    await center(card(page).getByRole('group', { name: 'Antigravity', exact: true }));
    await shot('accounts');
    await radio(page, /^Antigravity 1/).check();
    await card(page).getByRole('button', { name: '看一遍再签' }).click();
    await shot('confirm');
    await say({ launcher: withApp({ app: 'app-closed', account: null }) });
    await expect(sign(page)).toBeDisabled();
    await shot('confirm-shut');
  });
  test(`screens of its sessions, ${theme}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const shot = shots(page, info, theme, 'antigravity');
    const all = [
      its({ status: 'busy', actual: 'sample-strong' }), its({ session: 'd1e2f3a4', task: 'krepi/0.1/F01/T01', status: 'unsure', actual: null }), its({ session: 'e2f3a4b5', task: 'krepi/0.1/F00/T03', status: 'waiting', queued: ['cmd-20270115T083012Z-11111111'] }),
      its({ session: 'f3a4b5c6', task: 'krepi/0.1/F00/T02', archived: '2027-01-15T08:42:00Z' }),
    ];
    await begin(page, `/e/${BATCH}`, { sessions: all }, { sessions: [own({ task: START })] });
    await acts(page).getByRole('button', { name: '别的动作' }).click();
    await center(acts(page));
    await shot('task');
    await page.goto('/sessions');
    await page.locator('[data-fold="put-away"] button').first().click();
    await center(page.locator('#controlled'));
    await shot('sessions', true);
  });
}
