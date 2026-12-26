// When the site begins with little (koine/0.4/A01/T02 D4; src/data/bundle.ts): on a phone that opens the overview or the
// board as it is now; and what it takes where docs/board.json cannot be had. The ledger's half is in live.test.ts, the
// page itself in e2e/phone.spec.ts.

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { core } from '../fixtures/board/sample.ts';

// A variable, as in bundle-session.test.ts.
interface Resource<T> { get(): { status: string; value?: T; error?: Error }; load(): Promise<T>; subscribe(cb: () => void): () => void }
interface BundleModule {
  isSmallPage: (path: string) => boolean;
  beginsSmall: (w: { location: { pathname: string; search: string }; matchMedia: (q: string) => { matches: boolean } }, base: string) => boolean;
  createResource: <T>(loader: () => Promise<T>, again?: boolean) => Resource<T>;
  readAtlas: (file: string) => Promise<{ core: Core }>;
  smallFirst: <T>(small: Resource<T>, whole: Resource<T>) => Resource<T>;
  SessionExpiredError: new (url: string, detail: string, reloading: boolean) => Error;
}
const BUNDLE = '../../src/data/bundle.ts';
const { beginsSmall, createResource, isSmallPage, readAtlas, SessionExpiredError, smallFirst } = (await import(BUNDLE)) as BundleModule;

describe('the site begins with little', () => {
  const at = (path: string, desktop = false, base = '/') => {
    const { pathname, search } = new URL(path, 'http://x');
    return beginsSmall({ location: { pathname, search }, matchMedia: q => ({ matches: desktop && q.includes('min-width') }) }, base);
  };

  it('on a phone, at the overview and at the board', () => {
    for (const path of ['/', '/board', '/board/', '/?theme=dark']) expect(at(path), path).toBe(true);
    expect(at('/atlas/', false, '/atlas/')).toBe(true);
    expect(at('/atlas/board', false, '/atlas/')).toBe(true);
  });

  it('nowhere else: on a wide window, at another page, on a past day', () => {
    for (const path of ['/', '/board']) expect(at(path, true), path).toBe(false);
    for (const path of ['/decisions', '/e/krepi', '/boards', '/?asof=2026-11-08', '/board?asof=2026-11-08']) expect(at(path), path).toBe(false);
    expect(isSmallPage('/')).toBe(true);
    expect(isSmallPage('/tasks')).toBe(false);
  });
});

describe('docs/board.json that cannot be had', () => {
  afterEach(() => vi.unstubAllGlobals());
  /** The resource of the site on such a server, and the files it asked for. */
  function site(answer: (file: string) => { status?: number; type?: string; body?: string }) {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url.replace(/^.*\/data\//, ''));
      const { status = 200, type = 'basic', body = '' } = answer(asked.at(-1)!);
      return { type, status, ok: status === 200, text: async () => body };
    });
    const whole = createResource(() => readAtlas('core.json'), true);
    return { asked, whole, atlas: smallFirst(createResource(() => readAtlas('docs/board.json')), whole) };
  }
  const small = JSON.stringify({ ...core, entities: core.entities.slice(0, 5) }), all = JSON.stringify(core);
  const count = (r: Resource<{ core: Core }>) => r.get().value?.core.entities.length;

  it('is the only file asked for when it can; the whole takes its place when that is in', async () => {
    const { asked, whole, atlas } = site(file => ({ body: file === 'core.json' ? all : small }));
    let calls = 0;
    atlas.subscribe(() => calls++);
    await atlas.load();
    expect([asked, count(atlas), whole.get().status]).toEqual([['docs/board.json'], 5, 'idle']);
    const before = calls, loading = whole.load();
    expect(count(atlas)).toBe(5); // shown until then
    await loading;
    expect(count(atlas)).toBe(core.entities.length);
    expect(calls).toBeGreaterThan(before);
    expect(asked).toEqual(['docs/board.json', 'core.json']);
  });

  it('missing, of another schema or unreadable: core.json in its place', async () => {
    for (const answer of [{ status: 404 }, { body: JSON.stringify({ ...core, schema: 2 }) }, { body: '{"schema": 1, "enti' }, { body: '<!doctype html>' }, { status: 500 }]) {
      const { asked, atlas } = site(file => (file === 'core.json' ? { body: all } : answer));
      await atlas.load();
      expect([atlas.get().status, count(atlas), asked], JSON.stringify(answer).slice(0, 40)).toEqual(['ready', core.entities.length, ['docs/board.json', 'core.json']]);
    }
  });

  it('for an expired login: said, and nothing else asked for', async () => {
    vi.stubGlobal('window', { sessionStorage: { getItem: () => String(Date.now()), setItem: () => {} } }); // the page has just been to the login
    const { asked, atlas } = site(() => ({ status: 401 }));
    expect(await atlas.load().then(() => undefined, (e: unknown) => e)).toBeInstanceOf(SessionExpiredError);
    expect([atlas.get().status, asked]).toEqual(['error', ['docs/board.json']]);
  });

  it('nor the whole: the error of the whole, which a second try can end', async () => {
    let up = false;
    const { atlas, whole } = site(file => (file === 'core.json' && up ? { body: all } : { status: 503 }));
    await atlas.load().catch(() => {});
    expect(atlas.get().status).toBe('error');
    up = true;
    await whole.load();
    expect([atlas.get().status, count(atlas)]).toEqual(['ready', core.entities.length]);
  });
});
