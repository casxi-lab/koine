// Derived views of a task (and of milestones and checkpoints built from tasks). Pure functions over
// the Atlas: no React, no fetching. The task page, the milestone and checkpoint task tables and the
// criterion page all read their numbers from here, so they always agree.

import type {
  Adr, Artifact, Batch, Criterion, Day, Doc, Edge, EdgeKind, EntityId, Finding, HistoryRecord, PullRequest, Result,
  StatusChange, Task, Work,
} from '@shared/model';
import type { CriterionLive } from '@/board/task';
import type { Atlas } from '@/data';
// Relative, not '@/lib/format': tests/site loads this module without the site's path aliases.
import { dayOf } from '../../lib/format';

// ------------------------------------------------------------------------------------------------
// Criteria

export type CellState = 'checked' | 'done' | 'progress' | 'none';

/** How a tick outside a batch criteria line was read (Criterion.checked.via). */
export type TickVia = NonNullable<NonNullable<Criterion['checked']>['via']>;

/**
 * One column of the 判据 × 批次 matrix: a numbered batch, or a record of the task that ticks
 * criteria outside a batch (the start record's results, a decision record's per-section criteria
 * line, a directive record's own line). Ticks stated outside a batch line are folded into the
 * column of the record they belong to (Criterion.checked.record), so the matrix agrees with the
 * criteria count.
 */
export interface MatrixColumn {
  key: string;
  record: EntityId;
  day?: Day;
  /** The batch, for batch columns. */
  batch?: Batch;
  /** Record kind of a column that is not a batch ('start', 'decision', …). */
  recordKind?: HistoryRecord['recordKind'];
  /** Criteria keys ticked in this column (the batch line and ticks stated elsewhere). */
  checked: string[];
  /** Keys of `checked` read outside a batch criteria line, with how they were read. */
  stated: Record<string, TickVia>;
}

export interface CriterionCell {
  col: MatrixColumn;
  state: CellState;
  done?: number;
  total?: number;
  text?: string;
  /** The counter fits no figure of the denominator (Criterion.progress confidence 'low'), or the raw
   *  batch text holds several counters none of which is tied to the criterion: show the text, no meter. */
  textOnly?: boolean;
  /** The tick was read outside a batch criteria line. */
  via?: TickVia;
}

export interface CriterionRow {
  c: Criterion;
  checked: boolean;
  /** Latest counter progress (by batch order). */
  latest?: Criterion['progress'][number];
  /** Ratio 0..1 for the meter: 1 when checked, else the latest counter, else 0 (also 0 when the
   *  latest counter fits no figure of the denominator, see `textOnly`). */
  ratio: number;
  /** The latest counter is low confidence: show its text without a meter. */
  textOnly: boolean;
  /** The state is the ledger's as it is now (ledgerRows), not the bundle's. */
  live?: true;
  cells: CriterionCell[];
}

export function criteriaOf(atlas: Atlas, task: Task): Criterion[] {
  return task.criteria.map(id => atlas.getAs(id, 'criterion')).filter((c): c is Criterion => !!c);
}

export function sortedBatches(task: Task): Batch[] {
  return [...task.batches].sort((a, b) => a.n - b.n);
}

/**
 * The counter of a raw progress text: "8/16" → 8 of 16. Several counters ("7/28、1/4") are never
 * summed: the first is returned with `several` set, and callers that cannot tell which one is the
 * criterion's (no Criterion.progress entry) show the text without a meter.
 */
export function parseFraction(s: string | undefined): { done: number; total: number; several?: true } | undefined {
  if (!s) return undefined;
  const all = [...s.matchAll(/(\d+)\s*\/\s*(\d+)/g)].filter(m => Number(m[2]) > 0);
  if (all.length === 0) return undefined;
  const f = { done: Number(all[0][1]), total: Number(all[0][2]) };
  return all.length > 1 ? { ...f, several: true } : f;
}

/** Counter progress of one criterion in one batch or record: the joined Criterion.progress entry
 *  when there is one (its value is the counter whose total is the denominator's), else the raw text. */
export function counterOf(
  c: Pick<Criterion, 'progress'> | undefined, record: EntityId | undefined, batch: number | undefined, raw: string | undefined,
): { done?: number; total?: number; text?: string; textOnly: boolean } | undefined {
  const p = c?.progress.find(x => x.record === record) ?? (batch !== undefined ? c?.progress.find(x => x.batch === batch) : undefined);
  if (p) {
    if (p.confidence === 'low') return { text: p.text ?? raw ?? `${p.done}/${p.total}`, textOnly: true };
    return { done: p.done, total: p.total, text: p.text ?? raw, textOnly: false };
  }
  if (!raw) return undefined;
  const f = parseFraction(raw);
  if (!f || f.several) return { text: raw, textOnly: true };
  return { done: f.done, total: f.total, text: raw, textOnly: false };
}

const colRank = (kind: string | undefined) => (kind === 'start' ? 0 : kind === 'close' ? 2 : 1);

/**
 * The matrix columns in time order: the batches by number, with a column for every other record
 * that ticks criteria (ordered by day; on one day the start record first and the close last,
 * otherwise in the order the records were added).
 */
export function matrixColumns(atlas: Atlas, task: Task, criteria: Criterion[] = criteriaOf(atlas, task)): MatrixColumn[] {
  const cols: MatrixColumn[] = sortedBatches(task).map(b => ({
    key: `b${b.n}-${b.record}`, record: b.record, day: b.day, batch: b, checked: [...b.checked], stated: {},
  }));
  const byRecord = new Map<EntityId, MatrixColumn>();
  for (const c of cols) if (!byRecord.has(c.record)) byRecord.set(c.record, c);
  const extra: MatrixColumn[] = [];
  for (const cr of criteria) {
    const ch = cr.checked;
    if (!ch || ch.batch !== undefined) continue;
    let col = byRecord.get(ch.record);
    if (!col) {
      const rec = atlas.getAs(ch.record, 'record');
      col = {
        key: `r-${ch.record}`, record: ch.record, day: ch.day ?? rec?.day ?? rec?.fileDay,
        recordKind: rec?.recordKind, checked: [], stated: {},
      };
      byRecord.set(ch.record, col);
      extra.push(col);
    }
    if (!col.checked.includes(cr.key)) col.checked.push(cr.key);
    col.stated[cr.key] = ch.via ?? 'record-line';
  }
  if (extra.length === 0) return cols;
  const addedAt = (c: MatrixColumn) => atlas.getAs(c.record, 'record')?.addedAt ?? '';
  const before = (a: MatrixColumn, b: MatrixColumn) => {
    const da = a.day ?? '9999', db = b.day ?? '9999';
    if (da !== db) return da < db;
    const ra = colRank(a.batch?.kind ?? a.recordKind), rb = colRank(b.batch?.kind ?? b.recordKind);
    if (ra !== rb) return ra < rb;
    return addedAt(a) !== '' && addedAt(b) !== '' && addedAt(a) < addedAt(b);
  };
  extra.sort((a, b) => (before(a, b) ? -1 : before(b, a) ? 1 : a.record.localeCompare(b.record)));
  // Insert each extra column before the first batch column it precedes (batches keep their order).
  const out = [...cols];
  for (const x of extra) {
    const i = out.findIndex(c => c.batch && before(x, c));
    if (i < 0) out.push(x);
    else out.splice(i, 0, x);
  }
  return out;
}

export function criterionRows(atlas: Atlas, task: Task, columns?: MatrixColumn[]): CriterionRow[] {
  const criteria = criteriaOf(atlas, task);
  return rowsOf(criteria, columns ?? matrixColumns(atlas, task, criteria));
}

/**
 * The rows with the ledger's states laid over them (src/board/task.ts): a criterion is ticked where the ledger counts it as
 * effective, so that every figure made of the rows says the same. A tick of the bundle the ledger does not count is left out;
 * one the bundle does not have yet stands in a column of its own, for the record that claims it.
 */
export function ledgerRows(atlas: Atlas, task: Task, states: Readonly<Record<string, CriterionLive>>): CriterionRow[] {
  const open: CriterionLive = { state: 'open' };
  const criteria = criteriaOf(atlas, task).map((c): Criterion => {
    const { state, seq = 0, at, record, reason } = states[c.key] ?? open;
    return {
      ...c,
      checked: state !== 'checked' ? undefined : c.checked ?? { record: record ?? '', day: at && dayOf(at), prs: [] },
      ledger: state === 'pending' || state === 'rejected' ? { state, seq, record, reason } : undefined,
    };
  });
  const cols = matrixColumns(atlas, task, criteria).map(col => ({ ...col, checked: col.checked.filter(k => states[k]?.state === 'checked') }));
  return rowsOf(criteria, cols).map((r): CriterionRow => ({ ...r, live: true }));
}

function rowsOf(criteria: Criterion[], cols: MatrixColumn[]): CriterionRow[] {
  return criteria.map(c => {
    const progress = [...c.progress].sort((a, b) => (a.batch ?? 0) - (b.batch ?? 0));
    const latest = progress[progress.length - 1];
    const checked = !!c.checked;
    const tickedAt = cols.findIndex(col => col.checked.includes(c.key));
    const cells: CriterionCell[] = cols.map((col, i) => {
      if (i === tickedAt) return { col, state: 'checked', via: col.stated[c.key] };
      if (checked && tickedAt >= 0 && i > tickedAt) return { col, state: 'done' };
      const b = col.batch;
      const k = counterOf(c, col.record, b?.n, b?.progress[c.key]);
      if (k) return { col, state: 'progress', done: k.done, total: k.total, text: k.text, textOnly: k.textOnly || undefined };
      return { col, state: 'none' };
    });
    const textOnly = !checked && latest?.confidence === 'low';
    const ratio = checked ? 1 : latest && !textOnly && latest.total > 0 ? Math.min(1, latest.done / latest.total) : 0;
    return { c, checked, latest, ratio, textOnly, cells };
  });
}

/** Ticks per column and the running total (each criterion counted once, at its first tick). */
export function cumulativeTicks(rows: CriterionRow[], cols: MatrixColumn[]): { key: string; ticked: number; total: number }[] {
  const keys = new Set(rows.map(r => r.c.key));
  const seen = new Set<string>();
  let total = 0;
  return cols.map(col => {
    let ticked = 0;
    for (const k of col.checked) {
      if (!keys.has(k) || seen.has(k)) continue;
      seen.add(k);
      ticked++;
    }
    total += ticked;
    return { key: col.key, ticked, total };
  });
}

export interface CriteriaSummary {
  total: number;
  checked: number;
  inProgress: number;
}

export function criteriaSummary(rows: CriterionRow[]): CriteriaSummary {
  return {
    total: rows.length,
    checked: rows.filter(r => r.checked).length,
    inProgress: rows.filter(r => !r.checked && (r.ratio > 0 || r.textOnly)).length,
  };
}

// ------------------------------------------------------------------------------------------------
// Records and batches as one chronological timeline

export type NodeKind = 'start' | 'batch' | 'close' | 'stop' | 'decision' | 'record' | 'next';

export interface TimelineNode {
  key: string;
  kind: NodeKind;
  day?: Day;
  record?: HistoryRecord;
  recordId?: EntityId;
  batch?: Batch;
}

const NODE_RANK: Record<NodeKind, number> = { start: 0, record: 1, decision: 2, batch: 3, stop: 4, close: 5, next: 9 };

export function timelineOf(atlas: Atlas, task: Task): TimelineNode[] {
  const nodes: TimelineNode[] = [];
  const batchByRecord = new Map(task.batches.map(b => [b.record, b]));
  const seen = new Set<EntityId>();
  for (const b of sortedBatches(task)) {
    const record = atlas.getAs(b.record, 'record');
    const kind: NodeKind = b.kind === 'batch' ? 'batch' : b.kind;
    nodes.push({ key: `b${b.n}-${b.record}`, kind, day: b.day ?? record?.day, record, recordId: b.record, batch: b });
    seen.add(b.record);
  }
  for (const id of task.records) {
    if (seen.has(id) || batchByRecord.has(id)) continue;
    seen.add(id);
    const record = atlas.getAs(id, 'record');
    const rk = record?.recordKind;
    const kind: NodeKind = rk === 'start' ? 'start' : rk === 'close' ? 'close' : rk === 'stop' ? 'stop' : rk === 'decision' ? 'decision' : 'record';
    nodes.push({ key: `r-${id}`, kind, day: record?.day ?? record?.fileDay, record, recordId: id });
  }
  const at = (n: TimelineNode) => n.record?.addedAt ?? '';
  nodes.sort((a, b) => {
    const da = a.day ?? '9999', db = b.day ?? '9999';
    if (da !== db) return da < db ? -1 : 1;
    // Same day: the start record first and the close record last; otherwise in the order added.
    const ra = a.kind === 'start' ? 0 : a.kind === 'close' ? 2 : 1;
    const rb = b.kind === 'start' ? 0 : b.kind === 'close' ? 2 : 1;
    if (ra !== rb) return ra - rb;
    if (a.batch && b.batch) return a.batch.n - b.batch.n;
    if (at(a) !== at(b)) return at(a) < at(b) ? -1 : 1;
    return NODE_RANK[a.kind] - NODE_RANK[b.kind];
  });
  return nodes;
}

// ------------------------------------------------------------------------------------------------
// Pull requests

export const BUILD_REPO = 'casxi-build';

export interface PrRow {
  id: EntityId;
  pr?: PullRequest;
  repo: string;
  number: number;
  impl: boolean;
  /** Batches that name the PR. */
  batches: number[];
  /** casxi-build PRs: the task's records they added. */
  addedRecords: HistoryRecord[];
}

const prParts = (id: EntityId) => {
  const m = /^(.+)#(\d+)$/.exec(id);
  return m ? { repo: m[1], number: Number(m[2]) } : { repo: '', number: 0 };
};

export function prRows(atlas: Atlas, task: Task): PrRow[] {
  const records = task.records.map(r => atlas.getAs(r, 'record')).filter((r): r is HistoryRecord => !!r);
  return task.prs.map(id => {
    const pr = atlas.getAs(id, 'pr');
    const { repo, number } = pr ? { repo: pr.repo, number: pr.number } : prParts(id);
    return {
      id,
      pr,
      repo,
      number,
      impl: repo !== BUILD_REPO,
      batches: task.batches.filter(b => b.prs.includes(id)).map(b => b.n),
      addedRecords: records.filter(r => r.addedBy === id),
    };
  });
}

/**
 * PRs that the task's records name but the task's own PR list does not: each record's own PRs of
 * other tasks, and the PRs it names only in passing (HistoryRecord.mentionedPrs: baselines, rebases,
 * citations, other batches' PRs).
 */
export function mentionedPrs(atlas: Atlas, task: Task): EntityId[] {
  const own = new Set(task.prs);
  const out = new Set<EntityId>();
  for (const r of task.records) {
    const rec = atlas.getAs(r, 'record');
    for (const p of [...(rec?.prs ?? []), ...(rec?.mentionedPrs ?? [])]) if (!own.has(p) && atlas.get(p)) out.add(p);
  }
  for (const b of task.batches) for (const p of b.prs) if (!own.has(p) && atlas.get(p)) out.add(p);
  return [...out];
}

/** The PRs a timeline node lists: its own (the batch's, or the record's own PRs) and the ones the
 *  record names only in passing, shown apart under 提及. */
export function nodePrs(rec: Pick<HistoryRecord, 'prs' | 'mentionedPrs'> | undefined, batch: Pick<Batch, 'prs'> | undefined): { own: EntityId[]; mentioned: EntityId[] } {
  const own = [...new Set(batch?.prs ?? rec?.prs ?? [])];
  const mine = new Set(own);
  const mentioned = [...new Set(rec?.mentionedPrs ?? [])].filter(p => !mine.has(p));
  return { own, mentioned };
}

export type BudgetScope = NonNullable<Task['budgetUse']>['scope'];

/** What the figure is of a task none of whose records writes `budget_used`: the PRs its scope counts (Task.budgetUse.scope). */
const BUDGET_SCOPE_LABEL: Record<BudgetScope, { short: string; long: string }> = {
  components: { short: '实现 PR 数', long: '已合并的实现仓库 PR 数，不含 koine 的 PR，不是预算用量；预算把 koine 的 PR 计入的，实际用量以关闭记录为准' },
  'with-build': { short: 'PR 预算', long: '实现仓库与 casxi-build 的 PR 都计' },
  build: { short: 'casxi-build PR', long: '只改 casxi-build，计 casxi-build 的 PR' },
};

/** What the budget figure shown is: the usage a record writes, else the PRs the scope counts. */
export const budgetLabel = (b: Pick<BudgetUse, 'scope' | 'stated'>): { short: string; long: string } =>
  b.stated ? { short: '预算用量', long: '记录写明的预算用量（budget_used）' } : BUDGET_SCOPE_LABEL[b.scope];

export interface BudgetUse {
  size?: string;
  cap?: number;
  capText?: string;
  scope: BudgetScope;
  /** The figure shown: the record's own statement of use when it writes one, else `counted`. */
  used: number;
  /** Merged batch PRs in the budget's scope (Task.budgetUse.prs; component PRs without it). */
  counted: number;
  prs: EntityId[];
  /** The latest figure a record of the task writes ("用 2 个"), which wins where present. */
  stated?: { used: number; limit?: number; text: string; record: EntityId };
  /** PRs in the scope that the records name but that are not merged PRs in the bundle (probes, closed). */
  unmerged: number;
  /** "用 n 个" as the 下一步 item writes it, when it says so. */
  usedAsWritten?: number;
  over: boolean;
  full: boolean;
}

const inScope = (scope: BudgetScope, id: EntityId) =>
  scope === 'build' ? id.startsWith(`${BUILD_REPO}#`) : scope === 'components' ? !id.startsWith(`${BUILD_REPO}#`) : true;

/**
 * PR budget use. Reads Task.budgetUse (scope from the unit of the budget cell; the merged batch PRs in that
 * scope; the record's own statement, which wins). Under as-of only the PRs and records of that day
 * count. Without budgetUse (older bundles): merged implementation PRs.
 */
export function budgetUse(atlas: Atlas, task: Task): BudgetUse {
  const bu = task.budgetUse;
  const scope: BudgetScope = bu?.scope ?? 'components';
  const have = new Set(task.prs);
  const merged = (p: EntityId) => !!atlas.getAs(p, 'pr')?.mergedAt;
  const scoped = [...new Set(task.prs.filter(p => inScope(scope, p)))];
  const prs = bu ? bu.prs.filter(p => have.has(p)) : scoped.filter(merged);
  const stated = bu?.stated && task.records.includes(bu.stated.record) ? bu.stated : undefined;
  const used = stated?.used ?? prs.length;
  const cap = stated?.limit ?? task.budget.prLimit;
  return {
    size: task.budget.size,
    cap,
    capText: task.budget.prLimitText,
    scope,
    used,
    counted: prs.length,
    prs,
    stated,
    unmerged: scoped.filter(p => !merged(p)).length,
    usedAsWritten: task.next?.used,
    over: cap !== undefined && used > cap,
    full: cap !== undefined && used === cap,
  };
}

// ------------------------------------------------------------------------------------------------
// ADRs, artifacts, proposals

export type AdrVia = 'record' | 'delivers' | 'same-pr';

/** How an ADR is the task's (Task.adrLinks[].via, plus 交付 naming the task's criteria). */
export const ADR_VIA_LABEL: Record<AdrVia, string> = {
  record: '由本任务的记录引入',
  delivers: '交付判据',
  'same-pr': '与本任务的记录同一 PR 加入',
};

export interface AdrRow {
  adr: Adr;
  /** Criteria keys of this task the ADR delivers. */
  delivers: string[];
  /** How it is the task's, in ADR_VIA_LABEL order. */
  via: AdrVia[];
  /** The record that introduces it (Task.adrLinks[].record). */
  record?: EntityId;
  /** The task's records introduce or decide it. */
  fromRecords: boolean;
}

/** ADR existed at the atlas's as-of day (always true for the latest atlas). */
function adrExisted(atlas: Atlas, adr: Adr): boolean {
  const day = (atlas as { asOf?: Day }).asOf;
  if (!day) return true;
  return adr.created?.t ? dayOf(adr.created.t) <= day : !adr.day || adr.day <= day;
}

/**
 * The task's ADRs: Task.adrs (introduced or decided by the task's own records, or added in the same
 * casxi-build PR as one of them and naming the task; Task.adrLinks says which) and the ADRs whose
 * 交付 names the task's criteria. Other ADRs its records name are not credited (a record about
 * several tasks, a planning record, a citation): see recordAdrMentions.
 */
export function adrRows(atlas: Atlas, task: Task): AdrRow[] {
  const ids = new Set<EntityId>(task.adrs);
  const crit = new Set(task.criteria);
  const delivers = new Map<EntityId, Set<string>>();
  const key = (cid: EntityId) => cid.split('#').pop() ?? cid;
  const deliver = (adr: EntityId, cid: EntityId) => {
    ids.add(adr);
    let k = delivers.get(adr);
    if (!k) delivers.set(adr, (k = new Set()));
    k.add(key(cid));
  };
  for (const cid of task.criteria) for (const e of atlas.edgesTo.get(cid) ?? []) if (e.kind === 'delivers') deliver(e.from, cid);
  for (const a of atlas.ofKind('adr')) for (const d of a.delivers ?? []) if (crit.has(d)) deliver(a.id, d);
  const links = new Map((task.adrLinks ?? []).map(l => [l.adr, l]));
  const out: AdrRow[] = [];
  for (const id of ids) {
    const adr = atlas.getAs(id, 'adr');
    if (!adr || !adrExisted(atlas, adr)) continue;
    const keys = [...(delivers.get(id) ?? [])].sort(byCriterionKey);
    const link = links.get(id);
    const via = new Set<AdrVia>(link?.via ?? (task.adrs.includes(id) ? ['record'] : []));
    if (keys.length) via.add('delivers');
    const ordered = (['record', 'same-pr', 'delivers'] as AdrVia[]).filter(v => via.has(v));
    out.push({ adr, delivers: keys, via: ordered, record: link?.record, fromRecords: via.has('record') || via.has('same-pr') });
  }
  return out.sort((a, b) => a.adr.number - b.adr.number);
}

/** ADRs the task's records name that the task is not credited with (other tasks' decisions in a
 *  shared record, planning records, citations): listed apart, muted, like 另提及 PRs. */
export function recordAdrMentions(atlas: Atlas, task: Task, credited: AdrRow[]): EntityId[] {
  const have = new Set(credited.map(r => r.adr.id));
  const out = new Set<EntityId>();
  for (const r of task.records) {
    const rec = atlas.getAs(r, 'record');
    for (const a of [...(rec?.adrs ?? []), ...(rec?.citedAdrs ?? [])]) {
      const adr = atlas.getAs(a, 'adr');
      if (adr && !have.has(a) && adrExisted(atlas, adr)) out.add(a);
    }
  }
  return [...out].sort((a, b) => (atlas.getAs(a, 'adr')?.number ?? 0) - (atlas.getAs(b, 'adr')?.number ?? 0));
}

export const byCriterionKey = (a: string, b: string) => {
  const na = Number(/\d+/.exec(a)?.[0] ?? 0), nb = Number(/\d+/.exec(b)?.[0] ?? 0);
  return na - nb || a.localeCompare(b);
};

export interface ArtifactRow {
  repo: string;
  path: string;
  sha?: string;
  /** No commit written: a naming record's merge in that repository (artifactPin). */
  pin?: ArtifactPin;
  roles: string[];
  records: EntityId[];
  /** In-site entity for casxi-build files. */
  entity?: EntityId;
}

/** Commit a file named without one is linked at: a merge of the record that names it. */
export interface ArtifactPin {
  sha: string;
  record: EntityId;
  /** The PR whose merge it is, when git knows it. */
  pr?: EntityId;
}

/**
 * Where to link a file that records name without a commit (shared/model.ts Artifact): the naming
 * record's last merge in the file's repository (HistoryRecord.merges, in the record's order), where
 * the extractor checks that the file exists (extractor/artifacts.ts); else undefined, and the link
 * goes to the head that was read ("@最新"), where it checks it too. A merge that git knows as the
 * merge of a PR that is not one of the record's own (HistoryRecord.prs) is skipped: older bundles
 * also list merges a record names for context (summary carry-over, a rebase onto another task's
 * merge), where the file may not exist. With several naming records, the last that merged there.
 */
export function artifactPin(atlas: Atlas, records: readonly (EntityId | undefined)[], repo: string): ArtifactPin | undefined {
  for (let i = records.length - 1; i >= 0; i--) {
    const rec = atlas.getAs(records[i], 'record');
    if (!rec) continue;
    for (let j = rec.merges.length - 1; j >= 0; j--) {
      const id = rec.merges[j];
      const c = atlas.getAs(id, 'commit');
      const sha = c ? (c.repo === repo ? c.sha : undefined) : id.startsWith(`${repo}@`) ? id.slice(repo.length + 1) : undefined;
      if (!sha || (c?.pr && !rec.prs.includes(c.pr))) continue;
      return { sha, record: rec.id, ...(c?.pr ? { pr: c.pr } : {}) };
    }
  }
  return undefined;
}

export function artifactRows(atlas: Atlas, task: Task): ArtifactRow[] {
  const m = new Map<string, ArtifactRow>();
  const add = (a: Artifact) => {
    const k = `${a.repo}:${a.path}`;
    let row = m.get(k);
    if (!row) {
      row = { repo: a.repo, path: a.path, roles: [], records: [] };
      if (a.repo === BUILD_REPO) row.entity = atlas.entityByPath.get(a.path)?.id ?? atlas.docByPath.get(a.path)?.id;
      m.set(k, row);
    }
    if (a.sha && !row.sha) row.sha = a.sha;
    if (a.role && !row.roles.includes(a.role)) row.roles.push(a.role);
    if (a.record && !row.records.includes(a.record)) row.records.push(a.record);
  };
  task.artifacts.forEach(add);
  for (const row of m.values()) if (!row.sha) row.pin = artifactPin(atlas, row.records, row.repo);
  return [...m.values()].sort((a, b) => a.repo.localeCompare(b.repo) || a.path.localeCompare(b.path));
}

/**
 * Short label of a record ("开工记录", "批 2 记录", "关闭记录"). A single record (ADR-0083) is always its task's batch 1,
 * so its label names no batch (koine/0.3/A05/T07 D5, 0.3's DD-421).
 */
export function recordShortLabel(rec: HistoryRecord | undefined): string | undefined {
  if (!rec) return undefined;
  switch (rec.recordKind) {
    case 'start': return '开工记录';
    case 'close': return rec.batch !== undefined ? `关闭记录（批 ${rec.batch}）` : '关闭记录';
    case 'single': return '单份记录';
    case 'batch': return rec.batch !== undefined ? `批 ${rec.batch} 记录` : '批次记录';
    case 'stop': return '停止记录';
    case 'plan-change': return '计划变更';
    case 'decision': return '决策记录';
    case 'owner-pause': return '负责人暂停';
    default: return undefined;
  }
}

export function proposalsOf(atlas: Atlas, task: Task): Doc[] {
  const out: Doc[] = [];
  for (const d of atlas.docs.values()) {
    if (d.proposal && (d.proposal.task === task.id || d.proposal.tasks.includes(task.id))) out.push(d);
  }
  for (const a of task.artifacts) {
    if (a.role !== 'proposal' || a.repo !== BUILD_REPO) continue;
    const d = atlas.docByPath.get(a.path);
    if (d && !out.includes(d)) out.push(d);
  }
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

// ------------------------------------------------------------------------------------------------
// Findings

export type FindingRelation = 'registered' | 'owned' | 'rejected' | 'rewritten' | 'deleted' | 'suggested' | 'resolved';

export interface FindingRow {
  f: Finding;
  relations: FindingRelation[];
  /** Batch that registered it (0 = start record). */
  batch?: number;
  record?: EntityId;
}

export function findingRows(atlas: Atlas, task: Task): FindingRow[] {
  const rows = new Map<EntityId, FindingRow>();
  const get = (id: EntityId) => {
    let r = rows.get(id);
    if (!r) {
      const f = atlas.getAs(id, 'finding');
      if (!f) return undefined;
      r = { f, relations: [] };
      rows.set(id, r);
    }
    return r;
  };
  const rel = (r: FindingRow | undefined, x: FindingRelation) => {
    if (r && !r.relations.includes(x)) r.relations.push(x);
  };
  const regBatch = new Map<EntityId, { batch?: number; record: EntityId }>();
  for (const b of task.batches) for (const f of b.findings) if (!regBatch.has(f)) regBatch.set(f, { batch: b.n, record: b.record });
  for (const rid of task.records) {
    const rec = atlas.getAs(rid, 'record');
    if (!rec) continue;
    for (const f of rec.findings) if (!regBatch.has(f)) regBatch.set(f, { batch: rec.recordKind === 'start' ? 0 : rec.batch, record: rid });
    for (const f of rec.resolves) rel(get(f), 'resolved');
  }
  // The join lists findings registered by the task's records or attributed to it as source.
  for (const id of task.findings) rel(get(id), 'registered');
  for (const ev of task.findingEvents ?? []) {
    const r = get(ev.finding);
    rel(r, ev.event === 'registered' ? 'registered' : ev.event);
  }
  for (const f of atlas.ofKind('finding')) {
    if (f.ownerTasks.includes(task.id)) rel(get(f.id), 'owned');
    // 建议归属 names the task only to say it did not take the finding (开工时拒绝, 不纳入, 不承接).
    if (f.rejectedBy?.includes(task.id)) rel(get(f.id), 'rejected');
  }
  for (const [id, where] of regBatch) {
    const r = rows.get(id);
    if (r) {
      r.batch = where.batch;
      r.record = where.record;
    }
  }
  for (const r of rows.values()) if (r.batch === undefined && r.f.sourceTask === task.id && r.f.sourceBatch !== undefined) r.batch = r.f.sourceBatch;
  const num = (f: Finding) => Number(/\d+/.exec(f.number)?.[0] ?? 0);
  return [...rows.values()].sort((a, b) => a.f.number.slice(0, 2).localeCompare(b.f.number.slice(0, 2)) || num(a.f) - num(b.f));
}

export const OPEN_FINDING = new Set<Finding['state']>(['open', 'awaiting-owner', 'unknown']);

// ------------------------------------------------------------------------------------------------
// Dependencies and cross-project edges

export interface EdgeRow {
  other: EntityId;
  edge: Edge;
  /** Outgoing rows: the criterion of this task the edge starts at. Incoming rows: the criterion of
   *  the other task it starts at. */
  via?: string;
  /** Incoming rows that end at one of this task's criteria: that criterion's key. */
  localKey?: string;
}

export interface DepGroups {
  upstream: EntityId[];
  downstream: EntityId[];
  handoffOut: EdgeRow[];
  handoffIn: EdgeRow[];
  crossRefOut: EdgeRow[];
  crossRefIn: EdgeRow[];
  prereqOut: EdgeRow[];
  prereqIn: EdgeRow[];
}

export function depGroups(atlas: Atlas, task: Task): DepGroups {
  const id = task.id;
  const out = atlas.edgesFrom.get(id) ?? [];
  const inn = atlas.edgesTo.get(id) ?? [];
  const of = (es: Edge[], kind: EdgeKind, dir: 'out' | 'in'): EdgeRow[] =>
    es.filter(e => e.kind === kind).map(e => ({ other: dir === 'out' ? e.to : e.from, edge: e }));
  const prereqOut: EdgeRow[] = of(out, 'criterion-prereq', 'out');
  const crossRefOut: EdgeRow[] = of(out, 'cross-ref', 'out');
  const inRow = (e: Edge, localKey?: string): EdgeRow => ({
    other: e.from.split('#')[0], edge: e, via: e.from.includes('#') ? e.from.split('#').pop() : undefined, localKey,
  });
  const prereqIn: EdgeRow[] = of(inn, 'criterion-prereq', 'in').map(r => inRow(r.edge));
  const crossRefIn: EdgeRow[] = of(inn, 'cross-ref', 'in').map(r => inRow(r.edge));
  // Edges at the task's criteria: their prerequisites and supplies (消费方 tables start at a
  // criterion), and other tasks' criteria waiting on one of them.
  for (const cid of task.criteria) {
    const key = cid.split('#').pop();
    for (const e of atlas.edgesFrom.get(cid) ?? []) {
      if (e.kind === 'criterion-prereq') prereqOut.push({ other: e.to, edge: e, via: key });
      else if (e.kind === 'cross-ref') crossRefOut.push({ other: e.to, edge: e, via: key });
    }
    for (const e of atlas.edgesTo.get(cid) ?? []) {
      if (e.kind === 'criterion-prereq') prereqIn.push(inRow(e, key));
      else if (e.kind === 'cross-ref') crossRefIn.push(inRow(e, key));
    }
  }
  const downstream = uniq(inn.filter(e => e.kind === 'depends').map(e => e.from));
  return {
    upstream: task.deps,
    downstream,
    handoffOut: of(out, 'handoff', 'out'),
    handoffIn: of(inn, 'handoff', 'in'),
    crossRefOut,
    crossRefIn,
    prereqOut,
    prereqIn,
  };
}

export function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

/** Group edge rows that share one label (a 不含 cell names several tasks in one clause). */
export function groupByLabel(rows: EdgeRow[]): { label?: string; structured: boolean; rows: EdgeRow[] }[] {
  const m = new Map<string, { label?: string; structured: boolean; rows: EdgeRow[] }>();
  for (const r of rows) {
    const k = `${r.edge.label ?? ''}\u0000${r.via ?? ''}\u0000${r.localKey ?? ''}`;
    const g = m.get(k);
    if (g) g.rows.push(r);
    else m.set(k, { label: r.edge.label, structured: r.edge.structured, rows: [r] });
  }
  return [...m.values()];
}

// ------------------------------------------------------------------------------------------------
// Time

export function daysBetween(a: Day, b: Day): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
}

/** Calendar days spent, counting both ends ("2026-11-10" → "2026-11-10" is 1 day). */
export function durationDays(start?: Day, end?: Day): number | undefined {
  if (!start || !end) return undefined;
  const n = daysBetween(start, end);
  return n >= 0 ? n + 1 : undefined;
}

/** The day the page reads the data at: the as-of day of an as-of atlas, else the bundle's day. */
export function dataDay(atlas: Atlas): Day {
  return (atlas as { asOf?: Day }).asOf ?? dayOf(atlas.core.generatedAt);
}

/** State of a status history at the end of `day` (undefined before the row existed). */
export function statusAt(history: StatusChange[], day: Day): { work?: Work; result?: Result; removed?: boolean; change?: StatusChange } | undefined {
  let cur: StatusChange | undefined;
  let work: Work | undefined;
  let result: Result | undefined;
  for (const h of history) {
    if (dayOf(h.t) > day) break;
    cur = h;
    if (h.work) work = h.work;
    if (h.result) result = h.result;
  }
  if (!cur) return undefined;
  return { work, result, removed: cur.removed, change: cur };
}

// ------------------------------------------------------------------------------------------------
// Rows in source documents

/** Split a Markdown table row on unescaped "|" (outer pipes dropped). */
export function splitRow(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let code = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && line[i + 1] === '|') {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '`') code = !code;
    if (ch === '|' && !code) {
      cells.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur);
  const t = cells.map(c => c.trim());
  if (t.length && t[0] === '') t.shift();
  if (t.length && t[t.length - 1] === '') t.pop();
  return t;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** 1-based line of the table row whose first cell is the id (status page task rows). */
export function findIdRow(text: string, id: string): number | undefined {
  const re = new RegExp(`^\\|\\s*\`?${esc(id)}\`?\\s*\\|`);
  const lines = text.split(/\r?\n/);
  const i = lines.findIndex(l => re.test(l));
  return i >= 0 ? i + 1 : undefined;
}

/** 1-based line of the 推进队列 row "| n | `id` | … |". */
export function findQueueRow(text: string, id: string, queue?: number): number | undefined {
  const re = new RegExp(`^\\|\\s*${queue ?? '\\d+'}\\s*\\|\\s*\`?${esc(id)}\`?\\s*\\|`);
  const lines = text.split(/\r?\n/);
  const i = lines.findIndex(l => re.test(l));
  return i >= 0 ? i + 1 : undefined;
}

/** 1-based line of the 下一步 list item naming the id (after the 下一步 heading). */
export function findNextItem(text: string, id: string): number | undefined {
  const lines = text.split(/\r?\n/);
  const h = lines.findIndex(l => /^#{2,3}\s+下一步/.test(l));
  if (h < 0) return undefined;
  for (let i = h + 1; i < lines.length; i++) {
    if (/^#{1,3}\s/.test(lines[i])) break;
    if (/^\s*(\d+\.|[-*])\s/.test(lines[i]) && lines[i].includes(id)) return i + 1;
  }
  return undefined;
}

/**
 * The documents that hold a task's rows besides its plan row. In a stage split by milestone
 * (ADR-0066 decisions 2, 3) the plan row is on the plan's milestone page, the 推进队列 stays on the
 * plan's index page (the version's plan), the status row is on the status page's milestone page
 * beside it (`<page>-<milestone>.md`, the milestone's last ID segment in lower case, as the slice
 * reads it) and 下一步 stays on the index page (the version's status page). Unsplit, the milestone
 * status page is absent and the version's plan is the page of the plan row.
 */
export interface TaskRowDocs {
  /** The page of the task's plan row (task.src). */
  plan?: Doc;
  /** The version's plan. */
  versionPlan?: Doc;
  /** The milestone page of the version's status page, when the bundle has one. */
  milestoneStatus?: Doc;
  /** The version's status page. */
  status?: Doc;
}

export function taskRowDocs(atlas: Atlas, task: Task): TaskRowDocs {
  const version = atlas.getAs(task.version, 'version');
  const page = version?.statusPage;
  const segment = task.milestone?.split('/').at(-1)?.toLowerCase();
  return {
    plan: atlas.docFor(task.id),
    versionPlan: version?.plan ? atlas.docs.get(version.plan) : undefined,
    milestoneStatus: segment && page?.endsWith('.md') ? atlas.docs.get(`${page.slice(0, -'.md'.length)}-${segment}.md`) : undefined,
    status: page ? atlas.docs.get(page) : undefined,
  };
}

/**
 * A task's status row, 推进队列 row and 下一步 item, each on the first of its documents whose text
 * has it: the status row on the milestone status page, then the status page; the queue row on the
 * page of the plan row, the version's plan, then the status page; the 下一步 item on the status
 * page. `text` gives a document's text, undefined while it is not loaded.
 */
export function locateTaskRows(
  task: Pick<Task, 'id' | 'queue'>, docs: TaskRowDocs, text: (doc: Doc) => string | undefined,
): { status?: { doc: Doc; line: number }; queue?: { doc: Doc; line: number }; next?: { doc: Doc; line: number } } {
  const first = (order: (Doc | undefined)[], find: (t: string) => number | undefined) => {
    for (const doc of order) {
      const t = doc ? text(doc) : undefined;
      const line = t ? find(t) : undefined;
      if (doc && line) return { doc, line };
    }
    return undefined;
  };
  const status = first([docs.milestoneStatus, docs.status], t => findIdRow(t, task.id));
  const queue = task.queue === undefined ? undefined : first([docs.plan, docs.versionPlan, docs.status], t => findQueueRow(t, task.id, task.queue));
  const next = first([docs.status], t => findNextItem(t, task.id));
  return { ...(status ? { status } : {}), ...(queue ? { queue } : {}), ...(next ? { next } : {}) };
}

/** Header row of the table that contains `line` (1-based), for transposing a row. */
export function tableHeaderOf(text: string, line: number): string[] | undefined {
  const lines = text.split(/\r?\n/);
  let i = line - 1;
  while (i > 0 && lines[i - 1].trim().startsWith('|')) i--;
  const head = lines[i];
  const sep = lines[i + 1];
  if (!head?.trim().startsWith('|') || !sep || !/^\s*\|?\s*:?-{3,}/.test(sep)) return undefined;
  return splitRow(head);
}

/** Short form of a work id relative to another (same version → "F03/T09"). */
export function shortWorkId(id: EntityId, relativeTo?: EntityId): string {
  if (!relativeTo) return id;
  const a = id.split('/');
  const b = relativeTo.split('/');
  if (a.length >= 3 && b.length >= 2 && a[0] === b[0] && a[1] === b[1]) return a.slice(2).join('/');
  return id;
}

// ------------------------------------------------------------------------------------------------
// Task summaries (milestone and checkpoint tables)

export interface TaskSummary {
  task: Task;
  criteria: CriteriaSummary;
  /** Per-criterion ratios for the strip. */
  ratios: { checked: boolean; ratio: number }[];
  budget: BudgetUse;
  findings: number;
  batches: number;
}

/** Finding ids by owner task (one pass over all findings). */
export function ownedFindingIndex(atlas: Atlas): Map<EntityId, EntityId[]> {
  const m = new Map<EntityId, EntityId[]>();
  for (const f of atlas.ofKind('finding')) for (const t of f.ownerTasks) m.set(t, [...(m.get(t) ?? []), f.id]);
  return m;
}

export function taskSummary(atlas: Atlas, task: Task, owned: Map<EntityId, EntityId[]>): TaskSummary {
  const rows = criterionRows(atlas, task);
  return {
    task,
    criteria: criteriaSummary(rows),
    ratios: rows.map(r => ({ checked: r.checked, ratio: r.ratio })),
    budget: budgetUse(atlas, task),
    findings: new Set([...task.findings, ...(owned.get(task.id) ?? [])]).size,
    batches: task.batches.length,
  };
}

/** Milestone-level dependency summary: other milestones its tasks wait on / that wait on it. */
export interface MilestoneLink {
  milestone: EntityId;
  edges: number;
  /** Tasks of this milestone involved. */
  local: EntityId[];
  /** Tasks of the other milestone involved. */
  remote: EntityId[];
}

export function milestoneLinks(atlas: Atlas, taskIds: EntityId[]): { upstream: MilestoneLink[]; downstream: MilestoneLink[]; internal: number } {
  const mine = new Set(taskIds);
  const msOf = (id: EntityId) => atlas.getAs(id, 'task')?.milestone ?? (atlas.get(id)?.kind === 'milestone' ? id : undefined);
  const up = new Map<EntityId, MilestoneLink>();
  const down = new Map<EntityId, MilestoneLink>();
  let internal = 0;
  const add = (m: Map<EntityId, MilestoneLink>, ms: EntityId, local: EntityId, remote: EntityId) => {
    let l = m.get(ms);
    if (!l) m.set(ms, (l = { milestone: ms, edges: 0, local: [], remote: [] }));
    l.edges++;
    if (!l.local.includes(local)) l.local.push(local);
    if (!l.remote.includes(remote)) l.remote.push(remote);
  };
  for (const id of taskIds) {
    for (const e of atlas.edgesFrom.get(id) ?? []) {
      if (e.kind !== 'depends') continue;
      if (mine.has(e.to)) {
        internal++;
        continue;
      }
      const ms = msOf(e.to);
      if (ms) add(up, ms, id, e.to);
    }
    for (const e of atlas.edgesTo.get(id) ?? []) {
      if (e.kind !== 'depends' || mine.has(e.from)) continue;
      const ms = msOf(e.from);
      if (ms) add(down, ms, id, e.from);
    }
  }
  const sort = (xs: MilestoneLink[]) => xs.sort((a, b) => b.edges - a.edges || a.milestone.localeCompare(b.milestone));
  return { upstream: sort([...up.values()]), downstream: sort([...down.values()]), internal };
}

/** Cross-project relations (any kind but depends) starting or ending at any of the tasks or their criteria. */
export function crossProjectEdges(atlas: Atlas, taskIds: EntityId[], project: string): { edge: Edge; local: EntityId; other: EntityId }[] {
  const out: { edge: Edge; local: EntityId; other: EntityId }[] = [];
  const seen = new Set<string>();
  const push = (edge: Edge, local: EntityId, other: EntityId) => {
    const base = other.split('#')[0];
    const p = atlas.get(base)?.project ?? base.split('/')[0];
    if (p === project) return;
    const k = `${edge.kind}|${local}|${base}|${edge.label ?? ''}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ edge, local, other: base });
  };
  for (const id of taskIds) {
    const t = atlas.getAs(id, 'task');
    const ids = [id, ...(t?.criteria ?? [])];
    for (const x of ids) {
      for (const e of atlas.edgesFrom.get(x) ?? []) if (e.kind !== 'depends') push(e, id, e.to);
      for (const e of atlas.edgesTo.get(x) ?? []) if (e.kind !== 'depends') push(e, id, e.from);
    }
  }
  return out;
}
