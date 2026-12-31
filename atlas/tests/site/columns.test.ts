// The progress board (src/board/columns.ts; koine/0.4/A01/T02 D1) on the samples of tests/fixtures/board: a task for each
// column, the first column that holds, one task led through all five by events, a project that is not switched, a server
// without a ledger, the turn of the day in Los Angeles, the order in a column, what of its budget a
// task has used, and which session works on it. The page itself is in e2e/progress-board.spec.ts.

import { describe, expect, it } from 'vitest';
import { validateEvent } from '../../shared/ledger/validate.ts';
import type { Core } from '../../shared/model.ts';
import { board, whomNow } from '../../src/board/board.ts';
import { budgetOf, budgetText } from '../../src/board/budget.ts';
import { COLUMNS, columnsOf, firstOf, type Card, type Column, type Lane } from '../../src/board/columns.ts';
import { sessionOn, sessionsOf, type SessionReading, type SessionsTopic } from '../../src/board/sessions.ts';
import { stagesOf, type BoardLive } from '../../src/board/steps.ts';
import { daysText, freeSince } from '../../src/board/waited.ts';
import { todosOf } from '../../src/board/todo.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { closing, closingPath, columnsCore, columnsLive, proposed, waiting } from '../fixtures/board/columns-sample.ts';
import { confirm, event, live, NOW, open, phase, spec, started, timeAt } from '../fixtures/board/sample.ts';
import { session, topic } from '../fixtures/sessions/sample.ts';

const atlas = buildAtlas(columnsCore);
const K = 'krepi/0.1/F00', A = 'koine/0.4/A00', B = 'koine/0.4/A01', U = 'kosmo/0.1/F00';

const lane = (project: string, l: BoardLive = columnsLive(), now = NOW, of = atlas): Lane => columnsOf(of, l, now).find(x => x.project === project)!;
const tasks = (x: Lane): Record<Column, string[]> => Object.fromEntries(COLUMNS.map(c => [c, x.columns[c].map(k => k.number)])) as Record<Column, string[]>;
/** Every place a task has on the board. */
const placesOf = (id: string, l: BoardLive, now = NOW, of = atlas): [Column, Card][] =>
  columnsOf(of, l, now).flatMap(x => COLUMNS.flatMap(c => x.columns[c].filter(k => k.task === id).map((k): [Column, Card] => [c, k])));
const columnOf = (id: string, ...more: EventDraft[]) => placesOf(id, columnsLive({}, more)).map(([c]) => c);

it('the events of the sample have the form the server takes', () => {
  expect(columnsLive().recent!.events.flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
});

describe('for how many days what can begin could have (koine/0.4/A02/T01, case 62)', () => {
  const DAY = 86_400_000, FREE = `${B}/T00`, room = Date.parse(timeAt(7)); // the last of koine's that was closed
  const days = (l: BoardLive, n: number, task = FREE, of = atlas) => daysText(freeSince(of, l, task), room + n * DAY);
  const launcher = (more: object) => columnsLive({ topics: { commands: { open: true, waiting: 0, recent: [] }, launcher: { answers: true, sessions: [], paused: [], ...more } } } as Partial<BoardLive>);

  it('counts whole days from when there was room for it, or the last of what it needs was closed, and says so on its card', () => {
    expect([0, 0.99, 1, 3.5, 40].map(n => days(columnsLive(), n))).toEqual([undefined, undefined, '等了 1 天', '等了 3 天', '等了 40 天']);
    const at = (id: string, l: BoardLive) => placesOf(id, l, room + 3 * DAY).map(([c, card]) => [c, card.days]);
    expect([at(FREE, columnsLive()), at(`${A}/T01`, columnsLive())]).toEqual([[['start', '等了 3 天']], [['active', undefined]]]);
    // Another one that is closed later makes the room it has.
    const later = columnsLive({}, [confirm(`${B}/T04`, 'close', { result: 'PASS' })]), closed = Date.parse(later.recent!.events.at(-1)!.at as string);
    expect([closed + DAY - 1, closed + DAY].map(t => daysText(freeSince(atlas, later, FREE), t))).toEqual([undefined, '等了 1 天']);
    // What was closed of another project made none.
    expect(freeSince(atlas, columnsLive(), FREE)!.at).toBe(timeAt(7));
    // But where it is one of what it needs.
    const needs = buildAtlas({ ...columnsCore, entities: columnsCore.entities.map(e => (e.id === FREE ? { ...e, deps: [`${K}/T04`] } : e)) } as unknown as Core);
    const other = columnsLive({}, [confirm(`${K}/T04`, 'checked', { criteria_checked: ['D1'] }), confirm(`${K}/T04`, 'close', { result: 'PASS' })]), last = other.recent!.events.at(-1)!.at;
    expect([needs, atlas].map(a => freeSince(a, other, FREE)!.at)).toEqual([last, timeAt(7)]);
  });

  it('says nothing of one that waits, that is asked about or was told to pause, or that has a session', () => {
    expect(days(columnsLive({}, [waiting(FREE, 'koine#1842')]), 5)).toBeUndefined();
    expect(days(columnsLive({}, [event('wait.set', FREE, { reason: 'merge', criteria: [], on: 'koine#1842', until: '合并' })]), 5)).toBeUndefined();
    expect(days(columnsLive({}, [event('decision.open', 'OD-D77', { question: '先做哪一半？', options: ['甲'], tasks: [FREE], criteria: [], asked_by: 'x' })]), 5)).toBeUndefined();
    expect(days(columnsLive(), 5, `${A}/T02`)).toBeUndefined();
    expect(days(launcher({}), 5)).toBe('等了 5 天');
    expect(days(launcher({ paused: [FREE] }), 5)).toBeUndefined();
    expect(days(launcher({ sessions: [{ session: '0a1b2c3d', task: FREE, account: 1, status: 'stopped' }] }), 5)).toBeUndefined();
    expect(days(columnsLive({ topics: { sessions: { ...topic, sessions: [session('Koine 0.4 A01/T00')] } } } as Partial<BoardLive>), 5)).toBeUndefined();
    // One that reviews is none of its own, and the line on it says so.
    const reviewed = columnsLive({ topics: { sessions: { ...topic, accounts: topic.accounts.filter(x => x.read === 'ok'), sessions: [session('Koine 0.4 A01/T00 审查 第 1 轮')] } } } as Partial<BoardLive>);
    expect([days(reviewed, 5), sessionOn(sessionsOf(atlas, reviewed), FREE)]).toEqual(['等了 5 天', { kind: 'none', more: 0 }]);
  });

  it('says at least how many where the page does not hold when that was', () => {
    // The page begins with event 12, and the bundle has no closing record of the one before.
    const l = columnsLive(), part = { ...l, recent: { after: 11, events: l.recent!.events.slice(11) } }, first = Date.parse(timeAt(12));
    expect(freeSince(atlas, part, FREE)).toEqual({ at: timeAt(12), ledger: true, atLeast: true });
    expect([DAY - 1, 2 * DAY].map(n => daysText(freeSince(atlas, part, FREE), first + n))).toEqual([undefined, '等了至少 2 天']);
    // With that record it is known.
    const whole = buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, closing(`${A}/T00`, timeAt(7), closingPath(`${A}/T00`))] } as unknown as Core);
    expect(freeSince(whole, part, FREE)).toEqual({ at: timeAt(7), ledger: true });
  });
});

describe('the columns', () => {
  it('have each a task, by project in the order of the project keys', () => {
    expect(columnsOf(atlas, columnsLive(), NOW).map(x => [x.project, x.stage, x.switched])).toEqual([
      ['krepi', '0.1', true], ['kosmo', '0.1', false], ['kalyx', '0.3', true], ['koine', '0.4', true],
    ]);
    expect(tasks(lane('koine'))).toEqual({
      start: ['G00/T00', 'A01/T00'], active: ['A01/T02', 'A00/T01', 'A01/T01', 'A01/T03', 'A01/T04'], yours: [], blocked: ['A00/T02'], done: ['A00/T00'],
    });
    expect(tasks(lane('krepi'))).toEqual({ start: [], active: [], yours: ['F00/T01', 'F00/T02', 'F00/T03', 'F00/T04'], blocked: [], done: ['F00/T00'] });
    expect(tasks(lane('kalyx'))).toEqual({ start: [], active: ['0.2/F03/T01'], yours: [], blocked: [], done: ['V00/T00'] }); // one of an earlier stage
  });

  it('take a task in progress from the overview\'s row: its batch, phase, pull requests and whom it waits for', () => {
    expect(lane('koine').columns.active[0]).toMatchObject({
      task: `${B}/T02`, title: '手机底栏', batch: 1, phase: '实现中', pulls: [{ label: 'koine#1842', ci: { state: 'failed', text: 'CI 没过：build 等 2 项' } }], waits: 'koine#1842',
    });
    expect(lane('koine').columns.blocked[0]).toMatchObject({ batch: 1, batches: 3, phase: '等前提', waits: 'A01/T01', on: `${B}/T01` });
    expect(lane('koine').columns.done[0]).toEqual({ task: `${A}/T00`, number: 'A00/T00', title: '实时通道', closedAt: timeAt(7) });
  });

  it('a task for which a batch can be opened, or that can be closed, is in progress and waits for the project\'s session', () => {
    const active = Object.fromEntries(lane('koine', live()).columns.active.map(k => [k.number, [k.phase, k.waits]]));
    expect(active).toMatchObject({ 'A00/T01': ['可以关闭', '项目会话'], 'A00/T02': ['可以开第 2 批', '项目会话'] });
  });

  it('a task whose start record is not merged is in progress and says so', () => {
    expect(placesOf(`${B}/T03`, columnsLive())).toMatchObject([['active', { phase: '等开工记录合并', waits: '会话', session: { kind: 'unread' } }]]);
    expect(placesOf(`${B}/T03`, columnsLive())[0][1]).not.toHaveProperty('unread');
  });

  it('a task that an open question names in the bundle alone cannot begin: the event that opened it need not name it', () => {
    const question = { ...columnsCore.entities.find(e => e.kind === 'owner-decision')!, id: 'OD-D09', number: 'OD-D09', project: 'koine', tasks: [`${B}/T00`] };
    const named = buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, question] } as unknown as Core);
    const asked = columnsLive({}, [event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [], criteria: [], asked_by: 'koine-1' })]);
    expect(tasks(lane('koine', asked)).start).toEqual(['G00/T00', 'A01/T00']);
    expect(tasks(lane('koine', asked, NOW, named)).start).toEqual(['G00/T00']);
  });

  it('a task that two would take stands in the first', () => {
    // Stopped or paused it reads BLOCKED as well, and an open decision may name one that waits for another task.
    expect(live().projection!.groups.main.tasks[`${K}/T03`].work).toBe('BLOCKED');
    expect(columnOf(`${K}/T03`)).toEqual(['yours']);
    expect(columnOf(`${B}/T01`, event('task.pause', `${B}/T01`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' }))).toEqual(['yours']);
    const asked = event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [`${A}/T02`], criteria: [], asked_by: 'koine-1' });
    expect(columnOf(`${A}/T02`, asked)).toEqual(['yours']);
    // Closed, though its merge waited for the owner until then.
    expect(columnOf(`${K}/T04`, confirm(`${K}/T04`, 'checked', { criteria_checked: ['D1'] }), confirm(`${K}/T04`, 'close', { result: 'PASS' }))).toEqual(['done']);
  });

  it('a task the plan of the bundle does not have yet is there by its events', () => {
    const id = 'koine/0.4/A09/T00';
    expect(columnOf(id, proposed(id))).toEqual(['active']);
    expect(columnOf(id, started(id), waiting(id, `${B}/T01`))).toEqual(['blocked']);
  });

  it('one task goes through all five by its events, and stands in one at a time', () => {
    const id = `${B}/T00`;
    const steps: [EventDraft[], Column, string | undefined][] = [
      [[], 'start', undefined],
      [[proposed(id)], 'active', '等开工记录合并'],
      [[started(id), open(id, 1), phase(id, 1, 'review', 1)], 'active', '第 1 轮审查'],
      [[phase(id, 1, 'awaiting-owner')], 'yours', '等你批准'],
      [[phase(id, 1, 'fixing')], 'active', '改正中'],
      [[waiting(id, `${B}/T01`)], 'blocked', '改正中'],
      [[event('wait.clear', id, { reason: 'prerequisite' }), confirm(id, 'checked', { criteria_checked: ['D1'] }), confirm(id, 'close', { result: 'PASS' })], 'done', undefined],
    ];
    steps.forEach(([, column, says], i) => {
      const at = placesOf(id, columnsLive({}, steps.slice(0, i + 1).flatMap(([events]) => events)));
      expect(at.map(([c, k]) => [c, k.phase]), `step ${i}`).toEqual([[column, says]]);
    });
  });
});

describe('what of its budget a task has used', () => {
  // The cell of every plan in the sample says `M；≤5 个 PR`.
  const budgets = (l: BoardLive, of = atlas) => Object.fromEntries(COLUMNS.flatMap(c => lane('koine', l, NOW, of).columns[c].map(k => [k.number, k.budget])));
  const recorded = (id: string, more: object, of = columnsCore) =>
    buildAtlas({ ...of, entities: of.entities.map(e => (e.kind === 'record' && e.id === id ? { ...e, ...more } : e)) } as Core);

  it('is by the last record that says it; of one that has not begun what there is; of one that is done nothing', () => {
    const l = columnsLive(), of = recorded('progress/history/koine/2026-12-23-a01-t01-batch1.md', { budgetUsed: 2 });
    expect(budgets(l, of)).toMatchObject({ 'A01/T01': 'PR 2/≤5', 'A01/T02': 'PR 0/≤5', 'A01/T00': '≤5 PR', 'A00/T00': undefined });
    // A batch record that does not say it: how much is used is not known.
    expect(budgets(l)['A01/T01']).toBe('≤5 PR');
  });

  it('is in batches where the plan counts them, and is left out where neither the plan nor a record has a figure', () => {
    const id = `${B}/T01`;
    const cell = (raw: string, used?: number) => {
      const of = recorded('progress/history/koine/2026-12-23-a01-t01-batch1.md', used === undefined ? {} : { budgetUsed: used });
      const plan = buildAtlas({ ...of.core, entities: of.core.entities.map(e => (e.id === id ? { ...e, budget: { raw } } : e)) } as Core);
      const b = budgetOf(stagesOf(plan, live()).find(s => s.project === 'koine')!, id);
      return b && budgetText(b);
    };
    expect([cell('M，≤4 批；评审级 2', 1), cell('S，1 个批次', 1), cell('M，≤4 个 `atlas/` 的 PR；评审级 2', 1), cell('M，≤4 PR；完整门 ≤2 次', 3), cell('', 3), cell('')])
      .toEqual(['批 1/≤4', '批 1/≤1', 'PR 1/≤4', 'PR 3/≤4', 'PR 3', undefined]);
  });
});

describe('the tasks that are on no column', () => {
  it('are counted: those that have not begun and cannot yet, and of them those that wait for an answer', () => {
    expect(lane('koine', live()).later).toEqual({ count: 1, asked: 0, versions: ['koine@0.4'] });
    const asked = event('decision.open', 'OD-D09', { question: '时间线怎么排？', options: ['按天'], tasks: [`${B}/T00`, `${B}/T03`], criteria: [], asked_by: 'koine-1' });
    expect(placesOf(`${B}/T00`, live({}, [asked]))).toEqual([]);
    expect(lane('koine', live({}, [asked])).later).toEqual({ count: 2, asked: 2, versions: ['koine@0.4'] });
  });

  it('leave out a reserved row that has begun and has nothing to do', () => {
    const id = 'koine/0.4/G00/T00';
    const idle = live({}, [started(id), event('finding.assign', 'DD-01', { assignees: [`${B}/T01`] })]);
    expect([placesOf(id, idle), lane('koine', idle).later!.count, lane('koine', idle).idle]).toEqual([[], 1, [id]]);
    expect(lane('koine', live())).not.toHaveProperty('idle');
  });

  it('leave out one that is cancelled', () => {
    const core = { ...columnsCore, entities: columnsCore.entities.map(e => (e.id === `${B}/T03` ? { ...e, work: 'CANCELLED' } : e)) } as Core;
    expect(lane('koine', live(), NOW, buildAtlas(core)).later!.count).toBe(0);
  });

  it('a project with nothing on the board and nothing left has no lane', () => {
    const core = { ...columnsCore, entities: columnsCore.entities.filter(e => !e.id.startsWith('kosmo/')) } as Core;
    expect(columnsOf(buildAtlas(core), columnsLive(), NOW).map(x => x.project)).toEqual(['krepi', 'kalyx', 'koine']);
  });
});

describe('等你', () => {
  it('has the tasks of the list of 待你决定, and one the owner has paused himself, which is not on it', () => {
    const pause = event('task.pause', `${B}/T01`, { decision: 'OD-D02', record: 'progress/history/koine/2026-12-24-pause.md' });
    // The ledger has no task of the last one, and the bundle has.
    const inBundle = event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [], criteria: [], asked_by: 'koine-1' });
    const known = buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, { ...columnsCore.entities.find(e => e.id === 'OD-K01')!, id: 'OD-D09', number: 'OD-D09', project: 'koine', tasks: [`${B}/T02`] }] } as Core);
    for (const [of, l] of [[atlas, columnsLive()], [atlas, columnsLive({}, [pause])], [known, columnsLive({}, [inBundle])]] as const) {
      const listed = new Set(todosOf(of, l).mine.flatMap(t => t.tasks));
      const shown = columnsOf(of, l, NOW).flatMap(x => x.columns.yours.map(k => k.task));
      expect(shown.filter(id => !listed.has(id))).toEqual(l.projection!.groups.main.tasks[`${B}/T01`].paused ? [`${B}/T01`] : []);
      expect([...listed].filter(id => !shown.includes(id))).toEqual([]);
      // The row on the overview, and with it the card's words and the dot, say the same.
      const rows = [...board(of, l).projects.values()].flatMap(p => p.rows ?? []);
      expect(rows.filter(r => whomNow(r).you).map(r => r.task).sort()).toEqual(shown.filter(id => rows.some(r => r.task === id)).sort());
    }
  });

  it('has a task that a session asks about, also of a project that is not switched', () => {
    const asked = (name: string) => { const l = columnsLive(); return { ...l, topics: { ...l.topics, sessions: { ...topic, sessions: [session(name, { status: 'waiting', state: 'blocked', waitingFor: 'permission' })] } } }; };
    expect(placesOf(`${A}/T02`, asked('Koine 0.4 A00/T02'))).toMatchObject([['yours', { waits: '你批准一个操作', session: { kind: 'own' } }]]);
    expect(placesOf(`${U}/T02`, asked('Kosmo 0.1 F00/T02'))).toMatchObject([['yours', { waits: '你批准一个操作' }]]);
  });
});

describe('without the ledger', () => {
  it('a project that is not switched has what the bundle says, and not what could begin', () => {
    const kosmo = lane('kosmo');
    expect(tasks(kosmo)).toEqual({ start: [], active: ['F00/T02'], yours: ['F00/T00'], blocked: ['F00/T03'], done: ['F00/T05'] });
    expect(kosmo.columns.yours[0]).toMatchObject({ waits: '你回答 OD-U01' });
    expect(kosmo.columns.active[0]).not.toHaveProperty('phase');
    expect(kosmo).not.toHaveProperty('later');
  });

  it('without a projection every project is so, and those that are switched are known to be', () => {
    const l = columnsLive({ projection: null, recent: null });
    expect(tasks(lane('koine', l))).toEqual({ start: [], active: ['A00/T01', 'A00/T02', 'A01/T01', 'A01/T02'], yours: [], blocked: [], done: [] });
    expect(lane('koine', l)).toMatchObject({ switched: true, stage: '0.4' });
    expect(columnsOf(atlas, l, NOW).filter(x => x.later)).toEqual([]);
  });
});

describe('done today', () => {
  /** The bundle with the closing record of koine's A00/T00, merged at `t`. */
  const recorded = (t: string, id = closingPath(`${A}/T00`)) => buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, closing(`${A}/T00`, t, id)] } as unknown as Core);
  const doneAt = (now: string, of = atlas) => placesOf(`${A}/T00`, columnsLive(), Date.parse(now), of).map(([, k]) => k.closedAt);

  it('is until midnight in Los Angeles, in winter and in summer', () => {
    // Closed by the event of 2:07 on 24 December.
    expect(['2026-12-24T12:00:00Z', '2026-12-25T07:59:59Z', '2026-12-25T08:00:00Z'].map(t => doneAt(t))).toEqual([[timeAt(7)], [timeAt(7)], []]);
    const summer = recorded('2026-07-10T07:30:00Z');
    expect(['2026-07-10T06:59:59Z', '2026-07-10T07:00:00Z', '2026-07-11T06:59:59Z', '2026-07-11T07:00:00Z'].map(t => doneAt(t, summer).length)).toEqual([0, 1, 1, 0]);
  });

  it('goes by the merge of the closing record, and by the event while the bundle does not have that record', () => {
    expect(doneAt('2026-12-24T12:00:00Z', recorded('2026-12-24T09:59:00Z'))).toEqual(['2026-12-24T09:59:00Z']);
    // Closed a second time: the record the bundle has is of the first.
    expect(doneAt('2026-12-24T12:00:00Z', recorded('2026-12-20T09:59:00Z', 'progress/history/koine/2026-12-20-a00-t00-close.md'))).toEqual([timeAt(7)]);
    // Neither: when it was closed is not known.
    expect(placesOf(`${A}/T00`, columnsLive({ recent: null }))).toEqual([]);
  });
});

describe('the order in a column', () => {
  it('of those that wait for the owner is by how long, whatever they wait for', () => {
    // T01 waits since event 9, T02's question is event 35, T03 stopped at 38, T04's approval is asked for at 39.
    expect(lane('krepi').columns.yours.map(k => k.number)).toEqual(['F00/T01', 'F00/T02', 'F00/T03', 'F00/T04']);
    const later = event('wait.set', `${K}/T01`, { reason: 'owner-decision', criteria: [], on: '板子的型号', until: '负责人回答' });
    expect(lane('krepi', columnsLive({}, [later])).columns.yours.map(k => k.number)).toEqual(['F00/T02', 'F00/T03', 'F00/T04', 'F00/T01']);
  });

  it('of those in progress has the failed checks first, else the queue\'s', () => {
    expect(lane('koine').columns.active.map(k => [k.number, !!k.pulls?.some(p => p.ci.state === 'failed')])).toEqual([
      ['A01/T02', true], ['A00/T01', false], ['A01/T01', false], ['A01/T03', false], ['A01/T04', false],
    ]);
    expect(lane('koine', columnsLive({ topics: {} })).columns.active.map(k => k.number)).toEqual(['A00/T01', 'A01/T01', 'A01/T02', 'A01/T03', 'A01/T04']);
  });

  it('of those that are done has the last first', () => {
    const more = ['T01', 'T02'].flatMap(t => [confirm(`${K}/${t}`, 'checked', { criteria_checked: ['D1', 'D2'] }), confirm(`${K}/${t}`, 'close', { result: 'PASS' })]);
    expect(lane('krepi', columnsLive({}, more)).columns.done.map(k => k.number)).toEqual(['F00/T02', 'F00/T01', 'F00/T00']);
  });
});

it('of many in one place draws the first: two of more than three in the table, on a phone one of more than two that can begin', () => {
  const first = (column: Column, phone: boolean) => [1, 2, 3, 4, 9].map(n => firstOf(column, n, phone));
  expect([first('start', false), first('done', false)]).toEqual([[1, 2, 3, 2, 2], [1, 2, 3, 2, 2]]);
  expect([first('start', true), first('active', true)]).toEqual([[1, 2, 1, 1, 1], [1, 2, 3, 4, 9]]);
});

describe('the session that works on a task', () => {
  const read: SessionsTopic = { ...topic, accounts: topic.accounts.filter(a => a.read === 'ok') };
  const withTopic = (t: SessionsTopic | undefined): BoardLive => { const l = live(); return { ...l, topics: { ...l.topics, ...(t ? { sessions: t } : {}) } }; };
  const on = (task: string, t?: SessionsTopic) => sessionOn(sessionsOf(atlas, withTopic(t)), task);
  const idle: Partial<SessionReading> = { status: 'idle', state: 'done' };

  it('is the one whose name has the task, with its account, what it does and where it opens', () => {
    expect(on(`${B}/T01`, read)).toEqual({ kind: 'own', session: { name: 'Koine 0.4 A01/T01', account: 'Claude Code 1', status: '忙', href: expect.stringMatching(/^https:\/\/claude\.ai\/code\/session_/) }, more: 0 });
    // Of several the one at work, and how many more there are.
    const several = { ...read, sessions: [session('Koine 0.4 A01/T01', idle), session('Koine 0.4 A01/T01 审查', { account: '账号 2' }), session('Koine 0.4 A01/T01 数据', idle)] };
    // One that reviews is not at it, busy or not.
    expect(on(`${B}/T01`, several)).toMatchObject({ kind: 'own', session: { name: 'Koine 0.4 A01/T01', account: 'Claude Code 1', status: '空闲' }, more: 1 });
    const busy = { ...several, sessions: [...several.sessions, session('Koine 0.4 A01/T01 再审', { account: '账号 2' })] };
    expect(on(`${B}/T01`, busy)).toMatchObject({ kind: 'own', session: { name: 'Koine 0.4 A01/T01 再审', status: '忙' }, more: 2 });
  });

  it('says for how long, on the card, until the Mac falls silent', () => {
    const l = withTopic({ ...read, accounts: read.accounts.map(a => ({ ...a, short: a.name === '账号 1' ? 'alpha' : null })) });
    expect(placesOf(`${B}/T01`, l)).toMatchObject([['active', { session: { session: { account: 'Claude Code 1 · alpha', status: '忙 1 小时' } } }]]);
    const silent: SessionsTopic = { ...read, state: 'silent', last: '2026-12-24T11:45:00Z' };
    expect(placesOf(`${B}/T01`, withTopic(silent))).toMatchObject([['active', { session: { session: { account: 'Claude Code 1', status: '忙 45 分钟' } } }]]);
  });

  it('is none where all were read, and then the one that leads the stage is named', () => {
    expect(on(`${A}/T01`, read)).toMatchObject({ kind: 'none', session: { name: 'Koine 0.4', account: 'Claude Code 1', status: '空闲' }, more: 0 });
    expect(on('koine/0.3/A05/T00', read)).toEqual({ kind: 'none', more: 0 }); // that one leads another stage
    expect(on(`${K}/T01`, read)).toEqual({ kind: 'none', more: 0 });
  });

  it('is not known without a reading, or while an account that may have it was not read', () => {
    expect([on(`${B}/T01`), on(`${B}/T01`, { state: 'unknown' }), on(`${A}/T01`, topic)]).toEqual(Array(3).fill({ kind: 'unread', more: 0 }));
    expect(on(`${B}/T01`, topic).kind).toBe('own'); // found in one that was
  });

  it('is as of the last report once the Mac no longer reports', () => {
    const silent: SessionsTopic = { ...read, state: 'silent', last: '2026-12-24T11:45:00Z' };
    expect([on(`${B}/T01`, silent), on(`${A}/T01`, silent)]).toMatchObject([{ kind: 'own', last: '2026-12-24T11:45:00Z' }, { kind: 'none', last: '2026-12-24T11:45:00Z' }]);
  });

  it('is on the card of a task in hand; of one that can begin only where there is one, and never of one that is done', () => {
    const l = withTopic({ ...read, sessions: [...read.sessions, session('Koine 0.4 A01/T00')] });
    const said = (c: Column) => Object.fromEntries(lane('koine', l).columns[c].map(k => [k.number, k.session?.kind]));
    expect(said('start')).toEqual({ 'G00/T00': undefined, 'A01/T00': 'own' });
    expect(said('active')).toMatchObject({ 'A00/T01': 'none', 'A00/T02': 'own' });
    expect(said('done')).toEqual({ 'A00/T00': undefined }); // a session has its name
    expect(placesOf(`${U}/T00`, l)).toMatchObject([['yours', { session: { kind: 'own' } }]]);
  });
});
