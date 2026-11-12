// Cross-entity joins: the extractors' parts in, the bundle's Core, Timeline, Backlinks, search
// documents and text shards out. Pure (no I/O): main.ts reads git, this module only combines.
//
// What the join does (each step is a function below, unit-tested in tests/join/):
// - one entity per id: Doc fields fold into history records, proposals and ADRs (an ADR keeps its
//   `ADR-NNNN` id and its text is re-keyed in the shard; the 0008 alias stub keeps its path);
// - status pages onto tasks, milestones, R stages and checkpoints; status history from the
//   timeline; started/closed from start/close records, else from the status history;
// - active slots per TS-17 (first 3 runnable queue items per stage), cross-checked against the
//   下一步 flags, which win;
// - records onto tasks (records, batches, criteria ticks, counter progress, denominators, PRs,
//   ADRs, findings, artifacts) and onto PRs (component PRs get their tasks from records);
// - findings and owner decisions: register times, rows that exist only in git history, sources;
// - version phases and counts, checkpoint and milestone counts, version tags from component tags;
// - edges deduplicated, edges to undefined entities dropped (counted per kind), ADR edges for
//   delivers / concludes / basis; diagnostics merged and deduplicated.

import type {
  Adr, Artifact, Backlinks, Batch, ChangeEvent, Checkpoint, Commit, Core, Criterion, Day, Diagnostic, Doc,
  DocFields, DocShard, Edge, Entity, EntityId, Finding, FindingState, HistoryRecord, Milestone, OwnerDecision,
  Phase, Project, PullRequest, RepoInfo, SearchDoc, Stage, StatusCounts, Tag, Task, Time, Timeline,
  Version, Work,
} from '../shared/model.ts';
import { scanRefs } from '../shared/ids.ts';
import { diag } from './lib/context.ts';
import type { AdrsPart } from './sources/adrs.ts';
import type { ComponentsResult } from './sources/components.ts';
import type { DocsExtract } from './sources/docs.ts';
import type { ParsedRecord } from './sources/records.ts';
import type { CheckpointStatus, FindingX, NextItem, OwnerDecisionX, StatusPart } from './sources/status.ts';
import type { Part } from './lib/context.ts';
import type { RegisterTimes, TimelineResult } from './timeline.ts';
import { buildSearchDocs } from './search.ts';

// ---------------------------------------------------------------------------------------------
// Input and output

/** Register rows that exist only in git history, read by main.ts from the last page version that held them. */
export interface HistoricalRegisters {
  findings: FindingX[];
  ownerDecisions: OwnerDecisionX[];
}

export interface JoinInput {
  generatedAt: Time;
  repos: RepoInfo[];
  plans: Part;
  status: StatusPart;
  adrs: AdrsPart;
  records: Part;
  docs: DocsExtract;
  components: ComponentsResult;
  timeline: TimelineResult;
  history?: HistoricalRegisters;
  /** Diagnostics of the run itself (repository context). */
  diagnostics?: Diagnostic[];
}

export interface JoinOutput {
  core: Core;
  timeline: Timeline;
  backlinks: Backlinks;
  searchDocs: SearchDoc[];
  shards: Record<string, DocShard>;
}

const WORKS: readonly Work[] = ['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE', 'CANCELLED'];
const BATCH_KINDS = new Set(['batch', 'close', 'stop', 'decision']);
const FINDING_ID = /^(KD|CD|UD|MD)-\d{2,3}$/;
const OD_ID = /^OD-[KCUM]\d{2}$/;

const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];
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

/** Counter value "8/16" or "3/5、22/22、7/8" → sums (and the raw text when there are several). */
export function parseCounter(value: string): { done: number; total: number; text?: string } | undefined {
  const pairs = [...value.matchAll(/(\d+)\s*\/\s*(\d+)/g)].map(m => [Number(m[1]), Number(m[2])] as const);
  if (pairs.length === 0) return undefined;
  const done = pairs.reduce((s, p) => s + p[0], 0), total = pairs.reduce((s, p) => s + p[1], 0);
  return pairs.length === 1 ? { done, total } : { done, total, text: value };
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

export interface SlotTask {
  id: EntityId;
  queue?: number;
  work: Work;
  note?: string;
  deps: EntityId[];
}

/**
 * TS-17 active slots of one stage: walking the 推进队列 order, the first `slots` runnable items.
 * Runnable: not COMPLETE/CANCELLED, not BLOCKED (unless it is a started task blocked only because
 * it is outside the active slots, TS-18), all deps COMPLETE, and not an idle reserved row (krepi
 * 预留行: runnable only while a finding owned by the row is open). IN PROGRESS items are runnable.
 */
export function computeActiveSlots(
  tasks: readonly SlotTask[], workOf: (id: EntityId) => Work | undefined,
  opts: { slots?: number; reservedRunnable?: (id: EntityId) => boolean } = {},
): EntityId[] {
  const slots = opts.slots ?? 3;
  const queued = tasks.filter(t => t.queue !== undefined).sort((a, b) => a.queue! - b.queue!);
  const out: EntityId[] = [];
  for (const t of queued) {
    if (out.length >= slots) break;
    if (t.work === 'COMPLETE' || t.work === 'CANCELLED') continue;
    if (t.work === 'BLOCKED' && !blockedOnlyBySlot(t.note)) continue;
    if (!t.deps.every(d => workOf(d) === 'COMPLETE')) continue;
    if (t.work === 'PLANNED' && /预留/.test(t.note ?? '') && !(opts.reservedRunnable?.(t.id) ?? false)) continue;
    out.push(t.id);
  }
  return out;
}

/** BLOCKED only because the task is outside the active slots (TS-18), not by a stop condition or a pause. */
function blockedOnlyBySlot(note: string | undefined): boolean {
  if (!note) return false;
  return /TS-18/.test(note) && !/(负责人暂停|TS-07|TS-11|停止条件)/.test(note);
}

/** Dedupe key of an edge: ADR edges keep one per relation type, aggregates apart from direct edges. */
export function edgeKey(e: Edge): string {
  return [e.from, e.to, e.kind, e.kind === 'adr' ? e.label ?? '' : '', e.aggregate ? 'agg' : ''].join('\u0000');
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

  // ---- 2. status onto tasks, milestones, stages -------------------------------------------
  const st = input.status.status;
  for (const w of [...tasks, ...milestones]) {
    const s = st[w.id];
    if (!s) {
      if (w.kind === 'task' && w.work === 'CANCELLED') continue;
      note('warning', 'join-status-missing', `${w.id} has no row on its status page`, w.src);
      continue;
    }
    if (!WORKS.includes(s.work)) continue;
    w.work = s.work;
    w.result = s.result;
    if (s.note) w.note = s.note;
    if (w.kind === 'task' && s.findingEvents?.length) w.findingEvents = s.findingEvents;
  }
  for (const id of Object.keys(st)) {
    if (!byId.has(id)) note('warning', 'join-status-unknown', `status row ${id} names no task or milestone of the plans`, st[id].src);
  }
  const history = input.timeline.statusHistory;
  for (const w of [...tasks, ...milestones]) w.statusHistory = history[w.id] ?? [];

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
  }

  // PRs named by records. Records name PRs in passing too ("main `dc973a0`（#34）", baselines), so
  // a component PR belongs to the task of the earliest-added implementation record (batch, close,
  // stop, decision) that names it (prOwners); casxi-build PRs keep the tasks the timeline inferred
  // from their title, branch and added records, plus the tasks of the records they added.
  const prById = new Map(prs.map(p => [p.id, p]));
  const repoOfProject = (p: string | undefined) => (p ? byId.get(p)?.kind === 'project' && (byId.get(p) as Project).repo?.name : undefined) || p;
  const owners = prOwners(records, id => prById.get(id), noteOwners(tasks, id => prById.get(id), repoOfProject));
  for (const r of records) {
    const task = r.task && get<Task>(r.task, 'task') ? r.task : undefined;
    for (const id of r.prs) {
      const pr = prById.get(id);
      if (pr && pr.repo !== 'casxi-build' && !pr.records.includes(r.id)) pr.records.push(r.id);
    }
    if (r.addedBy && task) {
      const pr = prById.get(r.addedBy);
      if (pr && !pr.tasks.includes(task)) pr.tasks.push(task);
    }
  }
  for (const [id, task] of owners) {
    const pr = prById.get(id)!;
    if (get(task, 'task') && !pr.tasks.includes(task)) pr.tasks.push(task);
  }
  /** PRs a task's own record names that are the task's: casxi-build PRs, the PRs it owns, and PRs that are not entities (other repositories, not merged). */
  const ownPrs = (task: EntityId, list: EntityId[]) => list.filter(id => {
    if (/#0$/.test(id)) return false;
    const pr = prById.get(id);
    return !pr || pr.repo === 'casxi-build' || owners.get(id) === task;
  });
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
  for (const t of tasks) {
    const rs = recordsOf.get(t.id) ?? [];
    const primary = primaryOf.get(t.id) ?? [];
    t.records = rs.map(r => r.id);
    // Batches.
    const batches: Batch[] = [];
    for (const r of primary) {
      if (!BATCH_KINDS.has(r.recordKind)) continue;
      if (r.batch === undefined) {
        note('info', 'join-batch-unnumbered', `${r.id}: ${r.recordKind} record of ${t.id} has no batch number; not listed as a batch`, r.src);
        continue;
      }
      batches.push({
        n: r.batch, record: r.id, ...(r.day ? { day: r.day } : {}), kind: r.recordKind as Batch['kind'],
        checked: r.checked, ...(r.unchecked !== undefined ? { unchecked: r.unchecked } : {}),
        progress: r.progress, prs: ownPrs(t.id, r.prs), merges: r.merges, closes: r.closes, findings: r.findings,
      });
    }
    batches.sort((a, b) => a.n - b.n || (a.day ?? '').localeCompare(b.day ?? '') || a.record.localeCompare(b.record));
    t.batches = batches;
    // Criteria: first tick, counter progress, denominators.
    const starts = primary.filter(r => r.recordKind === 'start');
    for (const cid of t.criteria) {
      const c = criteria.get(cid);
      if (!c) continue;
      const first = batches.find(b => b.checked.includes(c.key));
      if (first) c.checked = { batch: first.n, record: first.record, ...(first.day ? { day: first.day } : {}), prs: first.prs };
      else {
        // Ticked outside a numbered batch (a directive or decision record of the task).
        const other = primary.find(r => r.checked.includes(c.key));
        if (other) c.checked = { record: other.id, ...(other.day ? { day: other.day } : {}), prs: ownPrs(t.id, other.prs) };
      }
      c.progress = batches.flatMap(b => {
        const v = b.progress[c.key];
        const n = v ? parseCounter(v) : undefined;
        return n ? [{ record: b.record, batch: b.n, ...n, ...(b.day ? { day: b.day } : {}) }] : [];
      });
      for (const s of [...starts].reverse()) {
        const d = s.denominators?.[c.key];
        if (!d) continue;
        c.denominator = { ...(d.total !== undefined ? { total: d.total } : {}), ...(d.text ? { text: d.text } : {}), record: s.id };
        break;
      }
    }
    // PRs: implementation PRs of the task's own records, the casxi-build PRs that added any of its
    // records, and PRs whose branch, title or records map to the task.
    t.prs = uniq([
      ...ownPrs(t.id, primary.filter(r => BATCH_KINDS.has(r.recordKind)).flatMap(r => r.prs)).filter(id => !prById.get(id) || prById.get(id)!.repo !== 'casxi-build'),
      ...rs.flatMap(r => (r.addedBy ? [r.addedBy] : [])),
      ...(prsOfTask.get(t.id) ?? []),
    ]).sort(byPrTime);
    t.adrs = uniq([...primary.flatMap(r => r.adrs), ...(adrsOfTask.get(t.id) ?? [])]).sort();
    t.artifacts = dedupeArtifacts(primary.flatMap(r => r.artifacts));
    // started / closed.
    const startRec = starts[0];
    const firstIn = t.statusHistory.find(h => h.work === 'IN PROGRESS');
    if (startRec?.day) t.started = startRec.day;
    else if (firstIn) t.started = dayOf(firstIn.t);
    if (t.work === 'COMPLETE') {
      const closeRec = [...primary].reverse().find(r => r.closes || r.recordKind === 'close');
      const lastComplete = [...t.statusHistory].reverse().find(h => h.work === 'COMPLETE');
      if (closeRec?.day) t.closed = closeRec.day;
      else if (lastComplete) t.closed = dayOf(lastComplete.t);
      if (!t.started) {
        const firstMoved = t.statusHistory.find(h => h.work && h.work !== 'PLANNED');
        if (firstMoved) t.started = dayOf(firstMoved.t);
      }
    }
  }

  // ---- 4. findings and owner decisions ------------------------------------------------------
  const reg = input.timeline.registerTimes;
  const history2 = structuredClone(input.history ?? { findings: [], ownerDecisions: [] });
  let skippedArchived = 0;
  for (const f of history2.findings) {
    if (byId.has(f.id)) continue;
    if (!FINDING_ID.test(f.id)) { skippedArchived++; continue; }
    const r = reg[f.id];
    const last = r?.states.filter(s => s.state !== 'deleted').at(-1)?.state as FindingState | undefined;
    const e: FindingX = {
      ...f, present: false, stateSource: 'deleted',
      state: last && last !== 'open' && last !== 'unknown' ? last : 'resolved',
    };
    byId.set(e.id, e);
    findings.push(e);
  }
  for (const id of Object.keys(reg)) {
    if (byId.has(id)) continue;
    const r = reg[id];
    if (r.kind === 'finding' && FINDING_ID.test(id) && r.removedIn) {
      note('warning', 'join-finding-history-missing', `${id} was deleted from ${r.page ?? 'a status page'} but its last row was not read`);
    } else if (!FINDING_ID.test(id) && !OD_ID.test(id)) {
      skippedArchived++;
    }
  }
  for (const od of history2.ownerDecisions) {
    if (byId.has(od.id) || !OD_ID.test(od.id)) continue;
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
  // it, else the PR that added the row.
  const noteRegistered = new Map<EntityId, EntityId>();
  for (const t of tasks) for (const ev of t.findingEvents ?? []) if (ev.event === 'registered' && !noteRegistered.has(ev.finding)) noteRegistered.set(ev.finding, t.id);
  const registeredBy = new Map<EntityId, HistoryRecord>();
  for (const r of records) for (const id of r.findings) if (!registeredBy.has(id)) registeredBy.set(id, r);
  for (const f of findings) {
    if (f.sourceTask && get(f.sourceTask, 'task')) { f.sourceFrom = 'status'; continue; }
    if (f.sourceTask) delete f.sourceTask;
    const fromNote = noteRegistered.get(f.id);
    const rec = registeredBy.get(f.id);
    if (fromNote) {
      f.sourceTask = fromNote;
      f.sourceFrom = 'note';
      if (!f.sourceRecord && rec) f.sourceRecord = rec.id;
      continue;
    }
    if (rec?.task && get(rec.task, 'task')) {
      f.sourceTask = rec.task;
      f.sourceRecord ??= rec.id;
      f.sourceFrom = 'record';
      continue;
    }
    const pr = f.addedIn?.pr ? prById.get(f.addedIn.pr) : undefined;
    if (pr) {
      const own = pr.tasks.filter(t => t.startsWith(`${f.project}/`));
      const pick = pr.tasks.length === 1 ? pr.tasks[0] : own.length === 1 ? own[0] : undefined;
      if (pick) { f.sourceTask = pick; f.sourceFrom = 'pr'; }
    }
  }
  const findingsOf = new Map<EntityId, EntityId[]>();
  for (const f of findings) if (f.sourceTask) (findingsOf.get(f.sourceTask) ?? findingsOf.set(f.sourceTask, []).get(f.sourceTask)!).push(f.id);
  const byNumber = (a: EntityId, b: EntityId) => a.localeCompare(b, 'en', { numeric: true });
  for (const t of tasks) {
    const primary = primaryOf.get(t.id) ?? [];
    t.findings = uniq([...(findingsOf.get(t.id) ?? []), ...primary.flatMap(r => r.findings).filter(id => byId.has(id))]).sort(byNumber);
  }

  // Owner decisions: decided by the ADRs that conclude them and by the ADRs/records added by the
  // PR that took the row out of the open table.
  const concludedBy = new Map<EntityId, EntityId[]>();
  for (const a of adrs) for (const od of a.concludes) (concludedBy.get(od) ?? concludedBy.set(od, []).get(od)!).push(a.id);
  const backlinks = input.docs.backlinks;
  const mentions = (target: EntityId, from: EntityId) => (backlinks[target] ?? []).some(b => b.from === from);
  for (const od of ods) {
    const extra: EntityId[] = [...(concludedBy.get(od.id) ?? [])];
    const pr = od.removedIn?.pr;
    if (pr) {
      extra.push(...adrs.filter(a => a.pr === pr).map(a => a.id));
      extra.push(...records.filter(r => r.addedBy === pr && (r.resolves.includes(od.id) || mentions(od.id, r.id))).map(r => r.id));
    }
    if (extra.length > 0 || od.decidedBy) {
      od.decidedBy = uniq([...(od.decidedBy ?? []), ...extra]);
      if (od.decidedBy.length > 0 && od.state === 'open' && !od.present) od.state = 'decided';
    }
  }

  // ---- 5. ADRs, records, documents: git times ----------------------------------------------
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
    const pt = times[r.id];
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
  // Proposals: the ADRs that cite them in 依据.
  for (const a of adrs) {
    for (const b of a.basis) {
      const p = get<Doc>(b, 'doc');
      if (p?.proposal) p.proposal.decidedBy = uniq([...(p.proposal.decidedBy ?? []), a.id]);
    }
  }

  // ---- 6. checkpoints, milestones, versions, projects ---------------------------------------
  const workOf = (id: EntityId) => get<Task>(id, 'task')?.work ?? get<Milestone>(id, 'milestone')?.work;
  const tagById = new Map(all<Tag>('tag').map(t => [t.id, t]));
  const projectRepo = (p: string) => get<Project>(p, 'project')?.repo?.name ?? p;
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
    if (s.retracted.length) c.retracted = s.retracted;
    if (s.tagged) {
      const tagId = `tag:${projectRepo(c.project)}/${c.tag}`;
      const tag = tagById.get(tagId);
      if (tag && s.sha && !tag.sha.startsWith(s.sha)) {
        note('warning', 'join-checkpoint-tag-mismatch', `${c.id}: the status page says ${s.sha}, the tag ${tagId} points to ${tag.sha.slice(0, 7)}`, s.src);
      }
      c.tagged = {
        ...(tag ? { sha: tag.sha } : s.sha ? { sha: s.sha } : {}),
        ...(s.day ? { day: s.day } : tag?.t ? { day: dayOf(tag.t)! } : {}),
        ...(s.tagObject ? { tagObject: s.tagObject } : {}),
        ...(tag ? { entity: tag.id } : {}),
      };
      if (!tag) note('info', 'join-checkpoint-tag-unread', `${c.id}: tagged per the status page, but ${tagId} is not a local tag of the component repository`, s.src);
    }
  }
  for (const m of milestones) m.counts = countTasks(m.tasks.map(id => get<Task>(id, 'task')).filter((t): t is Task => !!t));

  // Active slots (TS-17), cross-checked with 下一步.
  const nextOf = new Map<EntityId, NextItem>();
  for (const n of input.status.nextItems) if (!nextOf.has(n.task)) nextOf.set(n.task, n);
  const openOwned = (id: EntityId) => findings.some(f => f.present && f.state === 'open' && f.ownerTasks.includes(id));
  for (const v of versions) {
    const vt = tasks.filter(t => t.version === v.id && t.work !== 'CANCELLED');
    if (vt.length === 0) continue;
    const computed = new Set(computeActiveSlots(vt, workOf, { reservedRunnable: openOwned }));
    for (const t of vt) {
      const n = nextOf.get(t.id);
      const isComputed = computed.has(t.id);
      if (isComputed) t.activeComputed = true;
      if (n) {
        t.activeLabel = n.raw;
        t.next = { ordinal: n.ordinal, tags: n.tags, ...(n.budget ? { budget: n.budget } : {}), ...(n.used !== undefined ? { used: n.used } : {}) };
      }
      const flagged = n?.active;
      t.active = flagged ?? isComputed;
      if (flagged !== undefined && flagged !== isComputed) {
        note('warning', 'active-slot-mismatch', `${t.id}: 下一步 says ${flagged ? 'in an active slot' : 'not in an active slot'}, TS-17 over the queue gives ${isComputed ? 'active' : 'not active'}`, n!.src);
      } else if (!n && isComputed) {
        note('warning', 'active-slot-mismatch', `${t.id}: TS-17 over the queue gives an active slot, but 下一步 does not list it`, st[t.id]?.src ?? t.src);
      }
    }
  }

  const projects = all<Project>('project');
  for (const v of versions) {
    const vt = tasks.filter(t => t.version === v.id);
    const project = get<Project>(v.project, 'project');
    if (v.instantiated && vt.length > 0) v.counts = countTasks(vt);
    const cps = v.checkpoints.map(id => get<Checkpoint>(id, 'checkpoint')).filter((c): c is Checkpoint => !!c).sort((a, b) => a.order - b.order);
    const last = cps.at(-1);
    const gateTagged = last ? !!last.tagged : true;
    v.phase = versionPhase({ projectState: project?.state, instantiated: v.instantiated, counts: v.counts, gateTagged });
    const releaseTag = last && /^v\d+\.\d+\.\d+$/.test(last.tag) ? `tag:${projectRepo(v.project)}/${last.tag}` : undefined;
    if (releaseTag && tagById.has(releaseTag)) v.tag = releaseTag;
  }
  for (const p of projects) {
    const own = versions.filter(v => v.project === p.id).sort((a, b) => a.order - b.order);
    if (own.length > 0) p.versions = own.map(v => v.id);
    if (!p.currentVersion) {
      const cur = own.find(v => v.phase === 'active') ?? own.find(v => v.phase === 'planned');
      if (cur) p.currentVersion = cur.id;
    } else if (!byId.has(p.currentVersion)) {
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
  };
  for (const r of records) for (const id of [...r.merges, ...r.baseline]) addCommit(id, true);
  for (const target of Object.keys(input.docs.backlinks)) if (/@[0-9a-f]{7,40}$/.test(target)) addCommit(target, false);

  // ---- 8. edges -----------------------------------------------------------------------------
  const extraEdges: Edge[] = [];
  for (const a of adrs) {
    const structured = a.fromFrontMatter;
    for (const c of a.delivers) extraEdges.push({ from: a.id, to: c, kind: 'delivers', structured, ...(a.src ? { src: a.src } : {}) });
    for (const od of a.concludes) extraEdges.push({ from: a.id, to: od, kind: 'concludes', structured, ...(a.src ? { src: a.src } : {}) });
    for (const b of a.basis) extraEdges.push({ from: a.id, to: b, kind: 'basis', structured, ...(a.src ? { src: a.src } : {}) });
  }
  const { edges, dropped } = cleanEdges([...input.plans.edges, ...input.adrs.edges, ...extraEdges], id => byId.has(id));
  for (const [kind, d] of dropped) {
    note('info', 'join-edge-dropped', `${d.count} ${kind} edges name an id that is not an entity (archived namespaces, retired ids), e.g. ${d.sample}`);
  }

  // ---- 9. backlinks, timeline, search -------------------------------------------------------
  const outBacklinks: Backlinks = {};
  let droppedTargets = 0;
  for (const [target, list] of Object.entries(backlinks)) {
    const t = rekey.get(target) ?? target;
    if (!byId.has(t)) { droppedTargets++; continue; }
    const seen = new Set<string>();
    const out: Backlinks[string] = [];
    for (const b of list) {
      const from = rekey.get(b.from) ?? b.from;
      const k = `${from}\u0000${b.line ?? ''}`;
      if (from === t || seen.has(k)) continue;
      seen.add(k);
      out.push(b.line !== undefined ? { from, line: b.line } : { from });
    }
    if (out.length) outBacklinks[t] = out;
  }
  if (droppedTargets > 0) note('info', 'join-backlink-unresolved', `${droppedTargets} mentioned ids are not entities (backlinks dropped)`);

  const adrProject = new Map(adrs.map(a => [a.id, a.projects[0] ?? a.project]));
  const events: ChangeEvent[] = mergeTimelineEvents(input.timeline.timeline.events, input.components.events).map(ev => {
    if ((ev.kind === 'adr-added' || ev.kind === 'adr-amended') && adrProject.get(ev.entity)) return { ...ev, project: adrProject.get(ev.entity)! };
    return ev;
  });
  const timeline: Timeline = { commits: input.timeline.timeline.commits, events, burnup: input.timeline.timeline.burnup };

  // ---- 10. core -----------------------------------------------------------------------------
  const entities = orderEntities([...byId.values()]);
  const searchDocs = buildSearchDocs(entities, input.docs.searchDocs.map(d => ({ ...d, id: rekey.get(d.id) ?? d.id })));
  const allDiagnostics = mergeDiagnostics([
    input.diagnostics ?? [], input.plans.diagnostics, input.status.diagnostics, input.adrs.diagnostics,
    input.records.diagnostics, input.docs.part.diagnostics, input.components.part.diagnostics,
    input.timeline.part.diagnostics, diagnostics,
  ]);
  const core: Core = {
    schema: 1,
    generatedAt: input.generatedAt,
    repos: input.repos,
    entities,
    edges,
    diagnostics: allDiagnostics,
  };
  return { core, timeline, backlinks: outBacklinks, searchDocs, shards };
}

// ---------------------------------------------------------------------------------------------
// Helpers

/** A parsed record with its `extra` facts as top-level fields (HistoryRecord's optional fields). */
export function flattenRecord(r: ParsedRecord): HistoryRecord {
  const { extra, ...rest } = r;
  const out: HistoryRecord = { ...rest };
  for (const [k, v] of Object.entries(extra ?? {})) if (v !== undefined) (out as unknown as Record<string, unknown>)[k] = v;
  return out;
}

const DOC_FIELDS: (keyof DocFields)[] = ['path', 'docKind', 'headings', 'bytes', 'lastChanged', 'created', 'frontMatter', 'contentShard'];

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
 * Owner task of each component PR: the task of the earliest-added implementation record (batch,
 * close, stop, decision) that names it. casxi-build PRs have no owner here.
 */
export function prOwners(
  records: readonly HistoryRecord[], prOf: (id: EntityId) => PullRequest | undefined, fromNotes = new Map<EntityId, EntityId>(),
): Map<EntityId, EntityId> {
  const owners = new Map<EntityId, { task: EntityId; key: string }>();
  for (const [id, task] of fromNotes) owners.set(id, { task, key: '' });
  for (const r of records) {
    if (!r.task || !BATCH_KINDS.has(r.recordKind)) continue;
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

/**
 * Component PRs named in the tasks' status notes ("krepi #34 `dc973a0`、#39 `8af7f86`"); bare
 * numbers are read as PRs of the task's own repository. A PR named by exactly one task's note is
 * that task's.
 */
export function noteOwners(
  tasks: readonly Pick<Task, 'id' | 'project' | 'note'>[], prOf: (id: EntityId) => PullRequest | undefined,
  repoOf: (project: string | undefined) => string | undefined,
): Map<EntityId, EntityId> {
  const named = new Map<EntityId, Set<EntityId>>();
  for (const t of tasks) {
    if (!t.note) continue;
    const repo = repoOf(t.project);
    for (const ref of scanRefs(t.note.replace(/\]\([^)]*\)/g, ']'), { prRepo: repo })) {
      if (ref.kind !== 'pr') continue;
      const pr = prOf(ref.id);
      if (!pr || pr.repo === 'casxi-build') continue;
      (named.get(ref.id) ?? named.set(ref.id, new Set()).get(ref.id)!).add(t.id);
    }
  }
  return new Map([...named].filter(([, ts]) => ts.size === 1).map(([id, ts]) => [id, [...ts][0]]));
}

function dedupeArtifacts(list: Artifact[]): Artifact[] {
  const seen = new Set<string>();
  const out: Artifact[] = [];
  for (const a of list) {
    const k = `${a.repo}\u0000${a.path}\u0000${a.sha ?? ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(a);
  }
  return out;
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
];

/** Stable bundle order: by kind, then as the sources listed them. */
function orderEntities(entities: Entity[]): Entity[] {
  const rank = (k: string) => (KIND_ORDER.indexOf(k) + 1 || 99);
  return entities.map((e, i) => ({ e, i })).sort((a, b) => rank(a.e.kind) - rank(b.e.kind) || a.i - b.i).map(x => x.e);
}
