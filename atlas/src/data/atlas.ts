// In-memory indexes over the bundle's Core, built once after loading.

import type {
  Core, Doc, Edge, Entity, EntityId, EntityKind, Project, ProjectId, RepoInfo,
} from '@shared/model';
import { configureProjects } from '../../shared/config.ts';
import { configureIds, configureStaged, ownWorkShape } from '../../shared/ids.ts';

/** The entity type(s) of a kind. ('record' and 'adr' also match Doc, whose kind can be either.) */
export type EntityOfKind<K extends EntityKind> = Extract<Entity, { kind: K }>;

export interface Atlas {
  core: Core;
  repos: Map<string, RepoInfo>;
  /** Canonical entity per id. When a document shares its id with a richer entity (a history
   *  record is both a HistoryRecord and a Doc), the richer one is here and the Doc is in `docs`. */
  byId: Map<EntityId, Entity>;
  /** Every Doc entity by id (documents, record files, ADR files). */
  docs: Map<EntityId, Doc>;
  /** Doc by repository path, where the file is now ("plans/krepi-0.1.md"). */
  docByPath: Map<string, Doc>;
  /** The entity a whole file stands for (ADR, record, doc) by repository path, where the file is now. */
  entityByPath: Map<string, Entity>;
  parentOf: Map<EntityId, EntityId>;
  childrenOf: Map<EntityId, EntityId[]>;
  edgesFrom: Map<EntityId, Edge[]>;
  edgesTo: Map<EntityId, Edge[]>;
  byKind: Map<EntityKind, Entity[]>;
  byProject: Map<ProjectId, Entity[]>;
  get(id: EntityId | undefined): Entity | undefined;
  getAs<K extends EntityKind>(id: EntityId | undefined, kind: K): EntityOfKind<K> | undefined;
  ofKind<K extends EntityKind>(kind: K): EntityOfKind<K>[];
  /** Doc holding an entity's source text: the entity itself when it is a Doc, else the document at its
   *  src.path when that document is in the same repository (src.repo). */
  docFor(id: EntityId): Doc | undefined;
  /**
   * The file a casxi-build path names, whenever the path was written: the file now at that path
   * (entityByPath, docByPath), else the document or record whose original path it is. Their ids
   * are their original paths: a file moved to the archive directory keeps its id and only its
   * `path` changes (`archive/<id>`), so the paths written before the move, such as the changed
   * files of older PRs, still name it.
   */
  fileAt(path: string): FileAt | undefined;
}

/** A file named by a path (Atlas.fileAt). */
export interface FileAt {
  /** The entity the file stands for (ADR, record, doc). */
  entity?: Entity;
  /** The file's Doc; its `path` is where the file is now. */
  doc?: Doc;
}

export const isDoc = (e: Entity | undefined): e is Doc =>
  !!e && 'contentShard' in e && typeof (e as Doc).contentShard === 'string' && 'path' in e;

function push<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}

/** Parent of an entity in the containment tree (project → version → milestone → task → criterion). */
function parentId(e: Entity): EntityId | undefined {
  switch (e.kind) {
    case 'version': return e.project;
    case 'checkpoint': return e.version;
    case 'milestone': return e.version;
    case 'task': return e.milestone;
    case 'criterion': return e.task;
    case 'decision': return e.adr;
    case 'finding': return e.version ?? e.project;
    case 'owner-decision': return e.project;
    case 'scope-item': return e.version ?? e.project;
    case 'sample': return e.project;
    default: return undefined;
  }
}

/** Explicitly ordered children lists from the model (these win over derived order). */
function orderedChildren(e: Entity): EntityId[] | undefined {
  switch (e.kind) {
    case 'project': return e.versions;
    case 'version': return [...e.milestones, ...e.checkpoints];
    case 'milestone': return e.tasks;
    case 'task': return e.criteria;
    case 'adr': return 'decisions' in e ? e.decisions : undefined;
    default: return undefined;
  }
}

/**
 * The projects whose work IDs are staged, read from a bundle's own structure, for a bundle whose Core.ids does not name
 * them (an atlas/ before koine/0.3/A02/T02 wrote it: no Core.ids, or one without `staged`): the projects of its version
 * entities (`<project>@<x.y>`), in their order, but those whose work IDs keep their own shapes (System's and CAS's,
 * shared/ids.ts ownWorkShape). Only the entities' kind and project are read, no text.
 */
export function stagedProjectsOf(core: Core): string[] {
  const out = new Set<string>();
  for (const e of core.entities) if (e.kind === 'version' && !ownWorkShape(e.project)) out.add(e.project);
  return [...out];
}

/** What all pages take from a bundle without asking the atlas: the grammar of the identifiers and the projects. */
function configure(core: Core): void {
  // The identifier grammar takes its keys from the bundle (the table spec the extractor read); a bundle that does not
  // name its staged projects has them read from its version entities, its other keys left as they are without Core.ids.
  const staged = core.ids?.staged ?? stagedProjectsOf(core);
  if (core.ids) configureIds({ ...core.ids, staged });
  else configureStaged(staged);
  // The projects the site draws: the bundle's founded projects (the key table's) and its project entities, whose states
  // the site reads, and whose roles and repositories the projects without a style of their own take; their labels are
  // their keys (shared/config.ts).
  configureProjects(core.ids?.founded, core.entities.filter((e): e is Project => e.kind === 'project'));
}

/** The indexes over a bundle's Core. The settings above are changed only once these are made: a bundle that cannot be read leaves them. */
export function buildAtlas(core: Core): Atlas {
  const repos = new Map(core.repos.map(r => [r.key, r]));
  const byId = new Map<EntityId, Entity>();
  const docs = new Map<EntityId, Doc>();
  const docByPath = new Map<string, Doc>();
  const entityByPath = new Map<string, Entity>();

  for (const e of core.entities) {
    if (isDoc(e)) {
      docs.set(e.id, e);
      docByPath.set(e.path, e);
      if (!byId.has(e.id)) byId.set(e.id, e);
    } else {
      // A non-document entity always wins the id over a document with the same id.
      byId.set(e.id, e);
    }
  }
  for (const e of byId.values()) {
    // Whole-file entities: ADRs and records point at their file without a line.
    if ((e.kind === 'adr' || e.kind === 'record' || e.kind === 'doc') && e.src?.path && !e.src.line) {
      if (!entityByPath.has(e.src.path) || !isDoc(e)) entityByPath.set(e.src.path, e);
    }
    if (isDoc(e) && !entityByPath.has(e.path)) entityByPath.set(e.path, e);
  }

  const parentOf = new Map<EntityId, EntityId>();
  const childrenOf = new Map<EntityId, EntityId[]>();
  const byKind = new Map<EntityKind, Entity[]>();
  const byProject = new Map<ProjectId, Entity[]>();
  for (const e of byId.values()) {
    push(byKind, e.kind, e);
    if (e.project) push(byProject, e.project, e);
    const p = parentId(e);
    if (p && p !== e.id) {
      parentOf.set(e.id, p);
      push(childrenOf, p, e.id);
    }
  }
  // Explicit order where the model gives one; derived children not in the list keep their order after it.
  for (const e of byId.values()) {
    const ordered = orderedChildren(e);
    if (!ordered?.length) continue;
    const derived = childrenOf.get(e.id) ?? [];
    const seen = new Set(ordered);
    childrenOf.set(e.id, [...ordered, ...derived.filter(id => !seen.has(id))]);
    for (const c of ordered) if (!parentOf.has(c)) parentOf.set(c, e.id);
  }

  const edgesFrom = new Map<EntityId, Edge[]>();
  const edgesTo = new Map<EntityId, Edge[]>();
  for (const edge of core.edges) {
    push(edgesFrom, edge.from, edge);
    push(edgesTo, edge.to, edge);
  }

  const get = (id: EntityId | undefined) => (id ? byId.get(id) ?? docs.get(id) : undefined);

  configure(core);
  return {
    core, repos, byId, docs, docByPath, entityByPath, parentOf, childrenOf, edgesFrom, edgesTo, byKind, byProject,
    get,
    getAs<K extends EntityKind>(id: EntityId | undefined, kind: K) {
      const e = get(id);
      return e && e.kind === kind ? (e as EntityOfKind<K>) : undefined;
    },
    ofKind<K extends EntityKind>(kind: K) {
      return (byKind.get(kind) ?? []) as EntityOfKind<K>[];
    },
    docFor(id: EntityId) {
      const d = docs.get(id);
      if (d) return d;
      const src = byId.get(id)?.src;
      if (!src?.path) return undefined;
      // By repository and path: the documents are koine's files, so an entity read from another
      // repository (a component or section of an implementation repository) never takes a koine
      // document that has the same path.
      const doc = docByPath.get(src.path);
      return doc && doc.src?.repo === src.repo ? doc : undefined;
    },
    fileAt(path: string) {
      const entity = entityByPath.get(path);
      const doc = entity && isDoc(entity) ? entity : docByPath.get(path);
      if (entity || doc) return { entity, doc };
      // Nothing is at the path now: a file archived from it keeps the path as its id and lives at
      // archive/<id>. Ids that are not paths (ADR-NNNN) never match.
      const moved = docs.get(path);
      if (!moved || moved.path !== `archive/${path}`) return undefined;
      return { entity: get(moved.id), doc: moved };
    },
  };
}
