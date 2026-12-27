// An open page goes over to the server's new bundle (src/data/update.ts, read.ts; koine/0.4/A00/T03 D3, D4 and D6): here with
// the site's own resources (src/data/bundle.ts) on a server in the test. The patches of real files are in patch.test.ts, the
// page itself in e2e/update.spec.ts.

import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { core } from '../fixtures/board/sample.ts';

interface Served { id: string; uploadedAt: string; manifest?: string; generatedAt: string }
interface Resource<T> { get(): { status: string; value?: T; error?: Error }; load(): Promise<T>; subscribe(cb: () => void): () => void }
interface BundleModule {
  update: {
    start(by: { stale(): boolean; visible: { get(): boolean; subscribe(cb: () => void): () => void } }): void;
    follow(served: Served | null): void;
    files(): ReadonlyMap<string, string> | undefined;
  };
  atlasResource: Resource<{ core: Core }>;
  wholeResource: Resource<{ core: Core }>;
  timelineResource: Resource<{ n: number }>;
  shardResource(shard: string): Resource<{ n: number }>;
}
// Variables, as in bundle-session.test.ts.
const BUNDLE = '../../src/data/bundle.ts', PUSHER = '../../src/data/pusher.ts', CONFIG = '../../shared/config.ts';
const { newerData } = (await import(PUSHER)) as { newerData(loaded: string | undefined, status: { pusher: null; current: Served }): boolean };

const sha256 = (data: string | Uint8Array) => createHash('sha256').update(data).digest('hex');
type Files = Record<string, unknown>;

/** The server's pages port, as deploy/atlas_server answers it. */
class Server {
  /** The bundles it has kept, the served one last: file by file, the manifest with them. */
  kept: Map<string, string>[] = [];
  patches = new Map<string, Uint8Array>();
  /** What was asked for, a digest by the number of the bundle that first had it. */
  asked: string[] = [];
  private names = new Map<string, number>();
  private count = 0;
  /** An older server: it looks at no query and does not name its bundle. */
  old = false;
  /** Another answer than its own, by what is asked for as in `asked`. */
  instead: (asked: string, init: RequestInit) => Response | Promise<Response> | undefined = () => undefined;

  /** Take the next bundle: the last one with these files instead. `listed`: what its manifest says of its files instead. */
  put(files: Files, listed?: unknown[]): Served {
    const before = this.kept.at(-1), n = ++this.count, next = new Map(before);
    next.delete('manifest.json');
    for (const [file, value] of Object.entries(files)) next.set(file, JSON.stringify(value));
    for (const [file, text] of next) {
      const old = before?.get(file);
      if (old !== undefined && old !== text) this.patches.set(`${file} ${sha256(old)}`, patchOf(file, old, text));
    }
    next.set('manifest.json', JSON.stringify({ files: listed ?? [...next].map(([file, text]) => ({ file, bytes: text.length, sha256: sha256(text) })), n }));
    for (const text of next.values()) if (!this.names.has(sha256(text))) this.names.set(sha256(text), n);
    this.kept.push(next);
    return this.status();
  }
  status(): Served {
    const now = this.kept.at(-1)!, { generatedAt } = JSON.parse(now.get('core.json')!) as Core;
    return { id: `b${this.count}`, uploadedAt: generatedAt, generatedAt, ...(this.old ? {} : { manifest: sha256(now.get('manifest.json')!) }) };
  }
  fetch = async (url: string, init: RequestInit = {}): Promise<Response> => {
    const { pathname, searchParams } = new URL(url, 'http://x'), file = pathname.replace('/data/', '');
    const [query, sha] = [...searchParams][0] ?? [];
    const asked = file + (query ? `?${query}=${this.names.get(sha)}` : '') + (init.cache === 'reload' ? ' past the cache' : '');
    this.asked.push(asked);
    const other = await this.instead(asked, init);
    if (other) return other;
    if (query === 'from' && !this.old) {
      const patch = this.patches.get(`${file} ${sha}`);
      return patch ? new Response(patch.slice(), { headers: { 'content-type': 'application/octet-stream' } }) : new Response(null, { status: 404 });
    }
    const text = query === 'v' && !this.old ? this.kept.map(b => b.get(file)).find(t => t !== undefined && sha256(t) === sha) : this.kept.at(-1)!.get(file);
    return text === undefined ? new Response(null, { status: 404 }) : whole(text);
  };
  /** What was asked for since the last call. */
  since = () => this.asked.splice(0);
}
const whole = (text: string, named = text) => new Response(text, { headers: { 'content-type': 'application/json', etag: `W/"${sha256(named)}"` } });
/** A patch that brings everything anew: enough here. */
function patchOf(file: string, old: string, now: string): Uint8Array {
  const text = Buffer.from(now.slice(1, -1)), count = Object.keys(JSON.parse(now) as object).length;
  const head = { v: 1, file, old: [old.length, sha256(old)], new: [now.length, sha256(now)], swap: [], body: { is: '{', count, parts: [['+', 0, count, 0, text.length]] } };
  return Buffer.concat([Buffer.from(`${JSON.stringify(head)}\n`), text]);
}
const coreOf = (n: number, more: Partial<Core> = {}): Core => ({ ...core, generatedAt: `2026-12-26T00:00:${String(n).padStart(2, '0')}Z`, ...more });

/** The site's resources anew, on a server with one bundle; `phone`: opened on a phone at the overview. */
async function open({ phone = false } = {}) {
  vi.resetModules();
  const assign = vi.fn(), store = new Map<string, string>();
  if (phone) {
    vi.stubGlobal('window', {
      location: { pathname: '/', search: '', hash: '', assign }, matchMedia: () => ({ matches: false }),
      sessionStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    });
  }
  const server = new Server(), first = server.put({ 'core.json': coreOf(1), 'timeline.json': { n: 1 }, 'docs/board.json': coreOf(1, { entities: [] }), 'docs/krepi.json': { n: 1 } });
  vi.stubGlobal('fetch', server.fetch);
  // At once, not on another thread, so that a number of turns is enough for everything to happen (`settled`).
  vi.stubGlobal('crypto', { subtle: { digest: async (_: string, data: ArrayBuffer) => new Uint8Array(createHash('sha256').update(new Uint8Array(data)).digest()).buffer } });
  const site = (await import(BUNDLE)) as BundleModule;
  const page = { front: true, stale: false, look: () => {} };
  site.update.start({ stale: () => page.stale, visible: { get: () => page.front, subscribe: cb => ((page.look = cb), () => {}) } });
  await site.atlasResource.load();
  const made = () => site.atlasResource.get().value?.core.generatedAt.slice(-3, -1);
  /** Whether the refresh button says that there is newer data. */
  const dot = () => newerData(site.atlasResource.get().value?.core.generatedAt, { pusher: null, current: server.status() });
  return { ...site, server, first, page, made, dot, assign };
}
/** Let everything happen that waits for `seconds` at most. */
const pass = (seconds = 0) => vi.advanceTimersByTimeAsync(seconds * 1000);

beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Enough turns for everything to happen that waits for no time, or until `done`. */
async function settled(done = () => false): Promise<void> {
  for (let n = 0; n < 100 && !done(); n++) {
    await new Promise<void>(resolve => setImmediate(resolve));
    await pass();
  }
}
async function until(done: () => boolean): Promise<void> {
  await settled(done);
  expect(done()).toBe(true);
}

describe('new data on the server', () => {
  it('case 40: the first load asks for the files as they are, and for nothing when the server says it has the same', async () => {
    const { server, first, update, timelineResource } = await open();
    await timelineResource.load();
    update.follow(first);
    await settled();
    expect(server.since()).toEqual(['core.json', 'timeline.json']);
    const phone = await open({ phone: true });
    phone.update.follow(phone.first);
    await settled();
    expect(phone.server.since()).toEqual(['docs/board.json']);
  });

  it('case 28: takes the patches of what it holds, and goes over to all of it at once', async () => {
    const { server, update, atlasResource, timelineResource, made, dot } = await open();
    await timelineResource.load();
    server.since();
    const seen: string[] = [];
    atlasResource.subscribe(() => seen.push(`${made()} ${timelineResource.get().value?.n}`));
    timelineResource.subscribe(() => seen.push(`${made()} ${timelineResource.get().value?.n}`));
    update.follow(server.put({ 'core.json': coreOf(2), 'timeline.json': { n: 2 }, 'docs/krepi.json': { n: 2 } }));
    expect([made(), dot()]).toEqual(['01', true]);
    await until(() => made() === '02');
    expect(server.since()).toEqual(['manifest.json?v=2', 'core.json?from=1', 'timeline.json?from=1']);
    expect(seen).toEqual(['02 2', '02 2']); // nobody was told of one before the other was there
    expect(dot()).toBe(false);
    expect(await atlasResource.load()).toBe(atlasResource.get().value);
  });

  it('what is loaded later is of the bundle shown, whatever the server has by then', async () => {
    const { server, update, shardResource, made } = await open();
    update.follow(server.put({ 'core.json': coreOf(2), 'docs/krepi.json': { n: 2 } }));
    await until(() => made() === '02');
    server.put({ 'core.json': coreOf(3), 'docs/krepi.json': { n: 3 } });
    server.since();
    expect(await shardResource('krepi').load()).toEqual({ n: 2 });
    expect(server.since()).toEqual(['docs/krepi.json?v=2']);
  });

  it('goes several patches one after the other, and takes the whole file from further back than 32', async () => {
    const { server, update, made } = await open();
    const more = (n: number) => server.put({ 'core.json': coreOf(n) });
    for (const n of [2, 3]) more(n);
    server.since();
    update.follow(more(4));
    await until(() => made() === '04');
    expect(server.since()).toEqual(['manifest.json?v=4', 'core.json?from=1', 'core.json?from=2', 'core.json?from=3']);
    for (let n = 5; n < 37; n++) more(n);
    update.follow(more(37));
    await until(() => made() === '37');
    const asked = server.since();
    expect([asked.length, asked[1], asked[32], asked[33]]).toEqual([34, 'core.json?from=4', 'core.json?from=35', 'core.json?v=37']);
  });

  it('what comes meanwhile is taken next, not beside; a file loaded meanwhile is of the same bundle', async () => {
    const { server, update, timelineResource, made } = await open();
    let go = () => {};
    server.instead = asked => (asked === 'core.json?from=1' ? new Promise<undefined>(resolve => (go = () => resolve(undefined))) as unknown as Response : undefined);
    const timeline = whole(server.kept[0].get('timeline.json')!); // on its way since before the update
    const second = server.put({ 'core.json': coreOf(2), 'timeline.json': { n: 2 } });
    server.since();
    update.follow(second);
    await until(() => server.asked.includes('core.json?from=1'));
    const plain = server.instead;
    server.instead = (asked, init) => (asked === 'timeline.json' ? timeline : plain(asked, init));
    await timelineResource.load();
    update.follow(server.put({ 'core.json': coreOf(3) }));
    await settled();
    expect([made(), server.since()]).toEqual(['01', ['manifest.json?v=2', 'core.json?from=1', 'timeline.json']]);
    go();
    await until(() => made() === '03');
    expect(timelineResource.get().value).toEqual({ n: 2 });
    expect(server.since()).toEqual(['timeline.json?from=1', 'manifest.json?v=3', 'core.json?from=2']);
  });

  it('case 29: a phone at the overview or the board takes docs/board.json only; once the whole is in, that', async () => {
    const { server, update, wholeResource, made } = await open({ phone: true });
    server.since();
    update.follow(server.put({ 'core.json': coreOf(2), 'docs/board.json': coreOf(2, { entities: [] }) }));
    await until(() => made() === '02');
    expect(server.since()).toEqual(['manifest.json?v=2', 'docs/board.json?from=1']);
    await wholeResource.load();
    update.follow(server.put({ 'core.json': coreOf(3), 'docs/board.json': coreOf(3, { entities: [] }) }));
    await until(() => made() === '03');
    expect(server.since()).toEqual(['core.json?v=2', 'manifest.json?v=3', 'core.json?from=2']);
  });

  it('waits while the page is in the background', async () => {
    const { server, update, page, made } = await open();
    page.front = false;
    server.since();
    update.follow(server.put({ 'core.json': coreOf(2) }));
    await settled();
    expect(server.since()).toEqual([]);
    page.front = true;
    page.look();
    await until(() => made() === '02');
  });

  it('case 39: not for a page whose own code is older than the server\'s, also when that shows meanwhile', async () => {
    const { server, update, page, made, dot } = await open();
    server.since();
    const second = server.put({ 'core.json': coreOf(2) });
    page.stale = true;
    update.follow(second);
    await settled();
    expect([server.since(), made(), dot()]).toEqual([[], '01', true]);
    page.stale = false;
    server.instead = asked => {
      if (asked === 'core.json?from=1') page.stale = true;
      return undefined;
    };
    update.follow(second);
    await until(() => page.stale);
    await settled();
    await pass(60);
    expect([made(), dot()]).toEqual(['01', true]);
  });
});

describe('what cannot be had', () => {
  const html = () => new Response('<!doctype html><title>login</title>', { headers: { 'content-type': 'text/html' } });
  const redirect = () => ({ type: 'opaqueredirect', status: 0, ok: false, headers: new Headers() }) as Response;
  const broken = (change: (bytes: Uint8Array) => Uint8Array) => (server: Server) =>
    new Response(change(server.patches.get(`core.json ${sha256(server.kept[0].get('core.json')!)}`)!).slice(), { headers: { 'content-type': 'application/octet-stream' } });

  it('case 27: a patch that cannot be read or does not fit, or none: the whole file', async () => {
    const cases: Record<string, (server: Server) => Response> = {
      'not there': () => new Response(null, { status: 404 }),
      'no patch': html,
      'cut off': broken(bytes => bytes.subarray(0, -5)),
      'another count': broken(bytes => Buffer.from(Buffer.from(bytes).toString().replace(/"count":(\d+)/, (_, n) => `"count":${Number(n) + 1}`))),
      'garbage': broken(() => new Uint8Array([1, 2, 10, 3])),
      'no network': () => { throw new TypeError('Failed to fetch'); },
    };
    for (const [what, answer] of Object.entries(cases)) {
      const { server, update, made } = await open();
      server.since();
      server.instead = asked => (asked === 'core.json?from=1' ? answer(server) : undefined);
      update.follow(server.put({ 'core.json': coreOf(2) }));
      await until(() => made() === '02');
      expect(server.since(), what).toEqual(['manifest.json?v=2', 'core.json?from=1', 'core.json?v=2']);
    }
  });

  it('case 27: when that cannot be had either, all stays as it was, the refresh button says so, and it is tried again', async () => {
    const answers: Record<string, () => Response> = {
      'an error of the server': () => new Response(null, { status: 503 }),
      'not there': () => new Response(null, { status: 404 }),
      'an expired login': redirect,
      'a refused login': () => new Response(null, { status: 401 }),
      'an HTML page': html,
      'another content under its name': () => whole('{"schema":1}', server.kept.at(-1)!.get('core.json')),
      'no network': () => { throw new TypeError('Failed to fetch'); },
    };
    let server!: Server;
    for (const [what, answer] of Object.entries(answers)) {
      for (const lost of ['core.json', 'timeline.json', 'manifest.json']) {
        const site = await open({ phone: true });
        ({ server } = site);
        const { update, atlasResource, timelineResource, wholeResource, assign, dot } = site;
        await Promise.all([wholeResource.load(), timelineResource.load()]);
        const before = atlasResource.get().value;
        server.instead = asked => (asked.startsWith(`${lost}?`) ? answer() : undefined);
        server.since();
        update.follow(server.put({ 'core.json': coreOf(2), 'timeline.json': { n: 2 } }));
        await until(() => server.asked.some(a => a.startsWith(`${lost}?v=2`)));
        await settled();
        const at = `${lost}: ${what}`;
        expect([atlasResource.get().value === before, timelineResource.get(), dot(), assign.mock.calls], at)
          .toEqual([true, { status: 'ready', value: { n: 1 } }, true, []]);
        // After 5 seconds, and after 30; then no more until the server says something again.
        const tries = () => server.since().filter(a => a === 'manifest.json?v=2').length;
        expect(tries(), at).toBe(1);
        await pass(5);
        await settled();
        expect(tries(), at).toBe(1);
        await pass(30);
        await settled();
        expect(tries(), at).toBe(1);
        await pass(3600);
        await settled();
        expect(tries(), at).toBe(0);
        server.instead = () => undefined;
        update.follow(server.status());
        await until(() => site.made() === '02');
        expect([timelineResource.get().value, dot()], at).toEqual([{ n: 2 }, false]);
      }
    }
  });

  it('case 27: a core.json that the page cannot show changes nothing, its settings neither', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { server, update, atlasResource, dot } = await open();
    const { ACTIVE_PROJECTS } = (await import(CONFIG)) as { ACTIVE_PROJECTS: string[] };
    const before = atlasResource.get().value, projects = [...ACTIVE_PROJECTS];
    expect(projects.length).toBeGreaterThan(1);
    const ids = { repos: [], findings: [], decisions: [], founded: [projects[0]] };
    for (const wrong of [{ schema: 2 }, { entities: undefined }, { edges: [null], ids }] as unknown as Partial<Core>[]) {
      update.follow(server.put({ 'core.json': coreOf(2, wrong) }));
      await settled();
      await pass(40);
      await settled();
      expect([atlasResource.get().value === before, ACTIVE_PROJECTS, dot()]).toEqual([true, projects, true]);
    }
  });

  it('design 26: a file of a bundle that the server no longer has: the page goes over to the newest first', async () => {
    const { server, update, shardResource, made } = await open();
    update.follow(server.put({ 'core.json': coreOf(2), 'docs/krepi.json': { n: 2 } }));
    await until(() => made() === '02');
    server.put({ 'core.json': coreOf(3), 'docs/krepi.json': { n: 3 } });
    server.kept.splice(0, 2);
    server.since();
    const loading = shardResource('krepi').load();
    await until(() => server.asked.length === 1);
    update.follow(server.status()); // the live channel brings it
    expect(await loading).toEqual({ n: 3 });
    expect([made(), server.since()]).toEqual(['03', ['docs/krepi.json?v=2', 'manifest.json?v=3', 'core.json?from=2', 'docs/krepi.json?v=3']]);
    // And when it cannot: said as what it is, not as a server without data.
    server.put({ 'core.json': coreOf(4), 'docs/lost.json': { n: 1 } });
    update.follow(server.status());
    await until(() => made() === '04');
    server.kept = [];
    const failing = shardResource('lost').load().then(() => '', (e: Error) => e.name);
    await settled();
    await pass(15);
    expect(await failing).toBe('BundleGoneError');
  });

  it('a request without an answer is given up, and the page goes over all the same, or to the next one', async () => {
    const { server, update, made } = await open();
    const hang = (...files: string[]) => (server.instead = asked => (files.includes(asked) ? (new Promise(() => {}) as unknown as Response) : undefined));
    hang('core.json?from=1');
    update.follow(server.put({ 'core.json': coreOf(2) }));
    await settled();
    await pass(119);
    await settled();
    expect(made()).toBe('01');
    await pass(1);
    await until(() => made() === '02');
    hang('manifest.json?v=3');
    update.follow(server.put({ 'core.json': coreOf(3) }));
    await settled();
    update.follow(server.put({ 'core.json': coreOf(4) }));
    await pass(120);
    await settled();
    await pass(5); // the next try
    await until(() => made() === '04');
  });

  it('whatever is thrown on the way, by who draws the new data too, the next bundle is taken', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { server, update, atlasResource, made } = await open();
    update.follow(server.put({ 'core.json': coreOf(2) }, [null]));
    await settled();
    await pass(35);
    await settled();
    expect([made(), said.mock.calls.length]).toEqual(['01', 3]);
    let once = true;
    atlasResource.subscribe(() => {
      if (!once) return;
      once = false;
      throw new Error('a view');
    });
    update.follow(server.put({ 'core.json': coreOf(3) }));
    await until(() => made() === '03');
    await settled();
    server.since();
    update.follow(server.put({ 'core.json': coreOf(4) }));
    await until(() => made() === '04');
    expect(server.since()).toEqual(['manifest.json?v=4', 'core.json?from=3']);
  });

  it('a file that could not be had is loaded again once the page has gone over, for those who still want it', async () => {
    const { server, update, shardResource, made } = await open();
    server.instead = asked => (asked.startsWith('docs/') ? new Response(null, { status: 503 }) : undefined);
    const [wanted, left] = ['krepi', 'kalyx'].map(shard => shardResource(shard)), seen: string[] = [];
    await Promise.allSettled([wanted.load(), left.load()]);
    expect([wanted.get().status, left.get().status]).toEqual(['error', 'error']);
    wanted.subscribe(() => seen.push(wanted.get().status));
    server.instead = () => undefined;
    server.since();
    update.follow(server.put({ 'core.json': coreOf(2), 'docs/kalyx.json': { n: 2 } }));
    await until(() => made() === '02');
    await settled();
    expect([seen, wanted.get().value, left.get().status]).toEqual([['loading', 'ready'], { n: 1 }, 'idle']);
    expect(server.since()).toEqual(['manifest.json?v=2', 'core.json?from=1', 'docs/krepi.json?v=1']);
    expect(await left.load()).toEqual({ n: 2 });
  });

  it('design 26: a reader waits for a page that is on its way, however long that takes; not when it stays where it is', async () => {
    for (const arrives of [true, false]) {
      const { server, update, shardResource, made } = await open();
      update.follow(server.put({ 'core.json': coreOf(2), 'docs/krepi.json': { n: 2 } }));
      await until(() => made() === '02');
      const third = server.put({ 'core.json': coreOf(3), 'docs/krepi.json': { n: 3 } });
      server.kept.splice(0, 2);
      let answer = (_: Response | undefined) => {};
      server.instead = asked => {
        if (asked === 'core.json?from=2') return new Promise<Response>(done => (answer = done as typeof answer));
        return asked === 'core.json?v=3' && !arrives ? new Response(null, { status: 503 }) : undefined;
      };
      update.follow(third);
      const krepi = shardResource('krepi'), loading = krepi.load().then(v => v, (e: Error) => e.name);
      await settled();
      await pass(60);
      await settled();
      expect([made(), krepi.get().status]).toEqual(['02', 'loading']);
      answer(arrives ? undefined : new Response(null, { status: 404 }));
      expect(await loading).toEqual(arrives ? { n: 3 } : 'BundleGoneError');
    }
  });

  it('case 17: a wrong content from the browser\'s cache is asked for once more past it, named or not', async () => {
    const { server, update, timelineResource, shardResource, made } = await open();
    const wrong = (file: string) => (asked: string) => (asked.startsWith(file) && !asked.endsWith('past the cache') && !asked.includes('from=') ? whole('{"n":0}', server.kept.at(-1)!.get(file)) : undefined);
    server.since();
    server.instead = wrong('timeline.json');
    expect(await timelineResource.load()).toEqual({ n: 1 });
    expect(server.since()).toEqual(['timeline.json', 'timeline.json past the cache']);
    server.instead = () => undefined;
    update.follow(server.put({ 'core.json': coreOf(2), 'docs/krepi.json': { n: 2 } }));
    await until(() => made() === '02');
    server.since();
    server.instead = wrong('docs/krepi.json');
    expect(await shardResource('krepi').load()).toEqual({ n: 2 });
    expect(server.since()).toEqual(['docs/krepi.json?v=2', 'docs/krepi.json?v=2 past the cache']);
  });
});

describe('case 14: a new page and an older server', () => {
  it('that does not name its bundle: nothing is asked for, and the refresh button says that there is newer data', async () => {
    const { server, update, made, dot } = await open();
    server.old = true;
    server.since();
    update.follow(server.put({ 'core.json': coreOf(2) }));
    await settled();
    expect([server.since(), made(), dot()]).toEqual([[], '01', true]);
  });

  it('that came back while the page was open: what it has now is not taken for what was named', async () => {
    const { server, update, shardResource, made, dot } = await open();
    update.follow(server.put({ 'core.json': coreOf(2) }));
    await until(() => made() === '02');
    const third = server.put({ 'core.json': coreOf(3), 'docs/krepi.json': { n: 3 } });
    server.put({ 'core.json': coreOf(4), 'docs/krepi.json': { n: 4 } });
    server.old = true;
    server.since();
    update.follow(third); // the last thing the newer one said
    await settled();
    expect([made(), dot(), server.since()]).toEqual(['02', true, ['manifest.json?v=3']]);
    const loading = shardResource('krepi').load().then(() => '', (e: Error) => e.name);
    await settled();
    await pass(15);
    expect(await loading).toBe('BundleGoneError');
    expect(made()).toBe('02');
  });

  it('whose answer to `?from=` is the whole file: it is no patch, and taken only by its name', async () => {
    const { server, update, made } = await open();
    const second = server.put({ 'core.json': coreOf(2) });
    server.old = true; // of the same data
    server.since();
    update.follow(second);
    await until(() => made() === '02');
    expect(server.since()).toEqual(['manifest.json?v=2', 'core.json?from=1', 'core.json?v=2']);
  });
});
