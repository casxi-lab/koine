// The plan of a stage as shared/ledger/next.ts takes it (PlanStage), from the bundle's entities. The ledger's own
// tools read the same from a commit of koine (ledger/plan.ts, which this follows); the browser has the bundle.
// It is as old as the bundle: a record merged since is not in it until the next one.

import type { HistoryRecord, ProjectId } from '../../shared/model.ts';
import { closesStage, type PlanRecord, type PlanStage, type PlanTask } from '../../shared/ledger/next.ts';
import type { Atlas } from '../data/atlas.ts';

const cache = new WeakMap<Atlas, Map<string, PlanStage>>();

/** The plan of a stage, read once per bundle. */
export function planOf(atlas: Atlas, project: ProjectId, stage: string): PlanStage {
  let plans = cache.get(atlas);
  if (!plans) cache.set(atlas, (plans = new Map()));
  const key = `${project}/${stage}`;
  let plan = plans.get(key);
  if (!plan) plans.set(key, (plan = read(atlas, project, stage)));
  return plan;
}

function read(atlas: Atlas, project: ProjectId, stage: string): PlanStage {
  const tasks = atlas.ofKind('task').filter(t => t.version === `${project}@${stage}`).map((t): PlanTask => (t.work === 'CANCELLED'
    ? { id: t.id, deps: [], criteria: [], cancelled: true }
    : {
      id: t.id, ...(t.queue !== undefined ? { queue: t.queue } : {}), deps: t.deps, criteria: t.criteria.map(c => c.slice(c.lastIndexOf('#') + 1)),
      ...(t.reserved ? { reserved: true } : {}), budget: t.budget.raw,
    }));
  const own = atlas.ofKind('record').filter(r => r.fromFrontMatter && r.dir === project);
  return {
    project, stage, tasks,
    records: own.filter(r => r.task?.startsWith(`${project}/${stage}/`)).sort(merged).map(record),
    ...(own.some(r => passesGate(r, project, stage)) ? { closed: true } : {}),
  };
}

/** A record of the project that closes the stage (closesStage): its gate was passed. */
export const passesGate = (r: HistoryRecord, project: ProjectId, stage: string): boolean =>
  r.fromFrontMatter && r.dir === project && closesStage({ kind: r.recordKind, task: r.task, tag: r.tag, path: r.path ?? '' }, stage);

/** The order the records merged; of those one pull request added, the start record first, then by batch. */
export function merged(a: HistoryRecord, b: HistoryRecord): number {
  const start = (r: HistoryRecord) => (r.recordKind === 'start' ? 0 : 1);
  return Date.parse(a.addedAt ?? '') - Date.parse(b.addedAt ?? '') || (a.day ?? '').localeCompare(b.day ?? '')
    || start(a) - start(b) || (a.batch ?? 0) - (b.batch ?? 0) || (a.id < b.id ? -1 : 1);
}

function record(r: HistoryRecord): PlanRecord {
  return {
    path: r.path ?? r.id, kind: r.recordKind, task: r.task, checked: r.checked,
    ...(r.batch !== undefined ? { batch: r.batch } : {}),
    ...(r.batchPlan ? { batches: r.batchPlan } : {}),
    ...(r.reviewLimits ? { reviewLimits: r.reviewLimits } : {}),
    ...(r.budgetUsed !== undefined ? { budgetUsed: r.budgetUsed } : {}),
    ...(r.gateRunsUsed !== undefined ? { gateRunsUsed: r.gateRunsUsed } : {}),
    ...(r.unchecked !== undefined ? { unchecked: r.unchecked } : {}),
    ...(Object.keys(r.progress).length > 0 ? { progress: true } : {}),
  };
}
