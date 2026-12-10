// Graph model of the dependency view: which nodes (tasks, milestones, groups) and which edges
// (task-level relations aggregated onto the visible nodes) a scope shows, plus the critical chain.
// Pure functions over the atlas; the layout (ELK) and rendering (React Flow) consume the result.
//
// Edge direction is the flow direction: prerequisite → dependent (the model's `depends` edge runs
// the other way, from the waiting task to its prerequisite).
//
// Relations with work of a frozen or archived version outside the scope (the void kyma/0.1 ids,
// casxi-cas 0.5) are not drawn as live dependencies; the stats count them so the page can say so.
// Task counts follow the rest of the site: cancelled tasks are counted apart.

import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import type { EdgeKind, EntityId, Milestone, ProjectId, SourceRef, Task, Version, Work } from '@shared/model';
import { parseWorkId } from '@shared/ids';
import type { Atlas } from '@/data';
import type { GraphScope, LinkKind } from './scope';

export const STREAM_LABEL: Record<string, string> = {
  F: '功能', V: '形式化验证', E: '电气设计', M: '结构设计', H: 'HIL',
};
export const streamLabel = (s: string) => STREAM_LABEL[s] ?? `${s} 主线`;

export const isFinished = (w: Work | undefined) => w === 'COMPLETE' || w === 'CANCELLED';

export type NodeType = 'task' | 'milestone' | 'group';
export type GroupKind = 'milestone' | 'version' | 'stream' | 'checkpoint';

export interface GNode {
  /** React Flow / ELK id: the entity id for tasks and milestones, "<kind>:<key>" for groups. */
  id: string;
  type: NodeType;
  /** Task or milestone id; for groups the milestone, version or checkpoint they stand for. */
  entity?: EntityId;
  groupKind?: GroupKind;
  label?: string;
  sublabel?: string;
  parent?: string;
  /** Outside the selected versions (reached through a cross-project or cross-version edge). */
  external: boolean;
  project?: ProjectId;
  version?: EntityId;
  width: number;
  height: number;
  /** ELK partition (checkpoint swimlanes). */
  partition?: number;
  /** 1-based positions on a critical chain. */
  chain?: number[];
  /** A milestone drawn as one node at task level (its tasks folded into it). */
  collapsed?: boolean;
  /** Role in a focused view. */
  focus?: 'seed' | 'up' | 'down';
  /** Stand-in for out-of-scope tasks or milestones of one version, beside the node they connect to. */
  stub?: boolean;
  /** The out-of-scope entities a stub stands for. */
  members?: EntityId[];
}

/** One task-level relation (before aggregation onto visible nodes). */
export interface Rel {
  kind: LinkKind;
  edgeKind: EdgeKind;
  /** Prerequisite side (task or milestone id). */
  from: EntityId;
  /** Dependent side. */
  to: EntityId;
  /** Criterion keys involved (criterion-level prerequisites): `waiting`, and `on` when the target is a criterion. */
  keys?: { waiting?: string; on?: string };
  label?: string;
  src?: SourceRef;
  /** Implied by a longer path of `depends` (hidden when the reduction is on). */
  redundant?: boolean;
}

export interface GEdge {
  id: string;
  source: string;
  target: string;
  kind: LinkKind;
  rels: Rel[];
  /** Number of underlying relations (every one, also the redundant ones). */
  count: number;
  cross: boolean;
  /** Project whose hue a cross-project edge takes (the other project's side). */
  colorProject?: ProjectId;
  /** Routed by ELK (depends and prerequisites between leaf nodes); handoffs are drawn on top. */
  layout: boolean;
  chain: boolean;
}

export interface Chain {
  version: EntityId;
  tasks: EntityId[];
}

export interface GraphStats {
  versions: Version[];
  /** Tasks drawn, cancelled ones excluded (the count every other view gives). */
  tasks: number;
  /** Cancelled tasks drawn (shown when completed work is). */
  cancelled: number;
  milestones: number;
  hiddenDone: number;
  dependsAll: number;
  dependsShown: number;
  external: number;
  active: EntityId[];
  /** Relations left out because their other end is in a frozen or archived version outside the scope. */
  archived: { count: number; versions: EntityId[] };
}

export interface GraphModel {
  nodes: GNode[];
  edges: GEdge[];
  byId: Map<string, GNode>;
  /** Visible node standing for an entity (task → its node or collapsed milestone). */
  nodeOf: (id: EntityId) => string | undefined;
  chains: Chain[];
  stats: GraphStats;
  /** The focus id was given but nothing visible stands for it. */
  focusMissing?: boolean;
  focusEntity?: EntityId;
}

export interface NodeSizes {
  task: [number, number];
  milestone: [number, number];
  stub: [number, number];
  groupHeader: number;
}

export const SIZES: NodeSizes = { task: [204, 60], milestone: [244, 92], stub: [184, 46], groupHeader: 42 };
export const COMPACT_SIZES: NodeSizes = { task: [184, 56], milestone: [220, 84], stub: [172, 44], groupHeader: 38 };

export const groupId = (kind: GroupKind, key: string) => `${kind === 'milestone' ? 'g' : kind[0]}:${key}`;

/** Instantiated versions in scope, in lane and version order (unknown ids are dropped). */
export function scopeVersions(atlas: Atlas, ids: EntityId[], focus?: EntityId): Version[] {
  const want = new Set(ids);
  if (focus) {
    const e = atlas.get(focus);
    const v = e && (e.kind === 'task' || e.kind === 'milestone') ? e.version : e?.kind === 'version' ? e.id : undefined;
    if (v) want.add(v);
  }
  return atlas
    .ofKind('version')
    .filter(v => want.has(v.id) && v.instantiated)
    .sort((a, b) => projectOrder(a.project) - projectOrder(b.project) || a.order - b.order);
}

/** A founded project's lane (shared/config.ts), others after them. */
const projectOrder = (p?: string) => (p && ACTIVE_PROJECTS.includes(p) ? PROJECT[p].lane : Number.MAX_SAFE_INTEGER);

/** Task id of a relation endpoint (criteria resolve to their task). */
function endpointOf(atlas: Atlas, id: EntityId): { id: EntityId; key?: string; kind: 'task' | 'milestone' } | undefined {
  const e = atlas.get(id);
  if (!e) return undefined;
  if (e.kind === 'criterion') return { id: e.task, key: e.key, kind: 'task' };
  if (e.kind === 'task') return { id: e.id, kind: 'task' };
  if (e.kind === 'milestone') return { id: e.id, kind: 'milestone' };
  return undefined;
}

/** Longest chain of unfinished tasks through `depends` within one version (ties: earlier queue). */
export function criticalChain(atlas: Atlas, version: Version): EntityId[] {
  const tasks = atlas.ofKind('task').filter(t => t.version === version.id && !isFinished(t.work));
  const ids = new Set(tasks.map(t => t.id));
  const memo = new Map<EntityId, { n: number; prev?: EntityId }>();
  const q = (id?: EntityId) => (id ? atlas.getAs(id, 'task')?.queue ?? 9999 : 9999);
  const visit = (id: EntityId): { n: number; prev?: EntityId } => {
    const hit = memo.get(id);
    if (hit) return hit;
    memo.set(id, { n: 1 }); // cycle guard
    let best: { n: number; prev?: EntityId } = { n: 1 };
    const t = atlas.getAs(id, 'task');
    for (const d of new Set(t?.deps ?? [])) {
      if (!ids.has(d)) continue;
      const r = visit(d);
      if (r.n + 1 > best.n || (r.n + 1 === best.n && q(d) < q(best.prev))) best = { n: r.n + 1, prev: d };
    }
    memo.set(id, best);
    return best;
  };
  let end: EntityId | undefined;
  let len = 0;
  for (const t of tasks) {
    const r = visit(t.id);
    if (r.n > len || (r.n === len && q(t.id) < q(end))) {
      len = r.n;
      end = t.id;
    }
  }
  const chain: EntityId[] = [];
  for (let x = end, guard = 0; x && guard < 500; x = memo.get(x)?.prev, guard++) chain.unshift(x);
  return chain.length >= 2 ? chain : [];
}

/** Checkpoint a milestone closes in: the latest checkpoint among its tasks. */
function milestoneCheckpoint(atlas: Atlas, m: Milestone): { id?: EntityId; order: number; tag?: string } {
  let best: { id?: EntityId; order: number; tag?: string } = { order: 99 };
  for (const tid of m.tasks) {
    const cp = atlas.getAs(atlas.getAs(tid, 'task')?.checkpoint, 'checkpoint');
    if (cp && (best.id === undefined || cp.order > best.order)) best = { id: cp.id, order: cp.order, tag: cp.tag };
  }
  return best;
}

export function buildGraph(atlas: Atlas, s: GraphScope, sizes: NodeSizes = SIZES): GraphModel {
  const versions = scopeVersions(atlas, s.versions, s.focus);
  const inScope = new Set(versions.map(v => v.id));
  const multi = versions.length > 1;
  const collapsed = new Set(s.collapsed);
  const kinds = new Set(s.kinds);
  const taskLevel = s.level === 'task';

  const visibleWork = (w: Work | undefined) => s.done || !isFinished(w);
  const milestoneOf = new Map<EntityId, Milestone>();
  for (const m of atlas.ofKind('milestone')) milestoneOf.set(m.id, m);

  // Tasks in scope, in plan order (version, milestone, row); cancelled rows after their milestone.
  const scopeTasks: Task[] = [];
  for (const v of versions) {
    const all = atlas.ofKind('task').filter(t => t.version === v.id);
    const byMs = new Map<EntityId, Task[]>();
    for (const t of all) {
      const a = byMs.get(t.milestone);
      if (a) a.push(t);
      else byMs.set(t.milestone, [t]);
    }
    for (const mid of v.milestones) {
      const m = milestoneOf.get(mid);
      const listed = (m?.tasks ?? []).map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
      const rest = (byMs.get(mid) ?? []).filter(t => !listed.includes(t));
      scopeTasks.push(...listed, ...rest);
      byMs.delete(mid);
    }
    for (const rest of byMs.values()) scopeTasks.push(...rest);
  }
  const visibleTasks = scopeTasks.filter(t => visibleWork(t.work));
  const visibleTaskIds = new Set(visibleTasks.map(t => t.id));

  /** Node id standing for a task or milestone, or undefined when it is not drawn. */
  const rep = (id: EntityId): string | undefined => {
    const e = atlas.get(id);
    if (!e) return undefined;
    if (e.kind === 'task') {
      const internal = inScope.has(e.version);
      if (!internal && !s.cross) return undefined;
      if (!visibleWork(e.work)) return undefined;
      if (!taskLevel) return e.milestone;
      if (internal && collapsed.has(e.milestone)) return e.milestone;
      return e.id;
    }
    if (e.kind === 'milestone') {
      const internal = inScope.has(e.version);
      if (!internal && !s.cross) return undefined;
      if (!internal && !visibleWork(e.work)) return undefined;
      if (!taskLevel || !internal || collapsed.has(e.id)) return e.id;
      return groupId('milestone', e.id);
    }
    return undefined;
  };
  const isInternal = (id: EntityId) => {
    const e = atlas.get(id);
    return !!e && (e.kind === 'task' || e.kind === 'milestone') && inScope.has(e.version);
  };
  // Work of a frozen or archived version outside the scope: its relations are history, not live.
  const archivedVersions = new Set<EntityId>();
  let archivedRels = 0;
  const archivedEnd = (id: EntityId): EntityId | undefined => {
    const e = atlas.get(id);
    if (!e || (e.kind !== 'task' && e.kind !== 'milestone') || inScope.has(e.version)) return undefined;
    const v = atlas.getAs(e.version, 'version');
    const p = atlas.getAs(e.project, 'project');
    return v?.phase === 'frozen' || p?.state === 'frozen' || p?.state === 'archived' ? e.version : undefined;
  };
  /** True (and counted) when a relation reaches archived work. */
  const toArchive = (a: EntityId, b: EntityId) => {
    const v = archivedEnd(a) ?? archivedEnd(b);
    if (!v) return false;
    archivedVersions.add(v);
    archivedRels++;
    return true;
  };

  // ---------------------------------------------------------------------------------------------
  // Task-level relations touching the scope.
  const rels: Rel[] = [];

  // depends, with the transitive reduction computed over the visible tasks.
  const visDeps = new Map<EntityId, EntityId[]>();
  for (const t of visibleTasks) visDeps.set(t.id, [...new Set(t.deps)].filter(d => visibleTaskIds.has(d)));
  const reach = new Map<EntityId, Set<EntityId>>();
  const reachOf = (id: EntityId): Set<EntityId> => {
    const hit = reach.get(id);
    if (hit) return hit;
    const out = new Set<EntityId>();
    reach.set(id, out);
    for (const d of visDeps.get(id) ?? []) {
      out.add(d);
      for (const x of reachOf(d)) out.add(x);
    }
    return out;
  };
  let dependsAll = 0;
  for (const t of visibleTasks) {
    const deps = [...new Set(t.deps)];
    const vis = visDeps.get(t.id) ?? [];
    const edgeSrc = new Map((atlas.edgesFrom.get(t.id) ?? []).filter(e => e.kind === 'depends').map(e => [e.to, e.src]));
    for (const d of deps) {
      const de = atlas.getAs(d, 'task');
      if (!de || !visibleWork(de.work)) continue;
      if (!inScope.has(de.version) && !s.cross) continue;
      if (kinds.has('depends') && toArchive(d, t.id)) continue;
      const redundant = vis.includes(d) && vis.some(o => o !== d && reachOf(o).has(d));
      rels.push({ kind: 'depends', edgeKind: 'depends', from: d, to: t.id, src: edgeSrc.get(d) ?? t.src, redundant });
      dependsAll++;
    }
  }

  for (const e of atlas.core.edges) {
    if (e.aggregate) continue;
    if (e.kind === 'criterion-prereq') {
      const waiting = endpointOf(atlas, e.from);
      const on = endpointOf(atlas, e.to);
      if (!waiting || !on || waiting.id === on.id) continue;
      if (!isInternal(waiting.id) && !isInternal(on.id)) continue;
      if (s.cross && kinds.has('prereq') && toArchive(waiting.id, on.id)) continue;
      rels.push({
        kind: 'prereq', edgeKind: e.kind, from: on.id, to: waiting.id, label: e.label, src: e.src,
        keys: { waiting: waiting.key, on: on.key },
      });
    } else if (e.kind === 'handoff' || e.kind === 'takes-over' || e.kind === 'cross-ref') {
      const a = endpointOf(atlas, e.from);
      const b = endpointOf(atlas, e.to);
      if (!a || !b || a.id === b.id) continue;
      if (!isInternal(a.id) && !isInternal(b.id)) continue;
      if (s.cross && kinds.has('handoff') && toArchive(a.id, b.id)) continue;
      // handoff: work goes from `from` to `to`; takes-over and cross-ref: `to` is the basis of `from`.
      const [from, to] = e.kind === 'handoff' ? [a.id, b.id] : [b.id, a.id];
      rels.push({ kind: 'handoff', edgeKind: e.kind, from, to, label: e.label, src: e.src });
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Aggregate relations onto visible nodes.
  const edgeMap = new Map<string, GEdge>();
  const projectOfNode = (nid: string) => {
    const e = atlas.get(nid.startsWith('g:') ? nid.slice(2) : nid);
    return e?.project;
  };
  // At task level a relation with a whole expanded milestone attaches to its tasks: the milestone
  // is done when its last tasks are (sinks), and starts with its first ones (sources).
  const endsOf = (msId: EntityId, side: 'sinks' | 'sources'): string[] => {
    const tasks = visibleTasks.filter(t => t.milestone === msId).map(t => t.id);
    const inMs = new Set(tasks);
    const hasDependent = new Set<string>();
    for (const t of tasks) for (const d of visDeps.get(t) ?? []) if (inMs.has(d)) hasDependent.add(d);
    const pick = side === 'sinks'
      ? tasks.filter(t => !hasDependent.has(t))
      : tasks.filter(t => !(visDeps.get(t) ?? []).some(d => inMs.has(d)));
    return (pick.length ? pick : tasks).map(t => rep(t)).filter((x): x is string => !!x);
  };
  const repsOf = (id: EntityId, side: 'sinks' | 'sources'): string[] => {
    const r = rep(id);
    if (!r) return [];
    return r.startsWith('g:') ? endsOf(r.slice(2), side) : [r];
  };
  for (const r of rels) {
    if (!kinds.has(r.kind)) continue;
    for (const a of repsOf(r.from, 'sinks')) for (const b of repsOf(r.to, 'sources')) addRel(r, a, b);
  }
  function addRel(r: Rel, a: string, b: string) {
    if (a === b) return;
    const key = `${r.kind}|${a}|${b}`;
    let ge = edgeMap.get(key);
    if (!ge) {
      const pa = projectOfNode(a);
      const pb = projectOfNode(b);
      const extA = !isInternal(r.from);
      const extB = !isInternal(r.to);
      const cross = pa !== pb || extA || extB;
      ge = {
        id: key, source: a, target: b, kind: r.kind, rels: [], count: 0, cross,
        colorProject: cross ? (extB && !extA ? pb : pa) : undefined,
        layout: r.kind !== 'handoff',
        chain: false,
      };
      edgeMap.set(key, ge);
    }
    ge.rels.push(r);
    ge.count++;
  }

  // Critical chains (per version, over all its unfinished tasks).
  const chains: Chain[] = versions.map(v => ({ version: v.id, tasks: criticalChain(atlas, v) })).filter(c => c.tasks.length);
  const chainPos = new Map<string, number[]>();
  const chainEdges = new Set<string>();
  for (const c of chains) {
    c.tasks.forEach((tid, i) => {
      const n = rep(tid);
      if (!n) return;
      const a = chainPos.get(n);
      if (a) a.push(i + 1);
      else chainPos.set(n, [i + 1]);
      if (i > 0) {
        const pa = rep(c.tasks[i - 1]);
        if (pa && pa !== n) chainEdges.add(`depends|${pa}|${n}`);
      }
    });
  }

  let edges = [...edgeMap.values()].filter(e => {
    if (e.kind !== 'depends' || !s.reduce) return true;
    return chainEdges.has(e.id) || e.rels.some(r => !r.redundant);
  });
  for (const e of edges) e.chain = chainEdges.has(e.id);

  // ---------------------------------------------------------------------------------------------
  // Nodes.
  const nodes = new Map<string, GNode>();
  const [tw, th] = sizes.task;
  const [mw, mh] = sizes.milestone;
  const versionLabel = (v?: Version) => (v ? `${v.title}` : '');

  const addGroup = (id: string, g: Omit<GNode, 'id' | 'type' | 'width' | 'height' | 'external'> & { external?: boolean }) => {
    if (!nodes.has(id)) nodes.set(id, { id, type: 'group', width: 0, height: 0, external: false, ...g });
    return id;
  };

  const versionGroup = (v: Version) =>
    multi
      ? addGroup(groupId('version', v.id), { groupKind: 'version', entity: v.id, label: versionLabel(v), project: v.project, version: v.id })
      : undefined;

  // Out-of-scope tasks and milestones are drawn as stubs (below); these add in-scope nodes only.
  const parentOfMilestoneNode = (m: Milestone): string | undefined => {
    const v = atlas.getAs(m.version, 'version');
    if (!v) return undefined;
    if (taskLevel) return versionGroup(v);
    if (s.group === 'stream') {
      return addGroup(groupId('stream', `${m.version}/${m.stream}`), {
        groupKind: 'stream', label: `${m.stream} · ${streamLabel(m.stream)}`, sublabel: multi ? v.title : undefined,
        project: m.project, version: m.version,
      });
    }
    if (s.group === 'checkpoint') {
      const cp = milestoneCheckpoint(atlas, m);
      return addGroup(groupId('checkpoint', cp.id ?? `${m.version}/none`), {
        groupKind: 'checkpoint', entity: cp.id, label: cp.tag ?? '未分检查点', sublabel: multi ? v.title : undefined,
        project: m.project, version: m.version, partition: cp.order,
      });
    }
    return versionGroup(v);
  };

  const addMilestoneNode = (m: Milestone, opts: { collapsed?: boolean } = {}) => {
    if (nodes.has(m.id)) return;
    nodes.set(m.id, {
      id: m.id, type: 'milestone', entity: m.id, external: !inScope.has(m.version), project: m.project, version: m.version,
      width: mw, height: mh, parent: parentOfMilestoneNode(m), collapsed: opts.collapsed,
    });
  };

  const addTaskNode = (t: Task) => {
    if (nodes.has(t.id)) return;
    const m = milestoneOf.get(t.milestone);
    const v = atlas.getAs(t.version, 'version');
    const parent = addGroup(groupId('milestone', t.milestone), {
      groupKind: 'milestone', entity: t.milestone, label: m?.title, project: t.project, version: t.version,
      parent: v ? versionGroup(v) : undefined,
    });
    nodes.set(t.id, {
      id: t.id, type: 'task', entity: t.id, external: !inScope.has(t.version), project: t.project, version: t.version,
      width: tw, height: th, parent,
    });
  };

  if (taskLevel) {
    for (const t of visibleTasks) {
      if (collapsed.has(t.milestone)) {
        const m = milestoneOf.get(t.milestone);
        if (m) addMilestoneNode(m, { collapsed: true });
      } else addTaskNode(t);
    }
  } else {
    for (const v of versions) {
      for (const mid of v.milestones) {
        const m = milestoneOf.get(mid);
        if (m && (s.done || !isFinished(m.work) || scopeTasks.some(t => t.milestone === mid && visibleTaskIds.has(t.id)))) addMilestoneNode(m);
      }
    }
  }
  // External endpoints become stubs next to the node they connect to: one stub per external
  // version, side and internal node (its members are the external tasks/milestones), so
  // cross-project edges stay short. The stub carries the other project's stripe and label.
  const [sw, sh] = sizes.stub;
  const stubEdges = new Map<string, GEdge>();
  const kept: GEdge[] = [];
  for (const e of edges) {
    const extS = !nodes.has(e.source) && !e.source.startsWith('g:') && !isInternal(e.source);
    const extT = !nodes.has(e.target) && !e.target.startsWith('g:') && !isInternal(e.target);
    if (extS === extT) {
      kept.push(e);
      continue;
    }
    const ext = extS ? e.source : e.target;
    const inner = extS ? e.target : e.source;
    const innerNode = nodes.get(inner);
    const ent = atlas.get(ext);
    if (!innerNode || !ent || (ent.kind !== 'task' && ent.kind !== 'milestone')) continue;
    const sid = `stub:${ent.version}:${extS ? 'in' : 'out'}@${inner}`;
    let stub = nodes.get(sid);
    if (!stub) {
      stub = {
        id: sid, type: 'task', entity: ext, external: true, stub: true, members: [],
        project: ent.project, version: ent.version, width: sw, height: sh,
        // Beside a milestone group (an edge to the whole milestone), not inside it.
        parent: innerNode.parent,
      };
      nodes.set(sid, stub);
    }
    if (!stub.members!.includes(ext)) stub.members!.push(ext);
    const source = extS ? sid : e.source;
    const target = extT ? sid : e.target;
    const id = `${e.kind}|${source}|${target}`;
    const prev = stubEdges.get(id);
    if (prev) {
      prev.rels.push(...e.rels);
      prev.count += e.count;
    } else {
      stubEdges.set(id, { ...e, id, source, target, rels: [...e.rels] });
    }
  }
  edges = [...kept, ...stubEdges.values()];
  // Group nodes referenced by handoff edges must exist (an expanded milestone with visible tasks).
  edges = edges.filter(e => nodes.has(e.source) && nodes.has(e.target));

  for (const [id, pos] of chainPos) {
    const n = nodes.get(id);
    if (n) n.chain = pos;
  }

  // ---------------------------------------------------------------------------------------------
  // Focus: keep the seeds and their upstream/downstream within the depth limits.
  let focusMissing = false;
  const focusEntity = s.focus ? atlas.get(s.focus) : undefined;
  // A version as focus only brings the version into scope (scopeVersions); nothing to filter.
  if (s.focus && focusEntity?.kind !== 'version') {
    const fe = focusEntity;
    const seeds = new Set<string>();
    if (fe?.kind === 'task') {
      const r = rep(fe.id);
      if (r && nodes.has(r)) seeds.add(r);
    } else if (fe?.kind === 'milestone') {
      if (nodes.has(fe.id)) seeds.add(fe.id);
      else for (const n of nodes.values()) if (n.type === 'task' && atlas.getAs(n.entity, 'task')?.milestone === fe.id) seeds.add(n.id);
    }
    if (seeds.size === 0) focusMissing = true;
    else {
      const ups = new Map<string, string[]>();
      const downs = new Map<string, string[]>();
      for (const e of edges) {
        if (e.kind === 'handoff') continue;
        (ups.get(e.target) ?? ups.set(e.target, []).get(e.target)!).push(e.source);
        (downs.get(e.source) ?? downs.set(e.source, []).get(e.source)!).push(e.target);
      }
      const walk = (adj: Map<string, string[]>, limit: number) => {
        const seen = new Set<string>();
        let frontier = [...seeds];
        for (let d = 0; d < limit && frontier.length; d++) {
          const next: string[] = [];
          for (const n of frontier) for (const m of adj.get(n) ?? []) if (!seeds.has(m) && !seen.has(m)) {
            seen.add(m);
            next.push(m);
          }
          frontier = next;
        }
        return seen;
      };
      const up = walk(ups, s.up);
      const down = walk(downs, s.down);
      const keep = new Set([...seeds, ...up, ...down]);
      for (const [id, n] of nodes) {
        if (n.type === 'group') continue;
        if (!keep.has(id)) nodes.delete(id);
        else n.focus = seeds.has(id) ? 'seed' : up.has(id) ? 'up' : 'down';
      }
      edges = edges.filter(e => {
        const ok = (id: string) => nodes.has(id) && nodes.get(id)!.type !== 'group';
        return ok(e.source) && ok(e.target);
      });
    }
  }

  // Drop groups without children (bottom-up: milestone groups, then version groups).
  for (let pass = 0; pass < 3; pass++) {
    const used = new Set<string>();
    for (const n of nodes.values()) if (n.parent) used.add(n.parent);
    for (const [id, n] of nodes) if (n.type === 'group' && !used.has(id)) nodes.delete(id);
  }
  edges = edges.filter(e => nodes.has(e.source) && nodes.has(e.target));
  // ELK cannot route an edge between a group and its own descendant; such edges are drawn on top.
  const within = (inner: string, outer: string) => {
    for (let p = nodes.get(inner)?.parent, guard = 0; p && guard < 8; p = nodes.get(p)?.parent, guard++) if (p === outer) return true;
    return false;
  };
  for (const e of edges) if (e.layout && (within(e.source, e.target) || within(e.target, e.source))) e.layout = false;

  // Group sizes are computed by the layout; give headers their height through the padding.
  const ordered = [...nodes.values()];
  const byId = new Map(ordered.map(n => [n.id, n]));
  const nodeOf = (id: EntityId) => {
    const r = rep(id);
    if (r && byId.has(r)) return r;
    return ordered.find(n => n.stub && n.members?.includes(id))?.id;
  };

  const visibleLeaves = ordered.filter(n => n.type !== 'group' && !n.external);
  const shownTasks = taskLevel
    ? visibleLeaves.filter(n => n.type === 'task').map(n => atlas.getAs(n.entity, 'task')).filter((t): t is Task => !!t)
    : visibleTasks;
  const cancelled = shownTasks.filter(t => t.work === 'CANCELLED').length;
  const stats: GraphStats = {
    versions,
    tasks: shownTasks.length - cancelled,
    cancelled,
    milestones: new Set(visibleTasks.map(t => t.milestone)).size,
    hiddenDone: scopeTasks.length - visibleTasks.length,
    dependsAll,
    dependsShown: edges.filter(e => e.kind === 'depends').reduce((a, e) => a + (s.reduce ? e.rels.filter(r => !r.redundant).length : e.count), 0),
    external: new Set(ordered.flatMap(n => (n.stub ? n.members ?? [] : n.external && n.type !== 'group' ? [n.entity] : []))).size,
    active: visibleTasks.filter(t => t.active).map(t => t.id),
    archived: { count: archivedRels, versions: [...archivedVersions] },
  };

  return { nodes: ordered, edges, byId, nodeOf, chains, stats, focusMissing, focusEntity: s.focus };
}

/** Short label of a task or milestone inside its version ("F04/T08", "F04"). */
export function shortId(id: EntityId): string {
  const w = parseWorkId(id);
  if (!w) return id;
  return w.isTask ? `${w.stream}${w.ms}/T${w.task}` : `${w.stream}${w.ms}`;
}

/** Up/downstream neighbours of a node in the drawn graph. */
export function neighbours(model: GraphModel, id: string): { nodes: Set<string>; edges: Set<string> } {
  const ns = new Set<string>([id]);
  const es = new Set<string>();
  for (const e of model.edges) {
    if (e.source === id || e.target === id) {
      es.add(e.id);
      ns.add(e.source);
      ns.add(e.target);
    }
  }
  return { nodes: ns, edges: es };
}
