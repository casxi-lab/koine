// Full-text search over entities and documents (MiniSearch), built off the main thread.
//
// `openSearch(atlas, url, files)` starts a Web Worker that runs this same module. The worker first indexes
// the id, kind, title and project of every entity (sent by the page): this light index finds ids
// and titles at once and fetches nothing. `loadText()` (the palette calls it when it opens) then has
// the worker fetch the search manifest at `url` (data/search.json, extractor/search-shards.ts) and
// the text shards it lists (docs/search-<name>.json, the search documents: text only for entities
// with more to search than their id and title, and documents without an entity), in the manifest's
// order, at most SHARD_FETCHES at a time, merging each shard into the index as it arrives. Once
// every shard has arrived or failed, the index is vacuumed, so its scores are those of an index
// built at once (`createEngine` over all the documents), up to the rounding of the running average
// field lengths. A shard that cannot be read (not 2xx, an HTML fallback, bad JSON, not an array of
// documents) leaves its entities found by id and title only; so does a manifest that cannot be read
// for every entity (`textMissing`). `files` names the contents of the bundle the page has gone over to
// (./update.ts), so that the text is of the same one; without it the server's current files are read. An older
// bundle, whose search.json is the array of all the documents, is read as one shard. Queries are coalesced in the worker (only the newest waiting one
// runs), so typing stays responsive on phones. Where a module worker cannot start, the same is done
// on the main thread in chunks; where it fails after the light index, the text it had is lost and
// the queries from then on are answered by id and title on the main thread (DD-394). An index that was released answers with
// the entities the query names, at once: those asked before it was and those after (DD-395).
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
// the search documents, so both sides read text the same way.

import MiniSearch, { type SearchResult } from 'minisearch';
import { HIDDEN_LIFECYCLES, type DocFields, type Entity, type EntityId, type EntityKind, type Lifecycle, type Phase, type ProjectId, type SearchDoc, type SearchManifest } from '@shared/model';
import { isCjkTerm, tokenize } from '../../extractor/lib/search-terms.ts';
import type { Atlas } from './atlas';
import { readFile } from './read';
import type { Files } from './update';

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

/** How far the text shards are (`SearchIndex.text`); a new object on every change. */
export interface TextState {
  /** `loadText` was called. */
  started: boolean;
  /** Shards merged into the index, of `total` (0 before the manifest arrives). */
  loaded: number;
  total: number;
  /** Shards that could not be read: their entities are found by id and title only. */
  failed: number;
  /** The manifest could not be read, or the worker failed after the light index: every entity is found by id and title only. */
  textMissing: boolean;
  /** Every shard has arrived or failed (or the manifest is missing), and the index is final. */
  done: boolean;
  /** Documents indexed (every entity, plus documents without one). */
  size: number;
}

export interface SearchIndex {
  search(query: string, limit?: number, opts?: SearchOptions): Promise<SearchHit[]>;
  /** Milliseconds from start to the light index (ids and titles). */
  buildMs: number;
  /** Built in a Web Worker. */
  offMainThread: boolean;
  /** Fetch the manifest and merge the text shards (once; later calls do nothing). */
  loadText(): void;
  /** The text shards' state. */
  text(): TextState;
  /** Call `listener` whenever `text()` changes; returns the unsubscription. */
  subscribe(listener: () => void): () => void;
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
  /** Documents indexed (every entity, plus documents without one). */
  readonly size: number;
  /**
   * Merge search documents (one shard): an entity's row takes its document's text, a document
   * without a row is added; `chunked` yields to the event loop every CHUNK documents, and `signal`
   * stops it there.
   */
  merge(docs: readonly SearchDoc[], chunked?: boolean, signal?: AbortSignal): Promise<void>;
  /** After the last merge: vacuum the index, so its scores are those of `createEngine` over all the documents (up to floating-point rounding). */
  settle(): Promise<void>;
}

/** Documents added between two yields of a chunked build or merge. */
const CHUNK = 400;

/**
 * Build the index over `rows` (every entity) and `docs` (search documents; none for the light
 * index); `chunked` yields to the event loop between chunks, and `signal` stops a chunked build there.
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
    // A merge discards rows; settle() vacuums once, after the last shard.
    autoVacuum: false,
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
    for (let i = 0; i < all.length; i += CHUNK) {
      signal?.throwIfAborted();
      ms.addAll(all.slice(i, i + CHUNK));
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  } else ms.addAll(all);
  let dirty = false;
  const mergeOne = (d: SearchDoc) => {
    const prev = byId.get(d.id);
    if (prev) {
      ms.discard(d.id);
      dirty = true;
      prev.text = d.text;
      ms.add(prev);
    } else {
      const doc: IndexedDoc = { id: d.id, kind: d.kind, title: d.title, ...(d.project ? { project: d.project } : {}), text: d.text };
      byId.set(d.id, doc);
      ms.add(doc);
    }
  };
  const hit = (r: SearchResult): SearchHit => ({
    id: r.id as EntityId, kind: r.kind as EntityKind, title: r.title as string, project: r.project as ProjectId | undefined,
    ...(r.lifecycle ? { lifecycle: r.lifecycle as Lifecycle } : {}), score: r.score,
  });
  return {
    get size() {
      return byId.size;
    },
    async merge(more, chunkedMerge = false, mergeSignal) {
      if (!chunkedMerge) {
        for (const d of more) mergeOne(d);
        return;
      }
      for (let i = 0; i < more.length; i += CHUNK) {
        mergeSignal?.throwIfAborted();
        for (const d of more.slice(i, i + CHUNK)) mergeOne(d);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    },
    async settle() {
      if (!dirty) return;
      dirty = false;
      await ms.vacuum({ batchSize: 10_000, batchWait: 1 });
    },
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

// ---------------------------------------------------------------------------------------------
// Text shards

/** Shard requests in flight at once. */
export const SHARD_FETCHES = 2;

/** A shard's path in the manifest (extractor/search-shards.ts; inside the bundle's docs/). */
const SHARD_FILE = /^docs\/search-[a-z0-9][a-z0-9-]*\.json$/;

/** The search's files of a bundle by name, each with its SHA-256. */
type Named = Readonly<Record<string, string>>;

/** The JSON at `url`, of the SHA-256 `want` if given, or undefined when it cannot be read; rejects when `signal` aborts. */
async function fetchJson(url: string, want?: string, signal?: AbortSignal): Promise<unknown> {
  const read = await readFile((at, init) => fetch(at, init), url, want, signal);
  signal?.throwIfAborted();
  return read.kind === 'content' ? read.value : undefined;
}

/** Search documents, or undefined when `v` is not an array of them. */
function asDocs(v: unknown): SearchDoc[] | undefined {
  const ok = (d: unknown) => typeof d === 'object' && d !== null && typeof (d as SearchDoc).id === 'string' && typeof (d as SearchDoc).text === 'string';
  return Array.isArray(v) && v.every(ok) ? (v as SearchDoc[]) : undefined;
}

/** The shards' paths of a manifest, or the documents of an older bundle's search.json; undefined when it is neither. */
function readManifest(v: unknown): { files: string[] } | { docs: SearchDoc[] } | undefined {
  if (Array.isArray(v)) {
    const docs = asDocs(v);
    return docs && { docs };
  }
  const m = v as Partial<SearchManifest> | null;
  if (typeof m !== 'object' || m === null || m.schema !== 1 || !Array.isArray(m.shards)) return undefined;
  const files = m.shards.map(s => (typeof s === 'object' && s !== null ? s.file : undefined));
  return files.every((f): f is string => typeof f === 'string' && SHARD_FILE.test(f)) ? { files } : undefined;
}

/**
 * Fetch the manifest at `url` and merge the shards it lists into `engine` (of the contents `named`), in its order, at most
 * SHARD_FETCHES requests at a time, each merged as it arrives (one merge at a time); then settle the
 * engine. `report` gets every change of the counts. Rejects when `signal` aborts.
 */
export async function loadText(
  engine: Engine,
  url: string,
  report: (s: Pick<TextState, 'loaded' | 'total' | 'failed' | 'textMissing' | 'done'>) => void,
  chunked = false,
  signal?: AbortSignal,
  named: Named = {},
): Promise<void> {
  let loaded = 0, total = 0, failed = 0;
  const tell = (done = false, textMissing = false) => report({ loaded, total, failed, textMissing, done });
  const m = readManifest(await fetchJson(url, named['search.json'], signal));
  if (!m) {
    tell(true, true);
    return;
  }
  if ('docs' in m) {
    total = 1;
    tell();
    await engine.merge(m.docs, chunked, signal);
    loaded = 1;
  } else {
    total = m.files.length;
    tell();
    let next = 0;
    let merging = Promise.resolve();
    const lane = async () => {
      while (next < m.files.length) {
        const file = m.files[next++];
        const docs = asDocs(await fetchJson(new URL(file, url).href, named[file], signal));
        merging = merging.then(async () => {
          if (docs) {
            await engine.merge(docs, chunked, signal);
            loaded++;
          } else failed++;
          tell();
        });
        await merging;
      }
    };
    await Promise.all(Array.from({ length: Math.min(SHARD_FETCHES, total) }, lane));
  }
  signal?.throwIfAborted();
  await engine.settle();
  tell(true);
}

// ---------------------------------------------------------------------------------------------
// Worker protocol

type ToWorker =
  | { type: 'build'; rows: EntityRow[] }
  | { type: 'text'; url: string; named?: Named }
  | { type: 'search'; id: number; query: string; limit: number; frozen: boolean };
type FromWorker =
  | { type: 'ready'; size: number }
  | { type: 'text'; state: Omit<TextState, 'started'> }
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
  let built: Promise<Engine> | undefined;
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
  const fail = (err: unknown) => scope.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) });
  scope.onmessage = e => {
    const m = e.data;
    if (m.type === 'search') {
      pending = m;
      schedule();
    } else if (m.type === 'build') {
      built = createEngine([], m.rows);
      void built.then(en => {
        engine = en;
        scope.postMessage({ type: 'ready', size: en.size });
        schedule();
      }).catch(fail);
    } else {
      void built?.then(en => loadText(en, m.url, state => {
        scope.postMessage({ type: 'text', state: { ...state, size: en.size } });
        // A query waiting since before this shard runs now.
        schedule();
      }, false, undefined, m.named)).catch(fail);
    }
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

/** The text state and its listeners, shared by the worker and main-thread indexes. */
function textStore(size: number) {
  let state: TextState = { started: false, loaded: 0, total: 0, failed: 0, textMissing: false, done: false, size };
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(next: Partial<TextState>) {
      state = { ...state, ...next };
      for (const l of [...listeners]) l();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** The index in a worker; rejects when the worker cannot start, fails to build or is aborted. */
function workerIndex(atlas: Atlas, url: string, started: number, signal?: AbortSignal, named?: Named): Promise<SearchIndex> {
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
    let seq = 0;
    const waiting = new Map<number, (hits: SearchHit[]) => void>();
    /** End the worker, and answer what it was asked: it never would. */
    const quit = () => {
      worker.terminate();
      for (const done of waiting.values()) done([]);
      waiting.clear();
    };
    // Set when the index was released: aborted or disposed of.
    let released = false;
    // Aborting ends the worker at once, also in the middle of a build or of the text shards.
    const abort = () => {
      released = true;
      quit();
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', abort, { once: true });
    let store: ReturnType<typeof textStore> | undefined;
    // Documents in the light index (`ready`): the entities, as many as the fallback indexes.
    let lightSize = 0;
    // The worker reported an error after the light index (it lives on with the text it merged): the
    // text that has not arrived will not.
    const lost = () => {
      if (store && !store.get().done) {
        const s = store.get();
        store.set({ done: true, failed: s.total - s.loaded, textMissing: s.total === 0 });
      }
    };
    // Set when the worker failed (DD-394); after the light index the queries from then on are
    // answered by id and title on the main thread (`fallback`, built at the first of them).
    let failed = false;
    let fallback: Promise<SearchIndex> | undefined;
    worker.onerror = e => {
      e.preventDefault();
      failed = true;
      quit();
      // The ended worker took the text it had merged with it: from now on every entity is found by
      // id and title only, whatever had arrived. The fallback indexes the entities alone, by id and
      // title; the documents without an entity that had been merged were lost with the worker, so
      // the count of documents indexed is the light index's again (DD-394).
      if (store) store.set({ done: true, loaded: 0, failed: store.get().total, textMissing: true, size: lightSize });
      reject(new Error(e.message || 'search worker failed'));
    };
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.type === 'error') {
        if (store) lost();
        else {
          worker.terminate();
          reject(new Error(m.message));
        }
      } else if (m.type === 'ready') {
        lightSize = m.size;
        const text = textStore(m.size);
        store = text;
        resolve({
          buildMs: performance.now() - started,
          offMainThread: true,
          loadText() {
            if (text.get().started || released) return;
            text.set({ started: true });
            worker.postMessage({ type: 'text', url, named } satisfies ToWorker);
          },
          text: text.get,
          subscribe: text.subscribe,
          search(query, limit = 60, opts = {}) {
            if (!query.trim()) return Promise.resolve([]);
            if (released) return Promise.resolve(rankHits(atlas, query, [], opts));
            if (failed) {
              // The ended worker would never answer. The text is not fetched again (`onerror` reported
              // it missing); an index that cannot be built (aborted) answers with the entities named only.
              fallback ??= mainThreadIndex(atlas, url, started, signal);
              return fallback.then(ix => ix.search(query, limit, opts), () => rankHits(atlas, query, [], opts));
            }
            const id = ++seq;
            return new Promise(res => {
              waiting.set(id, hits => res(rankHits(atlas, query, hits, opts)));
              worker.postMessage({ type: 'search', id, query, limit, frozen: !!opts.frozen } satisfies ToWorker);
            });
          },
          dispose: () => {
            released = true;
            quit();
            void fallback?.then(ix => ix.dispose(), () => {});
          },
        });
      } else if (m.type === 'text') {
        store?.set(m.state);
      } else {
        // The worker skips superseded queries: settle them with the newest result.
        for (const [id, done] of waiting) {
          if (id > m.id) continue;
          waiting.delete(id);
          done(m.hits);
        }
      }
    };
    worker.postMessage({ type: 'build', rows: entityRows(atlas) } satisfies ToWorker);
  });
}

/**
 * The index on the main thread, built and merged in chunks (fallback when no worker can run, and,
 * without its text, when the worker failed after the light index).
 * `signal` stops the build, the fetches and the merges; dispose drops the engine, so a released
 * index holds no memory.
 */
async function mainThreadIndex(atlas: Atlas, url: string, started: number, signal?: AbortSignal, named?: Named): Promise<SearchIndex> {
  let engine: Engine | undefined = await createEngine([], entityRows(atlas), true, signal);
  signal?.throwIfAborted();
  const text = textStore(engine.size);
  return {
    buildMs: performance.now() - started,
    offMainThread: false,
    loadText() {
      if (text.get().started || !engine || signal?.aborted) return;
      text.set({ started: true });
      const en = engine;
      void loadText(en, url, state => text.set({ ...state, size: en.size }), true, signal, named).catch(() => {
        if (signal?.aborted) return;
        const s = text.get();
        text.set({ done: true, failed: s.total - s.loaded, textMissing: s.total === 0 });
      });
    },
    text: text.get,
    subscribe: text.subscribe,
    search: async (query, limit = 60, opts = {}) => rankHits(atlas, query, engine?.search(query, limit, opts) ?? [], opts),
    dispose: () => {
      engine = undefined;
    },
  };
}

/**
 * The search index for `atlas`: ids and titles at once, the text shards of the manifest at `url`
 * (data/search.json) once `loadText` is called, of the contents `files` when given. `signal` cancels a build still running and
 * the text still arriving; an aborted build never falls back to the main thread.
 */
export function openSearch(atlas: Atlas, url: string, signal?: AbortSignal, files?: Files): Promise<SearchIndex> {
  const started = performance.now();
  const named = files && Object.fromEntries([...files].filter(([file]) => file === 'search.json' || SHARD_FILE.test(file)));
  return workerIndex(atlas, url, started, signal, named).catch((err: unknown) =>
    signal?.aborted ? Promise.reject(err) : mainThreadIndex(atlas, url, started, signal, named),
  );
}
