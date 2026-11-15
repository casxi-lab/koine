// fetchJson behind the authentik outpost: a login redirect or refusal is a SessionExpiredError and
// goes to the site's login page once per minute; a 404 stays a BundleMissingError.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// bundle.ts reads import.meta.env.BASE_URL at import time; vitest provides import.meta.env. The
// specifier is a variable so tsconfig.node.json does not pull the site's DOM-typed modules in.
interface BundleModule {
  fetchJson: (file: string) => Promise<unknown>;
  SessionExpiredError: new (...args: never[]) => Error & { reloading: boolean };
  BundleMissingError: new (...args: never[]) => Error;
}
const BUNDLE = '../../src/data/bundle.ts';
const { fetchJson, SessionExpiredError, BundleMissingError } = (await import(BUNDLE)) as BundleModule;

function stubWindow() {
  const store = new Map<string, string>();
  const reload = vi.fn();
  vi.stubGlobal('window', {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
    location: { assign: reload, pathname: '/roadmap', search: '?view=graph', hash: '#m2' },
  });
  return { reload, store };
}

/** The error fetchJson rejects with (undefined when it resolves). */
const failure = (p: Promise<unknown>) => p.then(() => undefined, (e: unknown) => e as Error & { reloading?: boolean });

const response = (init: { type?: string; status: number; body?: string }) => ({
  type: init.type ?? 'basic',
  status: init.status,
  ok: init.status >= 200 && init.status < 300,
  text: async () => init.body ?? '',
});

describe('fetchJson and the login', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-11-12T12:00:00Z') }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('turns a login redirect into SessionExpiredError and opens the login page once per minute', async () => {
    const { reload } = stubWindow();
    const fetch = vi.fn(async (_url: string, _init?: RequestInit) => response({ type: 'opaqueredirect', status: 0 }));
    vi.stubGlobal('fetch', fetch);
    const first = await failure(fetchJson('core.json'));
    expect(first).toBeInstanceOf(SessionExpiredError);
    expect(first?.reloading).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(reload).toHaveBeenCalledWith('/login?rd=%2Froadmap%3Fview%3Dgraph%23m2');
    expect(fetch.mock.calls[0][1]).toMatchObject({ redirect: 'manual' });
    // Back again within the minute: no second reload, the page shows the message.
    vi.advanceTimersByTime(30_000);
    const second = await failure(fetchJson('core.json'));
    expect(second).toBeInstanceOf(SessionExpiredError);
    expect(second?.reloading).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    // After the window a new expiry reloads again.
    vi.advanceTimersByTime(60_000);
    await failure(fetchJson('core.json'));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('treats 401 and 403 as an expired login, 404 as a missing bundle', async () => {
    stubWindow();
    vi.stubGlobal('fetch', vi.fn(async () => response({ status: 401 })));
    expect(await failure(fetchJson('core.json'))).toBeInstanceOf(SessionExpiredError);
    vi.stubGlobal('fetch', vi.fn(async () => response({ status: 403 })));
    expect(await failure(fetchJson('core.json'))).toBeInstanceOf(SessionExpiredError);
    vi.stubGlobal('fetch', vi.fn(async () => response({ status: 404 })));
    expect(await failure(fetchJson('core.json'))).toBeInstanceOf(BundleMissingError);
  });

  it('never leaves the page when session storage is unavailable', async () => {
    const reload = vi.fn();
    vi.stubGlobal('window', { get sessionStorage() { throw new Error('denied'); }, location: { assign: reload } });
    vi.stubGlobal('fetch', vi.fn(async () => response({ type: 'opaqueredirect', status: 0 })));
    const e = await failure(fetchJson('core.json'));
    expect(e).toBeInstanceOf(SessionExpiredError);
    expect(e?.reloading).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
