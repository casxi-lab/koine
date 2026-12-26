// Bundle access. All data reads of the site go through here (and src/data/*): today they are
// same-origin fetches of `<BASE_URL>data/…`; an inlined bundle can replace `fetchJson` later.

import { useEffect, useSyncExternalStore } from 'react';
import type { Backlinks, Core, DocShard, Timeline } from '@shared/model';
import { DESKTOP } from '../lib/media';
import { injectTokens } from '../lib/tokens';
import { buildAtlas, type Atlas } from './atlas';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const DATA_BASE = `${BASE}data/`;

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
  return `${BASE}login?rd=${encodeURIComponent(here)}`;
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

/** `again`: a load after one that failed tries once more. */
export function createResource<T>(loader: () => Promise<T>, again = false): Resource<T> {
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
            if (again) promise = undefined;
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

/** The pages that docs/board.json is enough for (extractor/board-file.ts): the overview and the board. `path` without the site's base. */
export const isSmallPage = (path: string): boolean => ['', 'board'].includes(path.replace(/^\/|\/$/g, ''));

/**
 * Whether the site begins with little: docs/board.json for core.json, and the board's part of the ledger (./live.ts), 0.1 MB
 * for some 7. It does where a phone opens one of these pages as it is now. Whatever else is opened loads the whole
 * (loadWhole in ./live-site.ts), which then stays.
 */
export function beginsSmall({ location, matchMedia }: Pick<Window, 'location' | 'matchMedia'>, base: string): boolean {
  return location.pathname.startsWith(base) && isSmallPage(location.pathname.slice(base.length))
    && !new URLSearchParams(location.search).has('asof') && !matchMedia(DESKTOP).matches;
}
/** Asked once: a phone that is turned changes nothing. */
export const SMALL = typeof window !== 'undefined' && beginsSmall({ location: window.location, matchMedia: q => window.matchMedia(q) }, BASE);

export async function readAtlas(file: string): Promise<Atlas> {
  const core = await fetchJson<Core>(file);
  if (core.schema !== 1) throw new Error(`${DATA_BASE}${file}: schema ${String(core.schema)}`);
  const atlas = buildAtlas(core);
  // buildAtlas configured the projects from the bundle (shared/config.ts): their colour tokens again.
  if (typeof document !== 'undefined') injectTokens();
  return atlas;
}

/** core.json + indexes. */
export const wholeResource = createResource<Atlas>(() => readAtlas('core.json'), true);

/** `small` until `whole` is in, or `whole` where `small` cannot be had; an expired login is said, as it holds for both. */
export function smallFirst<T>(small: Resource<T>, whole: Resource<T>): Resource<T> {
  const lost = (error: unknown) => !(error instanceof SessionExpiredError);
  return {
    get() {
      const [s, w] = [small.get(), whole.get()];
      return w.status === 'ready' || (s.status === 'error' && lost(s.error)) ? w : s;
    },
    load: () => (whole.get().status === 'ready' ? whole.load() : small.load().catch((error: unknown) => {
      if (lost(error)) return whole.load();
      throw error;
    })),
    subscribe(cb) {
      const off = [small.subscribe(cb), whole.subscribe(cb)];
      return () => off.forEach(f => f());
    },
  };
}

/** What the site knows of the bundle: the app shell waits for this one. */
export const atlasResource: Resource<Atlas> = SMALL ? smallFirst(createResource(() => readAtlas('docs/board.json')), wholeResource) : wholeResource;
export const timelineResource = createResource<Timeline>(() => fetchJson<Timeline>('timeline.json'));
export const backlinksResource = createResource<Backlinks>(() => fetchJson<Backlinks>('backlinks.json'));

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
