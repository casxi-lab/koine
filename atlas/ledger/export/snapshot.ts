// The snapshots the export writes under `snapshot/<project>-<stage>/` on the `ledger` branch
// (koine's docs/governance/metadata.md, 导出、对账与重建 and T56–T61; inventory rows 70–72 and 91): from the
// projection's main group (the shadow group's trial writes are for comparison, 三种模式; they are in
// the exported events) and a few values the projection does not keep (Extras: when a decision was
// asked and answered; the `until` of a stop, read by stopUntils of atlas/shared/ledger/wait.ts).
// - tasks.tsv (T56): one row per task with events, and per task of the plan without events
//   (PLANNED, NOT RUN); the plan's tasks and the `slot` column come from the injected plan view and
//   active-slot function (koine/0.3/A03/T01: ledger/plan.ts and atlas/shared/ledger/next.ts, through
//   `slots`, which also gives the `wait` and `work_state` the function reads: an idle reserved row is
//   PLANNED, a started task out of the slots BLOCKED). While they answer undefined the file is not
//   written. `batch` is next.ts's `currentBatch` on the stage's plan (`plan`), the same the next-step
//   function and the guards take: a task that ran batches before its project's import holds no batch
//   event for them, and its records give the batch (0.3's DD-277; koine/0.3/A05/T03 D2).
// - decisions.tsv (T57), leases.tsv (T58), notices.tsv (T59) and slots.tsv (T60, only after a
//   `slots.set`): in the directory of the project's current stage, from the effectivity table (T55).
//   T57's `recorded_in` is where the decision is recorded, from the injected `recordedIn`: the
//   reconciler derives it from the merged records' `resolves` and the ADRs' `concludes`, and it is
//   not stored in the ledger (DD-222, OD-D284; koine/0.3/A05/T01). `-` while it does not know.
// - findings.tsv (T61; the plan change of 2026-12-05, DD-213, row 91): in the directory of the
//   project's current stage, one row per finding the injected findings projection gives for the
//   project, from the main group (all its findings, of earlier stages too, ADR-0082 decision 9),
//   ordered by number; the agent injects atlas/shared/ledger/findings.ts's findingRows over the
//   projection's findings (koine/0.3/A03/T01 batch 3). While it answers undefined the file is not written.
// - status.md: the page the injected renderer gives (koine/0.3/A05/T02, ledger/import/render.ts, from
//   the imported facts and the main group, its tasks' work states T56's, given in `tables`; DD-352; a
//   switched project's milestone and task tables from that T56, the claims and the events, its head then
//   carrying DERIVED_MARK, koine/0.3/A05/T06 D3), written only when its head says that the ledger
//   generated it and it is not authoritative.
// None of these files of a project's current stage is written while the ledger holds the rows of another stage's page
// (koine/0.4/A05/T01, 0.3's DD-368): the mirror imports a page that changed stage at its merge, and the stage above may
// still be the one it left, so the next stage's rows went into the directory of the stage left, over its last content.
// Only of a project not switched: once it is, nothing is imported.
// The columns of each table and their order are those of T56–T61 in the metadata.md the agent read
// on main (inventory row 70: no second list of columns); the constants below are only the columns
// the export knows how to fill. A column of main it does not know leaves that table unwritten, with
// a note, until the export learns it.
// The `wait` of T56 (verification L-f of batch 2) is shownWait of atlas/shared/ledger/wait.ts, the
// one copy koine/0.3/A03/T01's function uses too: `owner-pause`, else `stopped` (with the stop's
// `until`), else the set wait, else `not-in-slot` (then BLOCKED). The `next` of T58 skips the numbers the agent
// handed to sessions and no event names yet (review L2; injected as `taken`).

import { genesisFacts } from '../../shared/ledger/genesis.ts';
import { splitNumber } from '../../shared/ledger/guards.ts';
import { byCodePoint, groupOfEvent, slotsOf, type Group, type LedgerEvent, type Projection, type TaskState } from '../../shared/ledger/projection.ts';
import { isSharedPrefix, type LedgerSpec } from '../../shared/ledger/spec.ts';
import { currentBatch, type PlanStage, type Slots, type TaskSlot } from '../../shared/ledger/next.ts';
import { shownWait, shownWork, stopUntils } from '../../shared/ledger/wait.ts';
import { tsvTable, type Cell } from './tsv.ts';

/** The columns the export fills, per table type. */
export const T56 = ['task', 'work_state', 'verdict', 'start', 'batch', 'phase', 'round', 'wait', 'wait_on', 'until', 'slot', 'criteria_checked', 'criteria_pending', 'seq'] as const;
export const T57 = ['id', 'state', 'asked_at', 'answered_at', 'tasks', 'criteria', 'answer_file', 'sha256', 'recorded_in', 'seq'] as const;
export const T58 = ['prefix', 'from', 'to', 'next', 'state', 'seq'] as const;
export const T59 = ['seq', 'kind', 'about', 'to', 'acked'] as const;
export const T60 = ['slots', 'decision', 'date', 'seq'] as const;
export const T61 = ['id', 'stage', 'date', 'severity', 'state', 'origin', 'assignees', 'to_project', 'to_id', 'from_id', 'pending', 'text', 'suggestion', 'seq'] as const;

/** The marker the head of a rendered page must carry (导出、对账与重建). */
export const RENDER_MARK = '由台账生成，非权威';

/**
 * The mark of a rendered page whose milestone table is derived from the T56 (`tasks.tsv`) the export wrote beside it, and
 * whose task table from the claims and the events (ledger/import/render.ts; koine/0.3/A05/T06 D3, design row 17): a
 * bullet of its head, `- 里程碑与任务由台账推出：…`. The extractor judges the milestone rows of a page with it against that
 * T56, and of a page without it (an export before the mark: written until the agent runs the code that writes it) only
 * gives info (sources/stage-pages.ts). On the page, not in HEAD.json: a page the export no longer rewrites (an earlier
 * stage's, 旧阶段的快照) keeps the head its renderer wrote, so the mark says how that page was made.
 */
export const DERIVED_MARK = '里程碑与任务由台账推出';

/** Whether a rendered page's head (its lines before the first `## `) has the bullet of DERIVED_MARK. */
export function derivedPage(page: string): boolean {
  const lines = page.split('\n');
  const end = lines.findIndex(l => l.startsWith('## '));
  return lines.slice(0, end === -1 ? lines.length : end).some(l => l.startsWith(`- ${DERIVED_MARK}：`));
}

export type SnapshotType = 'T56' | 'T57' | 'T58' | 'T59' | 'T60' | 'T61';
export const KNOWN: Record<SnapshotType, readonly string[]> = { T56, T57, T58, T59, T60, T61 };

/**
 * A row of T61 as the findings projection gives it: column → cell, lists as arrays. `to_id` keeps the
 * order of `to_project`, one item per project: a project that has not received the finding yet is
 * `'-'` there (written `\-`), never `''` or a missing item (tsv.ts leaves out empty items, which would
 * shift the pairs).
 */
export type FindingRow = Readonly<Record<string, Cell>>;

/**
 * What the findings projection reads: the projection's main group and the exported events in seq
 * order (both groups). The rows come from the findings of the shared projection in `group`
 * (atlas/shared/ledger/projection.ts, the server alike; koine/0.3/A03/T01 no 32); `events` are for
 * the other readers (the slots, the rendered page). Not a second projection built from the events:
 * the judgement is in one place (ADR-0076 decision 4).
 */
export interface FindingsInput { group: Group; events: readonly LedgerEvent[] }

export interface ExportView {
  /** The columns of a table type in main's metadata.md, in order. */
  columns(type: SnapshotType): readonly string[];
  /** The current stage of each project in the effectivity table (T55, 阶段). */
  stages: ReadonlyMap<string, string>;
  /** The tasks of a project's stage in the plan; undefined while unwired. */
  planTasks(project: string, stage: string): readonly string[] | undefined;
  /** Whether a task holds an active slot by TS-17; undefined while unwired. */
  inActiveSlot(task: string): boolean | undefined;
  /**
   * The active slots of a stage on the projection's main group and the exported events (the function
   * of atlas/shared/ledger/next.ts; koine/0.3/A03/T01); when given, T56's slot, wait and work state are
   * its reading, and inActiveSlot is not asked.
   */
  slots?(project: string, stage: string, input: FindingsInput): Slots | undefined;
  /** The stage's plan (its tasks and merged records), for T56's `batch` (next.ts currentBatch; DD-277); without it, the ledger's batch. */
  plan?(project: string, stage: string): PlanStage | undefined;
  /**
   * The status page rendered from a stage's tables (file name → text) and the ledger (the main group
   * and the exported events: ledger/import/render.ts, koine/0.3/A05/T02); undefined while unwired.
   */
  render?(project: string, stage: string, tables: ReadonlyMap<string, string>, input?: FindingsInput): string | undefined;
  /** The numbers of a prefix the agent handed to sessions and no event names yet (the store's `taken`). */
  taken?(prefix: string): readonly number[];
  /** The rows of T61 for a project, from the shared projection's findings (FindingsInput; findingRows); undefined while unwired. */
  findings?(project: string, input: FindingsInput): readonly FindingRow[] | undefined;
  /** Where a decision is recorded (T57's `recorded_in`): the reconciler's, from records and ADRs (DD-222, OD-D284); undefined when not known. */
  recordedIn?(decision: string): string | undefined;
}

/** What the snapshots need beyond the projection: per main-group subject. */
export class Extras {
  readonly asked = new Map<string, string>();
  readonly answered = new Map<string, string>();
  stopUntil = new Map<string, string | null>();

  /** From the events in seq order. */
  static from(spec: LedgerSpec, events: readonly LedgerEvent[]): Extras {
    const x = new Extras();
    for (const ev of events) {
      if (groupOfEvent(spec, ev) !== 'main') continue;
      const at = typeof ev.at === 'string' ? ev.at : '';
      if (ev.type === 'decision.open') x.asked.set(ev.subject, at);
      if (ev.type === 'decision.answer') x.answered.set(ev.subject, at);
    }
    x.stopUntil = stopUntils(spec, events);
    return x;
  }
}

const own = <T>(m: Record<string, T>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);

/** Order of numbered subjects: by prefix, then by number. */
function byNumber(a: string, b: string): number {
  const x = splitNumber(a), y = splitNumber(b);
  if (x && y && x.prefix === y.prefix) return x.n - y.n;
  return byCodePoint(a, b);
}

const START: Record<TaskState['start'], string> = { none: '', pending: '待证', effective: '生效' };

type Row = Record<string, Cell>;
const row = (type: SnapshotType, cells: readonly Cell[]): Row => Object.fromEntries(KNOWN[type].map((c, i) => [c, cells[i]]));

/** A table in main's column order; undefined (with a note) when main has a column the export does not know. */
function table(view: ExportView, type: SnapshotType, rows: readonly Row[], notes: string[], file: string): string | undefined {
  const header = view.columns(type);
  const unknown = header.filter(c => !KNOWN[type].includes(c));
  if (header.length === 0 || unknown.length > 0) {
    notes.push(`${file}: ${header.length === 0 ? `main's metadata.md has no ${type}` : `the export does not know ${type}'s column ${unknown.join(', ')}`}; not written`);
    return undefined;
  }
  return tsvTable(header, rows.map(r => header.map(c => r[c])));
}

/**
 * A T56 row for a task; undefined when the slot is not known. With the function's reading of the stage
 * (`slots`), its slot, wait and work state; a task the reading lacks (cancelled, or not in the plan)
 * holds no slot.
 */
function taskRow(spec: LedgerSpec, view: ExportView, extras: Extras, task: string, t: TaskState | undefined, slots?: Slots, plan?: PlanStage): Row | undefined {
  const r: TaskSlot | undefined = slots?.tasks.get(task);
  // Without the function's reading: a designation holds a slot, a release only undoes it (OD-D293 question 1).
  const slot = slots ? r?.active ?? false : t?.slot === 'assign' ? true : view.inActiveSlot(task);
  if (slot === undefined) return undefined;
  // The batch the next-step function and the guards take (DD-277): the ledger's, or the last its merged records give.
  const batch = plan ? currentBatch(plan, task, t?.batch) : t?.batch ?? null;
  if (!t) return row('T56', [task, r?.work ?? spec.work.planned, spec.work.result, '', batch, null, null, null, null, null, slot ? '是' : '否', [], [], 0]);
  const wait = r ? r.wait : shownWait(t, { inSlot: slot, stopUntil: extras.stopUntil.get(task) ?? null });
  const work = r ? r.work : shownWork(spec, t, wait);
  return row('T56', [task, work, t.result, START[t.start], batch, t.phase, t.round, wait?.reason, wait?.on, wait?.until, slot ? '是' : '否', t.checked, t.pending, t.seq]);
}

/** T56 of a project's stage; undefined while the plan or the slot function is unwired. */
function tasksRows(spec: LedgerSpec, view: ExportView, extras: Extras, g: Group, project: string, stage: string, events: readonly LedgerEvent[]): Row[] | undefined {
  const plan = view.planTasks(project, stage);
  if (plan === undefined) return undefined;
  const slots = view.slots?.(project, stage, { group: g, events });
  const stagePlan = view.plan?.(project, stage);
  const prefix = `${project}/${stage}/`;
  const ids = [...new Set([...plan, ...Object.keys(g.tasks).filter(k => k.startsWith(prefix))])].sort(byCodePoint);
  const rows: Row[] = [];
  for (const id of ids) {
    const r = taskRow(spec, view, extras, id, own(g.tasks, id), slots, stagePlan);
    if (!r) return undefined;
    rows.push(r);
  }
  return rows;
}

function decisionsRows(spec: LedgerSpec, view: ExportView, extras: Extras, g: Group, project: string): Row[] {
  const ids = Object.keys(g.decisions).filter(id => {
    const n = splitNumber(id);
    return n !== undefined && own(spec.prefixes, n.prefix) === project;
  }).sort(byNumber);
  return ids.map(id => {
    const d = g.decisions[id];
    return row('T57', [id, d.state === 'answered' ? '已决定' : '待决', extras.asked.get(id), extras.answered.get(id), d.tasks, d.criteria, d.file, d.sha256, view.recordedIn?.(id) ?? null, d.seq]);
  });
}

/** T58 of a project: its prefixes' segments, and a shared prefix's (ADR) whose last event is the project's (OD-D301 question 2). */
function leasesRows(spec: LedgerSpec, view: ExportView, g: Group, project: string, projectAt: (seq: number) => string | undefined): Row[] {
  const used = new Map<string, number[]>();
  for (const subject of Object.keys(g.subjects)) {
    const n = splitNumber(subject);
    if (n) used.set(n.prefix, [...(used.get(n.prefix) ?? []), n.n]);
  }
  const rows: Row[] = [];
  for (const prefix of Object.keys(g.leases).filter(p => own(spec.prefixes, p) === project || isSharedPrefix(spec, p)).sort(byCodePoint)) {
    const shared = isSharedPrefix(spec, prefix);
    for (const s of g.leases[prefix].segments) {
      if (shared && projectAt(s.seq) !== project) continue;
      if (s.state === 'returned') rows.push(row('T58', [prefix, s.from, s.to, null, '交还', s.seq]));
      else if (s.state === 'void') rows.push(row('T58', [prefix, s.from, s.to, null, '作废', s.seq]));
      else {
        const inside = [...(used.get(prefix) ?? []), ...(view.taken?.(prefix) ?? [])].filter(n => n >= s.from && n <= s.to);
        const next = inside.length ? Math.max(...inside) + 1 : s.from;
        rows.push(row('T58', [prefix, s.from, s.to, next > s.to ? null : next, next > s.to ? '用尽' : '在用', s.seq]));
      }
    }
  }
  return rows;
}

function noticesRows(g: Group, project: string): Row[] {
  const ns = Object.values(g.notices).filter(n => n.project === project).sort((a, b) => a.seq - b.seq);
  return ns.map(n => row('T59', [n.seq, n.kind, n.about, n.to, n.acked]));
}

/** T60 of a stage: only from the slots.set of that stage (DD-233); another stage's N is not this one's (review 1, M-2). */
function slotsRows(g: Group, project: string, stage: string): Row[] | undefined {
  const s = slotsOf(g, project, stage);
  return s ? [row('T60', [s.slots, s.decision, s.date, s.seq])] : undefined;
}

export interface SnapshotResult {
  /** Path on the ledger branch → text. */
  files: Map<string, string>;
  /** What was left out, for the agent's status and log: unwired plan views, refused pages. */
  notes: string[];
}

/** The T61 rows of a project, ordered by finding number; undefined while unwired. */
function findingsRows(view: ExportView, project: string, input: FindingsInput): Row[] | undefined {
  const rows = view.findings?.(project, input);
  if (rows === undefined) return undefined;
  return [...rows].map(r => ({ ...r }) as Row).sort((a, b) => byNumber(String(a.id ?? ''), String(b.id ?? '')));
}

/**
 * The stage each project's page was last imported for: that of its milestone rows, the last one written (a page's new
 * rows come before those it no longer has are removed). No other row tells: a closed stage's findings are imported too,
 * and a split stage's task rows are on its milestones' pages.
 */
function importedStages(spec: LedgerSpec, events: readonly LedgerEvent[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const [project, facts] of genesisFacts(spec, events)) {
    const rows = [...facts.values()].filter(f => f.fact === 'milestone.row');
    if (rows.length > 0) out.set(project, rows.reduce((a, b) => (b.seq > a.seq ? b : a)).key.split('/')[1]);
  }
  return out;
}

/** Every snapshot file of the projection's main group (`events`: the exported events in seq order, for the findings projection). */
export function snapshotFiles(spec: LedgerSpec, p: Projection, extras: Extras, view: ExportView, events: readonly LedgerEvent[] = []): SnapshotResult {
  const g = p.groups.main;
  const files = new Map<string, string>();
  const notes: string[] = [];
  const stages = new Map<string, Set<string>>();
  // The project of an event by seq, for a shared prefix's segments (built only when one is leased).
  let bySeq: Map<number, string> | undefined;
  const projectAt = (seq: number) => (bySeq ??= new Map(events.map(ev => [ev.seq, ev.project]))).get(seq);
  let imported: Map<string, string> | undefined;
  for (const [project, stage] of view.stages) stages.set(project, new Set([stage]));
  for (const id of Object.keys(g.tasks)) {
    const [project, stage] = id.split('/');
    if (!stages.has(project)) stages.set(project, new Set());
    stages.get(project)!.add(stage);
  }
  for (const project of [...stages.keys()].sort(byCodePoint)) {
    for (const stage of [...stages.get(project)!].sort(byCodePoint)) {
      const dir = `snapshot/${project}-${stage}`;
      if (view.stages.get(project) === stage && own(g.cutovers, project)?.state !== 'cutover') {
        const read = (imported ??= importedStages(spec, events)).get(project) ?? stage;
        if (read !== stage) {
          notes.push(`${dir}: the ledger holds the rows of ${project}'s ${read} page, not of its current stage's; not written`);
          continue;
        }
      }
      const tables = new Map<string, string>();
      const put = (name: string, type: SnapshotType, rows: Row[]) => {
        const text = table(view, type, rows, notes, `${dir}/${name}`);
        if (text !== undefined) tables.set(name, text);
      };
      const tasks = tasksRows(spec, view, extras, g, project, stage, events);
      if (tasks === undefined) notes.push(`${dir}/tasks.tsv: the plan view or the active-slot function is not wired; not written`);
      else put('tasks.tsv', 'T56', tasks);
      if (view.stages.get(project) === stage) {
        put('decisions.tsv', 'T57', decisionsRows(spec, view, extras, g, project));
        put('leases.tsv', 'T58', leasesRows(spec, view, g, project, projectAt));
        put('notices.tsv', 'T59', noticesRows(g, project));
        const slots = slotsRows(g, project, stage);
        if (slots !== undefined) put('slots.tsv', 'T60', slots);
        const findings = findingsRows(view, project, { group: g, events });
        if (findings === undefined) notes.push(`${dir}/findings.tsv: the findings projection is not wired; not written`);
        else put('findings.tsv', 'T61', findings);
        const page = view.render?.(project, stage, tables, { group: g, events });
        if (page !== undefined) {
          if (page.split('\n').slice(0, 5).some(l => l.includes(RENDER_MARK))) tables.set('status.md', page);
          else notes.push(`${dir}/status.md: the rendered page does not say ${RENDER_MARK} at its head; not written`);
        }
      }
      for (const [name, text] of tables) files.set(`${dir}/${name}`, text);
    }
  }
  return { files, notes };
}
