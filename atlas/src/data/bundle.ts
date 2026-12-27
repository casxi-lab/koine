// Bundle access. All data reads of the site go through here (and src/data/*): same-origin fetches of `<BASE_URL>data/…`
// (./read.ts). What a page holds of the bundle stays at what the server has, while it is open (./update.ts).

import { useEffect, useSyncExternalStore } from 'react';
import type { Backlinks, Core, DocShard, Timeline } from '@shared/model';
import { DESKTOP } from '../lib/media';
import { injectTokens } from '../lib/tokens';
import { buildAtlas, type Atlas } from './atlas';
import { timer } from './live';
import type { Content } from './patch';
import type { Read } from './read';
import { createUpdate } from './update';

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

/** The server no longer has the data that the page shows, of which it needs one more file. */
export class BundleGoneError extends Error {
  constructor(url: string, detail: string) {
    super(`${url}: ${detail}`);
    this.name = 'BundleGoneError';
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

/** The error for a file that somebody waits for and that cannot be had; an expired login leads to the login page. */
function lost(file: string, { kind, why }: Exclude<Read, { kind: 'content' }>, named: boolean): Error {
  const url = DATA_BASE + file;
  if (kind === 'expired') return new SessionExpiredError(url, why, goToLogin());
  if (kind === 'missing') return named ? new BundleGoneError(url, why) : new BundleMissingError(url, why);
  return new Error(`${url}: ${why}`);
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

/** A file that the page has asked for. */
interface Part {
  /** What the page holds of it. */
  content?: Content;
  /** What is drawn of a content; throws when nothing can be. */
  valueOf(raw: unknown): unknown;
  /** Hold a content, and the value made of it, in the place of the last; the call that is returned tells those who draw it. */
  put(content: Content, value: unknown): () => void;
  /** After a load that failed: as if nobody had asked for it yet, but for those who still want it, for whom it is loaded. */
  retry(): void;
}
const parts = new Map<string, Part>();
const WHOLE = 'core.json', LITTLE = 'docs/board.json';

/** The files asked for; not the little a phone began with once the whole is there, which nobody sees any more. */
const used = () => [...parts].filter(([file]) => !(file === LITTLE && parts.get(WHOLE)?.content));
/** The files the page holds. */
const held = () => new Map(used().flatMap(([file, { content }]) => (content ? [[file, content] as const] : [])));

/** The site's bundle as it changes on the server. */
export const update = createUpdate({
  fetch: (url, init) => fetch(url, init),
  base: DATA_BASE,
  held,
  made: () => atlasResource.get().value?.core.generatedAt,
  show(contents, files) {
    const now = held();
    if (!files.has(now.has(WHOLE) ? WHOLE : LITTLE)) throw new Error('the bundle has not what the page shows');
    // First every value, which may fail; then all of them in one step, so that nobody finds some new and some old.
    const next = [...contents].filter(([file]) => now.has(file)).map(([file, content]) => {
      const part = parts.get(file)!;
      return { part, content, value: part.valueOf(content.value) };
    });
    const tell = next.map(({ part, content, value }) => part.put(content, value));
    return () => {
      tell.forEach(t => t());
      for (const [, part] of used()) part.retry();
    };
  },
  lost,
  wait: timer,
  now: () => performance.now(),
});

/** The resource of a file of the bundle. `again`: a load after one that failed tries once more. */
export function bundleFile<T>(file: string, valueOf: (raw: unknown) => T, again = false): Resource<T> {
  let state: ResourceState<T> = { status: 'idle' };
  let promise: Promise<T> | undefined;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(l => l());
  const part: Part = {
    valueOf,
    put(content, value) {
      part.content = content;
      state = { status: 'ready', value: value as T };
      promise = Promise.resolve(value as T);
      return emit;
    },
    retry() {
      if (state.status !== 'error') return;
      state = { status: 'idle' };
      promise = undefined;
      if (listeners.size > 0) void resource.load();
    },
  };
  parts.set(file, part);
  const resource: Resource<T> = {
    get: () => state,
    load() {
      if (!promise) {
        state = { status: 'loading' };
        promise = update.take(file, content => part.put(content, valueOf(content.value))()).then(
          () => state.value as T,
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
  return resource;
}

/** core.json, or the little of it in docs/board.json, with its indexes. */
export function atlasOf(raw: unknown): Atlas {
  const core = raw as Core;
  if (core.schema !== 1) throw new Error(`the bundle has schema ${String(core.schema)}`);
  const atlas = buildAtlas(core);
  // buildAtlas configured the projects from the bundle (shared/config.ts): their colour tokens again.
  if (typeof document !== 'undefined') injectTokens();
  return atlas;
}

export const wholeResource = bundleFile(WHOLE, atlasOf, true);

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
export const atlasResource: Resource<Atlas> = SMALL ? smallFirst(bundleFile(LITTLE, atlasOf), wholeResource) : wholeResource;
export const timelineResource = bundleFile('timeline.json', raw => raw as Timeline);
export const backlinksResource = bundleFile('backlinks.json', raw => raw as Backlinks);

const shards = new Map<string, Resource<DocShard>>();

/** Document text shard by file name (with or without ".json"). */
export function shardResource(shard: string): Resource<DocShard> {
  const file = shard.endsWith('.json') ? shard : `${shard}.json`;
  let r = shards.get(file);
  if (!r) {
    r = bundleFile(`docs/${file}`, raw => raw as DocShard);
    shards.set(file, r);
  }
  return r;
}
