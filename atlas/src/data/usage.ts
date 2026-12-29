// The report of the usage for the page 用量统计 (koine/0.4/A03/T03): GET /api/usage (deploy/atlas_server/usage.py). It is asked for
// while the page is open, every 10 minutes and when the page comes back to the front, with the ETag of what is held, so that
// nothing is read or worked out again while the server has nothing new. It is no part of the bundle or of the live channel.
//
// What was read stays while a later reading fails, and `read` says how the last one ended: nothing here turns into 0. The browser is
// given (src/views/usage/store.ts), so that the tests run without it.

import { VERSIONS, type UsageReport } from '../../shared/usage/tally.ts';

/** Seconds a request may take: a report of 61 days is over 1 MB, and the network of a phone may be slow. */
const TIMEOUT = 60;
export const EVERY = 10 * 60_000;

/** How the last reading ended. */
export type Read =
  /** None has yet. */
  | 'none'
  | 'ok'
  /** The login has expired. */
  | 'login'
  /** The server has had no report. */
  | 'empty'
  /** The server is one that does not know the path. */
  | 'absent'
  /** The report has another form than the one known here: the server is newer than this page. */
  | 'newer'
  | 'failed';

export interface UsageState {
  /** The last that was read. */
  report: UsageReport | null;
  read: Read;
  /** When `report` was last read or found to be the newest there is (milliseconds). */
  at?: number;
}

export interface UsageOptions {
  fetch(url: string, init: RequestInit): Promise<Pick<Response, 'type' | 'status' | 'headers' | 'json'>>;
  /** The path of /api/usage. */
  url: string;
  now(): number;
  /** Call `run` every `ms` until the returned call. */
  every(ms: number, run: () => void): () => void;
  /** Whether the page is in front, and a call for each change. */
  visible: { get(): boolean; subscribe(cb: () => void): () => void };
}

/** What the server answers for GET /api/usage before its first report; one that does not know the path says something else. */
const NONE_YET = 'no usage report yet';

export function createUsage(o: UsageOptions) {
  let state: UsageState = { report: null, read: 'none' };
  const listeners = new Set<() => void>();
  const set = (more: Partial<UsageState>) => {
    state = { ...state, ...more };
    listeners.forEach(l => l());
  };
  /** The ETag of the last whole answer, and what that was. */
  let last: { tag: string; read: 'ok' | 'newer' } | undefined;

  async function ask(): Promise<void> {
    try {
      // `manual`: an expired login is a redirect of the login proxy to another host. The browser's own cache is left out: with it
      // a 304 would come here as the whole report.
      const res = await o.fetch(o.url, {
        headers: { accept: 'application/json', ...(last ? { 'if-none-match': last.tag } : {}) }, redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT * 1000),
      });
      if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) return set({ read: 'login' });
      if (res.status === 304 && last) return set({ read: last.read, ...(last.read === 'ok' ? { at: o.now() } : {}) });
      const value = (await res.json()) as { v?: unknown; error?: unknown };
      if (res.status === 404) return set({ read: value.error === NONE_YET ? 'empty' : 'absent' });
      if (res.status !== 200 || typeof value.v !== 'number') return set({ read: 'failed' });
      const tag = res.headers.get('etag'), read = VERSIONS.includes(value.v) ? 'ok' : 'newer';
      last = tag === null ? undefined : { tag, read };
      set({ read, ...(read === 'ok' ? { report: value as unknown as UsageReport, at: o.now() } : {}) });
    } catch {
      set({ read: 'failed' });
    }
  }

  let running: Promise<void> | undefined;
  /** One reading at a time. */
  const refresh = (): Promise<void> => (running ??= ask().finally(() => (running = undefined)));

  return {
    get: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    refresh,
    /** The page is open: read, and go on reading until the returned call. In the background nothing is asked. */
    open(): () => void {
      const look = () => {
        if (o.visible.get()) void refresh();
      };
      look();
      const off = [o.every(EVERY, look), o.visible.subscribe(look)];
      return () => off.forEach(f => f());
    },
  };
}
