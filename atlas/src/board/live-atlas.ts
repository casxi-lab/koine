// The bundle with the ledger's work states laid over it: the tasks of the switched projects read their `work` and
// `result` from the projection, and the counts of their versions and checkpoints follow. For the project cards, whose
// figures would else be older than the rows under them. Everything else, a milestone's counts among it, is the bundle's
// (src/views/atlasAt.ts does the same for a past day). A task whose start is pending counts as PLANNED, as the ledger
// has it, also while its batch is under way (a single record; `inProgress` in ./steps.ts): the counts may say fewer in
// progress than there are rows. Kept per projection.

import type { Checkpoint, Entity, EntityId, EntityKind, Result, StatusCounts, Task, Version, Work } from '../../shared/model.ts';
import type { Atlas, EntityOfKind } from '../data/atlas.ts';
import { stagesOf, type BoardLive } from './steps.ts';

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
    const work = (shown.get(t.id) ?? tasks[t.id].work) as Work;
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

  const byId = new Map([...atlas.byId, ...changed]);
  const kinds: EntityKind[] = ['task', 'version', 'checkpoint'];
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
