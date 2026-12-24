// Search shards: the search documents (extractor/search.ts) written as docs/search-<name>.json, with
// data/search.json as their manifest. The site builds an index of ids and titles from core.json
// first and fetches the shards only when the palette opens, in the manifest's order, merging each as
// it arrives (src/data/search.ts); shards of closed stages come last and stop growing.
//
// Groups (one shard each while within SEARCH_SHARD_LIMIT):
// - a stage, named by its version id (`koine@0.3`; a version whose phase is not `future`): the version
//   itself; its checkpoints, milestones and tasks (criteria are part of their task's document); its
//   findings; a history record by its `task`, then the items of its `tasks`, the first that belongs to
//   a stage (a task, milestone or checkpoint by its version, a criterion by its task's, a version
//   itself); an owner decision by the stage whose register holds it (its `ledger.stage` of one read
//   from the ledger, else the status page it is on: `src.path` is a version's `statusPage`), else by
//   the first of its `tasks` that belongs to a stage;
// - `adr-NN`: ADRs by number, 100 to a group (`adr-00` is ADR-0000–ADR-0099), each decision with its ADR
//   (a decision whose ADR is no entity, or an ADR without a number, is `other`);
// - `pr`: pull requests;
// - `nostage`: records, owner decisions and findings that belong to no stage;
// - `other`: everything else (documents, scope items, components, capabilities, interfaces, R stages,
//   projects, samples, future versions, checkpoints, milestones and tasks of no stage, decisions of no
//   ADR, documents without an entity).
//
// A shard is named `search-<short name>`, the short name being the group's name in lower case with
// every run of characters other than [a-z0-9] turned into `-`, and no `-` at either end
// (`koine@0.3` → `search-koine-0-3`). A group over the limit is split by kind
// (`<name>-<kind>`), and a kind still over it by the FNV-1a 32-bit hash of the id (UTF-8) modulo k
// (`<name>-<kind>-<i>`): k is the least from ⌈bytes / limit⌉ that keeps every part within the limit,
// at most the kind's number of documents (where even that leaves a part over it, a single document
// larger than the limit, that k is written and the part is over); empty parts are not written, and
// the others keep their i. Documents keep their relative order inside a shard. Two shards of one name
// (two groups of one short name, or a document shard of that name: extractor/sources/docs.ts
// shardGroupOf has none starting with `search`) stop the extractor.
//
// The manifest lists the shards in the order the site fetches them: stages whose phase is `active`
// (by project key, then version ascending), `planned` (the same), then `other`, `nostage`, the ADR
// groups (higher numbers first) and `pr`, then the closed stages (`done`, also a `frozen` one: by
// project key, then version descending); the parts of a split group by kind, then by i.

import type {
  Entity, EntityId, EntityKind, HistoryRecord, OwnerDecision, SearchDoc, SearchManifest, SearchShardEntry, Version,
} from '../shared/model.ts';
import { BundleFiles } from './lib/bundle-files.ts';
import { leafMemory } from './lib/memory.ts';

/** Upper bound of one search shard (UTF-8 bytes of its JSON array); the diagnostic search-budget per shard. */
export const SEARCH_SHARD_LIMIT = 1_500_000;

/** FNV-1a, 32 bits, over the UTF-8 bytes of `s`. */
export function fnv1a32(s: string): number {
  let h = 0x811c9dc5;
  for (const b of Buffer.from(s, 'utf8')) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Short name of a group or kind: lower case, runs of characters other than [a-z0-9] to `-`, none at the ends. */
export function shortName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** UTF-8 bytes of one document in a shard file, with its comma. */
const docBytes = (d: SearchDoc) => Buffer.byteLength(JSON.stringify(d), 'utf8') + 1;
/** UTF-8 bytes of the JSON array of documents whose `docBytes` sum to `sum` (`n` of them). */
const fileBytes = (sum: number, n: number) => 2 + sum - (n > 0 ? 1 : 0);

/** The group of every search document, by its id (`other` for an id that is no entity). */
export function searchGroupOf(entities: readonly Entity[]): (id: EntityId) => string {
  const byId = new Map(entities.map(e => [e.id, e]));
  const versionOfPage = new Map<EntityId, EntityId>();
  for (const e of entities) if (e.kind === 'version' && e.statusPage) versionOfPage.set(e.statusPage, e.id);
  /** A version that is a stage (phase not future), or undefined. */
  const stage = (id: EntityId | undefined): EntityId | undefined => {
    const v = id === undefined ? undefined : byId.get(id);
    return v?.kind === 'version' && v.phase !== 'future' ? v.id : undefined;
  };
  /** The stage of a task, milestone, checkpoint, criterion (its task's) or version. */
  const stageOfWork = (id: EntityId): EntityId | undefined => {
    let e = byId.get(id);
    if (e?.kind === 'criterion') e = byId.get(e.task);
    if (!e) return undefined;
    if (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'checkpoint') return stage(e.version);
    if (e.kind === 'version') return stage(e.id);
    return undefined;
  };
  /** The ADR group of an ADR (one that has a number). */
  const adrGroup = (a: Entity | undefined) =>
    a?.kind === 'adr' && 'number' in a && typeof a.number === 'number' ? `adr-${String(Math.floor(a.number / 100)).padStart(2, '0')}` : undefined;
  return id => {
    const e = byId.get(id);
    if (!e) return 'other';
    switch (e.kind) {
      case 'version': return stage(e.id) ?? 'other';
      case 'checkpoint': case 'milestone': case 'task': return stage(e.version) ?? 'other';
      case 'finding': return stage(e.version) ?? 'nostage';
      case 'record': {
        const r = e as Partial<HistoryRecord>;
        for (const t of [...(r.task ? [r.task] : []), ...(r.tasks ?? [])]) {
          const s = stageOfWork(t);
          if (s) return s;
        }
        return 'nostage';
      }
      case 'owner-decision': {
        const od = e as OwnerDecision;
        const page = od.src?.path;
        const byRegister = stage(od.ledger?.stage !== undefined ? `${od.project}@${od.ledger.stage}` : page === undefined ? undefined : versionOfPage.get(page));
        if (byRegister) return byRegister;
        for (const t of od.tasks ?? []) {
          const s = stageOfWork(t);
          if (s) return s;
        }
        return 'nostage';
      }
      case 'adr': return adrGroup(e) ?? 'other';
      case 'decision': return adrGroup(byId.get(e.adr)) ?? 'other';
      case 'pr': return 'pr';
      default: return 'other';
    }
  };
}

export interface SearchShards {
  /** data/search.json. */
  manifest: SearchManifest;
  /** The documents of each shard, in the manifest's order (`docs[i]` is the file of `manifest.shards[i]`). */
  docs: SearchDoc[][];
}

interface Part {
  name: string;
  group: string;
  kind?: EntityKind;
  part?: [number, number];
  docs: SearchDoc[];
}

/** Split one group's documents (in order) into parts within `limit` (see the head of this file). */
function splitGroup(group: string, docs: SearchDoc[], limit: number): Part[] {
  const name = `search-${shortName(group)}`;
  const sum = (ds: readonly SearchDoc[]) => ds.reduce((n, d) => n + docBytes(d), 0);
  if (fileBytes(sum(docs), docs.length) <= limit) return [{ name, group, docs }];
  const byKind = new Map<EntityKind, SearchDoc[]>();
  for (const d of docs) (byKind.get(d.kind) ?? byKind.set(d.kind, []).get(d.kind)!).push(d);
  const parts: Part[] = [];
  for (const kind of [...byKind.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    const of = byKind.get(kind)!;
    const kindName = `${name}-${shortName(kind)}`;
    const bytes = of.map(docBytes);
    const total = bytes.reduce((n, b) => n + b, 0);
    if (fileBytes(total, of.length) <= limit) {
      parts.push({ name: kindName, group, kind, docs: of });
      continue;
    }
    const hashes = of.map(d => fnv1a32(d.id));
    const fits = (k: number) => {
      const sums = new Array<number>(k).fill(0), counts = new Array<number>(k).fill(0);
      hashes.forEach((h, j) => {
        sums[h % k] += bytes[j];
        counts[h % k] += 1;
      });
      return sums.every((s, i) => fileBytes(s, counts[i]) <= limit);
    };
    const most = of.length;
    let k = Math.min(Math.ceil(fileBytes(total, of.length) / limit), most);
    while (k < most && !fits(k)) k++;
    const buckets = Array.from({ length: k }, () => [] as SearchDoc[]);
    of.forEach((d, j) => buckets[hashes[j] % k].push(d));
    buckets.forEach((b, i) => {
      if (b.length > 0) parts.push({ name: `${kindName}-${i}`, group, kind, part: [i, k], docs: b });
    });
  }
  return parts;
}

/** Version number segments, compared numerically ("0.10" after "0.9"). */
function compareVersions(a: string, b: string): number {
  const x = a.split('.'), y = b.split('.');
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = Number(x[i] ?? -1), q = Number(y[i] ?? -1);
    if (Number.isNaN(p) || Number.isNaN(q)) {
      if ((x[i] ?? '') !== (y[i] ?? '')) return (x[i] ?? '') < (y[i] ?? '') ? -1 : 1;
    } else if (p !== q) return p - q;
  }
  return 0;
}

/**
 * The search documents in shards within `limit` bytes each, and their manifest (see the head of this
 * file). Throws when two shards would have one name.
 */
export function shardSearch(entities: readonly Entity[], docs: readonly SearchDoc[], limit = SEARCH_SHARD_LIMIT): SearchShards {
  // The shards of a session's last bundle, whose digests are those of the shards that hold the same.
  const last = leafMemory()?.files ?? new BundleFiles();
  const groupOf = searchGroupOf(entities);
  const groups = new Map<string, SearchDoc[]>();
  for (const d of docs) {
    const g = groupOf(d.id);
    (groups.get(g) ?? groups.set(g, []).get(g)!).push(d);
  }
  const versions = new Map(entities.flatMap(e => (e.kind === 'version' ? [[e.id, e] as [EntityId, Version]] : [])));
  // Fetch order: active stages (0), planned stages (1), the groups of no stage (2), closed stages (3).
  const tier = (g: string) => {
    const v = versions.get(g);
    return !v ? 2 : v.phase === 'active' ? 0 : v.phase === 'planned' ? 1 : 3;
  };
  const adrNumber = (g: string) => Number(/^adr-(\d+)$/.exec(g)?.[1] ?? NaN);
  const plainRank = (g: string) => (g === 'other' ? 0 : g === 'nostage' ? 1 : Number.isNaN(adrNumber(g)) ? 3 : 2);
  const order = [...groups.keys()].sort((a, b) => {
    const ta = tier(a), tb = tier(b);
    if (ta !== tb) return ta - tb;
    if (ta === 2) return plainRank(a) - plainRank(b) || (plainRank(a) === 2 ? adrNumber(b) - adrNumber(a) : 0);
    const v = versions.get(a)!, w = versions.get(b)!;
    if (v.project !== w.project) return v.project < w.project ? -1 : 1;
    return (ta === 3 ? -1 : 1) * compareVersions(v.version, w.version);
  });
  const shards: SearchShardEntry[] = [];
  const out: SearchDoc[][] = [];
  const named = new Map<string, string>();
  for (const g of order) {
    for (const p of splitGroup(g, groups.get(g)!, limit)) {
      const before = named.get(p.name);
      if (before !== undefined) throw new Error(`search shards of the groups ${before} and ${g} have one name: ${p.name}`);
      named.set(p.name, g);
      const file = `docs/${p.name}.json`;
      const phase = versions.get(g)?.phase;
      shards.push({
        file,
        group: g,
        ...(p.kind ? { kind: p.kind } : {}),
        ...(p.part ? { part: p.part } : {}),
        ...(phase && phase !== 'future' ? { phase } : {}),
        docs: p.docs.length,
        ...last.digest(file, p.docs),
      });
      out.push(p.docs);
    }
  }
  return { manifest: { schema: 1, limit, shards }, docs: out };
}

/** The diagnostic search-budget of every shard, in the manifest's order: info within the limit, warning over it. */
export function searchBudget(manifest: SearchManifest): { level: 'info' | 'warning'; message: string }[] {
  return manifest.shards.map(s => ({ level: s.bytes > manifest.limit ? 'warning' : 'info', message: `${s.file} ${s.bytes} bytes of ${manifest.limit}` }));
}
