// Per-atlas indexes the entity pages share (built once per loaded bundle, cached by atlas).

import type { Doc, Entity, EntityId, HistoryRecord, PullRequest, Version } from '@shared/model';
import type { Atlas } from '@/data';

interface Indexes {
  /** Entities whose source is a line of the document at this path (the document itself excluded). */
  definedIn: Map<string, Entity[]>;
  /** casxi-build PRs that changed a path, oldest first. */
  prsByPath: Map<string, PullRequest[]>;
  /** Versions whose stage plan or status page is the doc. */
  versionsByDoc: Map<EntityId, Version[]>;
  /** Records naming a commit (merges, baseline, checkpoint commit). */
  recordsByCommit: Map<EntityId, HistoryRecord[]>;
}

const cache = new WeakMap<Atlas, Indexes>();

export function indexes(atlas: Atlas): Indexes {
  let ix = cache.get(atlas);
  if (ix) return ix;
  const definedIn = new Map<string, Entity[]>();
  const prsByPath = new Map<string, PullRequest[]>();
  const versionsByDoc = new Map<EntityId, Version[]>();
  const recordsByCommit = new Map<EntityId, HistoryRecord[]>();
  const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => (m.get(k) ?? m.set(k, []).get(k)!).push(v);
  for (const e of atlas.byId.values()) {
    const p = e.src?.path;
    if (p && e.src?.line && !(e.kind === 'doc' || e.kind === 'record' || e.kind === 'adr')) push(definedIn, p, e);
    if (e.kind === 'pr' && e.repo === 'casxi-build') for (const f of e.files ?? []) push(prsByPath, f, e);
    if (e.kind === 'version') {
      if (e.plan) push(versionsByDoc, e.plan, e);
      if (e.statusPage) push(versionsByDoc, e.statusPage, e);
    }
    if (e.kind === 'record' && 'merges' in e) {
      const r = e as HistoryRecord;
      for (const c of new Set([...r.merges, ...r.baseline, ...(r.commit ? [r.commit] : [])])) push(recordsByCommit, c, r);
    }
  }
  for (const list of definedIn.values()) list.sort((a, b) => (a.src?.line ?? 0) - (b.src?.line ?? 0));
  for (const list of prsByPath.values()) list.sort((a, b) => (a.mergedAt ?? '').localeCompare(b.mergedAt ?? ''));
  ix = { definedIn, prsByPath, versionsByDoc, recordsByCommit };
  cache.set(atlas, ix);
  return ix;
}

export function definedBy(atlas: Atlas, doc: Doc): Entity[] {
  return indexes(atlas).definedIn.get(doc.path) ?? [];
}
