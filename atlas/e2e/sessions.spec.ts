// 会话与用量 (/sessions), at both sizes: what the sessions ask of the owner leads to its place on 待你决定, the quotas of the
// accounts stand on one time axis that the pointer and the arrow keys read, the sessions are a table with those that wait for
// him first, and the slots of the heavy jobs a card each; a change shows without a reload; a source that was not read, an
// account that nobody is signed in to and one that is as good as used up each say so; and a report of the collector there was
// before shows what it has and no more. The case answers GET /api/live (./channel.ts), and the clock of the page stands at the
// time of the reports (tests/fixtures/sessions). The rules are tested in tests/shared/forecast.test.ts and
// tests/site/{usage,sessions}.test.ts.
// Screenshots: <output folder>/screens/sessions-<size>-<theme>.png and sessions-alert-<size>.png.

import type { Page } from '@playwright/test';
import type { GithubTopic } from '../src/board/github.ts';
import type { AccountReading, SessionsTopic } from '../src/board/sessions.ts';
import { published } from '../tests/fixtures/sessions/sample.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, Channel, mark, openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

/** When both reports were sent: 04:00 in the site's time zone. */
const NOW = Date.parse('2026-12-25T12:00:00Z');
const K = 'krepi/0.1/F00', T = 'kalyx/0.2/F03/T01';
const at = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString().replace(/\.\d+/, '');

/** kalyx 0.2 alone is switched to the ledger: one task, in the review of its second batch, with a pull request whose checks run. */
const ev = (type: string, payload: Record<string, unknown>): EventDraft => ({ type, project: 'kalyx', subject: T, payload, at: at(-1) });
const events = chain([
  ev('claim.confirm', { claim: 'start', record: 'progress/history/kalyx/2026-12-24-start.md', values: {}, commit: 'c'.repeat(40) }),
  ev('batch.open', { batch: 2, criteria: [] }), ev('batch.phase', { batch: 2, phase: 'review', round: 1 }),
]);
const checks = { total: 25, running: 6, failed: [], failures: 0, cancelled: 0 };
const github: GithubTopic = {
  state: 'ok', repos: [{ repo: 'casxi-lab/koine', checks: true }], mains: [], ended: [],
  pulls: [{ repo: 'casxi-lab/koine', number: 1845, state: 'draft', branch: 'docs/kalyx-0.2-f03-t01-batch2', checks, at: at(-3) }],
};

type Report = Extract<SessionsTopic, { state: 'ok' }>;
/** 49 readings that go evenly from one number to the other. */
const climb = (from: number, to: number) => Array.from({ length: 49 }, (_, i) => Math.round((from + ((to - from) * i) / 48) * 10) / 10);
/** The Mac of report-v4.json on a day on which every account can be read and none is used up. */
function calm(): Report {
  const report = published(4), read = { usageAt: at(-2), usageWhy: null, lastWeek: null, lastAt: null };
  const now: Record<string, Partial<AccountReading>> = {
    '账号 2': { week: 62, hours: climb(52.4, 62) },
    '账号 3': { ...read, short: 'gamma', week: 5.3, resets: at(159 * 60), hours: [...Array<number>(43).fill(0), 0.3, 1.3, 2.3, 3.3, 4.3, 5.3] },
  };
  const group = { fiveResets: at(100), lastWeek: null, resets: at(80 * 60) };
  return {
    ...report, accounts: report.accounts.map(a => ({ ...a, ...now[a.name] })),
    antigravity: report.antigravity!.map(a => (a.why === null ? a : {
      ...a, at: at(-2), why: null, lastAt: null,
      groups: [{ ...group, id: 'gemini' as const, week: 34, five: 82, hours: climb(20, 34) }, { ...group, id: '3p' as const, week: 88, five: 12, hours: climb(84, 88) }],
    })),
  };
}

const topicsOf = (sessions: SessionsTopic) => ({ sessions, github });
async function open(page: Page, sessions: SessionsTopic, path = '/sessions') {
  await page.clock.setFixedTime(NOW);
  const channel = await openWith(page, path, { events, topics: topicsOf(sessions) });
  await quiet(page);
  return channel;
}
const account = (page: Page, key: string) => page.locator(`#quota [data-account="${key}"]`);
const rows = (page: Page) => page.locator('#sessions [data-session]');
const cells = (page: Page, name: string) => rows(page).locator(`[data-cell="${name}"]`);

async function noSidewaysScroll(page: Page) {
  const overflow = (await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number;
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

for (const theme of ['light', 'dark'] as const) {
  test(`what is asked, how long the quotas last, what each session does (${theme})`, async ({ page, isMobile }, info) => {
    const errors: string[] = [];
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', e => errors.push(e.message));
    await open(page, calm(), `/sessions?theme=${theme}`);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    // What is asked in the app, the longest first, each a way to its place on 待你决定.
    const waiting = page.getByTestId('sessions-waiting');
    await expect(waiting).toContainText('3 个会话在 App 里等你，最久的等了 1 小时');
    await expect(waiting.getByRole('link')).toHaveText(['repository-90 · 问 1 题', 'krepi · 授权', 'krepi · 授权 · Antigravity']);
    await expect(waiting.getByRole('link').last()).toHaveAttribute('href', `/decisions#${encodeURIComponent(`${K}/T02`)}`);

    // Three groups; a name with its short one, how much is used, the state in a word.
    await expect(page.locator('#quota h3').filter({ hasText: /^(?:Claude Code|Antigravity)/ })).toHaveText(['Claude Code', 'Antigravity：Gemini', 'Antigravity：Claude 与 GPT']);
    await expect(page.locator('#quota [data-account] [data-cell="name"]')).toHaveText([
      'Claude Code 1 · alpha', 'Claude Code 2 · north-2', 'Claude Code 3 · gamma', 'Claude Code 4 · delta', 'Antigravity 1 · north-2', 'Antigravity 2', 'Antigravity 1 · north-2', 'Antigravity 2',
    ]);
    await expect(page.locator('#quota [data-account] [data-cell="state"]')).toHaveText(['会提前用完', '够用到重置', '刚开始用，还说不准', '够用到重置', '够用到重置', '够用到重置', '没有在用', '接近上限']);
    await expect(account(page, '账号 1').locator('[data-cell="week"]')).toHaveText('已用 85%');
    await expect(account(page, '账号 1').locator('[data-cell="reset"]')).toHaveText('12-30 04:00 重置 · 还有 5 天');
    await expect(account(page, '账号 1').getByRole('img').first()).toHaveAccessibleName('已用 85%；照均匀用法，现在该到 29%');
    await expect(account(page, '账号 2').locator('[data-cell="work"]')).toHaveText('在做：krepi 1、kalyx 1');
    await expect(account(page, '账号 3').locator('[data-cell="few"]')).toHaveText('近 24 小时里只有 6 个小时在用');
    await expect(account(page, 'Antigravity 2 gemini').locator('[data-cell="five"]')).toHaveText('5 小时额度：接近上限，已用 82%，今天 05:40 重置');
    await expect(account(page, 'Antigravity 1 3p').locator('[data-cell="five"]')).toHaveText('5 小时额度：没有在用');
    await expect(page.locator('#quota a')).toHaveText(['用量统计']); // to what each task used

    if (isMobile) {
      // First how many can be used, then what comes next; the course of an account when it is asked for.
      await expect(page.getByTestId('quota-usable')).toContainText('现在能用 4 个 Claude 账号：Claude Code 1 · alpha、2 · north-2、3 · gamma、4 · delta；约今天 20:15 起 3 个');
      await expect(page.getByTestId('quota-reckoned')).toHaveText('照各自近 24 小时的速度推算，没有算活转过来');
      await expect(page.getByTestId('quota-next').locator('li')).toHaveCount(3);
      await expect(page.locator('#quota svg[data-lane]')).toHaveCount(0);
      await expect(account(page, '账号 1').locator('[data-cell="course"]')).toHaveText('照近 24 小时的速度，约今天 20:15 用完');
      await account(page, '账号 1').getByRole('button', { name: '走势：Claude Code 1 · alpha' }).tap();
      await expect(account(page, '账号 1').locator('svg[data-lane]')).toBeVisible();
      await expect(page.getByTestId('quota-legend')).toBeVisible();
      await expect(account(page, 'Antigravity 1 gemini').getByRole('button')).toHaveAccessibleName('走势：Antigravity 1 · north-2（Gemini）');
    } else {
      await expect(page.locator('#quota svg[data-lane]')).toHaveCount(8);
      await expect(page.locator('#quota svg[data-lane="账号 1"]')).toHaveAccessibleName('Claude Code 1 · alpha：照近 24 小时的速度，约今天 20:15 用完');
      for (const look of ['band', 'read', 'day', 'reset', 'out', 'next']) await expect(page.locator(`svg[data-lane="账号 1"] [data-look="${look}"]`)).not.toHaveCount(0);
      await expect(page.locator('svg[data-lane="账号 3"] [data-look="six"]')).toHaveCount(1);
      await expect(page.getByTestId('quota-rooms')).toContainText('4 个');
      await expect(page.getByTestId('quota-many').locator('li').first()).toHaveText('现在4 个，Claude Code 1 · alpha、2 · north-2、3 · gamma、4 · delta');
      await expect(page.getByTestId('quota-many')).toContainText('别的号会用得更快，这里没有算');
      await expect(page.getByTestId('quota-many')).toContainText('Claude Code 3 · gamma 近 24 小时里只有 6 个小时在用，也算在能用的里面，但说不准');
    }
    await expect(page.getByTestId('quota-next').locator('li').first()).toHaveText('约今天 20:15Claude Code 1 · alpha 用完还能用 Claude Code 2 · north-2、3 · gamma、4 · delta');

    // Those that wait for the owner first, and the one of a project that is to be handed over (handoff.spec.ts); on a phone the others behind a button.
    if (isMobile) {
      await expect(rows(page)).toHaveCount(4);
      await page.locator('[data-more="rest"]').tap();
    }
    await expect(cells(page, 'session')).toHaveText(['repository-90', 'Krepi 0.1 F00/T02', 'Krepi 0.1 F00/T02', 'Krepi 0.1', 'Krepi 0.1 F00/T03 证明', 'Kalyx 0.2 F03/T01', 'Kalyx 0.2 F03/T01 审查', '整理笔记']);
    await expect(rows(page).first()).toHaveAttribute('data-who', 'you');
    await expect(cells(page, 'status')).toHaveText(['等输入 1 小时', '等输入 12 分钟', '等输入 11 分钟', '空闲 50 分钟', '忙 3 分钟', '忙 8 分钟', '忙 8 分钟', '空闲 3 小时']);
    await expect(cells(page, 'account')).toHaveText(['Claude Code 3 · gamma', 'Claude Code 1 · alpha', 'Antigravity 1 · north-2', 'Claude Code 1 · alpha', 'Claude Code 2 · north-2', 'Claude Code 2 · north-2', 'Antigravity 1 · north-2', 'Claude Code 4 · delta']);
    const asked = rows(page).nth(1), own = rows(page).nth(2), kalyx = rows(page).nth(5), reviews = rows(page).nth(6);
    // Those of Antigravity stand among them; the way there ends at its front page.
    await expect(own).toHaveAttribute('data-who', 'you');
    await expect(own.locator('[data-cell="waits"]')).toHaveText('等你批准一个操作');
    await expect(own.locator('[data-cell="app"]')).toHaveText(isMobile ? 'Antigravity 首页' : '去首页');
    await expect(own.locator('[data-cell="app"] a')).toHaveAccessibleName(isMobile ? /^Antigravity 首页：/ : /^去首页：Antigravity，/);
    await expect(own.locator('[data-cell="app"] a')).toHaveAttribute('href', 'https://antigravity.google.com/'); // no id in it
    if (!isMobile) await expect(cells(page, 'product')).toHaveText(['Antigravity', 'Antigravity']);
    await expect(reviews.locator('[data-cell="task"] a')).toHaveAttribute('href', `/e/${T}`);
    await expect(page.getByTestId('sessions-notes')).toHaveCount(0);
    await expect(asked.locator('[data-cell="waits"]')).toHaveText('等你批准一个操作');
    await expect(asked.locator('[data-cell="app"] a')).toHaveAttribute('href', 'https://claude.ai/code/session_01sample4202');
    await expect(asked.locator('[data-cell="app"] a')).toHaveAttribute('target', '_blank');
    await expect(asked.locator('[data-cell="task"] a')).toHaveAttribute('href', `/e/${K}/T02`);
    // How far a task is, by the ledger, with its checks; what is not on the ledger says so.
    await expect(kalyx.locator('[data-cell="step"]')).toContainText('第 2 批 · 第 1 轮审查');
    await expect(kalyx.locator('[data-cell="step"]').getByRole('img')).toHaveAccessibleName('CI，25 项检查：19 项通过，6 项在跑');
    await expect(asked.locator('[data-cell="step"]')).toHaveText('还没有接入台账');
    // A pull request with its squares is one line of the table, from the width at which there is one.
    if (!isMobile) for (const width of [1400, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect((await kalyx.locator('[data-pull="koine#1845"]').boundingBox())!.height, `at ${width}`).toBeLessThan(24);
    }
    await expect(rows(page).last().locator('[data-cell="app"]')).toContainText('没有链接');
    // The other sessions that lead a project are there once they are asked for.
    const leads = page.locator('[data-more="leads"]');
    await expect(leads).toHaveText('另有项目会话 1 个：1 个空闲');
    await leads.click();
    await expect(cells(page, 'session').last()).toHaveText('Kosmo 项目会话');
    await expect(cells(page, 'status').last()).toHaveText('空闲 40 分钟');

    // The slots, a card each, and the queue; not what runs in them.
    await expect(page.locator('#heavy [data-slot]')).toHaveText(['槽 114 分钟kalyx', '槽 2空', '槽 3空', '短任务槽4 分钟krepi']);
    await expect(page.locator('[data-cell="heavy"]')).toHaveText('2 格占着，2 格空 · 内存偏紧，交换区 4.8 GB');
    await expect(page.locator('[data-cell="queue"]')).toHaveText('排队 11. krepi，要 2 格，等了 6 分钟');

    await noSidewaysScroll(page);
    if (isMobile) {
      const small = (await page.evaluate(`[...document.querySelectorAll('#quota button, #quota a, #sessions button, #sessions [data-cell="app"] a')].filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent)`)) as string[];
      expect(small, 'targets of less than 44 px').toEqual([]);
    }
    await page.screenshot({ path: `${info.project.outputDir}/screens/sessions-${info.project.name}-${theme}.png`, fullPage: true, animations: 'disabled' });
    expect(errors).toEqual([]);
  });
}

test('no reading, nobody signed in, as good as used up: each says so, and nothing is worked out of what is not known', async ({ page, isMobile }, info) => {
  await open(page, published(2));
  await expect(page.locator('#quota [data-account] [data-cell="state"]')).toHaveText(['会提前用完', '几乎用完', '没有读数', '够用到重置', '够用到重置', '没有登录', '没有在用', '没有登录']);
  const expired = account(page, '账号 3'), out = account(page, 'Antigravity 2 3p');
  await expect(expired.locator('[data-cell="why"]')).toHaveText('登录过期了，用这个号运行一次就恢复；上一次读到已用 69%，昨天 21:58');
  await expect(out.locator('[data-cell="why"]')).toHaveText('上次登录时读到已用 51%，12-19 07:58，不算现在的');
  for (const none of [expired, out]) {
    await expect(none.locator('[data-cell="week"], [data-cell="meter"], [data-cell="reset"], [data-look]')).toHaveCount(0);
  }
  await expect(account(page, '账号 2').locator('[data-cell="week"]')).toHaveText('已用 99.6%'); // not 100
  await expect(page.locator('#quota [data-cell="sum"]').first()).toHaveText('1 个没有读数，1 个几乎用完，1 个约今天 20:15 用完，1 个够用到重置');
  if (isMobile) await expect(page.getByTestId('quota-usable')).toHaveText('现在能用 2 个 Claude 账号：Claude Code 1 · alpha、4 · delta；约今天 20:15 起 1 个；1 个没有读数，不算在内');
  else await expect(page.getByTestId('quota-many')).toContainText('没有读数的不算在内');
  await noSidewaysScroll(page);
  await page.screenshot({ path: `${info.project.outputDir}/screens/sessions-alert-${info.project.name}.png`, fullPage: true, animations: 'disabled' });
});

test('with little to come a phone says at once how many accounts can be used until when', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a wide window has it beside the axis');
  const report = published(2), none = { week: null, resets: null, usageAt: null, usageWhy: 'expired' as const, hours: null, lastWeek: null, lastAt: null };
  await open(page, { ...report, accounts: report.accounts.map((a, i) => (i === 0 ? a : { ...a, ...none })), antigravity: [] });
  await expect(page.getByTestId('quota-next').locator('li')).toHaveCount(2); // 账号 1 used up, and given anew
  await expect(page.getByTestId('quota-next').getByRole('button')).toHaveCount(0);
  await expect(page.getByTestId('quota-many').locator('li')).toHaveCount(3);
  await expect(page.getByTestId('quota-many')).toContainText('别的号会用得更快，这里没有算');
  await noSidewaysScroll(page);
});

test('the arrow keys and the pointer read the axis hour by hour', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has the sentence of each account');
  await open(page, published(2));
  const axis = page.getByRole('slider', { name: /^额度读数线/ }), readout = page.getByTestId('quota-readout');
  const said = (key: string) => readout.locator(`[data-read="${key}"] b`);
  await expect(axis).toHaveAttribute('aria-valuetext', /^现在，今天 04:00：Claude Code 1 · alpha 85%；Claude Code 2 · north-2 99\.6%；Claude Code 3 没有读数；/);
  await expect(readout).toHaveCount(0);
  await axis.focus();
  await expect(readout.locator('p').first()).toHaveText('现在，今天 04:00');
  await page.keyboard.press('ArrowRight');
  await expect(readout.locator('p').first()).toHaveText('今天 05:00，推算');
  await expect(said('账号 1')).toHaveText('约 86%');
  await expect(said('账号 2')).toHaveText('几乎用完');
  await expect(said('账号 3')).toHaveText('没有读数');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(readout.locator('p').first()).toHaveText('今天 03:00');
  await expect(said('账号 1')).toHaveText('84%');
  await expect(axis).toHaveAttribute('aria-valuetext', /^今天 03:00：Claude Code 1 · alpha 84%；/);
  await page.keyboard.press('Shift+ArrowRight');
  await expect(readout.locator('p').first()).toHaveText('明天 03:00，推算');
  await expect(said('账号 1')).toHaveText('用完');
  await page.keyboard.press('Home');
  await expect(axis).toHaveAttribute('aria-valuenow', '-48');
  await page.keyboard.press('End');
  await expect(axis).toHaveAttribute('aria-valuenow', '168');
  await page.keyboard.press('Escape');
  await expect(readout).toHaveCount(0);

  // 60 of the 216 hours after now, over the lanes.
  const box = (await axis.boundingBox())!;
  await page.mouse.move(box.x + (box.width * (48 + 60)) / 216 + 0.5, box.y + 200);
  await expect(readout.locator('p').first()).toHaveText('12-27 16:00，推算');
  await expect(said('账号 2')).toHaveText('新的一周');
  await noSidewaysScroll(page);
  await page.mouse.move(box.x - 60, box.y + 200);
  await expect(readout).toHaveCount(0);
});

test('a report of the collector there was before: what is used and when it is given anew, and that nothing is worked out', async ({ page }) => {
  await open(page, published(1));
  await expect(page.getByTestId('quota-note')).toContainText('采集程序还是旧的一版，不推算');
  await expect(page.locator('#quota [data-account]')).toHaveCount(4);
  await expect(page.locator('#quota')).not.toContainText('Antigravity');
  await expect(page.locator('#quota [data-account] [data-cell="name"]')).toHaveText(['Claude Code 1', 'Claude Code 2', 'Claude Code 3', 'Claude Code 4']);
  await expect(account(page, '账号 1').locator('[data-cell="week"]')).toHaveText('已用 85%');
  await expect(account(page, '账号 1').locator('[data-cell="reset"]')).toHaveText('12-30 04:00 重置 · 还有 5 天');
  await expect(account(page, '账号 3').locator('[data-cell="why"]')).toHaveText('登录过期了，用这个号运行一次就恢复');
  await expect(page.locator('#quota [data-cell="state"]')).toHaveText(['没有读数']);
  await expect(page.locator('#quota').locator('[data-cell="even"], [data-look="read"], [data-look="day"]')).toHaveCount(0);
  await expect(page.locator('#quota')).not.toContainText(/用完|够用|还能用|现在能用/);
  await expect(page.getByRole('slider', { name: /^额度读数线/ })).toHaveCount(0);
  await expect(page.getByTestId('quota-next').locator('li')).toHaveCount(3);
  await noSidewaysScroll(page);
});

test('what is asked leads to its place, and the page is as it was left on the way back', async ({ page, isMobile }) => {
  const report = published(2);
  // No account runs out, so the session that leads is behind its button.
  await open(page, { ...report, accounts: report.accounts.map(a => (a.name === '账号 1' ? { ...a, hours: climb(80, 85.3) } : a)) });
  await page.locator('[data-more="leads"]').click();
  await expect(page.locator('[data-more="leads"]')).toHaveAttribute('aria-expanded', 'true');
  await page.locator(`[data-todo="${K}/T02"]`).click();
  await expect(page).toHaveURL(url => url.pathname === '/decisions' && decodeURIComponent(url.hash) === `#${K}/T02`);
  const thing = page.locator(`[data-ask][data-id="${K}/T02"]`);
  await expect(thing.getByRole('button', { name: /^收起/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(thing.locator('[data-part="session"] h4')).toHaveText('会话 Krepi 0.1 F00/T02 · Claude Code 1 · alpha');
  await page.goBack();
  await expect(page.locator('[data-more="leads"]')).toHaveAttribute('aria-expanded', 'true');
  await expect(rows(page)).toHaveCount(isMobile ? 3 : 6); // two that wait and the one that leads; on a phone the others are still behind their button
});

test('a change shows without a reload', async ({ page }) => {
  const report = published(2), channel = await open(page, report);
  await page.evaluate('window.sameDocument = true');
  await expect(page.locator('[data-todo]')).toHaveCount(2);
  // One goes on, another begins to ask.
  const sessions = report.sessions.map(s => (s.name === 'Krepi 0.1 F00/T02' ? { ...s, status: 'busy' as const, state: 'working' as const, waitingFor: null, since: at(0) }
    : s.name === 'Kalyx 0.2 F03/T01' ? { ...s, status: 'waiting' as const, state: 'blocked' as const, waitingFor: 'worker' as const, since: at(0) } : s));
  await (await channel.asked(after(events.length))).fulfill({ json: { build: BUILD, mark: mark(2), events: [], topics: { sessions: { ...report, sessions } } } });
  await expect(page.locator(`[data-todo="${T}"]`)).toBeVisible();
  await expect(page.locator(`[data-todo="${K}/T02"]`)).toHaveCount(0);
  await expect(cells(page, 'waits').nth(1)).toHaveText('等你批准子代理的操作');
  expect(await page.evaluate('window.sameDocument')).toBe(true);
});

test('what was not read is said', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  const main = page.locator('main'), whole = published(4), report = { ...whole, tasks: { ...whole.tasks!, sessions: [] } }, channel = new Channel();
  await channel.open(page);
  await page.goto('/sessions');
  await (await channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics: {} } });
  await quiet(page);
  await expect(main).toContainText('会话状态还没有接上');
  const say = async (n: number, sessions: SessionsTopic) =>
    (await channel.asked(after(0, n))).fulfill({ json: { build: BUILD, mark: mark(n + 1), events: [], topics: { sessions } } });
  await say(1, { state: 'unknown' });
  await expect(main).toContainText('还没有收到会话状态');
  const all = (state: 'ok' | 'failed') => report.accounts.map(a => ({ ...a, read: state }));
  const none = { ...report, sessions: [], questions: [] };
  await say(2, { ...none, heavy: null });
  await expect(page.locator('#heavy')).toContainText('没有读数');
  await expect(page.locator('#sessions')).toHaveText('会话0现在没有会话。');
  await expect(page.getByTestId('sessions-waiting')).toHaveCount(0);
  await say(3, { ...none, accounts: report.accounts.map((a, i) => (i === 1 ? { ...a, read: 'failed' as const } : a)) });
  await expect(page.locator('#sessions')).toHaveText('会话读到的账号里没有会话。');
  await expect(page.getByTestId('sessions-notes')).toHaveText('Claude Code 2 · north-2 的会话现在读不到，下面不全。');
  await expect(account(page, '账号 2').locator('[data-cell="work"]')).toHaveText('会话读不到');
  await say(4, { ...none, accounts: all('failed') });
  await expect(page.locator('#sessions')).toHaveText('会话没有读数');
  await say(5, { ...none, accounts: [] });
  await expect(page.locator('#sessions')).toHaveText('会话没有读数');
  await expect(page.locator('#quota')).toContainText('Claude 账号都没有读数，说不出现在能用几个');
  // The last report is half an hour old: the sessions stay as they were then, and what was used is no reading any more.
  await say(6, { ...published(4, NOW - 30 * 60_000), state: 'silent', last: at(-30) });
  await expect(page.getByTestId('sessions-notes')).toContainText('Mac 上的采集程序没有再上传');
  await expect(page.getByTestId('sessions-waiting')).toContainText('最久的到 03:30 等了 1 小时');
  await expect(cells(page, 'status').nth(1)).toHaveText('等输入 12 分钟');
  await expect(account(page, '账号 1').locator('[data-cell="state"]')).toHaveText('没有读数');
  await expect(account(page, '账号 1').locator('[data-cell="why"]')).toHaveText('读数太旧；上一次读到已用 85%，今天 03:28');
  // Read 6 minutes ago and given anew 3 minutes ago: what was used before is not what is used now.
  await say(7, { ...report, accounts: report.accounts.map((a, i) => (i === 0 ? { ...a, usageAt: at(-6), resets: '2026-12-25T11:57Z' } : a)) });
  await expect(account(page, '账号 1').locator('[data-cell="state"]')).toHaveText('刚重置，等新读数');
  await expect(account(page, '账号 1').locator('[data-cell="why"]')).toHaveText('重置前读到已用 85%，今天 03:54');
  await expect(account(page, '账号 1').locator('[data-cell="week"], [data-cell="meter"]')).toHaveCount(0);
});

test('the sessions of Antigravity: why they are not here, which is not that there are none, and back again', async ({ page }, info) => {
  const report = published(4), tasks = report.tasks!, channel = await open(page, report), notes = page.getByTestId('sessions-notes');
  const theirs = cells(page, 'account').filter({ hasText: 'Antigravity' });
  if (await page.locator('[data-more="rest"]').count()) await page.locator('[data-more="rest"]').click();
  await expect(theirs).toHaveCount(2); // at a prompt, and at work
  let n = 1;
  const say = async (next: SessionsTopic) =>
    (await channel.asked(after(events.length, n))).fulfill({ json: { build: BUILD, mark: mark(++n), events: [], topics: { sessions: next } } });
  const unread = { readAt: at(-2), account: null, sessions: [], left: 0 };
  for (const [read, why] of [['closed', 'App 没有开'], ['signed-out', 'App 没有登录'], ['unreadable', '原因在采集程序的日志里']] as const) {
    await say({ ...report, tasks: { ...unread, read } });
    await expect(notes).toHaveText(`Antigravity 的会话现在读不到：${why}；上一次读到是 2026-12-25 03:58。`);
    await expect(theirs).toHaveCount(0);
    await page.screenshot({ path: `${info.project.outputDir}/screens/sessions-antigravity-${read}-${info.project.name}.png`, fullPage: true, animations: 'disabled' });
    await say(report);
    await expect(theirs).toHaveCount(2);
    await expect(notes).toHaveCount(0);
  }
  await say({ ...report, tasks: { ...tasks, left: 3 } });
  await expect(notes).toHaveText('Antigravity 还有 3 个会话没有列出来。');
  // Of one that waits at something the program does not know.
  await say({ ...report, tasks: { ...tasks, sessions: tasks.sessions.map((s, i) => (i === 0 ? { ...s, waitingFor: 'other' as const } : s)) } });
  await expect(rows(page).filter({ hasText: 'Antigravity' }).first().locator('[data-cell="waits"]')).toHaveText('在等，读不出等什么');
  // The collector there was before does not know of them.
  const { tasks: _, ...older } = report;
  await say(older);
  await expect(notes).toHaveText('Antigravity 的会话没有读数：Mac 上传的报告里没有这一项，多半是采集程序还是旧的一版。');
  await noSidewaysScroll(page);
});
