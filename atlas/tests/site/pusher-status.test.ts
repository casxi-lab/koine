// The banner's decision: shown from FAILURES_SHOWN failed pusher runs in a row, naming when the
// failures began and when the data shown was generated.

import { afterEach, describe, expect, it, vi } from 'vitest';

interface PusherModule {
  onStatus: (cb: (status: unknown) => void) => () => void;
  readStatus: () => Promise<{ kind: string }>;
  newerData: (loaded: string | undefined, status: unknown) => boolean;
  refreshAction: (loaded: string | undefined, read: unknown) => { kind: string; generatedAt?: string };
  FAILURES_SHOWN: number;
  failingUpdates: (status: unknown) => { failures: number; since: string | null; error: string | null; dataTime: string | null } | null;
}
// A variable specifier, so tsconfig.node.json does not pull the site's DOM-typed modules in.
const PUSHER = '../../src/data/pusher.ts';
const { FAILURES_SHOWN, failingUpdates, newerData, refreshAction } = (await import(PUSHER)) as PusherModule;

const current = { id: '20261115T104214Z-00c1f7a4b8c8', uploadedAt: '2026-11-15T10:42:14Z', generatedAt: '2026-11-15T10:41:53Z' };
const pusher = (failures: number) => ({ failures, since: '2026-11-15T13:44:42Z', lastError: 'TypeError: x', receivedAt: '2026-11-15T14:05:48Z' });

describe('failingUpdates', () => {
  it('is quiet without a report, after a success and below the threshold', () => {
    expect(FAILURES_SHOWN).toBe(3);
    for (const status of [null, undefined, { pusher: null, current }, { pusher: pusher(0), current }, { pusher: pusher(2), current }]) {
      expect(failingUpdates(status)).toBeNull();
    }
  });

  it('names the failures, their start, the error and when the shown data was generated', () => {
    expect(failingUpdates({ pusher: pusher(3), current })).toEqual({
      failures: 3, since: '2026-11-15T13:44:42Z', error: 'TypeError: x', dataTime: '2026-11-15T10:41:53Z',
    });
    expect(failingUpdates({ pusher: pusher(60), current: { ...current, generatedAt: null } })?.dataTime).toBe('2026-11-15T10:42:14Z');
    expect(failingUpdates({ pusher: pusher(5), current: null })?.dataTime).toBeNull();
  });
});

describe('the refresh button', () => {
  const loaded = current.generatedAt;
  const ok = (generatedAt: string | null) => ({ kind: 'ok', status: { pusher: null, current: { ...current, generatedAt } } });

  it('reloads only for newer data on the server', () => {
    expect(refreshAction(loaded, ok('2026-11-15T23:38:34Z'))).toEqual({ kind: 'reload' });
    expect(refreshAction(undefined, ok(loaded))).toEqual({ kind: 'reload' }); // nothing loaded yet
    expect(refreshAction(loaded, ok(loaded))).toEqual({ kind: 'latest', generatedAt: loaded });
  });

  it('goes to the login page when the login expired, else reports an error', () => {
    expect(refreshAction(loaded, { kind: 'expired' })).toEqual({ kind: 'login' });
    expect(refreshAction(loaded, { kind: 'error' })).toEqual({ kind: 'error' });
    expect(refreshAction(undefined, { kind: 'ok', status: { pusher: null, current: null } })).toEqual({ kind: 'error' });
    expect(refreshAction(loaded, ok(null))).toEqual({ kind: 'latest', generatedAt: loaded });
  });

  it('marks newer data', () => {
    expect(newerData(loaded, ok('2026-11-15T23:38:34Z').status)).toBe(true);
    expect(newerData(loaded, ok(loaded).status)).toBe(false);
    expect(newerData(loaded, null)).toBe(false);
  });
});

describe('a status read before anyone listens (0.3\'s DD-307)', () => {
  afterEach(() => vi.unstubAllGlobals());

  /** The module as on a page load: nothing read yet, no listener of another case. */
  const fresh = async () => {
    vi.resetModules();
    return (await import(PUSHER)) as PusherModule;
  };
  const answer = (generatedAt: string) => ({ pusher: null, current: { ...current, generatedAt } });
  const serve = (...bodies: unknown[]) => {
    vi.stubGlobal('fetch', async () => ({ type: 'basic', status: 200, ok: true, json: async () => bodies.shift() }));
  };

  it('is given to a listener when it registers: the refresh button registers again once the bundle is loaded', async () => {
    const { onStatus, readStatus } = await fresh();
    serve(answer('2026-11-15T10:41:53Z'), answer('2026-11-15T23:38:34Z'));
    await readStatus();
    await readStatus();
    const seen: unknown[] = [];
    onStatus(s => seen.push(s));
    expect(seen).toEqual([answer('2026-11-15T23:38:34Z')]); // the last one only
  });

  it('gives a listener nothing before the first read, then every read until it leaves', async () => {
    const { onStatus, readStatus } = await fresh();
    serve(answer('2026-11-15T10:41:53Z'), answer('2026-11-15T23:38:34Z'), answer('2026-11-16T00:00:00Z'));
    const seen: unknown[] = [];
    const leave = onStatus(s => seen.push(s));
    expect(seen).toEqual([]);
    await readStatus();
    await readStatus();
    leave();
    await readStatus();
    expect(seen).toEqual([answer('2026-11-15T10:41:53Z'), answer('2026-11-15T23:38:34Z')]);
  });
});
