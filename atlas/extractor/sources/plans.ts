// Plans: projects, versions, checkpoints, milestones, tasks, criteria, target-scope items, roadmap
// stages, capabilities and interfaces, with the dependency graph and the cross-project relations.
//
// Sources (casxi-build): plans/<p>.md (version tables), plans/<p>-<stage>.md (stage plans),
// plans/archive/<p>-<stage>.md (stage plans archived with their project: frozen versions such as
// cas@0.5 and kyma@0.1, with their milestones and tasks; the join gives them the archived status),
// plans/<p>-target-scope.md (with krepi's per-version pages plans/krepi-target-v<x.y>.md and code
// catalogue plans/krepi-target-codes.md), plans/roadmap.md, plans/archive/cas-target-scope.md (kalyx code
// names), docs/product/capabilities.md, docs/architecture/interfaces.md, progress/README.md and
// docs/governance/repositories.md. Work state and results come from the status pages (another
// parser): every task, milestone and stage here is PLANNED / NOT RUN, every instantiated version
// `planned` and every other version `future` until the status join refines them.
//
// `parsePlans(files, ctx)` is pure (text in, model objects out) so it runs on any commit's files;
// `extractPlans(ctx)` reads the files at ctx.buildHead. In a session (extractor/session.ts) each page is read again only
// when it has changed (the `Leaf`s below); what joins the pages is made anew.

import type { Diagnostic, Edge, EdgeKind, Entity, EntityId, RepoInfo } from '../../shared/model.ts';
import { byOriginalPath, originalPath } from '../lib/archive.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { readLeaf, type Facts, type Leaf, type LeafRun } from '../lib/memory.ts';
import { alternation, projectPattern } from '../lib/projects.ts';
import { OldReading, type Permit } from '../old-reading/index.ts';
import { CATALOGUE_MIN, catalogueIds, missingCatalogueIsError, parseCapabilities, parseInterfaces, parseRoadmap } from './plans-catalog.ts';
import { parseProjectPlan, parseProjects, type PlanVersion, type ProjectPlan } from './plans-projects.ts';
import {
  cellReading, krepiCrossProject, parseCodeScope, parseKalyxScope, parseKrepiScope, parseKytoScope, scopeRelations, withoutJoinedRefs,
  type PlanScopeItem, type ScopeParse,
} from './plans-scope.ts';
import { dedupeEdges, milestonePages, parseStagePlan, type MilestonePage, type StagePlan } from './plans-stage.ts';
import {
  activeProjects, archivedStageFile, KREPI_TARGET_CODES, KREPI_TARGET_PAGE, milestonePlanFile, plain, projectOf, stagedProjects, stageFile,
  uniq, versionOfAny,
} from './plans-util.ts';

export type { PlanVersion } from './plans-projects.ts';
export type { PlanScopeItem } from './plans-scope.ts';
export type { PlanCapability } from './plans-catalog.ts';
export type { StagePlan } from './plans-stage.ts';
export { parseStagePlan } from './plans-stage.ts';
export { parseProjectPlan, parseProjects, parseRelations, versionLabel } from './plans-projects.ts';
export {
  krepiCodeParts, krepiCrossProject, parseCodeScope, parseKalyxScope, parseKrepiCodes, parseKrepiScope, parseKytoScope, scopeRelations,
} from './plans-scope.ts';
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

/** A delivery plan or a target scope, plans/<p>.md and plans/<p>-target-scope.md, of a staged project (lib/projects.ts). */
const projectPage = () => projectPattern('plan-page', n => new RegExp(`^plans\\/(?:${alternation(n.staged)})(-target-scope)?\\.md$`));

/** The casxi-build paths parsePlans reads, chosen from the commit's file list by their original paths (lib/archive.ts). */
export function planPaths(all: readonly string[]): string[] {
  const fixed = new Set<string>(Object.values(PLAN_SOURCES));
  return byOriginalPath(all.filter(path => {
    const p = originalPath(path);
    return fixed.has(p) || stageFile().test(p) || milestonePlanFile().test(p) || archivedStageFile().test(p) || projectPage().test(p)
      || KREPI_TARGET_PAGE.test(p) || p === KREPI_TARGET_CODES;
  }));
}

export interface PlansOptions {
  /** RepoInfo of the run: fills in repository owners the documents leave out. */
  repos?: readonly RepoInfo[];
  /** Every path of the commit (to check that linked plans and status pages exist). */
  known?: Iterable<string>;
  /**
   * The files are versions in history, not current pages: the target scopes are read with the old
   * headers of lib/legacy.ts too. The extractor reads the current pages (default false).
   */
  legacy?: boolean;
  /** What the old reading may read (old-reading/permit.ts); by default as before the switch. */
  old?: OldReading;
}

const AGGREGATED: ReadonlySet<EdgeKind> = new Set<EdgeKind>(['criterion-prereq', 'handoff', 'cross-ref', 'locks', 'version-prereq', 'depends']);
const KIND_LABEL: Partial<Record<EdgeKind, string>> = {
  'criterion-prereq': '判据级前提', handoff: '移交', 'cross-ref': '引用', locks: '锁定',
  'version-prereq': '版本前提', depends: '验收依赖',
};

/** What the plan sources give, with the leave of the rows the old reading read (StagePlan.prereqPermits). */
export type PlansPart = Part & { prereqPermits?: ReadonlyMap<string, Permit> };

/**
 * A page as its remembered reader takes it (lib/memory.ts): the path it is read under, the paths its source references
 * name (an archived page is read under its original one) and its text.
 */
interface Page {
  path: string;
  at: string[];
  text: string;
}

// The parsers of the pages, each with what it is given of the other pages. The assembly below changes what they give:
// every run has its own copy.
const PROJECT_PLAN: Leaf<Page & { check: boolean }, { known(path: string): boolean }, ProjectPlan | undefined> = {
  name: 'project-plan',
  read: ({ text, path, check }, { known }, { ctx }) => parseProjectPlan(text, path, ctx, check ? { has: known } : undefined),
};
/** `leaves`: the keys of StagePlan.prereqPermits; a leave counts for its run, which asks for it again. */
const STAGE_PLAN: Leaf<Page & { pages: MilestonePage[]; closed: boolean }, Facts, { plan: Omit<StagePlan, 'prereqPermits'>; leaves: string[] } | undefined> = {
  name: 'stage-plan',
  read({ text, path, pages, closed }, _facts, { ctx, old }) {
    const s = parseStagePlan(text, path, ctx, pages, closed, old);
    if (!s) return undefined;
    const { prereqPermits, ...plan } = s;
    return { plan, leaves: [...prereqPermits.keys()] };
  },
};
const KREPI_SCOPE: Leaf<Page & { pages: Record<string, string>; codes?: string; legacy?: boolean; order: EntityId[] }, Facts, ScopeParse> = {
  name: 'krepi-scope',
  read: ({ text, path, pages, codes, legacy, order }, _facts, { ctx }) => parseKrepiScope(text, path, ctx, pages, codes, legacy, order),
};
const KALYX_SCOPE: Leaf<Page & { archive?: string; order: EntityId[] }, Facts, ScopeParse> = {
  name: 'kalyx-scope',
  read: ({ text, path, archive, order }, _facts, { ctx }) => parseKalyxScope(text, path, ctx, archive, order),
};
const KYTO_SCOPE: Leaf<Page & { legacy?: boolean; order: EntityId[] }, Facts, ScopeParse> = {
  name: 'kyto-scope',
  read: ({ text, path, legacy, order }, _facts, { ctx }) => parseKytoScope(text, path, ctx, order, legacy),
};
const CODE_SCOPE: Leaf<Page & { project: string; order: EntityId[] }, Facts, ScopeParse> = {
  name: 'code-scope',
  read: ({ project, text, path, order }, _facts, { ctx }) => parseCodeScope(project, text, path, ctx, order),
};
const CROSS_PROJECT: Leaf<Page & { order: EntityId[] }, { has(id: string): boolean }, ReturnType<typeof krepiCrossProject>> = {
  name: 'krepi-cross',
  read: ({ text, path, order }, { has }, { ctx }) => krepiCrossProject(text, path, ctx, id => has(id), cellReading('krepi', order)),
};
const ROADMAP: Leaf<Page, Facts, ReturnType<typeof parseRoadmap>> = { name: 'roadmap', read: ({ text, path }, _facts, { ctx }) => parseRoadmap(text, path, ctx) };
const CAPABILITIES: Leaf<Page, Facts, ReturnType<typeof parseCapabilities>> = { name: 'capabilities', read: ({ text, path }, _facts, { ctx }) => parseCapabilities(text, path, ctx) };
const INTERFACES: Leaf<Page, Facts, ReturnType<typeof parseInterfaces>> = { name: 'interfaces', read: ({ text, path }, _facts, { ctx }) => parseInterfaces(text, path, ctx) };

/** Parse every plan source in `files` (path → text). */
export function parsePlans(files: Readonly<Record<string, string>>, ctx: ParseCtx, opts: PlansOptions = {}): PlansPart {
  const part: PlansPart = emptyPart();
  // Existence checks of linked plans and status pages run only when the commit's file list is given.
  const known = opts.known ? new Set([...opts.known, ...Object.keys(files)]) : undefined;
  const d = part.diagnostics;
  const run: LeafRun = { ctx, old: opts.old ?? new OldReading() };
  const page = (path: string, more: readonly string[] = []): Page => ({ path, at: [path, ...more].map(p => ctx.src(p).path), text: files[path] ?? '' });

  // Project plans, then the stage plans: a closed stage is read with the old headers too.
  const plans: ProjectPlan[] = [];
  for (const p of stagedProjects()) {
    const path = `plans/${p}.md`;
    if (files[path] === undefined) {
      // A project founded after this commit (koine before ADR-0054) has no plans yet: nothing is missing.
      if (activeProjects().includes(p) && !notYetFounded(files, p)) d.push(diag('warning', 'plan-missing', `${path} is missing`, ctx.src(path)));
      continue;
    }
    const plan = readLeaf(PROJECT_PLAN, { ...page(path), check: known !== undefined }, { known: p => known!.has(p) }, run);
    if (plan) plans.push(plan);
  }
  const facts = parseProjects(files[PLAN_SOURCES.readme], files[PLAN_SOURCES.repositories], plans, ctx, opts.repos, run.old);

  // A closed stage: its version row comes before the project's current version in the version table
  // (progress/README.md names the current one); its plan keeps the headers it was written with (lib/legacy.ts).
  const rowOrder = new Map(plans.flatMap(p => p.versions.map(v => [v.id, v.order] as const)));
  const current = new Map(facts.projects.map(p => [p.id, p.currentVersion]));
  const closed = (path: string): boolean => {
    const m = stageFile().exec(path);
    if (!m) return false;
    const now = current.get(m[1]);
    const at = rowOrder.get(`${m[1]}@${m[2]}`);
    const cur = now !== undefined ? rowOrder.get(now) : undefined;
    return at !== undefined && cur !== undefined && at < cur;
  };
  const stages: StagePlan[] = [];
  for (const path of Object.keys(files).filter(p => stageFile().test(p) || archivedStageFile().test(p)).sort()) {
    const pages = milestonePages(files, path);
    const s = readLeaf(STAGE_PLAN, { ...page(path, pages.map(p => p.path)), pages, closed: closed(path) }, {}, run);
    if (s) stages.push({ ...s.plan, prereqPermits: new Map(s.leaves.map(at => [at, run.old.permit({ kind: 'plan', file: path })!])) });
  }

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
      d.push(diag('warning', 'plan-version-state', `${s.version}: ${s.path} exists, and the version table of plans/${s.project}.md does not link it`, v.src));
    }
    v.milestones = s.milestones.map(m => m.id);
    v.checkpoints = s.checkpoints.map(c => c.id);
    if (s.queueChanges.length > 0) v.queueChanges = s.queueChanges;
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
  const versionOrder = (p: string) => (plans.find(x => x.project === p)?.versions ?? []).slice().sort((a, b) => a.order - b.order).map(v => v.id);
  // The projects with tables of their own (krepi, kalyx, kyto: L01, L04–L06, L08–L11, T36, T37) have their parsers; every
  // other founded project's target scope is read by the code catalogue (L02 or L03) and the split codes (L07), with
  // the codes of its row of the key table (parseCodeScope; koine/0.3/A02/T02 D3).
  const scopeParsers: Record<string, () => ScopeParse | undefined> = {
    // The krepi code catalogue is read whether or not the scope page is there (DD-158).
    krepi: () => {
      if (files[scopeOf('krepi')] === undefined && files[KREPI_TARGET_CODES] === undefined) return undefined;
      const pages = Object.fromEntries(Object.keys(files).filter(p => KREPI_TARGET_PAGE.test(p)).sort().map(p => [p, files[p]]));
      const input = { ...page(scopeOf('krepi'), [KREPI_TARGET_CODES, ...Object.keys(pages)]), pages, codes: files[KREPI_TARGET_CODES], legacy: opts.legacy, order: versionOrder('krepi') };
      return readLeaf(KREPI_SCOPE, input, {}, run);
    },
    kalyx: () => files[scopeOf('kalyx')] !== undefined
      ? readLeaf(KALYX_SCOPE, { ...page(scopeOf('kalyx')), archive: files[PLAN_SOURCES.casArchiveScope], order: versionOrder('kalyx') }, {}, run) : undefined,
    kyto: () => files[scopeOf('kyto')] !== undefined ? readLeaf(KYTO_SCOPE, { ...page(scopeOf('kyto')), legacy: opts.legacy, order: versionOrder('kyto') }, {}, run) : undefined,
  };
  const codeScope = (p: string) => (files[scopeOf(p)] !== undefined ? readLeaf(CODE_SCOPE, { ...page(scopeOf(p)), project: p, order: versionOrder(p) }, {}, run) : undefined);
  for (const p of activeProjects()) {
    const r = Object.hasOwn(scopeParsers, p) ? scopeParsers[p]() : codeScope(p);
    if (r && files[scopeOf(p)] === undefined && !notYetFounded(files, p)) d.push(diag('warning', 'plan-missing', `${scopeOf(p)} is missing`, ctx.src(scopeOf(p))));
    if (!r) {
      if (!notYetFounded(files, p)) d.push(diag('warning', 'plan-missing', `${scopeOf(p)} is missing`, ctx.src(scopeOf(p))));
      continue;
    }
    d.push(...r.diagnostics);
    for (const it of r.items) {
      const unknown = it.versions.filter(v => !versions.has(v));
      if (unknown.length > 0) {
        it.versions = it.versions.filter(v => versions.has(v));
        // The version it belongs to stays when it is a row (krepi's entries: their page's); else its only version.
        if (it.version === undefined || !versions.has(it.version)) {
          if (it.versions.length === 1) it.version = it.versions[0];
          else delete it.version;
        }
        if (unknown.some(v => !/\+$/.test(v))) d.push(diag('info', 'scope-version-unknown', `${it.id}: lands in ${unknown.join(', ')}, which is not a version row`, it.src));
      }
      for (const v of it.versions) {
        const ver = versions.get(v)!;
        if (it.level === 'code') (ver.scopeCodes ??= []).push(it.id);
        else ver.scopeItems.push(it.id);
      }
      items.push(it);
    }
  }

  // Catalogues.
  const roadmap = files[PLAN_SOURCES.roadmap] !== undefined ? readLeaf(ROADMAP, page(PLAN_SOURCES.roadmap), {}, run) : undefined;
  const caps = files[PLAN_SOURCES.capabilities] !== undefined ? readLeaf(CAPABILITIES, page(PLAN_SOURCES.capabilities), {}, run) : undefined;
  const ifs = files[PLAN_SOURCES.interfaces] !== undefined ? readLeaf(INTERFACES, page(PLAN_SOURCES.interfaces), {}, run) : undefined;
  for (const [what, x] of [['roadmap', roadmap], ['capabilities', caps], ['interfaces', ifs]] as const) {
    if (!x) d.push(diag('warning', 'plan-missing', `${PLAN_SOURCES[what]} is missing`, ctx.src(PLAN_SOURCES[what])));
    else d.push(...x.diagnostics);
    // A missing catalogue holds no ID: the numbering's error too (plans-catalog.ts, koine/0.3/A01/T02 batch 3), an
    // existence check like the others, with the commit's file list.
    if (!x && what !== 'roadmap' && known && missingCatalogueIsError()) {
      const prefix = what === 'capabilities' ? 'CAP' : 'IF';
      d.push(catalogueIds(prefix, CATALOGUE_MIN[prefix], PLAN_SOURCES[what], ctx));
    }
  }
  // R stages: krepi's version table has a stage column; the others name R0x in theme or contents.
  // The roadmap's 仓库启动/依赖 cell adds every version it writes, whatever the clause says of it ("产品屏与
  // 键盘的比较与选型在 kyto 0.1", "CAS 锁定的 kalyx 标签不早于 `v0.3.0`（…在 kalyx 0.3 的 X6）"): the versions
  // the stage is worked on in or waits for (OD-D662).
  const stageKeys = (roadmap?.stages ?? []).map(st => st.key);
  for (const st of roadmap?.stages ?? []) {
    for (const m of plain(st.start).matchAll(/(?<![0-9A-Za-z_/])(krepi|kalyx|kosmo|kyto|koine) (\d+\.\d+)(?![0-9.])/g)) {
      const v = versions.get(`${m[1]}@${m[2]}`);
      if (v && !v.stages.includes(st.key)) v.stages = [...v.stages, st.key].sort((a, b) => stageKeys.indexOf(a) - stageKeys.indexOf(b));
    }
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

  // Edges: stage graphs, version relations, target-scope relations, sequences, aggregates.
  const ids = new Set(entities.map(e => e.id));
  const checkpointIds = new Set(stages.flatMap(s => s.checkpoints.map(c => c.id)));
  const archivedPlan = new Set(stages.filter(s => s.archived).map(s => s.path));
  const stageEdges = withoutArchivedRelations(stages.flatMap(s => s.edges), archivedPlan, ctx, d);
  const scopeIds = new Set(items.map(i => i.id));
  let scopeEdges = scopeRelations(items, id => scopeIds.has(id));
  if (files[scopeOf('krepi')] !== undefined) {
    const x = readLeaf(CROSS_PROJECT, { ...page(scopeOf('krepi')), order: versionOrder('krepi') }, { has: id => scopeIds.has(id) }, run);
    scopeEdges.push(...x.edges);
    d.push(...x.diagnostics);
  }
  scopeEdges = withoutJoinedRefs(dedupeEdges(scopeEdges));
  d.push(...twoWay(scopeEdges, ctx));
  let edges: Edge[] = [...withoutWaitedRefs(stageEdges), ...plans.flatMap(p => p.edges), ...scopeEdges];
  edges = edges.map(e => ({ ...e, to: resolveTag(e.to, checkpointIds, versions) }));
  for (const e of edges) {
    for (const end of [e.from, e.to]) {
      if (ids.has(end) || ids.has(end.split('#')[0])) continue;
      if (/^(system|cas)\//.test(end)) continue;      // archived namespaces: entities of other parsers, if any
      const quiet = end.startsWith('scope:') || (e.src && archivedPlan.has(originalPath(e.src.path)));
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
  const live = edges.filter(e => !(e.src && archivedPlan.has(originalPath(e.src.path))));
  const vOrder = (v: EntityId) => versions.get(v)?.order ?? 0;
  const scopeSpan = new Map(items.filter(i => i.versions.length > 0).map(i => {
    const vs = i.versions.slice().sort((a, b) => vOrder(a) - vOrder(b));
    return [i.id, { first: vs[0], last: vs[vs.length - 1] }] as const;
  }));
  part.edges = [...dedupeEdges(edges), ...dedupeEdges(aggregate(live, checkpointIds, scopeSpan))];
  part.entities = entities;
  const permits = stages.flatMap(s => [...s.prereqPermits]);
  if (permits.length > 0) part.prereqPermits = new Map(permits);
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
 * with a counted label; structured when at least one underlying edge is. A scope item stands for
 * its last version on the waiting side and its first on the prerequisite side (`scopeSpan`); such
 * summaries are kept apart, labelled 目标全集…, and carry `targetScope`.
 */
function aggregate(edges: Edge[], checkpoints: ReadonlySet<string>, scopeSpan: ReadonlyMap<EntityId, { first: EntityId; last: EntityId }> = new Map()): Edge[] {
  const groups = new Map<string, Edge[]>();
  const cpVersion = (id: EntityId) => (checkpoints.has(id) ? id.replace(/@v(\d+\.\d+)\..*$/, '@$1') : undefined);
  const versionOf = (id: EntityId, side: 'first' | 'last') => (id.startsWith('scope:') ? scopeSpan.get(id)?.[side] : versionOfAny(id, cpVersion));
  for (const e of edges) {
    if (!AGGREGATED.has(e.kind)) continue;
    const isVersion = (id: string) => /^[a-z]+@v?\d/.test(id);   // version or checkpoint
    if (isVersion(e.from) && isVersion(e.to)) continue;     // already version-level
    const fv = versionOf(e.from, 'last'), tv = versionOf(e.to, 'first');
    if (!fv || !tv || projectOf(fv) === projectOf(tv)) continue;
    const scope = e.targetScope ? 'scope' : '';
    const k = `${fv}\u0000${tv}\u0000${e.kind}\u0000${scope}`;
    let g = groups.get(k);
    if (!g) groups.set(k, (g = []));
    g.push(e);
  }
  const out: Edge[] = [];
  for (const [k, g] of groups) {
    const [from, to, kind, scope] = k.split('\u0000') as [string, string, EdgeKind, string];
    const structured = g.filter(e => e.structured).length;
    const pairs = new Set(g.map(e => `${e.from}→${e.to}`)).size;
    const word = scope ? (kind === 'version-prereq' ? '目标全集前提' : `目标全集${KIND_LABEL[kind] ?? kind}`) : (KIND_LABEL[kind] ?? kind);
    const label = `${word} ×${pairs}${structured > 0 && structured < g.length ? `（表格 ${structured}）` : ''}`;
    out.push({
      from, to, kind, structured: structured > 0, label, aggregate: { count: pairs, structured },
      ...(scope ? { targetScope: true as const } : {}), ...(g[0].src ? { src: g[0].src } : {}),
    });
  }
  return out;
}

/**
 * Target-scope prerequisites stated in both directions (kyto「采集与扩展器件」waits on krepi 0.5's
 * IF-15 ADR, whose input is that item's capability package): both are kept, as the documents say
 * both; one info diagnostic lists the pairs, since a ranking has to tolerate the cycle.
 */
function twoWay(edges: readonly Edge[], ctx: ParseCtx): Diagnostic[] {
  const prereq = edges.filter(e => e.kind === 'version-prereq');
  const keys = new Set(prereq.map(e => `${e.from}\u0000${e.to}`));
  const pairs = uniq(prereq.filter(e => e.from < e.to && keys.has(`${e.to}\u0000${e.from}`)).map(e => `${e.from} ⇄ ${e.to}`));
  if (pairs.length === 0) return [];
  const src = prereq.find(e => keys.has(`${e.to}\u0000${e.from}`))?.src;
  return [diag('info', 'scope-prereq-two-way', `target-scope prerequisites stated both ways: ${pairs.join('；')}`, src ?? ctx.src('plans/krepi-target-scope.md'))];
}

/** Task id of a work or criterion id ("krepi/0.1/F01/T04#D4" → "krepi/0.1/F01/T04"). */
const workOf = (id: EntityId) => id.split('#')[0];
/** Whether work item `outer` (a task or milestone) is or contains `inner`. */
const within = (outer: EntityId, inner: EntityId) => inner === outer || inner.startsWith(`${outer}/`);

/**
 * Without the mentions (`cross-ref`, structured false) a prerequisite table already states: one between two tasks that a
 * `criterion-prereq` of the same direction joins (from a criterion of the task, to the work item or one that holds it).
 */
export function withoutWaitedRefs(edges: readonly Edge[]): Edge[] {
  const waits = edges.filter(e => e.kind === 'criterion-prereq');
  return edges.filter(e => !(e.kind === 'cross-ref' && !e.structured
    && waits.some(w => workOf(w.from) === workOf(e.from) && within(workOf(w.to), workOf(e.to)))));
}

/**
 * Cross-project edges of plans archived with their project into live projects are left out: the
 * archived ids are void and were re-instantiated elsewhere (kyma 0.1's decision tasks in kyto 0.1,
 * progress/README.md), so their relations would show as live ones on active pages. Relations
 * inside the frozen version stay. One info diagnostic per plan counts what was left out.
 */
function withoutArchivedRelations(edges: readonly Edge[], archived: ReadonlySet<string>, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const dropped = new Map<string, number>();
  const out = edges.filter(e => {
    const path = e.src && originalPath(e.src.path);
    if (!path || !archived.has(path)) return true;
    const a = projectOf(e.from), b = projectOf(e.to);
    if (!a || !b || a === b) return true;
    const other = a === /^plans\/archive\/([a-z]+)-/.exec(path)?.[1] ? b : a;
    if (!activeProjects().includes(other)) return true;
    dropped.set(path, (dropped.get(path) ?? 0) + 1);
    return false;
  });
  for (const [path, n] of dropped) {
    diags.push(diag('info', 'plan-archived-relation', `${path}: ${n} cross-project edges into live projects left out (the archived ids are void)`, ctx.src(path)));
  }
  return out;
}

/** Whether `p` has no plan files at all at this commit: an active project founded later (koine before ADR-0054). */
function notYetFounded(files: Readonly<Record<string, string | undefined>>, p: string): boolean {
  return !Object.keys(files).some(path => path === `plans/${p}.md` || path.startsWith(`plans/${p}-`));
}

/** The order of the versions: the founded projects in the key table's order, then the rest. */
const order = (p: string) => (activeProjects().indexOf(p) + 1 || 99);

/**
 * Read the plan sources at ctx.buildHead and parse them. The files are parsed under their original
 * paths (lib/archive.ts: the plan parsers match paths), with source references where the files are.
 * A link in an archived plan is therefore resolved from the original path, which is right only for
 * links into the archive directory; the one link the parsers read there is the archived plan's link
 * to its archived status page. `old`: what the old reading may read at that commit (old-reading/permit.ts).
 */
export async function extractPlans(ctx: ExtractCtx, old?: OldReading): Promise<PlansPart> {
  const all = await ctx.snap.list();
  const real = new Map(planPaths(all).map(p => [originalPath(p), p]));
  const files: Record<string, string> = {};
  await Promise.all([...real].map(async ([p, at]) => {
    const text = await ctx.snap.readText(at);
    if (text !== undefined) files[p] = text;
  }));
  const src: ParseCtx['src'] = (path, line, endLine, anchor) => ctx.src(real.get(path) ?? path, line, endLine, anchor);
  return parsePlans(files, { buildHead: ctx.buildHead, src }, { repos: ctx.infos, known: all.map(originalPath), ...(old ? { old } : {}) });
}
