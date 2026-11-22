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
// record whose capped text lacks one term is still found.
//
// Lifecycle (koine's docs/governance/documents.md#生命周期): frozen and archived documents are left
// out of the results unless the query asks for them (`SearchOptions.frozen`); a hit carries its
// document's lifecycle, so a legacy one can be marked.
//
// Ranking (`rankHits`, on the page, which holds the atlas): entities the query names come before the
// text hits — an exact id in any case, the short forms the site prints on its chips ("F04/T08",
// "krepi F04/T08", "kosmo 0.1", "ADR-40", "PR 338", "#338", "KD61", a commit SHA prefix), then an
// exact title. Several entities named by one short form are ordered current work first (active,
// planned, future, done, frozen versions; tasks before milestones before criteria).
// Tokens (Latin words, CJK bigrams) are those of extractor/lib/search-terms.ts, which also compacts
// search.json, so both sides read text the same way.

import MiniSearch, { type SearchResult } from 'minisearch';
import { HIDDEN_LIFECYCLES, type DocFields, type Entity, type EntityId, type EntityKind, type Lifecycle, type Phase, type ProjectId, type SearchDoc } from '@shared/model';
import { isCjkTerm, tokenize } from '../../extractor/lib/search-terms.ts';
import type { Atlas } from './atlas';

export { tokenize };

interface IndexedDoc {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  lifecycle?: Lifecycle;
  text: string;
}

export interface SearchHit {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  /** The document's lifecycle (documents only). */
  lifecycle?: Lifecycle;
  score: number;
}

export interface SearchOptions {
  /** Also return frozen and archived documents (left out by default). */
  frozen?: boolean;
}

/** Whether the default reading leaves an entity or hit out of the results (a frozen or archived document). */
export const hiddenByDefault = (x: { lifecycle?: Lifecycle }) => x.lifecycle !== undefined && HIDDEN_LIFECYCLES.has(x.lifecycle);

export interface SearchIndex {
  search(query: string, limit?: number, opts?: SearchOptions): Promise<SearchHit[]>;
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

/** What the index takes from core.json for every entity: id, kind, title, project, and a document's lifecycle. */
export type EntityRow = [EntityId, EntityKind, string, ProjectId | undefined, Lifecycle?];

export function entityRows(atlas: Atlas): EntityRow[] {
  return [...atlas.byId.values()].map(e => {
    const lifecycle = (e as Partial<DocFields>).lifecycle;
    return lifecycle ? [e.id, e.kind, e.title, e.project, lifecycle] : [e.id, e.kind, e.title, e.project];
  });
}

/** AND hits below this number are followed by partial (two-thirds) matches. */
const FILL = 8;

export interface Engine {
  search(query: string, limit: number, opts?: SearchOptions): SearchHit[];
  size: number;
}

/**
 * Build the index over `rows` (every entity) and `docs` (search.json); `chunked` yields to the event
 * loop between chunks, and `signal` stops a chunked build there.
 */
export async function createEngine(
  docs: readonly SearchDoc[],
  rows: readonly EntityRow[],
  chunked = false,
  signal?: AbortSignal,
): Promise<Engine> {
  const ms = new MiniSearch<IndexedDoc>({
    idField: 'id',
    fields: ['id', 'title', 'text'],
    storeFields: ['kind', 'title', 'project', 'lifecycle'],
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
  for (const [id, kind, title, project, lifecycle] of rows) byId.set(id, { id, kind, title, ...(project ? { project } : {}), ...(lifecycle ? { lifecycle } : {}), text: '' });
  for (const d of docs) {
    const prev = byId.get(d.id);
    if (prev) prev.text = d.text;
    else byId.set(d.id, { id: d.id, kind: d.kind, title: d.title, ...(d.project ? { project: d.project } : {}), text: d.text });
  }
  const all = [...byId.values()];
  if (chunked) {
    for (let i = 0; i < all.length; i += 400) {
      signal?.throwIfAborted();
      ms.addAll(all.slice(i, i + 400));
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  } else ms.addAll(all);
  const hit = (r: SearchResult): SearchHit => ({
    id: r.id as EntityId, kind: r.kind as EntityKind, title: r.title as string, project: r.project as ProjectId | undefined,
    ...(r.lifecycle ? { lifecycle: r.lifecycle as Lifecycle } : {}), score: r.score,
  });
  return {
    size: byId.size,
    search(query, limit, opts = {}) {
      const q = query.trim();
      if (!q) return [];
      const filter = opts.frozen ? undefined : (r: SearchResult) => !hiddenByDefault(r as { lifecycle?: Lifecycle });
      const results = ms.search(q, filter ? { filter } : {});
      const terms = new Set(tokenize(q)).size;
      if (results.length < FILL && terms >= 3) {
        const seen = new Set(results.map(r => r.id));
        const need = Math.ceil((terms * 2) / 3);
        for (const r of ms.search(q, { combineWith: 'OR', ...(filter ? { filter } : {}) })) {
          if (results.length >= limit) break;
          if (!seen.has(r.id) && new Set(r.queryTerms).size >= need) results.push(r);
        }
      }
      return results.slice(0, limit).map(hit);
    },
  };
}

/**
 * search.json, or undefined when it is missing (404, HTML fallback of a dev server, bad JSON);
 * rejects when `signal` aborts.
 */
async function fetchDocs(url: string, signal?: AbortSignal): Promise<SearchDoc[] | undefined> {
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' }, redirect: 'manual', signal });
    if (!res.ok) return undefined;
    const text = await res.text();
    if (/^\s*</.test(text)) return undefined;
    return JSON.parse(text) as SearchDoc[];
  } catch (err) {
    if (signal?.aborted) throw err;
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------
// Worker protocol

type ToWorker =
  | { type: 'build'; url: string; rows: EntityRow[] }
  | { type: 'search'; id: number; query: string; limit: number; frozen: boolean };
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
    if (q && engine) scope.postMessage({ type: 'result', id: q.id, hits: engine.search(q.query, q.limit, { frozen: q.frozen }) });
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

// ---------------------------------------------------------------------------------------------
// Ranking: entities the query names come first

/** What the ranking reads from the atlas (structural, so tests can pass a small fixture). */
export interface RankSource {
  byId: ReadonlyMap<EntityId, Entity>;
  get(id: EntityId | undefined): Entity | undefined;
}

interface IdIndex {
  /** Lower-cased id → entity (ids typed in any case: "kd-61", "adr-0040"). */
  lower: Map<string, Entity>;
  /** Short work id ("F04", "F04/T08", "F04/T08#D3", also "0.1/F04/T08") → milestones, tasks, criteria. */
  work: Map<string, Entity[]>;
  /** PR number → pull requests of every repository. */
  prs: Map<number, Entity[]>;
  /** Checkpoint or release tag name ("v0.1.0-dev.1") → checkpoints and tags. */
  tags: Map<string, Entity[]>;
  /** Commits by the first 7 characters of their SHA. */
  commits: Map<string, Entity[]>;
  /** Normalised title → entities. */
  titles: Map<string, Entity[]>;
}

const WORK_ID = /^([a-z]+)\/(\d+\.\d+)\/([A-Z]\d{2})(?:\/(T\d{2}))?(?:#(D\d+))?$/;

/** Title or query as compared for an exact match: plain text, lower case, single spaces. */
export function normTitle(s: string): string {
  return s.replace(/[`*_]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
}

const indexes = new WeakMap<RankSource, IdIndex>();

function idIndex(atlas: RankSource): IdIndex {
  const hit = indexes.get(atlas);
  if (hit) return hit;
  const ix: IdIndex = { lower: new Map(), work: new Map(), prs: new Map(), tags: new Map(), commits: new Map(), titles: new Map() };
  const push = <K>(m: Map<K, Entity[]>, k: K, e: Entity) => {
    const a = m.get(k);
    if (a) a.push(e);
    else m.set(k, [e]);
  };
  for (const e of atlas.byId.values()) {
    if (!ix.lower.has(e.id.toLowerCase())) ix.lower.set(e.id.toLowerCase(), e);
    const t = normTitle(e.title);
    if (t) push(ix.titles, t, e);
    const w = WORK_ID.exec(e.id);
    if (w) {
      const [, , stage, ms, task, crit] = w;
      const short = `${ms}${task ? `/${task}` : ''}${crit ? `#${crit}` : ''}`;
      push(ix.work, short, e);
      push(ix.work, `${stage}/${short}`, e);
    } else if (e.kind === 'pr') {
      push(ix.prs, (e as Extract<Entity, { kind: 'pr' }>).number, e);
    } else if (e.kind === 'checkpoint') {
      push(ix.tags, (e as Extract<Entity, { kind: 'checkpoint' }>).tag.toLowerCase(), e);
    } else if (e.kind === 'tag') {
      push(ix.tags, (e as Extract<Entity, { kind: 'tag' }>).name.toLowerCase(), e);
    } else if (e.kind === 'commit') {
      push(ix.commits, (e as Extract<Entity, { kind: 'commit' }>).sha.slice(0, 7).toLowerCase(), e);
    }
  }
  indexes.set(atlas, ix);
  return ix;
}

const PHASE_RANK: Record<Phase, number> = { active: 0, planned: 1, future: 2, done: 3, frozen: 4 };
const STATE_RANK: Record<string, number> = { active: 0, planned: 1, 'repo-only': 2, frozen: 4, archived: 5 };
const KIND_RANK: Partial<Record<EntityKind, number>> = { project: 0, version: 1, task: 2, milestone: 3, checkpoint: 4, pr: 5, criterion: 6 };

/** How current an entity's work is (0 = the active version of an active project). */
function currency(atlas: RankSource, e: Entity): number {
  let version: EntityId | undefined;
  if (e.kind === 'version') version = e.id;
  else if (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'checkpoint') version = e.version;
  else if (e.kind === 'criterion') version = (atlas.get(e.task) as { version?: EntityId } | undefined)?.version;
  const v = atlas.get(version);
  if (v?.kind === 'version') return PHASE_RANK[v.phase] ?? 3;
  const p = atlas.get(e.project);
  return p?.kind === 'project' ? STATE_RANK[p.state] ?? 3 : 3;
}

/** Current work first; pull requests of casxi-build (the "PR #n" of the plans) before the components'. */
function byCurrency(atlas: RankSource, list: Entity[]): Entity[] {
  const key = (e: Entity) => [e.kind === 'pr' && e.repo !== 'casxi-build' ? 1 : 0, currency(atlas, e), KIND_RANK[e.kind] ?? 9] as const;
  return [...list].sort((a, b) => {
    const x = key(a), y = key(b);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a.id.localeCompare(b.id, undefined, { numeric: true });
  });
}

/**
 * Entities the query names, best first: the exact id (any case, spaces dropped), then short forms
 * of ids, then entities whose title is exactly the query.
 */
export function namedBy(atlas: RankSource, query: string): Entity[] {
  const q = query.trim().replace(/\s+/g, ' ');
  if (!q) return [];
  const ix = idIndex(atlas);
  const out: Entity[] = [];
  const add = (es: Entity[] | Entity | undefined) => {
    for (const e of Array.isArray(es) ? es : es ? [es] : []) if (!out.includes(e)) out.push(e);
  };
  const compact = q.replace(/\s+/g, '');
  add(atlas.get(q) ?? atlas.get(compact) ?? ix.lower.get(q.toLowerCase()) ?? ix.lower.get(compact.toLowerCase()));

  // Work ids: "F04/T08", "krepi F04/T08", "krepi 0.1 F04/T08", "0.1/F04/T08", "F04/T08 D3", "F04".
  const w = /^(?:([a-z]+)[\s/@]*)?(?:(\d+\.\d+)[\s/]*)?([a-z]\d{2})(?:\s*\/\s*(t\d{2}))?(?:\s*#?\s*(d\d+))?$/i.exec(q);
  if (w) {
    const [, project, stage, ms, task, crit] = w;
    const short = `${ms.toUpperCase()}${task ? `/${task.toUpperCase()}` : ''}${crit ? `#${crit.toUpperCase()}` : ''}`;
    const found = (ix.work.get(stage ? `${stage}/${short}` : short) ?? []).filter(e => !project || e.project === project.toLowerCase());
    add(byCurrency(atlas, found));
  }
  // Versions: "kosmo 0.1", "kyto 0.2" (also the open-ended "kyto@0.2+").
  const v = /^([a-z]+)[\s@]*(\d+\.\d+)(\+?)$/i.exec(q);
  if (v) {
    const id = `${v[1].toLowerCase()}@${v[2]}`;
    add(atlas.get(id + v[3]) ?? atlas.get(id) ?? atlas.get(`${id}+`));
  }
  // Checkpoints and tags: "v0.1.0-dev.1", "krepi v0.1.0-dev.1".
  const t = /^(?:([a-z-]+)[\s@/]+)?(v\d+\.\d+\.\d+(?:-[\w.]+)?)$/i.exec(q);
  if (t) add(byCurrency(atlas, (ix.tags.get(t[2].toLowerCase()) ?? []).filter(e => !t[1] || e.project === t[1].toLowerCase() || (e.kind === 'tag' && e.repo === t[1].toLowerCase()))));
  // ADRs: "ADR-40", "adr 40", "ADR40", "ADR-40#3".
  const a = /^adr[\s-]*(\d{1,4})(?:\s*#\s*(\S+))?$/i.exec(q);
  if (a) {
    const adr = `ADR-${a[1].padStart(4, '0')}`;
    add(a[2] ? atlas.get(`${adr}#${a[2]}`) ?? atlas.get(adr) : atlas.get(adr));
  }
  // Pull requests: "PR 338", "pr#338", "#338" (casxi-build first, then the component repositories).
  const pr = /^(?:pr\s*#?\s*|#\s*)(\d+)$/i.exec(q);
  if (pr) add(byCurrency(atlas, ix.prs.get(Number(pr[1])) ?? []));
  // Register numbers without the hyphen or padding: "KD61", "cap1", "R3".
  const r = /^([a-z]{1,3})-?(\d{1,4})$/i.exec(q);
  if (r) {
    const head = r[1].toUpperCase();
    add(atlas.get(`${head}-${r[2]}`) ?? atlas.get(`${head}-${r[2].padStart(2, '0')}`) ?? atlas.get(`${head}${r[2].padStart(2, '0')}`));
  }
  // Commits by SHA prefix.
  if (/^[0-9a-f]{7,40}$/i.test(q)) add((ix.commits.get(q.slice(0, 7).toLowerCase()) ?? []).filter(e => e.kind === 'commit' && e.sha.toLowerCase().startsWith(q.toLowerCase())));
  // Exact titles.
  add(byCurrency(atlas, ix.titles.get(normTitle(q)) ?? []));
  return out;
}

/**
 * The search hits with the entities the query names moved to the front; frozen and archived
 * documents among those only when `opts.frozen` asks for them, as for the hits.
 */
export function rankHits(atlas: RankSource, query: string, hits: SearchHit[], opts: SearchOptions = {}): SearchHit[] {
  const named = namedBy(atlas, query)
    .map(e => ({ e, lifecycle: (e as Partial<DocFields>).lifecycle }))
    .filter(x => opts.frozen || !hiddenByDefault(x));
  if (!named.length) return hits;
  const first = new Set(named.map(x => x.e.id));
  return [
    ...named.map(({ e, lifecycle }) => ({ id: e.id, kind: e.kind, title: e.title, project: e.project, ...(lifecycle ? { lifecycle } : {}), score: Infinity })),
    ...hits.filter(h => !first.has(h.id)),
  ];
}

function startWorker(): Worker | undefined {
  try {
    return new Worker(new URL('./search.ts', import.meta.url), { type: 'module', name: 'atlas-search' });
  } catch {
    return undefined;
  }
}

/** The index in a worker; rejects when the worker cannot start, fails to build or is aborted. */
function workerIndex(atlas: Atlas, url: string, started: number, signal?: AbortSignal): Promise<SearchIndex> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const worker = startWorker();
    if (!worker) {
      reject(new Error('no module worker'));
      return;
    }
    // Aborting ends the worker at once, also in the middle of a build.
    const abort = () => {
      worker.terminate();
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', abort, { once: true });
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
        signal?.removeEventListener('abort', abort);
        resolve({
          size: m.size,
          buildMs: performance.now() - started,
          offMainThread: true,
          textMissing: m.textMissing,
          search(query, limit = 60, opts = {}) {
            if (!query.trim()) return Promise.resolve([]);
            const id = ++seq;
            return new Promise(res => {
              waiting.set(id, hits => res(rankHits(atlas, query, hits, opts)));
              worker.postMessage({ type: 'search', id, query, limit, frozen: !!opts.frozen } satisfies ToWorker);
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

/**
 * The index on the main thread, built in chunks (fallback when no worker can run). `signal` stops
 * the fetch or the build; dispose drops the engine, so a released index holds no memory.
 */
async function mainThreadIndex(atlas: Atlas, url: string, started: number, signal?: AbortSignal): Promise<SearchIndex> {
  const docs = await fetchDocs(url, signal);
  signal?.throwIfAborted();
  let engine: Engine | undefined = await createEngine(docs ?? [], entityRows(atlas), true, signal);
  const size = engine.size;
  return {
    size,
    buildMs: performance.now() - started,
    offMainThread: false,
    textMissing: !docs,
    search: async (query, limit = 60, opts = {}) => (engine ? rankHits(atlas, query, engine.search(query, limit, opts), opts) : []),
    dispose: () => {
      engine = undefined;
    },
  };
}

/**
 * Build the search index for `atlas` from the search documents at `url` (data/search.json).
 * `signal` cancels a build that is still running; an aborted build never falls back to the main thread.
 */
export function openSearch(atlas: Atlas, url: string, signal?: AbortSignal): Promise<SearchIndex> {
  const started = performance.now();
  return workerIndex(atlas, url, started, signal).catch((err: unknown) =>
    signal?.aborted ? Promise.reject(err) : mainThreadIndex(atlas, url, started, signal),
  );
}
