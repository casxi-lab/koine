// The bundle with the ledger's work states laid over it: the tasks of the switched projects read their `work` and
// `result` from the projection, and what follows from them does too: the counts of their versions, milestones and
// checkpoints, and a milestone's own `work` and `result` (metadata.md, “状态行”). For the figures of the cards and the
// pages, which would else be older than the rows beside them. Everything else is the bundle's (src/views/atlasAt.ts does
// the same for a past day). One difference from the ledger: a task whose batch is under way while its start is pending (a
// single record; `inProgress` in ./steps.ts), which the ledger has as PLANNED, is in progress here, as its row says.
// Kept per projection.

import type { Checkpoint, Entity, EntityId, EntityKind, Milestone, Result, StatusCounts, Task, Version, Work } from '../../shared/model.ts';
import type { Atlas, EntityOfKind } from '../data/atlas.ts';
import { inProgress, stagesOf, type BoardLive } from './steps.ts';

const cache = new WeakMap<object, { atlas: Atlas; at: Atlas }>();

/** The atlas as the ledger has it now; the same one without a projection. */
export function liveAtlas(atlas: Atlas, live: BoardLive): Atlas {
  if (!live.projection || !live.spec) return atlas;
  const held = cache.get(live.projection);
  if (held?.atlas === atlas) return held.at;
  const at = lay(atlas, live);
  cache.set(live.projection, { atlas, at });
  return at;
}

function lay(atlas: Atlas, live: BoardLive): Atlas {
  const tasks = live.projection!.groups.main.tasks;
  // The state T56 writes: with the wait it shows, which says BLOCKED for a started task outside the active slots.
  const shown = new Map(stagesOf(atlas, live).flatMap(s => [...s.next.tasks].map(([id, n]) => [id, n.slot.work] as const)));
  const switched = new Set((atlas.core.ledger?.switched ?? []).map(s => s.project));
  const changed = new Map<EntityId, Entity>();
  for (const t of atlas.ofKind('task')) {
    if (!switched.has(t.project) || !Object.hasOwn(tasks, t.id) || t.work === 'CANCELLED') continue;
    const told = (shown.get(t.id) ?? tasks[t.id].work) as Work;
    const work = told === 'PLANNED' && inProgress(tasks[t.id]) ? 'IN PROGRESS' : told;
    const result = tasks[t.id].result as Result;
    if (work !== t.work || result !== t.result) changed.set(t.id, { ...t, work, result });
  }
  const now = (id: EntityId) => (changed.get(id) ?? atlas.byId.get(id)) as Task | undefined;
  const count = (ids: EntityId[]): StatusCounts => {
    const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
    for (const id of ids) {
      const work = now(id)?.work;
      if (!work || work === 'CANCELLED') continue;
      c.total++;
      if (work === 'COMPLETE') c.complete++;
      else if (work === 'IN PROGRESS') c.inProgress++;
      else if (work === 'BLOCKED') c.blocked++;
      else c.planned++;
    }
    return c;
  };
  const versions = new Map<EntityId, EntityId[]>();
  for (const t of atlas.ofKind('task')) if (switched.has(t.project)) versions.set(t.version, [...(versions.get(t.version) ?? []), t.id]);
  for (const [id, ids] of versions) {
    const v = atlas.getAs(id, 'version');
    if (v?.counts) changed.set(id, { ...v, counts: count(ids) } satisfies Version);
  }
  for (const c of atlas.ofKind('checkpoint')) {
    if (c.counts && switched.has(c.project)) changed.set(c.id, { ...c, counts: count(c.tasks) } satisfies Checkpoint);
  }
  for (const m of atlas.ofKind('milestone')) {
    // One of a stage the ledger does not have keeps what its status page said.
    if (!switched.has(m.project) || !m.tasks.some(id => Object.hasOwn(tasks, id))) continue;
    const counts = count(m.tasks);
    if (counts.total > 0) changed.set(m.id, { ...m, counts, ...stateOf(counts, m.tasks.flatMap(id => now(id) ?? [])) } satisfies Milestone);
  }

  const byId = new Map([...atlas.byId, ...changed]);
  const kinds: EntityKind[] = ['task', 'version', 'milestone', 'checkpoint'];
  const byKind = new Map([...atlas.byKind].map(([k, list]) => [k, kinds.includes(k) ? list.map(e => byId.get(e.id) ?? e) : list]));
  const get = (id: EntityId | undefined) => (id ? byId.get(id) ?? atlas.docs.get(id) : undefined);
  return {
    ...atlas, byId, byKind, get,
    getAs<K extends EntityKind>(id: EntityId | undefined, kind: K) {
      const e = get(id);
      return e && e.kind === kind ? (e as EntityOfKind<K>) : undefined;
    },
    ofKind<K extends EntityKind>(kind: K) {
      return (byKind.get(kind) ?? []) as EntityOfKind<K>[];
    },
  };
}

/** The state of a milestone from its tasks'; those cancelled do not count. */
function stateOf(c: StatusCounts, tasks: Task[]): Pick<Milestone, 'work' | 'result'> {
  if (c.complete < c.total) return { work: c.planned === c.total ? 'PLANNED' : 'IN PROGRESS', result: 'NOT RUN' };
  const has = (r: Result) => tasks.some(t => t.work === 'COMPLETE' && t.result === r);
  return { work: 'COMPLETE', result: has('FAILED') ? 'FAILED' : has('QUALIFIED') ? 'QUALIFIED' : 'PASS' };
}
