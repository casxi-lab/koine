// The atlas as it stood at the end of the global "截至" day: the same indexes over the latest
// bundle, with the entities whose state has a history re-evaluated at that day. Pages that read
// state through it (graph, task, milestone, checkpoint, criterion, finding and owner-decision
// pages) follow the as-of day without special cases of their own.
//
// What changes at a past day:
// - tasks, milestones and stages: work/result (and the status note) from statusHistory, which is
//   cut at the day; rows that were not on a status page yet (or had been deleted) are absent;
// - tasks: records, batches, PRs, ADRs, findings and artifacts that came later are dropped;
//   started/closed only when they had happened; 活动位 and 下一步 cannot be reconstructed and are
//   left out;
// - criteria: ticks and counters only from records that existed by then;
// - milestones, checkpoints and versions: task counts over the tasks of that day; version phase
//   from those counts (frozen and archived versions: from Version.phaseHistory, so cas 0.5 on
//   2026-11-04 is 进行中 with 81/94, and kyma 0.1 before 2026-11-08 is 'future'); a checkpoint tag
//   only once it was tagged;
// - findings and owner decisions: present, state and decision as of the day (views/lists/asof.ts);
//   rows that were not registered yet are absent.
// Structure (plans, dependencies, edges, documents) stays as in the latest bundle.

import { createContext, createElement, useContext, useMemo, type ReactNode } from 'react';
import type {
  Checkpoint, Criterion, Day, Entity, EntityId, EntityKind, HistoryRecord, Milestone, ProjectId, Stage, StatusCounts, Task,
  Time, Version, Work,
} from '@shared/model';
// Relative, not '@/…': tests/site loads this module without the site's path aliases.
import { atOrBefore, countsOfTasksAt, historyPhaseAt, statusAt } from '../data/asof';
import type { Atlas, EntityOfKind } from '../data/atlas';
import { useAtlas } from '../data/hooks';
import { useUi } from '../data/store';
import { findingAt, odAt } from './lists/asof';

export interface AtlasAt extends Atlas {
  /** The day the state was evaluated at; undefined for the latest bundle state. */
  asOf?: Day;
  /** Entities of the latest bundle that did not exist yet (or had been removed) on that day. */
  absent: ReadonlySet<EntityId>;
  /** The latest atlas (structure, and entities that are absent here). */
  latest: Atlas;
}

const latestCache = new WeakMap<Atlas, AtlasAt>();
const dayCache = new WeakMap<Atlas, Map<Day, AtlasAt>>();

/** The atlas at the end of `day` (the latest state when `day` is undefined). Cached per day. */
export function atlasAt(atlas: Atlas, day: Day | undefined): AtlasAt {
  if (!day) {
    let a = latestCache.get(atlas);
    if (!a) latestCache.set(atlas, (a = { ...atlas, asOf: undefined, absent: new Set(), latest: atlas }));
    return a;
  }
  let byDay = dayCache.get(atlas);
  if (!byDay) dayCache.set(atlas, (byDay = new Map()));
  let a = byDay.get(day);
  if (!a) {
    if (byDay.size > 8) byDay.clear();
    byDay.set(day, (a = build(atlas, day)));
  }
  return a;
}

const Latest = createContext(false);

/**
 * Children read the latest state whatever the as-of day (a page for an entity that did not exist
 * yet on that day shows its latest data, with a note).
 */
export function LatestAtlas({ children }: { children: ReactNode }) {
  return createElement(Latest.Provider, { value: true }, children);
}

const Laid = createContext<Atlas | undefined>(undefined);

/** Children read `atlas` instead of the bundle's: the same one with the ledger's states laid over it (src/board/live-atlas.ts). */
export function LaidAtlas({ atlas, children }: { atlas: Atlas; children: ReactNode }) {
  return createElement(Laid.Provider, { value: atlas }, children);
}

/** atlasAt(useAtlas(), the global as-of day); the latest state inside <LatestAtlas>, the ledger's inside <LaidAtlas>. */
export function useAtlasAt(): AtlasAt {
  const bundle = useAtlas();
  const atlas = useContext(Laid) ?? bundle;
  const latest = useContext(Latest);
  const asOf = useUi(s => (latest ? undefined : s.asOf));
  return useMemo(() => atlasAt(atlas, asOf), [atlas, asOf]);
}

function build(atlas: Atlas, day: Day): AtlasAt {
  const by = (t: Time | undefined) => !t || atOrBefore(t, day);
  const dayBy = (d: Day | undefined) => !!d && d <= day;
  const byId = new Map(atlas.byId);
  const absent = new Set<EntityId>();

  const recordSeen = new Map<EntityId, boolean>();
  /** A record existed by the day (added by then; without an add time, dated by then). */
  const recordBy = (id: EntityId) => {
    let ok = recordSeen.get(id);
    if (ok === undefined) {
      const r = atlas.getAs(id, 'record') as HistoryRecord | undefined;
      ok = !r ? true : r.addedAt ? atOrBefore(r.addedAt, day) : dayBy(r.day ?? r.fileDay);
      recordSeen.set(id, ok);
    }
    return ok;
  };
  const prBy = (id: EntityId) => {
    const p = atlas.getAs(id, 'pr');
    return !p?.mergedAt || atOrBefore(p.mergedAt, day);
  };
  const adrBy = (id: EntityId) => {
    const a = atlas.getAs(id, 'adr');
    if (!a) return true;
    return a.created?.t ? atOrBefore(a.created.t, day) : !a.day || a.day <= day;
  };

  // Findings and owner decisions first: tasks drop the ones that were not registered yet.
  // Their histories are cut at the day, so a lifecycle ends with the state of that day.
  const cut = <R extends { stateHistory?: { t: Time }[]; removedIn?: { t: Time } }>(r: R): R => ({
    ...r,
    stateHistory: r.stateHistory?.filter(h => by(h.t)),
    removedIn: r.removedIn && by(r.removedIn.t) ? r.removedIn : undefined,
  });
  for (const f of atlas.ofKind('finding')) {
    const at = findingAt(f, day);
    if (at) byId.set(f.id, cut(at));
    else absent.add(f.id);
  }
  for (const o of atlas.ofKind('owner-decision')) {
    const at = odAt(o, day);
    if (!at) {
      absent.add(o.id);
      continue;
    }
    byId.set(o.id, cut(at.state === 'open' && o.state === 'decided' ? { ...at, decidedBy: undefined, decidedDay: undefined, decidedText: undefined } : at));
  }
  const findingBy = (id: EntityId) => !absent.has(id);

  // Tasks and their criteria.
  const tasks: Task[] = [];
  for (const t of atlas.ofKind('task')) {
    const s = statusAt(t, day);
    if (!s?.exists) {
      absent.add(t.id);
      for (const c of t.criteria) absent.add(c);
      continue;
    }
    const work = s.work ?? 'PLANNED';
    const batches = t.batches.filter(b => recordBy(b.record) && (!b.day || b.day <= day));
    const task: Task = {
      ...t,
      work,
      result: s.result ?? 'NOT RUN',
      note: s.change?.note,
      statusHistory: t.statusHistory.filter(c => by(c.t)),
      started: t.started && t.started <= day ? t.started : undefined,
      closed: t.closed && t.closed <= day ? t.closed : undefined,
      records: t.records.filter(recordBy),
      batches,
      prs: t.prs.filter(prBy),
      adrs: t.adrs.filter(adrBy),
      findings: t.findings.filter(findingBy),
      // Finding events are read from the latest status note.
      findingEvents: undefined,
      artifacts: t.artifacts.filter(x => !x.record || recordBy(x.record)),
      cancelled: work === 'CANCELLED' ? t.cancelled : undefined,
      active: undefined,
      activeComputed: undefined,
      activeLabel: undefined,
      next: undefined,
    };
    byId.set(t.id, task);
    tasks.push(task);
    for (const cid of t.criteria) {
      const c = atlas.getAs(cid, 'criterion');
      if (!c) continue;
      const checked = c.checked && recordBy(c.checked.record) && (!c.checked.day || c.checked.day <= day) ? c.checked : undefined;
      const progress = c.progress.filter(p => recordBy(p.record) && (!p.day || p.day <= day));
      const denominator = c.denominator?.record && !recordBy(c.denominator.record) ? undefined : c.denominator;
      if (checked !== c.checked || progress.length !== c.progress.length || denominator !== c.denominator) {
        const patched: Criterion = { ...c, checked, progress, denominator };
        byId.set(c.id, patched);
      }
    }
  }
  const taskAt = (id: EntityId) => (absent.has(id) ? undefined : (byId.get(id) as Task | undefined));
  const countTasks = (ids: EntityId[]): StatusCounts | undefined => {
    const list = ids.map(taskAt).filter((t): t is Task => !!t);
    return list.length ? countsOfTasksAt(list, undefined) : undefined;
  };

  for (const m of atlas.ofKind('milestone')) {
    const s = statusAt(m, day);
    const anyTask = m.tasks.some(id => !!taskAt(id));
    if (!s?.exists && !anyTask) {
      absent.add(m.id);
      continue;
    }
    const counts = countTasks(m.tasks);
    const ms: Milestone = {
      ...m,
      work: s?.work ?? workFromCounts(counts),
      result: s?.result ?? 'NOT RUN',
      note: s?.change?.note,
      counts,
      statusHistory: m.statusHistory.filter(c => by(c.t)),
      records: m.records?.filter(recordBy),
    };
    byId.set(m.id, ms);
  }

  for (const cp of atlas.ofKind('checkpoint')) {
    const tagged = cp.tagged && (cp.tagged.day ? cp.tagged.day <= day : true) ? cp.tagged : undefined;
    const c: Checkpoint = {
      ...cp,
      counts: countTasks(cp.tasks),
      tagged,
      receipt: tagged ? cp.receipt : undefined,
      receiptRecords: tagged ? cp.receiptRecords?.filter(recordBy) : undefined,
      // A retraction needs a tag first; with none by the day, none had been retracted either.
      retracted: tagged ? cp.retracted : undefined,
    };
    byId.set(cp.id, c);
  }

  const tasksOfVersion = new Map<EntityId, EntityId[]>();
  for (const t of atlas.ofKind('task')) (tasksOfVersion.get(t.version) ?? tasksOfVersion.set(t.version, []).get(t.version)!).push(t.id);
  for (const v of atlas.ofKind('version')) {
    if (!v.instantiated) continue;
    const ids = tasksOfVersion.get(v.id) ?? [];
    const counts = countTasks(ids);
    const cancelled = ids.filter(id => taskAt(id)?.work === 'CANCELLED').length;
    const ver: Version = { ...v, counts, phase: versionPhaseAt(atlas, v, counts, day), cancelled: cancelled || undefined };
    byId.set(v.id, ver);
  }

  for (const st of atlas.ofKind('stage')) {
    if (!st.statusHistory?.length) continue;
    const s = statusAt(st, day);
    if (!s?.exists) continue;
    const stage: Stage = { ...st, work: s.work ?? st.work, result: s.result ?? st.result, statusHistory: st.statusHistory.filter(c => by(c.t)) };
    byId.set(st.id, stage);
  }

  // Indexes over the entities of the day.
  const byKind = new Map<EntityKind, Entity[]>();
  const byProject = new Map<ProjectId, Entity[]>();
  for (const [kind, list] of atlas.byKind) byKind.set(kind, list.filter(e => !absent.has(e.id)).map(e => byId.get(e.id) ?? e));
  for (const [p, list] of atlas.byProject) byProject.set(p, list.filter(e => !absent.has(e.id)).map(e => byId.get(e.id) ?? e));

  const get = (id: EntityId | undefined) => (!id || absent.has(id) ? undefined : byId.get(id) ?? atlas.docs.get(id));
  return {
    ...atlas,
    byId,
    byKind,
    byProject,
    get,
    getAs<K extends EntityKind>(id: EntityId | undefined, kind: K) {
      const e = get(id);
      return e && e.kind === kind ? (e as EntityOfKind<K>) : undefined;
    },
    ofKind<K extends EntityKind>(kind: K) {
      return (byKind.get(kind) ?? []) as EntityOfKind<K>[];
    },
    asOf: day,
    absent,
    latest: atlas,
  };
}

function workFromCounts(c: StatusCounts | undefined): Work {
  if (!c || c.total === 0) return 'PLANNED';
  if (c.complete === c.total) return 'COMPLETE';
  if (c.blocked > 0) return 'BLOCKED';
  if (c.inProgress > 0 || c.complete > 0) return 'IN PROGRESS';
  return 'PLANNED';
}

/**
 * Phase of an instantiated version at a day: frozen and archived versions from their phase history
 * (before its first entry the version did not exist: 'future'), or, without one, frozen from their
 * project's freeze day and from their counts before it; live versions from their counts.
 */
export function versionPhaseAt(atlas: Pick<Atlas, 'getAs'>, v: Version, counts: StatusCounts | undefined, day: Day): Version['phase'] {
  const hist = historyPhaseAt(v, day);
  if (hist) return hist;
  if (v.phase === 'frozen') {
    const frozen = atlas.getAs(v.project, 'project')?.frozenAt?.day;
    if (!frozen || day >= frozen) return 'frozen';
  }
  return phaseFrom(counts);
}

function phaseFrom(c: StatusCounts | undefined): Version['phase'] {
  if (!c || c.total === 0) return 'future';
  if (c.complete >= c.total) return 'done';
  if (c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}
