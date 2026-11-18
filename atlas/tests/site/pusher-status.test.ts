// The banner's decision: shown from FAILURES_SHOWN failed pusher runs in a row, naming when the
// failures began and when the data shown was generated.

import { describe, expect, it } from 'vitest';

interface PusherModule {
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
