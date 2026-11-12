// "As of" evaluation for the roadmap: task, milestone, checkpoint and version states as they were
// at the end of a day, re-evaluated from statusHistory (the bundle's latest state is used when no
// day is set). Structure (versions, checkpoints, edges) stays as in the latest bundle so the map
// does not jump; only states and counts change.

import { useMemo } from 'react';
import type { Checkpoint, Day, EntityId, Milestone, Phase, StatusCounts, StatusChange, Task, Version, Work } from '@shared/model';
import { useAtlas, useUi, type Atlas } from '@/data';
import { dayOf } from '@/lib/format';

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

export function buildStateView(atlas: Atlas, asOf: Day | undefined): StateView {
  const tasksOf = new Map<EntityId, Task[]>();
  const tasks = (v: Version) => {
    let t = tasksOf.get(v.id);
    if (!t) tasksOf.set(v.id, (t = versionTasks(atlas, v)));
    return t;
  };
  if (!asOf) {
    return {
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
  return {
    asOf,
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

/** State view for the global "截至" day (latest bundle state when unset). */
export function useStateView(): StateView {
  const atlas = useAtlas();
  const asOf = useUi(s => s.asOf);
  return useMemo(() => buildStateView(atlas, asOf), [atlas, asOf]);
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
