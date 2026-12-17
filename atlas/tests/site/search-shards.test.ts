// The palette's text shards (src/data/search.ts; koine/0.3/A04/T05 D3): the light index of ids and
// titles fetches nothing; loadText fetches the manifest and then the shards in its order, at most two
// at a time, merging each as it arrives; once all are in, the hits are those of one index built over
// all the documents (ties aside); a shard that cannot be read leaves the others' text; a missing or
// malformed manifest leaves ids and titles; an older bundle's search.json (the array of documents) is
// read as one shard. In node no worker starts, so openSearch takes the main-thread path, the fallback,
// which fetches in the same order and merges in chunks; three cases stand a worker in, which fails after
// the light index (before the manifest, with some shards in, with every shard in): the text state counts
// all the text lost and the documents indexed as the light index's again, and the queries after that are
// answered (DD-394). Every input is built here.
//
// The site module is loaded by a computed path: it is type-checked by the app config (its imports
// use the site's path aliases), not by this one.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { shardSearch } from '../../extractor/search-shards.ts';
import type { Entity, EntityId, Lifecycle, SearchDoc, SearchManifest } from '../../shared/model.ts';

interface Hit { id: EntityId; kind: string; title: string; score: number }
interface RankSource { byId: ReadonlyMap<EntityId, Entity>; get(id: EntityId | undefined): Entity | undefined }
type Row = [EntityId, string, string, string | undefined, Lifecycle?];
interface Engine {
  search(query: string, limit: number, opts?: { frozen?: boolean }): Hit[];
  readonly size: number;
  merge(docs: readonly SearchDoc[], chunked?: boolean): Promise<void>;
  settle(): Promise<void>;
}
interface TextState { started: boolean; loaded: number; total: number; failed: number; textMissing: boolean; done: boolean; size: number }
interface SearchIndex {
  search(query: string, limit?: number, opts?: { frozen?: boolean }): Promise<Hit[]>;
  offMainThread: boolean;
  loadText(): void;
  text(): TextState;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}
interface SearchModule {
  createEngine(docs: SearchDoc[], rows: Row[], chunked?: boolean): Promise<Engine>;
  entityRows(atlas: RankSource): Row[];
  loadText(engine: Engine, url: string, report: (s: Omit<TextState, 'started' | 'size'>) => void, chunked?: boolean): Promise<void>;
  openSearch(atlas: RankSource, url: string, signal?: AbortSignal): Promise<SearchIndex>;
  SHARD_FETCHES: number;
}

const SITE_SEARCH = new URL('../../src/data/search.ts', import.meta.url).pathname;
const { createEngine, entityRows, loadText, openSearch, SHARD_FETCHES } = (await import(/* @vite-ignore */ SITE_SEARCH)) as SearchModule;

// ---- the sample: two stages, ADRs, PRs and documents, in shards of a small limit

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const entities: Entity[] = [
  e({ id: 'koine@0.3', kind: 'version', project: 'koine', title: 'koine 0.3', version: '0.3', phase: 'active' }),
  e({ id: 'koine@0.2', kind: 'version', project: 'koine', title: 'koine 0.2', version: '0.2', phase: 'done' }),
  e({ id: 'koine/0.3/A04/T05', kind: 'task', project: 'koine', title: '搜索索引的分片', version: 'koine@0.3' }),
  e({ id: 'koine/0.3/A04/T04', kind: 'task', project: 'koine', title: '并行作业', version: 'koine@0.3' }),
  e({ id: 'koine/0.2/A01/T03', kind: 'task', project: 'koine', title: '消掉 warning search-budget', version: 'koine@0.2' }),
  e({ id: 'DD-380', kind: 'finding', project: 'koine', title: 'DD-380', version: 'koine@0.3' }),
  e({ id: 'DD-117', kind: 'finding', project: 'koine', title: 'DD-117', version: 'koine@0.2' }),
  e({ id: 'ADR-0040', kind: 'adr', title: '分片的取法', number: 40 }),
  e({ id: 'ADR-0101', kind: 'adr', title: '并行作业的决定', number: 101 }),
  e({ id: 'casxi-build#1290', kind: 'pr', title: 'ci: split the job check', project: 'koine' }),
  e({ id: 'docs/governance/x.md', kind: 'doc', title: '规则页', lifecycle: 'active' }),
  e({ id: 'progress/history/cas/old.md', kind: 'record', title: '归档记录', lifecycle: 'archived', tasks: [] }),
  e({ id: 'koine/0.3/A04', kind: 'milestone', project: 'koine', title: '预留', version: 'koine@0.3' }),
];
const byId = new Map(entities.map(x => [x.id, x]));
const atlas: RankSource = { byId, get: id => (id === undefined ? undefined : byId.get(id)) };
const words = ['分片 平衡 清单', 'Worker MiniSearch 合并', '上限 字节 预算', 'Charon Aeneas 证明', '调度 规则 正文', 'WebKit 内存 触屏'];
const docs: SearchDoc[] = [
  ...entities.map((x, i) => ({ id: x.id, kind: x.kind, title: x.title, text: `${words[i % words.length]} 第${i}份 ${x.id.length > 12 ? 'Groebner' : 'oklch'}` })),
  { id: 'plans/y.md', kind: 'doc', title: '没有实体的文档', text: '分片 HarfBuzz 字形' },
];
const { manifest, docs: parts } = shardSearch(entities, docs, 260);
const QUERIES = ['分片', 'Groebner', 'oklch', 'Charon', '调度 规则', 'WebKit', 'HarfBuzz', '归档', 'koine', '搜索索引', 'Work', '上限 字节 预算 证明'];

/** Hit ids, sorted inside every run of equal scores (an index built in another order may order ties otherwise). */
function norm(hits: Hit[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < hits.length;) {
    let j = i;
    while (j < hits.length && hits[j].score === hits[i].score) j++;
    out.push(...hits.slice(i, j).map(h => h.id).sort());
    i = j;
  }
  return out;
}

// ---- a fetch that serves the bundle, records the requests and holds each until released

const BASE = 'https://atlas.test/data/';
interface Served { status?: number; body?: string }
function serve(files: Record<string, Served>, opts: { hold?: boolean } = {}) {
  const requests: string[] = [];
  let inFlight = 0, most = 0;
  const held: (() => void)[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    requests.push(url.slice(BASE.length));
    inFlight++;
    most = Math.max(most, inFlight);
    if (opts.hold) await new Promise<void>(resolve => held.push(resolve));
    else await new Promise(resolve => setTimeout(resolve, 1));
    inFlight--;
    const f = files[url.slice(BASE.length)] ?? { status: 404, body: '' };
    return new Response(f.body ?? '', { status: f.status ?? 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return {
    requests,
    most: () => most,
    /** Release the oldest held request. */
    release: () => held.shift()?.(),
    held: () => held.length,
  };
}
const bundle = (over: Record<string, Served> = {}): Record<string, Served> => ({
  'search.json': { body: JSON.stringify(manifest) },
  ...Object.fromEntries(manifest.shards.map((s, i) => [s.file, { body: JSON.stringify(parts[i]) }])),
  ...over,
});
const settle = (index: SearchIndex) => new Promise<TextState>(resolve => {
  const check = () => {
    if (index.text().done) {
      off();
      resolve(index.text());
    }
  };
  const off = index.subscribe(check);
  check();
});
const tick = () => new Promise(resolve => setTimeout(resolve, 5));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the sample', () => {
  it('has several shards, stages first and closed stages last', () => {
    expect(manifest.shards.length).toBeGreaterThan(4);
    expect(manifest.shards[0].group).toBe('koine@0.3');
    expect(manifest.shards.at(-1)!.group).toBe('koine@0.2');
  });
});

describe('merging the shards', () => {
  it('gives the hits of one index over all the documents once every shard is in', async () => {
    const whole = await createEngine(docs, entityRows(atlas));
    const engine = await createEngine([], entityRows(atlas));
    // Ids and titles only, before any shard.
    expect(norm(engine.search('搜索索引', 80))).toEqual(['koine/0.3/A04/T05']);
    expect(engine.search('Groebner', 80)).toEqual([]);
    for (const p of parts) await engine.merge(p);
    await engine.settle();
    expect(engine.size).toBe(whole.size);
    for (const q of QUERIES) for (const frozen of [false, true]) {
      expect(norm(engine.search(q, 80, { frozen })), `${q} ${frozen}`).toEqual(norm(whole.search(q, 80, { frozen })));
      expect(engine.search(q, 80, { frozen }).map(h => h.score), q).toEqual(whole.search(q, 80, { frozen }).map(h => h.score));
    }
    expect(engine.search('HarfBuzz', 80).map(h => h.id)).toEqual(['plans/y.md']);
  });

  it('counts the shards as they arrive, and keeps the others when one cannot be read', async () => {
    const failing = manifest.shards[1].file;
    serve(bundle({ [failing]: { status: 404 } }));
    const engine = await createEngine([], entityRows(atlas));
    const seen: string[] = [];
    await loadText(engine, `${BASE}search.json`, s => seen.push(`${s.loaded}/${s.total}/${s.failed}${s.done ? ' done' : ''}${s.textMissing ? ' missing' : ''}`));
    const n = manifest.shards.length;
    expect(seen[0]).toBe(`0/${n}/0`);
    expect(seen.at(-1)).toBe(`${n - 1}/${n}/1 done`);
    expect(seen).toHaveLength(n + 2);
    // Every shard but the failed one gives its text.
    const lost = new Set(parts[1].map(d => d.id));
    for (const [i, p] of parts.entries()) {
      if (i === 1) continue;
      for (const d of p) if (!lost.has(d.id)) expect(engine.search(d.text.split(' ')[0], 80, { frozen: true }).some(h => h.id === d.id), d.id).toBe(true);
    }
    // The entities of the failed shard are still found by id and title.
    for (const d of parts[1]) expect(engine.search(d.title, 80, { frozen: true }).some(h => h.id === d.id), d.id).toBe(true);
  });

  it('reads a shard that is an HTML page, bad JSON or not an array of documents as failed', async () => {
    serve(bundle({
      [manifest.shards[0].file]: { body: '<!doctype html><html></html>' },
      [manifest.shards[1].file]: { body: '[{"id":' },
      [manifest.shards[2].file]: { body: '{"id":"x","text":"y"}' },
      [manifest.shards[3].file]: { body: '[{"id":"x"}]' },
    }));
    const engine = await createEngine([], entityRows(atlas));
    let last: Omit<TextState, 'started' | 'size'> | undefined;
    await loadText(engine, `${BASE}search.json`, s => (last = s));
    expect(last).toEqual({ loaded: manifest.shards.length - 4, total: manifest.shards.length, failed: 4, textMissing: false, done: true });
  });
});

describe('fetching the shards', () => {
  it('fetches nothing for the light index, then the manifest and the shards in its order, at most two at a time', async () => {
    const net = serve(bundle(), { hold: true });
    const index = await openSearch(atlas, `${BASE}search.json`);
    await tick();
    expect(net.requests).toEqual([]);
    expect(index.text()).toMatchObject({ started: false, loaded: 0, total: 0, done: false });
    expect((await index.search('搜索索引')).map(h => h.id)).toEqual(['koine/0.3/A04/T05']);
    index.loadText();
    index.loadText();
    expect(index.text().started).toBe(true);
    await tick();
    expect(net.requests).toEqual(['search.json']);
    net.release();
    await tick();
    expect(net.requests).toEqual(['search.json', ...manifest.shards.slice(0, SHARD_FETCHES).map(s => s.file)]);
    expect(index.text()).toMatchObject({ loaded: 0, total: manifest.shards.length, done: false });
    // Each answer lets the next request go, in the manifest's order.
    for (let i = 0; i < manifest.shards.length; i++) {
      net.release();
      await tick();
      await tick();
      expect(index.text().loaded).toBe(i + 1);
    }
    const state = await settle(index);
    expect(state).toMatchObject({ loaded: manifest.shards.length, failed: 0, textMissing: false, done: true });
    expect(net.requests).toEqual(['search.json', ...manifest.shards.map(s => s.file)]);
    expect(net.most()).toBe(SHARD_FETCHES);
    expect(SHARD_FETCHES).toBe(2);
    expect(index.offMainThread).toBe(false);
    expect(norm(await index.search('Groebner', 80))).toEqual(norm((await createEngine(docs, entityRows(atlas))).search('Groebner', 80)));
    index.dispose();
  });

  it('stops fetching when aborted, without another index after it', async () => {
    const net = serve(bundle(), { hold: true });
    const abort = new AbortController();
    const index = await openSearch(atlas, `${BASE}search.json`, abort.signal);
    index.loadText();
    await tick();
    net.release();
    await tick();
    const issued = net.requests.length;
    abort.abort();
    index.dispose();
    while (net.held()) net.release();
    await tick();
    await tick();
    expect(net.requests).toHaveLength(issued);
    expect(index.text().loaded).toBe(0);
    index.loadText();
    await tick();
    expect(net.requests).toHaveLength(issued);
  });
});

describe('older bundles and a missing manifest', () => {
  it('reads an array search.json as one shard, with the hits of an index built over it at once', async () => {
    serve({ 'search.json': { body: JSON.stringify(docs) } });
    const index = await openSearch(atlas, `${BASE}search.json`);
    index.loadText();
    expect(await settle(index)).toMatchObject({ loaded: 1, total: 1, failed: 0, textMissing: false, done: true });
    const whole = await createEngine(docs, entityRows(atlas));
    for (const q of QUERIES) expect(norm(await index.search(q, 80)), q).toEqual(norm(whole.search(q, 80)));
  });

  for (const [what, file] of [
    ['missing', { status: 404 }],
    ['an HTML page', { body: '<!doctype html>' }],
    ['bad JSON', { body: '{"schema":1,' }],
    ['of another schema', { body: JSON.stringify({ ...manifest, schema: 2 }) }],
    ['without shards', { body: JSON.stringify({ schema: 1, limit: 1 }) }],
    ['naming a file outside the search shards', { body: JSON.stringify({ ...manifest, shards: [{ ...manifest.shards[0], file: '../core.json' }] }) }],
  ] as [string, Served][]) {
    it(`keeps ids and titles when the manifest is ${what}`, async () => {
      const net = serve({ 'search.json': file });
      const index = await openSearch(atlas, `${BASE}search.json`);
      index.loadText();
      expect(await settle(index)).toMatchObject({ loaded: 0, total: 0, textMissing: true, done: true });
      expect(net.requests).toEqual(['search.json']);
      expect((await index.search('搜索索引')).map(h => h.id)).toEqual(['koine/0.3/A04/T05']);
      expect(await index.search('Groebner')).toEqual([]);
    });
  }
});

// ---- a module worker stood in (node has none): it answers the build with `ready` and the size of the
// light index (the entities' rows), and `text` with the given state of the shards (nothing when none is
// given). The worker's size also counts the documents without an entity it has merged, as the sample's
// plans/y.md (in a shard before the last): with some shards in, the stand-in has the shards up to that
// one in, so in both states its size is docs.length, more than the light index's (14 and 13 here).

describe('a worker that fails after the light index', () => {
  const n = manifest.shards.length;
  // Shards up to the one with the document without an entity.
  const withDoc = parts.findIndex(p => p.some(d => !byId.has(d.id))) + 1;
  for (const [when, arrived] of [
    ['before the manifest', undefined],
    ['with some shards in', { loaded: withDoc, total: n, failed: 0, textMissing: false, done: false, size: docs.length }],
    ['with every shard in', { loaded: n, total: n, failed: 0, textMissing: false, done: true, size: docs.length }],
  ] as [string, Omit<TextState, 'started'> | undefined][]) {
    it(`answers the queries after a failure ${when} by id and title on the main thread, all the text lost (DD-394)`, async () => {
      expect(withDoc).toBeGreaterThan(0);
      expect(withDoc).toBeLessThan(n);
      const workers: StandIn[] = [];
      let light = -1;
      class StandIn {
        onmessage: ((e: { data: unknown }) => void) | null = null;
        onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
        readonly sent: string[] = [];
        terminated = false;
        constructor() {
          workers.push(this);
        }
        postMessage(m: { type: string; rows?: unknown[] }) {
          this.sent.push(m.type);
          if (m.type === 'build') {
            light = m.rows?.length ?? 0;
            setTimeout(() => this.onmessage?.({ data: { type: 'ready', size: light } }), 0);
          }
          if (m.type === 'text' && arrived) setTimeout(() => this.onmessage?.({ data: { type: 'text', state: arrived } }), 0);
        }
        terminate() {
          this.terminated = true;
        }
      }
      vi.stubGlobal('Worker', StandIn);
      const net = serve(bundle());
      const index = await openSearch(atlas, `${BASE}search.json`);
      expect(index.offMainThread).toBe(true);
      index.loadText();
      await tick();
      expect(index.text()).toMatchObject(arrived ?? { loaded: 0, total: 0, done: false, size: light });
      // With shards in, the worker counts more documents than the light index (so the count below tells).
      if (arrived) expect(arrived.size).toBeGreaterThan(light);
      const [worker] = workers;
      worker.onerror?.({ message: 'out of memory', preventDefault() {} });
      expect(worker.terminated).toBe(true);
      // The merged text went with the worker: the palette says every entity is found by id and title only,
      // and counts the documents of the light index, the entities the fallback indexes.
      expect(index.text()).toMatchObject({ started: true, done: true, textMissing: true, loaded: 0, failed: arrived?.total ?? 0 });
      expect(index.text().size).toBe(light);
      const unsettled = new Promise<'unsettled'>(resolve => setTimeout(() => resolve('unsettled'), 1000));
      const hits = await Promise.race([index.search('搜索索引'), unsettled]);
      expect(hits).not.toBe('unsettled');
      expect((hits as Hit[]).map(h => h.id)).toEqual(['koine/0.3/A04/T05']);
      expect(await index.search('Groebner')).toEqual([]);
      expect(worker.sent).toEqual(['build', 'text']);
      expect(net.requests).toEqual([]);
      index.dispose();
    });
  }
});

describe('the manifest of the sample', () => {
  it('is what the site reads', () => {
    const m: SearchManifest = manifest;
    expect(m.shards.every(s => /^docs\/search-[a-z0-9-]+\.json$/.test(s.file))).toBe(true);
  });
});
