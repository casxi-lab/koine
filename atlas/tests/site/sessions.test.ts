// 会话与用量 (src/board/sessions.ts, koine/0.4/A03/T00 D1–D3): the task a session's name says, whom it waits for by each
// rule, the order, and what is said of a source that was not read. The page itself is in e2e/sessions.spec.ts.

import { describe, expect, it } from 'vitest';
import { readSessionName, sessionNameOf, stageIn, taskIn } from '../../shared/session-names.ts';
import { piecesOf } from '../../src/board/names.ts';
import { promptsOn } from '../../src/board/prompts.ts';
import { accountName, notesOf, sessionOn, sessionsOf, statusText, stepOf, timesOf, waitedText, type SessionReading, type SessionRow, type SessionsTopic, type TaskReading, type TasksReading } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { formatTime } from '../../src/lib/format.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { core, event, live, NOW, open, phase, started, timeAt } from '../fixtures/board/sample.ts';
import { asks, session, topic } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(core);
const withTopic = (t: SessionsTopic | undefined, o: Partial<BoardLive> = {}, more: EventDraft[] = []) => {
  const l = live(o, more);
  return { ...l, topics: { ...l.topics, ...(t ? { sessions: t } : {}) } };
};
const view = sessionsOf(atlas, withTopic(topic));
/** The row of one session, over the sample's ledger and `more`. */
const row = (name: string, s: Partial<SessionReading> = {}, more: EventDraft[] = [], o: Partial<BoardLive> = {}): SessionRow => {
  const v = sessionsOf(atlas, withTopic({ ...topic, sessions: [session(name, s)] }, o, more));
  return [...v.yours, ...v.others][0];
};
const waits = (...of: Parameters<typeof row>) => {
  const { who, waits: text } = row(...of);
  return [who, text];
};
const opened = (id: string, ...tasks: string[]) => event('decision.open', id, { question: '用哪一种？', options: ['甲', '乙'], tasks, criteria: [], asked_by: 'koine' });
const blocked = { status: 'busy', state: 'blocked' } as const;
const idle = { kind: 'interactive', status: 'idle', state: null } as const;

describe('the task a name says', () => {
  const projects = ['koine', 'krepi'];
  it.each([
    ['Koine 0.4 A03/T00', { project: 'koine', stage: '0.4', task: 'koine/0.4/A03/T00', leads: false }],
    ['krepi 0.1 v08/t00 证明 2', { project: 'krepi', stage: '0.1', task: 'krepi/0.1/V08/T00', note: '证明 2', leads: false }],
    ['  Koine 0.4 ', { project: 'koine', stage: '0.4', leads: true }],
    ['Krepi 0.1 证明', { project: 'krepi', stage: '0.1', leads: false }],
    ['Koine 会话试验', { project: 'koine', leads: false }],
    ['Koine 0.4 A03/T001', { project: 'koine', stage: '0.4', leads: false }], // no task's number, and more than a stage
  ])('%s', (name, said) => expect(readSessionName(name, projects)).toEqual(said));

  it.each(['repository-90', 'Kalyx 0.3 V05/T01', 'koine-line', '看 Koine 0.4 A03/T00', ''])('%s says nothing', name =>
    expect(readSessionName(name, projects)).toBeUndefined());

  it('koine/0.4/A03/T01, design row 56: the one that leads a stage is called by the project and the stage, and is read so again', () => {
    expect([sessionNameOf('koine/0.4'), sessionNameOf('koine/0.4/A03/T01')]).toEqual(['Koine 0.4', 'Koine 0.4 A03/T01']);
    for (const stage of ['koine/0.4', 'sample/0.1', 'krepi/12.34']) expect([stageIn(sessionNameOf(stage)), taskIn(sessionNameOf(stage)), readSessionName(sessionNameOf(stage), [stage.split('/')[0]])?.leads]).toEqual([stage, undefined, true]);
    // What follows the stage makes it another session: a task's, or one whose name somebody has changed.
    expect(['Koine 0.4 A03/T01', 'Koine 0.4 已交出', 'Koine 0.4.1', 'Koine', '看 Koine 0.4', ''].map(n => stageIn(n))).toEqual(Array(6).fill(undefined));
  });
  it('koine/0.4/A03/T01, design row 56: a launcher that puts something before its titles leaves it out of those that lead a stage, and out of nothing else', () => {
    expect([stageIn('测试 Sample 0.1', '测试 '), stageIn('Sample 0.1', '测试 '), stageIn('测试 Sample 0.1'), stageIn('测试 测试 Sample 0.1', '测试 '), stageIn('测试 Sample 0.1 A01/T01', '测试 ')]).toEqual(['sample/0.1', 'sample/0.1', undefined, undefined, undefined]);
    expect(taskIn('测试 Sample 0.1 A01/T01')).toBeUndefined();
  });

  it('is a task only when the ledger or a plan has it', () => {
    expect(row('Koine 0.4 A01/T01')).toMatchObject({ task: 'koine/0.4/A01/T01', title: '推进卡', name: 'Koine 0.4 A01/T01', leads: false });
    expect(row('Kosmo 0.1 F00/T01').task).toBe('kosmo/0.1/F00/T01'); // a plan's alone
    expect(row('Koine 0.4 A09/T09')).toMatchObject({ task: undefined, title: 'Koine 0.4 A09/T09', project: 'koine' });
    expect(row('Koine 0.4')).toMatchObject({ task: undefined, title: 'koine 0.4 项目会话', leads: true });
  });
});

describe('the question a session asks', () => {
  const asked = (s: Partial<SessionReading>) => {
    const at = session('Koine 0.4 A01/T01', s);
    const v = sessionsOf(atlas, withTopic({ ...topic, sessions: [at, session('Koine 0.4', { status: 'waiting', waitingFor: 'input' })], questions: [{ session: at.id, at: '2026-12-24T11:58:00Z', items: asks }] }));
    for (const r of v.yours) if (r.asks) expect(r.waits).toBe('等你回答问题');
    return [...v.yours, ...v.others].map(r => r.asks);
  };
  it('stands with that session, and with no other', () => {
    expect(asked({ status: 'waiting', state: 'blocked', waitingFor: 'input' }).filter(Boolean)).toEqual([asks]);
  });
  it('is gone once the session goes on or stands at another prompt', () => {
    expect(asked({}).filter(Boolean)).toEqual([]);
    for (const waitingFor of ['permission', 'sandbox', 'worker', 'dialog', 'other'] as const) expect(asked({ status: 'waiting', state: 'blocked', waitingFor }).filter(Boolean)).toEqual([]);
  });
});

describe('whom a session waits for: the first that holds', () => {
  const K = 'krepi/0.1/F00', B = 'koine/0.4/A01';

  it('1: a prompt it stands at, whatever the ledger says', () => {
    const at = (waitingFor: SessionReading['waitingFor']) => waits('Koine 0.4 A01/T02', { status: 'waiting', state: 'blocked', waitingFor });
    expect(at('permission')).toEqual(['you', '等你批准一个操作']);
    expect(at('input')).toEqual(['you', '等你回答问题']);
    expect(at('sandbox')).toEqual(['you', '等你放行一个受限的操作']);
    expect(at('worker')).toEqual(['you', '等你批准子代理的操作']);
    expect(at('dialog')).toEqual(['you', '有一个对话框等你点']);
    expect(at('other')).toEqual(['you', '停在一个提示上，等你处理']);
    expect(at(null)).toEqual(['you', '停在一个提示上，等你处理']);
  });

  it('and what he has to do, where the session itself is what waits for him: to approve, to answer or to settle', () => {
    const need = (waitingFor: SessionReading['waitingFor']) => row('Koine 0.4 A01/T02', { status: 'waiting', state: 'blocked', waitingFor }).need;
    expect((['permission', 'sandbox', 'worker', 'input', 'dialog', 'other', null] as const).map(need)).toEqual(['approve', 'approve', 'approve', 'answer', 'answer', 'settle', 'settle']);
    expect(row('整理笔记', blocked).need).toBe('settle');
    // The ledger's own reasons are on the list of 待你决定 already, by the ledger.
    expect(view.yours.filter(r => !r.need).map(r => r.name)).toEqual(expect.arrayContaining(['Krepi 0.1 F00/T03', 'Krepi 0.1 F00/T04 证明']));
  });

  it('2: the owner, by the ledger, also while the session is at work', () => {
    expect(waits('Krepi 0.1 F00/T01')).toEqual(['you', '等你定：板子的型号']);
    expect(waits('Krepi 0.1 F00/T03')).toEqual(['you', '任务停下了，等你处置']);
    expect(waits('Krepi 0.1 F00/T04')).toEqual(['you', '等你批准合并']);
    expect(waits('Koine 0.4 A01/T01', {}, [event('task.pause', `${B}/T01`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' })])).toEqual(['you', '你叫停了这个任务']);
    // An approval that is asked for goes before another reason of the ledger.
    expect(waits('Krepi 0.1 F00/T04', {}, [event('wait.set', `${K}/T04`, { reason: 'merge', criteria: [], on: 'koine#1843', until: '合并' })])).toEqual(['you', '等你批准合并']);
  });

  it('3: another reason of the ledger', () => {
    const wait = (reason: string, on?: string) => waits('Koine 0.4 A01/T01', blocked, [event('wait.set', `${B}/T01`, { reason, criteria: [], ...(on ? { on } : {}), until: '到了' })]);
    expect(waits('Koine 0.4 A01/T02')).toEqual(['other', '等 CI：koine#1842']);
    expect(wait('merge', 'koine#1843')).toEqual(['other', '等合并 koine#1843']);
    expect(wait('prerequisite', 'koine/0.4/A00/T02')).toEqual(['other', '等 koine/0.4/A00/T02 做完']);
    expect(wait('counterpart', 'krepi')).toEqual(['other', '等对方答复：krepi']);
    expect(wait('not-run', '实机')).toEqual(['other', '等实机或授权：实机']);
  });

  it('4: an open decision that names the task, once the session stands still', () => {
    const asked = [opened('OD-D90', 'koine/0.4/A00/T02')];
    expect(waits('Koine 0.4 A00/T02', blocked, asked)).toEqual(['you', '等你回答 OD-D90']);
    expect(waits('Koine 0.4 A00/T02', {}, asked)).toEqual([undefined, undefined]); // at work
    expect(waits('Koine 0.4 A00/T00', blocked, [opened('OD-D90', 'koine/0.4/A00/T00')])).toEqual([undefined, '任务已关闭']);
    // A reason of the ledger goes first, that of a task outside the active slots too.
    expect(waits('Koine 0.4 A01/T02', blocked, [opened('OD-D90', `${B}/T02`)])).toEqual(['other', '等 CI：koine#1842']);
    expect(waits('Koine 0.4 A01/T03', blocked, [started(`${B}/T03`)])).toEqual(['other', '不在活动位上']);
  });

  it('5: the leading session, when it stands still and its task is in progress', () => {
    for (const still of [blocked, idle, { status: 'idle', state: 'done' } as const]) expect(waits('Koine 0.4 A00/T02', still)).toEqual(['lead', '等项目会话']);
    for (const not of [{}, { status: 'idle', state: 'working' }, { status: 'idle', state: 'failed' }, { status: 'idle', state: 'stopped' }] as const) {
      expect(waits('Koine 0.4 A00/T02', not)).toEqual([undefined, undefined]);
    }
    expect(waits('Kosmo 0.1 F00/T00', idle)).toEqual(['lead', '等项目会话']); // not switched: in progress in the bundle
    // While the agents it sent out are at work it stands still for them.
    const edge = (name: string, edge: string) => [event('batch.phase', `${B}/T01`, { batch: 2, phase: name, round: 2, edge })];
    expect(waits('Koine 0.4 A01/T01', idle, edge('review', 'out'))).toEqual(['other', '等审查代理']);
    expect(waits('Koine 0.4 A01/T01', idle, edge('verifying', 'out'))).toEqual(['other', '等核对代理']);
    expect(waits('Koine 0.4 A01/T01', idle, [event('batch.phase', `${B}/T01`, { batch: 2, phase: 'review', round: 2 })])).toEqual(['other', '等审查代理']); // it does not say which
    expect(waits('Koine 0.4 A01/T01', idle, edge('verifying', 'back'))).toEqual(['lead', '等项目会话']);
    expect(waits('Kosmo 0.1 F00/T01', idle)).toEqual([undefined, undefined]); // not started
    // Its start is proposed, and the record with it is not merged yet.
    expect(waits('Koine 0.4 A01/T03', idle, [event('claim.propose', `${B}/T03`, { claim: 'start', record: 'progress/history/koine/2026-12-24-x-start.md', values: {} })])).toEqual(['lead', '等项目会话']);
  });

  it('6: the owner, of a session of no task that is blocked', () => {
    expect(waits('repository-90', blocked)).toEqual(['you', '停下了，等你处理']);
    expect(waits('Koine 0.4', blocked)).toEqual(['you', '停下了，等你处理']);
    expect(waits('Koine 0.4 A01/T00', blocked)).toEqual([undefined, undefined]); // of a task that has not begun
  });

  it('7: nobody', () => {
    expect(waits('repository-90')).toEqual([undefined, undefined]);
    expect(waits('Koine 0.4', idle)).toEqual([undefined, undefined]);
    expect(waits('Koine 0.4 A00/T00', idle)).toEqual([undefined, '任务已关闭']);
  });

  it('a batch whose approval is past waits no longer', () => {
    expect(waits('Krepi 0.1 F00/T04', {}, [phase(`${K}/T04`, 1, 'ready')])).toEqual([undefined, undefined]);
    // The bundle has the record of batch 1.
    expect(waits('Koine 0.4 A00/T02', {}, [open('koine/0.4/A00/T02', 1), phase('koine/0.4/A00/T02', 1, 'awaiting-owner')])).toEqual([undefined, undefined]);
  });

  it('without a ledger the bundle says what is in progress', () => {
    const bare = { projection: null, spec: null, recent: null };
    expect(waits('Koine 0.4 A00/T02', idle, [], bare)).toEqual(['lead', '等项目会话']);
    expect(waits('Krepi 0.1 F00/T00', idle, [], bare)).toEqual([undefined, '任务已关闭']);
    expect(waits('Krepi 0.1 F00/T04', {}, [], bare)).toEqual([undefined, undefined]);
  });
});

describe('since when a session waits for the owner', () => {
  const now = { since: '2026-12-24T11:59:30Z' }; // its own state has just changed
  const n = live().recent!.events.length;
  const waited = (...of: Parameters<typeof row>) => row(...of).waited;

  it('by the ledger, when the ledger has the reason', () => {
    const at = (type: string, subject: string) => ({ at: live().recent!.events.findLast(e => e.type === type && e.subject === subject)!.at, ledger: true });
    expect(waited('Krepi 0.1 F00/T04', now)).toEqual(at('batch.phase', 'krepi/0.1/F00/T04'));
    expect(waited('Krepi 0.1 F00/T03', now)).toEqual(at('task.stop', 'krepi/0.1/F00/T03'));
    expect(waited('Krepi 0.1 F00/T01', now, [open('krepi/0.1/F00/T01', 1)])).toEqual(at('wait.set', 'krepi/0.1/F00/T01'));
    expect(waited('Koine 0.4 A00/T02', { ...blocked, ...now }, [opened('OD-D90', 'koine/0.4/A00/T02'), opened('OD-D91', 'koine/0.4/A00/T02')])).toEqual({ at: timeAt(n + 1), ledger: true });
  });

  it('by the event that began the reason it has now', () => {
    const T = 'krepi/0.1/F00/T03', stop = { rule: 1, record: 'progress/history/krepi/2026-12-24-stop.md', until: '负责人决定' };
    expect(waited('Krepi 0.1 F00/T03', now, [event('task.resume', T, {}), event('task.stop', T, stop)])).toEqual({ at: timeAt(n + 2), ledger: true });
    expect(waited('Krepi 0.1 F00/T03', now, [event('task.pause', T, { decision: 'OD-D02', record: stop.record })])).toEqual({ at: timeAt(n + 1), ledger: true });
    // A decision whose registration is corrected was asked before that.
    const asked = opened('OD-D90', 'koine/0.4/A00/T02');
    const recent = live({}, [asked, asked]).recent!;
    const events = recent.events.map(e => (e.seq === n + 2 ? { ...e, corrects: n + 1 } : e));
    expect(waited('Koine 0.4 A00/T02', { ...blocked, ...now }, [asked, asked], { recent: { ...recent, events } })).toEqual({ at: timeAt(n + 1), ledger: true });
    const only = { ...recent, after: n + 1, events: events.slice(-1) }; // the registration itself is not held any more
    expect(waited('Koine 0.4 A00/T02', { ...blocked, ...now }, [asked, asked], { recent: only })).toEqual({ at: timeAt(n + 2), ledger: true, atLeast: true });
  });

  it('counted on while the Mac is silent, for what the ledger says; not once the page is cut off', () => {
    const last = '2026-12-24T11:00:00Z', heard = Date.parse('2026-12-24T12:00:00Z'), clock = Date.parse('2026-12-24T19:00:00Z');
    const text = (at: string, o: Partial<BoardLive> = {}, state = 'silent') => {
      const t = timesOf(sessionsOf(atlas, withTopic({ ...topic, ...(state === 'silent' ? { state, last } : {}) } as SessionsTopic, o)), clock);
      return [waitedText({ at, ledger: true }, t), waitedText({ at }, t)];
    };
    const until = `到 ${formatTime(last).slice(-5)} 等了 1 小时`; // the session's own, as far as the Mac said
    expect(text('2026-12-24T10:00:00Z')).toEqual(['等了 9 小时', until]);
    expect(text('2026-12-24T10:00:00Z', { phase: 'expired', heard })).toEqual(['等了 2 小时', until]);
    expect(text('2026-12-24T10:00:00Z', { phase: 'expired', heard }, 'ok')).toEqual(['等了 2 小时', '等了 2 小时']);
    expect(text('2026-12-24T10:00:00Z', {}, 'ok')).toEqual(['等了 9 小时', '等了 9 小时']);
    expect(waitedText({ at: '2026-12-24T10:00:00Z', ledger: true, atLeast: true }, { mac: heard, ledger: heard })).toBe('等了 2 小时以上');
    const at = new Date(Date.parse('2026-12-24T10:00:00Z')).toISOString(), then = Date.parse(at);
    expect([59_999, 60_000].map(ms => waitedText({ at, ledger: true }, { mac: heard, ledger: then + ms }))).toEqual(['刚刚', '等了 1 分钟']);
  });

  it('by the session, at a prompt or without a task', () => {
    expect(waited('Krepi 0.1 F00/T04', { ...now, status: 'waiting', waitingFor: 'input' })).toEqual({ at: now.since });
    expect(waited('repository-90', { ...blocked, ...now })).toEqual({ at: now.since });
    expect(row('Koine 0.4 A00/T02', { ...blocked, ...now })).not.toHaveProperty('waited'); // not for the owner
  });

  it('at least since the first event the site holds, when it began before that', () => {
    const { after, events, ...rest } = live().recent!;
    const short = { ...rest, after: after + events.length - 2, events: events.slice(-2) };
    expect(waited('Krepi 0.1 F00/T03', now, [], { recent: short })).toEqual({ at: events.at(-2)!.at, ledger: true, atLeast: true });
    expect(waited('Krepi 0.1 F00/T03', now, [], { recent: null })).toBeUndefined();
  });
});

describe('what the page shows', () => {
  it('those that wait for the owner first, the longest first', () => {
    expect(view.yours.map(r => [r.name ?? r.title, r.waits])).toEqual([
      ['repository-90', '等你回答问题'],
      ['Krepi 0.1 F00/T03', '任务停下了，等你处置'],
      ['Krepi 0.1 F00/T04 证明', '等你批准合并'],
      ['Kalyx 0.2 F03/T01', '等你批准一个操作'],
    ]);
    // One that does not say since when is the last.
    const more = { ...topic, sessions: [session('没有时刻', { status: 'waiting', since: null }), ...topic.sessions] };
    expect(sessionsOf(atlas, withTopic(more)).yours.at(-1)!.title).toBe('没有时刻');
    expect(view.yours.map(r => r.note)).toEqual([undefined, undefined, '证明', undefined]);
  });

  it('the others by project, the leading session first', () => {
    expect(view.others.map(r => [r.title, r.status, r.waits])).toEqual([
      ['窗口', '空闲', '等项目会话'],
      ['Kosmo 0.1 实例化', '空闲', undefined],
      ['koine 0.4 项目会话', '空闲', undefined],
      ['实时通道', '空闲', '任务已关闭'],
      ['入站的行', '停着', '等项目会话'],
      ['推进卡', '忙', undefined],
      ['手机底栏', '停着', '等 CI：koine#1842'],
      ['Koine 0.4 A09/T09', '空闲', undefined],
      ['整理笔记', '没有读数', undefined],
    ]);
  });

  it('a link to the session in the app, where there is one', () => {
    expect(row('Koine 0.4', { link: 'session_01abc' }).href).toBe('https://claude.ai/code/session_01abc');
    expect(row('Koine 0.4', { link: null })).not.toHaveProperty('href');
  });

  it('busy, at a prompt, standing still, idle, not read', () => {
    const status = (s: Partial<SessionReading>) => row('x', s).status;
    expect(status({ status: 'busy', state: null })).toBe('忙');
    expect(status({ status: 'waiting', state: null })).toBe('等输入');
    expect(status(blocked)).toBe('停着');
    expect(status({ status: 'idle', state: 'stopped' })).toBe('停着');
    expect(status({ status: 'idle', state: 'failed' })).toBe('出错停下');
    for (const s of ['busy', 'none'] as const) expect(status({ status: s, state: 'done' })).toBe('空闲');
    expect(status({ status: 'none', state: 'working' })).toBe('没有读数');
  });

  it('for how long, where the report says since when', () => {
    const text = (status: SessionRow['status'], since?: string) => statusText({ status, since }, NOW);
    expect([text('忙', '2026-12-24T11:49:00Z'), text('忙', '2026-12-24T12:00:00Z'), text('忙', '2026-12-24T12:00:01Z'), text('空闲', '2026-12-22T11:00:00Z')]).toEqual(['忙 12 分钟', '忙 1 分钟', '忙 不到 1 分钟', '空闲 2 天']);
    expect([text('忙'), text('没有读数', '2026-12-24T11:48:00Z')]).toEqual(['忙', '没有读数']);
  });

  it('an account with its short name, wherever it is named; one without has its number alone', () => {
    const short: Record<string, string> = { '账号 1': 'alpha', '账号 3': 'north-2' };
    const v = sessionsOf(atlas, withTopic({ ...topic, accounts: topic.accounts.map(a => ({ ...a, short: short[a.name] ?? null })) }));
    expect(v.yours.map(r => r.account)).toEqual(['Claude Code 4', 'Claude Code 1 · alpha', 'Claude Code 2', 'Claude Code 1 · alpha']);
    expect([v.unread, notesOf(v)]).toEqual([['Claude Code 3 · north-2'], ['Claude Code 3 · north-2 的会话现在读不到，下面不全。']]);
    // Plain text, but for a space within the short name, by which piecesOf sees that it goes on.
    expect([accountName({ name: '账号 3', short: 'north-2' }), accountName({ name: '账号 3', short: 'a pair' }), accountName({ name: '账号 3' })]).toEqual(['Claude Code 3 · north-2', 'Claude Code 3 · a\u00a0pair', 'Claude Code 3']);
    // The report's own name of an account is on no page, also where the report does not have the account of a session.
    const none = sessionsOf(atlas, withTopic({ ...topic, accounts: [] }));
    expect(none.yours.map(r => r.account)).toEqual(['Claude Code 4', 'Claude Code 1', 'Claude Code 2', 'Claude Code 1']);
    // What an address names a session by does not have the short name, and has the account as the report calls it.
    expect(v.yours.map(r => r.key)).toEqual(['账号 4 0000000c', '账号 1 00000008', '账号 2 00000007', '账号 1 00000009']);
    expect(view.unread).toEqual(['Claude Code 3']);
  });

  it('the names a sentence has, each in the two parts between which a line may end, with the mark behind it', () => {
    const name = (head: string, short: string, end = '') => ({ head, short, end });
    expect(piecesOf('现在能用 3 个：Claude Code 1 · alphabet-exampleco、3 · gamma、4 · delta；约今天 20:15 起 1 个')).toEqual([
      '现在能用 3 个：', name('Claude Code 1 ·', 'alphabet-exampleco', '、'), name('3 ·', 'gamma', '、'), name('4 ·', 'delta', '；'), '约今天 20:15 起 1 个',
    ]);
    // A dot stands between other things as well.
    expect(piecesOf('会话 Kalyx 0.3 · Claude Code 2 · northwind-examples · 忙 3 分钟')).toEqual(['会话 Kalyx 0.3 · ', name('Claude Code 2 ·', 'northwind-examples'), ' · 忙 3 分钟']);
    expect(piecesOf('Antigravity 1 · someoneelse-sample（Gemini）重置')).toEqual([name('Antigravity 1 ·', 'someoneelse-sample'), '（Gemini）重置']);
    expect(piecesOf(`${accountName({ name: '账号 3', short: 'a pair' })} 的会话`)).toEqual([name('Claude Code 3 ·', 'a\u00a0pair'), ' 的会话']);
    // One without a short name is one part; what follows it is no part of it.
    expect(['Claude Code 3', 'Claude Code 3 · 忙', '不含 Claude Code 3、Antigravity 2，'].map(piecesOf)).toEqual([
      [{ head: 'Claude Code 3', end: '' }], [{ head: 'Claude Code 3', end: '' }, ' · 忙'], ['不含 ', { head: 'Claude Code 3', end: '、' }, { head: 'Antigravity 2', end: '，' }],
    ]);
    for (const text of ['第 2 批 · 第 1 轮审查', '审查过了、3 个等你', '只算 Claude Code，从 12-21 起', '账号 3']) expect(piecesOf(text)).toEqual([text]);
  });

  it('how far its task is, by the row of the board', () => {
    const step = (name: string, o: Partial<BoardLive> = {}, pulls?: string[]) => {
      const l = withTopic({ ...topic, sessions: [session(name, pulls ? { pulls } : {})] }, o), v = sessionsOf(atlas, l), s = stepOf(atlas, l, [...v.yours, ...v.others][0]);
      return s && [s.text, ...s.pulls.map(p => p.label)];
    };
    expect(step('Koine 0.4 A01/T01')).toEqual(['第 2/2 批 · 第 2 轮审查', 'koine#1843']);
    expect(step('Krepi 0.1 F00/T02', {}, ['krepi#12'])).toEqual(['第 1 批 · 等你批准', 'krepi#12']); // by what the session itself opened
    expect(step('Koine 0.4 A01/T03')).toEqual(['台账里没有在做']); // not begun
    expect(step('Kosmo 0.1 F00/T00')).toEqual(['还没有接入台账']);
    expect(step('Koine 0.4 A01/T01', { projection: null, spec: null, recent: null })).toEqual(['台账没有读数']);
    expect(['Koine 0.4 A00/T00', 'Koine 0.4', '整理笔记'].map(n => step(n))).toEqual([undefined, undefined, undefined]); // closed; no task
  });
});

describe('what was not read', () => {
  const missing = (l: BoardLive) => sessionsOf(atlas, l).missing;

  it('says why nothing is shown', () => {
    expect(missing(withTopic(undefined))).toContain('还没有接上');
    expect(missing(withTopic(undefined, { phase: 'retrying' }))).toContain('连不上');
    expect(missing(withTopic(undefined, { phase: 'expired' }))).toContain('登录过期');
    expect(missing(withTopic({ state: 'unknown' }))).toContain('采集程序没有在运行');
    expect(view.missing).toBeUndefined();
  });

  it('says of when it is, when the Mac or the server falls silent, and keeps what was read', () => {
    const last = '2026-12-24T11:30:00Z', heard = Date.parse('2026-12-24T11:40:00Z'), at = formatTime('2026-12-24T11:40:00Z');
    const notes = (t: SessionsTopic, o: Partial<BoardLive> = {}) => notesOf(sessionsOf(atlas, withTopic(t, o)));
    const silent: SessionsTopic = { ...topic, state: 'silent', last };
    const unread = 'Claude Code 3 的会话现在读不到，下面不全。';
    expect(notes(topic)).toEqual([unread]);
    expect(notes(silent)).toEqual([`Mac 上的采集程序没有再上传，从那里读来的都是 ${formatTime(last)} 的样子。`, unread]);
    expect(notes(topic, { phase: 'expired', heard })).toEqual([`登录过期了，下面是 ${at} 的样子。`, unread]);
    // With both, each has its own time: the ledger was heard of until the page was cut off.
    expect(notes(silent, { phase: 'retrying', heard })).toEqual([
      `和网站的连接断了，下面是 ${at} 的样子。`, `Mac 上的采集程序在那之前就没有再上传，从那里读来的都是 ${formatTime(last)} 的样子。`, unread,
    ]);
    expect(sessionsOf(atlas, withTopic(silent)).yours).toHaveLength(4);
  });

  it('the heavy jobs: none is null, not an empty machine', () => {
    expect(sessionsOf(atlas, withTopic({ ...topic, heavy: null })).heavy).toBeNull();
  });
});

describe('the sessions of Antigravity', () => {
  const given = (o: Partial<TaskReading> = {}): TaskReading => ({ project: 'koine', task: 'koine/0.4/A01/T01', role: 'task', status: 'busy', waitingFor: null, since: '2026-12-24T11:49:00Z', ...o });
  const antigravity = [{ name: 'Antigravity 1', short: 'north-2', at: null, why: null, lastAt: null, groups: [] }];
  const withTasks = (tasks?: Partial<TasksReading> | null, sessions: SessionReading[] = []): SessionsTopic => ({
    ...topic, accounts: topic.accounts.map(a => ({ ...a, read: 'ok' as const })), sessions, antigravity,
    ...(tasks === undefined ? {} : { tasks: tasks && { read: 'ok', readAt: null, account: 'Antigravity 1', sessions: [], left: 0, ...tasks } }),
  });
  const seen = (...sessions: TaskReading[]) => sessionsOf(atlas, withTopic(withTasks({ sessions })));
  const only = (o: Partial<TaskReading> = {}) => {
    const v = seen(given(o));
    return [...v.yours, ...v.others][0];
  };

  it('stand among the others, each with the account, the task and what it does', () => {
    const { key: _, ...one } = only();
    expect(one).toEqual({
      account: 'Antigravity 1 · north-2', app: 'Antigravity', title: '推进卡', name: 'Koine 0.4 A01/T01', project: 'koine', task: 'koine/0.4/A01/T01', leads: false, status: '忙',
      since: '2026-12-24T11:49:00Z', who: undefined, waits: undefined,
    });
    expect(only({ task: null, role: 'lead', status: 'idle' })).toMatchObject({ title: 'koine 项目会话', name: 'Koine 项目会话', leads: true, status: '空闲', task: undefined });
    expect(only({ role: 'review' })).toMatchObject({ name: 'Koine 0.4 A01/T01 审查', note: '审查', beside: true, task: 'koine/0.4/A01/T01' });
    expect(only({ task: null, role: 'other' })).toMatchObject({ title: 'Koine 其他', beside: true, task: undefined });
    expect(only({ task: 'koine/0.4/A09/T09' })).toMatchObject({ task: undefined, title: 'Koine 0.4 A09/T09' }); // no such task
    expect(sessionsOf(atlas, withTopic(withTasks({ account: null, sessions: [given()] }))).others[0].account).toBe('Antigravity，认不出是哪个账号');
  });

  it('while they are not read the one that leads the stage is still named, and it is said that they were not', () => {
    const lead: SessionReading = { ...topic.sessions[0], id: '0a1b2c99', name: 'Koine 0.4', status: 'idle', waitingFor: null, state: 'done', link: 'session_01lead' };
    const of = (tasks?: Partial<TasksReading> | null, more: Partial<SessionsTopic> = {}) => {
      const { kind, apart, session } = sessionOn(sessionsOf(atlas, withTopic({ ...withTasks(tasks, [lead]), ...more } as SessionsTopic)), 'koine/0.4/A01/T01');
      return [kind, apart, session?.name, session?.href?.split('/').at(-1)];
    };
    for (const tasks of [{ read: 'closed' as const, account: null }, { left: 1 }, undefined]) expect(of(tasks)).toEqual(['none', true, 'Koine 0.4', 'session_01lead']);
    expect(of({})).toEqual(['none', undefined, 'Koine 0.4', 'session_01lead']);
    // An account of Claude Code that was not read may have the session of the task as before.
    expect(of({}, { accounts: topic.accounts })).toEqual(['unread', undefined, undefined, undefined]);
  });

  it('each has a key of its own, which stays when the order changes', () => {
    const a = given(), b = given({ role: 'review' }), keys = (v: ReturnType<typeof seen>) => [...v.yours, ...v.others].map(r => r.key).sort();
    expect(new Set(keys(seen(a, b, b))).size).toBe(3);
    expect(keys(seen(b, a, b))).toEqual(keys(seen(a, b, b)));
  });

  it('at a prompt it waits for the owner, and so does its task; what cannot be told is said to be so', () => {
    const waits = (waitingFor: TaskReading['waitingFor'], more: Partial<TaskReading> = {}) => {
      const r = only({ status: 'waiting', waitingFor, ...more });
      return [r.status, r.who, r.need, r.waits];
    };
    expect(waits('permission')).toEqual(['等输入', 'you', 'approve', '等你批准一个操作']);
    expect(waits('input', { role: 'review' })).toEqual(['等输入', 'you', 'answer', '等你回答问题']);
    expect(waits('other')).toEqual(['等输入', 'you', 'settle', '在等，读不出等什么']);
    expect(only({ status: 'unknown', since: null }).status).toBe('没有读数');
    const on = (o: Partial<TaskReading>) => promptsOn({ topics: { sessions: withTasks({ sessions: [given(o)] }) } }).get('koine/0.4/A01/T01')?.waits;
    expect([on({ status: 'waiting', waitingFor: 'permission' }), on({})]).toEqual(['等你批准一个操作', undefined]);
  });

  it('what its task waits for is said of the session that does it, not of one that reviews', () => {
    expect(only({ task: 'krepi/0.1/F00/T04', project: 'krepi', status: 'idle' })).toMatchObject({ who: 'you', waits: '等你批准合并' });
    expect(only({ task: 'krepi/0.1/F00/T04', project: 'krepi', role: 'review' })).toMatchObject({ who: undefined, waits: undefined });
  });

  it('it is the session of its task, wherever a task has one; one that reviews is not', () => {
    const of = (v: ReturnType<typeof seen>) => sessionOn(v, 'koine/0.4/A01/T01', NOW);
    expect(of(seen(given()))).toEqual({ kind: 'own', more: 0, session: { name: 'Koine 0.4 A01/T01', account: 'Antigravity 1 · north-2', status: '忙 12 分钟' } });
    expect(of(seen(given({ role: 'review' })))).toEqual({ kind: 'none', more: 0 });
  });

  it('why they are not here, or not all, and that none is none', () => {
    const notes = (...of: Parameters<typeof withTasks>) => {
      const v = sessionsOf(atlas, withTopic(withTasks(...of)));
      return [...notesOf(v), sessionOn(v, 'koine/0.4/A01/T01').kind];
    };
    const at = '2026-12-24T11:30:00Z', last = `上一次读到是 ${formatTime(at)}。`;
    expect(notes({})).toEqual(['none']);
    expect(notes(null)).toEqual(['none']); // the Mac has no such account
    expect(notes({ read: 'closed', readAt: at, account: null })).toEqual([`Antigravity 的会话现在读不到：App 没有开；${last}`, 'unread']);
    expect(notes({ read: 'signed-out', readAt: at, account: null })).toEqual([`Antigravity 的会话现在读不到：App 没有登录；${last}`, 'unread']);
    expect(notes({ read: 'unreadable', account: null })).toEqual(['Antigravity 的会话现在读不到：原因在采集程序的日志里；采集程序起来以后还没有读到过。', 'unread']);
    expect(notes({ left: 5, sessions: [given({ role: 'review' })] })).toEqual(['Antigravity 还有 5 个会话没有列出来。', 'unread']);
    expect(notes(undefined)).toEqual(['Antigravity 的会话没有读数：Mac 上传的报告里没有这一项，多半是采集程序还是旧的一版。', 'unread']);
  });
});
