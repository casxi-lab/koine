// 待你决定 as one list (src/board/todo.ts, todo-detail.ts, prompts.ts; koine/0.4/A01/T03 D3) on the samples of
// tests/fixtures/board/sample.ts and tests/fixtures/sessions/sample.ts: what waits for the owner, by what he has to do, why
// and since when, the ledger's and the sessions' once; one session that begins to ask moves its task on the board, says it in
// the task's row and is counted; what is behind each one, and what is said of what was not read. The page is in
// e2e/{board,progress-board}.spec.ts.

import { describe, expect, it } from 'vitest';
import { boardRecent } from '../../ledger/board-view.ts';
import { board, whomNow } from '../../src/board/board.ts';
import { COLUMNS, columnsOf } from '../../src/board/columns.ts';
import { dotsOf } from '../../src/board/dots.ts';
import type { GithubTopic } from '../../src/board/github.ts';
import { sessionsOf, waitedText, type Asked, type SessionReading, type SessionsTopic, type TaskReading } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { taskBoard } from '../../src/board/task.ts';
import { detailOf } from '../../src/board/todo-detail.ts';
import { leadText, NEED, noneText, onCommands, owing, partOf, todosOf, type Todo } from '../../src/board/todo.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { core, event, github, live, NOW, timeAt } from '../fixtures/board/sample.ts';
import { asks, session, topic } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(core);
const K = 'krepi/0.1/F00', B = 'koine/0.4/A01';

const mine = (l: BoardLive) => todosOf(atlas, l).mine;
const one = (l: BoardLive, ref: string): Todo => {
  const found = mine(l).filter(t => t.ref === ref);
  expect(found, ref).toHaveLength(1);
  return found[0];
};
/** The same ledger, with these sessions. */
const withSessions = (l: BoardLive, ...sessions: SessionReading[]): BoardLive =>
  ({ ...l, topics: { ...l.topics, sessions: { ...topic, accounts: topic.accounts.filter(a => a.read === 'ok'), sessions } satisfies SessionsTopic } });
const asking = (waitingFor: SessionReading['waitingFor'], since: string | null = '2026-12-24T11:49:00Z') => ({ status: 'waiting', state: 'blocked', waitingFor, since }) as const;
/** Of the last events only those after `seq`, as a page has them once there are more than it holds. */
const only = (l: BoardLive, seq: number): BoardLive => ({ ...l, recent: { after: seq, events: l.recent!.events.slice(seq) } });

describe('what waits for the owner', () => {
  it('is what holds up work in progress, with what he has to do and why, the longest first', () => {
    expect(mine(live()).map(t => [NEED[t.need], t.ref, t.title, t.why])).toEqual([
      ['回答', 'OD-U01', '窗口的标题栏多高？', '窗口在等这个回答'], // of a project that is not switched, since the day before
      ['回答', `${K}/T01`, '首测的板子', '等板子的型号，直到负责人回答'],
      ['回答', 'OD-K01', '启动时先开哪几个核？', '启动流程在等这个回答'],
      ['授权', `${K}/T02`, '启动流程', '第 1 批审查过了，合并要你批准'],
      ['处置', `${K}/T03`, '串口输出', '停下了，在等：负责人决定'],
      ['授权', `${K}/T04`, '页表', '第 1 批审查过了，合并要你批准'],
    ]);
    expect(owing(atlas, live())).toBe(6);
  });

  it('is not what the project\'s session does, nor a question that can wait', () => {
    const { lead, later } = todosOf(atlas, live());
    expect(leadText(lead)).toBe('可以过阶段门 1、可以关闭 1、可以开批 1、可以开工 2');
    expect(later.map(a => a.id)).toEqual(['OD-K02']);
    expect(lead.length + later.length + mine(live()).length).toBe(board(atlas, live()).asks.length);
  });

  it('is not known without a ledger; what the bundle has is listed all the same', () => {
    const off: BoardLive = { phase: 'off', heard: null, projection: null, spec: null, recent: null, topics: {} };
    expect(owing(atlas, off)).toBeUndefined();
    expect(mine(off).map(t => t.ref)).toEqual(['OD-U01']);
  });

  it('has the sessions that wait for him in the app, and what the ledger says of the same task once', () => {
    const l = withSessions(
      live(), session('repository-90', { ...asking('input', '2026-12-24T10:00:00Z'), link: null }), session('整理笔记', { state: 'blocked', since: null }),
      session('Kalyx 0.2 F03/T01', asking('permission')), session('Krepi 0.1 F00/T02 证明', asking('input')), session('Krepi 0.1 F00/T03', { state: 'blocked' }),
    );
    expect(mine(l).map(t => [NEED[t.need], t.title, t.sessions.length])).toEqual([
      ['处置', '整理笔记', 1], // stopped, and since when is not known
      ['回答', '窗口的标题栏多高？', 0], ['回答', 'repository-90', 1], ['回答', '首测的板子', 0], ['回答', '启动时先开哪几个核？', 0],
      ['授权', '启动流程', 1], ['处置', '串口输出', 0], ['授权', '页表', 0], ['授权', '化简', 1],
    ]);
    expect(one(l, 'kalyx/0.2/F03/T01')).toMatchObject({ project: 'kalyx', why: '等你批准一个操作', tasks: ['kalyx/0.2/F03/T01'], since: { at: '2026-12-24T11:49:00Z' } });
    expect(mine(l).find(t => t.title === 'repository-90')).not.toHaveProperty('id');
  });

  it('puts first what began before the events the page holds, and says that it is at least so long', () => {
    const l = only(live(), 36), times = { ledger: NOW, mac: NOW };
    expect(mine(l).map(t => [t.ref, waitedText(t.since!, times)])).toEqual([
      [`${K}/T01`, '等了 1 小时以上'], ['OD-K01', '等了 1 小时以上'], [`${K}/T02`, '等了 1 小时以上'],
      ['OD-U01', '等了 44 小时'], [`${K}/T03`, '等了 1 小时'], [`${K}/T04`, '等了 1 小时'],
    ]);
    // Without any event nothing says since when, and nothing is made up.
    expect(mine(live({ recent: null })).filter(t => t.since).map(t => t.ref)).toEqual(['OD-U01']);
  });

  it('counts the time of a question from when it was asked, not from when it was corrected', () => {
    const again = event('decision.open', 'OD-K01', { question: '启动时先开哪几个核？', options: ['四个', '两个'], tasks: [`${K}/T02`], criteria: [], asked_by: 'krepi-1' });
    expect(one(live({}, [{ ...again, corrects: 35 }]), 'OD-K01').since!.at).toBe(timeAt(35));
  });

  it('says of a stopped task until when, in the event\'s own words, on a phone too', () => {
    const until = '负责人答复 q-90（板子到货之后）';
    const l = live({}, [event('task.stop', `${B}/T01`, { rule: 3, record: 'progress/history/koine/2026-12-24-stop.md', until })]);
    expect(one(l, `${B}/T01`)).toMatchObject({ need: 'settle', why: `停下了，在等：${until}` });
    const phone = { ...l, recent: boardRecent(l.recent!.events) };
    expect(one(phone, `${B}/T01`)).toEqual(one(l, `${B}/T01`));
    expect(detailOf(atlas, phone, one(phone, `${B}/T01`), true)).toEqual(detailOf(atlas, l, one(l, `${B}/T01`), true));
    // The event is no longer among the last: that it stopped is known, and until when is not.
    expect(one(only(live(), 38), `${K}/T03`).why).toBe('停下了，在等：没有读数');
  });
});

describe('a question that a session puts in the app and the ledger has', () => {
  const ask = (question: string): Asked => ({ question, multi: false, options: [{ label: '四个', description: '' }] });
  const K01 = '启动时先开哪几个核？', K02 = '页的大小用多少？', NEW = '测试用哪个账号？';
  /** The sample's ledger while a session of this name stands at these questions. */
  const during = (name: string, questions: string[], l = live()): BoardLive => {
    const at = session(name, asking('input')), read = withSessions(l, at);
    return { ...read, topics: { ...read.topics, sessions: { ...(read.topics.sessions as SessionsTopic), questions: [{ session: at.id, at: '2026-12-24T11:49:00Z', items: questions.map(ask) }] } } };
  };
  const under = (t: Todo) => t.sessions.map(s => s.asks?.map(a => a.question));
  const alone = (l: BoardLive) => mine(l).filter(t => !t.ask);

  it('is one thing, asked by the project\'s session, which works on no task: the count stays', () => {
    const l = during('Krepi 0.1', [K01]);
    expect(owing(atlas, l)).toBe(6);
    expect(under(one(l, 'OD-K01'))).toEqual([[K01]]);
    expect(one(l, 'OD-K01')).toMatchObject({ why: '启动流程在等这个回答', since: { at: timeAt(35) }, tasks: [`${K}/T02`], app: { name: 'Krepi 0.1' } });
    expect(alone(l)).toEqual([]);
  });

  it('is known by its words whatever the spaces and the markup, or by its number; what is only alike is another one', () => {
    for (const said of ['**启动时**先开哪 几个\n核？', '台账里的 OD-K01：几个核？']) expect([said, alone(during('Krepi 0.1', [said]))]).toEqual([said, []]);
    // Another question, another number, and the same words in another project.
    for (const [name, said] of [['Krepi 0.1', '启动时先开哪几个核'], ['Krepi 0.1', 'OD-K011 怎么办？'], ['Koine 0.4', K01]]) {
      const l = during(name, [said]);
      expect([said, alone(l).map(t => t.asked!.text), under(one(l, 'OD-K01'))]).toEqual([said, [said], []]);
    }
    // One that is answered is no longer open.
    const answer = event('decision.answer', 'OD-K01', { answer: '一个', answered_by: '负责人', file: 'a.json', sha256: 'a'.repeat(64) });
    expect(alone(during('Krepi 0.1', [K01], live({}, [answer])))).toHaveLength(1);
  });

  it('comes from what can wait to what waits now, and stands in one of the two', () => {
    const l = during('Krepi 0.1', [K02]), { later } = todosOf(atlas, l);
    expect([owing(atlas, l), later]).toEqual([7, []]);
    expect(one(l, 'OD-K02')).toMatchObject({ need: 'answer', title: K02, why: 'krepi 0.1 项目会话；会话在 App 里问的', tasks: [], since: { at: '2026-12-24T11:49:00Z' } });
    expect(detailOf(atlas, l, one(l, 'OD-K02'), false)).toMatchObject({ options: ['4 KB', '16 KB'], basis: [], pulls: [] });
  });

  it('is taken out of several asked at once: the others are one thing more, with a title of their own', () => {
    const l = during('Krepi 0.1', [NEW, K01, '再问一题？']);
    expect(owing(atlas, l)).toBe(7);
    expect(under(one(l, 'OD-K01'))).toEqual([[K01]]);
    expect(alone(l)).toMatchObject([{ asked: { text: NEW, more: 1 }, why: 'krepi 0.1 项目会话；会话在 App 里问的' }]);
    expect(under(alone(l)[0])).toEqual([[NEW, '再问一题？']]);
    // Each of two that it has goes to its own.
    const both = during('Krepi 0.1', [K01, K02]);
    expect([owing(atlas, both), alone(both), under(one(both, 'OD-K01')), under(one(both, 'OD-K02'))]).toEqual([7, [], [[K01]], [[K02]]]);
  });

  it('asked by the session of a task, holds that task up too, which is in 等你; all it asks is one thing', () => {
    const task = `${B}/T01`, D09 = event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [], criteria: [], asked_by: 'koine-1' });
    const l = during('Koine 0.4 A01/T01', ['先等吗？', NEW], live({}, [D09]));
    expect([owing(atlas, l), alone(l), under(one(l, 'OD-D09'))]).toEqual([7, [], [['先等吗？', NEW]]]);
    expect(one(l, 'OD-D09').tasks).toEqual([task]);
    expect(columnsOf(atlas, l, NOW).flatMap(x => x.columns.yours.map(c => c.task))).toContain(task);
    // The ledger does not say that the task waits for it.
    expect(detailOf(atlas, l, one(l, 'OD-D09'), false).basis).toEqual([]);
  });
});

describe('that nothing waits', () => {
  it('is said of the ledger alone while the sessions, or some of them, are not read', () => {
    const said = (l: BoardLive) => { const v = sessionsOf(atlas, l); return [noneText(v), partOf(v)?.slice(0, 14)]; };
    const part = ['台账里没有要你动手的。', '会话在 App 里等你的可能不全'.slice(0, 14)];
    expect(said(withSessions(live()))).toEqual(['现在没有要你动手的。', undefined]);
    expect(said(live({ topics: {} }))).toEqual(part);
    expect(said(live({ topics: { sessions: { state: 'unknown' } } }))).toEqual(part);
    expect(said(live({ topics: { sessions: topic } }))).toEqual(part); // 账号 3 was not read
    expect(said(live({ topics: { sessions: { ...topic, accounts: [], state: 'silent', last: '2026-12-24T11:00:00Z' } } }))).toEqual(part);
  });
});

describe('a session that begins to ask', () => {
  const id = `${B}/T01`;
  const place = (l: BoardLive) => columnsOf(atlas, l, NOW).flatMap(x => COLUMNS.flatMap(c => x.columns[c].filter(k => k.task === id).map(k => [c, k.waits])));
  const said = (l: BoardLive) => {
    const row = [...board(atlas, l).projects.values()].flatMap(p => p.rows ?? []).find(r => r.task === id)!;
    return [place(l), whomNow(row), dotsOf(atlas, l, [id])[0].state, owing(atlas, l)];
  };
  // One answer of the channel after the other: the ledger is the same object, and only the sessions are new.
  const l = live(), before = withSessions(l, session('Koine 0.4 A01/T01')), then = withSessions(l, session('Koine 0.4 A01/T01', asking('input')));

  it('moves its task to 等你, is whom the row waits for, and is counted, all at once; and back when it goes on', () => {
    const working = [[['active', '审查代理']], { you: false, waits: '审查代理' }, 'going', 6];
    expect(said(before)).toEqual(working);
    expect(said(then)).toEqual([[['yours', '你回答问题']], { you: true, waits: '你回答问题' }, 'you', 7]);
    expect(said(withSessions(l, session('Koine 0.4 A01/T01')))).toEqual(working);
  });

  it('does not change what the ledger says of the row, which the page of the task reads', () => {
    const row = [...board(atlas, then).projects.values()].flatMap(p => p.rows ?? []).find(r => r.task === id)!;
    expect(row).toMatchObject({ you: false, waits: '审查代理', asked: '你回答问题' });
  });

  it('moves a task that has not begun too, and none that is done', () => {
    const of = (name: string, task: string) => columnsOf(atlas, withSessions(l, session(name, asking('dialog'))), NOW).flatMap(x => COLUMNS.filter(c => x.columns[c].some(k => k.task === task)));
    expect([of('Koine 0.4 A01/T00', `${B}/T00`), of('Koine 0.4 A00/T00', 'koine/0.4/A00/T00')]).toEqual([['yours'], ['done']]);
    expect(columnsOf(atlas, withSessions(l, session('Koine 0.4 A01/T00', asking('dialog'))), NOW).flatMap(x => x.columns.yours).find(c => c.task === `${B}/T00`)!.waits).toBe('你点一个对话框');
  });
});

describe('DD-598, DD-604: whether the page 命令 has the question', () => {
  const commands = { open: false, why: 'silent', waiting: 0, recent: [] };
  const on = (l: BoardLive, ref: string) => onCommands(l, one(l, ref));
  /** On a site that takes commands, whether or not one can be signed just now: the page says why not. */
  const taking = (l: BoardLive): BoardLive => ({ ...l, topics: { ...l.topics, commands } });

  it('it has what the ledger asks: not a merge, a stopped task or a wait, nor what the ledger does not hold', () => {
    const l = taking(live());
    expect(mine(l).filter(t => onCommands(l, t)).map(t => t.ref)).toEqual(['OD-K01']);
    expect(on(only(l, 41), 'OD-K01')).toBe(true); // asked longer ago than the events the page holds
    expect(mine(live()).some(t => onCommands(live(), t))).toBe(false); // a site that takes no commands
  });

  it('it has not one that came into the ledger with its register, whose tasks the bundle alone names', () => {
    const l = taking(live()), { decisions } = l.projection!.groups.main;
    const imported = { ...l, projection: { ...l.projection!, groups: { ...l.projection!.groups, main: { ...l.projection!.groups.main, decisions: { ...decisions, 'OD-K01': { ...decisions['OD-K01'], tasks: [] } } } } } };
    expect(onCommands(imported, one(l, 'OD-K01'))).toBe(true); // the event that asked it is there
    expect(onCommands({ ...imported, recent: { after: 41, events: [] } }, one(l, 'OD-K01'))).toBe(false);
  });

  it('it has not what a session alone asks', () => {
    const l = taking(withSessions(live(), session('Koine 0.4 A01/T01', asking('input'))));
    expect(onCommands(l, mine(l).find(t => !t.ask)!)).toBe(false);
  });
});

describe('what is behind one', () => {
  const detail = (l: BoardLive, ref: string, part = false) => detailOf(atlas, l, one(l, ref), part);
  const seq = (n: number) => ({ ledger: { seq: n } });

  it('of a stopped task: the rule and the record, each with its event; until when its own line says', () => {
    expect(detail(live(), `${K}/T03`).basis).toEqual([
      { label: '停下的规则', text: '停止条件第 1 条', source: seq(38) },
      { label: '停止记录', to: ['progress/history/krepi/2026-12-23-f00-t03-stop1.md'], source: seq(38) },
    ]);
    // What the last events do not have is said to be so.
    expect(detail(only(live(), 38), `${K}/T03`).basis.map(b => b.text)).toEqual(['没有读数', '没有读数']);
  });

  it('of a merge to approve: the phase, and the record of the batch once it is claimed', () => {
    expect(detail(live(), `${K}/T04`).basis).toEqual([
      { label: '阶段', text: '第 1 批 · 等你批准', source: seq(39) }, { label: '这一批的记录', text: '还没有提出' },
    ]);
    const record = 'progress/history/krepi/2026-12-24-f00-t04-batch1.md';
    const claimed: EventDraft = event('claim.propose', `${K}/T04`, { claim: 'checked', record, values: { criteria_checked: ['D1'] } });
    expect(detail(live({}, [claimed]), `${K}/T04`).basis[1]).toEqual({ label: '这一批的记录', to: [record], source: seq(42) });
  });

  it('of a question: the choices, the tasks that wait and the criteria it names; of a wait what it is on, and no choices', () => {
    expect(detail(live(), 'OD-K01')).toMatchObject({ options: ['四个', '一个'], basis: [{ label: '在等的任务', to: [`${K}/T02`], source: seq(35) }] });
    // The question is known by the bundle, and the choices by the event alone.
    expect(detail(only(live(), 36), 'OD-K01').options).toBeNull();
    const about = event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [`${B}/T01`], criteria: [`${B}/T01#D2`], asked_by: 'koine-1' });
    expect(detail(live({}, [about]), 'OD-D09').basis[1]).toEqual({ label: '点到的判据', text: `${B}/T01#D2`, source: seq(42) });
    const wait = detail(live(), `${K}/T01`);
    expect(wait).not.toHaveProperty('options');
    expect(wait.basis.map(b => [b.label, b.text])).toEqual([['在等什么', '板子的型号'], ['到什么为止', '负责人回答']]);
  });

  it('of a question about a stopped task also until when it stands still', () => {
    const named = event('decision.open', 'OD-K03', { question: '停下的怎么办？', options: ['续做'], tasks: [`${K}/T03`], criteria: [], asked_by: 'krepi-1' });
    expect(detail(live({}, [named]), 'OD-K03').basis.map(b => b.label)).toEqual(['在等的任务', '停下的规则', '到什么为止', '停止记录']);
  });

  it('has the pull requests with their commit, how large they are and their review, or why there is none', () => {
    const of = (more: object): GithubTopic => ({ ...github, pulls: github.pulls.map(p => (p.number === 1844 ? { ...p, ...more } : p)) } as GithubTopic);
    const { pulls } = detail(live({ topics: { github: of({ head: 'a1b2c3d4e', lines: [120, 8, 6] }) } }), `${K}/T04`);
    expect(pulls).toMatchObject([{ pull: { label: 'koine#1844', head: 'a1b2c3d4e', lines: [120, 8, 6], checks: { total: 9 } }, review: [{ text: '第 1 批 · 审查过了', from: seq(39) }] }]);
    expect(detail(live(), `${K}/T04`).pulls[0].pull).not.toHaveProperty('lines');
    expect(detail(live(), `${K}/T02`)).toMatchObject({ pulls: [], noPulls: '没找到对应的 PR' });
    expect(detail(live({ topics: {} }), `${K}/T04`)).toMatchObject({ pulls: [], noPulls: 'PR 与 CI 还没有接上' });
  });

  it('has what must hold before the next step of a task to approve or to settle, as its page has it; not where the page holds a part', () => {
    const { conditions, of } = detail(live(), `${K}/T03`);
    expect(of).toBe(`${K}/T03`);
    // That it is stopped is said already.
    const all = taskBoard(atlas, live(), `${K}/T03`)!.next.conditions;
    expect(all.find(c => c.key === 'free')!.holds).toBe(false);
    expect(conditions).toEqual(all.filter(c => c.key !== 'free'));
    expect(detail(live(), `${K}/T04`).conditions).toEqual(taskBoard(atlas, live(), `${K}/T04`)!.next.conditions);
    const part = detail(live(), `${K}/T03`, true);
    expect(part).not.toHaveProperty('conditions');
    expect(part.of).toBe(`${K}/T03`);
    // An answer does not depend on them, nor does a click in the app.
    for (const ref of ['OD-K01', `${K}/T01`]) expect(detail(live(), ref)).not.toHaveProperty('of');
    const asks = withSessions(live(), session('Koine 0.4 A01/T01', asking('permission')));
    expect(detail(asks, `${B}/T01`)).not.toHaveProperty('of');
  });

  it('leads to the app where a session of the task is, or the one that leads its stage; else nowhere', () => {
    const l = withSessions(
      live(), session('Krepi 0.1', { link: 'session_01lead' }), session('Krepi 0.1 F00/T04', { link: 'session_01own' }), session('Krepi 0.1 F00/T03', { link: 'session_01busy' }),
      session('Krepi 0.1 F00/T03 证明', { ...asking('input'), link: 'session_01asks' }), session('repository-90', { ...asking('input'), link: null }),
    );
    const app = (ref: string) => one(l, ref).app?.href.split('/').at(-1);
    expect([`${K}/T01`, `${K}/T04`, `${K}/T03`, 'OD-U01'].map(app)).toEqual(['session_01lead', 'session_01own', 'session_01asks', undefined]);
    expect(mine(l).find(t => t.title === 'repository-90')).not.toHaveProperty('app');
  });

  it('has the question that a session asks, where the Mac passed it on', () => {
    const at = session('Koine 0.4 A01/T01', asking('input')), l = withSessions(live(), at);
    const read = { ...l, topics: { ...l.topics, sessions: { ...(l.topics.sessions as SessionsTopic), questions: [{ session: at.id, at: '2026-12-24T11:58:00Z', items: asks }] } } };
    const said = one(read, `${B}/T01`);
    expect(said.sessions[0].asks).toEqual(asks);
    // The question stands for the title, and where it is asked is said. One the ledger has keeps its own title.
    expect(said).toMatchObject({ asked: { text: asks[0].question, more: 1 }, why: `${said.title}；会话在 App 里问的` });
    expect(one(l, `${B}/T01`)).toMatchObject({ why: '等你回答问题' });
    expect(one(l, `${B}/T01`)).not.toHaveProperty('asked');
    expect(mine(read).filter(t => t.ask && t.asked)).toEqual([]);
  });
});

describe('a session of Antigravity that waits', () => {
  const T = `${B}/T01`;
  const theirs = (l: BoardLive, given: Partial<TaskReading>, ...sessions: SessionReading[]): BoardLive => ({ ...l, topics: { ...l.topics, sessions: {
    ...topic, accounts: topic.accounts.filter(a => a.read === 'ok'), sessions, questions: [], antigravity: [],
    tasks: { read: 'ok', readAt: null, account: 'Antigravity 1', left: 0, sessions: [{ project: 'koine', task: T, role: 'task', status: 'waiting', waitingFor: 'permission', since: '2026-12-24T11:49:00Z', ...given }] },
  } satisfies SessionsTopic } });
  const waits = (l: BoardLive, ...sessions: SessionReading[]) => theirs(l, {}, ...sessions);

  it('is a thing of its own, and the way there is to the front page of Antigravity, not to another session of the task', () => {
    const t = one(waits(live(), session('Koine 0.4 A01/T01'), session('Koine 0.4')), T);
    expect(t).toMatchObject({ need: 'approve', why: '等你批准一个操作', tasks: [T], app: { name: 'Koine 0.4 A01/T01', href: 'https://antigravity.google.com/', product: 'Antigravity' } });
  });

  it('one that reviews is a thing of its own too, but does not lead away from what the ledger has of the task', () => {
    expect(one(theirs(live(), { role: 'review' }, session('Koine 0.4 A01/T01')), T).app).toEqual({ name: 'Koine 0.4 A01/T01 审查', href: 'https://antigravity.google.com/', product: 'Antigravity' });
    const M = `${K}/T04`, given = { project: 'krepi' as const, task: M, role: 'review' as const };
    const t = one(theirs(live(), given, session('Krepi 0.1 F00/T04', { link: 'session_01own' })), M);
    expect(t).toMatchObject({ need: 'approve', app: { name: 'Krepi 0.1 F00/T04', href: 'https://claude.ai/code/session_01own' } });
    expect(t.ask).toBeDefined();
    expect(t.sessions).toMatchObject([{ app: 'Antigravity', waits: '等你批准一个操作' }]); // told of when it is opened
    // The one that does the task is where it is answered, wherever it runs.
    expect(one(theirs(live(), { ...given, role: 'task' }), M).app).toMatchObject({ product: 'Antigravity' });
  });

  it('beside one of Claude Code that waits over the same task is in the same thing, whose way is to that one', () => {
    const t = one(waits(live(), session('Koine 0.4 A01/T01', asking('permission', '2026-12-24T11:40:00Z'))), T);
    expect(t.sessions.map(s => s.app)).toEqual([undefined, 'Antigravity']);
    expect(t.app!.href).toMatch(/^https:\/\/claude\.ai\//);
    expect(t.app).not.toHaveProperty('product');
  });
});
