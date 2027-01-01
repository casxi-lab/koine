// That a project's session is to be handed over, and until when a task's has to wait (koine/0.4/A03/T01), at both sizes: on the overview
// and on 会话与用量, one such session and one that is not; the line of the overview leads to where the session stands; and what is
// said goes by itself once it is so no longer. Nothing is sent for it. The case answers GET /api/live (./channel.ts), the clock of the page
// stands at 04:00 in the site's time zone, the time of the report (tests/fixtures/sessions), and all is invented. The numbers are those of
// progress/data/koine-0.4/a03-t01-cases.tsv; the rules are tested in tests/shared/handoff.test.ts and tests/site/handoff.test.ts, the first
// screen of a phone in phone.spec.ts.
// Screenshots: <output folder>/screens/handoff-<page>-<size>.png.

import type { Page } from '@playwright/test';
import type { LeadReport, SessionReport } from '../launcher/protocol.ts';
import type { LauncherTopic } from '../src/board/launcher.ts';
import { published } from '../tests/fixtures/sessions/sample.ts';
import { chain } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith, type Channel } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const NOW = Date.parse('2026-12-25T12:00:00Z'), K = 'krepi/0.1/F00';
const events = chain([{ type: 'claim.confirm', project: 'kalyx', subject: 'kalyx/0.2/F03/T01', payload: { claim: 'start', record: 'progress/history/kalyx/2026-12-24-start.md', values: {}, commit: 'c'.repeat(40) }, at: '2026-12-25T11:59:00Z' }]);
/** The account of `Krepi 0.1` and of `Krepi 0.1 F00/T02` runs out tonight, that of the other project's session lasts. */
const report = published(4), sessions = { ...report, sessions: [...report.sessions, { ...report.sessions[0], id: '00000007', account: '账号 4', name: 'Kalyx 0.2', link: 'session_01sample4207' }] };
const tuning = { model: 'large', effort: 'high', ultracode: false };
const lead = (more: Partial<LeadReport> = {}): LeadReport => ({ session: '0a000008', stage: 'kalyx/0.2', account: 4, status: 'busy', context: 85, asked: tuning, actual: tuning, ...more });
const own = (more: Partial<SessionReport> = {}): SessionReport => ({ session: '0a000001', task: `${K}/T03`, account: 4, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false, ...more });
const launcher = (more: Partial<LauncherTopic>): LauncherTopic => ({ answers: true, sessions: [], paused: [], ...more });

/** What the page has sent that was no question. */
const sent = new WeakMap<Page, string[]>();
async function open(page: Page, path: string, topics: object): Promise<Channel> {
  const list: string[] = [];
  sent.set(page, list);
  page.on('request', r => {
    if (r.method() !== 'GET') list.push(`${r.method()} ${r.url()}`);
  });
  await page.clock.setFixedTime(NOW);
  const channel = await openWith(page, path, { events, topics: { sessions, commands: { open: true, waiting: 0, recent: [] }, ...topics } });
  await quiet(page);
  return channel;
}
const say = async (channel: Channel, n: number, topics: object) => (await channel.asked(after(events.length, n))).fulfill({ json: { build: BUILD, mark: mark(n + 1), events: [], topics } });

const line = (page: Page) => page.locator('[data-alert="handoff"]');
const hints = (page: Page) => page.locator('main [data-cell="handoff"]');
const TONIGHT = '额度约今天 20:15 用完，12-30 04:00 重置', FULL = '该交接了：上下文用了 85%，到 100% 会自动压缩。照现在的做法交接。';
/** All of it can be seen, below the bar at the top. */
async function inView(page: Page, what: string) {
  const box = (await page.locator(what).boundingBox())!, { height } = page.viewportSize()!;
  expect(box.y).toBeGreaterThan(40);
  expect(box.y + box.height).toBeLessThanOrEqual(height);
}
async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth'), 'the page scrolls sideways').toBeLessThanOrEqual(1);
}

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('case 28: a session of the app whose account runs out: one line on the overview, which leads to its row on 会话与用量; the other project has none', async ({ page }, info) => {
  await open(page, '/', {});
  await expect(line(page)).toHaveCount(1);
  await expect(line(page)).toHaveText(`krepi 0.1 项目会话该交接了：${TONIGHT}。照现在的做法交接。`);
  await expect(page.getByTestId('alerts')).not.toContainText(/kalyx|任务会话/);
  await noSidewaysScroll(page);
  await page.screenshot({ path: `${info.project.outputDir}/screens/handoff-overview-${info.project.name}.png`, animations: 'disabled' });

  await line(page).getByRole('link').click();
  await expect(page).toHaveURL(url => url.pathname === '/sessions' && url.hash === '#lead-00000001');
  await expect(hints(page).filter({ hasText: '该交接了' })).toHaveText([`该交接了：${TONIGHT}。照现在的做法交接。`]);
  // A task's own, in the same account, and nothing to press at either.
  await expect(hints(page).filter({ hasText: '任务会话' }).first()).toHaveText(`${TONIGHT}。任务会话不交接，到时停着等。`);
  await expect(page.getByRole('button', { name: /交接/ })).toHaveCount(0);
  await inView(page, '#lead-00000001');
  const row = page.locator('#lead-00000001');
  await expect(row.locator('[data-cell="session"]')).toHaveText('Krepi 0.1');
  await expect(row.locator('[data-cell="context"]')).toContainText('上下文没有读数');
  // The quota has the same time.
  await expect(page.locator('#quota')).toContainText('约今天 20:15');
  // The one that is not to be handed over stays behind the button.
  await expect(page.locator('#lead-00000007')).toHaveCount(0);
  await expect(page.locator('[data-more="leads"]')).toHaveText('另有项目会话 2 个：2 个空闲');
  await page.locator('[data-more="leads"]').click();
  await expect(page.locator('#lead-00000007')).toBeVisible();
  await expect(hints(page).filter({ hasText: '该交接了' })).toHaveCount(1);
  await noSidewaysScroll(page);
  await page.screenshot({ path: `${info.project.outputDir}/screens/handoff-sessions-${info.project.name}.png`, fullPage: true, animations: 'disabled' });
  expect(sent.get(page)).toEqual([]);
});

test('cases 26, 28 and 29: a session of the launcher\'s with a full context: its card; nothing is sent in a day; and it goes by itself once there is less in it, or it was handed over', async ({ page }, info) => {
  const calm = { ...sessions, sessions: [] }, of = (leads: LeadReport[]) => ({ sessions: calm, launcher: launcher({ leads, sessions: [own({ context: 95 })] }) }), other = lead({ session: '0a000009', stage: 'krepi/0.1', context: 79 });
  const channel = await open(page, '/', of([lead(), other]));
  await expect(line(page)).toHaveText(`kalyx 0.2 项目会话${FULL}`);
  await line(page).getByRole('link').click();
  await expect(page).toHaveURL(url => url.hash === '#lead-0a000008');
  await inView(page, '#lead-0a000008');
  const cards = page.locator('#controlled [data-session]');
  await expect(cards).toHaveCount(3);
  await expect(hints(page)).toHaveText([FULL]);
  await expect(page.locator('#lead-0a000008 [data-cell="handoff"]')).toHaveCount(1);
  await expect(cards.locator('[data-cell="context"]')).toHaveText(['上下文用了 85%', '上下文用了 79%', '上下文用了 95%']);
  await expect(page.locator('#lead-0a000008').getByRole('button')).toHaveCount(0);
  await noSidewaysScroll(page);
  await page.screenshot({ path: `${info.project.outputDir}/screens/handoff-card-${info.project.name}.png`, fullPage: true, animations: 'disabled' });

  // A day later it is full, and nobody has signed anything.
  await page.clock.setFixedTime(NOW + 24 * 3_600_000);
  await say(channel, 1, of([lead({ context: 100 }), other]));
  await expect(hints(page)).toHaveText([FULL.replace('85%', '100%')]);
  expect(sent.get(page)).toEqual([]);

  await page.evaluate('window.sameDocument = true');
  await say(channel, 2, of([lead({ context: 12 }), other]));
  await expect(hints(page)).toHaveCount(0);
  await expect(page.locator('#lead-0a000008 [data-cell="context"]')).toHaveText('上下文用了 12%');
  await page.goBack();
  await expect(page.getByTestId('kpis')).toBeVisible();
  await expect(line(page)).toHaveCount(0);

  await say(channel, 3, of([lead(), other]));
  await expect(line(page)).toHaveCount(1);
  const handed = of([lead({ handed: { session: '0a00000a', account: 1 } }), other]);
  await say(channel, 4, handed);
  await expect(line(page)).toHaveCount(0);
  expect(await page.evaluate('window.sameDocument')).toBe(true);
  channel.held = { ...channel.held!, topics: { ...channel.held!.topics, ...handed } };
  await page.goto('/sessions');
  await expect(page.locator('#lead-0a000008 [data-cell="handed"]')).toHaveText('已经交给 Claude Code 1 · alpha 的会话，编号 0a00000a');
  await expect(hints(page)).toHaveCount(0);
});

test('a link leads to a session that stands behind the button by now, which opens; and who comes back finds the page as he left it', async ({ page }) => {
  await open(page, '/sessions#lead-00000007', {});
  const more = page.locator('[data-more="leads"]'), there = page.locator('#lead-00000007'), goAndComeBack = async () => {
    await page.evaluate('window.scrollTo(0, 0)');
    await page.locator(`[data-todo="${K}/T02"]`).first().click();
    await expect(page.locator(`[data-ask][data-id="${K}/T02"]`)).toBeVisible(); // the other page is there, and this one gone
    await page.goBack();
    await expect(more).toBeVisible();
    await quiet(page);
    // For as long as a page looks for the place that its address names (useHashScroll).
    await page.evaluate('new Promise(done => { let n = 45; const next = () => (n-- > 0 ? requestAnimationFrame(next) : done()); next(); })');
    expect(await page.evaluate('window.scrollY')).toBeLessThan(5);
  };
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  await expect(there).toBeInViewport();
  await goAndComeBack();
  await expect(there).toBeVisible();
  await more.click();
  await goAndComeBack();
  await expect(there).toHaveCount(0);
});

test('where the code that says so does not load, that is said, and it is asked for again with what is new', async ({ page }) => {
  const CODE = '**/src/board/handoff.ts*', UNSAID = '还没有算出项目会话要不要交接', main = page.locator('main');
  await page.route(CODE, r => r.abort());
  const channel = await open(page, '/', {});
  await expect(main).toContainText(UNSAID);
  await expect(line(page)).toHaveCount(0);
  await page.unroute(CODE);
  await say(channel, 1, { sessions: { ...sessions } });
  await expect(line(page)).toHaveCount(1);
  await expect(main).not.toContainText(UNSAID);
});
