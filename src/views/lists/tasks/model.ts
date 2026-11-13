// Task list model: one row per task with the derived values the table shows, sorts and filters
// by (as-of aware work state, ticked criteria, linked findings, unmet dependencies, plan order).

import { PROJECTS, WORK_STYLE } from '@shared/config';
import type { Day, Finding, Result, Task, Work } from '@shared/model';
import type { Atlas } from '@/data';
import { statusAt } from '@/data/asof';
import { mdToPlain } from '@/lib/format';
import { FINDING_UNSETTLED } from '../bits';

export interface TaskRow {
  id: string;
  t: Task;
  work: Work;
  result: Result;
  /** The row existed on the plan at the as-of point (always true without as-of). */
  exists: boolean;
  /** Work/result differ from the current state (as-of only). */
  differs: boolean;
  order: number;
  crit: { done: number; total: number };
  findings: string[];
  openFindings: number;
  /** 验收依赖 not complete yet (empty for finished tasks). */
  unmetDeps: string[];
  /** BLOCKED or waiting on dependencies. */
  blocked: boolean;
  hay: string;
}

export const WORK_ORDER: Work[] = ['IN PROGRESS', 'BLOCKED', 'PLANNED', 'COMPLETE', 'CANCELLED'];
export const workRank = (w: Work) => WORK_ORDER.indexOf(w);

/** Plan order: project lane → version → milestone → task row. */
export function planOrder(atlas: Atlas): Map<string, number> {
  const order = new Map<string, number>();
  let n = 0;
  for (const ps of PROJECTS) {
    const p = atlas.getAs(ps.id, 'project');
    if (!p) continue;
    for (const vid of p.versions) {
      const v = atlas.getAs(vid, 'version');
      if (!v) continue;
      for (const mid of v.milestones) {
        const m = atlas.getAs(mid, 'milestone');
        if (!m) continue;
        for (const tid of m.tasks) if (!order.has(tid)) order.set(tid, n++);
      }
    }
  }
  for (const t of atlas.ofKind('task')) if (!order.has(t.id)) order.set(t.id, n++);
  return order;
}

/** Findings linked to each task: registered by it, attributed to it as source, or owned by it. */
export function findingsByTask(atlas: Atlas): Map<string, Finding[]> {
  const m = new Map<string, Map<string, Finding>>();
  const add = (task: string | undefined, f: Finding) => {
    if (!task) return;
    let s = m.get(task);
    if (!s) m.set(task, (s = new Map()));
    s.set(f.id, f);
  };
  for (const f of atlas.ofKind('finding')) {
    add(f.sourceTask, f);
    for (const t of f.ownerTasks) add(t, f);
  }
  for (const t of atlas.ofKind('task')) {
    for (const fid of t.findings) {
      const f = atlas.getAs(fid, 'finding');
      if (f) add(t.id, f);
    }
  }
  return new Map([...m].map(([k, v]) => [k, [...v.values()]]));
}

export function buildTaskRows(atlas: Atlas, asOf: Day | undefined): TaskRow[] {
  const order = planOrder(atlas);
  const fByTask = findingsByTask(atlas);
  const workOfId = (id: string): Work | undefined => {
    const d = atlas.getAs(id, 'task');
    if (!d) return undefined;
    return asOf ? statusAt(d, asOf)?.work : d.work;
  };
  const rows: TaskRow[] = [];
  for (const t of atlas.ofKind('task')) {
    let work = t.work;
    let result = t.result;
    let exists = true;
    let differs = false;
    if (asOf) {
      const s = statusAt(t, asOf);
      exists = !!s?.exists;
      if (s?.work) work = s.work;
      if (s?.result) result = s.result;
      differs = !!s?.differs;
    }
    let done = 0;
    for (const cid of t.criteria) {
      const c = atlas.getAs(cid, 'criterion');
      if (c?.checked && (!asOf || !c.checked.day || c.checked.day <= asOf)) done++;
    }
    const fs = fByTask.get(t.id) ?? [];
    const openFindings = fs.filter(f => f.present && FINDING_UNSETTLED.has(f.state) && f.state !== 'deferred').length;
    const settled = work === 'COMPLETE' || work === 'CANCELLED';
    const unmetDeps = settled ? [] : t.deps.filter(d => {
      const w = workOfId(d);
      return w !== undefined && w !== 'COMPLETE';
    });
    rows.push({
      id: t.id,
      t,
      work,
      result,
      exists,
      differs,
      order: order.get(t.id) ?? 1e6,
      crit: { done, total: t.criteria.length },
      findings: fs.map(f => f.id),
      openFindings,
      unmetDeps,
      blocked: work === 'BLOCKED' || unmetDeps.length > 0,
      hay: `${t.id} ${t.title} ${mdToPlain(t.deliverable)} ${t.queueLabel ? mdToPlain(t.queueLabel) : ''}`.toLowerCase(),
    });
  }
  return rows;
}

export type TaskSortKey = 'plan' | 'id' | 'title' | 'work' | 'result' | 'queue' | 'checkpoint' | 'criteria' | 'prs' | 'findings' | 'started' | 'closed' | 'project' | 'active';
export const TASK_SORT_KEYS: TaskSortKey[] = ['plan', 'id', 'title', 'work', 'result', 'queue', 'checkpoint', 'criteria', 'prs', 'findings', 'started', 'closed', 'project', 'active'];

export const TASK_SORT_LABEL: Record<TaskSortKey, string> = {
  plan: '计划顺序',
  id: '编号',
  title: '标题',
  work: '工作状态',
  result: '验证结果',
  queue: '队列位次',
  checkpoint: '检查点',
  criteria: '判据进度',
  prs: 'PR 数',
  findings: '发现数',
  started: '开工日期',
  closed: '关闭日期',
  project: '项目',
  active: '活动位',
};

const RESULT_RANK: Record<Result, number> = { FAILED: 0, 'NOT RUN': 1, PASS: 2, QUALIFIED: 3 };

export function compareTasks(key: TaskSortKey, checkpointOrder: Map<string, number>): (a: TaskRow, b: TaskRow) => number {
  const plan = (a: TaskRow, b: TaskRow) => a.order - b.order;
  const missingLast = (x: number | undefined, y: number | undefined) =>
    x === undefined && y === undefined ? 0 : x === undefined ? 1 : y === undefined ? -1 : x - y;
  const str = (x: string | undefined, y: string | undefined) => (!x && !y ? 0 : !x ? 1 : !y ? -1 : x.localeCompare(y));
  switch (key) {
    case 'plan': return plan;
    case 'id': return (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
    case 'title': return (a, b) => a.t.title.localeCompare(b.t.title, 'zh-CN') || plan(a, b);
    case 'work': return (a, b) => workRank(a.work) - workRank(b.work) || plan(a, b);
    case 'result': return (a, b) => RESULT_RANK[a.result] - RESULT_RANK[b.result] || plan(a, b);
    case 'queue': return (a, b) => missingLast(a.t.queue, b.t.queue) || plan(a, b);
    case 'checkpoint': return (a, b) => missingLast(a.t.checkpoint ? checkpointOrder.get(a.t.checkpoint) : undefined, b.t.checkpoint ? checkpointOrder.get(b.t.checkpoint) : undefined) || plan(a, b);
    case 'criteria': return (a, b) => frac(a) - frac(b) || a.crit.total - b.crit.total || plan(a, b);
    case 'prs': return (a, b) => a.t.prs.length - b.t.prs.length || plan(a, b);
    case 'findings': return (a, b) => a.openFindings - b.openFindings || a.findings.length - b.findings.length || plan(a, b);
    case 'started': return (a, b) => str(a.t.started, b.t.started) || plan(a, b);
    case 'closed': return (a, b) => str(a.t.closed, b.t.closed) || plan(a, b);
    case 'project': return plan;
    case 'active': return (a, b) => Number(!!b.t.active) - Number(!!a.t.active) || plan(a, b);
  }
}

const frac = (r: TaskRow) => (r.crit.total ? r.crit.done / r.crit.total : -1);

/** Checkpoint order: version plan order, then checkpoint order within the version. */
export function checkpointOrder(atlas: Atlas): Map<string, number> {
  const m = new Map<string, number>();
  let n = 0;
  for (const ps of PROJECTS) {
    const p = atlas.getAs(ps.id, 'project');
    for (const vid of p?.versions ?? []) {
      const v = atlas.getAs(vid, 'version');
      for (const c of v?.checkpoints ?? []) m.set(c, n++);
    }
  }
  return m;
}

export type TaskGroup = 'none' | 'version' | 'milestone' | 'work' | 'checkpoint';
export const TASK_GROUPS: TaskGroup[] = ['none', 'version', 'milestone', 'work', 'checkpoint'];
export const TASK_GROUP_LABEL: Record<TaskGroup, string> = {
  none: '不分组',
  version: '版本',
  milestone: '里程碑',
  work: '工作状态',
  checkpoint: '检查点',
};

export const workLabel = (w: Work) => WORK_STYLE[w]?.label ?? w;
