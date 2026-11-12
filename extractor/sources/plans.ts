// Plans: projects, versions, checkpoints, milestones, tasks, criteria, target-scope items, roadmap
// stages, capabilities and interfaces, with the dependency graph and the cross-project relations.
//
// Sources (casxi-build): plans/<p>.md (version tables), plans/<p>-<stage>.md (stage plans),
// plans/archive/<p>-<stage>.md (stage plans archived with their project: frozen versions such as
// cas@0.5 and kyma@0.1, with their milestones and tasks; the join gives them the archived status),
// plans/<p>-target-scope.md, plans/roadmap.md, plans/archive/cas-target-scope.md (kalyx code
// names), docs/product/capabilities.md, docs/architecture/interfaces.md, progress/README.md and
// docs/governance/repositories.md. Work state and results come from the status pages (another
// parser): every task, milestone and stage here is PLANNED / NOT RUN, every instantiated version
// `planned` and every other version `future` until the status join refines them.
//
// `parsePlans(files, ctx)` is pure (text in, model objects out) so it runs on any commit's files;
// `extractPlans(ctx)` reads the files at ctx.buildHead.

import type { Edge, EdgeKind, Entity, EntityId, ProjectId, RepoInfo } from '../../shared/model.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { parseCapabilities, parseInterfaces, parseRoadmap } from './plans-catalog.ts';
import { parseProjectPlan, parseProjects, type PlanVersion, type ProjectPlan } from './plans-projects.ts';
import { parseKalyxScope, parseKosmoScope, parseKrepiScope, parseKytoScope, type PlanScopeItem } from './plans-scope.ts';
import { dedupeEdges, parseStagePlan, type StagePlan } from './plans-stage.ts';
import { ACTIVE, ARCHIVED_STAGE_FILE, STAGED, STAGE_FILE, projectOf, versionOfAny } from './plans-util.ts';

export type { PlanVersion } from './plans-projects.ts';
export type { PlanScopeItem } from './plans-scope.ts';
export type { PlanCapability } from './plans-catalog.ts';
export type { StagePlan } from './plans-stage.ts';
export { parseStagePlan } from './plans-stage.ts';
export { parseProjectPlan, parseProjects, parseRelations, versionLabel } from './plans-projects.ts';
export { parseKalyxScope, parseKosmoScope, parseKrepiScope, parseKytoScope } from './plans-scope.ts';
export { parseCapabilities, parseInterfaces, parseRoadmap } from './plans-catalog.ts';

/** Fixed source files (besides the per-project plans, stage plans and target scopes). */
export const PLAN_SOURCES = {
  readme: 'progress/README.md',
  repositories: 'docs/governance/repositories.md',
  roadmap: 'plans/roadmap.md',
  capabilities: 'docs/product/capabilities.md',
  interfaces: 'docs/architecture/interfaces.md',
  casArchiveScope: 'plans/archive/cas-target-scope.md',
} as const;

/** The casxi-build paths parsePlans reads, chosen from the commit's file list. */
export function planPaths(all: readonly string[]): string[] {
  const fixed = new Set<string>(Object.values(PLAN_SOURCES));
  return all.filter(p =>
    fixed.has(p) || STAGE_FILE.test(p) || ARCHIVED_STAGE_FILE.test(p) || /^plans\/(krepi|kalyx|kosmo|kyto|kyma)(-target-scope)?\.md$/.test(p)).sort();
}

export interface PlansOptions {
  /** RepoInfo of the run: fills in repository owners the documents leave out. */
  repos?: readonly RepoInfo[];
  /** Every path of the commit (to check that linked plans and status pages exist). */
  known?: Iterable<string>;
}

const AGGREGATED: ReadonlySet<EdgeKind> = new Set<EdgeKind>(['criterion-prereq', 'handoff', 'takes-over', 'cross-ref', 'locks', 'version-prereq', 'depends']);
const KIND_LABEL: Partial<Record<EdgeKind, string>> = {
  'criterion-prereq': '判据级前提', handoff: '移交', 'takes-over': '承接', 'cross-ref': '引用', locks: '锁定',
  'version-prereq': '版本前提', depends: '验收依赖',
};

/** Parse every plan source in `files` (path → text). */
export function parsePlans(files: Readonly<Record<string, string>>, ctx: ParseCtx, opts: PlansOptions = {}): Part {
  const part = emptyPart();
  // Existence checks of linked plans and status pages run only when the commit's file list is given.
  const known = opts.known ? new Set([...opts.known, ...Object.keys(files)]) : undefined;
  const d = part.diagnostics;

  // Stage plans and project plans.
  const stages: StagePlan[] = [];
  for (const path of Object.keys(files).filter(p => STAGE_FILE.test(p) || ARCHIVED_STAGE_FILE.test(p)).sort()) {
    const s = parseStagePlan(files[path], path, ctx);
    if (s) stages.push(s);
  }
  const plans: ProjectPlan[] = [];
  for (const p of STAGED) {
    const path = `plans/${p}.md`;
    if (files[path] === undefined) {
      if (ACTIVE.includes(p)) d.push(diag('warning', 'plan-missing', `${path} is missing`, ctx.src(path)));
      continue;
    }
    const plan = parseProjectPlan(files[path], path, ctx, known);
    if (plan) plans.push(plan);
  }
  const facts = parseProjects(files[PLAN_SOURCES.readme], files[PLAN_SOURCES.repositories], plans, ctx, opts.repos);

  // Versions: join stage plans into the version rows.
  const versions = new Map<EntityId, PlanVersion>();
  for (const plan of plans) for (const v of plan.versions) versions.set(v.id, v);
  for (const s of stages) {
    let v = versions.get(s.version);
    if (!v && s.archived) {
      v = frozenVersion(s, ctx);
      versions.set(v.id, v);
    } else if (!v) {
      d.push(diag('warning', 'plan-version-row-missing', `${s.path} has no row in plans/${s.project}.md`, ctx.src(s.path)));
      v = {
        id: s.version, kind: 'version', title: `${s.project} ${s.stage}`, project: s.project, version: s.stage, order: 99,
        phase: 'planned', instantiated: true, plan: s.path, checkpoints: [], milestones: [], scopeItems: [], stages: [],
        src: ctx.src(s.path, 1),
      };
      versions.set(v.id, v);
      plans.find(p => p.project === s.project)?.versions.push(v);
    } else if (!v.instantiated) {
      d.push(diag('warning', 'plan-version-state', `${s.version}: ${s.path} exists but plans/${s.project}.md says 未实例化`, v.src));
    }
    v.milestones = s.milestones.map(m => m.id);
    v.checkpoints = s.checkpoints.map(c => c.id);
    if (v.statusPage && known && !known.has(v.statusPage)) d.push(diag('warning', 'plan-status-missing', `${v.id}: status page ${v.statusPage} does not exist`, v.src));
  }
  for (const v of versions.values()) {
    if (v.instantiated && !stages.some(s => s.version === v.id)) d.push(diag('warning', 'plan-stage-missing', `${v.id} is instantiated but ${v.plan} was not parsed`, v.src));
  }
  for (const p of facts.projects) {
    const plan = plans.find(x => x.project === p.id);
    if (plan) p.versions = plan.versions.map(v => v.id);
    if (p.currentVersion && !versions.has(p.currentVersion)) d.push(diag('warning', 'project-current-version', `${p.id}: current version ${p.currentVersion} is not in the version table`, p.src));
  }

  // Target scopes.
  const items: PlanScopeItem[] = [];
  const scopeOf = (p: string) => `plans/${p}-target-scope.md`;
  const open = (p: string) => plans.find(x => x.project === p)?.versions.find(v => /起$/.test(v.version))?.id;
  const scopeParsers: Record<string, () => ReturnType<typeof parseKrepiScope> | undefined> = {
    krepi: () => files[scopeOf('krepi')] !== undefined ? parseKrepiScope(files[scopeOf('krepi')], scopeOf('krepi'), ctx) : undefined,
    kalyx: () => files[scopeOf('kalyx')] !== undefined ? parseKalyxScope(files[scopeOf('kalyx')], scopeOf('kalyx'), ctx, files[PLAN_SOURCES.casArchiveScope]) : undefined,
    kosmo: () => files[scopeOf('kosmo')] !== undefined ? parseKosmoScope(files[scopeOf('kosmo')], scopeOf('kosmo'), ctx) : undefined,
    kyto: () => files[scopeOf('kyto')] !== undefined ? parseKytoScope(files[scopeOf('kyto')], scopeOf('kyto'), ctx, open('kyto')) : undefined,
  };
  for (const p of ACTIVE) {
    const r = scopeParsers[p]();
    if (!r) {
      d.push(diag('warning', 'plan-missing', `${scopeOf(p)} is missing`, ctx.src(scopeOf(p))));
      continue;
    }
    d.push(...r.diagnostics);
    for (const it of r.items) {
      const unknown = it.versions.filter(v => !versions.has(v));
      if (unknown.length > 0) {
        it.versions = it.versions.filter(v => versions.has(v));
        if (it.versions.length === 1) it.version = it.versions[0];
        else delete it.version;
        if (unknown.some(v => !/\+$/.test(v))) d.push(diag('info', 'scope-version-unknown', `${it.id}: lands in ${unknown.join(', ')}, which is not a version row`, it.src));
      }
      for (const v of it.versions) versions.get(v)!.scopeItems.push(it.id);
      items.push(it);
    }
  }

  // Catalogues.
  const roadmap = files[PLAN_SOURCES.roadmap] !== undefined ? parseRoadmap(files[PLAN_SOURCES.roadmap], PLAN_SOURCES.roadmap, ctx) : undefined;
  const caps = files[PLAN_SOURCES.capabilities] !== undefined ? parseCapabilities(files[PLAN_SOURCES.capabilities], PLAN_SOURCES.capabilities, ctx) : undefined;
  const ifs = files[PLAN_SOURCES.interfaces] !== undefined ? parseInterfaces(files[PLAN_SOURCES.interfaces], PLAN_SOURCES.interfaces, ctx) : undefined;
  for (const [what, x] of [['roadmap', roadmap], ['capabilities', caps], ['interfaces', ifs]] as const) {
    if (!x) d.push(diag('warning', 'plan-missing', `${PLAN_SOURCES[what]} is missing`, ctx.src(PLAN_SOURCES[what])));
    else d.push(...x.diagnostics);
  }
  for (const st of roadmap?.stages ?? []) {
    st.versions = [...versions.values()].filter(v => v.stages.includes(st.key)).map(v => v.id);
  }

  // Entities.
  const entities: Entity[] = [
    ...facts.projects,
    ...[...versions.values()].sort((a, b) => order(a.project) - order(b.project) || a.order - b.order),
  ];
  for (const s of stages) {
    entities.push(...s.checkpoints, ...s.milestones, ...s.tasks, ...s.cancelled, ...s.criteria);
    d.push(...s.diagnostics);
  }
  entities.push(...items, ...(roadmap?.stages ?? []), ...(caps?.capabilities ?? []), ...(ifs?.interfaces ?? []));
  for (const p of plans) d.push(...p.diagnostics);
  d.push(...facts.diagnostics);

  // Edges: stage graphs, version relations, sequences, aggregates.
  const ids = new Set(entities.map(e => e.id));
  const checkpointIds = new Set(stages.flatMap(s => s.checkpoints.map(c => c.id)));
  let edges: Edge[] = [...stages.flatMap(s => s.edges), ...plans.flatMap(p => p.edges)];
  edges = edges.map(e => ({ ...e, to: resolveTag(e.to, checkpointIds, versions) }));
  const archivedPlan = new Set(stages.filter(s => s.archived).map(s => s.path));
  for (const e of edges) {
    for (const end of [e.from, e.to]) {
      if (ids.has(end) || ids.has(end.split('#')[0])) continue;
      if (/^(system|cas)\//.test(end)) continue;      // archived namespaces: entities of other parsers, if any
      const quiet = end.startsWith('scope:') || (e.src && archivedPlan.has(e.src.path));
      d.push(diag(quiet ? 'info' : 'warning', 'plan-ref-unresolved', `${e.kind} edge ${e.from} → ${e.to}: ${end} is not defined`, e.src));
    }
  }
  for (const plan of plans) {
    const vs = [...plan.versions].sort((a, b) => a.order - b.order);
    for (let i = 1; i < vs.length; i++) {
      const floating = vs[i - 1].floating || vs[i].floating;
      edges.push({
        from: vs[i - 1].id, to: vs[i].id, kind: 'sequence', structured: true,
        ...(floating ? { label: '次序浮动' } : {}), src: vs[i].src,
      });
    }
  }
  for (const s of facts.successors) {
    const first = plans.find(p => p.project === s.to)?.versions.slice().sort((a, b) => a.order - b.order)[0];
    if (!first) continue;
    edges.push({ from: s.from, to: first.id, kind: 'sequence', structured: true, label: s.label, ...(s.src ? { src: s.src } : {}) });
  }
  // Aggregates are deduplicated apart from the direct edges: a direct version relation (pairs,
  // version-prereq from the version table) and the summary of the same kind are both kept.
  // Archived plans name ids that were retired with them (kyma 0.1's kyto/0.1/F00/… prerequisites):
  // their task-level edges stay (the join drops those to retired ids), without version summaries.
  const live = edges.filter(e => !(e.src && archivedPlan.has(e.src.path)));
  part.edges = [...dedupeEdges(edges), ...dedupeEdges(aggregate(live, checkpointIds))];
  part.entities = entities;
  return part;
}

/**
 * The version of a stage plan archived with its project: phase 'frozen', instantiated, the archived
 * status page as `statusPage`, the plan's 阶段目标 as theme and the freeze banner as summary.
 */
export function frozenVersion(s: StagePlan, ctx: ParseCtx): PlanVersion {
  const a = s.archived ?? {};
  return {
    id: s.version, kind: 'version', title: `${s.project} ${s.stage}`, project: s.project, version: s.stage, order: 0,
    ...(a.goal ? { theme: a.goal } : {}), ...(a.banner ? { summary: a.banner } : {}),
    phase: 'frozen', instantiated: true, plan: s.path, ...(a.statusPage ? { statusPage: a.statusPage } : {}),
    checkpoints: [], milestones: [], scopeItems: [], stages: [], src: ctx.src(s.path, 1),
  };
}

/** A tag target `<p>@vX.Y.Z` stays a checkpoint when one exists, else becomes the version `<p>@X.Y`. */
function resolveTag(id: EntityId, checkpoints: ReadonlySet<string>, versions: ReadonlyMap<string, unknown>): EntityId {
  if (!/^[a-z]+@v\d/.test(id) || checkpoints.has(id)) return id;
  const v = id.replace(/@v(\d+\.\d+)\..*$/, '@$1');
  return versions.has(v) ? v : id;
}

/**
 * Version-level summaries of cross-project edges: one edge per (from version, to version, kind)
 * with a counted label; structured when at least one underlying edge is.
 */
function aggregate(edges: Edge[], checkpoints: ReadonlySet<string>): Edge[] {
  const groups = new Map<string, Edge[]>();
  const cpVersion = (id: EntityId) => (checkpoints.has(id) ? id.replace(/@v(\d+\.\d+)\..*$/, '@$1') : undefined);
  for (const e of edges) {
    if (!AGGREGATED.has(e.kind)) continue;
    const isVersion = (id: string) => /^[a-z]+@v?\d/.test(id);   // version or checkpoint
    if (isVersion(e.from) && isVersion(e.to)) continue;     // already version-level
    const fv = versionOfAny(e.from, cpVersion), tv = versionOfAny(e.to, cpVersion);
    if (!fv || !tv || projectOf(fv) === projectOf(tv)) continue;
    const k = `${fv}\u0000${tv}\u0000${e.kind}`;
    let g = groups.get(k);
    if (!g) groups.set(k, (g = []));
    g.push(e);
  }
  const out: Edge[] = [];
  for (const [k, g] of groups) {
    const [from, to, kind] = k.split('\u0000') as [string, string, EdgeKind];
    const structured = g.filter(e => e.structured).length;
    const pairs = new Set(g.map(e => `${e.from}→${e.to}`)).size;
    const label = `${KIND_LABEL[kind] ?? kind} ×${pairs}${structured > 0 && structured < g.length ? `（表格 ${structured}）` : ''}`;
    out.push({ from, to, kind, structured: structured > 0, label, aggregate: { count: pairs, structured }, ...(g[0].src ? { src: g[0].src } : {}) });
  }
  return out;
}

const ORDER: ProjectId[] = ['krepi', 'kalyx', 'kosmo', 'kyto'];
const order = (p: string) => (ORDER.indexOf(p as ProjectId) + 1 || 99);

/** Read the plan sources at ctx.buildHead and parse them. */
export async function extractPlans(ctx: ExtractCtx): Promise<Part> {
  const all = await ctx.snap.list();
  const files: Record<string, string> = {};
  await Promise.all(planPaths(all).map(async p => {
    const text = await ctx.snap.readText(p);
    if (text !== undefined) files[p] = text;
  }));
  return parsePlans(files, ctx, { repos: ctx.infos, known: all });
}
