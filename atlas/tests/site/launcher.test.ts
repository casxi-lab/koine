// Signing where a launcher carries it out, without a browser (koine/0.4/A02/T01; the numbers are rows of progress/data/koine-0.4/
// a02-t01-cases.tsv): what is given for a task when, what the full text has then, whom a task waits for, and what is said of a command
// by its stage (src/board/{launcher,acts,stages}.ts). The pages are e2e/launcher.spec.ts's.

import { describe, expect, it } from 'vitest';
import type { SessionReport } from '../../launcher/protocol.ts';
import { commandProblem, commandText, type Command } from '../../shared/command/command.ts';
import { STAGES, WAITS, type StageName } from '../../shared/command/stages.ts';
import { noteText, placesIn } from '../../shared/ledger/advance.ts';
import { actsOf, choicesOf, tuningOf, wayOf, type Way } from '../../src/board/acts.ts';
import { board } from '../../src/board/board.ts';
import {
  actDraft, advanceDraft, advanceSteps, backOf, commandOf, dispatchDraft, inHand, noteSaid, rowSaid, underWay, withdrawable, type Draft, type Row,
} from '../../src/board/command.ts';
import { launcherOf, type LauncherTopic } from '../../src/board/launcher.ts';
import { nextText } from '../../src/board/now.ts';
import { sessionsOf, type SessionReading, type SessionsTopic } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { taskBoard } from '../../src/board/task.ts';
import { owing, todosOf } from '../../src/board/todo.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { taskCore, taskGithub, taskLive } from '../fixtures/board/task-sample.ts';
import { accounts, session } from '../fixtures/sessions/sample.ts';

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
  it('four things are told apart, and that the Mac has not said it yet is not that there is none', () => {
    const is = (topics: object) => launcherOf({ topics } as BoardLive).is;
    expect([is({}), is({ launcher: NOBODY }), is({ commands: OPEN }), is({ commands: { ...OPEN, open: false, why: 'unknown' } }), is({ commands: OPEN, launcher: null }), is({ commands: OPEN, launcher: NOBODY }), is({ commands: OPEN, launcher: { ...NOBODY, answers: false } })])
      .toEqual(['none', 'none', 'none', 'unread', 'removed', 'on', 'on']);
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
  });

  it('what can begin stands apart on 待你决定, and in no number', () => {
    const { starts, lead } = todosOf(atlas, live());
    expect(starts.map(a => a.id)).toContain(START);
    expect(lead.some(a => a.kind === 'start')).toBe(false);
    expect(owing(atlas, live())).toBe(owing(atlas, before));
  });

  it('how many an account has is there once it is said, and one that is full says which it is (design row 63)', () => {
    const view = { accounts }, of = (seats: LauncherTopic['seats']) => choicesOf(view, seats).map(c => [c.count, c.shut]);
    expect(of(undefined)).toEqual(accounts.map(() => [undefined, undefined]));
    expect(of({ total: [4, 9], accounts: { 1: [3, 3], 2: [1, 4] } })).toEqual([['3／至多 3', '这个账号满了'], ['1／至多 4', undefined], [undefined, '不开'], [undefined, '不开']]);
    expect(of({ total: [9, 9], accounts: { 1: [3, 3], 2: [1, 4] } }).slice(0, 2)).toEqual([['3／至多 3', '合计满了，9／9'], ['1／至多 4', '合计满了，9／9']]);
  });
});

describe('what is signed', () => {
  const sign = (d: Draft) => commandOf(d, Date.parse('2027-01-15T08:30:12Z'), new Uint8Array(16).fill(7));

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
    expect(placesIn('`atlas/src/`：看板，[页](../docs/a.md#b) 与 `koine/0.4/A02/T00`、`Cargo.toml`、`--flag`')).toEqual(['atlas/src/', 'docs/a.md', 'Cargo.toml']);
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

  it('that nobody knows is not that it was not done, nor the other way round', () => {
    for (const at of ['unknown', 'no-report', 'merged', 'given', 'delivered'] as const) expect(rowSaid(row({ stage: { at } })).word).not.toContain('没有做');
    expect(rowSaid(row({ stage: { at: 'not-done', reason: 'premise' } })).word).toMatch(/^没有做：/);
    // A pause that was not said in the session may have set its mark all the same.
    const { object: _, ...pause } = { object: undefined, kind: 'pause', body: {} };
    const said = rowSaid({ ...row({ stage: { at: 'not-done', reason: 'not-opened', detail: 'tmux' } }), command: commandText({ format: 'atlas-command/1', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), target: { task: BATCH }, ...pause }) });
    expect(said).toMatchObject({ word: expect.stringMatching(/^没有说给会话：/), next: expect.stringContaining('看任务页') });
  });

  it('one that was taken away from the launcher is told from one signed before there was any', () => {
    const [a, b] = [undefined, 'removed'].map(detail => rowSaid(row({ stage: { at: 'not-done', reason: 'before-launcher', ...(detail ? { detail } : {}) } })).word);
    expect(a).not.toBe(b);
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
