// The Antigravity App on the pages, without a browser (koine/0.4/A02/T04; the numbers are rows of progress/data/koine-0.4/a02-t04-cases.tsv and, as `row`, of
// a02-t04-design.tsv): which of its accounts can be chosen and why no other, which way each step of a task goes that has its session there, which buttons are shut,
// and what is said of a session (src/board/{antigravity,acts,launcher}.ts).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AppReport, AppSession, SessionReport } from '../../launcher/protocol.ts';
import { ANTIGRAVITY, APP_STEPS } from '../../shared/command/stages.ts';
import type { Action } from '../../shared/ledger/advance.ts';
import { OTHERS, type Other } from '../../shared/ledger/other.ts';
import { sessionNameOf } from '../../shared/session-names.ts';
import { actsOf, type Choice, choiceGroups, choiceKey, chosenOf, deafText, putAway, seatsText, shutSince, wayOf, withoutOwn, type Way } from '../../src/board/acts.ts';
import { appActs, appLine, appRoster, appShut, barredIn, barredOf, cannotInApp, careInApp, comesInApp, modelInApp, waitsInApp } from '../../src/board/antigravity.ts';
import { accountIn, advanceSteps, commandOf, dispatchDraft } from '../../src/board/command.ts';
import { appStatusOf, inAppOf, launcherOf, type LauncherTopic } from '../../src/board/launcher.ts';
import { appAccountOf, sessionLine, sessionsOf, type SessionReading, type SessionsTopic, type TaskReading } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { freeSince } from '../../src/board/waited.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { taskCore, taskGithub, taskLive } from '../fixtures/board/task-sample.ts';
import { accounts, session } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(taskCore), OPEN = { open: true, waiting: 0, recent: [] }, NOBODY: LauncherTopic = { answers: true, sessions: [], paused: [] };
const APP: AppReport = { app: 'on', account: 1, accounts: [1, 2], sessions: [] };
/** What the Mac says of the App's sessions: those of the account that is signed in. */
const tasks = (of: Partial<TaskReading>[], read: 'ok' | 'closed' = 'ok', account: string | null = 'Antigravity 1') =>
  ({ read, readAt: null, account, left: 0, sessions: of.map((s): TaskReading => ({ project: s.task?.split('/')[0] ?? 'koine', task: null, role: 'task', status: 'idle', waitingFor: null, since: null, ...s })) });
const sessions = (of: SessionReading[] = [], its: ReturnType<typeof tasks> | null = tasks([])): SessionsTopic => ({
  state: 'ok', accounts: accounts.map(a => ({ ...a, read: 'ok' })), sessions: of, questions: [], heavy: null, tasks: its,
  antigravity: [1, 2].map(n => ({ name: `Antigravity ${n}`, short: null, at: null, why: 'none', lastAt: null, groups: [] })),
});
const live = (l: Partial<LauncherTopic> = {}, more: object = {}): BoardLive =>
  taskLive({ topics: { github: taskGithub, commands: OPEN, launcher: { ...NOBODY, ...l }, sessions: sessions(), ...more } } as Partial<BoardLive>);
const withApp = (app: Partial<AppReport> = {}, more: object = {}, l: Partial<LauncherTopic> = {}) => live({ antigravity: { ...APP, ...app }, ...l }, more);

const steps = advanceSteps(atlas, live()), START = steps.find(s => s.action === 'start')!.subject, BATCH = steps.find(s => s.action === 'open-batch')!.subject;
const its = (task: string, more: Partial<AppSession> = {}): AppSession => ({ session: 'a1b2c3d4', task, account: 1, status: 'idle', asked: 'light', actual: 'light', ...more });
const way = (l: BoardLive, subject: string, action: Action | Other): Way => wayOf(launcherOf(l), sessionsOf(atlas, l), { subject, action });
const apps = (l: BoardLive): Choice[] | undefined => {
  const w = way(l, START, 'start');
  return w.by === 'dispatch' ? w.apps : undefined;
};
const shut = (l: BoardLive) => apps(l)!.map(c => c.why);

describe('T04: in which account of the App a session can be opened (row 58)', () => {
  it('case 39: the one that is signed in, with no session there too, and none is chosen; of any other it is said why not, each in its own words', () => {
    expect(apps(withApp())).toEqual([
      { app: true, account: 1, name: 'Antigravity 1', seats: '调度程序开着 0 个' }, { app: true, account: 2, name: 'Antigravity 2', seats: '调度程序开着 0 个', shut: true, why: 'App 现在登录的是 Antigravity 1' },
    ]);
    const said = [{ account: 2 }, { account: 'other' as const }, { app: 'app-closed' as const, account: null }, { app: 'app-signed-out' as const, account: null }, { app: 'app-unread' as const, account: null }, { account: null }].map(x => shut(withApp(x)));
    expect(said).toEqual([
      ['App 现在登录的是 Antigravity 2', undefined], ...['App 现在登录的是 Mac 的配置里没有的账号', 'Mac 上的 Antigravity 没有开', 'Antigravity 没有登录', '读不到 Antigravity', '读不到 App 登录的是谁'].map(why => [why, why]),
    ]);
    // Of what it said last nothing is known to hold, and a word that is newer than the page is not that it can be read.
    expect(shut(withApp({}, {}, { answers: false }))).toEqual(Array(2).fill('调度程序没有答话，不知道 App 登录的是谁'));
    expect(shut(withApp({ app: 'asleep' as 'on' }))).toEqual(Array(2).fill('读不到 Antigravity'));
  });

  it('row 29: says how many sessions the launcher has there and no bound, and they take no seat of Claude Code\'s', () => {
    const many = [its(BATCH), its('koine/0.4/A09/T01', { status: 'unread' }), its('koine/0.4/A09/T02', { account: 2 }), its('koine/0.4/A09/T03', { status: 'unsure' }), its('koine/0.4/A09/T04', { status: 'lost' }), its('koine/0.4/A09/T05', { archived: '2027-01-15T08:42:00Z' })];
    expect(apps(withApp({ sessions: many }))!.map(c => c.seats)).toEqual(['调度程序开着 2 个，可能还有 1 个', '调度程序开着 1 个']);
    const seats = { total: [1, 6] as [number, number], accounts: { 1: [1, 3] as [number, number] } }, text = (l: BoardLive) => [seatsText(sessionsOf(atlas, l), seats), (way(l, START, 'start') as { choices: Choice[] }).choices];
    expect(text(withApp({ sessions: many }, {}, { seats }))).toEqual(text(live({ seats })));
  });

  it('the two products stand in a group each, and the same number is not the same account; one list without a name where there is no App', () => {
    const w = way(withApp(), START, 'start') as Extract<Way, { by: 'dispatch' }>, plain = way(live(), START, 'start') as typeof w;
    expect(choiceGroups(w).map(g => [g.title, g.choices.map(choiceKey)])).toEqual([['Claude Code', [1, 2, 3, 4].map(n => `claude ${n}`)], ['Antigravity', ['antigravity 1', 'antigravity 2']]]);
    expect([chosenOf(w, 'claude 1')?.name, chosenOf(w, 'antigravity 1')?.name, chosenOf(w, undefined)]).toEqual(['Claude Code 1', 'Antigravity 1', undefined]);
    expect(choiceGroups(plain)).toEqual([{ choices: plain.choices }]);
    // With a short name it is called as on every other page.
    expect(appAccountOf({ antigravity: [{ name: 'Antigravity 1', short: 'north 2', at: null, why: 'none', lastAt: null, groups: [] }] }, 1)).toBe('Antigravity 1 · north\u00a02');
    // The accounts of Claude Code are not read, and the App's are the launcher's to say.
    const l = withApp({}, { sessions: undefined }), none = way(l, START, 'start') as typeof w;
    expect([none.by, choiceGroups(none).map(g => g.title), way(live({}, { sessions: undefined }), START, 'start').by]).toEqual(['dispatch', ['Antigravity'], 'none']);
  });

  it('while he reads what he is to sign: another account was signed in, the App was shut, or the task has a session by now', () => {
    const now = (l: BoardLive, key: string) => shutSince(way(l, START, 'start'), key);
    expect([now(withApp(), 'antigravity 1'), now(withApp({ account: 2 }), 'antigravity 1'), now(withApp({ app: 'app-closed', account: null }), 'antigravity 1'), now(withApp({}, {}, { answers: false }), 'antigravity 1')])
      .toEqual([undefined, 'Antigravity 1 现在开不了：App 现在登录的是 Antigravity 2', 'Antigravity 1 现在开不了：Mac 上的 Antigravity 没有开', 'Antigravity 1 现在开不了：调度程序没有答话，不知道 App 登录的是谁']);
    // The Mac says nothing of the App any more, or has this account no more; and of Claude Code's likewise.
    expect([now(live(), 'antigravity 1'), now(withApp({ accounts: [2], account: 2 }), 'antigravity 1'), now(withApp(), 'claude 9')]).toEqual(['Antigravity 1', 'Antigravity 1', 'Claude Code 9'].map(name => `${name} 现在选不了：Mac 没有说有它`));
    expect([now(live(), 'claude 1'), shutSince({ by: 'dispatch', choices: [], own: {} as SessionReport }, 'claude 1')]).toEqual([undefined, undefined]);
    // Nobody can tell by now whether the App has one: no other account takes it, Claude Code's neither.
    expect(now(withApp({ sessions: [its(START, { status: 'unsure' })] }), 'claude 1')).toBe('Claude Code 1 现在开不了：Antigravity 1 里可能已经有它的会话');
    // Of the seats of Claude Code the launcher judges, as before.
    const full = { seats: { total: [6, 6] as [number, number], accounts: { 1: [3, 3] as [number, number] } } };
    expect(now(withApp({}, {}, full), 'claude 1')).toBeUndefined();
    expect(way(withApp({ sessions: [its(START, { status: 'opening' })] }), START, 'start')).toMatchObject({ by: 'none', why: '正在 Antigravity 1 里开它的会话' });
  });

  it('row 28: what is signed for the App says so, and names its account; the text is the one that is sent, and that for Claude Code is as ever', async () => {
    const step = steps.find(s => s.subject === START)!, signed = async (workspace?: string) => dispatchDraft(step, 1, step.crew, '先做桌面。', workspace), [app, claude] = [await signed(ANTIGRAVITY), await signed()], SAYS = '这个会话在 Antigravity 里';
    expect([app.command.account, app.command.body, claude.command.body]).toEqual([1, { workspace: 'antigravity' }, { workspace: 'shared' }]);
    expect([app.brief!.includes(SAYS), claude.brief === step.brief(step.crew, '先做桌面。'), claude.brief!.includes(SAYS), app.command.object === claude.command.object]).toEqual([true, true, false, false]);
    expect(app.brief!.split('\n').filter(l => !l.includes(SAYS)).join('\n')).toBe(claude.brief);
    expect([app, claude].map(d => accountIn(commandOf(d, 0, new Uint8Array(16))))).toEqual(['Antigravity 1', 'Claude Code 1']);
  });

  it('case 40: without an App in the config everything is as it is now, and with one that has no session of a task only the accounts are more', () => {
    const view = [session(sessionNameOf(BATCH), { account: '账号 3' })], more = { sessions: sessions(view) };
    for (const [a, b] of [[live(), withApp()], [live({}, more), withApp({}, more)], [live({ paused: [BATCH] }), withApp({}, {}, { paused: [BATCH] })]]) {
      for (const s of steps) {
        const [x, y] = [a, b].map(l => way(l, s.subject, s.action)), { apps: its, ...rest } = y as { apps?: Choice[] };
        expect([rest, 'apps' in x, its !== undefined], `${s.subject} ${s.action}`).toEqual([x, false, x.by === 'dispatch']);
        expect([actsOf(launcherOf(b), s.subject), sessionLine(launcherOf(b), sessionsOf(atlas, b), s.subject)]).toEqual([actsOf(launcherOf(a), s.subject), sessionLine(launcherOf(a), sessionsOf(atlas, a), s.subject)]);
        expect([...[a, b].flatMap(x => [barredOf(launcherOf(x), s.subject), barredOf(launcherOf(x), s.subject, OTHERS)])]).toEqual([[], [], [], []]);
      }
    }
  });
});

describe('T04: the steps of a task that has its session in the App (rows 59 to 61)', () => {
  const on = (more: Partial<AppSession> = {}, topics: object = {}, l: Partial<LauncherTopic> = {}) => withApp({ sessions: [its(BATCH, more)] }, topics, l);

  it('row 59: the four go into it, however it stands; it is not started again, and says what is done instead', () => {
    for (const status of ['idle', 'shell', 'busy', 'waiting', 'stopping', 'unread', 'opening'] as const) {
      for (const action of ['open-batch', 'write-stop', 'close', 'unblock'] as const) expect(way(on({ status }), BATCH, action), `${action} ${status}`).toEqual({ by: 'app', inApp: its(BATCH, { status }) });
      if (status !== 'opening') expect(way(on({ status }), BATCH, 'start')).toMatchObject({ by: 'none', why: '它已经有会话，签重启让它接着做', inApp: { session: 'a1b2c3d4' } });
    }
    // The gate of the stage is no step of it.
    expect(way(on(), steps.find(s => s.action === 'gate')!.subject, 'gate').by).toBe('lead');
  });

  it('case 37: what is not done there is shut, each reason once; and nothing else has the way to it', () => {
    const l = launcherOf(on()), STOP = 'Antigravity 的会话收不到中途的话，要停就签停止', SAY = '做没做看不出来，到 App 里说';
    expect(barredOf(l, BATCH)).toEqual([{ names: ['先停一下', '继续'], why: STOP }, { names: ['发消息'], why: '这一版不做，到 App 里说' }]);
    // One that was put away is none of the task's; of the session itself it holds all the same.
    const away = launcherOf(withApp({ sessions: [its(BATCH, { archived: '2027-01-15T08:42:00Z' })] }));
    expect([barredOf(away, BATCH), barredOf(away, 'a1b2c3d4', ['message']).length]).toEqual([[], 1]);
    expect([barredOf(l, BATCH, OTHERS), barredOf(l, BATCH, ['notify']), barredOf(l, 'a1b2c3d4', ['message'])]).toEqual([[{ names: ['写计划变更', '告知各项目'], why: SAY }], [{ names: ['告知各项目'], why: SAY }], [{ names: ['发消息'], why: '这一版不做，到 App 里说' }]]);
    // By the task and by the session, for a button and a confirmation that is open have the one or the other.
    for (const about of [BATCH, 'a1b2c3d4']) expect(['pause', 'resume', 'message', 'plan-change', 'notify'].map(what => barredIn(l, what, about))).toEqual([STOP, STOP, '这一版不做，到 App 里说', SAY, SAY]);
    expect(['stop', 'restart', 'unblock', 'close', 'toString'].map(what => barredIn(l, what, BATCH))).toEqual(Array(5).fill(undefined));
    expect([way(on(), BATCH, 'plan-change'), way(on(), BATCH, 'notify')]).toEqual(Array(2).fill({ by: 'none', why: SAY, inApp: its(BATCH) }));
    // Of no other task, and of no session of Claude Code's, is anything shut.
    expect([barredOf(l, START, OTHERS), barredIn(l, 'message', 'b1b2c3d4'), way(on(), START, 'plan-change').by]).toEqual([[], undefined, 'copy']);
    expect(deafText(l, sessionsOf(atlas, on()), 'a1b2c3d4')).toBe('这一版不做，到 App 里说');
    // It was told to pause before it had this session: what lifts that is not taken there.
    const paused = on({}, {}, { paused: [BATCH] });
    expect([actsOf(launcherOf(paused), BATCH), way(paused, BATCH, 'close')]).toEqual([{ paused: true, acts: [] }, { by: 'none', why: `它标着“先停一下”，推进排着不送。${STOP}` }]);
    // Every one that the launcher refuses there (APP_STEPS) is shut, and no other.
    for (const action of ['open-batch', 'write-stop', 'close', ...OTHERS] as const) expect(barredIn(l, action, BATCH) === undefined, action).toBe(APP_STEPS.includes(action));
  });

  it('case 41: one that `agy-session` or he has opened is his to go to, with the text and no signed step, and is not started again', () => {
    const more = { sessions: sessions([], tasks([{ task: BATCH }, { task: START, status: 'busy' }])) }, NAME = sessionNameOf(BATCH);
    for (const [subject, action] of [[BATCH, 'open-batch'], [START, 'start']] as const) expect(way(withApp({}, more), subject, action)).toMatchObject({ by: 'copy', why: '它在 App 的会话里做，那个会话不归调度程序管', app: { account: 'Antigravity 1', href: 'https://antigravity.google.com/' } });
    expect(way(withApp({}, more), BATCH, 'open-batch')).toMatchObject({ app: { name: NAME } });
    // Without an App in the launcher's config the card is what it was.
    expect(way(live({}, more), BATCH, 'open-batch')).toEqual({ by: 'copy', why: '它在 App 的会话里做，那个会话不归调度程序管', app: { name: NAME, account: 'Antigravity 1', status: '空闲' } });
  });

  it('its own session is not told of as another one, and another one is', () => {
    const report = (...of: Partial<TaskReading>[]) => ({ sessions: sessions([], tasks(of)) }), twin = (l: BoardLive) => (way(l, BATCH, 'close') as { twin?: string }).twin;
    expect([twin(on({}, report({ task: BATCH }))), twin(on({}, report({ task: BATCH, role: 'review' }, { task: BATCH })))]).toEqual([undefined, undefined]);
    expect(twin(on({}, report({ task: BATCH }, { task: BATCH })))).toBe('App 里还有一个会话也在做它：Antigravity 1');
    expect(twin(on({}, { sessions: sessions([session(sessionNameOf(BATCH), { account: '账号 3' })], tasks([{ task: BATCH }])) }))).toBe('App 里还有一个会话也在做它：Claude Code 3');
    // Another account is signed in: what is there is not its own.
    expect(twin(on({ status: 'unread' }, { sessions: sessions([], tasks([{ task: BATCH }], 'ok', 'Antigravity 2')) }))).toBe('App 里还有一个会话也在做它：Antigravity 2');
    expect(twin(on({}, { sessions: sessions([], tasks([{ task: BATCH }], 'ok', null)) }))).toBeUndefined();
  });

  it('row 26: of one that may have been opened the page says so, opens another only where the launcher looks first, and shuts every other account', () => {
    const l = withApp({ sessions: [its(START, { status: 'unsure' })] }), w = way(l, START, 'start') as Extract<Way, { by: 'dispatch' }>, MAY = 'Antigravity 1 里可能已经有它的会话';
    expect([w.by, [...w.choices, ...w.apps!].map(c => c.why)]).toEqual(['dispatch', [MAY, MAY, MAY, MAY, undefined, MAY]]);
    expect(w.note).toBe(`${MAY}，不知道开没开出来：再签先查一遍，有就不开。也可能在另一个账号里，换登录看一眼`);
    // Another account is signed in: nobody can look through its own, and nothing is opened.
    expect((way(withApp({ account: 2, sessions: [its(START, { status: 'unsure' })] }), START, 'start') as typeof w).apps!.map(c => c.why)).toEqual(['App 现在登录的是 Antigravity 2', MAY]);
    expect(way(withApp({ sessions: [its(START, { status: 'unsure' })] }, { sessions: sessions([], tasks([{ task: START }])) }), START, 'start')).toMatchObject({ by: 'copy', why: expect.stringContaining('多半就是'), app: { account: 'Antigravity 1' } });
    expect(way(on({ status: 'unsure' }), BATCH, 'close')).toMatchObject({ by: 'none', why: expect.stringContaining('不知道它的会话开没开出来') });
    // Signed once more, both are there for a moment: the new one is its session.
    expect(inAppOf(launcherOf(withApp({ sessions: [its(START, { status: 'unsure' }), its(START, { session: 'b1b2c3d4', status: 'opening' })] })), START)?.session).toBe('b1b2c3d4');
    expect(way(on({ status: 'lost' }), BATCH, 'close')).toMatchObject({ by: 'none', why: expect.stringMatching(/没有了.*“停止”.*再开一个新的/) });
  });
});

describe('T04: what is said of a session in the App', () => {
  it('what cannot be read is neither at rest nor gone, and one that was put away is not said to be at rest now', () => {
    const words = (['opening', 'unsure', 'idle', 'shell', 'busy', 'waiting', 'stopping', 'lost', 'unread'] as const).map(status => appStatusOf({ status }));
    expect(words).toEqual(['正在开', '可能开出来了', '空闲', '空闲，后台有命令在跑', '忙', '在等你', '正在停', '会话没有了', '读不到它的状态']);
    expect([appStatusOf({ status: 'idle', archived: '2027-01-15T08:42:00Z' }), appStatusOf({ status: 'busy', archived: '2027-01-15T08:42:00Z' }), appStatusOf({ status: 'newer' as 'idle' })]).toEqual(['归档了', '忙', 'newer']);
  });

  it('the boards name it, also while the Mac cannot read the App, and a task that has it is not one that nobody has begun', () => {
    const closed = { sessions: sessions([], tasks([], 'closed', null)) }, line = (l: BoardLive) => sessionLine(launcherOf(l), sessionsOf(atlas, l), START);
    expect(line(withApp({ app: 'app-closed', account: null, sessions: [its(START, { status: 'unread' })] }, closed))).toEqual({ kind: 'own', session: { name: sessionNameOf(START), account: 'Antigravity 1', status: '读不到它的状态' }, more: 0 });
    expect(line(withApp({ sessions: [its(START, { archived: '2027-01-15T08:42:00Z' })] })).kind).not.toBe('own');
    const own: SessionReport = { session: 'c1b2c3d4', task: START, account: 2, status: 'stopped', dialog: false, asked: { model: null, effort: null, ultracode: null }, actual: { model: null, effort: null, ultracode: null }, otherVersion: false, oldChannel: false };
    expect(line(live({ sessions: [own] })).session).toMatchObject({ account: 'Claude Code 2', status: '停着' });
    expect([freeSince(atlas, withApp(), START), freeSince(atlas, withApp({ sessions: [its(START)] }), START)]).toEqual([freeSince(atlas, live(), START), undefined]);
    expect(freeSince(atlas, live(), START)).toBeDefined();
  });

  it('it stands in the list of the launcher\'s own and not once more among the others; what nobody can tell of stays there', () => {
    const l = (more: Partial<AppSession>) => withApp({ sessions: [its(BATCH, more)] }, { sessions: sessions([], tasks([{ task: BATCH }, { task: BATCH }, { task: BATCH, role: 'review' }])) });
    const rows = (x: BoardLive) => (({ yours, others }) => [...yours, ...others])(sessionsOf(atlas, x)), left = (x: BoardLive) => withoutOwn(launcherOf(x), rows(x)).length;
    expect([rows(l({})).length, left(l({})), left(l({ account: 2 })), left(l({ status: 'unsure' })), left(l({ status: 'lost' }))]).toEqual([3, 2, 3, 3, 3]);
    // The Mac's report leaves out what was put away: the one that it has he opened himself.
    expect(left(l({ archived: '2027-01-15T08:42:00Z' }))).toBe(3);
    // One that reviews its task is another one, also where its own is not in the report.
    expect(left(withApp({ sessions: [its(BATCH)] }, { sessions: sessions([], tasks([{ task: BATCH, role: 'review' }])) }))).toBe(1);
  });

  it('what can be signed of it, and what comes of that, in words of its own: a stopped one is still there', () => {
    const at = '2027-01-15T08:42:00Z', acts = (more: Partial<AppSession>) => appActs(its(BATCH, more));
    expect([acts({}), acts({ status: 'busy' }), acts({ status: 'unread' }), acts({ status: 'opening' }), acts({ status: 'unsure' }), acts({ status: 'lost' }), acts({ archived: at })])
      .toEqual([['stop', 'restart'], ['stop', 'restart'], ['stop', 'restart'], ['stop'], ['stop'], ['stop'], ['restart']]);
    expect(comesInApp('stop', its(BATCH))).toEqual(['忙着也照停：正在做的一步会断，后台的命令也停掉。', '它派出的 swarm 停不停，没有试过。', '停了会话还在，不占位子，以后还能推进。', '还没有送进去的命令当场了结，要做就重新签。']);
    expect(comesInApp('stop', its(BATCH, { status: 'opening' }))[0]).toBe('它正在开：开出来就停。');
    expect(comesInApp('stop', its(BATCH, { status: 'unsure' })).join('')).toMatch(/只从名下去掉.*另一个账号里，换登录看一眼/);
    expect([comesInApp('stop', its(BATCH, { status: 'lost' })).length, comesInApp('stop', its(BATCH, { status: 'lost' }), true).length]).toEqual([2, 1]);
    expect([comesInApp('restart', its(BATCH)), comesInApp('restart', its(BATCH), true), comesInApp('restart', its(BATCH, { archived: at }))].map(x => x.join(''))).toEqual([
      '先停下，再送一句话让它接着做：正在做的一步会断。还没有送进去的推进，那句话送到之后再送。', '先停下，再送一句话让它接着做：正在做的一步会断。任务已经关闭：它不会自己接着做。', '从归档里拿出来，再送一句话，以后不再自动归档。任务已经关闭：它不会自己接着做。',
    ]);
    expect([its(BATCH), its(BATCH, { status: 'opening' }), its(BATCH, { status: 'unsure' }), its(BATCH, { status: 'lost' }), its(BATCH, { archived: at })].map(s => (['stop', 'restart'] as const).map(act => cannotInApp(s, act))))
      .toEqual([[undefined, undefined], [undefined, '它还在开'], [undefined, '不知道它开没开出来'], [undefined, 'App 里没有它了'], ['它归档了，没有什么可停的', undefined]]);
    for (const act of ['stop', 'restart'] as const) for (const status of ['idle', 'opening', 'unsure', 'lost'] as const) expect(comesInApp(act, its(BATCH, { status })).join('')).not.toMatch(/名册|占一个位子/);
    expect(putAway([its(BATCH), its(START, { archived: at })]).map(x => x.length)).toEqual([1, 1]);
  });

  it('that what is signed would wait, and for what; the page says of a launcher that does not answer by itself', () => {
    const says = (app: Partial<AppReport>, more: Partial<AppSession>, what: 'step' | 'stop' | 'restart', l: Partial<LauncherTopic> = {}) => {
      const x = withApp(app, {}, l);
      return waitsInApp(launcherOf(x), sessionsOf(atlas, x), its(BATCH, more), what);
    };
    expect(says({ account: 2 }, { status: 'unread' }, 'step')).toBe('App 现在登录的是 Antigravity 2：签了先排着，好了自己接着送');
    for (const what of ['stop', 'restart'] as const) expect([says({ app: 'app-closed', account: null }, { status: 'unread' }, what), says({}, { status: 'busy' }, what)]).toEqual([`Mac 上的 Antigravity 没有开：${what === 'stop' ? '先直接停；停不成就排着，满 5 分钟不做' : '签了先排着，满 5 分钟就不做了'}`, undefined]);
    expect((['idle', 'shell', 'busy', 'waiting', 'unread'] as const).map(status => says({}, { status }, 'step'))).toEqual([undefined, undefined, ...['在忙', '停着等你答它', '读不到状态'].map(is => `它现在${is}：签了先排着，空下来就送进去`)]);
    expect(says({ account: 2 }, {}, 'step', { answers: false })).toBeUndefined();
    expect(appShut(launcherOf(live()), sessionsOf(atlas, live()), 1)).toBeDefined();
  });

  it('how the App is, in a line above its sessions, and nothing of it where there is none', () => {
    const line = (app: Partial<AppReport>, l: Partial<LauncherTopic> = {}) => (x => appLine(launcherOf(x), sessionsOf(atlas, x)))(withApp({ sessions: [its(BATCH)], ...app }, {}, l)), NOT = '：会话在做什么读不到，开工现在开不了';
    expect([line({}), line({ account: 2 }), line({ account: 'other' }), line({ app: 'app-closed', account: null }), line({}, { answers: false })])
      .toEqual(['App 现在登录的是 Antigravity 1，调度程序开着 1 个', 'App 现在登录的是 Antigravity 2，调度程序开着 0 个', `App 现在登录的是 Mac 的配置里没有的账号${NOT}`, `Mac 上的 Antigravity 没有开${NOT}`, '调度程序没有答话，不知道 App 登录的是谁']);
    expect([appLine(launcherOf(live()), sessionsOf(atlas, live())), appRoster(launcherOf(live())), appRoster(launcherOf(withApp({ sessions: [its(BATCH)] })))]).toEqual([undefined, [], [{ session: 'a1b2c3d4', task: BATCH, account: 1, status: 'idle', app: true }]]);
  });

  it('what is to be seen to: where it may be, that it is gone, what may still wait in the App, and the model that was read back', () => {
    const said = careInApp(its(BATCH, { queued: ['cmd-1', 'cmd-2'], late: ['cmd-3'] }));
    expect(said).toEqual(['停过的话可能还排在 App 里：先签重启，或在 App 里说话时写明编号 cmd-1、cmd-2 不再算数：不写，它会跟着你那句话一起出来照做', '停过的那一条后来进了会话：编号 cmd-3']);
    expect(careInApp(its(BATCH, { status: 'unsure' }))).toEqual(['可能开出来了，到 App 里看；也可能在另一个账号里，换登录看一眼。确实没有，就签“停止”，把它从名下去掉']);
    expect([careInApp(its(BATCH, { status: 'lost' }))[0], careInApp(its(BATCH, { status: 'lost' }), true)[0]]).toEqual(['App 里没有它了：签“停止”，把它从名下去掉，它的任务就能再开一个新的', 'App 里没有它了：签“停止”，把它从名下去掉']);
    expect([careInApp(its(BATCH)), careInApp(its(BATCH, { status: 'waiting' }))]).toEqual([[], ['停着等你答它，到 App 里答']]);
    expect([modelInApp(its(BATCH)), modelInApp(its(BATCH, { actual: null })), modelInApp(its(BATCH, { actual: 'other' }))]).toEqual([[{ name: '模型', asked: 'light' }], [{ name: '模型', asked: 'light' }], [{ name: '模型', asked: 'light', actual: 'other' }]]);
  });

  it('case 47: the report that the launcher, the verifier and the server have is read here, and its sessions are none of Claude Code\'s (tests/fixtures/launcher/)', () => {
    const { app } = JSON.parse(readFileSync(new URL('../fixtures/launcher/reports.json', import.meta.url), 'utf8')) as Record<'app', LauncherTopic>, l = live(app), now = launcherOf(l);
    expect(now).toMatchObject({ is: 'on', sessions: [], antigravity: app.antigravity });
    expect(app.antigravity!.sessions.map(appStatusOf)).toEqual(['忙', '读不到它的状态', '可能开出来了', '归档了']);
    expect(putAway(app.antigravity!.sessions)[0].map(s => s.session)).toEqual(['0a00000b']);
    expect(app.antigravity!.sessions.flatMap(s => careInApp(s)).length).toBe(3);
  });
});
