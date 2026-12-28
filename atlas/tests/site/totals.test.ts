// 合计 and 现在在做的 on the overview (src/board/totals.ts, src/board/now.ts; koine/0.4/A01/T03 D1, D2) on the samples of
// tests/fixtures/board/: the figures, the rows below them and the progress board are one count, and an event or a session that
// begins to ask changes all three together; what is claimed and not judged, by task; the total, the same from the little a
// phone begins with as from the whole; the steps of a batch, for how long, what comes next; and what is left out where the
// ledger, the last events or the sessions are not read.

import { describe, expect, it } from 'vitest';
import { boardFile } from '../../extractor/board-file.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import type { Core } from '../../shared/model.ts';
import { columnsOf, type Column } from '../../src/board/columns.ts';
import { liveAtlas } from '../../src/board/live-atlas.ts';
import { AFTER, nowOf, type NowRow } from '../../src/board/now.ts';
import { openPulls } from '../../src/board/pulls.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { todosOf } from '../../src/board/todo.ts';
import { cardCounts, countsNow, totalsOf } from '../../src/board/totals.ts';
import { buildAtlas, type Atlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { columnsCore, columnsLive } from '../fixtures/board/columns-sample.ts';
import { confirm, event, github, live as plain, NOW, open, phase, timeAt } from '../fixtures/board/sample.ts';
import { T, taskCore, taskLive } from '../fixtures/board/task-sample.ts';
import { session, topic } from '../fixtures/sessions/sample.ts';

const A = 'koine/0.4/A00', B = 'koine/0.4/A01';
const atlas = buildAtlas(columnsCore), taskAtlas = buildAtlas(taskCore);
/** The three places: 合计, the rows of 现在在做的, and the board. */
function read(live: BoardLive, of: Atlas = atlas) {
  const lanes = columnsOf(of, live, NOW), totals = totalsOf(of, live, lanes, true), now = nowOf(of, live, lanes);
  const cards = (c: Column) => lanes.flatMap(l => l.columns[c]);
  return { lanes, totals, now, cards };
}
/** 在做, 阻塞 and 待你决定 as 合计 has them, after the other places were found to have the same. */
function three(live: BoardLive): [number, number, number] {
  const { totals: t, now, cards } = read(live);
  expect(now.rows.map(r => r.card.task).sort()).toEqual([...cards('yours'), ...cards('active')].map(c => c.task).sort());
  expect([t.going, t.yours]).toEqual([now.rows.filter(r => !r.you).length, now.rows.filter(r => r.you).length]);
  expect([t.yours, t.blocked, t.start]).toEqual([cards('yours').length, cards('blocked').length, cards('start').length]);
  expect(t.held.reduce((n, [, k]) => n + k, 0)).toBe(t.blocked);
  expect(t.todos!.count).toBe(todosOf(atlas, live).mine.length);
  return [t.going + t.yours, t.blocked, t.todos!.count];
}
const rowOf = (live: BoardLive, task: string, of?: Atlas): NowRow | undefined => read(live, of).now.rows.find(r => r.card.task === task);
const placeOf = (live: BoardLive, task: string) => (['done', 'yours', 'blocked', 'active', 'start'] as const).find(c => read(live).cards(c).some(k => k.task === task));

describe('the three figures, the rows below them and the board', () => {
  const after = (...events: EventDraft[]) => columnsLive({}, events);

  it('are one count', () => {
    expect(three(columnsLive())).toEqual([12, 2, 6]);
    expect(read(columnsLive()).totals).toMatchObject({ going: 7, yours: 5, start: 2, blocked: 2, held: [['kosmo', 1], ['koine', 1]], findings: 1, unchecked: { count: 0 } });
  });

  it('a start that is claimed: one more in hand, one less that can begin', () => {
    const live = after(event('claim.propose', `${B}/T00`, { claim: 'start', record: 'progress/history/koine/2026-12-24-a01-t00-start.md', values: {} }));
    expect([three(live), read(live).totals.start, placeOf(live, `${B}/T00`)]).toEqual([[13, 2, 6], 1, 'active']);
  });

  it('a question that names a task: every page has it wait for the owner once its start is claimed, and none before', () => {
    const asks = (task: string, ...before: EventDraft[]) => {
      const pulls = [{ repo: 'casxi-lab/koine', number: 1, state: 'open' as const, branch: `docs/koine-0.4-${task.split('/').slice(-2).join('-').toLowerCase()}-start`, checks: { total: 9, running: 0, failed: [], failures: 0, cancelled: 0 } }];
      const question = { ...event('decision.open', 'OD-D90', { question: '用哪一种？', options: ['甲', '乙'], tasks: [task], criteria: [], asked_by: 'koine' }), project: 'koine' };
      const live = columnsLive({ topics: { github: { ...github, pulls } } }, [...before, question]), { mine, later } = todosOf(atlas, live);
      const has = (list: { id?: string }[]) => list.some(t => t.id === 'OD-D90');
      return { three: three(live), place: placeOf(live, task), row: rowOf(live, task), mine: has(mine), later: has(later), pull: openPulls(atlas, live).rows[0] };
    };
    const claimed = asks(`${B}/T03`), planned = asks(`${B}/T00`);
    expect(claimed).toMatchObject({ three: [12, 2, 7], place: 'yours', mine: true, later: false, row: { you: true, next: '等你回答 OD-D90', card: { waits: '你回答 OD-D90' } }, pull: { task: `${B}/T03`, whom: { who: 'you', text: '你回答 OD-D90' } } });
    expect(planned).toMatchObject({ three: [12, 2, 6], place: undefined, row: undefined, mine: false, later: true });
    // A start that was claimed and rejected is none.
    const record = 'progress/history/koine/2026-12-24-a01-t00-start.md', of = { claim: 'start', record, values: {} };
    const rejected = asks(`${B}/T00`, event('claim.propose', `${B}/T00`, of), event('claim.reject', `${B}/T00`, { ...of, reason: 'record-missing' }));
    expect(rejected).toMatchObject({ three: [12, 2, 6], place: undefined, mine: false, later: true, pull: { task: `${B}/T00`, whom: { who: 'session' } } });
  });

  it('a start that is claimed and waits for the owner without a question, or that he paused, is his too', () => {
    const wait = after(event('wait.set', `${B}/T03`, { reason: 'owner-decision', criteria: [], on: null, until: '负责人定' }));
    const pause = after(event('task.pause', `${B}/T03`, { decision: 'OD-D01', record: 'progress/history/koine/2026-12-24-a01-t03-decision.md' }));
    for (const live of [wait, pause]) expect([placeOf(live, `${B}/T03`), rowOf(live, `${B}/T03`)]).toMatchObject(['yours', { you: true, card: { phase: '等开工记录合并', waits: '你' } }]);
  });

  it('a batch is opened: the task was in hand already, and its row goes on to the first step', () => {
    const before = plain(), then = plain({}, [open(`${A}/T02`, 2)]);
    expect(rowOf(before, `${A}/T02`)).toMatchObject({ card: { phase: '可以开第 2 批' }, next: '开第 2 批：D2' });
    expect(rowOf(before, `${A}/T02`)).not.toHaveProperty('step');
    expect(rowOf(then, `${A}/T02`)).toMatchObject({ card: { phase: '开了批' }, step: 1, next: '开始写这一批' });
    expect(three(then)).toEqual(three(before));
  });

  it('a merge waits for the owner', () => {
    const live = after(phase(`${B}/T01`, 2, 'awaiting-owner'));
    expect([three(live), placeOf(live, `${B}/T01`)]).toEqual([[12, 2, 7], 'yours']);
    expect(rowOf(live, `${B}/T01`)).toMatchObject({ you: true, step: 6, next: '你批准后合并', href: `/decisions#${encodeURIComponent(`${B}/T01`)}`, card: { waits: '你' } });
  });

  it('a task stops: it waits for the owner and is not one of 阻塞', () => {
    const live = after(event('task.stop', `${B}/T01`, { rule: 5, record: 'progress/history/koine/2026-12-24-a01-t01-stop.md', until: '负责人决定' }));
    expect([three(live), placeOf(live, `${B}/T01`)]).toEqual([[12, 2, 7], 'yours']);
    expect(rowOf(live, `${B}/T01`)).toMatchObject({ you: true, next: '等到负责人决定' });
  });

  it('a close is confirmed: the task is in hand no more, and in both totals of what is done', () => {
    const live = after(confirm(`${A}/T01`, 'close', { result: 'PASS' })), done = (l: BoardLive) => [read(l).totals.current, read(l).totals.all!].map(c => c.counts.complete);
    expect([three(live), placeOf(live, `${A}/T01`)]).toEqual([[11, 2, 6], 'done']);
    expect([done(columnsLive()), done(live)]).toEqual([[3, 3], [4, 4]]);
  });

  it('a session begins to ask in the app: without any event its task waits for the owner', () => {
    const asks = (status: 'busy' | 'waiting') => columnsLive({
      topics: { ...columnsLive().topics, sessions: { ...topic, sessions: [session('Koine 0.4 A01/T01', status === 'busy' ? {} : { status, state: 'blocked', waitingFor: 'input', since: '2026-12-24T11:30:00Z' })] } },
    });
    expect([three(asks('busy')), placeOf(asks('busy'), `${B}/T01`)]).toEqual([[12, 2, 6], 'active']);
    expect([three(asks('waiting')), placeOf(asks('waiting'), `${B}/T01`)]).toEqual([[12, 2, 7], 'yours']);
    expect(rowOf(asks('waiting'), `${B}/T01`)).toMatchObject({ you: true, card: { waits: '你回答问题' } });
  });

  it('are of the bundle without the ledger, and what it cannot say is left out', () => {
    const { totals, now } = read({ ...columnsLive(), phase: 'off', projection: null, spec: null, recent: null, topics: {} });
    expect(totals).toMatchObject({ going: 8, yours: 1, blocked: 1, current: { counts: { complete: 2, total: 17 } } });
    for (const key of ['start', 'todos', 'unchecked', 'findings']) expect(totals).not.toHaveProperty(key);
    for (const r of now.rows) for (const key of ['step', 'since', 'next']) expect(r).not.toHaveProperty(key);
  });
});

describe('待你决定', () => {
  it('has since when the one that has waited longest does', () => {
    expect(read(columnsLive()).totals.todos).toEqual({ count: 6, since: todosOf(atlas, columnsLive()).mine[0].since });
  });
});

describe('等核对的完成', () => {
  const checked = (task: string, ...keys: string[]) => event('claim.propose', task, { claim: 'checked', record: `progress/history/koine/2026-12-24-${task.slice(-3).toLowerCase()}.md`, values: { criteria_checked: keys } });
  const close = (task: string) => event('claim.propose', task, { claim: 'close', record: `progress/history/koine/2026-12-24-${task.slice(-3).toLowerCase()}.md`, values: { result: 'PASS' } });
  const count = (...events: EventDraft[]) => read(columnsLive({}, events)).totals.unchecked;

  it('is counted by task: two criteria of one are one, a tick and a close of one are one, two tasks are two', () => {
    expect(count(checked(`${B}/T01`, 'D1', 'D2'))).toEqual({ count: 1 });
    expect(count(checked(`${B}/T01`, 'D2'), close(`${B}/T01`))).toEqual({ count: 1 });
    expect(count(checked(`${B}/T01`, 'D2'), close(`${A}/T01`))).toEqual({ count: 2 });
  });

  it('goes once it is judged', () => {
    expect(count(close(`${A}/T01`), confirm(`${A}/T01`, 'close', { result: 'PASS' }))).toEqual({ count: 0 });
  });

  it('has the ticks alone while the last events are not read, and says so', () => {
    expect(read(columnsLive({ recent: null }, [checked(`${B}/T01`, 'D2'), close(`${A}/T01`)])).totals.unchecked).toEqual({ count: 1, cut: true });
  });
});

describe('总计完成', () => {
  /** A version that is over, of which the file a phone begins with has nothing but the counts. */
  const over = { total: 7, complete: 7, inProgress: 0, blocked: 0, planned: 0 };
  const more = {
    ...columnsCore,
    entities: [...columnsCore.entities.map(e => (e.id === 'koine' ? { ...e, versions: ['koine@0.1', ...(e as unknown as { versions: string[] }).versions] } : e)), { ...columnsCore.entities.find(e => e.id === 'koine@0.4')!, id: 'koine@0.1', version: '0.1', counts: over, milestones: [] }],
  } as unknown as Core;
  const totalOf = (core: Core, whole: boolean) => {
    const of = buildAtlas(core), live = columnsLive();
    return totalsOf(of, live, columnsOf(of, live, NOW), whole).all;
  };

  it('is the same from the little a phone begins with as from the whole, a version that is not in it included', () => {
    const file = JSON.parse(JSON.stringify(boardFile(more))) as Core;
    expect(file.entities.some(e => e.id === 'koine@0.1')).toBe(false);
    expect(file.others).toEqual(over);
    expect(totalOf(file, false)!.counts).toEqual(totalOf(more, true)!.counts);
    expect(totalOf(more, true)!.counts).toMatchObject({ total: 25, complete: 10 });
  });

  it('is not told by a file made before it had the counts', () => {
    const { others: _, ...old } = boardFile(more);
    expect(totalOf(old, false)).toBeUndefined();
  });

  it('a bar has the numbers of the words beside it: what stopped waits for the owner and is not blocked', () => {
    const live = columnsLive(), at = liveAtlas(atlas, live), laneOf = (project: string) => read(live).lanes.find(l => l.project === project)!;
    const of = (version: string) => countsNow(at.getAs(version, 'version')!, laneOf(version.split('@')[0]))!;
    const krepi = laneOf('krepi').columns, counts = of('krepi@0.1');
    expect([counts.inProgress, counts.blocked]).toEqual([krepi.yours.length + krepi.active.length, 0]);
    expect(counts.complete + counts.inProgress + counts.blocked + counts.planned).toBe(counts.total);
    // What the project has in hand of an earlier version is no part of the bar of this one.
    expect([laneOf('kalyx').columns.active.map(c => c.task), of('kalyx@0.3').inProgress]).toEqual([['kalyx/0.2/F03/T01'], 0]);
  });
});

describe('the counts on the card of a project', () => {
  const said = (version: string, live: BoardLive, now = NOW) => {
    const lane = columnsOf(atlas, live, now).find(l => l.project === version.split('@')[0]), v = liveAtlas(atlas, live).getAs(version, 'version')!;
    return cardCounts(v, countsNow(v, lane)!, lane).map(([, word, n]) => `${word} ${n}`).join('，');
  };
  const idle = [confirm('koine/0.4/G00/T00', 'start'), event('finding.assign', 'DD-01', { assignees: [`${B}/T01`] })];

  it('are of its version, with what is in hand or blocked of another beside them', () => {
    expect(said('koine@0.4', columnsLive())).toBe('完成 1，在做 5，阻塞 1，可开工 2，还不能开工 0');
    expect(said('kalyx@0.3', columnsLive())).toBe('完成 1，在做 0，阻塞 0，可开工 0，还不能开工 0，别的版本在做 1');
    const held = event('wait.set', 'kalyx/0.2/F03/T01', { reason: 'prerequisite', criteria: [], on: `${B}/T01`, until: '关闭' });
    expect(said('kalyx@0.3', columnsLive({}, [held]))).toBe('完成 1，在做 0，阻塞 0，可开工 0，还不能开工 0，别的版本阻塞 1');
  });

  it('have a reserved row that waits for a finding, also where nothing else of the project is left', () => {
    expect(said('koine@0.4', columnsLive({}, idle))).toBe('完成 1，在做 5，阻塞 1，可开工 1，还不能开工 0，等发现 1');
    const left = [`${A}/T01`, `${A}/T02`, `${B}/T00`, `${B}/T01`, `${B}/T02`, `${B}/T03`, `${B}/T04`].map(id => confirm(id, 'close', { result: 'PASS' }));
    expect(said('koine@0.4', columnsLive({}, [...idle, ...left]), NOW + 2 * 86_400_000)).toBe('完成 8，在做 0，阻塞 0，可开工 0，还不能开工 0，等发现 1');
  });
});

describe('现在在做的', () => {
  const live = taskLive(), row = (n: number) => rowOf(live, T(n), taskAtlas)!;

  it('has the step of the batch and one sentence for each of what comes next', () => {
    expect(Object.keys(AFTER)).toEqual([...PHASES]);
    for (const [n, step] of [[1, 1], [2, 2], [0, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]) expect([row(n).step, row(n).next], T(n)).toEqual([step, AFTER[PHASES[step - 1]]]);
  });

  it('has for how long it stands there: from when the agents were sent out, not from when they answered', () => {
    expect(row(2).since).toBe(timeAt(live.recent!.events.findLast(e => e.subject === T(2) && e.type === 'batch.phase')!.seq));
    const back = taskLive({}, [event('batch.phase', T(0), { batch: 2, phase: 'review', round: 2, edge: 'back' })]);
    expect(rowOf(back, T(0), taskAtlas)!.since).toBe(row(0).since);
  });

  it('leaves the time out where the event is older than the last ones, and where only the answer is among them', () => {
    const cut = { ...live, recent: { after: live.recent!.events.length - 3, events: live.recent!.events.slice(-3) } };
    expect(read(cut, taskAtlas).now.rows.filter(r => r.since)).toEqual([]);
    expect(row(8)).not.toHaveProperty('since');
  });

  it('says until what a task stands still, and what the next step is where no batch goes on', () => {
    expect(row(12)).toMatchObject({ you: true, next: '等你让它继续' });
    expect(row(17).next).toBe('开第 2 批：D2');
    expect(row(15).next).toBe('等关闭记录生效');
    const closing = taskLive({}, [event('claim.propose', T(7), { claim: 'close', record: 'progress/history/koine/2026-12-24-x00-t07-close.md', values: { result: 'PASS' } })]);
    expect(rowOf(closing, T(7), taskAtlas)!.next).toBe('等关闭记录生效'); // though its batch goes on
    expect(row(11).next).toBe('写停止记录：第 1 批到了第 3 轮审查，超过上限 2 轮'); // though its batch goes on
    expect(rowOf(columnsLive(), `${B}/T02`)!.next).toBe('等到 CI 结果');
  });

  it('has its place in the queue, and the projects with nothing in hand apart, with how many can begin', () => {
    expect(row(2).queue).toBe(102);
    const closed = columnsLive({}, [confirm('kalyx/0.2/F03/T01', 'checked', { criteria_checked: ['D1'] }), confirm('kalyx/0.2/F03/T01', 'close', { result: 'PASS' })]);
    expect(read(closed).now.idle).toEqual([{ project: 'kalyx', start: 0 }]);
    expect(read(columnsLive()).now.idle).toEqual([]);
  });
});
