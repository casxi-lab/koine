// Bundle access. All data reads of the site go through here (and src/data/*): today they are
// same-origin fetches of `<BASE_URL>data/…`; an inlined bundle can replace `fetchJson` later.

import { useEffect, useSyncExternalStore } from 'react';
import type { Backlinks, Core, DocShard, SearchDoc, Timeline } from '@shared/model';
import { buildAtlas, type Atlas } from './atlas';

export const DATA_BASE = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}data/`;

/** The bundle file is absent (404, or the dev server answered with its HTML fallback). */
export class BundleMissingError extends Error {
  readonly url: string;
  constructor(url: string, detail: string) {
    super(`${url}: ${detail}`);
    this.name = 'BundleMissingError';
    this.url = url;
  }
}

export async function fetchJson<T>(file: string): Promise<T> {
  const url = DATA_BASE + file;
  let res: Response;
  try {
    res = await fetch(url, { headers: { accept: 'application/json' } });
  } catch (e) {
    throw new Error(`${url}: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (res.status === 404) throw new BundleMissingError(url, 'HTTP 404');
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new BundleMissingError(url, 'not JSON (HTML fallback)');
  try {
    return JSON.parse(text) as T;
  } catch (e) {
    throw new Error(`${url}: invalid JSON (${e instanceof Error ? e.message : String(e)})`);
  }
}

// ---------------------------------------------------------------------------------------------
// Lazily loaded resources with a tiny external store (usable from hooks and plain code).

export type ResourceState<T> =
  | { status: 'idle' | 'loading'; value?: undefined; error?: undefined }
  | { status: 'ready'; value: T; error?: undefined }
  | { status: 'error'; value?: undefined; error: Error };

export interface Resource<T> {
  get(): ResourceState<T>;
  load(): Promise<T>;
  subscribe(cb: () => void): () => void;
}

export function createResource<T>(loader: () => Promise<T>): Resource<T> {
  let state: ResourceState<T> = { status: 'idle' };
  let promise: Promise<T> | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(l => l());
  return {
    get: () => state,
    load() {
      if (!promise) {
        state = { status: 'loading' };
        promise = loader().then(
          value => {
            state = { status: 'ready', value };
            emit();
            return value;
          },
          (error: unknown) => {
            state = { status: 'error', error: error instanceof Error ? error : new Error(String(error)) };
            emit();
            throw error;
          },
        );
        promise.catch(() => {});
        emit();
      }
      return promise;
    },
    subscribe(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}

/** Subscribe to a resource and start loading it on first use ('idle' reads as loading). */
export function useResource<T>(r: Resource<T>): ResourceState<T> {
  const state = useSyncExternalStore(r.subscribe, r.get, r.get);
  useEffect(() => {
    if (r.get().status === 'idle') void r.load().catch(() => {});
  }, [r]);
  return state;
}

// ---------------------------------------------------------------------------------------------
// The bundle's files.

/** core.json + indexes. The app shell waits for this one. */
export const atlasResource = createResource<Atlas>(async () => buildAtlas(await fetchJson<Core>('core.json')));
export const timelineResource = createResource<Timeline>(() => fetchJson<Timeline>('timeline.json'));
export const backlinksResource = createResource<Backlinks>(() => fetchJson<Backlinks>('backlinks.json'));
export const searchResource = createResource<SearchDoc[]>(() => fetchJson<SearchDoc[]>('search.json'));

const shards = new Map<string, Resource<DocShard>>();

/** Document text shard by file name (with or without ".json"). */
export function shardResource(shard: string): Resource<DocShard> {
  const file = shard.endsWith('.json') ? shard : `${shard}.json`;
  let r = shards.get(file);
  if (!r) {
    r = createResource(() => fetchJson<DocShard>(`docs/${file}`));
    shards.set(file, r);
  }
  return r;
}
