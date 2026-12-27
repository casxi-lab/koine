// A search index that is let go of (src/data/search.ts, src/components/CommandPalette.tsx; koine/0.4/A00/T03 D4 and DD-395):
// when the page goes over to new data, and when the palette closes on a touch device. A worker is stood in for, as node starts
// none; the shards and the worker's end after a failure are in search-shards.test.ts.

import { createHash } from 'node:crypto';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { core } from '../fixtures/board/sample.ts';

interface Hit { id: string }
interface SearchIndex { search(query: string): Promise<Hit[]>; loadText(): void; dispose(): void }
interface Atlas { core: Core }
interface DataModule {
  atlasResource: { get(): { value?: Atlas }; load(): Promise<Atlas> };
  update: { start(by: object): void; follow(served: object): void };
}
interface Answer { index?: SearchIndex; query: string; frozen: boolean; hits: unknown[] }
interface PaletteModule { answerOf(last: Answer, index: SearchIndex | undefined): Answer; warmSearch(atlas: Atlas, text?: boolean): Promise<SearchIndex> }
// Variables, as in bundle-session.test.ts.
const SEARCH = '../../src/data/search.ts', PALETTE = '../../src/components/CommandPalette.tsx', DATA = '../../src/data/index.ts';

type Message = { type: string; id?: number; url?: string; named?: Record<string, string> };
/** The workers started: what each was sent, and whether it was ended. It answers a build; the test answers the rest. */
let workers: StandIn[] = [];
class StandIn {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string; preventDefault(): void }) => void) | null = null;
  readonly sent: Message[] = [];
  ended = false;
  constructor() {
    workers.push(this);
  }
  postMessage(m: Message) {
    this.sent.push(m);
    if (m.type === 'build') queueMicrotask(() => this.onmessage?.({ data: { type: 'ready', size: 3 } }));
  }
  terminate() {
    this.ended = true;
  }
  types = () => this.sent.map(m => m.type);
}
const turns = async () => {
  for (let n = 0; n < 50; n++) await new Promise(resolve => setTimeout(resolve, 0));
};
/** What a promise gives by now. */
const soon = async (p: Promise<Hit[]>) => {
  const ids = p.then(hits => hits.map(h => h.id));
  await turns();
  return Promise.race([ids, Promise.resolve('left hanging')]);
};

beforeEach(() => {
  workers = [];
  vi.resetModules();
  vi.stubGlobal('Worker', StandIn);
});
afterEach(() => void vi.unstubAllGlobals());

describe('an index that was released', () => {
  const task = { id: 'koine/0.4/A00/T03', kind: 'task', project: 'koine', title: '数据的切换' };
  const atlas = { byId: new Map([[task.id, task]]), get: (id?: string) => (id === task.id ? task : undefined) };
  const open = async (signal?: AbortSignal) => {
    const { openSearch } = (await import(SEARCH)) as { openSearch(atlas: object, url: string, signal?: AbortSignal): Promise<SearchIndex> };
    return openSearch(atlas, 'http://x/data/search.json', signal);
  };

  it('case 21: answers with the entities the query names, what was asked before (P3) and what is asked then (P4)', async () => {
    const abort = new AbortController();
    for (const release of [(index: SearchIndex) => index.dispose(), () => abort.abort()]) {
      const index = await open(abort.signal);
      const asked = [index.search('A00/T03'), index.search('切换')];
      expect(await soon(asked[0])).toBe('left hanging'); // the worker has not answered
      release(index);
      expect([await soon(asked[0]), await soon(asked[1])]).toEqual([[task.id], []]);
      expect([await soon(index.search('A00/T03')), await soon(index.search('切换'))]).toEqual([[task.id], []]);
      index.loadText();
      const worker = workers.at(-1)!;
      expect([worker.ended, worker.types()]).toEqual([true, ['build', 'search', 'search']]); // nothing goes to an ended worker
    }
  });

  it('case 22: after a failure of its worker too, without another index for it (P5)', async () => {
    const index = await open(), fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    workers[0].onerror?.({ message: 'out of memory', preventDefault() {} });
    index.dispose();
    expect(await soon(index.search('A00/T03'))).toEqual([task.id]);
    // The index on the main thread, which a failure leads to, would have found this by a word of its title.
    expect(await soon(index.search('数据'))).toEqual([]);
    expect(workers.length).toBe(1);
  });
});

describe('case 20: new data in the page', () => {
  const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
  /** A page whose server has its second bundle: the search's files of it by name, and what makes the page go over. */
  async function page() {
    let made = 1;
    const files = () => {
      const all: Record<string, string> = { 'core.json': JSON.stringify({ ...core, generatedAt: `t${made}` }), 'search.json': `{"of":${made}}`, 'docs/search-koine-0-4.json': `[${made}]`, 'docs/krepi.json': '{}' };
      return { ...all, 'manifest.json': JSON.stringify({ files: Object.entries(all).map(([file, text]) => ({ file, bytes: text.length, sha256: sha256(text) })) }) } as Record<string, string>;
    };
    vi.stubGlobal('window', { location: { href: 'http://x/tasks', pathname: '/tasks', search: '' }, matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
    vi.stubGlobal('fetch', async (url: string) => {
      const { pathname, searchParams } = new URL(url, 'http://x'), text = files()[pathname.replace('/data/', '')];
      return searchParams.has('from') ? new Response(null, { status: 404 }) : new Response(text, { headers: { etag: `W/"${sha256(text)}"` } });
    });
    const { atlasResource, update } = (await import(DATA)) as DataModule;
    const { answerOf, warmSearch } = (await import(PALETTE)) as PaletteModule;
    update.start({ stale: () => false, visible: { get: () => true, subscribe: () => () => {} } });
    const next = async () => {
      made++;
      update.follow({ manifest: sha256(files()['manifest.json']), generatedAt: `t${made}` });
      await vi.waitFor(() => expect(atlasResource.get().value?.core.generatedAt).toBe(`t${made}`), 5000);
      return { atlas: atlasResource.get().value!, named: { 'search.json': sha256(files()['search.json']), 'docs/search-koine-0-4.json': sha256(files()['docs/search-koine-0-4.json']) } };
    };
    return { atlas: await atlasResource.load(), atlasResource, answerOf, warmSearch, next };
  }

  it('the text was loaded: the old worker is ended, and the new index loads the text of the same bundle', async () => {
    const { atlas, warmSearch, next } = await page();
    void warmSearch(atlas);
    const index = await warmSearch(atlas, true); // the palette opens
    await turns();
    expect(workers.map(w => w.types())).toEqual([['build', 'text']]);
    expect(workers[0].sent[1]).toMatchObject({ url: 'http://x/data/search.json', named: undefined });
    const { atlas: now, named } = await next();
    const newer = await warmSearch(now); // the shell and the palette do this for each atlas
    await turns();
    expect(newer).not.toBe(index);
    expect(workers.map(w => [w.ended, w.types()])).toEqual([[true, ['build', 'text']], [false, ['build', 'text']]]);
    expect(workers[1].sent[1]).toMatchObject({ url: 'http://x/data/search.json', named });
    void newer.search('T03');
    expect(workers[1].types()).toEqual(['build', 'text', 'search']);
  });

  it('nothing keeps the old data or its index, a palette that has shown an answer of it neither', async () => {
    const { atlasResource, answerOf, warmSearch, next } = await page();
    const old = [new WeakRef(atlasResource.get().value!), new WeakRef(await warmSearch(atlasResource.get().value!, true))];
    void (await warmSearch(atlasResource.get().value!)).search('T03');
    let answer: Answer = { index: await warmSearch(atlasResource.get().value!), query: 'T03', frozen: false, hits: [] };
    const { hits } = answer;
    answer = answerOf(answer, await warmSearch((await next()).atlas));
    // The hits stay on screen, as those of no query, until the new index has answered.
    expect([answer.query, answer.hits === hits, answerOf(answer, answer.index) === answer]).toEqual(['', true, true]);
    expect(answerOf(answer, undefined)).toEqual({ query: '', frozen: false, hits: [] });
    workers.shift();
    setFlagsFromString('--expose-gc');
    const collect = runInNewContext('gc') as () => void;
    await vi.waitFor(() => {
      collect();
      expect(old.map(ref => ref.deref() === undefined)).toEqual([true, true]);
    }, 5000);
  });

  it('the text was not loaded: nor is it then, until the palette opens', async () => {
    const { atlas, warmSearch, next } = await page();
    await warmSearch(atlas);
    const { atlas: now, named } = await next();
    await warmSearch(now);
    await turns();
    expect(workers.map(w => [w.ended, w.types()])).toEqual([[true, ['build']], [false, ['build']]]);
    await warmSearch(now, true);
    await turns();
    expect(workers[1].sent[1]).toMatchObject({ type: 'text', named });
  });
});
