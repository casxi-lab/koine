// The open pull requests as /prs shows them (koine/0.4/A01/T01 D5, koine/0.4/A01/T03 D6): the checks of each one by one, its
// review, whether it can be merged, whom it waits for, and what its merge makes effective. Pure functions of the bundle and the live
// channel: the topic `github` gives the pull requests (./github.ts, which also says whose each is), the ledger the rest.
// A pull request's title is not had, and a row has its task's name instead. What is not known is said to be so and never
// reads as something that can be merged. Of a fork's there are its number and counts alone, and no task.

import type { EntityId, Md, ProjectId } from '../../shared/model.ts';
import { normRepo } from '../../shared/ids.ts';
import { keyText, recordMerged } from '../../shared/ledger/next.ts';
import type { Group, LedgerEvent, TaskState } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { RECENT } from '../data/live.ts';
import { AGENTS, board, WAIT, whomNow, whomPending, YOURS, type Row, type Source } from './board.ts';
import { budgetOf, budgetText } from './budget.ts';
import { ciOf, githubOf, matchPulls, openedBy, pullKey, pullsOn, repoKey, repoName, type Ci, type PullLine, type TopicFork, type TopicPull } from './github.ts';
import { promptsOn } from './prompts.ts';
import { decisionsNaming, eventsOf, inProgress, lastEvent, stagesOf, type BoardLive } from './steps.ts';

/** Some words, and where they are from: an event of the ledger, or GitHub; undefined for what neither says. */
export interface Cell { text: string; from?: Source | 'GitHub' }

export interface PullRow extends PullLine {
  /** The bundle's key of its repository. */
  repo: string;
  /** Its task's project; without a task the one its branch or its repository names. */
  project: ProjectId;
  /** The task it belongs to; without one `title` is its branch. */
  task?: EntityId;
  title: Md;
  /** Its checks one by one, and how many more there are. */
  runs: NonNullable<TopicPull['runs']>;
  more: number;
  /** Where the review of the task's batch is, and what a review on GitHub says. */
  review: Cell[];
  merge: Cell & { can: boolean };
  /** The batch it is of, where its branch or the ledger says it. */
  batch?: number;
  /** What its task has used of its budget, as the progress board has it: `PR 2/≤3`. */
  budget?: string;
  /** Whom it waits for, in the words of the progress board; undefined: that is not known. */
  whom?: Whom;
  /** What its merge makes effective, a line for each record; `note`: why there is none, or that it may be another's. undefined: a component's, which carries no record. */
  effects?: { note?: string; list: Cell[] };
}

/** The four a pull request can wait for: of those that hold the first, as they stand here. */
export interface Whom extends Cell { who: 'you' | 'ci' | 'review' | 'session' }

export interface ForkRow { label: string; href: string; repo: string; project: ProjectId; draft: boolean; ci: Ci }

export interface OpenPulls {
  rows: PullRow[];
  forks: ForkRow[];
  /** How many of the forks' are left out. */
  moreForks: number;
  /** Why there is nothing: the pull requests cannot be read. */
  missing?: string;
  /** What of the ledger could not be read. */
  unseen?: string;
}

/** What the parts below read. */
interface Reading {
  atlas: Atlas;
  live: BoardLive;
  /** The ledger's group; undefined: it is not read. */
  g: Group | undefined;
  naming: ReadonlyMap<string, string[]>;
  /** The rows of the tasks in progress. */
  rows: ReadonlyMap<EntityId, Row>;
  prompts: ReturnType<typeof promptsOn>;
  /** The task each record is of, as the last events' claims say. */
  records: ReadonlyMap<string, EntityId>;
}

/** A pull request as GitHub gives it, its row, and what is said where it has no task. */
interface Made { p: TopicPull; row: PullRow; unmatched: string }

const KOINE = normRepo('koine');
const own = <T>(m: Readonly<Record<string, T>> | undefined, k: string): T | undefined => (m && Object.hasOwn(m, k) ? m[k] : undefined);
const at = (seq: number): Source => ({ ledger: { seq } });

export function openPulls(atlas: Atlas, live: BoardLive): OpenPulls {
  const { topic, missing } = githubOf(live);
  if (!topic) return { rows: [], forks: [], moreForks: 0, missing };
  const g = live.projection?.groups.main;
  const tasks = g?.tasks ?? {};
  const r: Reading = { atlas, live, g, naming: g ? decisionsNaming(atlas, g) : new Map(), rows: rowsOf(atlas, live), prompts: promptsOn(live), records: recordTasks(live) };
  // Every task of the ledger, not only those with a row on the overview: a start record's belongs to a task that has none yet.
  const opened = openedBy(live);
  const matched = matchPulls(atlas, topic, tasks, new Set(Object.keys(tasks)), opened);
  const lines = new Map<string, { line: PullLine; project: ProjectId; tasks: EntityId[] }>();
  for (const [project, rest] of matched.rest) for (const line of rest) lines.set(line.href, { line, project, tasks: [] });
  for (const [id, all] of matched.tasks) {
    for (const line of all) lines.set(line.href, { line, project: id.split('/')[0], tasks: [...(lines.get(line.href)?.tasks ?? []), id] });
  }
  const readable = new Map(topic.repos.map(x => [x.repo, x.checks]));

  const made = topic.pulls.map(p => {
    const { line, project, tasks: of } = lines.get(hrefOf(p))!;
    const key = pullKey(atlas, p);
    const task = ownerOf(p, of, opened.get(key) ?? [], id => pullsOn(own(tasks, id)).includes(key));
    const x = task === undefined ? undefined : own(tasks, task);
    return { p, line, project, task, x, unmatched: of.length > 1 ? SEVERAL : NONE };
  }).map(({ p, line, project, task, x, unmatched }, _, all): Made => {
    const review = standingOf(r, p, task ?? { unmatched }, x, all.filter(o => o.p !== p && o.task === task).map(o => o.p));
    return {
      p, unmatched,
      row: {
        ...line, repo: repoKey(atlas, p.repo), project: task?.split('/')[0] ?? project, ...(task === undefined ? {} : { task }),
        title: task === undefined ? p.branch ?? line.label : atlas.getAs(task, 'task')?.title ?? task,
        runs: p.runs ?? [], more: p.more ?? 0, review: reviewOf(p, review), merge: mergeOf(p, line.ci, review.left), whom: whomOf(r, line, task, x, review),
        ...(review.batch === undefined ? {} : { batch: review.batch }), ...(x && !x.closed ? budgetIn(r, task!) : {}),
      },
    };
  });
  // The owner's first, then what is wrong, what can be merged, what has to wait, and the drafts.
  const rank = ({ p, row: w }: Made) => (w.whom?.who === 'you' ? 0 : w.draft ? 4 : w.ci.state === 'failed' || p.review === 'changes_requested' ? 1 : w.merge.can ? 2 : 3);
  made.sort((a, b) => rank(a) - rank(b) || inTurn(a.row.label, b.row.label));
  return {
    rows: made.map(m => ({ ...m.row, effects: effectsOf(r, made, m) })), moreForks: topic.moreForks ?? 0, ...unseenOf(live),
    forks: (topic.forks ?? []).map((p): ForkRow => {
      const repo = repoKey(atlas, p.repo);
      return {
        label: `${repoName(p.repo)}#${p.number}`, href: hrefOf(p), repo, project: repo === KOINE ? 'koine' : repo, draft: p.state === 'draft',
        ci: forkCi(p.checks, readable.get(p.repo) ?? false),
      };
    }),
  };
}

const hrefOf = (p: { repo: string; number: number }): string => `https://github.com/${p.repo}/pull/${p.number}`;
const rowsOf = (atlas: Atlas, live: BoardLive) => new Map([...board(atlas, live).projects.values()].flatMap(p => p.rows ?? []).map(row => [row.task, row]));
/** By repository, then by number. */
const inTurn = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true });

function unseenOf({ projection, recent }: BoardLive): { unseen?: string } {
  if (!projection) return { unseen: '还没有读到台账，任务、审查与“合并后生效”都看不到' };
  if (!recent) return projection.seq > 0 ? { unseen: '还没有读到最近的事件，“合并后生效”可能不全' } : {};
  return recent.after > 0 ? { unseen: `“合并后生效”里的关闭只看最近 ${RECENT} 条事件` } : {};
}

/** Why a pull request has no task: none was found, or several. */
const NONE = '没有对上任务，不知道', SEVERAL = '对上了几个任务，分不清是哪一个';

/**
 * The one task a pull request is shown with. Several may be matched, for a task may wait for another's: then the one its
 * branch names, else the one whose session opened it (`opened`: the tasks of those that did), of several such the one that
 * also `waits` for it, else none.
 */
function ownerOf(p: TopicPull, tasks: readonly EntityId[], opened: readonly EntityId[], waits: (id: EntityId) => boolean): EntityId | undefined {
  if (tasks.length === 1) return tasks[0];
  const dashed = (s: string) => s.toLowerCase().replaceAll('/', '-');
  const only = (ids: readonly EntityId[]) => (ids.length === 1 ? ids[0] : undefined);
  const theirs = tasks.filter(id => opened.includes(id));
  return tasks.find(id => dashed(p.branch ?? '').includes(dashed(id))) ?? only(theirs) ?? only(theirs.filter(waits));
}

/** Whether the task has a batch that is not over; a stopped or a paused one is in it still, and keeps the phase it was in. */
function begun({ atlas, live }: Reading, id: EntityId, x: TaskState): boolean {
  if (!inProgress(x) || x.batch === null) return false;
  const s = stagesOf(atlas, live).find(y => y.next.tasks.has(id));
  return !s || !recordMerged(s.plan, id, x.batch);
}
const halted = (x: TaskState): boolean => x.stopped || x.paused;

function budgetIn({ atlas, live }: Reading, id: EntityId): Pick<PullRow, 'budget'> {
  const stage = stagesOf(atlas, live).find(s => s.next.tasks.has(id)), budget = stage && budgetOf(stage, id);
  return budget ? { budget: budgetText(budget) } : {};
}

/** Whether it carries a record of the task: another project's in koine do; of a task of koine's own, whose code is there too, those on a branch `docs/…`. */
const isRecord = ({ atlas }: Reading, p: TopicPull, id: EntityId): boolean => repoKey(atlas, p.repo) === KOINE && (!id.startsWith('koine/') || !!p.branch?.startsWith('docs/'));

/** The number of the batch its branch names: `koine/0.4-a01-t01-b3`, `docs/krepi-0.1-f03-t04-batch3`. */
function batchOn(p: TopicPull): number | undefined {
  const n = /-t\d{2}-b(?:atch)?(\d+)(?![0-9a-z])/i.exec(p.branch ?? '')?.[1];
  return n === undefined ? undefined : Number(n);
}

// --- the cells ----------------------------------------------------------------------------------

/** The phases of a batch as its review sees them. */
const REVIEW: Readonly<Record<string, string>> = {
  opened: '还没有审查', implementing: '还没有审查', fixing: '改正中', verifying: '核对中', 'awaiting-owner': '审查过了', ready: '审查过了', recording: '审查过了',
};
const REVIEWED: readonly string[] = ['awaiting-owner', 'ready', 'recording'];
const VERDICT = { approved: 'GitHub 上已批准', changes_requested: 'GitHub 上有人要求改动', mixed: 'GitHub 上有人要求过改动，后来有人批准' } as const;

/** Where the review of a pull request is. `left`: why it holds the merge still, or that it is not known; undefined: it is over. `other`: the batch the task is at is not its. `batch`: which one is. */
interface Standing extends Cell { left?: Cell; other?: true; batch?: number }

/**
 * The ledger has the review of the batch the task is at, and nothing of whose pull request it is. That of the next batch may
 * be open already, once the last has only its record left (docs/governance/tracking.md), and has no part in it: its branch has
 * another number, or it has code while the record is being written, for which the batch's own code was merged. In the minutes
 * between that merge and the record nothing tells, so that the words name the batch. A record with no batch going on, as a
 * start is, has a review that the ledger does not know of. `others`: the other open ones of the task.
 */
function standingOf(r: Reading, p: TopicPull, id: EntityId | { unmatched: string }, x: TaskState | undefined, others: readonly TopicPull[]): Standing {
  if (!r.g) return { text: '读不到台账', left: { text: '检查过了，审查读不到' } };
  const unknown = { text: '检查过了，审查不知道' };
  if (typeof id !== 'string' || !x) return { text: typeof id === 'string' ? NONE : id.unmatched, left: unknown };
  const from = at(lastEvent(r.live.recent, id, e => e.type === 'batch.phase' || e.type === 'batch.open')?.seq ?? x.seq);
  const batch = batchOn(p), record = isRecord(r, p, id);
  if (batch !== undefined && batch !== x.batch) return { text: `第 ${batch} 批${batch > (x.batch ?? 0) ? '还没有开，台账里没有它的审查' : '已经过了，这里只看在途的一批'}`, from, left: unknown, other: true, batch };
  if (!begun(r, id, x)) return { text: '台账里没有它的审查', left: unknown, ...(batch === undefined ? {} : { batch }) };
  if (batch === undefined && !record) {
    const recording = x.phase === 'recording';
    if (recording || others.some(o => isRecord(r, o, id) && batchOn(o) === x.batch)) return { text: `第 ${x.batch} 批${recording ? '已经在写记录' : '的 PR 是另一个'}，台账里没有它的审查`, from, left: unknown, other: true };
    // Beside one that is ready a draft is no candidate: it is the next batch's, or a trial.
    if (others.some(o => o.repo === p.repo && !isRecord(r, o, id) && (p.state === 'draft' || o.state !== 'draft'))) return { text: '这个任务有几个开着的 PR，分不清审查的是哪一个', from, left: unknown };
  }
  const phase = x.phase === 'review' ? (x.round ? `第 ${x.round} 轮审查` : '审查中') : own(REVIEW, x.phase ?? '') ?? '审查不知道';
  const text = `第 ${x.batch} 批 · ${phase}${x.round && x.phase !== 'review' ? `（第 ${x.round} 轮）` : ''}`;
  if (halted(x)) return { text: `${x.paused ? '已暂停' : '停下了'}：${text}`, from: at(x.seq), left: { text: '检查过了，任务停着', from: at(x.seq) }, batch: x.batch! };
  return { text, from, batch: x.batch!, ...(REVIEWED.includes(x.phase ?? '') ? {} : { left: { text: '检查过了，这一批的审查还没过', from } }) };
}

const reviewOf = (p: TopicPull, { text, from }: Standing): Cell[] =>
  [{ text, ...(from ? { from } : {}) }, ...(p.review ? [{ text: VERDICT[p.review], from: 'GitHub' as const }] : [])];

/**
 * Whether it can be merged: whether GitHub would take it, as far as the run table tells, which does not know of conflicts,
 * and nothing is `left` of the review in the ledger, which GitHub does not know of either.
 */
function mergeOf(p: TopicPull, ci: Ci, left: Cell | undefined): PullRow['merge'] {
  const no = p.state === 'draft' ? '还是草稿'
    : ci.state === 'failed' ? '检查没过'
    : ci.state === 'running' ? '检查还在跑'
    : ci.state === 'unknown' ? ci.text
    : p.review === 'changes_requested' ? VERDICT.changes_requested
    : undefined;
  if (no === undefined && left) return { can: false, ...left };
  if (no === undefined && p.review === 'mixed') return { can: false, text: '检查过了，要求过的改动撤回没有，看不出', from: 'GitHub' };
  return { can: no === undefined, text: no ?? '可以合并', from: 'GitHub' };
}

/**
 * Whom a pull request waits for: its task's owner, where the board says so, but for the approval of another batch than its
 * own; then its checks, that failed or run; then the agents that review its batch, until they have answered; else whom the
 * board names, or the session, which mends it and merges it.
 */
function whomOf(r: Reading, line: PullLine, id: EntityId | undefined, x: TaskState | undefined, standing: Standing): Whom | undefined {
  if (!r.g) return undefined;
  const now = id === undefined || !x || x.closed ? undefined : nowOf(r, id, x);
  if (now?.you) {
    const from = you(r, id!, x!, standing);
    if (from) return { who: 'you', text: now.waits, ...from };
  }
  if (line.ci.state === 'failed' || line.ci.state === 'running') return { who: 'ci', text: 'CI', from: 'GitHub' };
  if (!x) return undefined;
  const waits = now?.waits ?? '会话', agents = Object.values(AGENTS).includes(waits);
  if (agents && !standing.other) return { who: 'review', text: waits, ...(standing.from ? { from: standing.from } : {}) };
  // What the task waits for is this very pull request, or its checks, which are over: that is the session's to go on with.
  const mine = now?.you || agents || waits === WAIT.merge || x.wait?.reason === 'ci' || now?.on?.split('、').includes(line.label);
  return { who: 'session', text: mine ? '会话' : waits };
}

/** Whom the board has its task wait for; a question holds up none whose start is not claimed, but a session of it can ask. */
function nowOf(r: Reading, id: EntityId, x: TaskState): ReturnType<typeof whomNow> | undefined {
  const row = r.rows.get(id), waits = r.prompts.get(id)?.whom;
  if (row) return whomNow(row);
  if (x.start === 'pending') return whomPending(x, r.naming.get(id), waits);
  return waits === undefined ? undefined : { you: true, waits };
}

/** The event by which the owner is waited for, none where a session asks in the app; undefined: for the approval of another batch alone. */
function you(r: Reading, id: EntityId, x: TaskState, { other }: Standing): Pick<Cell, 'from'> | undefined {
  const last = (...types: string[]) => ({ from: at(lastEvent(r.live.recent, id, e => types.includes(e.type))?.seq ?? x.seq) });
  const asked = r.naming.get(id);
  if (asked && x.start !== 'none') return { from: at(Math.max(...asked.map(d => r.g!.decisions[d].seq))) };
  if (halted(x) || YOURS.includes(x.wait?.reason ?? '')) return last('task.pause', 'task.stop', 'wait.set');
  if (r.rows.get(id)?.you) return other ? undefined : last('batch.phase');
  return {};
}

function forkCi(c: TopicFork['checks'], readable: boolean): Ci {
  const ci = ciOf({ ...c, failed: [], failures: c.failed }, readable);
  return ci.state === 'failed' ? { ...ci, text: `CI 没过 ${c.failed} 项` } : ci;
}

// --- what a merge makes effective ---------------------------------------------------------------

/**
 * The claims of its task that wait for a merge, on the pull request that carries their record: one of koine's. Which one,
 * nothing says: a task's only one; of several of a task of koine's own the one on a branch `docs/…`, as its records' are; else
 * each of them has the claims, and says that it may be another.
 */
function effectsOf(r: Reading, made: readonly Made[], { row: w, unmatched }: Made): PullRow['effects'] {
  if (w.repo !== KOINE) return undefined;
  if (!r.g) return { note: '读不到台账', list: [] };
  if (w.task === undefined) return { note: unmatched, list: [] };
  const all = made.filter(o => o.row.task === w.task && o.row.repo === KOINE);
  const docs = w.task.startsWith('koine/') ? all.filter(o => o.p.branch?.startsWith('docs/')) : [];
  const carriers = all.length > 1 && docs.length === 1 ? docs : all;
  const list = carriers.some(o => o.row === w) ? claimsOf(r, r.g, w.task) : [];
  if (list.length === 0) return { note: '没有待生效的', list };
  return { ...(carriers.length > 1 ? { note: '这个任务有几个开着的 PR，分不清是哪一个：' } : {}), list };
}

/** A finding's disposition as a verb. */
const DISPOSE: Readonly<Record<string, string>> = { resolves: '处置', absorbs: '吸收', defers: '推迟', rejects: '不接' };
const recordOf = (e: LedgerEvent | undefined): string => (typeof e?.payload.record === 'string' ? e.payload.record : '');

const valuesOf = (e: LedgerEvent) => (e.payload.values ?? {}) as { criteria_checked?: string[]; criteria_others?: string[] };
/** The last event that proposes to tick a criterion of a task: by a record of the task, or of another. */
const ticks = (r: Reading, id: EntityId, key: string): LedgerEvent | undefined => eventsOf(r.live.recent).findLast(e => e.type === 'claim.propose'
  && ((e.subject === id && valuesOf(e).criteria_checked?.includes(key)) || valuesOf(e).criteria_others?.includes(`${id}#${key}`)));

function recordTasks({ recent, projection }: BoardLive): Map<string, EntityId> {
  const tasks = projection?.groups.main.tasks;
  return new Map(eventsOf(recent).filter(e => e.type === 'claim.propose' && own(tasks, e.subject)).map(e => [recordOf(e), e.subject]));
}

/** Whether a record is the task's: by the claims on a task made with it; without one, by its file's name (`…/2026-12-24-a01-t01-batch2.md`). */
function isOf(r: Reading, record: string, id: EntityId): boolean {
  const [project, , milestone, task] = id.toLowerCase().split('/');
  return r.records.has(record) ? r.records.get(record) === id : new RegExp(`^progress/history/${project}/[0-9-]+-${milestone}-${task}-`).test(record);
}

/**
 * What is claimed of a task and not judged yet, a line for each record, the oldest first: its start, its criteria, its
 * close, and the dispositions of findings. The projection says what is pending, but for a close, and the last events with
 * which record; the claims on a task older than these have a line of their own.
 */
function claimsOf(r: Reading, g: Group, id: EntityId): Cell[] {
  const x = g.tasks[id];
  const lines = new Map<string, { seq: number; words: Map<string, string[]> }>();
  const add = (record: string, seq: number, word: string, ...of: string[]) => {
    if (record !== '' && !isOf(r, record, id)) return;
    const line = lines.get(record) ?? { seq, words: new Map<string, string[]>() };
    lines.set(record, line);
    line.seq = Math.max(line.seq, seq);
    line.words.set(word, [...(line.words.get(word) ?? []), ...of]);
  };
  const claim = (kind: string, test: (e: LedgerEvent) => boolean = () => true) => lastEvent(r.live.recent, id, e => e.payload.claim === kind && test(e));
  if (x.start === 'pending') add(recordOf(claim('start')), claim('start')?.seq ?? x.seq, '开工');
  const waiting = (of: EntityId): string[] => g.tasks[of].pending.filter(k => !g.tasks[of].checked.includes(k));
  for (const key of waiting(id)) {
    const e = ticks(r, id, key);
    add(recordOf(e), e?.seq ?? x.seq, '勾选', key);
  }
  // A record may tick a criterion of another task: it is on the pull request of its own.
  for (const e of eventsOf(r.live.recent).filter(e => e.subject === id && e.type === 'claim.propose' && valuesOf(e).criteria_others)) {
    for (const ref of valuesOf(e).criteria_others!) {
      const [other, key] = ref.split('#');
      if (own(g.tasks, other) && waiting(other).includes(key) && ticks(r, other, key) === e) add(recordOf(e), e.seq, '勾选别的任务的', ref);
    }
  }
  const close = claim('close');
  if (close?.type === 'claim.propose') add(recordOf(close), close.seq, '关闭');
  for (const [finding, f] of Object.entries(g.findings)) {
    for (const pending of f.pending) {
      const [how, record] = pending.split(' ');
      add(record, f.seq, `${DISPOSE[how]}发现`, finding);
    }
  }
  return [...lines.values()].sort((a, b) => a.seq - b.seq).map(({ seq, words }) => ({
    text: [...words].map(([word, of]) => (word === '勾选' ? `勾选 ${keyText(of)}` : [word, of.join('、')].filter(Boolean).join(' '))).join('；'), from: at(seq),
  }));
}
