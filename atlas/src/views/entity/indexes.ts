// Per-atlas indexes the entity pages share (built once per loaded bundle, cached by atlas).

import type { Doc, Entity, EntityId, HistoryRecord, PullRequest, Version } from '@shared/model';
import type { Atlas } from '@/data';

interface Indexes {
  /** Entities whose source is a line of the document at this path (the document itself excluded). */
  definedIn: Map<string, Entity[]>;
  /**
   * casxi-build PRs that changed a file, by the id of the file's Doc, oldest first: the PRs whose
   * changed paths name the file (Atlas.fileAt), so a file moved to the archive directory keeps the
   * PRs that changed it at its original path.
   */
  prsByDoc: Map<EntityId, PullRequest[]>;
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
  const prsByDoc = new Map<EntityId, PullRequest[]>();
  const versionsByDoc = new Map<EntityId, Version[]>();
  const recordsByCommit = new Map<EntityId, HistoryRecord[]>();
  const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => (m.get(k) ?? m.set(k, []).get(k)!).push(v);
  for (const e of atlas.byId.values()) {
    const p = e.src?.path;
    if (p && e.src?.line && !(e.kind === 'doc' || e.kind === 'record' || e.kind === 'adr')) push(definedIn, p, e);
    if (e.kind === 'pr' && e.repo === 'casxi-build') {
      // Once per file: the move to the archive directory lists the file at both its paths.
      const changed = new Set<EntityId>();
      for (const f of e.files ?? []) {
        const doc = atlas.fileAt(f)?.doc;
        if (doc) changed.add(doc.id);
      }
      for (const id of changed) push(prsByDoc, id, e);
    }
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
  for (const list of prsByDoc.values()) list.sort((a, b) => (a.mergedAt ?? '').localeCompare(b.mergedAt ?? ''));
  ix = { definedIn, prsByDoc, versionsByDoc, recordsByCommit };
  cache.set(atlas, ix);
  return ix;
}

export function definedBy(atlas: Atlas, doc: Doc): Entity[] {
  return indexes(atlas).definedIn.get(doc.path) ?? [];
}

/** A changed file of a casxi-build PR, with the file its path names when the site has a page for it. */
export interface ChangedFile {
  /** The path as the PR changed it. */
  path: string;
  /** The entity the file stands for (ADR, record, doc). */
  entity?: Entity;
  /** The file's Doc; its `path` is where the file is now. */
  doc?: Doc;
  /** The PR created the file. */
  added: boolean;
}

/**
 * The changed files of a casxi-build PR in the PR's order, each with the file its path names
 * (Atlas.fileAt), so the paths of a PR merged before a file moved to the archive directory name the
 * moved file. The move itself lists the file at both paths: the row of the path where the file is
 * now stands for it, and the row of the path it left names no file.
 */
export function changedFiles(atlas: Atlas, pr: PullRequest): ChangedFile[] {
  const files = pr.files ?? [];
  const listed = new Set(files);
  return files.map(path => {
    const at = atlas.fileAt(path);
    if (!at || (at.doc && at.doc.path !== path && listed.has(at.doc.path))) return { path, added: false };
    return { path, entity: at.entity, doc: at.doc, added: !!at.doc && at.doc.created?.pr === pr.id };
  });
}
