// Derived views of a task (and of milestones and checkpoints built from tasks). Pure functions over
// the Atlas: no React, no fetching. The task page, the milestone and checkpoint task tables and the
// criterion page all read their numbers from here, so they always agree.

import type {
  Adr, Artifact, Batch, Criterion, Day, Doc, Edge, EdgeKind, EntityId, Finding, HistoryRecord, PullRequest, Result,
  StatusChange, Task, Work,
} from '@shared/model';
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
  /** The tick was read outside a batch criteria line. */
  via?: TickVia;
}

export interface CriterionRow {
  c: Criterion;
  checked: boolean;
  /** Latest counter progress (by batch order). */
  latest?: Criterion['progress'][number];
  /** Ratio 0..1 for the meter: 1 when checked, else the latest counter, else 0. */
  ratio: number;
  cells: CriterionCell[];
}

export function criteriaOf(atlas: Atlas, task: Task): Criterion[] {
  return task.criteria.map(id => atlas.getAs(id, 'criterion')).filter((c): c is Criterion => !!c);
}

export function sortedBatches(task: Task): Batch[] {
  return [...task.batches].sort((a, b) => a.n - b.n);
}

/** "8/16" → [8, 16]; "7/28、1/4" → sums [8, 32]. */
export function parseFraction(s: string | undefined): { done: number; total: number } | undefined {
  if (!s) return undefined;
  let done = 0;
  let total = 0;
  let any = false;
  for (const m of s.matchAll(/(\d+)\s*\/\s*(\d+)/g)) {
    done += Number(m[1]);
    total += Number(m[2]);
    any = true;
  }
  return any && total > 0 ? { done, total } : undefined;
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
  const cols = columns ?? matrixColumns(atlas, task, criteria);
  return criteria.map(c => {
    const progress = [...c.progress].sort((a, b) => (a.batch ?? 0) - (b.batch ?? 0));
    const latest = progress[progress.length - 1];
    const checked = !!c.checked;
    const tickedAt = cols.findIndex(col => col.checked.includes(c.key));
    const cells: CriterionCell[] = cols.map((col, i) => {
      if (i === tickedAt) return { col, state: 'checked', via: col.stated[c.key] };
      if (checked && tickedAt >= 0 && i > tickedAt) return { col, state: 'done' };
      const b = col.batch;
      const p = progress.find(x => x.record === col.record) ?? (b ? progress.find(x => x.batch === b.n) : undefined);
      const raw = b?.progress[c.key];
      if (p || raw) {
        const f = p ? { done: p.done, total: p.total } : parseFraction(raw);
        return { col, state: 'progress', done: f?.done, total: f?.total, text: p?.text ?? raw };
      }
      return { col, state: 'none' };
    });
    const ratio = checked ? 1 : latest && latest.total > 0 ? Math.min(1, latest.done / latest.total) : 0;
    return { c, checked, latest, ratio, cells };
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
    inProgress: rows.filter(r => !r.checked && r.ratio > 0).length,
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

/** PRs that the task's records name but the task's own PR list does not (other tasks, citations). */
export function mentionedPrs(atlas: Atlas, task: Task): EntityId[] {
  const own = new Set(task.prs);
  const out = new Set<EntityId>();
  for (const r of task.records) {
    const rec = atlas.getAs(r, 'record');
    for (const p of rec?.prs ?? []) if (!own.has(p) && atlas.get(p)) out.add(p);
  }
  for (const b of task.batches) for (const p of b.prs) if (!own.has(p) && atlas.get(p)) out.add(p);
  return [...out];
}

export interface BudgetUse {
  size?: string;
  cap?: number;
  capText?: string;
  /** Distinct merged implementation PRs (component repositories) in the task's PR list. */
  used: number;
  /** Implementation PRs the records name that are not merged PRs in the bundle (probes, closed). */
  unmerged: number;
  /** "用 n 个" as the 下一步 item writes it, when it says so. */
  usedAsWritten?: number;
  over: boolean;
  full: boolean;
}

export function budgetUse(atlas: Atlas, task: Task): BudgetUse {
  const impl = [...new Set(task.prs.filter(p => !p.startsWith(`${BUILD_REPO}#`)))];
  const used = impl.filter(p => !!atlas.getAs(p, 'pr')?.mergedAt).length;
  const cap = task.budget.prLimit;
  return {
    size: task.budget.size,
    cap,
    capText: task.budget.prLimitText,
    used,
    unmerged: impl.length - used,
    usedAsWritten: task.next?.used,
    over: cap !== undefined && used > cap,
    full: cap !== undefined && used === cap,
  };
}

// ------------------------------------------------------------------------------------------------
// ADRs, artifacts, proposals

export interface AdrRow {
  adr: Adr;
  /** Criteria keys of this task the ADR delivers. */
  delivers: string[];
  /** The task's records introduce or decide it. */
  fromRecords: boolean;
}

export function adrRows(atlas: Atlas, task: Task): AdrRow[] {
  const ids = new Set<EntityId>(task.adrs);
  const crit = new Set(task.criteria);
  const delivers = new Map<EntityId, string[]>();
  for (const cid of task.criteria) {
    for (const e of atlas.edgesTo.get(cid) ?? []) {
      if (e.kind !== 'delivers') continue;
      ids.add(e.from);
      const key = cid.split('#').pop() ?? cid;
      delivers.set(e.from, [...(delivers.get(e.from) ?? []), key]);
    }
  }
  for (const r of task.records) for (const a of atlas.getAs(r, 'record')?.adrs ?? []) ids.add(a);
  const out: AdrRow[] = [];
  for (const id of ids) {
    const adr = atlas.getAs(id, 'adr');
    if (!adr) continue;
    const keys = new Set(delivers.get(id) ?? []);
    for (const d of adr.delivers ?? []) if (crit.has(d)) keys.add(d.split('#').pop() ?? d);
    out.push({ adr, delivers: [...keys].sort(byCriterionKey), fromRecords: task.adrs.includes(id) });
  }
  return out.sort((a, b) => a.adr.number - b.adr.number);
}

export const byCriterionKey = (a: string, b: string) => {
  const na = Number(/\d+/.exec(a)?.[0] ?? 0), nb = Number(/\d+/.exec(b)?.[0] ?? 0);
  return na - nb || a.localeCompare(b);
};

export interface ArtifactRow {
  repo: string;
  path: string;
  sha?: string;
  /** No commit written: the task's last merge commit in that repository (inferred). */
  pin?: string;
  roles: string[];
  records: EntityId[];
  /** In-site entity for casxi-build files. */
  entity?: EntityId;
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
  for (const row of m.values()) if (!row.sha) row.pin = lastMerge(atlas, sortedBatches(task).flatMap(b => b.merges), row.repo);
  return [...m.values()].sort((a, b) => a.repo.localeCompare(b.repo) || a.path.localeCompare(b.path));
}

/** Full SHA of the last merge commit in `repo` among commit ids ("krepi@dc973a0"), in order. */
export function lastMerge(atlas: Atlas, merges: EntityId[], repo: string): string | undefined {
  for (let i = merges.length - 1; i >= 0; i--) {
    const c = atlas.getAs(merges[i], 'commit');
    if (c && c.repo === repo) return c.sha;
    if (!c && merges[i].startsWith(`${repo}@`)) return merges[i].slice(repo.length + 1);
  }
  return undefined;
}

/** Short label of a record ("开工记录", "批 2 记录", "关闭记录"). */
export function recordShortLabel(rec: HistoryRecord | undefined): string | undefined {
  if (!rec) return undefined;
  switch (rec.recordKind) {
    case 'start': return '开工记录';
    case 'close': return rec.batch !== undefined ? `关闭记录（批 ${rec.batch}）` : '关闭记录';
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

export type FindingRelation = 'registered' | 'owned' | 'rewritten' | 'deleted' | 'suggested' | 'resolved';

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
  /** The criterion of this task the edge starts at (criterion-prereq). */
  via?: string;
}

export interface DepGroups {
  upstream: EntityId[];
  downstream: EntityId[];
  handoffOut: EdgeRow[];
  handoffIn: EdgeRow[];
  takesOverOut: EdgeRow[];
  takesOverIn: EdgeRow[];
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
  for (const cid of task.criteria) {
    for (const e of atlas.edgesFrom.get(cid) ?? []) {
      if (e.kind === 'criterion-prereq') prereqOut.push({ other: e.to, edge: e, via: cid.split('#').pop() });
    }
  }
  const prereqIn = of(inn, 'criterion-prereq', 'in').map(r => ({ ...r, via: r.other.includes('#') ? r.other.split('#').pop() : undefined, other: r.other.split('#')[0] }));
  const downstream = uniq(inn.filter(e => e.kind === 'depends').map(e => e.from));
  return {
    upstream: task.deps,
    downstream,
    handoffOut: of(out, 'handoff', 'out'),
    handoffIn: of(inn, 'handoff', 'in'),
    takesOverOut: of(out, 'takes-over', 'out'),
    takesOverIn: of(inn, 'takes-over', 'in'),
    crossRefOut: of(out, 'cross-ref', 'out'),
    crossRefIn: of(inn, 'cross-ref', 'in'),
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
    const k = `${r.edge.label ?? ''}\u0000${r.via ?? ''}`;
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
