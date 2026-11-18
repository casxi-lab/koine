// "As of" evaluation for the roadmap: task, milestone, checkpoint and version states as they were
// at the end of a day, re-evaluated from statusHistory (the bundle's latest state is used when no
// day is set). Structure (versions, checkpoints, edges) stays as in the latest bundle so the map
// does not jump; only states and counts change. Pure (no React); the hook is in asOf.ts.
//
// Frozen and archived predecessors (casxi-system, casxi-cas, kyma) are evaluated too: before the
// first day any source names them they are 'absent' (尚未立项); until their freeze day their phase
// is the one their versions' Version.phaseHistory gives for the day (cas 0.5: active from 10-14;
// kyma 0.1: planned from 11-08), else the one their task histories give (cas 0.5 on 11-04: 81/94,
// 进行中; kyma 0.1 on 11-09: 0/3, 已计划), or 'active' when they have no task rows; from the freeze
// day on they are frozen.

import type { Checkpoint, Day, Entity, EntityId, Milestone, Phase, Project, StatusCounts, StatusChange, Task, Version, Work } from '@shared/model';
import type { Atlas } from '@/data';
// Relative (not '@/lib/format'): this module has no runtime alias imports, so the unit tests load it.
import { dayOf } from '../../lib/format';

export interface StateView {
  asOf?: Day;
  taskWork(t: Task): Work | undefined;
  milestoneWork(m: Milestone): Work | undefined;
  milestoneCounts(m: Milestone): StatusCounts | undefined;
  versionCounts(v: Version): StatusCounts | undefined;
  versionPhase(v: Version): Phase;
  versionInstantiated(v: Version): boolean;
  checkpointCounts(cp: Checkpoint): StatusCounts | undefined;
  checkpointTagged(cp: Checkpoint): boolean;
  /** Phase of a frozen / archived predecessor project ('absent': not yet in any source that day). */
  projectPhase(p: Project): Phase | 'absent';
  /** Task counts of a predecessor project's versions on the day (undefined: no task rows). */
  projectCounts(p: Project): StatusCounts | undefined;
  /** First day any source names the project (records, plans, status rows, PRs, tags, registers). */
  projectFirstDay(p: Project): Day | undefined;
  /** Tasks in an active slot (only known for the latest state). */
  activeTasks(v: Version): Task[];
  blockedTasks(v: Version): Task[];
  inProgressTasks(v: Version): Task[];
}

/** Last status change on or before `day` (undefined: the row did not exist yet, or was removed). */
export function workAsOf(history: StatusChange[], day: Day): Work | undefined {
  let w: Work | undefined;
  for (const h of history) {
    if (dayOf(h.t) > day) break;
    if (h.removed) w = undefined;
    else if (h.work) w = h.work;
  }
  return w;
}

function countWorks(works: (Work | undefined)[]): StatusCounts | undefined {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const w of works) {
    if (!w || w === 'CANCELLED') continue;
    c.total++;
    if (w === 'COMPLETE') c.complete++;
    else if (w === 'IN PROGRESS') c.inProgress++;
    else if (w === 'BLOCKED') c.blocked++;
    else c.planned++;
  }
  return c.total > 0 ? c : undefined;
}

/** A version's phase on `day` from its phaseHistory (undefined: no history, or before its first entry). */
export function phaseFromHistory(v: Pick<Version, 'phaseHistory'>, day: Day): Phase | undefined {
  let p: Phase | undefined;
  for (const h of v.phaseHistory ?? []) {
    if (h.day > day) break;
    p = h.phase;
  }
  return p;
}

/** One phase for several versions of a project on a day: active if any is, else planned, else done. */
function combinePhases(list: Phase[]): Phase | undefined {
  if (!list.length) return undefined;
  for (const p of ['active', 'planned', 'done', 'frozen'] as const) if (list.includes(p)) return p;
  return list[0];
}

export function phaseFromCounts(instantiated: boolean, c: StatusCounts | undefined): Phase {
  if (!instantiated) return 'future';
  if (!c) return 'planned';
  if (c.complete === c.total) return 'done';
  if (c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}

function versionTasks(atlas: Atlas, v: Version): Task[] {
  const out: Task[] = [];
  for (const m of v.milestones) {
    const ms = atlas.getAs(m, 'milestone');
    for (const t of ms?.tasks ?? []) {
      const task = atlas.getAs(t, 'task');
      if (task) out.push(task);
    }
  }
  return out;
}

const isPredecessor = (p: Project) => p.state === 'frozen' || p.state === 'archived';

/** Earliest day of an entity in the sources (undefined when it carries no time). */
function entityDay(atlas: Atlas, e: Entity): Day | undefined {
  const days: (Day | undefined)[] = [];
  const t = (x?: string) => (x ? dayOf(x) : undefined);
  switch (e.kind) {
    case 'record': if ('recordKind' in e) days.push(e.day, t(e.addedAt)); break;
    case 'task': case 'milestone': days.push(t(e.statusHistory[0]?.t)); break;
    case 'pr': days.push(t(e.mergedAt)); break;
    case 'tag': days.push(t(e.t)); break;
    case 'finding': case 'owner-decision': days.push(t(e.addedIn?.t)); break;
    case 'version': for (const d of [e.plan, e.statusPage]) days.push(t(d ? atlas.docs.get(d)?.created?.t : undefined)); break;
    default: break;
  }
  if ('created' in e && e.created) days.push(t(e.created.t));
  let min: Day | undefined;
  for (const d of days) if (d && (!min || d < min)) min = d;
  return min;
}

const firstDays = new WeakMap<Atlas, Map<string, Day | undefined>>();

/** First day any source names a project. */
export function projectFirstDay(atlas: Atlas, project: string): Day | undefined {
  let memo = firstDays.get(atlas);
  if (!memo) firstDays.set(atlas, (memo = new Map()));
  if (memo.has(project)) return memo.get(project);
  let min: Day | undefined;
  for (const e of atlas.byProject.get(project as Project['project']) ?? []) {
    const d = entityDay(atlas, e);
    if (d && (!min || d < min)) min = d;
  }
  memo.set(project, min);
  return min;
}

function sumCounts(list: (StatusCounts | undefined)[]): StatusCounts | undefined {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const x of list) {
    if (!x) continue;
    c.total += x.total;
    c.complete += x.complete;
    c.inProgress += x.inProgress;
    c.blocked += x.blocked;
    c.planned += x.planned;
  }
  return c.total > 0 ? c : undefined;
}

export function buildStateView(atlas: Atlas, asOf: Day | undefined): StateView {
  const tasksOf = new Map<EntityId, Task[]>();
  const tasks = (v: Version) => {
    let t = tasksOf.get(v.id);
    if (!t) tasksOf.set(v.id, (t = versionTasks(atlas, v)));
    return t;
  };
  const projectVersions = (p: Project) => p.versions.map(id => atlas.getAs(id, 'version')).filter((v): v is Version => !!v);
  const firstDay = (p: Project) => projectFirstDay(atlas, p.id);
  if (!asOf) {
    return {
      projectPhase: p => (isPredecessor(p) ? 'frozen' : 'future'),
      projectCounts: p => sumCounts(projectVersions(p).map(v => v.counts)),
      projectFirstDay: firstDay,
      taskWork: t => t.work,
      milestoneWork: m => m.work,
      milestoneCounts: m => m.counts,
      versionCounts: v => v.counts,
      versionPhase: v => v.phase,
      versionInstantiated: v => v.instantiated,
      checkpointCounts: cp => cp.counts,
      checkpointTagged: cp => !!cp.tagged,
      activeTasks: v => tasks(v).filter(t => t.active),
      blockedTasks: v => tasks(v).filter(t => t.work === 'BLOCKED'),
      inProgressTasks: v => tasks(v).filter(t => t.work === 'IN PROGRESS'),
    };
  }
  const taskMemo = new Map<EntityId, Work | undefined>();
  const taskWork = (t: Task) => {
    if (!taskMemo.has(t.id)) taskMemo.set(t.id, workAsOf(t.statusHistory, asOf));
    return taskMemo.get(t.id);
  };
  const instantiated = (v: Version) => v.instantiated && tasks(v).some(t => taskWork(t) !== undefined);
  const counts = (v: Version) => countWorks(tasks(v).map(taskWork));
  const projectCounts = (p: Project) => countWorks(projectVersions(p).flatMap(v => tasks(v).map(taskWork)));
  return {
    asOf,
    projectCounts,
    projectFirstDay: firstDay,
    projectPhase: p => {
      if (!isPredecessor(p)) return 'future';
      const frozen = p.frozenAt?.day;
      if (!frozen || asOf >= frozen) return 'frozen';
      // The extractor's per-day phases of the frozen versions (registers: Version.phaseHistory).
      const fromHistory = combinePhases(
        projectVersions(p).map(v => phaseFromHistory(v, asOf)).filter((x): x is Phase => !!x),
      );
      if (fromHistory) return fromHistory;
      const c = projectCounts(p);
      if (c) return phaseFromCounts(true, c);
      const first = firstDay(p);
      return first && asOf < first ? 'absent' : 'active';
    },
    taskWork,
    milestoneWork: m => workAsOf(m.statusHistory, asOf),
    milestoneCounts: m => countWorks(m.tasks.map(id => atlas.getAs(id, 'task')).map(t => (t ? taskWork(t) : undefined))),
    versionCounts: counts,
    versionPhase: v => phaseFromCounts(instantiated(v), counts(v)),
    versionInstantiated: instantiated,
    checkpointCounts: cp => countWorks(cp.tasks.map(id => atlas.getAs(id, 'task')).map(t => (t ? taskWork(t) : undefined))),
    checkpointTagged: cp => !!cp.tagged?.day && cp.tagged.day <= asOf,
    activeTasks: () => [],
    blockedTasks: v => tasks(v).filter(t => taskWork(t) === 'BLOCKED'),
    inProgressTasks: v => tasks(v).filter(t => taskWork(t) === 'IN PROGRESS'),
  };
}

/** Phase of a checkpoint segment (tagged → done; any work started → active). */
export function checkpointPhase(view: StateView, cp: Checkpoint, versionPhase: Phase): Phase {
  if (versionPhase === 'future') return 'future';
  if (view.checkpointTagged(cp)) return 'done';
  const c = view.checkpointCounts(cp);
  if (c && c.complete === c.total && c.total > 0) return 'done';
  if (c && c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}
