// Signing where a launcher carries it out, without a browser (koine/0.4/A02/T01; the numbers are rows of progress/data/koine-0.4/
// a02-t01-cases.tsv): what is given for a task when, what the full text has then, whom a task waits for, and what is said of a command
// by its stage (src/board/{launcher,acts,stages}.ts). The pages are e2e/launcher.spec.ts's.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SessionReport } from '../../launcher/protocol.ts';
import { commandDigest } from '../../ledger/fixtures.ts';
import { commandProblem, commandText, type Command } from '../../shared/command/command.ts';
import { AWAY, STAGES, WAITS, type StageName } from '../../shared/command/stages.ts';
import { noteText, placesIn } from '../../shared/ledger/advance.ts';
import type { Core } from '../../shared/model.ts';
import { ownerEvent, voidEvent, type OwnerEvent } from '../../shared/ledger/owner.ts';
import { sessionNameOf } from '../../shared/session-names.ts';
import { actsOf, careOf, choicesOf, comesOf, endOf, memoryText, openBeside, openStill, putAway, rowOfOwn, seated, seatsText, sessionActs, signedFor, tuningOf, wayOf, withoutOwn, type Way } from '../../src/board/acts.ts';
import { board } from '../../src/board/board.ts';
import { columnsOf } from '../../src/board/columns.ts';
import {
  actDraft, advanceDraft, advanceSteps, backOf, commandOf, commandTitle, dispatchDraft, inHand, noteSaid, otherSteps, rowSaid, signedBefore, standingOf, stepWord, underWay, withdrawable, withdrawDraft, YOURS_TO_HAND,
  type AdvanceStep, type Draft, type Row,
} from '../../src/board/command.ts';
import * as commands from '../../src/board/command.ts';
import { launcherOf, statusOf, type LauncherTopic } from '../../src/board/launcher.ts';
import { nextText } from '../../src/board/now.ts';
import { sessionLine, sessionsOf, type SessionReading, type SessionsTopic } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { taskBoard } from '../../src/board/task.ts';
import { owing, todosOf } from '../../src/board/todo.ts';
import { weekTexts } from '../../src/board/usage.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { event } from '../fixtures/board/sample.ts';
import { T, taskCore, taskGithub, taskLive } from '../fixtures/board/task-sample.ts';
import { accounts, session } from '../fixtures/sessions/sample.ts';
import { wordsOf } from './command-words.ts';

const atlas = buildAtlas({ ...taskCore, repos: taskCore.repos.map(r => ({ ...r, head: 'c0ffee'.padEnd(40, '0') })) });
const OPEN = { open: true, waiting: 0, recent: [] }, NOBODY: LauncherTopic = { answers: true, sessions: [], paused: [] };
const sessions = (of: SessionReading[], read = true): SessionsTopic =>
  ({ state: 'ok', accounts: accounts.map(a => ({ ...a, read: read ? 'ok' : a.read })), sessions: of, questions: [], heavy: null });
const withTopics = (more: object): BoardLive => taskLive({ topics: { github: taskGithub, commands: OPEN, sessions: sessions([]), ...more } } as Partial<BoardLive>);
const live = (l: Partial<LauncherTopic> = {}, more: object = {}) => withTopics({ launcher: { ...NOBODY, ...l }, ...more });
const tuning = { model: 'large', effort: 'high', ultracode: false };
const own = (task: string, more: Partial<SessionReport> = {}): SessionReport => ({ session: 'a1b2c3d4', task, account: 2, status: 'idle', dialog: false, asked: tuning, actual: tuning, otherVersion: false, oldChannel: false, ...more });

const rowOn = (l: BoardLive, task: string) => [...board(atlas, l).projects.values()].flatMap(p => p.rows ?? []).find(r => r.task === task);
const before = withTopics({}), steps = advanceSteps(atlas, before);
const START = steps.find(s => s.action === 'start')!.subject, BATCH = steps.find(s => s.action === 'open-batch' && rowOn(before, s.subject)?.waits === '项目会话')!.subject;
const stepOf = (l: BoardLive, subject: string) => advanceSteps(atlas, l).find(s => s.subject === subject)!;
const way = (l: BoardLive, subject: string): Way => wayOf(launcherOf(l), sessionsOf(atlas, l), stepOf(l, subject));

describe('whether there is a launcher', () => {
  it('where there never was one the page 命令 says of a command what it said before, letter by letter (case 66)', () => {
    expect(wordsOf(commands)).toEqual(JSON.parse(readFileSync(new URL('../fixtures/command/words-without-launcher.json', import.meta.url), 'utf8')));
  });

  it('five things are told apart, and that the Mac has not said it yet is not that there is none', () => {
    const is = (topics: object) => launcherOf({ topics } as BoardLive).is;
    expect([is({}), is({ launcher: NOBODY }), is({ commands: OPEN }), is({ commands: { ...OPEN, open: false, why: 'unknown' } }), is({ commands: OPEN, launcher: null }), is({ commands: OPEN, launcher: NOBODY }), is({ commands: OPEN, launcher: { ...NOBODY, answers: false } }), is({ commands: OPEN, launcher: { untold: true } })])
      .toEqual(['none', 'none', 'none', 'unread', 'removed', 'on', 'on', 'untold']);
  });

  it('of one that the Mac could not tell of, nothing is his to hand on, nothing can be signed, and he still starts what can begin', () => {
    const l = withTopics({ launcher: { untold: true } });
    for (const subject of [START, BATCH, steps.find(s => s.action === 'gate')!.subject]) {
      expect(way(l, subject)).toEqual({ by: 'none', why: expect.stringMatching(/不能签.*不要自己转交/) });
    }
    expect(actsOf(launcherOf(l), BATCH)).toEqual({ paused: false, acts: [] });
    expect([rowOn(l, BATCH)?.waits, todosOf(atlas, l).starts.map(a => a.id)]).toEqual([rowOn(live(), BATCH)?.waits, todosOf(atlas, live()).starts.map(a => a.id)]);
    expect(JSON.stringify(todosOf(atlas, l).lead)).not.toContain('"start"');
  });

  it('without one all is as it was: what is signed, its text, whom a task waits for and the lists (case 66)', () => {
    for (const l of [withTopics({ launcher: null }), withTopics({ commands: undefined })]) {
      const of = (x: BoardLive) => [
        advanceSteps(atlas, x).map(s => [s.subject, s.button, s.brief(s.crew)]), [...board(atlas, x).projects.values()].map(p => p.rows), todosOf(atlas, x), taskBoard(atlas, x, START), taskBoard(atlas, x, BATCH),
      ];
      expect(of(l)).toEqual(of(before));
    }
    expect(way(before, START)).toEqual({ by: 'hand' });
    expect(todosOf(atlas, before).starts).toEqual([]);
    expect(stepOf(before, START).brief()).not.toMatch(/停在|同时在做/);
  });
});

describe('what is given for a task', () => {
  it('a step that was signed where nobody carries it out is known by the ledger, as long as it stands and nothing has come of it', () => {
    const signed = (e: OwnerEvent) => ({ ...event(e.type, e.subject, e.payload), ...e, source: 'signed' });
    let n = 0;
    const command = (more: Partial<Command>): Command => ({ format: 'atlas-command/1', at: `2027-01-15T08:30:${10 + ++n}Z`, nonce: 'A'.repeat(22), ...more } as Command);
    const step = stepOf(before, BATCH), of = (body: object, kind = 'advance') => command({ kind, target: { task: BATCH }, object: '1'.repeat(64), body: { basis: step.basis, ...body } } as Partial<Command>);
    const put = (c: Command) => signed(ownerEvent(c, { digest: commandDigest(c), key: 'k1' }));
    const crew = { agents: { writers: 1, reviewers: 1, verifiers: 1 }, tiers: { writers: '强', reviewers: '强', verifiers: '强' } }, batch = put(of({ action: 'open-batch', batch: step.batch, ...crew })), known = (more: Parameters<typeof taskLive>[1], recent = true) => {
      const l = taskLive({}, more);
      return signedFor(recent ? l : { ...l, recent: null } as BoardLive, stepOf(l, BATCH) ?? step);
    };
    expect(known([batch])).toBe(batch.subject);
    expect([known([]), known([put(of({ action: 'open-batch', batch: step.batch! + 1 }))]), known([put(of({ action: 'close' }))]), known([batch], false)]).toEqual([undefined, undefined, undefined, undefined]);
    // Taken back, void, or done since.
    const back = command({ kind: 'withdraw', target: { command: batch.subject }, object: commandDigest(batch.payload.command as Command), body: {} } as Partial<Command>);
    expect([known([batch, put(back)]), known([batch, signed(voidEvent({ number: batch.subject, digest: batch.payload.digest as string, key: 'k1', project: 'krepi' }))])]).toEqual([undefined, undefined]);
    expect(known([batch, event('task.pause', BATCH, { decision: 'OD-K1' }), event('task.unpause', BATCH, { decision: 'OD-K1' })])).toBeUndefined();
    // Of two the last; and a dispatch has a task started.
    const second = put(of({ action: 'open-batch', batch: step.batch, ...crew }));
    expect(known([batch, second])).toBe(second.subject);
    const start = stepOf(before, START), began = put({ ...of({}, 'dispatch'), target: { task: START }, account: 1, body: { workspace: 'shared' } } as Command);
    expect(signedFor(taskLive({}, [began]), start)).toBe(began.subject);

    // What the confirmation tells: by the site's list how that one is, and nothing of one that the task has gone on from.
    const l = taskLive({}, [batch]), row = (e: OwnerEvent, more: Partial<Row> = { status: 'accepted' }): Row => ({ number: e.subject, digest: e.payload.digest as string, command: commandText(e.payload.command as Command), ...more });
    const told = (rows: Row[], launcher: 'on' | 'untold' | 'removed' | 'none' = 'none', x = l, own: string[] = []) => signedBefore(x, rows, new Set(own), stepOf(x, BATCH), launcher)?.replace(batch.subject, 'N');
    const yours = '已经签过一条（N），由你交给项目会话；再签就是两条';
    expect([told([row(batch)]), told([]), told([], 'none', taskLive({}, [])), told([], 'on')]).toEqual([yours, yours, undefined, undefined]);
    // Where there was a launcher, a row that says nothing of how far it is does not say either that it is his to hand on.
    const looks = '已经签过一条（N），做到哪一步看“命令”页；再签就是两条';
    expect([told([row(batch)], 'removed'), told([row(batch)], 'untold'), told([], 'untold')]).toEqual([looks, looks, looks]);
    const on = taskLive({}, [batch, event('task.pause', BATCH, { decision: 'OD-K1' }), event('task.unpause', BATCH, { decision: 'OD-K1' })]);
    expect([told([row(batch)], 'none', on), told([row(second)], 'none', taskLive({}, []))]).toEqual([undefined, `已经签过一条（${second.subject}），由你交给项目会话；再签就是两条`]);
    // One that waits for the Mac: his, or one that somebody who is logged in says he has signed.
    const none = taskLive({}, []);
    expect([told([row(batch, {})], 'none', none, [batch.payload.digest as string]), told([row(batch, { status: 'waiting' })], 'none', none), told([row(batch, {})], 'none', none)])
      .toEqual(['已经签过一条（N），还在等；再签就是两条', '已经签过一条（N），还在等；再签就是两条', '已经签过一条（N），在等 Mac，还没有验过签名；再签就是两条']);
    // The launcher had it, and is gone: he is not to hand on what is in a session already; and what was not done can be signed again.
    const at = (stage: Row['stage'], launcher: 'on' | 'removed') => told([row(batch, { status: 'accepted', stage })], launcher);
    expect(at({ at: 'delivered' }, 'removed')).toBe(`已经签过一条（N）：${rowSaid(row(batch, { status: 'accepted', stage: { at: 'delivered' } })).word}；再签就是两条`);
    expect([at({ at: 'not-done', reason: 'full', detail: 'total' }, 'removed'), told([], 'removed')]).toEqual([undefined, '已经签过一条（N），做到哪一步看“命令”页；再签就是两条']);
    expect(at({ at: 'not-done', reason: 'before-launcher', detail: 'removed' }, 'removed')).toBe(yours);
    // With one: what was signed before there was one, and what is about a stage, are his to hand on; the others say by the button what they are.
    for (const stage of [{ at: 'not-done', reason: 'before-launcher' }, { at: 'relayed' }] as Row['stage'][]) expect(at(stage, 'on')).toBe('已经签过一条（N），由你转交；已经交过的不要再签');
    expect([at({ at: 'done' }, 'on'), at({ at: 'queued' }, 'on')]).toEqual([undefined, undefined]);
  });

  it('where the app has another session of the task, one that runs is sent to all the same, and one that is stopped is not opened beside it (DD-614)', () => {
    const [mine, his, checks] = [session(`Koine 0.4 X00/T01`), session('Koine 0.4 X00/T01 证明', { account: '账号 3' }), session('Koine 0.4 X00/T01', { account: '账号 3' })];
    const on = (of: SessionReading[], status: SessionReport['status']) => live({ sessions: [own(T(1), { session: mine.id, status })] }, { sessions: sessions(of) });
    const at = (of: SessionReading[], action: 'start' | 'close', status: SessionReport['status'] = 'idle') => {
      const l = on(of, status);
      return wayOf(launcherOf(l), sessionsOf(atlas, l), { subject: T(1), action });
    };
    expect(at([mine, checks], 'close')).toMatchObject({ by: 'session', own: { session: mine.id }, twin: 'App 里还有一个会话也在做它：Claude Code 3' });
    expect(at([mine, checks], 'start')).toMatchObject({ by: 'dispatch', twin: 'App 里还有一个会话也在做它：Claude Code 3' });
    expect(at([mine, checks, session('Koine 0.4 X00/T01', { account: '账号 2' })], 'close')).toMatchObject({ twin: 'App 里还有 2 个会话也在做它：Claude Code 2、Claude Code 3' });
    expect([at([mine], 'close'), at([], 'start')].map(w => 'twin' in w)).toEqual([false, false]);
    for (const action of ['start', 'close'] as const) {
      expect(at([checks], action, 'stopped')).toMatchObject({ by: 'copy', app: { name: 'Koine 0.4 X00/T01', account: 'Claude Code 3' }, why: expect.stringContaining('App 里开着它的会话：Claude Code 3 的“Koine 0.4 X00/T01”') });
      // One with a word more, as 证明, is in its way all the same; and one that has no process any more is not.
      expect(at([his], action, 'stopped')).toMatchObject({ by: 'copy', app: { name: 'Koine 0.4 X00/T01 证明' } });
      expect(at([{ ...checks, status: 'none', state: 'done' }], action, 'stopped')).toMatchObject({ by: action === 'start' ? 'dispatch' : 'session', twin: expect.stringContaining('Claude Code 3') });
    }
    // One that reviews is no session of the task, as for the launcher (DD-617).
    const review = session('Koine 0.4 X00/T01 审查 第 1 轮', { account: '账号 3' });
    for (const action of ['start', 'close'] as const) expect(at([review], action, 'stopped')).toEqual(at([], action, 'stopped'));
    // The same for a restart, of one that runs too: that is stopped and opened anew.
    const stop = (of: SessionReading[], status: SessionReport['status']) => [on(of, status)].map(l => openBeside(launcherOf(l), sessionsOf(atlas, l), T(1)))[0];
    expect([stop([mine, his], 'busy'), stop([checks], 'stopped'), stop([mine], 'busy'), stop([review], 'stopped')]).toEqual([expect.stringContaining('证明'), expect.stringContaining('App 里开着'), undefined, undefined]);
    // The report may be of before it was stopped: that this very conversation is open is told, and he can sign.
    expect(at([mine], 'close', 'stopped')).toMatchObject({ by: 'session', twin: expect.stringMatching(/^刚才还有这同一个对话在 App 里开着（Claude Code 1）/) });
    expect(openStill(sessionsOf(atlas, on([mine], 'busy')), own(T(1), { session: mine.id, status: 'busy' }))).toBeUndefined();
  });

  it('the boards name the session that the launcher has of a task, stopped or not, and never say that it has none (DD-614)', () => {
    const line = (l: BoardLive) => sessionLine(launcherOf(l), sessionsOf(atlas, l), BATCH, T0);
    const T0 = Date.parse('2026-12-24T12:01:00Z'), mine = own(BATCH, { status: 'stopped' }), title = sessionNameOf(BATCH);
    expect(line(live())).toMatchObject({ kind: 'none' });
    expect(line(live({ sessions: [mine] }))).toEqual({ kind: 'own', session: { name: title, account: 'Claude Code 2', status: '停着' }, more: 0 });
    // One of the app is there to be gone to.
    expect(line(live({ sessions: [mine] }, { sessions: sessions([session(title)]) }))).toMatchObject({ kind: 'own', session: { name: title, account: 'Claude Code 1', href: expect.any(String) } });
    expect(line(live({ sessions: [{ ...mine, archived: '2027-01-15T08:42:00Z' }] }))).toMatchObject({ kind: 'none' });
    const cards = columnsOf(atlas, live({ sessions: [mine] }), T0).flatMap(x => Object.values(x.columns).flat());
    expect(cards.find(c => c.task === BATCH)!.session).toMatchObject({ kind: 'own', session: { status: '停着' } });
  });

  it('one whose record is gone is not gone on with: it is stopped to have its seat back; and one that was put away is only opened again', () => {
    const lost = live({ sessions: [own(BATCH, { status: 'lost' })] });
    expect(way(lost, BATCH)).toEqual({ by: 'none', why: expect.stringMatching(/会话记录没有了，续不起来.*“停止”/) });
    expect([sessionActs(own(BATCH, { status: 'lost' })), statusOf(own(BATCH, { status: 'lost' }))]).toEqual([['stop'], '会话记录没有了，续不起来']);
    const archived = '2027-01-15T08:42:00Z', away = own(BATCH, { status: 'stopped', archived });
    expect([sessionActs(away), sessionActs({ ...away, status: 'lost' }), statusOf({ ...away, status: 'lost' })]).toEqual([['restart'], [], '会话记录已经清掉，不能再打开']);
    // Of a task that is over there is no step: it is no session that one would go into.
    expect(actsOf(launcherOf(live({ sessions: [away] })), BATCH)).toEqual({ paused: false, acts: [] });
    expect(putAway([away, own(START), { ...away, session: '0badc0de' }]).map(x => x.length)).toEqual([2, 1]);
    expect(careOf(own(BATCH, { status: 'stopped', record: 'unread' }))).toEqual([expect.stringContaining('读不到它的会话记录')]);
  });

  it('a start opens a session, in an account that he chooses; one that has a session of its own there goes on with that (cases 49 and 67)', () => {
    expect(way(live(), START)).toEqual({ by: 'dispatch', choices: accounts.map((_, i) => ({ account: i + 1, name: `Claude Code ${i + 1}` })) });
    for (const status of ['stopped', 'idle', 'shell'] as const) expect(way(live({ sessions: [own(START, { status })] }), START)).toMatchObject({ by: 'dispatch', own: { account: 2 }, choices: [] });
    for (const status of ['opening', 'busy', 'waiting', 'unread', 'other'] as const) expect(way(live({ sessions: [own(START, { status })] }), START).by).toBe('none');
  });

  it('a task that a session of the app has is not started again, and what was not read is said to be so (case 66)', () => {
    const [project, stage, ...rest] = START.split('/'), name = `${project} ${stage} ${rest.join('/')}`;
    expect(way(live({}, { sessions: sessions([session(name)]) }), START)).toMatchObject({ by: 'copy', app: { name } });
    expect(way(live({}, { sessions: sessions([], false) }), START)).toMatchObject({ by: 'dispatch', note: expect.stringContaining('不知道') });
    expect(way(live({}, { sessions: undefined }), START)).toMatchObject({ by: 'none', why: expect.stringContaining('账号还没有读到') });
    // The launcher's own session is in the Mac's report as well, and is no other one.
    const mine = session(name), l = live({ sessions: [own(START, { session: mine.id })] }, { sessions: sessions([mine]) });
    expect(way(l, START)).toMatchObject({ by: 'dispatch', own: { session: mine.id } });
  });

  it('a batch goes into the session of the launcher, and without one is his to hand on', () => {
    expect(way(live({ sessions: [own(BATCH, { status: 'busy' })] }), BATCH)).toMatchObject({ by: 'session', own: { task: BATCH } });
    expect(way(live(), BATCH)).toMatchObject({ by: 'copy', leads: true, why: '这个任务现在没有会话' });
  });

  it('one that is told to pause has 继续 alone, and everything says that it waits for him (cases 64 and 68)', () => {
    const l = live({ sessions: [own(BATCH)], paused: [BATCH] });
    expect(way(l, BATCH)).toMatchObject({ by: 'none', paused: true });
    expect(actsOf(launcherOf(l), BATCH).acts).toEqual(['resume']);
    expect(actsOf(launcherOf(live({ sessions: [own(BATCH)] })), BATCH).acts).toEqual(['pause']);
    expect([nextText(atlas, l, BATCH), taskBoard(atlas, l, BATCH)!.next.text.split('；')[0]]).toEqual(['等你让它继续', '等你让它继续']);
    expect(rowOn(l, BATCH)).toMatchObject({ you: true, waits: '你让它继续' });
    expect(rowOn(live(), BATCH)).toMatchObject({ you: false, waits: '项目会话' });
    // Nothing beside that says that nothing stands in its way.
    const free = (x: BoardLive) => taskBoard(atlas, x, BATCH)!.next.conditions.find(c => c.key === 'free');
    expect([free(l), free(live())]).toMatchObject([{ holds: false, text: '你叫它先停一下' }, { holds: true, text: '没有停下，也不在等什么' }]);
    expect([stepWord(stepOf(l, BATCH), true), stepWord(stepOf(l, BATCH))]).toEqual(['先停一下', expect.stringMatching(/^可以开第/)]);
  });

  it('what can begin stands apart on 待你决定, and in no number', () => {
    const { starts, lead } = todosOf(atlas, live());
    expect(starts.map(a => a.id)).toContain(START);
    expect(lead.some(a => a.kind === 'start')).toBe(false);
    expect(owing(atlas, live())).toBe(owing(atlas, before));
  });

  it('how many an account has is there once it is said, and one that is full says which it is (design row 63)', () => {
    const view = { accounts }, of = (seats: LauncherTopic['seats']) => choicesOf(view, seats).map(c => [c.seats, c.shut]);
    expect(of(undefined)).toEqual(accounts.map(() => [undefined, undefined]));
    expect(of({ total: [4, 9], accounts: { 1: [3, 3], 2: [1, 4] } })).toEqual([['满了 3／3', true], ['1／4', undefined], ['不开', true], ['不开', true]]);
    expect(of({ total: [9, 9], accounts: { 1: [3, 3], 2: [1, 4] } }).slice(0, 2)).toEqual([['合计满了 9／9', true], ['合计满了 9／9', true]]);
    expect(of({ unread: [2] })).toEqual(accounts.map(() => ['读不到', true]));
  });

  it('what the launcher, the verifier and the server have of the seats and the memory is read here (tests/fixtures/launcher/)', () => {
    const { counted, unread } = JSON.parse(readFileSync(new URL('../fixtures/launcher/reports.json', import.meta.url), 'utf8')) as Record<'counted' | 'unread', LauncherTopic>, view = { accounts };
    expect(launcherOf({ topics: { commands: OPEN, launcher: counted } } as unknown as BoardLive)).toEqual({ is: 'on', ...counted });
    expect(choicesOf(view, counted.seats).map(c => [c.seats, c.shut])).toEqual([['2／3', undefined], ['满了 3／3', true], ['不开', true], ['不开', true]]);
    expect(seatsText(view, counted.seats)).toBe('位子：合计 4／6，Claude Code 1 2／3，Claude Code 2 3／3');
    expect(memoryText(counted.memory)).toBe('Mac 内存紧：交换区用了 8 GB 以上；占内存多的：sample-server 6.5 GB。照样能开');
    expect(counted.sessions.map(statusOf)).toEqual(['空闲', '停着', '会话记录没有了，续不起来', '停着']);
    expect(putAway(counted.sessions)[0]).toEqual([counted.sessions[3]]);
    expect(seatsText(view, unread.seats)).toMatch(/^Claude Code 2 的会话读不出来/);
    expect(memoryText(unread.memory)).toBe('Mac 的交换区用了多少，读不到；哪个程序占内存多，读不到。照样能开');
    expect(way(live({ seats: unread.seats }), START)).toMatchObject({ by: 'dispatch', note: expect.stringContaining('Claude Code 2 的会话读不出来') });
  });

  it('that the memory runs short is told by its line, and nothing where it does not (case 58)', () => {
    const none = { swap: null, programs: [] };
    expect([memoryText(undefined), memoryText(none)]).toEqual([undefined, undefined]);
    expect(memoryText({ ...none, swap: 'very-tight' })).toBe('Mac 内存很紧：交换区用了 10 GB 以上。照样能开');
    expect(memoryText({ ...none, programs: [{ name: 'a', mb: 6144 }, { name: 'b c', mb: 7680 }] })).toBe('占内存多的：a 6 GB、b c 7.5 GB。照样能开');
    expect(memoryText({ ...none, programs: ['2.1.337', '2.1', 'v2.1.337', '2.1.337 b'].map(name => ({ name, mb: 6144 })) })).toBe('占内存多的：Claude Code 2.1.337 6 GB、2.1 6 GB、v2.1.337 6 GB、2.1.337 b 6 GB。照样能开');
  });
});

const sign = (d: Draft) => commandOf(d, Date.parse('2027-01-15T08:30:12Z'), new Uint8Array(16).fill(7));

// Each row of progress/data/koine-0.4/a02-t01-actions.tsv: when it is given, the command that is signed, and the text that goes with it,
// which the confirmation shows whole. That what is shown there is that text is e2e/launcher.spec.ts's.
describe('what stands beside it', () => {
  it('how much of its week an account has used, and nothing of one that was not read', () => {
    const said = weekTexts(sessionsOf(atlas, live()), Date.parse('2026-12-24T12:00:00Z'));
    expect([...said.keys()]).toEqual(['账号 1', '账号 2', '账号 3']);
    expect([said.get('账号 1'), said.get('账号 3')]).toEqual([expect.stringMatching(/^本周用了 43%，12-28 .*重置$/), '本周用了 97%']);
  });

  it('the launcher\'s own sessions are in the Mac\'s report as well, and are listed once; one that waits for him stays among those', () => {
    const [mine, waits, his] = [session('Koine 0.4 X00/T01'), session('Koine 0.4 X00/T02', { status: 'waiting', waitingFor: 'permission', state: 'blocked' }), session('Koine 0.4 X00/T03')];
    const l = live({ sessions: [own(T(1), { session: mine.id }), own(T(2), { session: waits.id }), own(T(4), { status: 'stopped' })] }, { sessions: sessions([mine, waits, his]) });
    const view = sessionsOf(atlas, l), names = (rows: { key: string }[]) => rows.map(r => r.key);
    expect([names(view.yours), names(withoutOwn(launcherOf(l), view.others))]).toEqual([[`账号 1 ${waits.id}`], [`账号 1 ${his.id}`]]);
    expect(names(withoutOwn(launcherOf(before), view.others))).toHaveLength(2);
    expect([rowOfOwn(view, { session: mine.id })?.href, rowOfOwn(view, { session: 'a1b2c3d4' })]).toEqual([`https://claude.ai/code/${mine.link}`, undefined]);
  });
});

describe('the list of actions (case 63)', () => {
  const basis = { seq: live().projection!.seq, commit: atlas.core.repos.find(r => r.key === 'casxi-lab/koine')?.head ?? 'c0ffee'.padEnd(40, '0') };
  const held = (task: string, more: Partial<LauncherTopic> = {}) => live({ sessions: [own(task)], ...more });
  const others = (l: BoardLive, task: string) => otherSteps(atlas, l, task).map(s => s.action);
  const other = (l: BoardLive, task: string, action: string): AdvanceStep => otherSteps(atlas, l, task).find(s => s.action === action)!;
  const stopped = withTopics({ launcher: { ...NOBODY, sessions: [own(T(17))] } }), halted = { ...stopped, ...taskLive({ topics: stopped.topics } as Partial<BoardLive>, [event('task.stop', T(17), { rule: 1, record: 'progress/history/koine/x-stop.md', until: '负责人定拆不拆' })]) };

  it('1 dispatch: where the next step is the start, with the account that was chosen, or the one that its session is in', async () => {
    const s = stepOf(live(), START), d = await dispatchDraft(s, 2, s.crew);
    expect(way(live(), START).by).toBe('dispatch');
    expect(way(held(START), START)).toMatchObject({ by: 'dispatch', own: { account: 2 }, choices: [] });
    expect(way(held(BATCH), BATCH).by).not.toBe('dispatch');
    const { at: _, nonce: __, object, ...c } = sign(d);
    expect(c).toEqual({ format: 'atlas-command/1', kind: 'dispatch', target: { task: START }, account: 2, body: { workspace: 'shared' } });
    expect([object, d.brief!.split('\n')[0]]).toEqual([expect.stringMatching(/^[0-9a-f]{64}$/), `${START}：${s.button}`]);
  });

  it('2 advance start: only without a launcher, and as it was; one from an old page is told to be signed again', async () => {
    const s = stepOf(before, START), { command } = await advanceDraft(s, s.crew);
    expect(way(before, START).by).toBe('hand');
    expect(command).toMatchObject({ kind: 'advance', target: { task: START }, body: { action: 'start' } });
    expect(rowSaid({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage: { at: 'not-done', reason: 'no-account' }, command: commandText(sign({ command })) })).toMatchObject({ word: '没有做：没有选账号', next: expect.stringContaining('再签') });
  });

  it('3 to 5 the steps of a task under way: into its session, for the step that is next and no other', async () => {
    for (const action of ['open-batch', 'write-stop', 'close'] as const) {
      const { subject } = steps.find(s => s.action === action)!, l = held(subject), s = stepOf(l, subject), d = await advanceDraft(s, s.crew);
      expect([way(l, subject).by, advanceSteps(atlas, l).filter(x => x.subject === subject)]).toMatchObject(['session', [{ action }]]);
      expect(sign(d)).toMatchObject({ kind: 'advance', target: { task: subject }, body: { action, basis, ...(action === 'open-batch' ? { batch: s.batch } : {}) } });
      expect(d.brief!.split('\n')[0]).toBe(`${subject}：${s.button}`);
    }
  });

  it('6 advance gate: once the stage\'s tasks are closed, and he takes it to the session that leads', async () => {
    const s = steps.find(x => x.action === 'gate')!, d = await advanceDraft(s, undefined);
    expect(way(live(), s.subject)).toMatchObject({ by: 'lead' });
    expect(sign(d)).toMatchObject({ target: { stage: s.subject }, body: { action: 'gate' } });
    expect(d.brief!.split('\n')[0]).toBe(`${s.subject.replace('/', ' ')}：核对阶段门`);
  });

  it('7 to 9 what is done besides: each only where it can be, with a text of its own', async () => {
    // Its batch is open, and one of its notices is not answered by all.
    expect(others(held(T(0)), T(0))).toEqual(['plan-change', 'notify']);
    expect(others(held(START), START)).toEqual(['plan-change']);
    expect([T(12), T(13), T(16)].map(t => others(live(), t))).toEqual([['plan-change', 'notify', 'unblock'], ['plan-change', 'unblock'], []]);
    expect(taskBoard(atlas, held(T(0)), T(0))!.others).toEqual(['plan-change', 'notify']);
    expect(taskBoard(atlas, before, T(0))!.others).toEqual([]);

    for (const [l, task, action, says] of [
      [held(T(0)), T(0), 'plan-change', '把 D5 移到第 4 批'], [held(T(0)), T(0), 'notify', '- koine#1843 告知了 3 个项目，还没有答的：kosmo。'],
      [halted, T(17), 'unblock', '- 它停下了，记录 `progress/history/koine/x-stop.md`。\n  - 解除条件：“负责人定拆不拆”'],
      [live(), T(13), 'unblock', '- 在等前提（kosmo/0.1/F00/T01）。\n  - 解除条件：“对方合并”'], [live(), T(12), 'unblock', '- 负责人暂停着它，记录 `'],
    ] as const) {
      const s = other(l, task, action), d = await advanceDraft(s, undefined, action === 'plan-change' ? says : undefined), c = sign(d);
      expect(commandProblem(c)).toBeUndefined();
      expect(c).toMatchObject({ kind: 'advance', target: { task }, body: { action, basis: { ...basis, seq: l.projection!.seq } } });
      expect(Object.keys(c.body)).toEqual(['action', 'basis']);
      expect(d.brief!.split('\n')[0]).toBe(`${task}：${s.button}`);
      expect(d.brief).toContain(says);
      expect(commandTitle(c)).toBe(`${s.button} ${task}`);
      expect(s.asks !== undefined).toBe(action === 'plan-change');
    }
    expect(wayOf(launcherOf(held(T(0))), sessionsOf(atlas, live()), other(held(T(0)), T(0), 'notify')).by).toBe('session');
    expect(wayOf(launcherOf(live()), sessionsOf(atlas, live()), other(live(), T(0), 'notify')).by).toBe('copy');
  });

  it('6 to 8 of a whole stage, which no page gives but the gate: what came from elsewhere has its title and says whose turn it is', () => {
    for (const [action, name] of [['gate', '核对阶段门'], ['plan-change', '写计划变更'], ['notify', '告知各项目']]) {
      const command = commandText({ format: 'atlas-command/1', kind: 'advance', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { stage: 'koine/0.4' }, object: '1'.repeat(64), body: { action, basis } });
      const r: Row = { number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage: { at: 'relayed' }, command };
      expect(commandTitle(JSON.parse(command))).toBe(`${name} koine/0.4`);
      expect(rowSaid(r)).toMatchObject({ tone: 'good', word: '已签，由你交给项目会话' });
      expect([backOf(r), standingOf({ row: r, command: JSON.parse(command) }, false)]).toEqual(['ledger', undefined]);
    }
  });

  it('10 to 13 what goes to a session at once: by its mark, and by whether it runs', () => {
    const acts = (l: BoardLive) => actsOf(launcherOf(l), BATCH).acts;
    expect([acts(live()), acts(held(BATCH)), acts(held(BATCH, { paused: [BATCH] })), acts(live({ paused: [BATCH] }))]).toEqual([[], ['pause'], ['resume'], ['resume']]);
    expect([sessionActs(own(BATCH)), sessionActs(own(BATCH, { status: 'busy' })), sessionActs(own(BATCH, { status: 'stopped' }))]).toEqual([['stop', 'restart'], ['stop', 'restart'], ['restart']]);
    for (const kind of ['pause', 'resume'] as const) expect(sign(actDraft(kind, BATCH))).toEqual({ format: 'atlas-command/1', kind, at: '2027-01-15T08:30:12Z', nonce: 'BwcHBwcHBwcHBwcHBwcHBw', target: { task: BATCH }, body: {} });
    for (const kind of ['stop', 'restart'] as const) expect(sign(actDraft(kind, 'a1b2c3d4'))).toMatchObject({ kind, target: { session: 'a1b2c3d4' }, body: {} });
  });

  it('14 withdraw: while a command is not with the launcher yet, of the new kinds too', async () => {
    const s = stepOf(live(), START), c = commandText(sign(await dispatchDraft(s, 2, s.crew))), r = (stage?: Row['stage']): Row => ({ number: 'cmd-1', digest: '2'.repeat(64), status: 'accepted', command: c, ...(stage ? { stage } : {}) });
    expect([r(), r({ at: 'queued', reason: 'busy' }), r({ at: 'given' }), r({ at: 'delivered' })].map(x => backOf(x))).toEqual(['yes', 'yes', 'later', 'no']);
    expect(sign(withdrawDraft(r()))).toMatchObject({ kind: 'withdraw', target: { command: 'cmd-1' }, object: '2'.repeat(64), body: {} });
  });
});

describe('what is signed', () => {

  it('each is a command of the format, and a start names the account and nothing that he was not asked', async () => {
    const s = stepOf(live(), START), d = await dispatchDraft(s, 3, s.crew, ' 先做桌面。\r\n再说。 ');
    expect(d.command).toMatchObject({ kind: 'dispatch', account: 3, target: { task: START }, body: { workspace: 'shared' } });
    expect(d.brief!.startsWith(`${START}：开工`)).toBe(true);
    expect(d.brief!.endsWith('负责人另外写的（从下一行到末尾）\n先做桌面。\n再说。')).toBe(true);
    for (const x of [d, await advanceDraft(stepOf(live(), BATCH), s.crew), actDraft('pause', BATCH), actDraft('resume', BATCH), actDraft('stop', 'a1b2c3d4'), actDraft('restart', 'a1b2c3d4')]) expect(commandProblem(sign(x))).toBeUndefined();
  });

  it('the note: nothing written is no note at all, and too much of it cannot be signed (case 51)', () => {
    const s = stepOf(live(), START);
    expect(s.brief(s.crew, ' \r\n ')).toBe(s.brief(s.crew));
    expect([noteSaid(''), noteSaid('字'.repeat(1000)), noteSaid('😀'.repeat(1001))?.text, noteSaid('a\u202eb')]).toEqual([undefined, undefined, '多了 1 个字，至多 1000 个。', { wrong: false, text: expect.stringContaining('1 个不显示的字符') }]);
    expect(noteText('a\r\nb\rc ')).toBe('a\nb\nc');
  });

  it('the text says where the task stands, what it changes, who is at work beside it and whom to ask (case 48)', () => {
    for (const subject of [START, BATCH]) {
      const text = stepOf(live(), subject).brief(), [project, stage] = subject.split('/');
      for (const part of ['- 停在：', '. 要改的文件\n', '. 同时在做的任务\n', `项目会话 ${project[0].toUpperCase()}${project.slice(1)} ${stage}`]) expect(text).toContain(part);
      expect(text).not.toMatch(/opus|sonnet|haiku|fable|gemini|gpt/i);
    }
    expect(placesIn('`atlas/src/`：看板，[页](../docs/a.md#b) 与 `koine/0.4/A02/T00`、`Cargo.toml`、`--flag`')).toEqual({ at: ['atlas/src/', 'docs/a.md', 'Cargo.toml'], more: false });
  });
});

describe('what is said of a command by its stage', () => {
  const basis = { seq: 7, commit: 'c'.repeat(40) };
  const row = (more: Partial<Row>, c: Partial<Command> = {}): Row => ({
    number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted',
    command: commandText({ format: 'atlas-command/1', kind: 'advance', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task: BATCH }, object: '1'.repeat(64), body: { action: 'close', basis }, ...c }), ...more,
  });

  it('each stage and each thing it waits for has a word, and what is newer is shown as it is (case 40)', () => {
    const words = [...(Object.keys(STAGES) as StageName[]).map(at => rowSaid(row({ stage: { at } })).word), ...WAITS.map(reason => rowSaid(row({ stage: { at: 'queued', reason } })).word)];
    expect(new Set(words).size).toBe(words.length);
    expect(rowSaid(row({ stage: { at: 'newer' as StageName, reason: 'x' } })).word).toContain('newer x');
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'toString' } })).word).toContain('toString');
    // Without a stage it is as it was.
    expect([rowSaid(row({})), rowSaid(row({ status: 'handed' }))]).toEqual([{ tone: 'good', word: '已接受，排队中' }, { tone: 'good', word: '已交给执行者' }]);
  });

  it('koine/0.4/A02/T04: of a session in the Antigravity App each row of its states has the words of the table', () => {
    const table = readFileSync(new URL('../../../progress/data/koine-0.4/a02-t04-states.tsv', import.meta.url), 'utf8').trim().split('\n').slice(1).map(l => l.split('\t'));
    const dispatch = { kind: 'dispatch', account: 1, body: { workspace: 'antigravity' } } as const;
    const details: Record<string, string> = { elsewhere: 'antigravity-1', 'not-allowed': 'model' };
    // Said as ever: 5 and 12. A table of its own for each of four: 16. Of a stop and a restart alone, and known only by the session: 22 and 25.
    for (const [no, at, reason, , page, next] of table.filter(([no]) => !['5', '12', '16', '22', '25'].includes(no))) {
      const said = rowSaid(row({ stage: { at: at as StageName, reason, ...(details[reason] && { detail: details[reason] }), ...(no === '10' && { over: true }) } }, dispatch));
      expect([no, said.word.replace('这个模型', '这个模型，或这个目录'), said.next], no).toEqual([no, page, `${next}。`]);
    }
    for (const [i, reason] of AWAY.entries()) {
      const said = rowSaid(row({ stage: { at: 'not-done', reason } }, dispatch));
      expect(said).toEqual({ tone: 'bad', word: table[i][4].replace('排队中', '没有做'), next: '弄好了重新签；开工也可以换一个账号。' });
    }
    expect(rowSaid(row({ stage: { at: 'not-followed', reason: 'app-account', detail: 'running' } }, dispatch)).word).toBe('没有做完：送的时候 Antigravity 换了登录，会话没有停下来');
    // Its account 1 is not that of Claude Code, in which the launcher has one.
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'elsewhere', detail: '1' } }, dispatch), undefined, [own(BATCH, { account: 1 })])).toMatchObject({ word: '没有做：Claude Code 1 里已经有它的会话', next: '它是调度程序开的，到那个会话里做；现在还不能换账号。' });
  });

  it('koine/0.4/A02/T04, case 47: the sessions in the App are none of Claude Code\'s to a page that does not know of them', () => {
    const { app } = JSON.parse(readFileSync(new URL('../fixtures/launcher/reports.json', import.meta.url), 'utf8'));
    expect(launcherOf({ topics: { commands: {}, launcher: app } })).toMatchObject({ is: 'on', answers: true, sessions: [] });
  });

  it('that nobody knows is not that it was not done, nor the other way round', () => {
    for (const at of ['unknown', 'no-report', 'merged', 'given', 'delivered'] as const) expect(rowSaid(row({ stage: { at } })).word).not.toContain('没有做');
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'premise' } })).word).toMatch(/^没有做：/);
    // A pause that was not said in the session may have set its mark all the same.
    const { object: _, ...pause } = { object: undefined, kind: 'pause', body: {} };
    const said = rowSaid({ ...row({ stage: { at: 'not-done', reason: 'not-opened', detail: 'tmux' } }), command: commandText({ format: 'atlas-command/1', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task: BATCH }, ...pause }) });
    expect(said).toMatchObject({ word: expect.stringMatching(/^没有说给会话：/), next: expect.stringContaining('看任务页') });
  });

  it('one that was taken away from the launcher is told from one signed before there was any, and both are his to hand on', () => {
    const [a, b] = [undefined, 'removed'].map(detail => rowSaid(row({ stage: { at: 'not-done', reason: 'before-launcher', ...(detail ? { detail } : {}) } })));
    expect([a, b]).toEqual([
      { tone: 'bad', word: '没有送：签它的时候还没有调度程序，由你转交', next: '把说明交给会话就行，不用再签。' }, { tone: 'bad', word: '没有送：签了之后调度程序拿掉了，由你转交', next: '把说明交给会话就行，不用再签。' },
    ]);
  });

  it('a session of the launcher\'s is not said to make room when it is archived in the app, nor to be the way to another account', () => {
    const start = (account: number): Partial<Command> => ({ kind: 'dispatch', account, body: { workspace: 'shared' } });
    const said = (roster?: SessionReport[], c = start(1)) => rowSaid(row({ stage: { at: 'not-done', reason: 'elsewhere', detail: '2' } }, c), undefined, roster).next;
    expect(said([own(BATCH)])).toBe('它是调度程序开的，到那个会话里做；现在还不能换账号。');
    // Its own session was to be opened again, and one of the app is in the way (DD-614).
    for (const c of [start(2), {}]) expect(said([own(BATCH)], c)).toBe('到那边的会话里做；要用调度程序开的这一个，先把那边的停掉，再签一次。');
    expect(said([own(BATCH, { account: 1 })])).toContain('先在 App 里归档那一个');
    const act = (kind: string, stage: Row['stage'], roster?: SessionReport[]) => rowSaid({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage, command: commandText(sign(actDraft(kind as 'stop', kind === 'resume' ? BATCH : 'a1b2c3d4'))) }, undefined, roster);
    expect(act('restart', { at: 'not-followed', reason: 'elsewhere', detail: '2' }, [own(BATCH)])).toEqual({ tone: 'bad', word: '没有做完：Claude Code 2 里已经有它的会话，那一个可能改过名字', next: '到那边的会话里做；要用调度程序开的这一个，先把那边的停掉，再签一次。' });
    expect(act('resume', { at: 'not-done', reason: 'elsewhere', detail: '2' }).word).toMatch(/^没有说给会话：/);
    // One of the launcher's own is called what it was called.
    const word = (roster?: SessionReport[]) => rowSaid(row({ stage: { at: 'not-done', reason: 'elsewhere', detail: '2' } }, start(1)), undefined, roster).word;
    expect([word([own(BATCH)]), word([]), word()]).toEqual(['没有做：Claude Code 2 里已经有它的会话', ...Array(2).fill('没有做：Claude Code 2 里已经有它的会话，那一个可能改过名字')]);
    expect(act('restart', { at: 'not-done', reason: 'not-opened', detail: 'record' }).next).toContain('“停止”');
    expect(['account', 'workspace'].map(detail => act('restart', { at: 'not-done', reason: 'not-allowed', detail }))).toEqual(['账号', '工作区'].map(what => ({ tone: 'bad', word: `没有做：Mac 的配置里没有它的${what}了`, next: '加回去才打得开，告诉会话。' })));
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'not-allowed', detail: 'account' } }, start(1))).next).toBe('换一个账号再签。');
    expect(said()).toMatch(/App 的会话.*调度程序开的，现在还不能换/);
    for (const detail of ['total', 'account']) expect(rowSaid(row({ stage: { at: 'not-done', reason: 'full', detail } })).next).toContain('调度程序开的，等它的任务做完');
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'elsewhere', detail: 'unread-3' } })).word).toBe('没有做：Claude Code 3 的会话读不出来，不知道它有没有在做');
  });

  it('that a stopped session has a seat is said only where it has: not once its task is over, by what the ledger says of that', () => {
    const l = live(), archived = '2027-01-15T08:42:00Z', cancelled = 'koine/0.4/A00/T09', DONE = Object.entries(l.projection!.groups.main.tasks).find(([, x]) => x.closed)![0];
    const of = buildAtlas({ ...taskCore, entities: [...taskCore.entities, { ...taskCore.entities.find(e => e.id === START)!, id: cancelled, work: 'CANCELLED' }] } as unknown as Core);
    expect([BATCH, DONE, cancelled].map(t => endOf(of, l, t))).toEqual([undefined, 'closed', 'cancelled']);
    const says = (s: SessionReport | undefined, from: Pick<BoardLive, 'projection'> = l) => {
      const all = seated(of, from, s ? [s] : []), one = all[0], command = commandText(sign(actDraft('stop', s?.session ?? 'a1b2c3d4')));
      return [rowSaid({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage: { at: 'done' }, command }, undefined, all).next, comesOf('stop', one, one && endOf(of, from, one.task)).includes('停了仍占一个位子。')];
    };
    // One that was opened again after it was put away is of a closed task, and the launcher does not say that it was.
    const status = 'stopped';
    expect([own(BATCH, { status }), own(DONE, { status }), own(DONE, { status, archived }), own(cancelled, { status })].map(s => says(s))).toEqual([['会话停了，它还占着一个位子。', true], ['会话停了。', false], ['会话停了。', false], ['会话停了。', false]]);
    expect(says(own(BATCH, { status }), { projection: undefined } as unknown as BoardLive)).toEqual(['会话停了。', false]);
    // One that runs was opened again since: the badge beside it says so.
    expect((['opening', 'idle', 'busy'] as const).map(now => says(own(BATCH, { status: now }))[0])).toEqual(Array(3).fill('那时停了。'));
    expect(rowSaid({ number: 'cmd-1', digest: '1'.repeat(64), status: 'accepted', stage: { at: 'done' }, command: commandText(sign(actDraft('stop', 'a1b2c3d4'))) }).next).toBe('会话停了。');
    // Of one that is not in the roster any more nothing says whether it had a seat: its task may be cancelled.
    expect(says(undefined)[0]).toBe('会话停了，已经从名册里拿掉，不占位子。');
    // One that cannot be opened any more, of a task that is over, has no seat to give back.
    expect([undefined, 'closed', 'cancelled'].map(end => [comesOf('stop', { ...own(BATCH, { status: 'lost' }), seat: false }, end as 'closed').length, careOf(own(BATCH, { status: 'lost' }), end as 'closed')[0].includes('位子')])).toEqual([[2, true], [1, false], [1, false]]);
  });

  it('what comes of a restart is told by whether the task is closed', () => {
    const at = (more: Partial<SessionReport>, end?: 'closed' | 'cancelled') => comesOf('restart', { ...own(BATCH, more), seat: end === undefined }, end);
    expect(at({ status: 'idle' })).toEqual(['会话停下再开，回到原来的对话；正在做的一步会断。', '还没有送进去的推进，开好之后再送。']);
    expect([at({ status: 'idle' }, 'cancelled'), at({ status: 'stopped' })]).toEqual([at({ status: 'idle' }), at({ status: 'idle' })]);
    expect(at({ status: 'idle' }, 'closed')).toEqual(['会话停下再开，回到原来的对话；正在做的一步会断。', '任务已经关闭：它不会自己接着做。']);
    expect(at({ status: 'stopped' }, 'closed')).toEqual(['回到原来的对话，不占位子。', '任务已经关闭：它不会自己接着做。']);
    for (const end of ['closed', undefined] as const) expect(at({ status: 'stopped', archived: '2027-01-15T08:42:00Z' }, end)).toEqual(['回到原来的对话，不占位子。', '任务已经关闭：它不会自己接着做，空闲了也不会再自动停掉。']);
  });

  it('the button that a command was signed with is shut as long as that one stands', () => {
    const of = (more: Partial<Row>, hand = false, sending?: Parameters<typeof standingOf>[0]['sending']) => standingOf({ row: row(more), sending, command: JSON.parse(row({}).command!) }, hand);
    expect([of({ status: undefined }, false, 'sending'), of({ status: undefined }, false, 'lost'), of({ status: undefined }, false, 'rejected'), of({ status: undefined }, false, 'stopped')]).toEqual(['going', 'going', undefined, undefined]);
    for (const [at, { over }] of Object.entries(STAGES) as [StageName, { over: boolean }][]) expect(of({ stage: { at } }), at).toBe(over ? undefined : 'going');
    expect(['waiting', undefined, 'tried', 'refused', 'withdrawn', 'voided'].map(status => of({ status }, true))).toEqual(['going', 'going', undefined, undefined, undefined, undefined]);
    // Without a launcher nothing says when it is over: he hands it on, and signs another one on 命令 if he has to.
    expect([of({}, true), of({}, false)]).toEqual(['yours', 'going']);
    expect(YOURS_TO_HAND.word).toBe('已签，由你交给项目会话');
  });

  it('what is over holds nothing up, and can be taken back by the one table', () => {
    for (const [at, { over, withdraw }] of Object.entries(STAGES) as [StageName, (typeof STAGES)[StageName]][]) {
      const r = row({ stage: { at } });
      expect([inHand([r], new Set()).has(BATCH), underWay([r], new Set()).signed.size > 0], at).toEqual([!over, !over]);
      expect([backOf(r), withdrawable(r)], at).toEqual([withdraw, withdraw !== 'no']);
    }
    expect(inHand([row({ stage: { at: 'delivered', over: true } })], new Set()).size).toBe(0);
    expect(rowSaid(row({ status: 'withdrawn', stage: { at: 'not-done', reason: 'premise' } })).word).toMatch(/^没有做：.*台账里已撤$/);
  });
});

it('what a session runs with is told twice where it is not what was asked, and what was not read is not said to differ', () => {
  expect(tuningOf(own(BATCH, { actual: { model: 'small', effort: 'high', ultracode: null } }))).toEqual([
    { name: '模型', asked: 'large', actual: 'small' }, { name: '推理等级', asked: 'high' }, { name: 'ultracode', asked: '关' },
  ]);
});
