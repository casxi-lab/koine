// Bundle access. All data reads of the site go through here (and src/data/*): today they are
// same-origin fetches of `<BASE_URL>data/…`; an inlined bundle can replace `fetchJson` later.

import { useEffect, useSyncExternalStore } from 'react';
import type { Backlinks, Core, DocShard, SearchDoc, Timeline } from '@shared/model';
import { injectTokens } from '../lib/tokens';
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

/**
 * The login in front of the site (the authentik outpost on the homelab service) has expired: the
 * data request was redirected to the login page or refused. The site's own login page (`/login`,
 * outside the outpost's login) leads through it and back to this page.
 */
export class SessionExpiredError extends Error {
  readonly url: string;
  /** True when this error already sent the page to the login page. */
  readonly reloading: boolean;
  constructor(url: string, detail: string, reloading: boolean) {
    super(`${url}: ${detail}`);
    this.name = 'SessionExpiredError';
    this.url = url;
    this.reloading = reloading;
  }
}

const REAUTH_KEY = 'atlas:reauth-at';
const REAUTH_WINDOW_MS = 60_000;

/**
 * The site's login page for the current page. It never redirects by itself: a home-screen web app
 * on iOS shows a blank page when its start is redirected to the identity provider's origin, so the
 * page checks the session and offers the login (public/login.html).
 */
export function loginHref(): string {
  const here = window.location.pathname + window.location.search + window.location.hash;
  return `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}login?rd=${encodeURIComponent(here)}`;
}

/** Go to the login page once; a second expiry within a minute is shown instead. */
function goToLogin(): boolean {
  let last = 0;
  try {
    last = Number(window.sessionStorage.getItem(REAUTH_KEY) ?? 0);
  } catch {
    return false; // No session storage: never risk a reload loop.
  }
  if (Date.now() - last < REAUTH_WINDOW_MS) return false;
  try {
    window.sessionStorage.setItem(REAUTH_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.assign(loginHref());
  return true;
}

export async function fetchJson<T>(file: string): Promise<T> {
  const url = DATA_BASE + file;
  let res: Response;
  try {
    // 'manual' keeps a login redirect visible (an opaque redirect) instead of following it to the
    // login page, which would come back as HTML or a cross-origin network error.
    res = await fetch(url, { headers: { accept: 'application/json' }, redirect: 'manual' });
  } catch (e) {
    throw new Error(`${url}: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) {
    const detail = res.type === 'opaqueredirect' ? 'redirected to the login' : `HTTP ${res.status}`;
    throw new SessionExpiredError(url, detail, goToLogin());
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
export const atlasResource = createResource<Atlas>(async () => {
  const atlas = buildAtlas(await fetchJson<Core>('core.json'));
  // buildAtlas configured the projects from the bundle (shared/config.ts): their colour tokens again.
  if (typeof document !== 'undefined') injectTokens();
  return atlas;
});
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
