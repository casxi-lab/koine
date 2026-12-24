// Cross-entity joins: the extractors' parts in, the bundle's Core, Timeline, Backlinks, search
// documents and text shards out. Pure (no I/O): main.ts reads git, this module only combines.
//
// What the join does (each step is a function below, unit-tested in tests/join/):
// - one entity per id: Doc fields fold into history records, proposals and ADRs (an ADR keeps its
//   `ADR-NNNN` id, its text is re-keyed in the shard and its mentions by file and by id are one
//   backlink list; the 0008 alias stub keeps its path);
// - status pages onto tasks, milestones, R stages and checkpoints; status history from the
//   timeline; started/closed from start/close records, else from the status history;
// - active slots per TS-17 (the first N runnable queue items per stage, N from the status page's
//   活动位数, else 3; each project's cell of TS-17 and TS-18), by the one function of
//   shared/ledger/next.ts (old-reading/slots.ts gives it a page's facts), cross-checked against the 下一步
//   flags, which win;
// - records onto tasks (records, batches, criteria ticks and those reopened, counter progress, PRs
//   per batch, ADRs with how each is the task's, findings, artifacts, budget use) and onto PRs (a PR
//   is about the tasks of the batches whose records list it, and of the records it added). A record
//   with front matter gives what its keys say and nothing here corrects it; the rules that correct
//   what prose says (counters moved to the denominator they fit, findings moved to the record of
//   their row, an ADR added with the record that names it) are those of records without front matter;
// - findings and owner decisions: register times, rows that exist only in git history, sources;
//   decided owner decisions filled from their last open row, decided only by what names the pair
//   (the ADR's text, the status page, a record of the removing PR), with the evidence and a
//   confidence on both sides (OwnerDecision.decidedByLinks, Adr.concludesLinks; decidedBy and
//   concludes are each other's inverse);
// - version phases and counts (cancelled tasks apart), the phase history of frozen versions,
//   project state from the versions (README's state kept as readmeState when it differs),
//   checkpoint and milestone counts, version tags from component tags;
// - the components of the implementation repositories each task names (Task.components; the info
//   diagnostics component-ref-unresolved and task-component-none; component-refs.ts);
// - start and close marks on task events (ChangeEvent.marks, the 开工 / 关闭 counts);
// - edges deduplicated, edges to undefined entities dropped (counted per kind), ADR edges for
//   delivers / concludes / basis; diagnostics merged and deduplicated;
// - change events about ids that are not entities (archived namespaces, retired ids) point at the
//   entity that stands for them (the frozen version or project), the id kept as `subject`;
// - a final check reports every reference to a missing entity in fields, edges, events and
//   backlinks (`checkReferences`);
// - the switched projects (koine/0.3/A05/T02 D3, input.ledger): their current stage's status rows,
//   decisions and findings come from the export's rendered page (sources/status.ts); a task or
//   milestone the export has no row of yet is PLANNED, NOT RUN without a diagnostic; one the plan read
//   has cancelled is CANCELLED, whatever row the export has of it; 下一步 is the
//   ledger's, so the active slots are T56's `slot` (the function's reading the export writes; pageSlots
//   over the rendered page's rows where the export writes no tasks.tsv), and only a reserved row's slot
//   is cross-checked, by the stage checks; the version names the export it was read from (Version.ledger), tasks carry
//   T56's seq and start, criteria the ledger's pending or rejected claim (the shared projection of the
//   exported events), and Core.ledger says where each seq is; README's 工作状态 of a switched project
//   is `见台账`, not a state (no join-project-state-derived).

import type {
  Adr, Artifact, Backlinks, Batch, BundleIds, ChangeEvent, Checkpoint, Commit, Component, Confidence, Core, Criterion, Day, DeciderVia, Diagnostic,
  Doc, DocFields, DocShard, Edge, Entity, EntityId, Finding, FindingState, HistoryRecord, Milestone, Origin, OwnerDecision,
  Phase, Project, ProjectId, PullRequest, RepoInfo, ScopeItem, SearchDoc, Stage, StatusCounts, Tag, Task, Time, Timeline,
  Version, Work,
} from '../shared/model.ts';
import { normRepo, parseWorkId } from '../shared/ids.ts';
import { diag } from './lib/context.ts';
import { batchKinds } from './lib/metadata.ts';
import { ruleHas } from './lib/projects.ts';
import { archivedId, archivedProjects, liveIds, vocab } from './lib/vocab.ts';
import { entryRefsAt } from './lib/three-cells.ts';
import { componentIndex, taskComponents } from './component-refs.ts';
import type { AdrsPart } from './sources/adrs.ts';
import type { ComponentsResult } from './sources/components.ts';
import type { ContractsPart } from './sources/contracts.ts';
import type { DocsExtract } from './sources/docs.ts';
import type { PlansPart } from './sources/plans.ts';
import type { ParsedRecord, RecordExtra, StatedTick } from './lib/records.ts';
import { pageMeta, targetId, type CheckpointStatus, type FindingX, type NextItem, type OwnerDecisionX, type StatusPart } from './sources/status.ts';
import type { Part } from './lib/context.ts';
import { derivedMilestone, INITIAL_SLOTS } from './sources/stage-pages.ts';
import { CLEARED } from './sources/stated-decisions.ts';
import { OriginMarks } from './lib/origins.ts';
import { varying } from '../shared/origins.ts';
import type { PlanStage, Slots } from '../shared/ledger/next.ts';
import { ledgerSlots } from './page-slots.ts';
import {
  EXPORT_GIVES, exportGives, isLedgerStage, ledgerInfo, readBeside, renderedPage, stageReads, statusPagePath, type LedgerStage, type LedgerView,
} from './lib/ledger-view.ts';
import type { RegisterTimes, TimelineResult } from './timeline.ts';
import { buildSearch } from './search.ts';
import { searchBudget, shardSearch, type SearchShards } from './search-shards.ts';
import {
  assignCounters, budgetUse, fillFromRow, judgeDecider, noteOwners, OldReading, pageSlots, recordStatesDecider, type DeciderEvidence, type Denominators, type Permit,
} from './old-reading/index.ts';

// ---------------------------------------------------------------------------------------------
// Input and output

/** Register rows that exist only in git history, read by main.ts from the last page version that held them. */
export interface HistoricalRegisters {
  findings: FindingX[];
  ownerDecisions: OwnerDecisionX[];
  /** The leave each row's page was read with (old-reading/permit.ts), at the commit it was read at. */
  permits?: ReadonlyMap<EntityId, Permit>;
}

export interface JoinInput {
  generatedAt: Time;
  repos: RepoInfo[];
  plans: PlansPart;
  status: StatusPart;
  adrs: AdrsPart;
  records: Part;
  docs: DocsExtract;
  components: ComponentsResult;
  /** Components and sections of the implementation repositories (sources/contracts.ts); without it no task names a component. */
  contracts?: ContractsPart;
  timeline: TimelineResult;
  history?: HistoricalRegisters;
  /** Diagnostics of the run itself (repository context). */
  diagnostics?: Diagnostic[];
  /** The keys of shared/ids.ts the run read from the table spec, and its founded projects (Core.ids). */
  ids?: BundleIds;
  /** The ledger export read for the switched projects (lib/ledger-view.ts; koine/0.3/A05/T02 D3). */
  ledger?: LedgerView;
  /** What the old reading may read at the commit read (old-reading/permit.ts); by default as the table of `ledger` says. */
  old?: OldReading;
  /** The collector of the origin marks (lib/origins.ts), which the run writes to Core.origins after the join. */
  origins?: OriginMarks;
  /**
   * The active slots of a switched project's stage from the ledger's events and the plan (page-slots.ts, ledgerSlots),
   * for a caller that holds them. The extractor gives none: a switched stage's slots are T56's `slot` in `ledger`, the
   * reading of the same function that the export writes (ledger/export/snapshot.ts), and where the export writes no T56
   * the join runs it on the events of `ledger` and the plan's entities (koine/0.3/A05/T02 D3; koine/0.3/A02/T01 D3).
   */
  ledgerSlots?(version: EntityId): Slots | undefined;
}

export interface JoinOutput {
  core: Core;
  timeline: Timeline;
  backlinks: Backlinks;
  /** The search documents in one list. */
  searchDocs: SearchDoc[];
  /** The same in shards, with their manifest (data/search.json). */
  searchShards: SearchShards;
  shards: Record<string, DocShard>;
}

const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];

/** A flattened record with the facts of RecordExtra that HistoryRecord has no field for yet. */
type RecordX = HistoryRecord & Pick<RecordExtra, 'ticks' | 'findingTasks' | 'tag' | 'commit'>;

/**
 * How a criterion tick was read when it is not a numbered batch's criteria line: 'record-line'
 * (the criteria line of another record of the task) or a StatedTick kind (records.ts).
 */
export type TickVia = NonNullable<NonNullable<Criterion['checked']>['via']>;

/** Criterion.checked (shared/model.ts: via, confidence, statedIn). */
export type CriterionCheck = NonNullable<Criterion['checked']>;

/** A change event; `subject` (shared/model.ts) keeps the id when `entity` is a stand-in. */
export type ChangeEventX = ChangeEvent;

const TICK_RANK: Record<StatedTick['from'], number> = { 'section-line': 0, 'start-results': 1, 'line-note': 2, 'close-summary': 3 };
/** Order of batches with the same number: a stop or decision, then the batch, the close last. */
const BATCH_RANK: Record<Batch['kind'], number> = { stop: 0, decision: 1, batch: 2, close: 3 };
/** Records about one task's own work (markTaskEvents). */
const TASK_RECORD_KINDS = new Set(['start', 'batch', 'close', 'stop', 'decision', 'single', 'directive', 'review', 'plan-change']);
/** How an ADR is the task's (Task.adrLinks). */
type AdrVia = NonNullable<Task['adrLinks']>[number]['via'][number];
const dayOf = (t: Time | undefined): Day | undefined => (t ? t.slice(0, 10) : undefined);

// ---------------------------------------------------------------------------------------------
// Small pure rules (exported for tests)

/** Tasks by state; cancelled tasks are not counted. */
export function countTasks(tasks: readonly Pick<Task, 'work'>[]): StatusCounts {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const t of tasks) {
    if (t.work === 'CANCELLED') continue;
    c.total++;
    if (t.work === 'COMPLETE') c.complete++;
    else if (t.work === 'IN PROGRESS') c.inProgress++;
    else if (t.work === 'BLOCKED') c.blocked++;
    else c.planned++;
  }
  return c;
}

/**
 * Counter value "8/16" or "7/28、1/4" → one counter, never a sum of several: the one whose total
 * is `total` (the criterion's denominator), else the first; the raw text is kept when there are
 * several.
 */
export function parseCounter(value: string, total?: number): { done: number; total: number; text?: string } | undefined {
  const pairs = [...value.matchAll(/(\d+)\s*\/\s*(\d+)/g)].map(m => [Number(m[1]), Number(m[2])] as const);
  if (pairs.length === 0) return undefined;
  const pick = pairs.find(p => p[1] === total) ?? pairs[0];
  return pairs.length === 1 ? { done: pick[0], total: pick[1] } : { done: pick[0], total: pick[1], text: value };
}

/**
 * State of a live project from its versions: 'active' once any version is active or done, else
 * 'planned'. Frozen, archived and repo-only projects, and projects without versions, keep `state`.
 */
export function projectStateOf(state: Project['state'], versions: readonly Pick<Version, 'phase'>[]): Project['state'] {
  if ((state !== 'active' && state !== 'planned') || versions.length === 0) return state;
  return versions.some(v => v.phase === 'active' || v.phase === 'done') ? 'active' : 'planned';
}

/**
 * Mentions of target-scope items by name, as backlinks: the names of every entry reference in a document, written as the
 * spec's 三格的文法 has it, the project before the name (`krepi「内存对象 v2」`, `kyto 目标全集「外壳首版」`; lib/three-cells.ts
 * entryRefsAt). A 「name」 without its project names no item (docs/governance/metadata.md, 条目引用), and the item's own
 * row is not a mention of it.
 */
export function scopeNameMentions(
  shards: Readonly<Record<string, DocShard>>, items: readonly Pick<ScopeItem, 'id' | 'project' | 'src'>[],
): Backlinks {
  const byId = new Map(items.map(it => [it.id, it]));
  const projects = uniq(items.map(it => it.project));
  const out: Backlinks = {};
  if (byId.size === 0) return out;
  for (const shard of Object.values(shards)) {
    for (const [doc, text] of Object.entries(shard)) {
      if (!text.includes('「')) continue;
      text.split('\n').forEach((line, i) => {
        if (!line.includes('「')) return;
        for (const id of entryRefsAt(line, projects).flatMap(x => x.ref.ids)) {
          const it = byId.get(id);
          if (!it || (it.src?.path === doc && it.src.line === i + 1)) continue;
          const list = out[id] ?? (out[id] = []);
          if (!list.some(b => b.from === doc && b.line === i + 1)) list.push({ from: doc, line: i + 1 });
        }
      });
    }
  }
  for (const list of Object.values(out)) list.sort((x, y) => (x.from < y.from ? -1 : x.from > y.from ? 1 : (x.line ?? 0) - (y.line ?? 0)));
  return out;
}

/**
 * How sure a decider is that structured places give (T57 and the 记入 cell, a data file, front matter), as judgeDecider
 * grades one a page's row gives: an ADR and what two of them give are 'high', else 'medium'; the record whose front
 * matter `resolves` a decision no register holds (`stated`) is what says it was decided, so it is 'high' too.
 */
function statedDecider(id: EntityId, via: ReadonlySet<DeciderVia>, stated: boolean): Confidence {
  return /^ADR-\d{4}$/.test(id) || (via.has('record') && (stated || via.has('register'))) ? 'high' : 'medium';
}

const DECIDER_VIA_ORDER: readonly DeciderVia[] = ['front-matter', 'adr-text', 'register', 'record', 'adr-mentions', 'same-pr'];

/**
 * Phase history of a frozen version (Version.phaseHistory): the phase of each day of its burn-up
 * series before the project's freeze day, by the rule of versionPhase for an instantiated version,
 * then 'frozen' from the freeze day; one entry per change. Empty without a series.
 */
export function frozenPhaseHistory(
  series: readonly { day: Day; total: number; complete: number; inProgress: number; blocked: number }[],
  frozenDay: Day | undefined, gateTagged: boolean,
): { day: Day; phase: Phase }[] {
  const out: { day: Day; phase: Phase }[] = [];
  const push = (day: Day, phase: Phase) => { if (out.at(-1)?.phase !== phase) out.push({ day, phase }); };
  for (const p of series) {
    if (frozenDay && p.day >= frozenDay) break;
    const counts: StatusCounts = { ...p, planned: Math.max(0, p.total - p.complete - p.inProgress - p.blocked) };
    push(p.day, versionPhase({ instantiated: true, counts, gateTagged }));
  }
  if (series.length > 0 && frozenDay) push(frozenDay < series[0].day ? series[0].day : frozenDay, 'frozen');
  return out;
}

/**
 * Version phase: frozen for frozen/archived projects; done when every task is COMPLETE and the
 * gate (the last checkpoint's tag) exists; active when any task has started; planned when
 * instantiated; future otherwise.
 */
export function versionPhase(opts: {
  projectState?: Project['state']; instantiated: boolean; counts?: StatusCounts; gateTagged: boolean;
}): Phase {
  if (opts.projectState === 'frozen' || opts.projectState === 'archived') return 'frozen';
  const c = opts.counts;
  if (opts.instantiated && c && c.total > 0 && c.complete === c.total && opts.gateTagged) return 'done';
  if (c && c.complete + c.inProgress + c.blocked > 0) return 'active';
  return opts.instantiated ? 'planned' : 'future';
}

/**
 * Dedupe key of an edge: ADR edges keep one per relation type, aggregates apart from direct edges,
 * and target-scope edges (planned intent) apart from task-level ones, so a target-scope version
 * summary never merges with a task-level summary of the same kind between the same versions.
 */
export function edgeKey(e: Edge): string {
  return [e.from, e.to, e.kind, e.kind === 'adr' ? e.label ?? '' : '', e.aggregate ? 'agg' : '', e.targetScope ? 'scope' : ''].join('\u0000');
}

/** Deduplicate (a structured edge wins over a prose one) and drop edges whose endpoints are unknown. */
export function cleanEdges(edges: readonly Edge[], exists: (id: EntityId) => boolean): { edges: Edge[]; dropped: Map<string, { count: number; sample: string }> } {
  const seen = new Map<string, Edge>();
  for (const e of edges) {
    const k = edgeKey(e);
    const prev = seen.get(k);
    if (!prev || (e.structured && !prev.structured)) seen.set(k, e);
  }
  const out: Edge[] = [];
  const dropped = new Map<string, { count: number; sample: string }>();
  for (const e of seen.values()) {
    const missing = [e.from, e.to].find(id => !exists(id));
    if (missing === undefined) {
      out.push(e);
      continue;
    }
    const d = dropped.get(e.kind) ?? { count: 0, sample: `${e.from} → ${e.to} (${missing})` };
    d.count++;
    dropped.set(e.kind, d);
  }
  return { edges: out, dropped };
}

/** Merge diagnostics, dropping exact duplicates (level, code, message, source path and line). */
export function mergeDiagnostics(lists: readonly (readonly Diagnostic[])[]): Diagnostic[] {
  const seen = new Set<string>();
  const out: Diagnostic[] = [];
  for (const list of lists) {
    for (const d of list) {
      const k = [d.level, d.code, d.message, d.src?.path ?? '', d.src?.line ?? ''].join('\u0000');
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(d);
    }
  }
  return out;
}

/** "level code: n" lines, errors first. */
export function diagnosticSummary(diagnostics: readonly Diagnostic[]): string[] {
  const counts = new Map<string, number>();
  for (const d of diagnostics) counts.set(`${d.level}\u0000${d.code}`, (counts.get(`${d.level}\u0000${d.code}`) ?? 0) + 1);
  const rank = { error: 0, warning: 1, info: 2 } as Record<string, number>;
  return [...counts].sort(([a], [b]) => {
    const [la, ca] = a.split('\u0000'), [lb, cb] = b.split('\u0000');
    return rank[la] - rank[lb] || ca.localeCompare(cb);
  }).map(([k, n]) => `${k.replace('\u0000', ' ')}: ${n}`);
}

/** Chronological key of a record: its day, then the time it was added, then the path. */
const recordOrder = (r: HistoryRecord) => `${r.day ?? r.fileDay ?? '9999'}\u0000${r.addedAt ?? ''}\u0000${r.id}`;

// ---------------------------------------------------------------------------------------------
// The join

export function join(input: JoinInput): JoinOutput {
  const diagnostics: Diagnostic[] = [];
  const note = (level: Diagnostic['level'], code: string, message: string, src?: Diagnostic['src']) => diagnostics.push(diag(level, code, message, src));
  const old = input.old ?? new OldReading(input.ledger?.rows);
  const marks = input.origins ?? new OriginMarks();
  /** The leave to read the wording of a status page at the commit read (`file`, of a stage of `project`). */
  const pagePermit = (file: string, project: string, stage: string | undefined): Permit | undefined => {
    const since = input.ledger?.switched.get(project)?.since ?? input.ledger?.backSince.get(project);
    return old.permit({ kind: 'page', file, project, ...(stage !== undefined ? { stage } : {}), ...(since !== undefined ? { since } : {}) });
  };
  const stageOf = (version: EntityId): string => version.slice(version.indexOf('@') + 1);

  // The origin marks (lib/origins.ts; shared/origins.ts FIELDS says which fields are marked one by one). A value read from a
  // record without front matter or from the wording of a page is old, and so is what is put together from one (`derive`).
  type Inputs = (readonly [EntityId, string])[];
  /** The fields of `e` that have a value. */
  const given = (e: Entity, ...fields: string[]): string[] => fields.filter(f => (e as unknown as Record<string, unknown>)[f] !== undefined);
  /** Marked `old` with a leave, else `origin`. */
  const mark = (id: EntityId, leave: Permit | undefined, origin: Exclude<Origin, 'old'>, ...fields: string[]): void =>
    leave ? marks.old(leave, id, ...fields) : marks.set(id, origin, ...fields);
  /** Whether a row stands in the export (its rendered page, else its event), not on a page of koine. */
  const onLedger = (src: Diagnostic['src']): boolean => /^(?:snapshot|events)\/|^HEAD\.json$/.test(src?.path ?? '');
  /** The leave to read the text of an ADR: one without front matter that is not the redirect stub. */
  const adrLeave = (a: Adr): Permit | undefined => (a.fromFrontMatter || a.status === 'redirect' ? undefined : old.permit({ kind: 'adr', file: a.path ?? a.id, head: false }));

  // A finding: read from the export, or from its row on a page, of which the columns give the cells and the wording the
  // rest (`permit`; none of the current stage of a switched project). One a page of a closed stage defines may have its state
  // and its tasks from the export (`ledger`; sources/ledger-registers.ts fromExport), and nothing else.
  const sourceTaskFrom = new Map<EntityId, Inputs>(), sourceRecordFrom = new Map<EntityId, Inputs>();
  const markFinding = (f: FindingX): void => {
    const exported = onLedger(f.src);
    const cells = given(f, 'day', 'text', 'owner', 'resolvedTable', 'sourceText');
    const permit = f.stateSource === 'deleted' ? input.history?.permits?.get(f.id) : pagePermit(f.src?.path ?? '', f.project, pageMeta(f.src?.path ?? '')?.stage);
    if (exported) marks.set(f.id, 'ledger', ...cells, ...given(f, 'rejectedBy', 'transferredTo', 'sourceTask', 'sourcePr'));
    else {
      marks.set(f.id, 'column', ...cells);
      // The 来源 cell names the task and the PR; without the column the text does, and the section's introduction a task.
      if (f.sourceTask) mark(f.id, f.sourceText?.includes(f.sourceTask) ? undefined : permit, 'column', 'sourceTask');
      if (f.sourcePr) mark(f.id, f.sourceText !== undefined ? undefined : permit, 'column', 'sourcePr');
      if (permit) marks.old(permit, f.id, ...given(f, 'rejectedBy', 'sameAs', 'stateFrom', 'transferredTo'));
    }
    if (f.ledger) marks.set(f.id, 'ledger', 'state', 'ownerTasks', 'assignees');
    else {
      if (f.stateSource === 'column') marks.set(f.id, 'column', 'state');
      else if (f.stateSource === 'deleted') marks.set(f.id, 'derived', 'state');
      else if (permit) marks.old(permit, f.id, 'state');
      if (f.assignees !== undefined) marks.set(f.id, 'column', 'ownerTasks', 'assignees');
      else if (permit) marks.old(permit, f.id, 'ownerTasks');
    }
    // Its source, where the record that registered it, a status note or the PR that added the row gives it.
    const from = sourceTaskFrom.get(f.id);
    if (from) marks.derive(f.id, 'derived', ['sourceTask'], from);
    if (f.sourceRecord) {
      const name = f.sourceRecord.slice(f.sourceRecord.lastIndexOf('/') + 1);
      const by = sourceRecordFrom.get(f.id);
      // A row's link gives it, else the section's introduction.
      if (by || exported || [f.sourceText, f.text].some(c => c?.includes(name))) marks.derive(f.id, 'derived', ['sourceRecord'], by ?? []);
      else mark(f.id, permit, 'derived', 'sourceRecord');
    }
    if (f.stateHistory) mark(f.id, input.timeline.statePermits?.get(f.id), 'derived', 'stateHistory');
  };
  /** The leave to read a decision from the wording of the page that holds it; none for one of the ledger or that no register holds. */
  const leaveOf = (od: OwnerDecisionX): Permit | undefined => {
    if (od.ledger || od.stateSource === 'stated') return undefined;
    return od.stateSource === 'history' ? input.history?.permits?.get(od.id) : pagePermit(od.src?.path ?? '', od.project, pageMeta(od.src?.path ?? '')?.stage);
  };
  // An owner decision, by the reading that gave its values: the ledger's (`ledger`), a register's column, the wording of a
  // page (`permit`), or a data file or front matter (`stated`); and what its last open row filled in (`filled`).
  const filled = new Map<EntityId, { permit: Permit; fields: string[] }>();
  const markDecision = (od: OwnerDecisionX, permit: Permit | undefined): void => {
    const register = od.decidedByLinks?.some(l => l.via.includes('register')) ?? false;
    const asked = given(od, 'question', 'concerns', 'recommendation'), answer = given(od, 'decidedDay', 'decidedText'), by = ['decidedBy', ...given(od, 'decidedByLinks')];
    if (od.ledger) {
      marks.set(od.id, 'ledger', 'state', 'tasks', 'answeredBy', ...asked, ...answer);
      marks.set(od.id, register || !od.decidedBy?.length ? 'ledger' : 'field', ...by);
    } else if (od.stateSource === 'stated') {
      marks.set(od.id, od.src?.path === CLEARED ? 'column' : 'field', 'state', 'tasks', ...by, ...answer);
      marks.set(od.id, 'derived', ...asked);
    } else if (permit) {
      marks.old(permit, od.id, 'tasks', ...by, 'answeredBy');
      if (od.stateSource === 'table' || od.stateSource === 'decided-table') marks.set(od.id, 'column', 'state');
      // Its row is gone from the open table (removedIn): no wording says that it is decided.
      else if (od.stateSource === 'history') marks.set(od.id, 'derived', 'state');
      else marks.old(permit, od.id, 'state');
      // The cells of its row; a decided row (T13) has no question.
      if (od.stateSource === 'prose') marks.old(permit, od.id, ...asked, ...answer);
      else {
        marks.set(od.id, od.stateSource === 'decided-table' ? 'derived' : 'column', ...asked);
        marks.set(od.id, 'column', ...answer);
      }
    }
    const row = filled.get(od.id);
    if (row) marks.old(row.permit, od.id, ...row.fields);
  };
  /** What says first that the ADR `a` concludes a decision: its front matter, its text, what holds the decision (a leave: wording). */
  const concludedBy = (a: Adr, l: { via: readonly DeciderVia[] }, od: OwnerDecisionX | undefined, permit: Permit | undefined): Permit | Exclude<Origin, 'old'> | undefined => {
    if (l.via.includes('front-matter')) return 'field';
    return (l.via.includes('adr-text') ? adrLeave(a) : undefined) ?? permit ?? (od?.stateSource === 'stated' ? 'column' : od?.ledger ? 'ledger' : undefined);
  };

  // ---- 1. entities, one per id ------------------------------------------------------------
  const byId = new Map<EntityId, Entity>();
  const put = (e: Entity, from: string) => {
    if (byId.has(e.id)) {
      note('warning', 'join-duplicate-id', `${e.id} (${e.kind}) from ${from} duplicates an entity of kind ${byId.get(e.id)!.kind}; the first is kept`, e.src);
      return;
    }
    byId.set(e.id, e);
  };
  // Entities are copied: the join fills fields in place and must not change its input.
  const copy = <T>(xs: readonly T[]): T[] => structuredClone(xs as T[]);
  for (const e of copy(input.plans.entities)) put(e, 'plans');
  for (const e of copy(input.status.entities)) put(e, 'status');
  for (const e of copy(input.adrs.entities)) put(e, 'adrs');
  for (const e of copy(input.components.part.entities)) put(e, 'components');
  for (const e of copy(input.contracts?.entities ?? [])) put(e, 'contracts');
  for (const e of copy(input.timeline.part.entities)) put(e, 'timeline');
  for (const e of copy(input.records.entities)) {
    if (e.kind === 'record') put(flattenRecord(e as ParsedRecord), 'records');
    else put(e, 'records');
  }

  // Doc fields onto records, proposals and ADRs; ADR text re-keyed by ADR id.
  const adrByPath = new Map<string, Adr>();
  for (const e of byId.values()) if (e.kind === 'adr' && (e as Adr).path) adrByPath.set((e as Adr).path!, e as Adr);
  const rekey = new Map<EntityId, EntityId>();   // doc path → entity id (ADRs)
  for (const d of input.docs.part.entities as Doc[]) {
    const adr = adrByPath.get(d.path);
    const target = adr ?? byId.get(d.id);
    if (!target) {
      if (d.kind !== 'doc') note('info', 'join-doc-unowned', `${d.path}: no ${d.kind} entity for this file; kept as a document`, d.src);
      byId.set(d.id, { ...d, kind: 'doc' });
      continue;
    }
    if (adr && adr.id !== d.id) rekey.set(d.id, adr.id);
    byId.set(target.id, mergeDocFields(target, d));
  }
  for (const [path] of adrByPath) {
    if (!input.docs.part.entities.some(d => d.id === path)) note('warning', 'join-adr-no-doc', `${path}: ADR file has no document entity`);
  }
  const shards: Record<string, DocShard> = {};
  for (const [name, shard] of Object.entries(input.docs.shards)) {
    const out: DocShard = {};
    for (const [id, text] of Object.entries(shard)) out[rekey.get(id) ?? id] = text;
    shards[name] = out;
  }

  const get = <T extends Entity>(id: EntityId | undefined, kind?: T['kind']): T | undefined => {
    if (!id) return undefined;
    const e = byId.get(id);
    return e && (!kind || e.kind === kind) ? (e as T) : undefined;
  };
  const all = <T extends Entity>(kind: T['kind']): T[] => [...byId.values()].filter(e => e.kind === kind) as T[];
  const tasks = all<Task>('task');
  const milestones = all<Milestone>('milestone');
  const versions = all<Version>('version');
  const records = all<HistoryRecord>('record').sort((a, b) => (recordOrder(a) < recordOrder(b) ? -1 : 1));
  const adrs = all<Adr>('adr');
  const prs = all<PullRequest>('pr');
  const findings = all<Finding>('finding') as FindingX[];
  const ods = all<OwnerDecision>('owner-decision') as OwnerDecisionX[];
  for (const a of adrs) {
    mark(a.id, adrLeave(a), a.fromFrontMatter ? 'field' : 'derived', ...given(a, 'projects', 'relations', 'delivers', 'basis'));
    marks.set(a.id, a.fromFrontMatter && a.frontMatter?.status === a.status ? 'field' : 'derived', 'status');
  }

  // ---- 1b. ADRs, records, documents: git times (the attribution below compares adding commits)
  const times = input.timeline.pathTimes;
  for (const a of adrs) {
    const pt = a.path ? times[a.path] : undefined;
    if (!pt) continue;
    if (!a.pr && pt.created.pr) a.pr = pt.created.pr;
    if (a.amendedBy.length === 0) a.amendedBy = pt.prs.filter(p => p !== a.pr);
    a.created ??= pt.created;
    a.lastChanged ??= pt.lastChanged;
  }
  for (const r of records) {
    const pt = times[r.path ?? r.id];   // by path: an archived record's id is not its path (lib/archive.ts)
    if (!pt) continue;
    r.addedAt ??= pt.created.t;
    if (!r.addedBy && pt.created.pr) r.addedBy = pt.created.pr;
    if (r.amendedBy.length === 0) r.amendedBy = pt.prs.filter(p => p !== r.addedBy);
    r.created ??= pt.created;
    r.lastChanged ??= pt.lastChanged;
  }
  for (const d of all<Doc>('doc')) {
    const pt = times[d.path];
    if (!pt) continue;
    d.created ??= pt.created;
    d.lastChanged ??= pt.lastChanged;
  }
  // A 依据 link into the ADR itself is no other document. adrs.ts skips in-page links
  // ("[不采纳的方案](#不采纳的方案)", ADR-0036); this guards against any other path back to the file.
  for (const a of adrs) {
    if (!a.basisDocs || !a.path) continue;
    const dir = `${a.path.slice(0, a.path.lastIndexOf('/') + 1)}`;
    const kept = a.basisDocs.filter(p => p !== dir && p !== a.path);
    if (kept.length !== a.basisDocs.length) {
      note('info', 'join-adr-basis-anchor', `${a.id}: ${a.basisDocs.length - kept.length} 依据 link(s) point into the ADR itself, not at another document`, a.src);
      if (kept.length > 0) a.basisDocs = kept;
      else delete a.basisDocs;
    }
  }
  // The text of a record without front matter cannot register a finding whose register row was added
  // before the record was.
  let lateClaims = 0;
  for (const r of records) {
    if (r.fromFrontMatter) continue;
    const kept = r.findings.filter(id => { const added = input.timeline.registerTimes[id]?.addedIn; return !added || !addedAfter(r, { addedIn: added }); });
    lateClaims += r.findings.length - kept.length;
    r.findings = kept;
  }
  if (lateClaims > 0) note('info', 'join-finding-late-claim', `${lateClaims} finding(s) listed as registered by a record added after their register row; not counted as registered there`);
  // ADRs a record without front matter introduced: besides those its text says it decided, every ADR
  // it names that the same casxi-build commit (PR) added.
  const adrById = new Map(adrs.map(a => [a.id, a]));
  const addedTogether = (a: Adr, r: HistoryRecord) =>
    (!!a.pr && !!r.addedBy && a.pr === r.addedBy) || (!!a.created?.commit && !!r.addedCommit && a.created.commit === r.addedCommit);
  for (const r of records) {
    if (r.fromFrontMatter || !r.citedAdrs?.length) continue;
    const together = r.citedAdrs.filter(id => { const a = adrById.get(id); return !!a && addedTogether(a, r); });
    if (together.length === 0) continue;
    r.adrs = uniq([...r.adrs, ...together]).sort();
    const rest = r.citedAdrs.filter(id => !together.includes(id));
    if (rest.length > 0) r.citedAdrs = rest;
    else delete r.citedAdrs;
  }

  // ---- 2. status onto tasks, milestones, stages -------------------------------------------
  const st = input.status.status;
  // Frozen versions (stage plans archived with their project) take the archived status pages.
  const frozen = new Set(versions.filter(v => v.phase === 'frozen').map(v => v.id));
  const archivedMissing: EntityId[] = [];
  // The switched projects' current stages, by version id, and their stages from the switch on (koine/0.3/A05/T02 D3); the
  // stage read beside a new one the export has not written as when the table named it (stageReads; koine/0.3/A04/T03 D3),
  // but its page is not judged (koine/0.3/A04/T07 D2).
  const ledgerOf = new Map<EntityId, LedgerStage>((input.ledger ? stageReads(input.ledger) : []).map(s => [`${s.project}@${s.stage}`, s]));
  const ledgerVersion = (version: EntityId) => !!input.ledger && isLedgerStage(input.ledger, version.split('@')[0], version.split('@')[1]);
  // A task of a switched stage read from the export takes T56's work state, the active-slot function's as the export
  // writes it (ledger/export/snapshot.ts: an idle reserved row PLANNED, a started task out of the slots BLOCKED), over
  // the rendered page's row and the projection (DD-352); none where the export wrote no T56 row of the task.
  const takeT56 = (w: Task | Milestone): void => {
    const work = w.kind === 'task' ? ledgerOf.get(w.version)?.tasks?.get(w.id)?.work : undefined;
    if (work === undefined || !vocab().works.includes(work as Work)) return;
    w.work = work as Work;
    marks.set(w.id, 'ledger', 'work');
  };
  const fromLedger: Milestone[] = [];
  for (const w of [...tasks, ...milestones]) {
    const s = st[w.id] ?? (frozen.has(w.version) ? input.status.archived[w.id] : undefined);
    // Until a row or the ledger gives one: PLANNED, or CANCELLED by the plan's table (T05).
    marks.set(w.id, w.work === 'CANCELLED' ? 'column' : 'derived', 'work');
    marks.set(w.id, 'derived', 'result');
    // Cancelled by the plan of the commit read: without a row, and on a stage of a switched project with one too, as the
    // export lists a cancelled task the ledger has events of (0.3's DD-428; `stage-status-cancelled`, info, says so). What
    // T56 says it waits for stays in its ledger mark (markLedger); the active slots below, which mark it, leave it out.
    if (w.kind === 'task' && w.work === 'CANCELLED' && (!s || ledgerVersion(w.version))) {
      if (ledgerVersion(w.version)) marks.set(w.id, 'ledger', 'wait');
      continue;
    }
    if (!s) {
      if (frozen.has(w.version)) archivedMissing.push(w.id);
      else if (ledgerVersion(w.version)) {
        // A stage of a switched project with no row of it (a task a plan change added, a stage closed after the switch,
        // whose directory is not read once the export has written the current one, koine/0.3/A04/T07 D2): the ledger's
        // state when it has events of the task, else PLANNED, NOT RUN; a milestone as its tasks give it.
        const t = w.kind === 'task' ? input.ledger!.group?.tasks[w.id] : undefined;
        if (t && vocab().works.includes(t.work as Work)) {
          w.work = t.work as Work;
          w.result = t.result as typeof w.result;
          marks.set(w.id, 'ledger', 'work', 'result');
        }
        takeT56(w);
        if (w.kind === 'milestone') fromLedger.push(w);
      } else note('warning', 'join-status-missing', `${w.id} has no row on its status page`, w.src);
      continue;
    }
    if (!vocab().works.includes(s.work)) continue;
    w.work = s.work;
    w.result = s.result;
    if (s.note) w.note = s.note;
    marks.set(w.id, s.src.path === renderedPage(w.project, stageOf(w.version)) ? 'ledger' : 'column', 'work', 'result', ...given(w, 'note'));
    takeT56(w);
    if (w.kind === 'task' && s.findingEvents?.length) {
      w.findingEvents = s.findingEvents;
      mark(w.id, pagePermit(s.src.path, w.project, stageOf(w.version)), 'derived', 'findingEvents');
    }
  }
  for (const m of fromLedger) {
    const states = new Map(tasks.filter(t => t.milestone === m.id && t.work !== 'CANCELLED').map(t => [t.id, [t.work, t.result] as [string, string]]));
    const [work, result] = derivedMilestone([...states.keys()], states);
    m.work = work as Work;
    m.result = result as typeof m.result;
    marks.set(m.id, 'derived', 'work', 'result');
  }
  if (archivedMissing.length > 0) {
    note('info', 'join-status-missing-archived', `${archivedMissing.length} tasks and milestones of frozen versions have no row on the archived status pages, e.g. ${archivedMissing[0]}`);
  }
  // A row of a switched stage's rendered page with the mark that the T56 of the same export lists (of a milestone: a task
  // of it) is the export's reading of its plan, not that of the commit read: info (koine/0.3/A05/T07 D5 (d), 0.3's DD-417).
  for (const id of Object.keys(st)) {
    if (byId.has(id)) continue;
    const [project, stage] = id.split('/');
    const read = ledgerOf.get(`${project}@${stage}`);
    if (read && input.ledger && readBeside(input.ledger, read)) continue;
    const given = !!read && st[id].src.path === renderedPage(read.project, read.stage) && exportGives(id, read);
    note(given ? 'info' : 'warning', 'join-status-unknown', `status row ${id} names no task or milestone of the plans${given ? `; ${EXPORT_GIVES}` : ''}`, st[id].src);
  }
  const history = input.timeline.statusHistory;
  for (const w of [...tasks, ...milestones]) w.statusHistory = history[w.id] ?? [];
  if (input.ledger) markLedger(input.ledger, ledgerOf, versions, tasks, all<Criterion>('criterion'));

  for (const stage of all<Stage>('stage')) {
    const s = input.status.stages.find(x => x.key === stage.key);
    if (s) {
      stage.work = s.work;
      stage.result = s.result;
      stage.evidence = s.evidence;
      if (s.resultText) stage.resultText = s.resultText;
      if (s.legacyKey) stage.legacyKey = s.legacyKey;
    } else {
      note('warning', 'join-stage-status-missing', `${stage.key} has no row in progress/README.md 跨项目阶段`, stage.src);
    }
    if (history[stage.key]) stage.statusHistory = history[stage.key];
  }

  // ---- 3. records onto tasks and milestones; PRs ------------------------------------------
  // What is found in the text of a record is no key of its front matter: computed, or old without front matter.
  const inText = ['criteriaLine', 'mentionedPrs', 'citedAdrs'], stated = varying('record').filter(f => !inText.includes(f));
  for (const r of records) {
    const leave = old.permit({ kind: 'record', file: r.id, head: r.fromFrontMatter });
    mark(r.id, leave, r.fromFrontMatter ? 'field' : 'derived', ...given(r, ...stated));
    mark(r.id, leave, 'derived', ...given(r, ...inText));
  }
  const recordsOf = new Map<EntityId, HistoryRecord[]>();
  const primaryOf = new Map<EntityId, HistoryRecord[]>();
  for (const r of records) {
    for (const id of uniq([r.task, ...r.tasks].filter((x): x is string => !!x))) {
      const w = byId.get(id);
      if (!w || (w.kind !== 'task' && w.kind !== 'milestone')) continue;
      (recordsOf.get(id) ?? recordsOf.set(id, []).get(id)!).push(r);
      if (id === r.task) (primaryOf.get(id) ?? primaryOf.set(id, []).get(id)!).push(r);
    }
  }
  for (const m of milestones) {
    const rs = recordsOf.get(m.id);
    if (rs?.length) m.records = rs.map(r => r.id);
    marks.derive(m.id, 'derived', ['records'], (rs ?? []).map(r => [r.id, 'tasks'] as const));
  }

  // PRs named by records. A PR a batch's record lists (`prs`, `budget_prs`) is about the task of the
  // record, and a casxi-build PR about the tasks of the records it added (the timeline's, and the ones
  // the join knows), those a title or branch names only before koine's switch (timeline.ts). A
  // component PR no front matter lists belongs to the task whose status note names it, else to that of
  // the earliest-added implementation record without front matter (batch, close, stop, decision) that
  // names it: such a record names PRs in passing too ("main `dc973a0`（#34）", baselines) (prOwners).
  const prById = new Map(prs.map(p => [p.id, p]));
  const repoOfProject = (p: string | undefined) => (p ? byId.get(p)?.kind === 'project' && (byId.get(p) as Project).repo?.name : undefined) || p;
  // The records a PR's tasks come from; before koine's switch its title and branch give them (timeline.ts prPermits).
  const tasksFrom = new Map<EntityId, Inputs>();
  const givenBy = (pr: EntityId, r: EntityId) => (tasksFrom.get(pr) ?? tasksFrom.set(pr, []).get(pr)!).push([r, 'task']);
  const listed = new Set<EntityId>();
  for (const r of records) {
    if (!r.fromFrontMatter || !batchKinds().has(r.recordKind)) continue;
    const task = r.task && get<Task>(r.task, 'task') ? r.task : undefined;
    for (const id of task ? [...r.prs, ...(r.budgetPrs ?? [])] : []) {
      const pr = prById.get(id);
      if (!pr) continue;
      listed.add(id);
      if (!pr.tasks.includes(task!)) pr.tasks.push(task!);
    }
  }
  // The notes of the pages whose wording may be read, page by page (old-reading/).
  const notePages = new Map<string, Permit | undefined>();
  const noted = tasks.filter(t => {
    const page = t.note ? (st[t.id] ?? input.status.archived[t.id])?.page : undefined;
    if (page === undefined) return false;
    if (!notePages.has(page)) notePages.set(page, pagePermit(page, t.project, stageOf(t.version)));
    return notePages.get(page) !== undefined;
  });
  const owners = prOwners(records.filter(r => !r.fromFrontMatter), id => prById.get(id),
    noteOwners([...notePages.values()].filter(p => p !== undefined), noted, id => prById.get(id), repoOfProject));
  for (const r of records) {
    const task = r.task && get<Task>(r.task, 'task') ? r.task : undefined;
    for (const id of [...r.prs, ...(r.mentionedPrs ?? [])]) {
      const pr = prById.get(id);
      if (pr && pr.repo !== 'casxi-build' && !pr.records.includes(r.id)) pr.records.push(r.id);
    }
    if (r.addedBy && task) {
      const pr = prById.get(r.addedBy);
      if (pr && !pr.tasks.includes(task)) pr.tasks.push(task);
      if (pr) givenBy(pr.id, r.id);
    }
  }
  const owned = new Map<EntityId, Permit>();
  for (const [id, task] of owners) {
    if (listed.has(id)) continue;
    const pr = prById.get(id)!;
    if (!get(task, 'task') || pr.tasks.includes(task)) continue;
    pr.tasks.push(task);
    // The record that names it (prOwners), else the status note of the task.
    const rec = records.find(r => !r.fromFrontMatter && r.task === task && r.prs.includes(id));
    const note = rec ? undefined : notePages.get((st[task] ?? input.status.archived[task])?.page ?? '');
    if (rec) givenBy(id, rec.id);
    else if (note) owned.set(id, note);
  }
  // A koine PR whose records and pages name no one project (timeline.ts, from koine's switch on) has that of its tasks.
  for (const p of prs) {
    if (p.project || p.repo !== 'casxi-build') continue;
    const own = uniq(p.tasks.map(t => t.split('/')[0] as ProjectId));
    p.project = own.length === 1 ? own[0] : 'build';
  }
  for (const p of prs) {
    const wording = input.timeline.prPermits?.get(p.id), note = wording ?? owned.get(p.id);
    if (note) marks.old(note, p.id, 'tasks');
    else marks.derive(p.id, 'derived', ['tasks'], tasksFrom.get(p.id) ?? []);
    // Of koine's PRs the project follows the tasks, and the records are those it added (git); a component's PR has its
    // repository's project, and the records that name it.
    const koine = p.repo === 'casxi-build';
    if (wording) marks.old(wording, p.id, ...given(p, 'project'));
    else marks.derive(p.id, 'derived', given(p, 'project'), koine ? [[p.id, 'tasks']] : []);
    marks.derive(p.id, 'derived', ['records'], koine ? [] : p.records.map(id => [id, 'prs'] as const));
  }
  /**
   * The PRs of a task's own record that are the task's: those its front matter lists; of one without front matter,
   * casxi-build PRs, the PRs the task owns, and PRs that are not entities (other repositories, not merged).
   */
  const ownPrs = (task: EntityId, r: HistoryRecord) => r.prs.filter(id => {
    if (/#0$/.test(id)) return false;
    const pr = prById.get(id);
    return r.fromFrontMatter || !pr || pr.repo === 'casxi-build' || owners.get(id) === task;
  });
  // A batch lists the merge commits of its own PRs (git: each component PR's merge commit): a merge
  // of another PR the record names is dropped, a merged PR of the batch whose merge the record does
  // not name gains it (in merge order).
  const prOfMerge = new Map<string, PullRequest>();
  for (const p of prs) if (p.mergeCommit && p.repo !== 'casxi-build') prOfMerge.set(`${p.repo}@${p.mergeCommit.slice(0, 7)}`, p);
  let foreignMerges = 0, addedMerges = 0;
  const batchMerges = (merges: readonly EntityId[], own: readonly EntityId[]): EntityId[] => {
    const kept = merges.filter(m => { const p = prOfMerge.get(m); return !p || own.includes(p.id); });
    foreignMerges += merges.length - kept.length;
    const missing = own.map(id => prById.get(id)).filter((p): p is PullRequest => !!p?.mergeCommit && p.repo !== 'casxi-build')
      .map(p => `${p.repo}@${p.mergeCommit!.slice(0, 7)}`).filter(m => !kept.includes(m));
    if (missing.length === 0) return kept;
    addedMerges += missing.length;
    const at = (m: EntityId) => { const t = prOfMerge.get(m)?.mergedAt; return t ? Date.parse(t) : Number.MAX_SAFE_INTEGER; };
    return [...kept, ...missing].map((m, i) => ({ m, i })).sort((a, b) => at(a.m) - at(b.m) || a.i - b.i).map(x => x.m);
  };
  const prsOfTask = new Map<EntityId, EntityId[]>();
  for (const p of prs) for (const t of p.tasks) (prsOfTask.get(t) ?? prsOfTask.set(t, []).get(t)!).push(p.id);
  const prTime = (id: EntityId) => prById.get(id)?.mergedAt;
  const byPrTime = (a: EntityId, b: EntityId) => {
    const ta = prTime(a), tb = prTime(b);
    if (ta && tb) return Date.parse(ta) - Date.parse(tb) || a.localeCompare(b);
    if (ta) return -1;
    if (tb) return 1;
    return a.localeCompare(b, 'en', { numeric: true });
  };

  // ADR delivers → tasks.
  const adrsOfTask = new Map<EntityId, EntityId[]>();
  for (const a of adrs) {
    for (const c of a.delivers) {
      const t = c.split('#')[0];
      (adrsOfTask.get(t) ?? adrsOfTask.set(t, []).get(t)!).push(a.id);
    }
  }

  const criteria = new Map(all<Criterion>('criterion').map(c => [c.id, c]));
  // Denominators records state under a criterion reference (`<task>#Dn`, ADR-0081 decision 7), by task.
  const stating = new Map<EntityId, { r: HistoryRecord; k: string; d: NonNullable<HistoryRecord['denominators']>[string] }[]>();
  for (const r of records) {
    if (r.fieldConfidence?.denominators !== 'front-matter') continue;
    for (const [ref, d] of Object.entries(r.denominators ?? {})) {
      const m = /^(.+)#(D[1-9]\d*)$/.exec(ref);
      if (m) (stating.get(m[1]) ?? stating.set(m[1], []).get(m[1])!).push({ r, k: m[2], d });
    }
  }
  /** The time a record was added, the working tree's last. */
  const added = (r: HistoryRecord) => (r.addedAt ? Date.parse(r.addedAt) : Number.MAX_SAFE_INTEGER);
  /** Records in the order they were stated: day, the time they were added, a start record after the others of one PR, path. */
  const statedOrder = (a: HistoryRecord, b: HistoryRecord) => {
    return (a.day ?? '').localeCompare(b.day ?? '') || added(a) - added(b)
      || Number(a.recordKind === 'start') - Number(b.recordKind === 'start') || a.id.localeCompare(b.id);
  };
  for (const t of tasks) {
    const rs = recordsOf.get(t.id) ?? [];
    const primary = primaryOf.get(t.id) ?? [];
    t.records = rs.map(r => r.id);
    marks.derive(t.id, 'derived', ['records'], rs.map(r => [r.id, 'tasks'] as const));
    // Batches, in order: number, then day, the time the record was added, and kind (a stop or a
    // decision before the batch it interrupts, the close last: kalyx/0.1/F01/T04 批 1 停止 → 结案).
    const batches: Batch[] = [];
    const addedAtOf = new Map(primary.map(r => [r.id, r.addedAt ?? '']));
    for (const r of primary) {
      if (!batchKinds().has(r.recordKind)) continue;
      if (r.batch === undefined) {
        // A single record without `batch` is in its draft stage (shared/single.ts draftStage; `batch` is one of the close
        // side's keys), or past it and missing a required key, front-matter's error: no info (review 1 R1-3).
        if (r.recordKind !== 'single') note('info', 'join-batch-unnumbered', `${r.id}: ${r.recordKind} record of ${t.id} has no batch number; not listed as a batch`, r.src);
        continue;
      }
      // The PR that added the record comes first where it did the batch's work (carriesBatch).
      const own = uniq([...(r.addedBy && carriesBatch(r, t.budget, prById.get(r.addedBy)) ? [r.addedBy] : []), ...ownPrs(t.id, r)]);
      batches.push({
        // A single record (ADR-0083) is its task's batch 1, which closes it: a close batch (inventory no 28).
        n: r.batch, record: r.id, ...(r.day ? { day: r.day } : {}), kind: (r.recordKind === 'single' ? 'close' : r.recordKind) as Batch['kind'],
        checked: r.checked, ...(r.unchecked !== undefined ? { unchecked: r.unchecked } : {}),
        progress: { ...r.progress }, prs: own, merges: batchMerges(r.merges, own), closes: r.closes, findings: r.findings,
      });
    }
    const addedTime = (id: EntityId) => { const v = addedAtOf.get(id); return v ? Date.parse(v) : Number.MAX_SAFE_INTEGER; };
    batches.sort((a, b) => a.n - b.n || (a.day ?? '').localeCompare(b.day ?? '') || addedTime(a.record) - addedTime(b.record)
      || BATCH_RANK[a.kind] - BATCH_RANK[b.kind] || a.record.localeCompare(b.record));
    t.batches = batches;
    marks.derive(t.id, 'derived', ['batches'], batches.map(b => [b.record, 'batch'] as const));
    // Criteria: first tick, counter progress, denominators.
    const starts = primary.filter(r => r.recordKind === 'start');
    // Denominators (ADR-0081 decision 7; 0.3's DD-211): each criterion's from the latest record that
    // states it, a start record of the task (its front matter, else its 分母清单) or any other record
    // whose front matter writes `denominators`: one of the task's own under the criterion key, any
    // record under the criterion reference (stating, above).
    const denominators = new Map<string, { total?: number; text?: string; counts?: number[]; record: EntityId }>();
    const own = primary.filter(r => r.recordKind === 'start' || r.fieldConfidence?.denominators === 'front-matter')
      .flatMap(r => Object.entries(r.denominators ?? {}).filter(([k]) => !k.includes('#')).map(([k, d]) => ({ r, k, d })));
    const statements = [...own, ...(stating.get(t.id) ?? [])].sort((a, b) => statedOrder(a.r, b.r));
    for (const x of statements) denominators.set(x.k, { ...x.d, record: x.r.id });
    // A batch's counts are judged by the denominators as they stood when its record was written (a
    // claim's denominator is the latest stated by then): those of the records stated no later than it
    // (statedOrder), itself included, and of those added with it (the same day and time added: one
    // PR, or both in the working tree), whatever their paths say; a criterion none of them states
    // takes its first.
    const recordOf = new Map(primary.map(r => [r.id, r]));
    const addedWith = (a: HistoryRecord, b: HistoryRecord) => a.day === b.day && a.addedAt === b.addedAt;
    const denominatorsAt = (id: EntityId): Denominators => {
      const r = recordOf.get(id);
      if (!r) return denominators;
      const at: Denominators = new Map();
      for (const x of statements) if (!at.has(x.k) || statedOrder(x.r, r) <= 0 || addedWith(x.r, r)) at.set(x.k, { ...x.d, record: x.r.id });
      return at;
    };
    // A counter of front matter is the criterion's it is written under; one of prose is tied to the criterion it fits.
    const permitOf = new Map<EntityId, Permit>();
    for (const r of primary) {
      const permit = old.permit({ kind: 'record', file: r.id, head: r.fromFrontMatter });
      if (permit) permitOf.set(r.id, permit);
    }
    const oldBatches = batches.filter(b => permitOf.has(b.record));
    const counters = headCounters(batches.filter(b => recordOf.get(b.record)?.fromFrontMatter), denominatorsAt);
    if (oldBatches.length > 0) {
      const keys = t.criteria.map(id => criteria.get(id)?.key).filter((k): k is string => !!k);
      const read = assignCounters(oldBatches.map(b => permitOf.get(b.record)!), keys, oldBatches, primary, denominators, denominatorsAt);
      const at = new Map(batches.map((b, i) => [b.record, i]));
      for (const [key, list] of read) counters.set(key, [...list, ...(counters.get(key) ?? [])].sort((a, b) => at.get(a.record)! - at.get(b.record)!));
    }
    // The batch after which a plan change last reopened a criterion (`criteria_reopened`), and when that record was added:
    // only ticks of later batches count, and of records outside a numbered batch those added later, the last of them all
    // (metadata.md; 0.3's DD-251), as the ledger's projection has it.
    const reopened = new Map<string, { after: number; at: number }>();
    for (const r of rs) {
      for (const x of r.criteriaReopened ?? []) {
        if (x.task !== t.id) continue;
        for (const key of x.criteria) {
          const last = reopened.get(key);
          reopened.set(key, { after: Math.max(x.afterBatch, last?.after ?? 0), at: Math.max(added(r), last?.at ?? 0) });
        }
      }
    }
    const numbered = new Set(batches.map(b => b.record));
    // Ticks of records of other tasks (`criteria_others`), and those a record without front matter states outside its
    // criteria line (records.ts StatedTick).
    const others = records.filter(r => r.criteriaOthers?.some(ref => ref.startsWith(`${t.id}#`)));
    const stated = rs.flatMap(r => ((r as RecordX).ticks ?? []).filter(k => k.task === t.id).map(k => ({ r, k })))
      .sort((a, b) => TICK_RANK[a.k.from] - TICK_RANK[b.k.from]);
    for (const cid of t.criteria) {
      const c = criteria.get(cid);
      if (!c) continue;
      // A start record's `criteria_checked` ticks at batch 0 (ADR-0081 decision 8).
      const again = reopened.get(c.key);
      const ticking = batches.filter(b => b.checked.includes(c.key) && (!again || b.n > again.after));
      const atStart = !again ? starts.find(r => r.fieldConfidence?.criteria === 'front-matter' && r.checked.includes(c.key)) : undefined;
      // Of a criterion reopened: the last record outside a numbered batch that ticks it since, unless a batch does later.
      const since = !again ? undefined : [
        ...primary.filter(r => r.checked.includes(c.key) && !numbered.has(r.id)), ...others.filter(r => r.criteriaOthers!.includes(c.id)),
      ].filter(r => added(r) > again.at).sort((a, b) => added(a) - added(b)).at(-1);
      const last = ticking.at(-1);
      const tick = !again ? ticking[0] : since && last && added(since) > added(recordOf.get(last.record)!) ? undefined : last;
      if (atStart) c.checked = { batch: 0, record: atStart.id, ...(atStart.day ? { day: atStart.day } : {}), prs: ownPrs(t.id, atStart) };
      else if (tick) c.checked = { batch: tick.n, record: tick.record, ...(tick.day ? { day: tick.day } : {}), prs: tick.prs };
      else {
        // Ticked outside a numbered batch: the criteria line of another record of the task (a
        // directive or decision record), a record of another task, else a stated tick.
        const counts = (r: HistoryRecord) => !again || r === since;
        const other = primary.find(r => r.checked.includes(c.key) && counts(r));
        const elsewhere = other ? undefined : others.find(r => r.criteriaOthers!.includes(c.id) && counts(r));
        const hit = again || other || elsewhere ? undefined : stated.find(x => x.k.keys.includes(c.key));
        let check: CriterionCheck | undefined;
        if (other) {
          check = { record: other.id, ...(other.day ? { day: other.day } : {}), prs: ownPrs(t.id, other), via: 'record-line', confidence: 'high' };
        } else if (elsewhere) {
          check = {
            record: elsewhere.id, ...(elsewhere.day ? { day: elsewhere.day } : {}), prs: elsewhere.addedBy ? [elsewhere.addedBy] : [],
            via: 'criteria-others', confidence: 'high',
          };
        } else if (hit) {
          // "已在开工记录中取得": the tick is the start record's; the stating record is kept apart.
          const at = hit.k.in === 'start' ? (starts[0] ?? hit.r) : hit.r;
          check = {
            record: at.id, ...(at.day ? { day: at.day } : {}),
            prs: hit.k.from === 'close-summary' || !at.addedBy ? [] : [at.addedBy],
            via: hit.k.from, confidence: hit.k.confidence, ...(at !== hit.r ? { statedIn: hit.r.id } : {}),
          };
        }
        if (check) c.checked = check;
      }
      const seen = c.checked as CriterionCheck | undefined;
      if (seen) marks.derive(c.id, 'derived', ['checked'], [[seen.record, 'checked'], ...(seen.statedIn ? [[seen.statedIn, 'ticks'] as const] : [])]);
      c.progress = counters.get(c.key) ?? [];
      marks.derive(c.id, 'derived', ['progress'], c.progress.map(x => [x.record, 'progress'] as const));
      const d = denominators.get(c.key);
      if (d) {
        c.denominator = { ...(d.total !== undefined ? { total: d.total } : {}), ...(d.text ? { text: d.text } : {}), record: d.record };
        marks.derive(c.id, 'derived', ['denominator'], [[d.record, 'denominators']]);
      }
    }
    // PRs: implementation PRs of the task's own records, the casxi-build PRs that added any of its
    // records, and PRs whose branch, title or records map to the task.
    t.prs = uniq([
      ...primary.filter(r => batchKinds().has(r.recordKind)).flatMap(r => ownPrs(t.id, r)).filter(id => !prById.get(id) || prById.get(id)!.repo !== 'casxi-build'),
      ...rs.flatMap(r => (r.addedBy ? [r.addedBy] : [])),
      ...(prsOfTask.get(t.id) ?? []),
    ]).sort(byPrTime);
    // Each PR by the first of the three that gives it: the record that lists it, the record it added, its own tasks.
    const prFrom = new Map<EntityId, Inputs[number]>();
    for (const r of rs) if (r.addedBy) prFrom.set(r.addedBy, [r.id, 'tasks']);
    for (const r of primary) for (const id of r.prs) prFrom.set(id, [r.id, 'prs']);
    marks.derive(t.id, 'derived', ['prs'], t.prs.map(id => prFrom.get(id) ?? [id, 'tasks']));
    // ADRs the task introduced or decided: those its own records introduce (`adrs`) and those whose
    // 交付 names its criteria. An ADR a record only cites is not one.
    const links = new Map<EntityId, { via: Set<AdrVia>; record?: EntityId }>();
    const link = (adr: EntityId, via: AdrVia, record?: EntityId) => {
      const l = links.get(adr) ?? { via: new Set<AdrVia>() };
      l.via.add(via);
      if (record && !l.record) l.record = record;
      links.set(adr, l);
    };
    for (const r of primary) for (const a of r.adrs) if (adrById.has(a)) link(a, 'record', r.id);
    for (const a of adrsOfTask.get(t.id) ?? []) link(a, 'delivers');
    t.adrs = [...links.keys()].sort();
    marks.derive(t.id, 'derived', ['adrs', ...(links.size > 0 ? ['adrLinks'] : [])],
      [...links].flatMap(([adr, l]) => [...(l.record ? [[l.record, 'adrs'] as const] : []), ...(l.via.has('delivers') ? [[adr, 'delivers'] as const] : [])]));
    if (links.size > 0) {
      t.adrLinks = t.adrs.map(id => ({ adr: id, via: [...links.get(id)!.via].sort(), ...(links.get(id)!.record ? { record: links.get(id)!.record! } : {}) }));
    }
    t.artifacts = dedupeArtifacts(primary.flatMap(r => r.artifacts));
    marks.derive(t.id, 'derived', ['artifacts'], primary.filter(r => r.artifacts.length > 0).map(r => [r.id, 'artifacts'] as const));
    const permits = [...permitOf.values()];
    const use = primary.length > 0 && permits.length === primary.length ? budgetUse(permits, t, batches, primary, id => prById.get(id))
      : taskBudget(t, batches, primary, id => prById.get(id));
    if (use) {
      t.budgetUse = use;
      marks.derive(t.id, 'derived', ['budgetUse'], primary.map(r => [r.id, 'prs'] as const));
    }
    // started / closed. A single record (ADR-0083) is the start and the close: started on its date (the freeze day),
    // closed on date_end, the day its second section was written, else on its date (koine/0.3/A03/T00 inventory no 28).
    const startRec = starts[0] ?? primary.find(r => r.recordKind === 'single');
    const firstIn = t.statusHistory.find(h => h.work === 'IN PROGRESS');
    let closedBy: EntityId | undefined;
    if (startRec?.day) t.started = startRec.day;
    else if (firstIn) t.started = dayOf(firstIn.t);
    if (t.work === 'COMPLETE') {
      const closeRec = [...primary].reverse().find(r => r.closes || r.recordKind === 'close');
      const lastComplete = [...t.statusHistory].reverse().find(h => h.work === 'COMPLETE');
      const closeDay = closeRec?.recordKind === 'single' ? closeRec.dayEnd ?? closeRec.day : closeRec?.day;
      if (closeDay) t.closed = closeDay;
      else if (lastComplete) t.closed = dayOf(lastComplete.t);
      // No start record and never IN PROGRESS: it started when it was first COMPLETE (an owner
      // pause to BLOCKED before that is not a start).
      if (!t.started) {
        const firstComplete = t.statusHistory.find(h => h.work === 'COMPLETE');
        if (firstComplete) t.started = dayOf(firstComplete.t);
      }
      if (closeDay) closedBy = closeRec!.id;
    }
    // The day of the record, else of the row's first such state in the history of the page.
    if (t.started) marks.derive(t.id, 'derived', ['started'], startRec?.day ? [[startRec.id, 'day']] : []);
    if (t.closed) marks.derive(t.id, 'derived', ['closed'], closedBy ? [[closedBy, 'day']] : []);
  }

  // ---- 3b. components the tasks name (component-refs.ts) -------------------------------------
  if (input.contracts) {
    const index = componentIndex(all<Component>('component'), input.contracts.repos);
    const textOfDoc = (id: EntityId): string | undefined => {
      const shard = (byId.get(id) as Partial<DocFields> | undefined)?.contentShard;
      return shard ? input.docs.shards[shard]?.[id] : undefined;
    };
    for (const t of tasks) {
      const own = (primaryOf.get(t.id) ?? []).map(r => {
        const text = textOfDoc(r.id);
        return {
          id: r.id, artifacts: r.artifacts, ...(r.context ? { context: r.context } : {}), ...(r.src ? { src: r.src } : {}),
          ...(text !== undefined ? { text } : {}),
        };
      });
      const cs = t.criteria.map(id => criteria.get(id)).filter((c): c is Criterion => !!c);
      const res = taskComponents(t, cs, own, index);
      if (res.components.length > 0) {
        t.components = res.components;
        marks.derive(t.id, 'derived', ['components'], own.map(r => [r.id, 'artifacts'] as const));
      }
      for (const u of res.unresolved) {
        note('info', 'component-ref-unresolved', `${t.id}: ${u.repo}:${u.path} (${u.form}, ${u.where}) is no component file or directory at the ${u.repo} head`, u.src);
      }
      if (res.none) note('info', 'task-component-none', `${t.id}: its row, its own records and their context name no component`, t.src);
    }
  }

  if (foreignMerges > 0) note('info', 'join-batch-merge-foreign', `${foreignMerges} merge commit(s) a record names are another PR's (git); not listed as the batch's merges`);
  if (addedMerges > 0) note('info', 'join-batch-merge-added', `${addedMerges} merge commit(s) of a batch's own PRs (git) that its record does not name; added to the batch`);

  // ---- 4. findings and owner decisions ------------------------------------------------------
  const reg = input.timeline.registerTimes;
  const history2 = structuredClone({ findings: input.history?.findings ?? [], ownerDecisions: input.history?.ownerDecisions ?? [] });
  // The numbers of projects that are not frozen or archived (lib/vocab.ts); the others' rows are not entities.
  const live = liveIds(archivedProjects(input.plans.entities as readonly { kind: string; id: string; state?: string }[]));
  let skippedArchived = 0;
  for (const f of history2.findings) {
    if (byId.has(f.id)) continue;
    if (!live.finding.test(f.id)) { skippedArchived++; continue; }
    const r = reg[f.id];
    // A deleted row is resolved, unless it last said where it went (absorbed, transferred) or that
    // it is deferred; one that waited for the owner was settled by the deletion (KD-30, removed by
    // the OD-K16 decision PR).
    const last = r?.states.filter(s => s.state !== 'deleted').at(-1)?.state as FindingState | undefined;
    const e: FindingX = {
      ...f, present: false, stateSource: 'deleted',
      state: last && last !== 'open' && last !== 'unknown' && last !== 'awaiting-owner' ? last : 'resolved',
    };
    byId.set(e.id, e);
    findings.push(e);
  }
  for (const id of Object.keys(reg)) {
    if (byId.has(id)) continue;
    const r = reg[id];
    if (r.kind === 'finding' && live.finding.test(id) && r.removedIn) {
      note('warning', 'join-finding-history-missing', `${id} was deleted from ${r.page ?? 'a status page'} but its last row was not read`);
    } else if (!live.finding.test(id) && !live.decision.test(id)) {
      skippedArchived++;
    }
  }
  for (const od of history2.ownerDecisions) {
    if (byId.has(od.id) || !live.decision.test(od.id)) continue;
    const e: OwnerDecisionX = { ...od, present: false, state: 'decided' } as OwnerDecisionX;
    (e as OwnerDecision).stateSource = 'history';
    byId.set(e.id, e);
    ods.push(e);
  }
  if (skippedArchived > 0) note('info', 'join-archived-register', `${skippedArchived} register rows of archived pages (DS-, OD-01…OD-32 of System) are not entities`);

  for (const f of findings) {
    const r = reg[f.id];
    if (r) applyRegister(f, r);
  }
  for (const od of ods) {
    const r = reg[od.id];
    if (r) applyRegister(od, r);
  }

  // Finding sources: the status page, else a task's status note, else the record that registered
  // it, else the PR that added the row. The registering record (`registrar`) is never one added
  // after the row (KD-25: the record that resolved it three days later); the record added in the
  // same PR as the row wins over the first link of the 来源 cell (KD-171: the kyto plan change it
  // cites before "[批 2 记录]"; KD-80: the close record, not the 决策记录 that registered it).
  const noteRegistered = new Map<EntityId, EntityId>();
  for (const t of tasks) for (const ev of t.findingEvents ?? []) if (ev.event === 'registered' && !noteRegistered.has(ev.finding)) noteRegistered.set(ev.finding, t.id);
  const listing = new Map<EntityId, HistoryRecord[]>();
  for (const r of records) for (const id of r.findings) (listing.get(id) ?? listing.set(id, []).get(id)!).push(r);
  const recordById = new Map(records.map(r => [r.id, r]));
  for (const f of findings) {
    const reg = registrar(f, listing.get(f.id) ?? [], records, input.docs.backlinks[f.id] ?? []);
    const statusRec = f.sourceRecord ? recordById.get(f.sourceRecord) : undefined;
    if (statusRec && addedAfter(statusRec, f)) delete f.sourceRecord;
    if (reg && (reg.samePr || !f.sourceRecord)) {
      f.sourceRecord = reg.record.id;
      sourceRecordFrom.set(f.id, [[reg.record.id, 'findings']]);
    }
    if (f.sourceTask && get(f.sourceTask, 'task')) { f.sourceFrom = 'status'; continue; }
    if (f.sourceTask) delete f.sourceTask;
    // A 来源 cell that names a PR is the row's stated source (the register writes the PR when no task
    // produced the row, casxi-build #362 item 7): no task is inferred from records or PRs.
    if (f.sourcePr && f.sourceText !== undefined) { f.sourceFrom = 'status'; continue; }
    const fromNote = noteRegistered.get(f.id);
    if (fromNote) {
      f.sourceTask = fromNote;
      f.sourceFrom = 'note';
      sourceTaskFrom.set(f.id, [[fromNote, 'findingEvents']]);
      continue;
    }
    // A record about several tasks: the task whose section registers it; else the record's task.
    const rec = reg?.record;
    const section = rec ? (rec as RecordX).findingTasks?.[f.id] : undefined;
    const fromRecord = section && get(section, 'task') ? section : rec?.task && get(rec.task, 'task') ? rec.task : undefined;
    if (fromRecord) {
      f.sourceTask = fromRecord;
      f.sourceFrom = 'record';
      sourceTaskFrom.set(f.id, [[rec!.id, 'findings'], [rec!.id, 'task']]);
      continue;
    }
    const pr = f.addedIn?.pr ? prById.get(f.addedIn.pr) : undefined;
    if (pr) {
      const own = pr.tasks.filter(t => t.startsWith(`${f.project}/`));
      const pick = pr.tasks.length === 1 ? pr.tasks[0] : own.length === 1 ? own[0] : undefined;
      if (pick) { f.sourceTask = pick; f.sourceFrom = 'pr'; sourceTaskFrom.set(f.id, [[pr.id, 'tasks']]); }
    }
  }
  // The batch that registered a finding: that of its source task's record whose front matter lists it (`findings`).
  for (const f of findings) {
    const batch = listing.get(f.id)?.find(r => r.fromFrontMatter && r.batch !== undefined && r.task === f.sourceTask)?.batch;
    if (batch !== undefined) f.sourceBatch = batch;
  }
  for (const f of findings) markFinding(f);
  // A record without front matter registers exactly the findings it is the source record of: a
  // finding it lists that another record registered leaves its list, one whose source it is joins it.
  // Batches follow. What front matter lists (`findings`) stays as written.
  const registeredBy = new Map<EntityId, EntityId>();
  for (const f of findings) if (f.sourceRecord && recordById.has(f.sourceRecord)) registeredBy.set(f.id, f.sourceRecord);
  const sourced = new Map<EntityId, EntityId[]>();
  for (const [id, rec] of registeredBy) (sourced.get(rec) ?? sourced.set(rec, []).get(rec)!).push(id);
  let regMoved = 0;
  for (const r of records) {
    if (r.fromFrontMatter) continue;
    const kept = r.findings.filter(id => !registeredBy.has(id) || registeredBy.get(id) === r.id);
    const extra = (sourced.get(r.id) ?? []).filter(id => !kept.includes(id)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    if (kept.length === r.findings.length && extra.length === 0) continue;
    regMoved += r.findings.length - kept.length + extra.length;
    r.findings = [...kept, ...extra];
  }
  for (const t of tasks) for (const b of t.batches) b.findings = recordById.get(b.record)?.findings ?? b.findings;
  if (regMoved > 0) note('info', 'join-finding-source-record', `${regMoved} registered finding(s) moved to the record the finding names as its source (Finding.sourceRecord)`);
  const findingsOf = new Map<EntityId, EntityId[]>();
  for (const f of findings) if (f.sourceTask) (findingsOf.get(f.sourceTask) ?? findingsOf.set(f.sourceTask, []).get(f.sourceTask)!).push(f.id);
  const byNumber = (a: EntityId, b: EntityId) => a.localeCompare(b, 'en', { numeric: true });
  for (const t of tasks) {
    const primary = primaryOf.get(t.id) ?? [];
    t.findings = uniq([...(findingsOf.get(t.id) ?? []), ...primary.flatMap(r => r.findings).filter(id => byId.has(id))]).sort(byNumber);
    marks.derive(t.id, 'derived', ['findings'], [
      ...(findingsOf.get(t.id) ?? []).map(id => [id, 'sourceTask'] as const), ...primary.filter(r => r.findings.length > 0).map(r => [r.id, 'findings'] as const),
    ]);
  }

  // Owner decisions: the question, involved tasks and recommendation of a decided OD come from the
  // last version of its open-table row when the current page no longer has them (the intro prose
  // keeps at most a title). The tasks of one the ledger holds are T57's alone: a row's cell is text (T12).
  const koineRepo = input.repos.find(r => r.key === 'casxi-build')?.key ?? 'casxi-build';
  for (const od of ods) {
    const row = reg[od.id]?.lastRow;
    // A row of the export's page has no leave of its own, but that of the page that lists the decision now: none while the
    // project is switched, nor once it is rolled back (OD-D653).
    const permit = row && (input.timeline.rowPermits?.get(od.id) ?? leaveOf(od));
    if (!row || !permit) continue;
    const was = { ...od };
    fillFromRow(permit, od, od.ledger ? { ...row, concerns: '' } : row, koineRepo);
    if (od.ledger && od.concerns === '' && row.concerns) {
      od.concerns = row.concerns;
      od.fromRow = { repo: koineRepo, path: row.page, sha: row.commit, line: row.line };
    }
    const fields = (['question', 'concerns', 'recommendation', 'tasks'] as const).filter(k => od[k] !== was[k]);
    if (fields.length > 0) filled.set(od.id, { permit, fields });
  }
  // Decided by, and the inverse Adr.concludes, from the evidence for each (OD, decider) pair
  // (shared/model.ts DeciderVia); both sides then list the same pairs.
  // - A decision the ledger holds (T57), and one no register holds (sources/stated-decisions.ts): the ADRs whose front
  //   matter `concludes` it, where it is recorded (`recorded_in`, the 记入 cell, the data file), and the records whose
  //   front matter `resolves` it when nothing else holds it; no text says who decided it. What else names such a pair (the
  //   ADR naming the OD, a record or an ADR the removing PR added) is listed with it, and adds none.
  // - The others, read from a page (old-reading/): the ADR's own concludes (front matter or text), the status page
  //   (sources/status.ts: the clause's one ADR, the 分别 pairing, the 已决定 row, the record linked as where the deletion
  //   is noted), the records the removing PR added (resolving the OD, or a clause "OD-K12 已由 ADR-0020 作出结论"), the
  //   ADR naming the OD, and the ADR or record coming with the removing PR (casxi-build#179 added ADR-0020/21/22 and
  //   removed OD-K12/13/14). judgeDecider keeps a decider and gives its confidence.
  const backlinks = input.docs.backlinks;
  // Backlinks come keyed by document id (an ADR's file path); compare by entity id.
  const mentions = (target: EntityId, from: EntityId) => (backlinks[target] ?? []).some(b => (rekey.get(b.from) ?? b.from) === from);
  const textOf = (id: EntityId): string | undefined => {
    const shard = (byId.get(id) as Partial<DocFields> | undefined)?.contentShard;
    return shard ? input.docs.shards[shard]?.[id] : undefined;
  };
  const isAdrId = (id: EntityId) => /^ADR-\d{4}$/.test(id);
  const evidence = new Map<EntityId, Map<EntityId, DeciderEvidence>>();
  const evOf = (od: EntityId, id: EntityId): DeciderEvidence => {
    const m = evidence.get(od) ?? evidence.set(od, new Map()).get(od)!;
    return m.get(id) ?? m.set(id, { via: new Set() }).get(id)!;
  };
  for (const a of adrs) for (const od of a.concludes) evOf(od, a.id).via.add(a.fromFrontMatter ? 'front-matter' : 'adr-text');
  const wordedBy = new Map<EntityId, Permit>();
  for (const od of ods) {
    const permit = leaveOf(od);
    if (permit) wordedBy.set(od.id, permit);
    const listed = new Set(od.listedAdrs ?? []);
    for (const id of od.decidedBy ?? []) {
      const ev = evOf(od.id, id);
      ev.via.add('register');
      if (listed.has(id)) ev.listed = true;
      if (od.stateSource === 'decided-table') ev.table = true;
    }
    for (const id of od.resolvedBy ?? []) evOf(od.id, id).via.add('record');
    const known = evidence.get(od.id);
    const also = (id: EntityId, via: DeciderVia) => { if (permit) evOf(od.id, id).via.add(via); else known?.get(id)?.via.add(via); };
    const pr = od.removedIn?.pr;
    if (pr) {
      for (const r of records) {
        if (r.addedBy !== pr) continue;
        if (r.resolves.includes(od.id)) also(r.id, 'record');
        else if (mentions(od.id, r.id)) also(r.id, 'same-pr');
        const text = permit ? textOf(r.id) : undefined;
        for (const a of permit && text ? recordStatesDecider(permit, text, od.id) : []) if (adrById.has(a)) evOf(od.id, a).via.add('record');
      }
      for (const a of adrs) if (a.pr === pr && mentions(od.id, a.id)) also(a.id, 'same-pr');
    }
    for (const [id, ev] of evidence.get(od.id) ?? []) if (isAdrId(id) && mentions(od.id, id)) ev.via.add('adr-mentions');
  }
  const kept = new Map<EntityId, Map<EntityId, Confidence>>();
  const unconfirmed: string[] = [];
  for (const [odId, m] of evidence) {
    const k = new Map<EntityId, Confidence>();
    const permit = wordedBy.get(odId);
    if (!permit) {
      const od = byId.get(odId);
      for (const [id, ev] of m) k.set(id, statedDecider(id, ev.via, od?.kind === 'owner-decision' && (od as OwnerDecisionX).stateSource === 'stated'));
      kept.set(odId, k);
      continue;
    }
    for (const [id, ev] of m) { const c = judgeDecider(permit, id, ev); if (c) k.set(id, c); }
    if (![...k.keys()].some(isAdrId)) {
      for (const [id, ev] of m) { const c = isAdrId(id) ? judgeDecider(permit, id, ev, true) : undefined; if (c) k.set(id, c); }
    }
    for (const [id, ev] of m) if (isAdrId(id) && !k.has(id) && (ev.via.has('register') || ev.via.has('same-pr'))) unconfirmed.push(`${odId}←${id}`);
    kept.set(odId, k);
  }
  const linkOf = (od: EntityId, id: EntityId) => ({
    via: DECIDER_VIA_ORDER.filter(v => evidence.get(od)!.get(id)!.via.has(v)), confidence: kept.get(od)!.get(id)!,
  });
  const recOrder = new Map(records.map((r, i) => [r.id, i]));
  for (const od of ods) {
    const k = kept.get(od.id) ?? new Map<EntityId, Confidence>();
    // The page's order first, then the other ADRs, then records (chronological) and documents.
    const ids = uniq([
      ...(od.decidedBy ?? []).filter(id => k.has(id)),
      ...[...k.keys()].filter(isAdrId).sort((x, y) => x.localeCompare(y, 'en', { numeric: true })),
      ...[...k.keys()].filter(id => !isAdrId(id)).sort((x, y) => (recOrder.get(x) ?? Infinity) - (recOrder.get(y) ?? Infinity) || x.localeCompare(y)),
    ]);
    if (ids.length > 0 || od.decidedBy) od.decidedBy = ids;
    if (ids.length > 0) od.decidedByLinks = ids.map(id => ({ id, ...linkOf(od.id, id) }));
    if (ids.length > 0 && od.state === 'open' && !od.present) od.state = 'decided';
    delete od.listedAdrs;
    delete od.resolvedBy;
    markDecision(od, wordedBy.get(od.id));
  }
  // The inverse: an ADR concludes exactly the ODs it decides (OD-K12 → ADR-0020).
  for (const a of adrs) {
    const concludes = [...kept].filter(([, k]) => k.has(a.id)).map(([od]) => od).sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));
    a.concludes = concludes;
    if (concludes.length > 0) a.concludesLinks = concludes.map(od => ({ od, ...linkOf(od, a.id) }));
    const from = (a.concludesLinks ?? []).map(l => concludedBy(a, l, get<OwnerDecisionX>(l.od, 'owner-decision'), wordedBy.get(l.od)));
    const leave = from.find((x): x is Permit => typeof x === 'object') ?? (from.length === 0 ? adrLeave(a) : undefined);
    const one = from.length === 0 ? (a.fromFrontMatter ? 'field' : 'derived') : from.every(x => x === from[0]) ? from[0] as Exclude<Origin, 'old'> | undefined : undefined;
    mark(a.id, leave, one ?? 'derived', ...given(a, 'concludes', 'concludesLinks'));
  }
  if (unconfirmed.length > 0) {
    note('info', 'join-od-decider-unconfirmed', `${unconfirmed.length} ADR(s) not counted as deciding an owner decision: the status page names them only among several ADRs for several ODs (no 分别), or they only came with the PR that removed the row, and nothing else names the pair: ${unconfirmed.join(', ')}`);
  }

  // ---- 6. checkpoints, milestones, versions, projects ---------------------------------------
  const workOf = (id: EntityId) => get<Task>(id, 'task')?.work ?? get<Milestone>(id, 'milestone')?.work;
  const tagById = new Map(all<Tag>('tag').map(t => [t.id, t]));
  /** The key of the project's repository in the ids of tags and commits (koine's is casxi-build). */
  const projectRepo = (p: string) => normRepo(get<Project>(p, 'project')?.repo?.name ?? p);
  const checkpoints = all<Checkpoint>('checkpoint');
  for (const c of checkpoints) {
    c.counts = countTasks(c.tasks.map(id => get<Task>(id, 'task')).filter((t): t is Task => !!t));
    const s: CheckpointStatus | undefined = input.status.checkpoints[c.id];
    if (!s) {
      note('warning', 'join-checkpoint-status-missing', `${c.id} has no row in its status page's 版本检查点`, c.src);
      continue;
    }
    if (s.receipt) c.receipt = s.receipt;
    if (s.records.length) c.receiptRecords = s.records;
    if (s.tagged) {
      const tagId = `tag:${projectRepo(c.project)}/${c.tag}`;
      const tag = tagById.get(tagId);
      if (tag && s.sha && !tag.sha.startsWith(s.sha)) {
        note('warning', 'join-checkpoint-tag-mismatch', `${c.id}: the status page says ${s.sha}, the tag ${tagId} points to ${tag.sha.slice(0, 7)}`, s.src);
      }
      c.tagged = {
        ...(tag ? { sha: tag.sha } : s.sha ? { sha: s.sha } : {}),
        ...(s.day ? { day: s.day } : tag?.t ? { day: dayOf(tag.t)! } : {}),
        ...(tag?.object ? { tagObject: tag.object } : {}),
        ...(tag ? { entity: tag.id } : {}),
      };
      // The commits the project's other checkpoint records give the same tag name (`tag`, `commit`): retracted tags.
      const name = `${projectRepo(c.project)}@${c.tag}`;
      const now = c.tagged.sha ?? '';
      const others = uniq(records.flatMap(r => {
        const { tag: tagged, commit } = r as RecordX;
        const sha = r.recordKind === 'checkpoint' && tagged === name ? commit?.split('@')[1] : undefined;
        return sha && !now.startsWith(sha) ? [sha] : [];
      }));
      if (others.length > 0) c.retracted = others.map(sha => ({ sha, text: '' }));
      if (!tag) note('info', 'join-checkpoint-tag-unread', `${c.id}: tagged per the status page, but ${tagId} is not a local tag of the component repository`, s.src);
    }
  }
  for (const m of milestones) m.counts = countTasks(m.tasks.map(id => get<Task>(id, 'task')).filter((t): t is Task => !!t));

  // Active slots (TS-17), cross-checked with 下一步. A reserved row is runnable by the 承接任务 column
  // of its own status page where the page has it (ADR-0056 decision 11), else by the tasks the
  // findings of any page name in 建议归属 (the reading before the column; krepi: ADR-0018 decision 6).
  const nextOf = new Map<EntityId, NextItem>();
  for (const n of input.status.nextItems) if (!nextOf.has(n.task)) nextOf.set(n.task, n);
  const columnOf = new Map<EntityId, boolean>();
  for (const p of input.status.pages) if (p.version && !p.archived && p.assigneeColumn !== undefined) columnOf.set(p.version, p.assigneeColumn);
  // N, the number of active slots, from the `## 活动位数` section of the stage's status page (T54).
  const slotsOf = new Map<EntityId, number>();
  for (const p of input.status.pages) {
    if (!p.version || p.archived || p.slots === undefined || slotsOf.has(p.version)) continue;
    slotsOf.set(p.version, p.slots);
    // The row as written (T54): N, the decision that set it and the day it took effect.
    const v = get<Version>(p.version, 'version');
    if (!v) continue;
    v.activeSlots = { count: p.slots, ...p.slotsSet };
    marks.set(v.id, p.path === renderedPage(v.project, stageOf(v.id)) ? 'ledger' : 'column', 'activeSlots');
  }
  for (const v of versions) if (columnOf.has(v.id)) v.assigneeColumn = columnOf.get(v.id);
  const reservedRunnable = (t: Task) => (columnOf.get(t.version)
    ? findings.some(f => f.present && f.version === t.version && f.state === 'open' && f.stateSource === 'column' && (f.assignees ?? []).includes(t.id))
    : findings.some(f => f.present && f.state === 'open' && f.ownerTasks.includes(t.id)));
  for (const t of tasks) if (t.reserved) t.reserved.runnable = reservedRunnable(t);
  const runnableReserved = (id: EntityId) => get<Task>(id, 'task')?.reserved?.runnable ?? false;
  /** The active slots of a switched project's stage: T56's `slot` where the export wrote it, else the function's on the events and the plan's entities. */
  const eventSlots = (version: EntityId, vt: readonly Task[]): Pick<Slots, 'active'> | undefined => {
    const rows = ledgerOf.get(version)?.tasks;
    if (rows) return { active: [...rows].filter(([, r]) => r.slot === true).map(([id]) => id) };
    const { spec, events } = input.ledger ?? {};
    if (!spec || !events) return undefined;
    const plan: PlanStage = {
      project: version.split('@')[0], stage: stageOf(version),
      tasks: vt.map(t => ({
        id: t.id, deps: t.deps, criteria: t.criteria.map(c => c.slice(c.indexOf('#') + 1)), ...(t.queue !== undefined ? { queue: t.queue } : {}), ...(t.reserved ? { reserved: true } : {}),
      })),
      records: records.filter(r => r.fromFrontMatter && r.task && get<Task>(r.task, 'task')?.version === version)
        .map(r => ({ path: r.path ?? r.id, kind: r.recordKind, task: r.task!, checked: r.checked, ...(r.batch !== undefined ? { batch: r.batch } : {}) })),
    };
    return ledgerSlots(spec, plan, events);
  };
  for (const v of versions) {
    const vt = tasks.filter(t => t.version === v.id && t.work !== 'CANCELLED');
    if (vt.length === 0 || frozen.has(v.id)) continue;
    // The one active-slot function (atlas/shared/ledger/next.ts) for every project: a switched one's as T56 has it, or
    // from the events (input.ledgerSlots, eventSlots), the others' from their status pages (old-reading/slots.ts).
    const fromLedger = input.ledgerSlots?.(v.id);
    const switched = ledgerVersion(v.id);
    const permit = fromLedger || switched ? undefined : pagePermit(statusPagePath(v.project, stageOf(v.id)), v.project, stageOf(v.id));
    const computed = new Set((fromLedger ?? (permit ? pageSlots(permit, v.project, stageOf(v.id), vt, workOf, {
      slots: slotsOf.get(v.id) ?? INITIAL_SLOTS, reservedRunnable: runnableReserved,
    }) : eventSlots(v.id, vt)))?.active ?? []);
    for (const t of vt) {
      const n = nextOf.get(t.id);
      const isComputed = computed.has(t.id);
      if (isComputed) {
        t.activeComputed = true;
        mark(t.id, permit, 'derived', 'activeComputed');
      }
      if (switched) {
        // A stage of a switched project: 下一步 is the ledger's (koine/0.3/A05/T02 D3); the export's T56 slot says who holds
        // a slot (the current stage's). The stage checks judge a reserved row's against its state and its findings (the
        // rendered page's 承接任务): the error reserved-next-step, not said again here (0.3's DD-503).
        const slot = ledgerOf.get(v.id)?.tasks?.get(t.id)?.slot;
        t.active = slot ?? isComputed;
        marks.set(t.id, slot !== undefined ? 'ledger' : 'derived', 'active');
        // What it waits for is T56's too (Task.ledger.wait); without a row of the task nothing gives it.
        marks.set(t.id, slot !== undefined ? 'ledger' : 'derived', 'wait');
        continue;
      }
      if (n) {
        t.activeLabel = n.raw;
        t.next = { ordinal: n.ordinal, tags: n.tags, ...(n.budget ? { budget: n.budget } : {}), ...(n.used !== undefined ? { used: n.used } : {}) };
        mark(t.id, permit ?? pagePermit(n.src.path, t.project, stageOf(t.version)), 'derived', 'activeLabel', 'next');
      }
      const flagged = n?.active;
      t.active = flagged ?? isComputed;
      // 下一步 and what a task waits for are the page's wording (`wait` has no value there: the page gives none apart).
      if (permit) marks.old(permit, t.id, 'active', 'wait');
      else marks.set(t.id, 'derived', 'active');
      // Judged only where the page's 下一步 may be read: a switched project's comes from the ledger (OD-D289 question 4), a rolled back one's is not read.
      if (fromLedger || !permit) continue;
      // The reserved rows the stage checks report against 下一步, on a page with the 承接任务 column (reserved-next-step,
      // sources/stage-pages.ts): idle and listed; IN PROGRESS and not listed; runnable and not listed where it goes ahead of
      // the queue. What differs besides (runnable at its place in the queue, BLOCKED, a wrong tag) only this says.
      const judged = !!t.reserved && !!v.assigneeColumn && (n
        ? flagged === true && t.work === 'PLANNED' && !t.reserved.runnable
        : t.work === 'IN PROGRESS' || (t.work === 'PLANNED' && ruleHas('reservedFirst', t.project)));
      if (judged) continue;
      if (flagged !== undefined && flagged !== isComputed) {
        note('warning', 'active-slot-mismatch', `${t.id}: 下一步 says ${flagged ? 'in an active slot' : 'not in an active slot'}, TS-17 over the queue gives ${isComputed ? 'active' : 'not active'}`, n!.src);
      } else if (!n && isComputed) {
        note('warning', 'active-slot-mismatch', `${t.id}: TS-17 over the queue gives an active slot, but 下一步 does not list it`, st[t.id]?.src ?? t.src);
      }
    }
  }
  // A 承接任务 cell that names a task no stage plan defines, or a cancelled one, is judged by sources/stage-pages.ts for
  // its own project (error finding-assignee-unknown) and as running text by the other project's stage checks
  // (stage-reference-undefined, stage-cancelled-named; koine/0.3/A01/T01 batch 2).

  const projects = all<Project>('project');
  for (const v of versions) {
    const vt = tasks.filter(t => t.version === v.id);
    const project = get<Project>(v.project, 'project');
    if (v.instantiated && vt.length > 0) v.counts = countTasks(vt);
    const cancelled = vt.filter(t => t.work === 'CANCELLED').length;
    if (cancelled > 0) v.cancelled = cancelled;
    const cps = v.checkpoints.map(id => get<Checkpoint>(id, 'checkpoint')).filter((c): c is Checkpoint => !!c).sort((a, b) => a.order - b.order);
    const last = cps.at(-1);
    const gateTagged = last ? !!last.tagged : true;
    v.phase = versionPhase({ projectState: project?.state, instantiated: v.instantiated, counts: v.counts, gateTagged });
    if (v.phase === 'frozen') {
      const history = frozenPhaseHistory(input.timeline.timeline.burnup[v.id] ?? [], project?.frozenAt?.day, gateTagged);
      if (history.length > 0) v.phaseHistory = history;
    }
    const releaseTag = last && /^v\d+\.\d+\.\d+$/.test(last.tag) ? `tag:${projectRepo(v.project)}/${last.tag}` : undefined;
    if (releaseTag && tagById.has(releaseTag)) v.tag = releaseTag;
  }
  for (const p of projects) {
    const own = versions.filter(v => v.project === p.id).sort((a, b) => a.order - b.order);
    if (own.length > 0) p.versions = own.map(v => v.id);
    // A live project's state follows its versions (the overview card shows the current version's
    // phase); progress/README.md's 工作状态 can lag behind (kosmo PLANNED while kosmo/0.1/F04/T02 is
    // COMPLETE), which the stage checks report as the error readme-state-stale (sources/stage-pages.ts checkOverview).
    const derived = projectStateOf(p.state, own);
    // `build` has no row of its own: its role is fixed, and its state the initial one (sources/plans-projects.ts).
    const row = p.id !== 'build';
    marks.set(p.id, row ? 'column' : 'derived', 'role');
    marks.set(p.id, row && derived === p.state && !input.ledger?.switched.has(p.id) ? 'column' : 'derived', 'state');
    // A switched project's README cell is `见台账`, no state (T16; the stage checks judge it): its versions give it.
    if (derived !== p.state && input.ledger?.switched.has(p.id)) p.state = derived;
    else if (derived !== p.state) {
      note('info', 'join-project-state-derived', `${p.id}: progress/README.md gives ${p.state}, its versions give ${derived} (${own.filter(v => v.phase === 'active' || v.phase === 'done').map(v => `${v.id} ${v.phase}`).join(', ') || 'none started'}); the versions win`, p.src);
      p.readmeState = p.state;
      p.state = derived;
    }
    if (!p.currentVersion) {
      const cur = own.find(v => v.phase === 'active') ?? own.find(v => v.phase === 'planned');
      if (cur) {
        p.currentVersion = cur.id;
        marks.set(p.id, 'derived', 'currentVersion');
      }
      continue;
    }
    marks.set(p.id, 'column', 'currentVersion');
    if (!byId.has(p.currentVersion)) {
      note('warning', 'join-current-version', `${p.id}: current version ${p.currentVersion} is not a version entity`, p.src);
    }
  }

  // ---- 7. commits named by records and documents --------------------------------------------
  // A Commit entity for every `<repo>@<sha>` that records name as merges or baselines, and for
  // every one a document mentions that resolves to a known commit: a casxi-build first-parent
  // commit, a component PR's merge commit or a tagged commit.
  const repoUrl = new Map(input.repos.map(r => [r.key, r.url]));
  const known = new Map<string, { sha: string; t?: Time; title?: string; pr?: PullRequest; prId?: EntityId }>();
  for (const c of input.timeline.timeline.commits) known.set(`casxi-build@${c.sha.slice(0, 7)}`, { sha: c.sha, t: c.t, title: c.title, ...(c.pr ? { prId: c.pr } : {}) });
  for (const p of prs) if (p.mergeCommit) known.set(`${p.repo}@${p.mergeCommit.slice(0, 7)}`, { sha: p.mergeCommit, ...(p.mergedAt ? { t: p.mergedAt } : {}), title: p.title, pr: p, prId: p.id });
  for (const t of tagById.values()) if (!known.has(`${t.repo}@${t.sha.slice(0, 7)}`)) known.set(`${t.repo}@${t.sha.slice(0, 7)}`, { sha: t.sha, ...(t.t ? { t: t.t } : {}), title: `${t.repo} ${t.name}` });
  const addCommit = (id: EntityId, structured: boolean) => {
    if (byId.has(id)) return;
    const m = /^([a-z-]+)@([0-9a-f]{7,40})$/.exec(id);
    if (!m || !repoUrl.has(m[1])) return;
    const k = known.get(`${m[1]}@${m[2].slice(0, 7)}`);
    if (!k && !structured) return;
    const sha = k?.sha ?? m[2];
    const pr = k?.prId ? prById.get(k.prId) : undefined;
    const c: Commit = {
      id, kind: 'commit', title: k?.title ?? id, repo: m[1], sha, url: repoUrl.get(m[1]) ? `${repoUrl.get(m[1])}/commit/${sha}` : '',
      ...(k?.t ? { t: k.t } : {}), ...(k?.prId ? { pr: k.prId } : {}), ...(pr?.project ? { project: pr.project } : {}),
    };
    byId.set(id, c);
    if (pr?.project) marks.derive(id, 'derived', ['project'], [[pr.id, 'project']]);
  };
  for (const r of records) for (const id of [...r.merges, ...r.baseline]) addCommit(id, true);
  for (const target of Object.keys(input.docs.backlinks)) if (/@[0-9a-f]{7,40}$/.test(target)) addCommit(target, false);

  // ---- 8. edges -----------------------------------------------------------------------------
  const extraEdges: Edge[] = [];
  for (const a of adrs) {
    const structured = a.fromFrontMatter;
    const leave = adrLeave(a);
    if (leave) {
      for (const c of a.delivers) marks.oldEdge(leave, { kind: 'delivers', from: a.id, to: c });
      for (const b of a.basis) marks.oldEdge(leave, { kind: 'basis', from: a.id, to: b });
      for (const x of a.relations) marks.oldEdge(leave, { kind: 'adr', from: a.id, to: x.to });
    }
    for (const c of a.delivers) extraEdges.push({ from: a.id, to: c, kind: 'delivers', structured, ...(a.src ? { src: a.src } : {}) });
    // Structured from front matter or a `### 已决定` row; the source is the ADR when its own text
    // or front matter says so, else the status page (or the ADR when only a record says so).
    for (const l of a.concludesLinks ?? []) {
      const own = l.via.includes('front-matter') || l.via.includes('adr-text');
      const od = get<OwnerDecision>(l.od, 'owner-decision');
      const table = (od?.stateSource === 'decided-table' || od?.stateSource === 'stated') && l.via.includes('register');
      const src = own || !l.via.includes('register') ? a.src : od?.src;
      extraEdges.push({ from: a.id, to: l.od, kind: 'concludes', structured: (structured && l.via.includes('front-matter')) || table, ...(src ? { src } : {}) });
      const by = concludedBy(a, l, od as OwnerDecisionX | undefined, wordedBy.get(l.od));
      if (typeof by === 'object') marks.oldEdge(by, { kind: 'concludes', from: a.id, to: l.od });
      else if (by) marks.edge({ kind: 'concludes', from: a.id, to: l.od }, by);
    }
    for (const b of a.basis) extraEdges.push({ from: a.id, to: b, kind: 'basis', structured, ...(a.src ? { src: a.src } : {}) });
  }
  // The prerequisites of a table T06 without 关系, read before the switch (the other plan edges have their kind's origin).
  for (const e of input.plans.edges) {
    const leave = e.kind === 'criterion-prereq' && !e.aggregate && e.src ? input.plans.prereqPermits?.get(`${e.src.path}:${e.src.line}`) : undefined;
    if (leave) marks.oldEdge(leave, e);
  }
  const { edges, dropped } = cleanEdges([...input.plans.edges, ...input.adrs.edges, ...extraEdges], id => byId.has(id));
  for (const [kind, d] of dropped) {
    note('info', 'join-edge-dropped', `${d.count} ${kind} edges name an id that is not an entity (archived namespaces, retired ids), e.g. ${d.sample}`);
  }

  // ---- 9. backlinks, timeline, search -------------------------------------------------------
  const outBacklinks: Backlinks = {};
  let droppedTargets = 0;
  // Scope items are named, not numbered: 「名称」 in any document mentions the item of that name.
  const merged: Backlinks = { ...backlinks };
  for (const [t, list] of Object.entries(scopeNameMentions(input.docs.shards, all<ScopeItem>('scope-item')))) merged[t] = [...(merged[t] ?? []), ...list];
  // An ADR is mentioned under two keys: its file path (links to the file) and its id (text, and
  // links too: sources/docs.ts docRefs). Both re-key to the ADR id, so their lists are merged in
  // reading order (document id, then line) instead of the later one replacing the earlier.
  const readingOrder = (a: Backlinks[string][number], b: Backlinks[string][number]) =>
    (a.from < b.from ? -1 : a.from > b.from ? 1 : (a.line ?? 0) - (b.line ?? 0));
  const lists = new Map<EntityId, Backlinks[string]>();
  for (const [target, list] of Object.entries(merged)) {
    const t = rekey.get(target) ?? target;
    if (!byId.has(t)) { droppedTargets++; continue; }
    const before = lists.get(t);
    lists.set(t, before ? [...before, ...list].sort(readingOrder) : list);
  }
  // One entry per document and line; a link pinned to a koine commit keeps the commit, also when
  // the same line mentions the target without one (an ADR's id beside a pinned link to its file).
  for (const [t, list] of lists) {
    const seen = new Map<string, Backlinks[string][number]>();
    const out: Backlinks[string] = [];
    for (const b of list) {
      const from = rekey.get(b.from) ?? b.from;
      const k = `${from}\u0000${b.line ?? ''}`;
      if (from === t) continue;
      const had = seen.get(k);
      if (had) {
        if (b.commit && !had.commit) had.commit = b.commit;
        continue;
      }
      const entry: Backlinks[string][number] = b.line !== undefined ? { from, line: b.line } : { from };
      if (b.commit) entry.commit = b.commit;
      seen.set(k, entry);
      out.push(entry);
    }
    if (out.length) outBacklinks[t] = out;
  }
  if (droppedTargets > 0) note('info', 'join-backlink-unresolved', `${droppedTargets} mentioned ids are not entities (backlinks dropped)`);

  const adrProject = new Map(adrs.map(a => [a.id, a.projects[0] ?? a.project]));
  const exists = (id: EntityId) => byId.has(id);
  const events: ChangeEventX[] = mergeTimelineEvents(input.timeline.timeline.events, input.components.events).map(ev => {
    if ((ev.kind === 'adr-added' || ev.kind === 'adr-amended') && adrProject.get(ev.entity)) return { ...ev, project: adrProject.get(ev.entity)! };
    return ev;
  }).map(ev => retargetEvent(ev, exists));
  markTaskEvents(events, records);
  const timeline: Timeline = { commits: input.timeline.timeline.commits, events, burnup: input.timeline.timeline.burnup };
  const subjects = events.filter(e => e.subject);
  if (subjects.length > 0) {
    note('info', 'join-event-stand-in', `${subjects.length} change events are about ${new Set(subjects.map(e => e.subject)).size} ids that are not entities (archived namespaces, retired ids); they point at the frozen version or project that stands for them, e.g. ${subjects[0].subject} → ${subjects[0].entity}`);
  }

  // ---- 10. core -----------------------------------------------------------------------------
  const entities = orderEntities([...byId.values()]);
  const search = buildSearch(entities, input.docs.searchDocs.map(d => ({ ...d, id: rekey.get(d.id) ?? d.id })));
  const searchDocs = search.docs;
  const searchShards = shardSearch(entities, searchDocs);
  for (const b of searchBudget(searchShards.manifest)) note(b.level, 'search-budget', b.message);
  const allDiagnostics = mergeDiagnostics([
    input.diagnostics ?? [], input.plans.diagnostics, input.status.diagnostics, input.adrs.diagnostics,
    input.records.diagnostics, input.docs.part.diagnostics, input.components.part.diagnostics, input.contracts?.diagnostics ?? [],
    input.timeline.part.diagnostics, diagnostics,
  ]);
  // Decision → where the export records it (T57's `recorded_in`); the current stage's over those of one read beside it.
  const recorded = new Map((input.ledger ? stageReads(input.ledger) : []).reverse().flatMap(s => [...s.recordedIn ?? []].map(([od, path]) => [od, targetId(path)] as const)));
  allDiagnostics.push(...checkReferences(entities, edges, timeline, outBacklinks, recorded));
  const core: Core = {
    schema: 1,
    generatedAt: input.generatedAt,
    repos: input.repos,
    entities,
    edges,
    diagnostics: allDiagnostics,
    ...(input.ids ? { ids: input.ids } : {}),
  };
  const ledger = input.ledger ? ledgerInfo(input.ledger) : undefined;
  if (ledger) core.ledger = ledger;
  return { core, timeline, backlinks: outBacklinks, searchDocs, searchShards, shards };
}

/**
 * The marks of the switched projects (koine/0.3/A05/T02 D3; ADR-0076 decision 15): each version names the export it
 * was read from; each task of it carries T56's seq, start and slot; each criterion whose last claim is pending or
 * rejected in the shared projection of the exported events carries that state, with the claim's seq, record and
 * reason.
 */
export function markLedger(view: LedgerView, ledgerOf: ReadonlyMap<EntityId, LedgerStage>, versions: readonly Version[], tasks: readonly Task[], criteria: readonly Criterion[]): void {
  for (const v of versions) {
    const s = ledgerOf.get(v.id);
    if (s) v.ledger = { sha: view.sha ?? '', dir: s.dir, ...(s.page !== undefined ? { page: renderedPage(s.project, s.stage) } : {}) };
  }
  const byId = new Map(criteria.map(c => [c.id, c]));
  for (const t of tasks) {
    const s = ledgerOf.get(t.version);
    if (!s) continue;
    const row = s.tasks?.get(t.id);
    t.ledger = { ...(row?.seq !== undefined ? { seq: row.seq } : {}), ...(row?.start ? { start: row.start } : {}), ...(row?.slot !== undefined ? { slot: row.slot } : {}), ...(row?.wait ? { wait: row.wait } : {}) };
    const g = view.group?.tasks[t.id];
    if (!g) continue;
    for (const [state, keys] of [['pending', g.pending], ['rejected', g.rejected]] as const) {
      for (const key of keys) {
        const c = byId.get(`${t.id}#${key}`);
        // The claim that left it so: the last one naming the criterion with that verb.
        const verb = state === 'pending' ? 'propose' : 'reject';
        const names = (x: LedgerView['claims'][number]) => (x.subject === t.id && x.criteria.includes(key)) || x.others.includes(`${t.id}#${key}`);
        const claim = [...view.claims].reverse().find(x => x.claim === 'checked' && x.verb === verb && names(x));
        if (c && claim) c.ledger = { state, seq: claim.seq, ...(claim.record ? { record: claim.record } : {}), ...(claim.reason ? { reason: claim.reason } : {}) };
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// Ids that are not entities

/**
 * The entity that stands for an id that is not one: a work id's version, else its project
 * (system/M04/T00 → system, cas/M00 → cas, kyto/0.1/F00/T01 → kyto@0.1); a version id's project;
 * any other id (DS-01, OD-01 of archived pages) the event's project.
 */
export function standIn(id: EntityId, exists: (id: EntityId) => boolean, project?: string): EntityId | undefined {
  const w = parseWorkId(id);
  if (w) {
    if (w.stage && exists(`${w.project}@${w.stage}`)) return `${w.project}@${w.stage}`;
    if (exists(w.project)) return w.project;
  }
  const v = /^([a-z]+)@/.exec(id);
  if (v && exists(v[1])) return v[1];
  return project && exists(project) ? project : undefined;
}

/** An event about a missing entity points at its stand-in, keeping the id as `subject`. */
export function retargetEvent(ev: ChangeEvent, exists: (id: EntityId) => boolean): ChangeEventX {
  if (exists(ev.entity)) return ev;
  const to = standIn(ev.entity, exists, ev.project);
  return to ? { ...ev, entity: to, subject: ev.entity } : ev;
}

const liveMemo = new WeakMap<ReadonlySet<string>, RegExp>();
const liveFinding = (archived: ReadonlySet<string>): RegExp => {
  let re = liveMemo.get(archived);
  if (!re) liveMemo.set(archived, (re = liveIds(archived).finding));
  return re;
};

/**
 * Why a reference names no entity (decides the diagnostic's level). `archived`: the frozen and
 * archived projects, whose findings and decisions (and decision numbers without a letter, System's)
 * are archived namespaces (lib/vocab.ts).
 */
export function missingReason(id: EntityId, exists: (id: EntityId) => boolean, archived: ReadonlySet<string> = new Set()): 'pr' | 'archived' | 'retired' | 'unregistered' | 'unknown' {
  if (/^[a-z-]+#\d+$/.test(id)) return 'pr';                   // not merged, or a repository not read
  const w = parseWorkId(id.replace(/#D\d+$/, ''));              // a criterion by its task
  if (w) return w.stage && exists(`${w.project}@${w.stage}`) ? 'retired' : 'archived';
  if (archivedId(id, archived)) return 'archived';               // e.g. System registers (progress/archive/system.md)
  if (liveFinding(archived).test(id)) return 'unregistered';
  return 'unknown';
}

const REASON_TEXT = {
  pr: 'PRs that are not merged PR entities (closed probes, other repositories)',
  archived: 'ids of archived namespaces (system/…, cas/… before 0.5, DS-, OD-NN)',
  retired: 'retired ids of a version that exists (renumbered or never instantiated)',
  unregistered: 'finding ids that never reached a status page register (registered and resolved in one PR)',
  later: 'records the export names (T57 recorded_in) that the commit read does not have (the export read a later main)',
  unknown: 'ids that are not entities',
} as const;

type Refs = [field: string, ids: (EntityId | undefined)[]][];

/** Containment fields: the plans define both ends, so a miss is a join error (warning). */
const STRICT_FIELDS = new Set([
  'project.versions', 'version.checkpoints', 'version.milestones', 'checkpoint.version', 'checkpoint.tasks', 'milestone.version',
  'milestone.tasks', 'task.version', 'task.milestone', 'task.criteria', 'task.checkpoint', 'criterion.task', 'decision.adr', 'adr.decisions',
  'component.sections', 'section.component',
]);

/** The entity-id fields of an entity, by field path. */
function refsOf(e: Entity): Refs {
  switch (e.kind) {
    case 'project': return [['currentVersion', [e.currentVersion]], ['versions', e.versions]];
    case 'version': return [['plan', [e.plan]], ['statusPage', [e.statusPage]], ['checkpoints', e.checkpoints], ['milestones', e.milestones], ['scopeItems', e.scopeItems], ['scopeCodes', e.scopeCodes ?? []], ['tag', [e.tag]]];
    case 'checkpoint': return [['version', [e.version]], ['tasks', e.tasks], ['receiptRecords', e.receiptRecords ?? []], ['tagged.entity', [e.tagged?.entity]]];
    case 'milestone': return [['version', [e.version]], ['tasks', e.tasks], ['records', e.records ?? []]];
    case 'task': return [
      ['version', [e.version]], ['milestone', [e.milestone]], ['deps', e.deps], ['criteria', e.criteria], ['checkpoint', [e.checkpoint]],
      ['records', e.records], ['adrs', e.adrs], ['findings', e.findings], ['prs', e.prs],
      ['batches.record', e.batches.map(b => b.record)], ['batches.findings', e.batches.flatMap(b => b.findings)], ['batches.prs', e.batches.flatMap(b => b.prs)],
      ['findingEvents', (e.findingEvents ?? []).map(x => x.finding)], ['adrLinks.record', (e.adrLinks ?? []).map(l => l.record)],
      ['budgetUse.prs', e.budgetUse?.prs ?? []], ['budgetUse.stated.record', [e.budgetUse?.stated?.record]],
      ['components', (e.components ?? []).flatMap(c => [c.component, ...c.refs.map(r => r.record)])],
    ];
    case 'criterion': return [['task', [e.task]], ['checked.record', [e.checked?.record]], ['checked.prs', e.checked?.prs ?? []], ['checked.statedIn', [e.checked?.statedIn]],
      ['denominator.record', [e.denominator?.record]], ['progress.record', e.progress.map(p => p.record)]];
    case 'adr': return !('statusText' in e) ? [] : [
      ['decisions', e.decisions], ['delivers', e.delivers], ['concludes', e.concludes], ['basis', e.basis], ['pr', [e.pr]], ['amendedBy', e.amendedBy],
      ['relations.to', e.relations.map(r => r.to)], ['inbound.from', e.inbound.map(r => r.from)], ['processRecords', e.processRecords ?? []], ['basisAdrs', e.basisAdrs ?? []],
    ];
    case 'decision': return [['adr', [e.adr]]];
    case 'finding': return [
      ['version', [e.version]], ['ownerTasks', e.ownerTasks], ['sourceTask', [e.sourceTask]], ['sourceRecord', [e.sourceRecord]], ['sourcePr', [e.sourcePr]],
      ['sameAs', e.sameAs ?? []], ['transferredTo', [e.transferredTo, ...(e.transferredAlso ?? [])]], ['rejectedBy', e.rejectedBy ?? []], ['stateFrom', [e.stateFrom]],
    ];
    case 'owner-decision': return [['tasks', e.tasks], ['decidedBy', e.decidedBy ?? []]];
    case 'record': return 'recordKind' in e ? [
      ['task', [e.task]], ['tasks', e.tasks], ['prs', e.prs], ['adrs', e.adrs], ['findings', e.findings], ['resolves', e.resolves],
      ['addedBy', [e.addedBy]], ['amendedBy', e.amendedBy], ['commit', [e.commit]], ['mentionedPrs', e.mentionedPrs ?? []], ['citedAdrs', e.citedAdrs ?? []],
    ] : [];
    case 'doc': return 'proposal' in e && e.proposal ? [['proposal.task', [e.proposal.task]], ['proposal.tasks', e.proposal.tasks], ['proposal.decidedBy', e.proposal.decidedBy ?? []]] : [];
    case 'pr': return [['tasks', e.tasks], ['records', e.records]];
    case 'commit': return [['pr', [e.pr]]];
    case 'stage': return [['versions', e.versions]];
    case 'scope-item': return [
      ['version', [e.version]], ['versions', e.versions ?? []], ['instantiatedAs', e.instantiatedAs ?? []], ['items', e.items ?? []], ['codes', e.codes ?? []],
      // kyto's entry → code relation of its 代码 column (三格的文法, koine/0.3/A02/T00 inventory no 69).
      ['cells.codes', e.cells?.codes ?? []],
    ];
    case 'sample': return [['records', e.records]];
    case 'component': return [['sections', e.sections]];
    case 'section': return [['component', [e.component]]];
    default: return [];
  }
}

/**
 * Every reference to a missing entity, one diagnostic per place and reason: entity fields
 * (`task.deps`, `record.tasks`, …), edges, change events and backlinks. References that are
 * expected to miss (unmerged PRs, archived namespaces, retired ids in fields that keep ids as
 * written) are 'info'; a missing endpoint of an edge or event, a containment field (STRICT_FIELDS)
 * or any id of no known shape is a 'warning'. `recorded`: decision → the record or ADR the ledger export
 * names for it; the reconciler read it on main, so a commit before it misses it: 'info' (0.3's DD-429).
 */
export function checkReferences(
  entities: readonly Entity[], edges: readonly Edge[], timeline: Timeline, backlinks: Backlinks, recorded: ReadonlyMap<EntityId, EntityId> = new Map(),
): Diagnostic[] {
  const ids = new Set(entities.map(e => e.id));
  const exists = (id: EntityId) => ids.has(id);
  const archived = archivedProjects(entities as readonly { kind: string; id: string; state?: string }[]);
  const found = new Map<string, { where: string; reason: keyof typeof REASON_TEXT; ids: Set<EntityId>; strict: boolean }>();
  const check = (where: string, list: (EntityId | undefined)[], strict = false, later?: EntityId) => {
    for (const id of list) {
      if (!id || ids.has(id)) continue;
      const reason = id === later ? 'later' : missingReason(id, exists, archived);
      const k = `${where}\u0000${reason}`;
      const f = found.get(k) ?? found.set(k, { where, reason, ids: new Set(), strict }).get(k)!;
      f.ids.add(id);
    }
  };
  for (const e of entities) {
    for (const [field, list] of refsOf(e)) {
      const where = `${e.kind}.${field}`;
      check(where, list, STRICT_FIELDS.has(where), where === 'owner-decision.decidedBy' ? recorded.get(e.id) : undefined);
    }
  }
  for (const e of edges) check(`edge.${e.kind}`, [e.from, e.to], true);
  for (const ev of timeline.events) {
    check(`event.${ev.kind}`, [ev.entity], true);
    check('event.pr', [ev.pr]);
  }
  check('timeline.commits.pr', timeline.commits.map(c => c.pr));
  check('timeline.burnup', Object.keys(timeline.burnup), true);
  for (const [target, list] of Object.entries(backlinks)) check('backlinks', [target, ...list.map(b => b.from)], true);
  const out: Diagnostic[] = [];
  for (const f of [...found.values()].sort((a, b) => a.where.localeCompare(b.where) || a.reason.localeCompare(b.reason))) {
    const level = f.strict || f.reason === 'unknown' ? 'warning' : 'info';
    const sample = [...f.ids].slice(0, 3).join(', ');
    out.push(diag(level, 'join-dangling-ref', `${f.where}: ${f.ids.size} ${REASON_TEXT[f.reason]}, e.g. ${sample}`));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Batches and budgets, from the front matter

/** What a task's budget counts, by its cell: `批` (koine PRs, one a batch), `atlas/ 的 PR`, or `PR` (implementation repositories). */
export const budgetUnit = (b: Task['budget']): string => b.head?.unit ?? 'PR';

/**
 * Whether the PR that added the record did the task's work, so that its budget counts it (docs/governance/metadata.md,
 * 本记录所在的 PR 是否计入预算; ADR-0081 decision 3). The record is of a batch, a close or a stop (a single record is both), or
 * a decision that did the batch's work (it ticks a criterion or moves a counter). With the unit 批 that PR is the batch.
 * With `atlas/` 的 PR a PR that only adds the record is not counted, one that changes `atlas/` as well is the `atlas/` PR
 * itself, which its record does not write (koine 0.2: "PR 编号由协调会话补写，`prs` 不另写").
 */
export function carriesBatch(
  r: Pick<HistoryRecord, 'recordKind' | 'checked' | 'progress' | 'fromFrontMatter'>, b: Task['budget'], pr?: Pick<PullRequest, 'files'>,
): boolean {
  const unit = budgetUnit(b);
  if (!r.fromFrontMatter || (unit !== '批' && !(unit === 'atlas/ 的 PR' && pr?.files?.some(f => f.startsWith('atlas/'))))) return false;
  if (r.recordKind === 'decision') return r.checked.length > 0 || Object.keys(r.progress).length > 0;
  return r.recordKind === 'batch' || r.recordKind === 'close' || r.recordKind === 'stop' || r.recordKind === 'single';
}

/**
 * The budget of a task whose records have front matter: the scope of its cell's unit (`批` and `atlas/ 的 PR` count koine
 * PRs, `PR` the implementation repositories', whatever the composition in brackets says; koine/0.3/A02/T01 batch 4); the
 * merged PRs its batches count, `budget_prs` where the record writes it, else the PRs of the batch in the scope; and
 * `budget_used` of the latest record that writes it, which wins.
 */
export function taskBudget(
  t: Pick<Task, 'budget'>, batches: readonly Batch[], records: readonly HistoryRecord[], prOf: (id: EntityId) => PullRequest | undefined,
): Task['budgetUse'] | undefined {
  const last = [...records].reverse().find(r => r.budgetUsed !== undefined);
  if (batches.length === 0 && !last) return undefined;
  const unit = budgetUnit(t.budget);
  const scope = unit !== 'PR' ? 'build' : 'components';
  const byId = new Map(records.map(r => [r.id, r]));
  const counted = batches.flatMap(b => {
    const r = byId.get(b.record);
    const own = r?.addedBy && carriesBatch(r, t.budget, prOf(r.addedBy)) ? [r.addedBy] : [];
    if (r?.budgetPrs) return [...own, ...r.budgetPrs];
    if (unit === '批') return own;
    return b.prs.filter(id => id.startsWith('casxi-build#') === (scope === 'build'));
  });
  const prs = uniq(counted).filter(id => !!prOf(id)?.mergedAt);
  const limit = t.budget.head?.limit;
  return {
    scope, used: prs.length, prs,
    ...(last ? { stated: { used: last.budgetUsed!, ...(limit !== undefined ? { limit } : {}), text: `budget_used: ${last.budgetUsed}`, record: last.id } } : {}),
  };
}

/**
 * The counters of `criteria_progress`, per criterion key in the batches' order: `done`/`total` (of a value with several, the
 * one the criterion's denominator names, and `text` keeps them all), 'low' when the denominator names another total.
 */
export function headCounters(batches: readonly Batch[], at: (record: EntityId) => Denominators): Map<string, Criterion['progress']> {
  const out = new Map<string, Criterion['progress']>();
  for (const b of batches) {
    for (const [key, value] of Object.entries(b.progress)) {
      const d = at(b.record).get(key);
      const c = parseCounter(value, d?.total);
      if (!c) continue;
      (out.get(key) ?? out.set(key, []).get(key)!).push({
        record: b.record, batch: b.n, done: c.done, total: c.total, ...(b.day ? { day: b.day } : {}),
        ...(c.text ? { text: c.text } : {}), ...(d && d.total !== c.total ? { confidence: 'low' as const } : {}),
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Helpers

/** A parsed record with its `extra` facts as top-level fields (HistoryRecord's optional fields), without `selfPr`: attachRecordGit's alone. */
export function flattenRecord(r: ParsedRecord): HistoryRecord {
  const { extra, ...rest } = r;
  const out: HistoryRecord = { ...rest };
  for (const [k, v] of Object.entries(extra ?? {})) if (v !== undefined && k !== 'selfPr') (out as unknown as Record<string, unknown>)[k] = v;
  return out;
}

const DOC_FIELDS: (keyof DocFields)[] = [
  'path', 'docKind', 'category', 'lifecycle', 'successor', 'headings', 'bytes', 'lastChanged', 'created', 'frontMatter', 'contentShard',
];

/**
 * Fold a Doc into the entity of the same file. Records and ADRs keep their own fields and gain the
 * DocFields; a proposal Doc from records.ts (contentShard '') takes the shard and git times of the
 * plain Doc, and keeps its `proposal`.
 */
export function mergeDocFields(target: Entity, doc: Doc): Entity {
  const out = { ...target } as Record<string, unknown>;
  for (const k of DOC_FIELDS) {
    const v = doc[k];
    if (v === undefined) continue;
    const cur = out[k];
    if (cur === undefined || cur === '' || (Array.isArray(cur) && cur.length === 0)) out[k] = v;
  }
  if (target.kind === 'doc') {
    out.kind = 'doc';
    if (!out.title) out.title = doc.title;
  }
  if (!out.project && doc.project) out.project = doc.project;
  return out as unknown as Entity;
}

/**
 * Owner task of each component PR the records without front matter name: the task of the earliest-added
 * implementation record (batch, close, stop, decision) that names it, or that `fromNotes` gives.
 * casxi-build PRs have no owner here.
 */
export function prOwners(
  records: readonly HistoryRecord[], prOf: (id: EntityId) => PullRequest | undefined, fromNotes = new Map<EntityId, EntityId>(),
): Map<EntityId, EntityId> {
  const owners = new Map<EntityId, { task: EntityId; key: string }>();
  for (const [id, task] of fromNotes) owners.set(id, { task, key: '' });
  for (const r of records) {
    if (!r.task || !batchKinds().has(r.recordKind)) continue;
    const key = `${String((r.addedAt && Date.parse(r.addedAt)) || 9e15).padStart(16, '0')}\u0000${recordOrder(r)}`;
    for (const id of r.prs) {
      const pr = prOf(id);
      if (!pr || pr.repo === 'casxi-build') continue;
      const prev = owners.get(id);
      if (!prev || key < prev.key) owners.set(id, { task: r.task, key });
    }
  }
  return new Map([...owners].map(([id, o]) => [id, o.task]));
}

/** Whether the record was added after the finding's row (a later commit than `addedIn`). */
export function addedAfter(r: Pick<HistoryRecord, 'addedAt' | 'addedBy' | 'addedCommit'>, f: Pick<Finding, 'addedIn'>): boolean {
  const added = f.addedIn;
  if (!added || !r.addedAt) return false;
  if ((added.pr && r.addedBy === added.pr) || r.addedCommit === added.commit) return false;
  return Date.parse(r.addedAt) > Date.parse(added.t);
}

/**
 * The record that registered a finding: among the records that list it (`findings`) and were not
 * added after its row, the one added in the same PR as the row; else a record without front matter
 * added in that PR that names the finding (a backlink) without resolving it; else the earliest that
 * lists it.
 */
export function registrar(
  f: Pick<Finding, 'id' | 'addedIn'>, listing: readonly HistoryRecord[], records: readonly HistoryRecord[],
  mentions: readonly { from: EntityId }[],
): { record: HistoryRecord; samePr: boolean } | undefined {
  const added = f.addedIn;
  const same = (r: HistoryRecord) => !!added && ((!!added.pr && r.addedBy === added.pr) || (!!r.addedCommit && r.addedCommit === added.commit));
  const ok = listing.filter(r => !addedAfter(r, f));
  const hit = ok.find(same);
  if (hit) return { record: hit, samePr: true };
  // A record of prose added with the row that names the finding comes before an earlier one that only narrates it.
  const named = new Set(mentions.map(m => m.from));
  const r = added ? records.find(x => !x.fromFrontMatter && same(x) && named.has(x.id) && !x.resolves.includes(f.id)) : undefined;
  if (r) return { record: r, samePr: true };
  return ok[0] ? { record: ok[0], samePr: false } : undefined;
}

/** One artifact per repository, path and commit; a path without a commit is dropped where a record gives its commit. */
export function dedupeArtifacts(list: Artifact[]): Artifact[] {
  const seen = new Set<string>();
  const pinned = new Set(list.filter(a => a.sha).map(a => `${a.repo}\u0000${a.path}`));
  const out: Artifact[] = [];
  for (const a of list) {
    const k = `${a.repo}\u0000${a.path}\u0000${a.sha ?? ''}`;
    if (seen.has(k) || (!a.sha && pinned.has(`${a.repo}\u0000${a.path}`))) continue;
    seen.add(k);
    out.push(a);
  }
  return out;
}

const workOfCell = (cell: string | undefined): Work | undefined => vocab().works.find(w => cell?.split('/')[0].trim() === w);

/**
 * Mark the task events that are a task's start and close (ChangeEvent.marks; the timeline's and the
 * overview's 开工 / 关闭 counts). Per task (events of archived-namespace tasks by `subject`), in
 * order:
 * - started: the first event to IN PROGRESS or COMPLETE, or to BLOCKED when a start record of the
 *   task was added by then. A PLANNED → BLOCKED owner pause of a task that never started is not a
 *   start (kyto/0.1/E00/T00–T02, reverted to PLANNED a day later).
 * - closed: the first event to COMPLETE.
 * A row first listed already IN PROGRESS or COMPLETE is marked when a record about the task's own
 * work (a start, batch, close, decision, directive … record; TASK_RECORD_KINDS) was added in the same
 * commit (同日补登: kalyx/0.1/F00/T03 listed IN PROGRESS together with its start record,
 * kalyx/0.1/F00/T02 listed COMPLETE with its directive record). Rows listed without one (the
 * 2026-10-09 history import with its legacy evidence records, renumberings) started before the
 * history the timeline sees and get no start mark; their later COMPLETE still closes.
 * Mutates the events.
 */
export function markTaskEvents(
  events: ChangeEvent[],
  records: readonly Pick<HistoryRecord, 'task' | 'tasks' | 'recordKind' | 'addedCommit' | 'addedAt'>[],
): void {
  const recordsOf = new Map<EntityId, typeof records[number][]>();
  for (const r of records) {
    for (const id of new Set([r.task, ...r.tasks].filter((x): x is string => !!x))) (recordsOf.get(id) ?? recordsOf.set(id, []).get(id)!).push(r);
  }
  const byTask = new Map<EntityId, ChangeEvent[]>();
  for (const e of events) {
    if (e.kind !== 'task-added' && e.kind !== 'task-status') continue;
    const id = e.subject ?? e.entity;
    (byTask.get(id) ?? byTask.set(id, []).get(id)!).push(e);
  }
  for (const [id, list] of byTask) {
    const rs = recordsOf.get(id) ?? [];
    const withRecord = (e: ChangeEvent) => rs.some(r => r.addedCommit === e.commit && TASK_RECORD_KINDS.has(r.recordKind));
    const startRecordBy = (e: ChangeEvent) => rs.some(r => (r.recordKind === 'start' || r.recordKind === 'single') && r.task === id
      && (r.addedCommit === e.commit || (!!r.addedAt && Date.parse(r.addedAt) <= Date.parse(e.t))));
    const ordered = list.map((e, i) => ({ e, i })).sort((x, y) => Date.parse(x.e.t) - Date.parse(y.e.t) || x.i - y.i).map(x => x.e);
    let started = false, closed = false;
    ordered.forEach((e, i) => {
      const to = workOfCell(e.to);
      const firstListing = i === 0 && e.kind === 'task-added';
      const counts = !firstListing || withRecord(e);
      const marks: NonNullable<ChangeEvent['marks']> = [];
      if (!started && (to === 'IN PROGRESS' || to === 'COMPLETE' || (to === 'BLOCKED' && startRecordBy(e)))) {
        started = true;
        if (counts) marks.push('task-started');
      }
      if (!closed && to === 'COMPLETE') {
        closed = true;
        if (counts) marks.push('task-closed');
      }
      if (marks.length > 0) e.marks = marks;
      else delete e.marks;
    });
  }
}

/** Register times onto a finding or owner decision. A row present at HEAD has no removal. */
function applyRegister(e: FindingX | OwnerDecisionX, r: RegisterTimes): void {
  if (r.addedIn) e.addedIn = r.addedIn;
  if (r.removedIn && !e.present) e.removedIn = r.removedIn;
  else delete e.removedIn;
  if (r.states.length) e.stateHistory = r.states.map(s => ({ t: s.t, commit: s.commit, ...(s.pr ? { pr: s.pr } : {}), state: s.state }));
}

function mergeTimelineEvents(a: ChangeEvent[], b: ChangeEvent[]): ChangeEvent[] {
  return [...a, ...b].map((e, i) => ({ e, i, s: Date.parse(e.t) })).sort((x, y) => x.s - y.s || x.i - y.i).map(x => x.e);
}

const KIND_ORDER = [
  'project', 'version', 'checkpoint', 'milestone', 'task', 'criterion', 'stage', 'capability', 'interface',
  'scope-item', 'adr', 'decision', 'finding', 'owner-decision', 'sample', 'record', 'doc', 'pr', 'tag', 'commit',
  'component', 'section',
];

/** Stable bundle order: by kind, then as the sources listed them. */
function orderEntities(entities: Entity[]): Entity[] {
  const rank = (k: string) => (KIND_ORDER.indexOf(k) + 1 || 99);
  return entities.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e.kind) - rank(b.e.kind) || a.i - b.i).map(x => x.e);
}
