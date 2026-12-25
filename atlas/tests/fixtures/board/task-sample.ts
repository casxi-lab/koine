// The sample of the task page (koine/0.4/A01/T01 D1, D2): tasks laid over the bundle and the events of ./sample.ts, so that
// between the two each phase of a batch, each state of a criterion, each kind of next step and the notices happen at least
// once. What each task is there for is written beside it. One kind cannot be here: `authorize`, for the ledger does not
// say yet which question asks for an authorization (tests/ledger/advance.test.ts has it, on facts of its own). Invented, as
// the other sample; tests/site/task-board.test.ts checks the events against the ledger's spec.

import type { Core } from '../../../shared/model.ts';
import type { GithubTopic } from '../../../src/board/github.ts';
import type { BoardLive } from '../../../src/board/steps.ts';
import type { EventDraft } from '../../lib/ledger-branch.ts';
import { core, drafts, event, github, live, MAIN, SHA } from './sample.ts';

const X = 'koine/0.4/X00';
const src = (path: string, line = 1) => ({ repo: 'casxi-build', path, sha: MAIN, line });
const pathOf = (task: string, name: string) => `progress/history/koine/2026-12-24-${task.split('/').slice(2).join('-').toLowerCase()}-${name}.md`;

// --- the events ---------------------------------------------------------------------------------

const claim = (verb: string, task: string, kind: string, name: string, values: Record<string, unknown> = {}, more: Record<string, unknown> = {}) =>
  event(`claim.${verb}`, task, { claim: kind, record: pathOf(task, name), values, ...more });
export const confirmed = (task: string, kind: string, name: string, values: Record<string, unknown> = {}) => claim('confirm', task, kind, name, values, { commit: SHA });
const start = (task: string) => confirmed(task, 'start', 'start');
const ticked = (task: string, name: string, ...keys: string[]) => confirmed(task, 'checked', name, { criteria_checked: keys });
const opening = (task: string, batch: number, criteria: string[], agents?: Record<string, number>) => event('batch.open', task, { batch, criteria, ...(agents ? { agents } : {}) });
const step = (task: string, batch: number, name: string, more: Record<string, unknown> = {}) => event('batch.phase', task, { batch, phase: name, ...more });

// --- the tasks ----------------------------------------------------------------------------------

interface Row {
  title: string;
  criteria: string[];
  budget?: string;
  cancelled?: true;
  /** Its merged records by name, oldest first; the kind is the name without its number. */
  records?: Record<string, Record<string, unknown>>;
  events?: (task: string) => EventDraft[];
}

/** A task in progress whose batch 1 is at `last`, by way of `before`. */
const at = (title: string, last: string, before: string[] = []): Row => ({
  title, criteria: ['一条。'], records: { start: {} },
  events: t => [start(t), opening(t, 1, ['D1']), ...[...before, last].map(p => step(t, 1, p, p === 'review' ? { round: 1 } : {}))],
});

const ROWS: Record<string, Row> = {
  // The second round of review of batch 2 of 4: fixing and verifying are ahead again; D1 effective, D2 rejected and joined to
  // this batch, D3 pending, the others open; a notice two of three have answered, and one everybody has.
  T00: {
    title: '进度与推进卡', budget: 'M，≤4 个 `atlas/` 的 PR；评审级 2',
    criteria: ['阶段条有 8 个节点（开批；实现）。每个都有时刻。', '驳回写原因；取自台账', '判据三态', '来一条事件就更新。不重新载入', '没有数据就说没有', '样例齐全'],
    records: {
      start: { batchPlan: { 1: ['D1', 'D2'], 2: ['D3', 'D4'], 3: ['D5'], 4: ['D6'] }, reviewLimits: { 1: 3, 2: 3 } },
      batch1: { batch: 1, checked: ['D1'], budgetUsed: 1 },
    },
    events: t => [
      start(t), opening(t, 1, ['D1', 'D2']), ticked(t, 'batch1', 'D1'),
      claim('propose', t, 'checked', 'batch1', { criteria_checked: ['D2'] }), claim('reject', t, 'checked', 'batch1', { criteria_checked: ['D2'] }, { reason: '记录中 D2 未勾' }),
      opening(t, 2, ['D2', 'D3', 'D4'], { writers: 1, reviewers: 2, verifiers: 1 }), step(t, 2, 'implementing'),
      step(t, 2, 'review', { round: 1, edge: 'out' }), step(t, 2, 'review', { round: 1, edge: 'back' }), step(t, 2, 'fixing'), step(t, 2, 'verifying'),
      event('notice.send', t, { to: ['krepi', 'kalyx', 'kosmo'], about: 'koine#1843', kind: 'shared-page' }),
      event('notice.send', t, { to: ['krepi'], about: 'koine#1846', kind: 'shared-page' }),
      claim('propose', t, 'checked', 'batch2', { criteria_checked: ['D3'] }),
      step(t, 2, 'review', { round: 2, edge: 'out' }),
    ],
  },
  T01: at('刚开了批', 'opened'),
  T02: at('在实现', 'implementing'),
  T03: at('在改正', 'fixing', ['implementing', 'review']),
  T04: at('在核对，没有经过改正', 'verifying', ['implementing', 'review']),
  T05: at('等负责人批准', 'awaiting-owner', ['implementing', 'review', 'verifying']),
  T06: at('可以合并', 'ready', ['implementing', 'review']),
  T07: at('在写记录', 'recording', ['implementing', 'review', 'ready']),
  // A budget in batches: the task changes documents alone and has no implementing and no recording.
  T08: { title: '规则表改写', criteria: ['改一页。'], budget: 'S，≤1 批', records: { start: {} }, events: t => [start(t), opening(t, 1, ['D1']), step(t, 1, 'review', { round: 1, edge: 'back' })] },
  // To stop: the budget is used up.
  T09: { title: '预算用完', criteria: ['一条。', '两条。'], budget: 'M，≤1 PR', records: { start: {}, batch1: { batch: 1, checked: ['D1'], budgetUsed: 1 } }, events: t => [start(t), opening(t, 1, ['D1']), ticked(t, 'batch1', 'D1')] },
  // To stop: two batches in a row checked nothing.
  T10: { title: '两批没勾', criteria: ['一条。'], records: { start: {}, batch1: { batch: 1, unchecked: 1 }, batch2: { batch: 2, unchecked: 2 } }, events: t => [start(t), opening(t, 1, ['D1']), opening(t, 2, ['D1'])] },
  // To stop: the third round of review of a batch that may have two.
  T11: { title: '审查超过上限', criteria: ['一条。'], records: { start: { batchPlan: { 1: ['D1'] }, reviewLimits: { 1: 2 } } }, events: t => [start(t), opening(t, 1, ['D1']), step(t, 1, 'review', { round: 3 })] },
  // Paused by the owner while it was being implemented.
  T12: { title: '暂停了', criteria: ['一条。'], records: { start: {} }, events: t => [start(t), opening(t, 1, ['D1']), step(t, 1, 'implementing'), event('task.pause', t, { decision: 'OD-D01', record: pathOf(t, 'decision') })] },
  // Waits for something that blocks.
  T13: { title: '等前提', criteria: ['一条。'], records: { start: {} }, events: t => [start(t), event('wait.set', t, { reason: 'prerequisite', criteria: ['D1'], on: 'kosmo/0.1/F00/T01', until: '对方合并' })] },
  // In flight without a batch: its start is claimed and not judged yet.
  T14: { title: '开工待证', criteria: ['一条。'], events: t => [claim('propose', t, 'start', 'start')] },
  // Its close is claimed and not judged yet.
  T15: { title: '关闭待证', criteria: ['一条。'], records: { start: {}, batch1: { batch: 1, checked: ['D1'] } }, events: t => [start(t), opening(t, 1, ['D1']), ticked(t, 'batch1', 'D1'), claim('propose', t, 'close', 'close', { result: 'PASS' })] },
  T16: { title: '取消了', criteria: ['一条。'], cancelled: true },
  // Batch 1 was stopped and the task went on: what the batch left moved to batch 2, which can be opened; its last batch says how many agents it had.
  T17: {
    title: '停过一次', criteria: ['第一条；其余略', '第二条', '第三条'], budget: 'M，≤5 PR（[计划变更](../progress/history/koine/x.md)，原来 ≤3 PR）；评审级 2',
    records: { start: { batchPlan: { 1: ['D1', 'D2'], 2: ['D3'] } }, stop: { batch: 1, checked: ['D1'], budgetUsed: 1 } },
    events: t => [start(t), opening(t, 1, ['D1', 'D2'], { writers: 2, reviewers: 1, verifiers: 1 }), ticked(t, 'stop', 'D1'), event('task.stop', t, { rule: 1, record: pathOf(t, 'stop'), until: '负责人决定' }), event('task.resume', t, { basis: 'OD-D01' })],
  },
  // One batch and one record, which is not merged: its start stays claimed until then (ADR-0083).
  T18: { title: '单份记录', criteria: ['一条。', '两条。'], budget: 'S，≤1 PR', events: t => [claim('propose', t, 'start', 'single'), opening(t, 1, ['D1', 'D2']), step(t, 1, 'verifying', { round: 1, edge: 'back' })] },
  // The same before its batch is opened.
  T19: { title: '单份记录，还没有开批', criteria: ['一条。', '两条。'], budget: 'S，≤1 PR', events: t => [claim('propose', t, 'start', 'single')] },
};
export const T = (n: number): string => `${X}/T${String(n).padStart(2, '0')}`;
/** Outside krepi's three active slots. */
export const OUTSIDE = 'krepi/0.1/F00/T05';

// --- the bundle and the ledger ------------------------------------------------------------------

const task = (id: string, r: Row, queue: number) => ({
  id, kind: 'task', project: id.split('/')[0], title: r.title, version: id.split('/').slice(0, 2).join('@'), milestone: id.split('/').slice(0, 3).join('/'), stream: id.split('/')[2][0],
  deliverable: r.title, deps: [], depsRaw: '', criteria: r.criteria.map((_, i) => `${id}#D${i + 1}`), excludes: '', budget: { raw: r.budget ?? 'M，≤5 PR' }, queue,
  work: r.cancelled ? 'CANCELLED' : r.records ? 'IN PROGRESS' : 'PLANNED', result: 'NOT RUN', statusHistory: [], records: Object.keys(r.records ?? {}).map(n => pathOf(id, n)), batches: [], prs: [], adrs: [], findings: [], artifacts: [],
  src: src(`plans/${id.split('/').slice(0, 2).join('-')}.md`, 40 + queue),
});
const entitiesOf = (id: string, r: Row, queue: number) => [
  task(id, r, queue),
  ...r.criteria.map((text, i) => ({ id: `${id}#D${i + 1}`, kind: 'criterion', project: id.split('/')[0], task: id, key: `D${i + 1}`, title: `D${i + 1}`, text, progress: [] })),
  ...Object.entries(r.records ?? {}).map(([name, more], i) => ({
    id: pathOf(id, name), path: pathOf(id, name), kind: 'record', project: 'koine', dir: 'koine', title: name, recordKind: name.replace(/\d+$/, ''), task: id, tasks: [id], checked: [], progress: {},
    closes: false, fromFrontMatter: true, addedAt: `2026-12-24T0${i}:00:00Z`, src: src(pathOf(id, name)), ...more,
  })),
];
export const taskCore = {
  ...core,
  entities: [
    ...core.entities,
    ...Object.entries(ROWS).flatMap(([n, r], i) => entitiesOf(`${X}/${n}`, r, 100 + i)),
    ...entitiesOf(OUTSIDE, { title: '排在后面', criteria: ['一条。'] }, 9),
  ],
} as unknown as Core;

const slots = event('slots.set', 'koine', { slots: 40, decision: 'OD-D01', date: '2026-12-24', stage: '0.4' }); // every task of koine's is in a slot
const own = [slots, ...Object.entries(ROWS).flatMap(([n, r]) => r.events?.(`${X}/${n}`) ?? [])];
/** The seq the n-th of `own` that `test` accepts gets after the events of ./sample.ts. */
const seqOf = (test: (d: EventDraft) => boolean) => drafts.length + 1 + own.findIndex(test);
const ack = (about: string, from: string) => event('notice.ack', from, { notice: seqOf(d => d.payload.about === about), from, summary: '知道了' });
export const taskDrafts: EventDraft[] = [...own, ack('koine#1843', 'krepi'), ack('koine#1843', 'kalyx'), ack('koine#1846', 'krepi')];

/** The pull request of T00's batch, by its branch, beside those of ./sample.ts. */
export const taskGithub: GithubTopic = {
  ...github,
  pulls: [...github.pulls, { repo: 'casxi-lab/koine', number: 1850, state: 'open', branch: 'koine/0.4-x00-t00-b2', checks: { total: 9, running: 0, failed: ['vitest'], failures: 1, cancelled: 0 } }],
};

/** What a page holds after the events of both samples and then `more`. */
export const taskLive = (o: Partial<BoardLive> = {}, more: readonly EventDraft[] = []): BoardLive => live({ topics: { github: taskGithub }, ...o }, [...taskDrafts, ...more]);
