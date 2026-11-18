// Task tallies of a version at a point, read from the tasks' status histories: the counts the
// version and project pages show when the burn-up series cannot give them (frozen versions such as
// cas 0.5 and kyma 0.1 have none), the cancelled rows the progress counts leave out, and the phase
// of a frozen version on days before its freeze (data-timeline-3, data-registers-10).
//
// No runtime path-alias imports: tests/site loads this module directly.

import type { Day, Phase, Project, StatusCounts, StatusChange, Task, Version, Work } from '@shared/model';
import { dayOf } from '../../lib/format';

export interface TaskTally {
  /** Rows that were not cancelled (the progress counts). */
  counts: StatusCounts;
  /** Rows marked CANCELLED. */
  cancelled: number;
  /** Rows on a status page at the point (cancelled included). */
  rows: number;
}

const byTime = new WeakMap<StatusChange[], StatusChange[]>();
function sorted(h: StatusChange[]): StatusChange[] {
  let s = byTime.get(h);
  if (!s) byTime.set(h, (s = [...h].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))));
  return s;
}

/** Work state at the end of `day` (latest when undefined); undefined when the row did not exist. */
export function workAtDay(t: Pick<Task, 'work' | 'statusHistory'>, day: Day | undefined): Work | undefined {
  if (!day) return t.work;
  let work: Work | undefined;
  let seen = false;
  let removed = false;
  for (const c of sorted(t.statusHistory ?? [])) {
    if (dayOf(c.t) > day) break;
    seen = true;
    removed = !!c.removed;
    if (c.work) work = c.work;
  }
  return seen && !removed ? (work ?? 'PLANNED') : undefined;
}

export function tallyTasks(tasks: Pick<Task, 'work' | 'statusHistory'>[], day: Day | undefined): TaskTally {
  const counts: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  let cancelled = 0;
  let rows = 0;
  for (const t of tasks) {
    const w = workAtDay(t, day);
    if (!w) continue;
    rows++;
    if (w === 'CANCELLED') {
      cancelled++;
      continue;
    }
    counts.total++;
    if (w === 'COMPLETE') counts.complete++;
    else if (w === 'IN PROGRESS') counts.inProgress++;
    else if (w === 'BLOCKED') counts.blocked++;
    else counts.planned++;
  }
  return { counts, cancelled, rows };
}

export function phaseOfCounts(c: StatusCounts | undefined): Phase {
  if (!c || c.total === 0) return 'future';
  if (c.complete >= c.total) return 'done';
  if (c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}

/**
 * Phase of a frozen version at a point: frozen from its project's freeze day on; before that, the
 * phase its task rows had then ('future' before the rows existed, e.g. kyma before 2026-11-08).
 */
export function frozenPhaseAt(project: Pick<Project, 'frozenAt'> | undefined, tally: TaskTally, day: Day | undefined): Phase {
  const frozen = project?.frozenAt?.day;
  if (!day || !frozen || day >= frozen) return 'frozen';
  return tally.rows === 0 ? 'future' : phaseOfCounts(tally.counts);
}

/** Counts and phase of a version without a burn-up series, from its tasks. */
export function versionFromTasks(
  v: Pick<Version, 'phase' | 'counts'>, project: Pick<Project, 'frozenAt'> | undefined, tasks: Pick<Task, 'work' | 'statusHistory'>[], day: Day | undefined,
): { counts?: StatusCounts; phase: Phase; cancelled: number } {
  const tally = tallyTasks(tasks, day);
  const counts = !day ? (v.counts ?? tally.counts) : tally.rows ? tally.counts : undefined;
  const phase = v.phase === 'frozen' ? frozenPhaseAt(project, tally, day) : !day ? v.phase : phaseOfCounts(counts);
  return { counts, phase, cancelled: tally.cancelled };
}
