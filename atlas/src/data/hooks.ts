// React hooks over the bundle. Components under <DataGate> can rely on useAtlas() being ready.

import { useMemo } from 'react';
import type { Backlinks, Doc, DocShard, Edge, Entity, EntityId, SearchDoc, Timeline } from '@shared/model';
import type { Atlas } from './atlas';
import {
  atlasResource, backlinksResource, searchResource, shardResource, timelineResource, useResource,
  type Resource, type ResourceState,
} from './bundle';
import { resolveDoc } from './docs';

/** Loading state of core.json (for the data gate and error screens). */
export function useAtlasState(): ResourceState<Atlas> {
  return useResource(atlasResource);
}

/** The loaded atlas. Only call below <DataGate> (it renders children once core.json is ready). */
export function useAtlas(): Atlas {
  const s = useResource(atlasResource);
  if (s.status !== 'ready') throw new Error('useAtlas() used before the bundle loaded (render it under <DataGate>)');
  return s.value;
}

export function useEntity(id: EntityId | undefined): Entity | undefined {
  const atlas = useAtlas();
  return atlas.get(id);
}

export function useEdges(id: EntityId | undefined): { out: Edge[]; in: Edge[] } {
  const atlas = useAtlas();
  return useMemo(
    () => ({ out: (id && atlas.edgesFrom.get(id)) || [], in: (id && atlas.edgesTo.get(id)) || [] }),
    [atlas, id],
  );
}

export function useChildren(id: EntityId | undefined): Entity[] {
  const atlas = useAtlas();
  return useMemo(
    () => (id ? (atlas.childrenOf.get(id) ?? []).map(c => atlas.get(c)).filter((e): e is Entity => !!e) : []),
    [atlas, id],
  );
}

export interface Loadable<T> {
  status: 'loading' | 'ready' | 'error';
  value: T;
  error?: Error;
}

function loadable<T, U>(s: ResourceState<T>, pick: (v: T) => U, empty: U): Loadable<U> {
  if (s.status === 'ready') return { status: 'ready', value: pick(s.value) };
  if (s.status === 'error') return { status: 'error', value: empty, error: s.error };
  return { status: 'loading', value: empty };
}

const NO_BACKLINKS: Backlinks[string] = [];

/** Documents and entities that mention `id` (from backlinks.json, loaded on first use). */
export function useBacklinks(id: EntityId | undefined): Loadable<Backlinks[string]> {
  const s = useResource(backlinksResource);
  return useMemo(() => loadable(s, b => (id && b[id]) || NO_BACKLINKS, NO_BACKLINKS), [s, id]);
}

const EMPTY_TIMELINE: Timeline = { commits: [], events: [], burnup: {} };

export function useTimeline(): Loadable<Timeline> {
  const s = useResource(timelineResource);
  return useMemo(() => loadable(s, t => t, EMPTY_TIMELINE), [s]);
}

const NO_DOCS: SearchDoc[] = [];

export function useSearchDocs(): Loadable<SearchDoc[]> {
  const s = useResource(searchResource);
  return useMemo(() => loadable(s, d => d, NO_DOCS), [s]);
}

/**
 * Text of the document behind `id` (a doc id, an entity with a source document, or a path).
 * `value` is undefined while loading, or when the entity has no document.
 */
export function useDocText(id: EntityId | undefined): Loadable<string | undefined> & { doc?: Doc } {
  const atlas = useAtlas();
  const doc = id ? resolveDoc(atlas, id) : undefined;
  const shard = useResource(doc ? shardResource(doc.contentShard) : NO_SHARD);
  return useMemo(() => {
    if (!doc) return { status: 'ready', value: undefined };
    return { ...loadable(shard, s => s[doc.id], undefined), doc };
  }, [doc, shard]);
}

// A resource that never loads, so useDocText can call useResource unconditionally. The snapshot
// is one constant object (useSyncExternalStore requires a stable snapshot).
const NO_SHARD_STATE: ResourceState<DocShard> = { status: 'ready', value: {} };
const NO_SHARD: Resource<DocShard> = {
  get: () => NO_SHARD_STATE,
  load: () => Promise.resolve({}),
  subscribe: () => () => {},
};
