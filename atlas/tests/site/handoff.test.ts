// That a project's session is to be handed over, and until when a task's has to wait, in the words of 会话与用量 and of the overview
// (src/board/{handoff,alerts}.ts; koine/0.4/A03/T01), by the rows of progress/data/koine-0.4/a03-t01-hints.tsv and the cases of
// a03-t01-cases.tsv; and that nothing that can be signed is another for it (case 34). The rules alone are in tests/shared/handoff.test.ts, the
// pages in e2e/handoff.spec.ts. It is 04:00 in the site's time zone, and all is invented.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LeadReport, SessionReport } from '../../launcher/protocol.ts';
import { HOUR } from '../../shared/usage/forecast.ts';
import { actsOf, choicesOf, openBeside, seatsText, sessionActs, wayOf } from '../../src/board/acts.ts';
import { alertsOf } from '../../src/board/alerts.ts';
import { board } from '../../src/board/board.ts';
import { columnsOf } from '../../src/board/columns.ts';
import { advanceSteps, otherSteps } from '../../src/board/command.ts';
import { cardHint, contextText, leadAlerts, leadId, rowSaid } from '../../src/board/handoff.ts';
import { launcherOf, type LauncherTopic } from '../../src/board/launcher.ts';
import { sessionsOf, type AccountReading, type SessionReading, type SessionsTopic } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { todosOf } from '../../src/board/todo.ts';
import { courseText, usageOf } from '../../src/board/usage.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { T, taskCore, taskGithub, taskLive } from '../fixtures/board/task-sample.ts';
import { session } from '../fixtures/sessions/sample.ts';

const NOW = Date.parse('2026-12-24T12:00:00Z'), iso = (hours: number) => new Date(NOW + hours * HOUR).toISOString();
const atlas = buildAtlas({ ...taskCore, diagnostics: [] });

/** An account whose week ends in `resets` hours, used at `pace` points an hour, and at `six` in the last 6 hours; `used` null: no reading. */
function account(n: number, used: number | null, { resets = 100, pace = 0.1, six = pace }: { resets?: number | null; pace?: number; six?: number } = {}): AccountReading {
  const hours = [used ?? 0];
  for (let i = 0; i < 48; i++) hours.unshift(Math.max(0, hours[0] - (i < 6 ? six : pace)));
  return { name: `账号 ${n}`, read: 'ok', week: used, resets: used === null || resets === null ? null : iso(resets), usageAt: used === null ? null : iso(0), usageWhy: used === null ? 'expired' : null, hours: used === null ? null : hours };
}
const fine = account(1, 30), gone = account(1, 99);
const tuning = { model: 'large', effort: 'high', ultracode: false };
const lead = (more: Partial<LeadReport> = {}): LeadReport => ({ session: '0a000008', stage: 'koine/0.4', account: 1, status: 'busy', asked: tuning, actual: tuning, ...more });
const own = (more: Partial<SessionReport> = {}): SessionReport => ({ session: '0a000001', task: T(1), account: 1, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false, ...more });
/** What the Mac and the launcher have said, with no alert but those of the sessions. */
function live(accounts: AccountReading[], sessions: SessionReading[] = [], launcher: Partial<LauncherTopic> = {}, more: object = {}): BoardLive {
  const report: SessionsTopic = { state: 'ok', accounts, antigravity: [], sessions, questions: [], heavy: null };
  return taskLive({ topics: { github: taskGithub, mac: { state: 'online' }, commands: { open: true, waiting: 0, recent: [] }, sessions: report, launcher: { answers: true, sessions: [], paused: [], ...launcher }, ...more } } as Partial<BoardLive>);
}
const seen = (l: BoardLive) => {
  const view = sessionsOf(atlas, l);
  return { view, groups: usageOf(view, NOW), launcher: launcherOf(l) };
};
/** What the card of a session of the launcher's says, in this account. */
const card = (s: SessionReport | LeadReport, a: AccountReading) => {
  const { view, groups } = seen(live([a]));
  return cardHint(s, view, groups, NOW);
};
/** What the row of a session says that somebody else opened. */
const row = (s: SessionReading, a: AccountReading, launcher?: Partial<LauncherTopic>) => {
  const { view, groups, launcher: l } = seen(live([a], [s], launcher));
  return rowSaid([...view.yours, ...view.others][0], l, groups, NOW);
};

describe('what is said of a project\'s session', () => {
  const FULL = (n: number) => `该交接了：上下文用了 ${n}%，到 100% 会自动压缩。照现在的做法交接。`;
  it('case 25, rows 1 and 2: from 80% of the context on', () => {
    expect([0, 79, 80, 100].map(context => card(lead({ context }), fine))).toEqual([undefined, undefined, FULL(80), FULL(100)]);
  });
  it('case 25, row 3: without a reading of the context there is none, and that it was not read is said', () => {
    expect([card(lead(), fine), contextText(undefined), contextText(0)]).toEqual([undefined, '上下文没有读数', '上下文用了 0%']);
    // One in the app has none, whoever opened it.
    for (const name of ['Koine 0.4 A01/T01', '整理笔记']) expect(row(session(name), fine), name).toEqual({ context: '上下文没有读数' });
    const one = session('Koine 0.4'); // and the overview leads to it
    expect(row(one, fine)).toEqual({ id: leadId(one.id), context: '上下文没有读数' });
  });
  it('case 25, row 14: the context alone where the quota was not read', () => {
    expect(card(lead({ context: 90 }), account(1, null))).toBe(FULL(90));
  });
  it('case 25, row 15: both reasons are one hint', () => {
    expect(card(lead({ context: 90 }), account(1, 80, { pace: 2, resets: 72 }))).toBe('该交接了：上下文用了 90%，到 100% 会自动压缩；额度约今天 14:00 用完，12-27 04:00 重置。照现在的做法交接。');
  });
  it('case 30, rows 4, 6, 9 and 11: when it is used up, and when it is given anew; at which pace, where that is the one of the last 6 hours', () => {
    const quota = (said: string) => `该交接了：额度${said}。照现在的做法交接。`;
    expect(card(lead(), account(1, 99, { resets: 21 }))).toBe(quota('几乎用完，明天 01:00 重置'));
    expect(card(lead(), account(1, 99, { resets: 2 }))).toBeUndefined();
    expect(card(lead(), account(1, 80, { pace: 1, resets: 72 }))).toBe(quota('约明天 00:00 用完，12-27 04:00 重置'));
    expect(card(lead(), account(1, 70, { pace: 0.5, six: 3, resets: 72 }))).toBe(quota('约今天 14:00 用完（照近 6 小时的速度），12-27 04:00 重置'));
    expect(card(lead(), account(1, 99, { resets: null }))).toBe(quota('几乎用完，重置时间没有读数'));
    expect(card(lead(), account(1, 80, { pace: 1, resets: null }))).toBe(quota('约明天 00:00 用完，重置时间没有读数'));
  });
  it('the time is the one that the quota has on the same page', () => {
    const { view, groups } = seen(live([account(1, 80, { pace: 1, resets: 72 })]));
    expect(courseText(groups[0].lines[0].f, NOW)).toContain('约明天 00:00 用完');
    expect(cardHint(lead(), view, groups, NOW)).toContain('约明天 00:00 用完');
  });
  it('case 32, row 16: none where it is stopped or was handed over', () => {
    expect([lead({ status: 'stopped' }), lead({ status: 'lost' }), lead({ handed: { session: '0a00000a', account: 2 } })].map(s => card({ ...s, context: 99 }, gone))).toEqual([undefined, undefined, undefined]);
    for (const s of [{ status: 'none', state: 'done' }, { status: 'idle', state: 'stopped' }, { status: 'idle', state: 'failed' }] as const) expect(row(session('Koine 0.4', s), gone)).toEqual({});
    // One that stands still and waits for an answer is there all the same, and one that broke off may have gone on since.
    for (const s of [{ status: 'idle', state: 'blocked' }, { status: 'busy', state: 'failed' }] as const) expect(row(session('Koine 0.4', s), gone).hint).toMatch(/^该交接了/);
  });
});

describe('what is said of the others', () => {
  const WAITS = '额度几乎用完，12-28 08:00 重置。任务会话不交接，到时停着等。';
  it('case 32, row 17: of a task\'s the quota, and that it is not handed over', () => {
    expect([card(own(), gone), row(session('Koine 0.4 A01/T01'), gone).hint]).toEqual([WAITS, WAITS]);
    expect(card(own(), account(1, 70, { pace: 0.5, six: 3, resets: 72 }))).toBe('额度约今天 14:00 用完（照近 6 小时的速度），12-27 04:00 重置。任务会话不交接，到时停着等。');
  });
  it('case 25, row 18: nothing of how full its context is', () => {
    expect([card(own({ context: 95 }), fine), contextText(95)]).toEqual([undefined, '上下文用了 95%']);
  });
  it('case 32, row 19: nothing of one of no task, one that reviews, and those of Antigravity', () => {
    for (const name of ['整理笔记', 'Koine 0.4 A01/T01 审查']) expect(row(session(name), gone), name).toEqual({ context: '上下文没有读数' });
    const l = live([gone], [], {}), tasks = { read: 'ok', readAt: null, account: '账号 1', left: 0, sessions: [{ project: 'koine', task: null, role: 'lead', status: 'idle', waitingFor: null, since: iso(-1) }, { project: 'koine', task: T(1), role: 'task', status: 'busy', waitingFor: null, since: iso(-1) }] };
    const { view, groups, launcher } = seen({ ...l, topics: { ...l.topics, sessions: { ...(l.topics.sessions as object), tasks } } } as BoardLive), rows = [...view.yours, ...view.others];
    expect(rows.map(r => r.app)).toEqual(['Antigravity', 'Antigravity']);
    expect(rows.map(r => rowSaid(r, launcher, groups, NOW))).toEqual([{}, {}]);
    expect(leadAlerts(view, launcher, groups, NOW)).toEqual([]);
  });
  it('what the launcher has a card of is said there, and not in its row as well', () => {
    const s = session('Koine 0.4');
    expect(row(s, gone).hint).toMatch(/^该交接了/);
    expect(row(s, gone, { leads: [lead({ session: s.id })] })).toEqual({});
    expect(row(session('Koine 0.4 A01/T01'), gone, { sessions: [own({ session: 'ffffffff' })] }).hint).toBe(WAITS);
  });
});

describe('the overview', () => {
  const of = (l: BoardLive, loaded = true) => alertsOf(atlas, l, null, NOW, loaded ? leadAlerts : undefined), handoffs = (l: BoardLive) => of(l).alerts.filter(a => a.kind === 'handoff');
  const app = session('Koine 0.4'), task = session('Koine 0.4 A01/T01');
  it('has a line for each project\'s session, with the way to where that stands, and none for a task\'s', () => {
    const l = live([gone], [app, task], { sessions: [own({ context: 99 })] });
    expect(handoffs(l)).toEqual([{ kind: 'handoff', title: '1 个项目会话该交接了', items: [{ text: 'koine 0.4 项目会话该交接了：额度几乎用完，12-28 08:00 重置。照现在的做法交接。', to: `/sessions#${leadId(app.id)}` }] }]);
    const { view, groups, launcher } = seen(l);
    expect(view.others.map(r => rowSaid(r, launcher, groups, NOW).id)).toContain(leadId(app.id));
  });
  it('has one for a session that both the Mac\'s report and the launcher have', () => {
    const leads = [lead({ session: app.id, context: 88 }), lead({ session: '0a000009', stage: 'kalyx/0.3', context: 80 }), lead({ session: '0a00000b', stage: 'krepi/0.1', context: 79 })];
    expect(handoffs(live([fine], [app], { leads }))).toMatchObject([{ title: '2 个项目会话该交接了', items: [
      { text: 'koine 0.4 项目会话该交接了：上下文用了 88%，到 100% 会自动压缩。照现在的做法交接。', to: `/sessions#${leadId(app.id)}` }, { text: expect.stringMatching(/^kalyx 0\.3 项目会话该交接了/), to: '/sessions#lead-0a000009' },
    ] }]);
  });
  it('case 29: it goes by itself once the reading is below the line again, or the session was handed over', () => {
    const at = (more: Partial<LeadReport>) => handoffs(live([fine], [], { leads: [lead({ context: 85, ...more })] })).length;
    expect([at({}), at({ context: 12 }), at({ handed: { session: '0a00000a', account: 2 } })]).toEqual([1, 0, 0]);
  });
  it('says of what the launcher told before it stopped answering that it is of then; the quota of one in the app is of now', () => {
    const WAS = '照现在的做法交接。调度程序现在没有答话，会话的情况是它之前报的。', l = live([gone], [app], { answers: false, since: iso(-72), leads: [lead({ session: '0a000009', stage: 'kalyx/0.3', context: 85 })] });
    expect(handoffs(l)[0].items.map(i => [i.text.slice(0, 9), i.text.endsWith(WAS)])).toEqual([['kalyx 0.3', true], ['koine 0.4', false]]);
  });
  it('says so, too, where the verifier does not ask any more, by whose last report the launcher still answers', () => {
    const SILENT = { commands: { open: false, why: 'silent', last: iso(-1), waiting: 0, recent: [] } }, leads = [lead({ session: '0a000009', stage: 'kalyx/0.3', context: 85 })];
    const said = (launcher: Partial<LauncherTopic>, more: object) => handoffs(live([gone], [app], launcher, more))[0].items.map(i => /。([^。]*，会话的情况是它之前报的。)?$/.exec(i.text)?.[1]);
    expect(said({ leads }, SILENT)).toEqual(['Mac 没有来取命令，会话的情况是它之前报的。', undefined]);
    expect(said({ leads, answers: false, since: iso(-72) }, SILENT)).toEqual(['Mac 没有来取命令，会话的情况是它之前报的。', undefined]);
    for (const commands of [{ open: true, waiting: 0, recent: [] }, { open: false, why: 'halted', halt: 'x', waiting: 0, recent: [] }, { open: false, why: 'no-key', waiting: 0, recent: [] }]) expect(said({ leads }, { commands })).toEqual([undefined, undefined]);
  });
  it('asks for what it takes to say so only where there is something to work out, and says until then that it was not', () => {
    const UNSAID = '还没有算出项目会话要不要交接', without = (l: BoardLive) => {
      const { asks, unseen, alerts } = of(l, false);
      expect(alerts.some(a => a.kind === 'handoff')).toBe(false);
      expect(unseen.includes(UNSAID)).toBe(asks === true);
      expect(of(l)).not.toHaveProperty('asks');
      expect(of(l).unseen).not.toContain(UNSAID);
      return asks;
    };
    expect([live([fine], [app, task]), live([gone], [task], { sessions: [own({ context: 99 })] }), live([account(1, null)], [app]), live([fine], [], { leads: [lead()] })].map(without)).toEqual([undefined, undefined, undefined, undefined]);
    expect([live([gone], [app]), live([account(1, 80, { pace: 1 })], [app]), live([fine], [], { leads: [lead({ context: 3 })] }), live([gone], [], { leads: [lead()] })].map(without)).toEqual([true, true, true, true]);
    // Used up at the pace of the last 6 hours alone (row 9).
    const fast = live([account(1, 80, { six: 1.5, resets: 40 })], [app]);
    expect(usageOf(seen(fast).view, NOW)[0].lines[0].f.day).not.toHaveProperty('out');
    expect([without(fast), handoffs(fast).length]).toEqual([true, 1]);
  });
  it('the launcher\'s report with such sessions is the one that the launcher\'s tests, the verifier\'s and the server\'s read', () => {
    const { leads } = JSON.parse(readFileSync(new URL('../fixtures/launcher/reports.json', import.meta.url), 'utf8')) as Record<'leads', LauncherTopic>;
    expect(handoffs(live([fine, { ...fine, name: '账号 2' }], [], leads)).flatMap(a => a.items)).toEqual([{ text: 'koine 0.4 项目会话该交接了：上下文用了 85%，到 100% 会自动压缩。照现在的做法交接。', to: '/sessions#lead-0a000008' }]);
  });
});

it('case 34: with the quota used up and the context at 99 each dispatch, each step and each choice of an account is what it is without these readings', () => {
  const mac = [session('Koine 0.4'), session('Koine 0.4 X00/T03')], seats: LauncherTopic['seats'] = { total: [3, 6], accounts: { 1: [2, 3], 2: [1, 3] } };
  const sessions = [own({ task: T(9) }), own({ session: '0a000002', task: T(10), account: 2, status: 'stopped' }), own({ session: '0a000003', task: T(17), status: 'busy' }), own({ session: '0a000004', task: 'koine/0.4/A01/T00' })]; // each of a task that has a next step; that of the last is its start
  const given = (isRead: boolean) => {
    const context = isRead ? { context: 99 } : {}, l = live([1, 2].map(n => ({ ...account(n, isRead ? 99 : null) })), mac, { seats, sessions: sessions.map(s => ({ ...s, ...context })), leads: [lead(context)] });
    const view = sessionsOf(atlas, l), launcher = launcherOf(l), steps = advanceSteps(atlas, l), tasks = [...new Set([...steps.map(s => s.subject), ...sessions.map(s => s.task)])];
    return {
      steps, ways: steps.map(s => wayOf(launcher, view, s)), others: tasks.map(t => otherSteps(atlas, l, t)), acts: tasks.map(t => actsOf(launcher, t)), beside: tasks.map(t => openBeside(launcher, view, t)), own: launcher.is === 'on' && launcher.sessions.map(sessionActs),
      choices: choicesOf(view, seats), seats: seatsText(view, seats), todos: todosOf(atlas, l), columns: columnsOf(atlas, l, NOW), board: [...board(atlas, l).projects.values()],
    };
  };
  /** But for the reading itself, which a session carries with it. */
  const plain = (x: unknown) => JSON.parse(JSON.stringify(x, (k, v) => (k === 'context' ? undefined : v))) as ReturnType<typeof given>;
  const [read, unread] = [given(true), given(false)].map(plain);
  expect(read.ways).toEqual(expect.arrayContaining([expect.objectContaining({ by: 'session' }), expect.objectContaining({ by: 'dispatch', own: expect.anything() }), expect.objectContaining({ by: 'dispatch', choices: expect.arrayContaining([expect.anything()]) })]));
  expect([read.steps.length > 2, read.choices.length]).toEqual([true, 2]);
  for (const part of Object.keys(read) as (keyof typeof read)[]) expect(read[part], part).toEqual(unread[part]);
});
