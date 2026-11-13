// ADRs and owner decisions related to an ADR, a task, or a group of tasks (a milestone or a
// version). Pure functions over the atlas (the latest one, or the as-of atlas of src/views/atlasAt):
// the bundle already holds every link (Task.adrs / adrLinks, ADR.delivers and `delivers` edges,
// ADR.concludes and `concludes` edges, OwnerDecision.tasks and decidedBy); the pages only gather
// them from both ends, so an ADR page lists the owner decisions whose register names it, and a
// task, milestone or version page lists the ADRs and owner decisions of its tasks.
//
// No runtime path-alias imports: tests/site loads this module directly.

import type { Adr, Day, EntityId, OwnerDecision, Task } from '@shared/model';
import type { Atlas } from '@/data';

/** How an owner decision is tied to an ADR it was concluded by. */
export type ConcludeVia =
  | 'concludes'    // the ADR's own text concludes it (Adr.concludes, `concludes` edge)
  | 'decided-by';  // the owner-decision register names the ADR as what decided it (OwnerDecision.decidedBy)

export interface ConcludedOd {
  od: OwnerDecision;
  via: ConcludeVia[];
}

const odNumber = (a: OwnerDecision, b: OwnerDecision) =>
  a.project.localeCompare(b.project) || a.number.localeCompare(b.number, 'en', { numeric: true });

/** Owner decisions an ADR concludes: from the ADR's side and from the register's side. */
export function concludedOwnerDecisions(atlas: Atlas, adr: Adr): ConcludedOd[] {
  const m = new Map<EntityId, ConcludedOd>();
  const add = (id: EntityId, via: ConcludeVia) => {
    const od = atlas.getAs(id, 'owner-decision');
    if (!od) return;
    const r = m.get(id) ?? m.set(id, { od, via: [] }).get(id)!;
    if (!r.via.includes(via)) r.via.push(via);
  };
  for (const id of adr.concludes ?? []) add(id, 'concludes');
  for (const e of atlas.edgesFrom.get(adr.id) ?? []) if (e.kind === 'concludes') add(e.to, 'concludes');
  for (const od of atlas.ofKind('owner-decision')) if (od.decidedBy?.includes(adr.id)) add(od.id, 'decided-by');
  return [...m.values()].sort((a, b) => odNumber(a.od, b.od));
}

// ------------------------------------------------------------------------------------------------
// ADRs of tasks

export type AdrVia =
  | 'task'        // a task's records introduce or decide it (Task.adrs)
  | 'record'      // one of the group's own records introduces or decides it (milestone records)
  | 'delivers'    // its 交付 names criteria of the tasks
  | 'authority';  // its 状态 bullet names the plan or status page as authoritative ("以 [X] 为准")

export interface RelatedAdr {
  adr: Adr;
  via: AdrVia[];
  /** Tasks (of the group) the ADR belongs to, in plan order. */
  tasks: EntityId[];
}

export interface RelatedOptions {
  /** Documents (plan, status page) whose naming in an ADR's 状态 bullet ties it to the group. */
  docPaths?: string[];
  /** Records of the group itself (Milestone.records): the ADRs they introduce or decide. */
  records?: EntityId[];
  /** Leave out ADRs added after this day. */
  asOf?: Day;
}

const adrExisted = (a: Adr, asOf: Day | undefined) => !asOf || (a.created?.t ? a.created.t.slice(0, 10) <= asOf : !a.day || a.day <= asOf);

/** ADRs of a group of tasks (and, with docPaths, ADRs that defer to the group's documents), newest first. */
export function relatedAdrs(atlas: Atlas, taskIds: EntityId[], o: RelatedOptions = {}): RelatedAdr[] {
  const m = new Map<EntityId, RelatedAdr>();
  const order = new Map(taskIds.map((t, i) => [t, i]));
  const add = (id: EntityId, via: AdrVia, task?: EntityId) => {
    const adr = atlas.getAs(id, 'adr');
    if (!adr || adr.status === 'redirect' || !adrExisted(adr, o.asOf)) return;
    const r = m.get(id) ?? m.set(id, { adr, via: [], tasks: [] }).get(id)!;
    if (!r.via.includes(via)) r.via.push(via);
    if (task && !r.tasks.includes(task)) r.tasks.push(task);
  };
  for (const tid of taskIds) {
    const t = atlas.getAs(tid, 'task');
    if (!t) continue;
    for (const a of t.adrs) add(a, 'task', tid);
    for (const l of t.adrLinks ?? []) add(l.adr, l.via.includes('delivers') && l.via.length === 1 ? 'delivers' : 'task', tid);
    for (const cid of t.criteria) for (const e of atlas.edgesTo.get(cid) ?? []) if (e.kind === 'delivers') add(e.from, 'delivers', tid);
  }
  for (const r of o.records ?? []) for (const a of atlas.getAs(r, 'record')?.adrs ?? []) add(a, 'record');
  const crit = new Map<EntityId, EntityId>();
  for (const tid of taskIds) for (const c of atlas.getAs(tid, 'task')?.criteria ?? []) crit.set(c, tid);
  const paths = new Set(o.docPaths ?? []);
  for (const adr of atlas.ofKind('adr')) {
    for (const c of adr.delivers ?? []) if (crit.has(c)) add(adr.id, 'delivers', crit.get(c));
    if (paths.size && adr.authorities?.some(x => paths.has(x.path))) add(adr.id, 'authority');
  }
  for (const r of m.values()) r.tasks.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return [...m.values()].sort((a, b) => b.adr.number - a.adr.number);
}

// ------------------------------------------------------------------------------------------------
// Owner decisions of tasks

export type OdVia =
  | 'task'      // the register's 涉及 cell names one of the tasks (OwnerDecision.tasks)
  | 'record'    // decided by one of the tasks' records (OwnerDecision.decidedBy)
  | 'adr'       // decided or concluded by one of the related ADRs
  | 'register'; // registered on the group's status page

export interface RelatedOd {
  od: OwnerDecision;
  via: OdVia[];
  /** Tasks (of the group) the owner decision names or was decided by. */
  tasks: EntityId[];
}

export interface RelatedOdOptions {
  /** ADRs already related to the group (relatedAdrs): owner decisions they conclude are included. */
  adrs?: EntityId[];
  /** Status pages of the group: owner decisions registered there are included. */
  statusPaths?: string[];
  /** Records of the group itself (Milestone.records): owner decisions they decided are included. */
  records?: EntityId[];
}

/** Owner decisions of a group of tasks: open first, then decided; by number within each. */
export function relatedOwnerDecisions(atlas: Atlas, taskIds: EntityId[], o: RelatedOdOptions = {}): RelatedOd[] {
  const tasks = new Set(taskIds);
  const recordTask = new Map<EntityId, EntityId>();
  for (const tid of taskIds) for (const r of atlas.getAs(tid, 'task')?.records ?? []) if (!recordTask.has(r)) recordTask.set(r, tid);
  const ownRecords = new Set(o.records ?? []);
  const adrs = new Set(o.adrs ?? []);
  const concluding = new Map<EntityId, Set<EntityId>>();
  for (const a of adrs) {
    const adr = atlas.getAs(a, 'adr');
    if (!adr) continue;
    for (const c of concludedOwnerDecisions(atlas, adr)) (concluding.get(c.od.id) ?? concluding.set(c.od.id, new Set()).get(c.od.id)!).add(a);
  }
  const statusPaths = new Set(o.statusPaths ?? []);
  const out: RelatedOd[] = [];
  for (const od of atlas.ofKind('owner-decision')) {
    const via: OdVia[] = [];
    const own: EntityId[] = [];
    const named = od.tasks.filter(t => tasks.has(t));
    if (named.length) {
      via.push('task');
      own.push(...named);
    }
    const byRecord = (od.decidedBy ?? []).filter(id => recordTask.has(id));
    if (byRecord.length || (od.decidedBy ?? []).some(id => ownRecords.has(id))) {
      via.push('record');
      for (const r of byRecord) if (!own.includes(recordTask.get(r)!)) own.push(recordTask.get(r)!);
    }
    if (concluding.has(od.id) || (od.decidedBy ?? []).some(id => adrs.has(id))) via.push('adr');
    if (od.src && statusPaths.has(od.src.path)) via.push('register');
    if (via.length) out.push({ od, via, tasks: own });
  }
  const rank = (r: RelatedOd) => (r.od.state === 'open' ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b) || odNumber(a.od, b.od));
}

/** Owner decisions concerning one task (named in 涉及, decided by its records or its ADRs). */
export function taskOwnerDecisions(atlas: Atlas, task: Task): RelatedOd[] {
  return relatedOwnerDecisions(atlas, [task.id], { adrs: task.adrs });
}
