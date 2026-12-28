// The road of a task on its page (src/board/route.ts; koine/0.4/A01/T03 D5): its start, its batches and its close, with where
// it is, on the task sample of tests/fixtures/board/ and on tasks made here whose records are of other kinds: closed ones, old
// ones without a plan of their batches, one whose batches were joined, one that stopped and went on, one with a single record,
// and a past day. What no record tells of is said to be so.

import { describe, expect, it } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { routeOf, type Route } from '../../src/board/route.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { confirm, event } from '../fixtures/board/sample.ts';
import { T, taskCore, taskLive } from '../fixtures/board/task-sample.ts';

const Y = 'koine/0.4/Y00/T00';
/** A task of its own beside those of the sample, with these records, the oldest first: `[kind, batch, what else]`. */
function made(work: string, records: [kind: string, batch?: number, more?: Record<string, unknown>][], more: Record<string, unknown> = {}) {
  const pathOf = (i: number) => `progress/history/koine/2026-12-1${i}-y00-t00-${records[i][0]}.md`;
  const like = taskCore.entities.find(e => e.id === T(13))!;
  return buildAtlas({
    ...taskCore,
    entities: [
      ...taskCore.entities, { ...like, id: Y, milestone: 'koine/0.4/Y00', criteria: [], records: records.map((_, i) => pathOf(i)), work, ...more },
      ...records.map(([recordKind, batch, o], i) => ({
        id: pathOf(i), path: pathOf(i), kind: 'record', project: 'koine', dir: 'koine', title: recordKind, recordKind, task: Y, tasks: [Y], checked: [], progress: {}, closes: recordKind === 'close' || recordKind === 'single',
        fromFrontMatter: true, day: `2026-12-1${i}`, addedAt: `2026-12-1${i}T09:00:00Z`, ...(batch === undefined ? {} : { batch }), ...o,
      })),
    ],
  } as unknown as Core);
}
const said = (r: Route | undefined) => r?.stops.map(s => [s.name, s.state, ...(s.day ? [s.day.slice(5)] : []), ...(s.note ? [s.note] : [])].join(' '));
const sample = buildAtlas(taskCore);
const live = (n: number, ...events: EventDraft[]) => said(routeOf(sample, taskLive({}, events), T(n)));

describe('a task in progress', () => {
  it('is at the batch in flight, with its phase; those behind it have their records, those ahead are of the plan', () => {
    const route = routeOf(sample, taskLive(), T(0))!;
    expect(said(route)).toEqual(['开工 done', '批 1 done', '批 2 now 第 2 轮审查', '批 3 ahead', '批 4 ahead', '关闭 ahead']);
    expect(route.stops.map(s => s.record?.split('-').at(-1))).toEqual(['start.md', 'batch1.md', undefined, undefined, undefined, undefined]);
    expect(route.note).toBeUndefined();
  });

  it('is at the batch that comes next, at its close, or at its start', () => {
    expect(live(17)).toEqual(['开工 done', '批 1 done 停下过', '批 2 now 可以开第 2 批', '批 3 ahead', '关闭 ahead']); // it stopped, and went on
    expect(live(15)).toEqual(['开工 done', '批 1 done', '关闭 now 等关闭记录合并']);
    expect(routeOf(sample, taskLive(), T(15))!.note).toBeUndefined(); // that no plan was written matters no more
    expect(live(14)).toEqual(['开工 now 等开工记录合并', '关闭 ahead']);
    expect(routeOf(sample, taskLive(), T(14))!.note).toBe('分几批写在开工记录里，合并了才读得到');
  });

  const closes = (n: number) => event('claim.propose', T(n), { claim: 'close', record: `progress/history/koine/2026-12-24-x00-t0${n}-close.md`, values: { result: 'PASS' } });
  it('is at its last batch until the closing record is merged, though its close is claimed: what that batch does goes on', () => {
    expect(live(7, closes(7))).toEqual(['开工 done', '批 1 now 写记录', '关闭 ahead 等关闭记录合并']);
    // No record wrote how many batches there are, but this one is the last.
    expect([routeOf(sample, taskLive(), T(7))!.note, routeOf(sample, taskLive({}, [closes(7)]), T(7))!.note]).toEqual(['记录没有写分几批，后面还有几批不知道', undefined]);
    // Of the batches after it the record may tell that they were joined: they are not said to be still to come.
    expect(live(0, closes(0))).toEqual(['开工 done', '批 1 done', '批 2 now 第 2 轮审查', '批 3 unread', '批 4 unread', '关闭 ahead 等关闭记录合并']);
  });

  it('is over once the close is confirmed; of a last batch whose record the bundle does not have yet it says that this is not read', () => {
    expect(live(7, closes(7), confirm(T(7), 'checked', { criteria_checked: ['D1'] }), confirm(T(7), 'close', { result: 'PASS' }))).toEqual(['开工 done', '批 1 unread', '关闭 done 关闭记录没有读到']);
  });

  it('stands still where it does, with the reason', () => {
    expect(live(12)).toEqual(['开工 done', '批 1 held 已暂停', '关闭 ahead']);
    expect(live(13)).toEqual(['开工 done', '批 1 held 等前提', '关闭 ahead']);
    // A batch in flight too: the reason, not the phase it was in.
    expect(live(2, event('wait.set', T(2), { reason: 'prerequisite', criteria: ['D1'], on: 'kosmo/0.1/F00/T01', until: '对方合并' }))).toEqual(['开工 done', '批 1 held 等前提', '关闭 ahead']);
    const stop = event('task.stop', T(2), { rule: 5, record: 'progress/history/koine/2026-12-24-x00-t02-stop.md', until: '负责人决定' });
    expect(live(2, stop)).toEqual(['开工 done', '批 1 held 停下了', '关闭 ahead']);
  });

  it('says that nobody wrote how many batches there are, and of one record that it is one', () => {
    expect(routeOf(sample, taskLive(), T(1))!.note).toBe('记录没有写分几批，后面还有几批不知道');
    const single = routeOf(sample, taskLive(), T(18))!;
    expect([said(single), single.note]).toEqual([['开工 done 随这一份记录合并', '批 1 now 核对中', '关闭 ahead'], '这个任务只有一批、一份记录']);
  });

  it('moves with an event', () => {
    expect(live(6)).toEqual(['开工 done', '批 1 now 可以合并', '关闭 ahead']);
    expect(live(6, event('batch.phase', T(6), { batch: 1, phase: 'recording' }))).toEqual(['开工 done', '批 1 now 写记录', '关闭 ahead']);
  });

  it('has none before it has begun', () => {
    expect(routeOf(sample, taskLive(), 'koine/0.4/G00/T00')).toBeUndefined();
    expect(routeOf(sample, taskLive(), 'koine/0.4/Z99/T99')).toBeUndefined();
  });
});

/** Without the ledger: a project that is not switched, or a past day. */
const over = (...of: Parameters<typeof made>) => routeOf(made(...of), null, Y);

describe('by the records alone', () => {
  it('a closed task has all behind it', () => {
    const route = over('COMPLETE', [['start', undefined, { batchPlan: { 1: [], 2: [] } }], ['batch', 1], ['close', 2]])!;
    expect([said(route), route.note]).toEqual([['开工 done 12-10', '批 1 done 12-11', '批 2 done 12-12', '关闭 done 12-12'], undefined]);
    expect(said(over('COMPLETE', [['single', 1]]))).toEqual(['开工 done 12-10', '批 1 done 12-10', '关闭 done 12-10']);
  });

  it('a batch of the plan that was joined to the next has no record, and is not said to be done', () => {
    expect(said(over('COMPLETE', [['start', undefined, { batchPlan: { 1: [], 2: [] } }], ['close', 2]]))).toEqual(['开工 done 12-10', '批 1 none', '批 2 done 12-11', '关闭 done 12-11']);
  });

  it('one that stopped and went on has both batches; a decision in the middle of one does not end it', () => {
    expect(said(over('COMPLETE', [['start'], ['stop', 1], ['batch', 2], ['decision', 2], ['close', 3]]))).toEqual(['开工 done 12-10', '批 1 done 12-11 停下过', '批 2 done 12-12', '批 3 done 12-14', '关闭 done 12-14']);
  });

  it('what is not read is said to be so', () => {
    const old = over('COMPLETE', [], { started: '2026-10-01', closed: '2026-10-03' })!;
    expect([said(old), old.note]).toEqual([['开工 done 10-01', '关闭 done 10-03'], '没有读到各批的记录']);
    expect(said(over('IN PROGRESS', [['batch', 3]], { criteria: [`${Y}#D1`] }))).toEqual(['开工 unread', '批 1 unread', '批 2 unread', '批 3 done 12-10', '批 4 now', '关闭 ahead']);
    expect(said(over('COMPLETE', [['start'], ['batch', 1]]))).toEqual(['开工 done 12-10', '批 1 done 12-11', '关闭 done 关闭记录没有读到']);
  });

  it('one that is cancelled ends there, one that is blocked stands where it is', () => {
    expect(said(over('CANCELLED', [['start']], { cancelled: { day: '2026-12-12' } }))).toEqual(['开工 done 12-10', '取消 done 12-12']);
    expect(said(over('BLOCKED', [['start'], ['batch', 1]], { criteria: [`${Y}#D1`] }))).toEqual(['开工 done 12-10', '批 1 done 12-11', '批 2 held 阻塞', '关闭 ahead']);
  });

  it('is the same with a channel that has no ledger', () => {
    const atlas = made('IN PROGRESS', [['start'], ['batch', 1]], { criteria: [`${Y}#D1`] }), none: BoardLive = { ...taskLive(), phase: 'off', projection: null, spec: null, recent: null, topics: {} };
    expect(routeOf(atlas, none, Y)).toEqual(routeOf(atlas, null, Y));
  });
});
