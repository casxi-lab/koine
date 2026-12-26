// The dots of a milestone's tasks (src/board/dots.ts; koine/0.4/A01/T00 D3) on the sample of tests/fixtures/board/sample.ts.

import { describe, expect, it } from 'vitest';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { dotsOf } from '../../src/board/dots.ts';
import { liveAtlas } from '../../src/board/live-atlas.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { core, event, live, open, phase, started } from '../fixtures/board/sample.ts';

const atlas = buildAtlas(core);
const K = 'krepi/0.1/F00', A = 'koine/0.4/A00', B = 'koine/0.4/A01';
const dot = (id: string, ...more: EventDraft[]) => dotsOf(atlas, live({}, more), [id])[0];

describe('the dot of a task', () => {
  it('in a batch has the phase and its place among the eight', () => {
    const at = (name: string) => dot(`${B}/T01`, phase(`${B}/T01`, 2, name));
    const opened = dot(`${B}/T00`, started(`${B}/T00`), open(`${B}/T00`, 1));
    const dots = [opened, ...PHASES.slice(1).map(at)];
    expect(dots.map(d => d.phase)).toEqual([...PHASES]);
    expect(dots.map(d => d.fill)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map(n => n / 8));
    // The owner's approval is asked for in the sixth; in the others the work goes on.
    expect(dots.map(d => d.state)).toEqual(['going', 'going', 'going', 'going', 'going', 'you', 'going', 'going']);
    expect(dots.map(d => d.text)).toEqual(['开了批', '实现中', '第 2 轮审查', '改正中', '核对中', '等你批准', '可以合并', '写记录']);
  });

  it('has its number, its title and the words of its row', () => {
    expect(dot(`${B}/T01`)).toEqual({ id: `${B}/T01`, short: 'T01', title: '推进卡', state: 'going', phase: 'review', fill: 3 / 8, text: '第 2 轮审查' });
    expect(dot(`${B}/T04`)).toMatchObject({ state: 'going', phase: 'opened', text: '开了批' }); // a single record: its start is pending
  });

  it('is the owner\'s where the row waits for the owner, not where the project\'s session goes on (DD-575)', () => {
    expect([`${K}/T01`, `${K}/T03`, `${A}/T01`, `${A}/T02`].map(id => dot(id))).toMatchObject([
      { state: 'you', text: '可以开第 1 批' }, { state: 'you', text: '停下了' }, { state: 'going', text: '可以关闭' }, { state: 'going', text: '可以开第 2 批' },
    ]);
    expect(dot(`${K}/T03`)).not.toHaveProperty('fill'); // stopped in a batch: not where it was
  });

  it('is held by a wait only while no batch goes on', () => {
    const waits = (task: string) => event('wait.set', task, { reason: 'prerequisite', criteria: [], on: `${B}/T01`, until: '关闭' });
    expect(dot(`${A}/T02`, waits(`${A}/T02`))).toMatchObject({ state: 'held', text: '等前提' });
    expect(dot(`${B}/T02`)).toMatchObject({ state: 'going', phase: 'implementing' }); // waits for CI
  });

  it('without a row is done, or planned, and says when it may start', () => {
    expect([`${A}/T00`, `${B}/T00`, `${B}/T03`].map(id => dot(id))).toMatchObject([
      { state: 'done', text: '已完成' }, { state: 'planned', text: '可以开工' }, { state: 'planned', text: '未开工' },
    ]);
  });

  it('is there for each task but a cancelled one, and as many are done as the milestone counts', () => {
    const plan = buildAtlas({ ...core, entities: core.entities.map(e => (e.id === `${B}/T03` ? { ...e, work: 'CANCELLED' } as typeof e : e)) });
    const m = (id: string) => liveAtlas(plan, live()).getAs(id, 'milestone')!;
    expect(dotsOf(plan, live(), m(B).tasks).map(d => d.short)).toEqual(['T00', 'T01', 'T02', 'T04']);
    for (const id of [K, A, B, 'kalyx/0.3/V00']) {
      const dots = dotsOf(plan, live(), m(id).tasks);
      expect([dots.filter(d => d.state === 'done').length, dots.length], id).toEqual([m(id).counts!.complete, m(id).counts!.total]);
    }
  });
});

describe('without the ledger the dots are the atlas\'s', () => {
  it('of a project that is not switched', () => {
    const blocked = buildAtlas({ ...core, entities: core.entities.map(e => (e.id === 'kosmo/0.1/F00/T01' ? { ...e, work: 'BLOCKED' } as typeof e : e)) });
    expect(dotsOf(blocked, live(), ['kosmo/0.1/F00/T00', 'kosmo/0.1/F00/T01'])).toEqual([
      { id: 'kosmo/0.1/F00/T00', short: 'T00', title: '窗口', state: 'going', text: '进行中' },
      { id: 'kosmo/0.1/F00/T01', short: 'T01', title: '触摸', state: 'held', text: '阻塞' },
    ]);
  });

  it('without a projection, and on a past day', () => {
    const words = [['done', '已完成'], ['going', '进行中'], ['planned', '未开工']];
    for (const l of [live({ projection: null }), null]) {
      expect(dotsOf(atlas, l, [`${K}/T00`, `${K}/T03`, `${K}/T02`]).map(d => [d.state, d.text])).toEqual(words);
    }
  });
});
