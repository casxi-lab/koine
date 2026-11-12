// Full-text search over entities and documents (MiniSearch), built off the main thread.
//
// `openSearch(atlas, url)` starts a Web Worker that runs this same module: the worker fetches
// search.json itself, adds the id, kind, title and project of every entity (sent by the page;
// search.json carries text only for entities with more to search), builds the index and answers
// queries by message. Queries are coalesced in the worker (only the newest waiting one runs), so
// typing stays responsive on phones. Where a module worker cannot start, the same engine is built
// on the main thread in chunks.
//
// Matching: every query term must match (AND); when that finds fewer than FILL hits and the query
// has three or more terms, documents matching at least two thirds of them follow, so a long
// record whose capped text lacks one term is still found. An exact entity id comes first.
// Tokens (Latin words, CJK bigrams) are those of extractor/lib/search-terms.ts, which also compacts
// search.json, so both sides read text the same way.

import MiniSearch, { type SearchResult } from 'minisearch';
import type { EntityId, EntityKind, ProjectId, SearchDoc } from '@shared/model';
import { isCjkTerm, tokenize } from '../../extractor/lib/search-terms.ts';
import type { Atlas } from './atlas';

export { tokenize };

interface IndexedDoc {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  text: string;
}

export interface SearchHit {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  score: number;
}

export interface SearchIndex {
  search(query: string, limit?: number): Promise<SearchHit[]>;
  /** Documents indexed (every entity, plus documents without one). */
  size: number;
  /** Milliseconds from start to a usable index (fetching search.json included). */
  buildMs: number;
  /** Built in a Web Worker. */
  offMainThread: boolean;
  /** search.json could not be read: only ids and titles are indexed. */
  textMissing: boolean;
  dispose(): void;
}

/** What the index takes from core.json for every entity: id, kind, title, project. */
export type EntityRow = [EntityId, EntityKind, string, ProjectId | undefined];

export function entityRows(atlas: Atlas): EntityRow[] {
  return [...atlas.byId.values()].map(e => [e.id, e.kind, e.title, e.project]);
}

/** AND hits below this number are followed by partial (two-thirds) matches. */
const FILL = 8;

export interface Engine {
  search(query: string, limit: number): SearchHit[];
  size: number;
}

/** Build the index over `rows` (every entity) and `docs` (search.json); `chunked` yields to the event loop. */
export async function createEngine(docs: readonly SearchDoc[], rows: readonly EntityRow[], chunked = false): Promise<Engine> {
  const ms = new MiniSearch<IndexedDoc>({
    idField: 'id',
    fields: ['id', 'title', 'text'],
    storeFields: ['kind', 'title', 'project'],
    tokenize,
    processTerm: t => t,
    searchOptions: {
      tokenize,
      processTerm: t => t.toLowerCase(),
      boost: { id: 3, title: 2 },
      combineWith: 'AND',
      prefix: (term, i, terms) => i === terms.length - 1 || (isCjkTerm(term) && Array.from(term).length === 1),
      fuzzy: term => (!isCjkTerm(term) && term.length > 4 ? 0.15 : false),
    },
  });
  const byId = new Map<EntityId, IndexedDoc>();
  for (const [id, kind, title, project] of rows) byId.set(id, { id, kind, title, ...(project ? { project } : {}), text: '' });
  for (const d of docs) {
    const prev = byId.get(d.id);
    if (prev) prev.text = d.text;
    else byId.set(d.id, { id: d.id, kind: d.kind, title: d.title, ...(d.project ? { project: d.project } : {}), text: d.text });
  }
  const all = [...byId.values()];
  if (chunked) await ms.addAllAsync(all, { chunkSize: 400 });
  else ms.addAll(all);
  const hit = (r: SearchResult): SearchHit => ({
    id: r.id as EntityId, kind: r.kind as EntityKind, title: r.title as string, project: r.project as ProjectId | undefined, score: r.score,
  });
  return {
    size: byId.size,
    search(query, limit) {
      const q = query.trim();
      if (!q) return [];
      const results = ms.search(q);
      const terms = new Set(tokenize(q)).size;
      if (results.length < FILL && terms >= 3) {
        const seen = new Set(results.map(r => r.id));
        const need = Math.ceil((terms * 2) / 3);
        for (const r of ms.search(q, { combineWith: 'OR' })) {
          if (results.length >= limit) break;
          if (!seen.has(r.id) && new Set(r.queryTerms).size >= need) results.push(r);
        }
      }
      return results.slice(0, limit).map(hit);
    },
  };
}

/** search.json, or undefined when it is missing (404, HTML fallback of a dev server, bad JSON). */
async function fetchDocs(url: string): Promise<SearchDoc[] | undefined> {
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) return undefined;
    const text = await res.text();
    if (/^\s*</.test(text)) return undefined;
    return JSON.parse(text) as SearchDoc[];
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------
// Worker protocol

type ToWorker =
  | { type: 'build'; url: string; rows: EntityRow[] }
  | { type: 'search'; id: number; query: string; limit: number };
type FromWorker =
  | { type: 'ready'; size: number; ms: number; textMissing: boolean }
  | { type: 'result'; id: number; hits: SearchHit[] }
  | { type: 'error'; message: string };

interface WorkerScope {
  onmessage: ((e: MessageEvent<ToWorker>) => void) | null;
  postMessage(m: FromWorker): void;
}

const inWorker = typeof document === 'undefined' && 'WorkerGlobalScope' in globalThis;

if (inWorker) {
  const scope = globalThis as unknown as WorkerScope;
  let engine: Engine | undefined;
  let pending: Extract<ToWorker, { type: 'search' }> | undefined;
  let scheduled = false;
  const run = () => {
    scheduled = false;
    const q = pending;
    pending = undefined;
    if (q && engine) scope.postMessage({ type: 'result', id: q.id, hits: engine.search(q.query, q.limit) });
  };
  const schedule = () => {
    if (scheduled || !engine || !pending) return;
    scheduled = true;
    setTimeout(run, 0);
  };
  scope.onmessage = e => {
    const m = e.data;
    if (m.type === 'search') {
      pending = m;
      schedule();
      return;
    }
    const t = performance.now();
    void fetchDocs(m.url).then(async docs => {
      engine = await createEngine(docs ?? [], m.rows);
      scope.postMessage({ type: 'ready', size: engine.size, ms: performance.now() - t, textMissing: !docs });
      schedule();
    }).catch((err: unknown) => scope.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) }));
  };
}

// ---------------------------------------------------------------------------------------------
// Page side

/** Exact entity id first (typed or pasted ids). */
function withExact(atlas: Atlas, query: string, hits: SearchHit[]): SearchHit[] {
  const q = query.trim();
  const exact = atlas.get(q) ?? atlas.get(q.replace(/\s+/g, ''));
  if (!exact) return hits;
  return [
    { id: exact.id, kind: exact.kind, title: exact.title, project: exact.project, score: Infinity },
    ...hits.filter(h => h.id !== exact.id),
  ];
}

function startWorker(): Worker | undefined {
  try {
    return new Worker(new URL('./search.ts', import.meta.url), { type: 'module', name: 'atlas-search' });
  } catch {
    return undefined;
  }
}

/** The index in a worker; rejects when the worker cannot start or fails to build. */
function workerIndex(atlas: Atlas, url: string, started: number): Promise<SearchIndex> {
  return new Promise((resolve, reject) => {
    const worker = startWorker();
    if (!worker) {
      reject(new Error('no module worker'));
      return;
    }
    let seq = 0;
    const waiting = new Map<number, (hits: SearchHit[]) => void>();
    worker.onerror = e => {
      e.preventDefault();
      worker.terminate();
      for (const done of waiting.values()) done([]);
      waiting.clear();
      reject(new Error(e.message || 'search worker failed'));
    };
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type === 'error') {
        worker.terminate();
        reject(new Error(m.message));
      } else if (m.type === 'ready') {
        resolve({
          size: m.size,
          buildMs: performance.now() - started,
          offMainThread: true,
          textMissing: m.textMissing,
          search(query, limit = 60) {
            if (!query.trim()) return Promise.resolve([]);
            const id = ++seq;
            return new Promise(res => {
              waiting.set(id, hits => res(withExact(atlas, query, hits)));
              worker.postMessage({ type: 'search', id, query, limit } satisfies ToWorker);
            });
          },
          dispose: () => worker.terminate(),
        });
      } else {
        // The worker skips superseded queries: settle them with the newest result.
        for (const [id, done] of waiting) {
          if (id > m.id) continue;
          waiting.delete(id);
          done(m.hits);
        }
      }
    };
    worker.postMessage({ type: 'build', url, rows: entityRows(atlas) } satisfies ToWorker);
  });
}

/** The index on the main thread, built in chunks (fallback when no worker can run). */
async function mainThreadIndex(atlas: Atlas, url: string, started: number): Promise<SearchIndex> {
  const docs = await fetchDocs(url);
  const engine = await createEngine(docs ?? [], entityRows(atlas), true);
  return {
    size: engine.size,
    buildMs: performance.now() - started,
    offMainThread: false,
    textMissing: !docs,
    search: async (query, limit = 60) => withExact(atlas, query, engine.search(query, limit)),
    dispose: () => {},
  };
}

/** Build the search index for `atlas` from the search documents at `url` (data/search.json). */
export function openSearch(atlas: Atlas, url: string): Promise<SearchIndex> {
  const started = performance.now();
  return workerIndex(atlas, url, started).catch(() => mainThreadIndex(atlas, url, started));
}
