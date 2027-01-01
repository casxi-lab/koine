// One task as its page shows it (src/board/task.ts; koine/0.4/A01/T01 D1, D2), on the sample of
// tests/fixtures/board/task-sample.ts: the strip of a batch and its six node states, the rounds and their limit, the states of
// the criteria and the reason of a rejection, the criteria of a batch, the notices, the next step in words with its conditions,
// the source of each part, when the page stays as the bundle has it, and the figures of the criteria section with the ledger's
// states laid over them (src/views/task/model.ts).

import { describe, expect, it } from 'vitest';
import type { StepKind } from '../../shared/ledger/next.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import type { Core } from '../../shared/model.ts';
import { board, type Source } from '../../src/board/board.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { firstSentence, taskBoard, type CriterionLive, type Progress, type TaskBoard } from '../../src/board/task.ts';
import { buildAtlas, type Atlas } from '../../src/data/atlas.ts';
import { event, github, spec, timeAt } from '../fixtures/board/sample.ts';
import { confirmed, OUTSIDE, T, taskCore, taskGithub, taskLive } from '../fixtures/board/task-sample.ts';
import { session, topic } from '../fixtures/sessions/sample.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';

const atlas = buildAtlas(taskCore);
const live = taskLive();
const boardOf = (id: string, l: BoardLive = live, of: Atlas = atlas): TaskBoard => {
  const b = taskBoard(of, l, id);
  expect(b, id).toBeDefined();
  return b!;
};
const progressOf = (id: string, l?: BoardLive): Progress => boardOf(id, l).progress!;
const nodes = (p: Progress) => p.nodes.map(n => `${n.phase} ${n.state}`);
/** The same with only the events from the first one that `from` accepts. */
const cut = (l: BoardLive, from: (type: string, subject: string) => boolean): BoardLive => {
  const { events } = l.recent!;
  const i = events.findIndex(e => from(e.type, e.subject));
  return { ...l, recent: { after: events[i - 1].seq, events: events.slice(i) } };
};

it('the events of the sample have the form the server takes', () => {
  expect(live.recent!.events.flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
});

describe('进度', () => {
  it('has the batch, its phase, whom it waits for and the 8 nodes of the strip with their times', () => {
    const p = progressOf(T(0));
    expect([p.title, p.state, p.whom]).toEqual(['第 2 批，共 4 批', '第 2 轮审查', { you: false, waits: '审查代理', on: undefined }]);
    expect(nodes(p)).toEqual(['opened done', 'implementing done', 'review now', 'fixing ahead', 'verifying ahead', 'awaiting-owner ahead', 'ready ahead', 'recording ahead']);
    const last = (name: string) => live.recent!.events.findLast(e => e.subject === T(0) && e.payload.phase === name)!;
    // The review is at its second round; of the fixing and the check of the first the time stays, and says so.
    expect(p.nodes[2]).toMatchObject({ name: '审查', at: timeAt(last('review').seq) });
    expect(p.nodes[3]).toEqual({ phase: 'fixing', name: '改正', state: 'ahead', at: timeAt(last('fixing').seq), round: 1 });
    expect(p.nodes[4]).toMatchObject({ round: 1 });
    expect(p.nodes[5]).toEqual({ phase: 'awaiting-owner', name: '等你批准', state: 'ahead' });
  });

  it('has each phase as the one the batch is at', () => {
    const at = (n: number) => progressOf(T(n)).nodes.find(x => x.state === 'now')?.phase;
    expect([1, 2, 0, 3, 4, 5, 6, 7].map(at)).toEqual([...PHASES]);
    expect([1, 2, 0, 3, 4, 5, 6, 7].map(n => progressOf(T(n)).state)).toEqual(['开了批', '实现中', '第 2 轮审查', '改正中', '核对中', '等你批准', '可以合并', '写记录']);
  });

  it('tells a phase the batch did not go through from one the events do not reach back to', () => {
    expect(nodes(progressOf(T(4)))[3]).toBe('fixing skipped');
    const later = cut(live, (type, subject) => type === 'batch.phase' && subject === T(4));
    expect(nodes(progressOf(T(4), later)).slice(0, 5)).toEqual(['opened unknown', 'implementing done', 'review done', 'fixing unknown', 'verifying now']);
    const none = progressOf(T(4), { ...live, recent: null });
    expect(nodes(none).slice(0, 5)).toEqual(['opened unknown', 'implementing unknown', 'review unknown', 'fixing unknown', 'verifying now']);
    expect(none.nodes.some(n => n.at)).toBe(false);
  });

  it('marks the two phases a task without code does not have, by its budget in batches', () => {
    const p = progressOf(T(8));
    expect(p.nodes.filter(n => n.state === 'absent').map(n => n.name)).toEqual(['实现', '写记录']);
    expect(p.absent).toBe('这个任务只改文档，没有“实现”、“写记录”这两步');
    expect(progressOf(T(7)).absent).toBeUndefined();
  });

  it('writes the round and its limit, or that none is written, and whether the reviewers are at it', () => {
    expect(progressOf(T(0)).review).toBe('第 2 轮 / 至多 3 轮，审查在跑');
    expect(progressOf(T(8)).review).toBe('第 1 轮 / 没有写上限，审查已交回');
    expect(progressOf(T(18)).review).toBe('第 1 轮 / 没有写上限，核对已交回');
    expect(progressOf(T(2)).review).toBe('还没有审查 / 没有写上限');
    expect(progressOf(T(11)).review).toBe('第 3 轮 / 至多 2 轮');
  });

  it('says beside the phase that the review is past its limit, on the overview too, until it is over', () => {
    const phase = (...more: EventDraft[]) => {
      const l = taskLive({}, more);
      const { phase: text, at } = board(atlas, l).projects.get('koine')!.rows!.find(r => r.task === T(11))!;
      expect(progressOf(T(11), l).state).toBe(text);
      return [text, at];
    };
    const to = (name: string) => event('batch.phase', T(11), { batch: 1, phase: name });
    expect(phase()).toEqual(['第 3 轮审查，超过上限', 'review']);
    expect(phase(to('fixing'))).toEqual(['改正中，超过上限', 'fixing']);
    expect(phase(to('fixing'), to('ready'))).toEqual(['可以合并', 'ready']);
    expect(progressOf(T(0)).state).toBe('第 2 轮审查');
  });

  it('waits for the session once the reviewers or the verifiers have answered', () => {
    expect([T(0), T(8), T(18)].map(id => progressOf(id).whom!.waits)).toEqual(['审查代理', '会话', '会话']);
    expect(boardOf(T(8)).next.text).toBe('等第 1 批做完：第 1 轮审查，在等会话');
  });

  it('waits for the project\'s session where the next batch can be opened or the task closed, as on the overview (DD-575)', () => {
    expect(['koine/0.4/A00/T01', T(17)].map(id => [boardOf(id).next.text.slice(0, 4), progressOf(id).whom])).toEqual([
      ['可以关闭', { you: false, waits: '项目会话', on: undefined }], ['开第 2', { you: false, waits: '项目会话', on: undefined }],
    ]);
  });

  it('has no strip without a batch going on, and says where the last one ended', () => {
    const said = (id: string) => [progressOf(id).title, progressOf(id).state, progressOf(id).nodes.length];
    expect(said(T(9))).toEqual(['第 1 批', '第 1 批的记录已合并', 0]);
    expect(said(T(12))).toEqual(['第 1 批', '已暂停，停在第 1 批的“实现”', 0]);
    expect(said('krepi/0.1/F00/T03')).toEqual(['第 1 批', '停下了，第 1 批的记录已合并', 0]);
    expect(said(T(13))).toEqual(['还没有开批', '已经开工，还没有开批', 0]);
    expect(said(T(14))).toEqual(['还没有开批', '开工记录等合并', 0]);
    expect(said(T(19))).toEqual(['还没有开批', '单份记录已提出', 0]);
    expect(said(OUTSIDE)).toEqual(['还没有开批', '还没有开工', 0]);
  });

  it('has the pull requests of the row with their checks, or why there is none', () => {
    expect(progressOf(T(0)).pulls!.list.map(l => [l.label, l.ci.text])).toEqual([['koine#1850', 'CI 没过：vitest']]);
    expect(progressOf(T(1)).pulls).toMatchObject({ list: [], none: '没找到对应的 PR' });
    expect(progressOf(T(0), { ...live, topics: {} }).pulls).toEqual({ list: [], none: 'PR 与 CI 还没有接上' });
    expect(progressOf(T(0), { ...live, topics: { github: { state: 'unusable' } } }).pulls).toEqual({ list: [], none: 'PR 与 CI 现在读不到' });
  });

  it('names, where there is none, the open pull requests of its project that belong to no task (DD-608)', () => {
    const K = 'krepi/0.1/F00', loose = (l: BoardLive, id: string) => (progressOf(id, l).pulls as { loose?: { label: string }[] }).loose?.map(p => p.label);
    // koine#1846 names no task, koine#1847 one the ledger does not hold; krepi#12 is a component's, and says nothing.
    expect(loose(live, T(1))).toEqual(['koine#1846']);
    expect(loose(live, `${K}/T02`)).toEqual(['koine#1847', 'krepi#12']);
    // Beside one that is its own there is nothing to look for.
    expect(progressOf(T(0)).pulls).not.toHaveProperty('loose');
    // One of a task without a row on the overview belongs to that task.
    const start = { repo: 'casxi-lab/koine', number: 1851, state: 'draft' as const, branch: 'docs/koine-0.4-x00-t14-start', checks: github.pulls[0].checks };
    const more = taskLive({ topics: { github: { ...taskGithub, pulls: [...taskGithub.pulls, start] } } });
    expect(board(atlas, more).projects.get('koine')!.rest.map(p => p.label)).toEqual(['koine#1846', 'koine#1851']);
    expect(loose(more, T(1))).toEqual(['koine#1846']);
    // Nor is one that a session of another task opened. Then none is left, and nothing is said.
    const opened = (...pulls: string[]) => taskLive({ topics: { github: taskGithub, sessions: { ...topic, sessions: [session('Krepi 0.1 F00/T04', { pulls })] } } });
    expect(loose(opened('krepi#12'), `${K}/T02`)).toEqual(['koine#1847']);
    expect(progressOf(`${K}/T02`, opened('krepi#12', 'koine#1847')).pulls).toEqual({ list: [], none: '没找到对应的 PR' });
  });

  it('has the notices of the batch somebody has not answered', () => {
    const sent = live.recent!.events.find(e => e.type === 'notice.send' && e.payload.about === 'koine#1843')!;
    expect(progressOf(T(0)).notices).toEqual([{ about: 'koine#1843', acked: 2, of: 3, source: { ledger: { seq: sent.seq } } }]);
    // Those of the batch before are not this one's.
    const next = taskLive({}, [event('batch.open', T(0), { batch: 3, criteria: [] })]);
    expect(progressOf(T(0), next).notices).toEqual([]);
    expect(progressOf(T(0)).noticesCut).toBeUndefined();
  });

  it('koine/0.4/A02/T02, case 36: counts nothing of what the sessions of the tasks sent one another and received', () => {
    const own = event('notice.send', T(0), { to: ['kalyx'], about: 'koine#1843', kind: 'criterion' }), seq = live.projection!.seq + 1;
    const with_ = taskLive({}, [own, Object.assign(event('notice.ack', 'kalyx', { notice: seq, from: 'kalyx', summary: '任务会话读到了，不算项目的答复' }), { actor: { session: 'task', label: 'Kalyx 0.3 F06/T01' } })]);
    expect(with_.projection!.groups.main.notices[seq].acked).toEqual(['kalyx']);
    expect(progressOf(T(0), with_).notices).toEqual(progressOf(T(0)).notices);
  });

  it('has the notices on its open pull requests also without the event, and says that others may be missing', () => {
    const l = taskLive({}, [event('notice.send', T(0), { to: ['krepi'], about: 'koine#1850', kind: 'shared-page' })]);
    const { notices, noticesCut } = progressOf(T(0), { ...l, recent: null });
    expect(notices).toEqual([{ about: 'koine#1850', acked: 0, of: 1, source: { ledger: { seq: l.projection!.seq } } }]);
    expect(noticesCut).toBe(true);
    expect(progressOf(T(9), { ...l, recent: null }).noticesCut).toBeUndefined(); // no batch in flight
  });
});

describe('the criteria', () => {
  it('have the state the ledger holds, and a rejection its reason', () => {
    const { states } = boardOf(T(0));
    expect(Object.values(states).map(s => s.state)).toEqual(['checked', 'rejected', 'pending', 'open', 'open', 'open']);
    const rejected = live.recent!.events.find(e => e.type === 'claim.reject' && e.subject === T(0))!;
    expect(states.D2).toEqual({ state: 'rejected', seq: rejected.seq, at: rejected.at, record: rejected.payload.record, reason: '记录中 D2 未勾' });
    // Without the last events the state is there and the reason is not.
    const { D2 } = boardOf(T(0), { ...live, recent: null }).states;
    expect(D2.state).toBe('rejected');
    expect(D2.reason).toBeUndefined();
  });

  it('keep an effective one whatever is claimed of it later', () => {
    const again = taskLive({}, [event('claim.reject', T(0), { claim: 'checked', record: 'progress/history/koine/2026-12-24-x00-t00-batch2.md', values: { criteria_checked: ['D1'] }, reason: '重复' })]);
    expect(boardOf(T(0), again).states.D1.state).toBe('checked');
  });

  it('take a claim another task\'s record makes', () => {
    const other = taskLive({}, [event('claim.reject', T(1), { claim: 'checked', record: 'progress/history/koine/2026-12-24-x00-t01-batch1.md', values: { criteria_others: [`${T(0)}#D4`] }, reason: '没有这一条' })]);
    expect(boardOf(T(0), other).states.D4).toMatchObject({ state: 'rejected', reason: '没有这一条' });
  });

  it('of a batch are those planned for it, with what the batch before left', () => {
    const { criteria } = progressOf(T(0));
    expect(criteria.title).toBe('本批判据');
    expect(criteria.list.map(c => [c.key, c.first, c.state, c.carried])).toEqual([
      ['D2', '驳回写原因', 'rejected', 'joined'], ['D3', '判据三态', 'pending', undefined], ['D4', '来一条事件就更新', 'open', undefined],
    ]);
    // Without a batch in flight they are the next one's; a stop moved them on.
    const next = progressOf(T(17)).criteria;
    expect([next.title, next.list.map(c => [c.key, c.carried])]).toEqual(['第 2 批的判据', [['D2', 'moved']]]);
  });

  it('of a batch no record plans are those left, and it says so', () => {
    const { criteria } = progressOf(T(9));
    expect([criteria.list.map(c => c.key), criteria.note]).toEqual([['D2'], '记录没有写这一批勾哪几条，下面是还没勾的']);
    expect(progressOf(OUTSIDE).criteria).toMatchObject({ list: [], note: '1 条判据分到哪几批，由开工记录写' });
    expect(progressOf(T(15)).criteria).toMatchObject({ list: [], note: '1 条判据都已生效' });
  });

  it('of a task with a single record are all of them: it has one batch', () => {
    const { title, criteria } = progressOf(T(18));
    expect([title, criteria.title, criteria.list.map(c => c.key), criteria.note]).toEqual(['第 1 批', '本批判据', ['D1', 'D2'], undefined]);
    expect(progressOf(T(18), { ...live, recent: null }).criteria.list.map(c => c.key)).toEqual(['D1', 'D2']);
    // Also before the batch is opened, where the last events name the record.
    const before = progressOf(T(19)).criteria;
    expect([before.title, before.list.map(c => c.key), before.note]).toEqual(['第 1 批的判据', ['D1', 'D2'], undefined]);
    expect(progressOf(T(19), { ...live, recent: null }).criteria.list).toEqual([]);
  });

  it('say what the batch was opened with where that is not what the records plan', () => {
    const opened = (id: string, batch: number, ...criteria: string[]) => progressOf(id, taskLive({}, [event('batch.open', id, { batch, criteria })])).criteria;
    const said = ({ list, note }: Progress['criteria']) => [list.map(c => c.key), note];
    expect(said(opened(T(17), 2, 'D2'))).toEqual([['D2'], undefined]);
    expect(said(opened(T(17), 2, 'D2', 'D3'))).toEqual([['D2'], '开批时写的是 D2、D3']);
    expect(said(opened(T(17), 2, 'D3'))).toEqual([['D2'], '开批时写的是 D3']);
    expect(said(opened(T(9), 2))).toEqual([['D2'], '记录没有写这一批勾哪几条，下面是还没勾的；开批时写的是不勾判据']);
  });

  it('are cut to the first sentence outside parentheses and code', () => {
    expect(firstSentence('阶段条有 8 个节点（开批；实现）。每个都有时刻。')).toBe('阶段条有 8 个节点（开批；实现）');
    expect(firstSentence('写 `a；b`；再写')).toBe('写 `a；b`');
    expect(firstSentence('一行<br>两行')).toBe('一行');
    expect(firstSentence('没有句号')).toBe('没有句号');
  });
});

describe('a record that is merged and not in the bundle yet', () => {
  const opened = (id: string, batch: number, ...criteria: string[]) => event('batch.open', id, { batch, criteria });
  const line = (b: TaskBoard, key: string) => b.next.conditions.find(c => c.key === key)!.text;

  it('the start record: the criteria are those the batch was opened with, and no limit is said to be missing', () => {
    const l = taskLive({}, [confirmed(T(14), 'start', 'start'), opened(T(14), 1, 'D1')]);
    const b = boardOf(T(14), l), { criteria, review } = b.progress!;
    expect([criteria.list.map(c => c.key), criteria.note, criteria.source]).toEqual([['D1'], '照开批时写的：开工记录已合并，这里的数据里还没有', { ledger: { seq: l.projection!.seq } }]);
    expect([review, line(b, 'rounds')]).toEqual(['还没有审查 / 上限还没有读到', '第 1 批的审查，上限还没有读到']);
    // Without the opening either, there is nothing to list.
    expect(progressOf(T(14), { ...l, recent: null }).criteria).toMatchObject({ list: [], note: '开工记录已合并，这里的数据里还没有' });
  });

  it('that of the batch before: what it used and ticked is not counted, and the plan may have changed', () => {
    const l = taskLive({}, [confirmed(T(0), 'checked', 'batch2', { criteria_checked: ['D3'] }), opened(T(0), 3, 'D4', 'D5')]);
    const b = boardOf(T(0), l), late = '第 2 批的记录已合并，这里的数据里还没有';
    expect([b.progress!.criteria.list.map(c => c.key), b.progress!.criteria.note]).toEqual([['D4', 'D5'], `照开批时写的：${late}`]);
    expect(line(b, 'budget')).toBe('预算有余：≤4 个 atlas/ 的 PR，用了 1（没有算第 2 批的记录，这里的数据里还没有）');
    expect(line(b, 'checks')).toBe('没有连续两批不勾判据（没有算第 2 批的记录）');
    expect(line(b, 'record')).toBe('第 3 批还没有做完');
    expect(progressOf(T(0), { ...l, recent: null }).criteria).toMatchObject({ list: [{ key: 'D5' }], note: `${late}，勾哪几条可能有变` });
  });

  it('those of several batches before: every one that is not counted is named', () => {
    const l = taskLive({}, [
      confirmed(T(0), 'checked', 'batch2', { criteria_checked: ['D3'] }), opened(T(0), 3, 'D4', 'D5'), confirmed(T(0), 'checked', 'batch3', { criteria_checked: ['D4'] }), opened(T(0), 4, 'D5', 'D6'),
    ]);
    const b = boardOf(T(0), l);
    expect([b.progress!.criteria.list.map(c => c.key), b.progress!.criteria.note]).toEqual([['D5', 'D6'], '照开批时写的：第 2、3 批的记录已合并，这里的数据里还没有']);
    expect(line(b, 'budget')).toBe('预算有余：≤4 个 atlas/ 的 PR，用了 1（没有算第 2、3 批的记录，这里的数据里还没有）');
    expect(line(b, 'checks')).toBe('没有连续两批不勾判据（没有算第 2、3 批的记录）');
  });

  it('that of the batch before, confirmed only once this one was opened: this one is not over', () => {
    const l = taskLive({}, [opened(T(0), 3, 'D4', 'D5'), confirmed(T(0), 'checked', 'batch2', { criteria_checked: ['D3'] })]);
    const b = boardOf(T(0), l);
    expect([b.progress!.title, b.progress!.state, b.progress!.whom!.waits, b.progress!.nodes.length]).toEqual(['第 3 批，共 4 批', '开了批', '会话', 8]);
    expect([b.next.text, line(b, 'record')]).toEqual(['等第 3 批做完：开了批，在等会话', '第 3 批还没有做完']);
    expect(line(b, 'budget')).toContain('没有算第 2 批的记录');
    // A stop or a close names no batch: one the bundle has, or one confirmed before the opening, is not this one's.
    const after = taskLive({}, [opened(T(17), 2, 'D2'), confirmed(T(17), 'checked', 'stop', { criteria_checked: ['D1'] })]);
    expect(progressOf(T(17), after).state).toBe('开了批');
    const before = taskLive({}, [confirmed(T(0), 'checked', 'stop', { criteria_checked: ['D3'] }), opened(T(0), 3, 'D4')]);
    expect(progressOf(T(0), before).state).toBe('开了批');
  });

  it('a single record that is in the bundle and not confirmed yet waits for the ledger, not for its batch to be opened', () => {
    const record = confirmed(T(18), 'checked', 'single').payload.record as string;
    const merged = { ...taskCore.entities.find(e => e.kind === 'record')!, id: record, path: record, recordKind: 'single', task: T(18), tasks: [T(18)], batch: 1, checked: ['D1', 'D2'], batchPlan: undefined, addedAt: '2026-12-24T09:00:00Z' };
    const of = buildAtlas({ ...taskCore, entities: [...taskCore.entities, merged] } as unknown as Core);
    const { progress: p, next } = boardOf(T(18), live, of);
    expect([p!.title, p!.state, p!.criteria.title, p!.criteria.list.map(c => c.key)]).toEqual(['第 1 批', '第 1 批的记录已合并', '第 1 批的判据', ['D1', 'D2']]);
    expect([next.text, next.why]).toEqual(['等台账确认：开工', '台账还没有确认：开工']);
  });

  it('a start that is rejected once the batch of a single record was opened is not a batch that is merged', () => {
    const b = boardOf(T(18), taskLive({}, [event('claim.reject', T(18), { claim: 'start', record: confirmed(T(18), 'start', 'single').payload.record, values: {}, reason: 'PR 没有合并就关了' })]));
    expect(b.progress!.state).toBe('开工被驳回');
  });

  it('is named in the text for the session, which counts the budget without it', () => {
    const of = buildAtlas({ ...taskCore, entities: taskCore.entities.map(e => ('reviewLimits' in e && (e as unknown as { task: string }).task === T(0) ? { ...e, reviewLimits: { 3: 2 } } : e)) } as unknown as Core);
    const l = taskLive({}, [confirmed(T(0), 'checked', 'batch2', { criteria_checked: ['D3'] }), opened(T(0), 3, 'D4', 'D5'), event('batch.phase', T(0), { batch: 3, phase: 'review', round: 3 })]);
    const { next } = boardOf(T(0), l, of);
    expect(next.kind).toBe('write-stop');
    expect(next.brief).toContain('- 第 2 批的记录已合并，写这段话时还没有读到：去 koine 的 main 上读，上面的剩余预算没有算它写的。\n');
    expect(boardOf(T(17)).next.brief).not.toContain('还没有读到');
  });

  it('that of the batch itself: the batch is over, and nobody is waited for', () => {
    const b = boardOf(T(0), taskLive({}, [confirmed(T(0), 'checked', 'batch2', { criteria_checked: ['D3'] })])), { progress: p, next } = b;
    expect([p!.title, p!.state, p!.nodes, p!.whom, p!.notices]).toEqual(['第 2 批，共 4 批', '第 2 批的记录已合并，等数据更新', [], undefined, []]);
    const late = '第 2 批的记录已合并，这里的数据里还没有';
    expect([next.kind, next.text, next.why]).toEqual(['in-flight', `等数据更新：${late}`, late]);
    expect(line(b, 'budget')).toContain('用了 1（没有算第 2 批的记录');
    // So it is where the record ticks nothing, and where it stops or closes the task.
    for (const [kind, name, values] of [['unchecked', 'batch2', { criteria_unchecked: 1 }], ['checked', 'stop', { criteria_checked: ['D3'] }], ['checked', 'close', { criteria_checked: ['D3'] }]] as const) {
      expect(progressOf(T(0), taskLive({}, [confirmed(T(0), kind, name, values)])).state, name).toBe('第 2 批的记录已合并，等数据更新');
    }
    // A decision record that ticks a criterion does not end the batch.
    const during = taskLive({}, [confirmed(T(0), 'checked', 'decision', { criteria_checked: ['D3'] })]);
    expect(progressOf(T(0), during).state).toBe('第 2 轮审查');
  });
});

describe('下一步', () => {
  /** Each kind of step, on a task of the two samples: what can be done, the sentence, and why nothing can. */
  const STEPS: [kind: StepKind, id: string, action: string | null, text: string, why?: string][] = [
    ['complete', 'koine/0.4/A00/T00', null, '已关闭，没有下一步'],
    ['cancelled', T(16), null, '已取消，没有下一步'],
    ['close-pending', T(15), null, '等关闭记录生效'],
    ['answer', 'krepi/0.1/F00/T02', null, '等你回答 OD-K01', '等你回答 OD-K01'],
    ['resume', T(12), null, '已暂停，等你恢复', '已暂停，等你恢复'],
    ['unblock', T(13), null, '在等前提（kosmo/0.1/F00/T01），直到对方合并', '在等前提（kosmo/0.1/F00/T01），直到对方合并'],
    ['unblock', 'krepi/0.1/F00/T03', null, '停下了，等你处置，直到负责人决定', '停下了，等你处置，直到负责人决定'],
    ['in-flight', T(0), null, '等第 2 批做完：第 2 轮审查，在等审查代理', '第 2 批还没有做完'],
    ['in-flight', T(5), null, '等第 1 批做完：等你批准', '第 1 批还没有做完'],
    ['in-flight', T(14), null, '等开工记录合并', '开工记录还没有合并'],
    ['in-flight', T(19), null, '等会话开第 1 批：单份记录到关闭才合并', '单份记录已提出，还没有开第 1 批'],
    ['write-stop', T(9), 'write-stop', '写停止记录：预算用完了（用了 1，上限 1），还有判据没有勾'],
    ['write-stop', T(10), 'write-stop', '写停止记录：连续两批没有勾判据'],
    ['write-stop', T(11), 'write-stop', '写停止记录：第 1 批到了第 3 轮审查，超过上限 2 轮'],
    ['not-runnable', 'koine/0.4/A01/T03', null, '还不能开工：队列第 8 个，前置 A00/T02 还没有关闭', '前置 A00/T02 还没有关闭'],
    ['not-runnable', OUTSIDE, null, '还不能开工：能做的任务里排第 4，活动位 3 个都占着', '不在活动位上：能做的任务里排第 4，活动位 3 个'],
    ['start', 'koine/0.4/A01/T00', 'start', '可以开工：在活动位上，前置都已关闭'],
    ['open-batch', T(17), 'open-batch', '开第 2 批：D2'],
    ['close', 'koine/0.4/A00/T01', 'close', '可以关闭：1 条判据都已生效'],
    ['start-reserved', 'koine/0.4/G00/T00', 'start', '可以开工（预留行）：有发现交给它'],
  ];

  it.each(STEPS)('%s (%s)', (kind, id, action, text, why) => {
    const { next, progress } = boardOf(id);
    expect([next.kind, next.action, next.text, next.why]).toEqual([kind, action, text, why]);
    expect(next.brief !== '').toBe(action !== null);
    expect(next.over).toBe(['complete', 'cancelled', 'close-pending'].includes(kind));
    expect(next.crew !== undefined).toBe(action === 'start' || action === 'open-batch');
    expect(progress === undefined).toBe(kind === 'complete' || kind === 'cancelled');
  });

  it('has a sample of every kind the ledger can give', () => {
    // `authorize`: no fact says yet which question asks for an authorization. `none`: below.
    const kinds: StepKind[] = [
      'complete', 'cancelled', 'close-pending', 'answer', 'resume', 'unblock', 'in-flight', 'write-stop', 'not-runnable', 'start', 'open-batch', 'close', 'start-reserved',
    ];
    expect(new Set(STEPS.map(s => s[0]))).toEqual(new Set(kinds));
  });

  it('of the last closed task of a stage is its gate', () => {
    const { next, progress } = boardOf('kalyx/0.3/V00/T00');
    expect(next).toMatchObject({ action: 'gate', text: '本版任务都已关闭，可以核对阶段门', version: 'kalyx@0.3', over: false, button: '核对阶段门' });
    expect(next.brief).toContain('- 版本：kalyx 0.3，任务都已关闭');
    expect(progress).toBeUndefined();
  });

  it('is not made up where the last events could not be had', () => {
    expect(boardOf('koine/0.4/A00/T01', { ...live, recent: null }).next).toMatchObject({ kind: 'none', action: null, why: '还没有读到最近的事件，不知道关闭提出了没有' });
  });

  it('waits for the answer of a question that names the task in the bundle alone', () => {
    const question = { ...taskCore.entities.find(e => e.kind === 'owner-decision')!, id: 'OD-D09', number: 'OD-D09', project: 'koine', tasks: [T(17)] };
    const named = buildAtlas({ ...taskCore, entities: [...taskCore.entities, question] } as unknown as Core);
    const { next } = boardOf(T(17), taskLive({}, [event('decision.open', 'OD-D09', { question: '先等吗？', options: ['等'], tasks: [], criteria: [], asked_by: 'koine-1' })]), named);
    expect(next.text).toBe('等你回答 OD-D09');
    expect(next.conditions.find(c => c.key === 'decisions')).toMatchObject({ holds: false, text: '等你回答 OD-D09' });
  });

  it('suggests the agents of the last batch, and says what it suggests from', () => {
    const { next } = boardOf(T(17));
    expect(next.crew).toEqual({ text: '写作 2 名（强）、复核 1 名（强）、核对 1 名（强）', basis: { agents: '照上一批', tiers: '一般的取法（这一批是哪一级机器读不出，先照最高一级）' } });
    expect(boardOf(T(17), { ...live, recent: null }).next.crew!.basis.agents).toBe('一般的取法（上一批的人数没有读到）');
    // With the tiers its batch.open names (koine/0.4/A02/T00).
    const tiered = (tiers: object): BoardLive => ({ ...live, recent: { ...live.recent!, events: live.recent!.events.map(e => (e.type === 'batch.open' && e.subject === T(17) ? { ...e, payload: { ...e.payload, tiers } } : e)) } });
    expect(boardOf(T(17), tiered({ writers: '中', reviewers: '强', verifiers: '轻' })).next.crew).toEqual({ text: '写作 2 名（中）、复核 1 名（强）、核对 1 名（轻）', basis: { agents: '照上一批', tiers: '照上一批' } });
    expect(boardOf(T(17), tiered({ writers: '中' })).next.crew!.basis.tiers).toMatch(/^照上一批；复核、核对没有写，照一般的取法/);
    // The text has the criterion whole, and what was read.
    expect(next.brief).toContain('- D2：第二条\n');
    expect(next.brief).toContain(`\`台账#${live.projection!.seq}\`、\`koine@111111111\``);
  });

  it('has the cap of the budget alone, without what stands in parentheses after it', () => {
    expect(boardOf(T(17)).next.conditions.find(c => c.key === 'budget')!.text).toBe('预算有余：≤5 PR，用了 1');
  });

  it('names whom a task waits for by the ledger alone, also beside a wait that does not hold the step up', () => {
    const free = boardOf('koine/0.4/A01/T02').next.conditions.find(c => c.key === 'free')!;
    expect(free).toMatchObject({ holds: true, text: '在等 CI（koine#1842），直到 CI 结果；不挡这一步' });
  });
});

it('every part names where it is from: an event of the ledger or a line of the plan or a record', () => {
  const named = (s: Source) => s.ledger !== undefined || s.src !== undefined;
  for (const t of atlas.ofKind('task')) {
    const b = taskBoard(atlas, live, t.id);
    if (!b) continue;
    const { progress: p, next } = b;
    const sources = [next.source, ...next.conditions.map(c => c.source), ...(p ? [p.source, p.criteria.source, ...(p.criteria.states ? [p.criteria.states] : []), ...p.notices.map(n => n.source)] : [])];
    expect(sources.every(named), t.id).toBe(true);
  }
  // What a record writes is from the record, a fact of the ledger from its last event.
  const { next: { conditions }, progress } = boardOf(T(0));
  expect(progress!.criteria.source.src!.path).toBe('progress/history/koine/2026-12-24-x00-t00-start.md');
  expect(progress!.criteria.states).toEqual({ ledger: { seq: live.recent!.events.findLast(e => e.subject === T(0) && e.type === 'claim.propose')!.seq } });
  expect(conditions.find(c => c.key === 'budget')!.source.src!.path).toBe('progress/history/koine/2026-12-24-x00-t00-batch1.md');
  const { seq } = live.recent!.events.findLast(e => e.subject === T(0) && e.type === 'batch.phase')!;
  expect(conditions.find(c => c.key === 'record')!.source).toEqual({ ledger: { seq } });
});

it('the page stays as the bundle has it without a projection, for a project not switched and for a task its plan does not have', () => {
  expect(taskBoard(atlas, { ...live, projection: null, spec: null, recent: null }, T(0))).toBeUndefined();
  expect(taskBoard(atlas, live, 'kosmo/0.1/F00/T00')).toBeUndefined();
  expect(taskBoard(atlas, live, 'koine/0.4/A09/T09')).toBeUndefined();
});

interface RowLike { c: { key: string; checked?: { record: string; day?: string }; ledger?: { state: string; seq: number; reason?: string } }; checked: boolean; live?: true; cells: { col: { record: string }; state: string }[] }
const taskModel = () =>
  import(/* @vite-ignore */ new URL('../../src/views/task/model.ts', import.meta.url).pathname) as Promise<{
    ledgerRows(atlas: Atlas, task: unknown, states: Record<string, CriterionLive>): RowLike[];
    criteriaSummary(rows: RowLike[]): { total: number; checked: number };
    cumulativeTicks(rows: RowLike[], cols: unknown[]): { ticked: number; total: number }[];
  }>;

describe('the criteria section with the ledger\'s states laid over it', () => {
  const id = T(0), batch1 = 'progress/history/koine/2026-12-24-x00-t00-batch1.md';
  /** The bundle with the batch of batch 1's record on the task, and the criteria it says are ticked. */
  const bundle = (ticks: string[]) => buildAtlas({
    ...taskCore,
    entities: taskCore.entities.map(e => (
      e.id === id ? { ...e, batches: [{ n: 1, record: batch1, day: '2026-12-24', kind: 'batch', checked: ticks, progress: {}, prs: [], findings: [], closes: false }] }
        : ticks.some(k => e.id === `${id}#${k}`) ? { ...e, checked: { batch: 1, record: batch1, day: '2026-12-24', prs: [] } } : e)),
  } as unknown as Core);
  const { states } = boardOf(id);

  it('counts what the ledger counts: n of m, the running total, and one state for each', async () => {
    const model = await taskModel();
    // The bundle ticks D1 and D2; the ledger rejected D2.
    const of = bundle(['D1', 'D2']);
    const rows = model.ledgerRows(of, of.get(id), states);
    expect(model.criteriaSummary(rows)).toMatchObject({ total: 6, checked: 1 });
    expect(rows.map(r => r.checked)).toEqual([true, false, false, false, false, false]);
    expect(rows[1].c.ledger).toMatchObject({ state: 'rejected', reason: '记录中 D2 未勾' });
    expect(rows[2].c.ledger).toMatchObject({ state: 'pending' });
    expect(rows[1].cells.map(c => c.state)).toEqual(['none']);
    expect(model.cumulativeTicks(rows, rows[0].cells.map(c => c.col)).map(c => c.total)).toEqual([1]);
    expect(rows.every(r => r.live)).toBe(true);
  });

  it('gives a tick the bundle does not have yet a column of its own, for the record that claims it', async () => {
    const model = await taskModel();
    const rows = model.ledgerRows(atlas, atlas.get(id), states);
    expect(rows[0].cells.map(c => [c.col.record, c.state])).toEqual([[batch1, 'checked']]);
    expect(rows[0].c.checked).toMatchObject({ record: batch1, day: '2026-12-24' });
    expect(model.cumulativeTicks(rows, rows[0].cells.map(c => c.col))).toMatchObject([{ ticked: 1, total: 1 }]);
  });
});
