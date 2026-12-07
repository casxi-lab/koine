// The plan entities at a commit of koine (koine/0.3/A03/T01 D2, inventory no 73–76): what the
// active-slot and next-step functions of atlas/shared/ledger/next.ts read from git. For each project's
// current stage (the stage the overview's status page link names, and any other stage asked for, such
// as the effectivity table's) it reads
// - the stage plan: tasks, their queue positions, acceptance dependencies, criterion keys, reserved
//   rows, budget cells and cancellations, by the extractor's own reading (parseStagePlan, with the
//   milestone pages of a split plan and the table spec of the same commit's metadata.md);
// - the YAML heads of the records under progress/history/<project>/ that name a task of the stage
//   (`task`), in the order they were merged as far as the tree tells it (the file name's date, the
//   start record first, then the batch number, then the path): kind, batch, `batches`, `budget_used`,
//   `gate_runs_used`, `criteria_unchecked` and whether `criteria_progress` is there;
// - whether the stage's gate is closed: the checkpoint record of its tag v<stage>.0 is merged (阶段门的
//   关闭记录, metadata.md 编号与租约, 作废; the checkpoint records' `tag`).
// A commit whose metadata.md has no table spec (before ADR-0078) is history, read as the extractor
// reads it (extractor/lib/spec.ts): with a later spec (`fallback`: main's, or the pinned commit's) and
// the old headers of lib/legacy.ts too. Without any spec, no stage is read.
// Nothing is read from prose. Texts are read through the import's GitTree (one cat-file per commit for
// what is new, by blob), and the parsed plans and heads are kept by blob, so walking commits one by
// one reads only what changed. PlanSource keeps the last commits read for the reconciler and the
// continuous mirror (their planAt is synchronous: `load` first, then `view`).

import { parseCtx } from '../extractor/lib/context.ts';
import { withTableSpec, type TableSpec } from '../extractor/lib/spec.ts';
import { vocab } from '../extractor/lib/vocab.ts';
import { configureIds, idKeys } from '../shared/ids.ts';
import { parseStagePlan } from '../extractor/sources/plans-stage.ts';
import { parseProgressReadme } from '../extractor/sources/status.ts';
import { factsIndex, ledgerFacts } from '../shared/ledger/facts.ts';
import { planView, type PlanRecord, type PlanStage, type PlanTask, type PlanViewAll, type Reading } from '../shared/ledger/next.ts';
import type { Group, LedgerEvent, Projection } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { tableSpecOf, withSpec } from './import/read.ts';
import { BlobCache, GitTree } from './import/tree.ts';
import { readHead, type Head } from './reconcile/records.ts';

/** The plan at a commit: its stages and each project's current stage. */
export interface PlanAt {
  commit: string;
  stages: PlanStage[];
  /** Project → its current stage (the overview's). */
  current: Map<string, string>;
}

const OVERVIEW = 'progress/README.md';
const STAGE_PAGE = /^progress\/projects\/([a-z]+)-([0-9]+\.[0-9]+)\.md$/;
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const int = (v: unknown): number | undefined => (typeof v === 'number' && Number.isSafeInteger(v) ? v : undefined);

/** What the parses keep between commits: the plans by their texts' blobs, the heads by blob. */
export class PlanCache {
  readonly blobs = new BlobCache();
  readonly plans = new Map<string, PlanTask[]>();
  readonly heads = new Map<string, Head | null>();
}

/** A record head as the functions read it (undefined: not a record of the stage). */
function planRecord(path: string, h: Head, prefix: string): PlanRecord | undefined {
  if (typeof h.kind !== 'string' || typeof h.task !== 'string' || !h.task.startsWith(prefix)) return undefined;
  const batches = isObj(h.batches)
    ? Object.fromEntries(Object.entries(h.batches).map(([k, v]) => [String(k), Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []]))
    : undefined;
  const r: PlanRecord = { path, kind: h.kind, task: h.task };
  if (int(h.batch) !== undefined) r.batch = int(h.batch);
  if (batches) r.batches = batches;
  if (int(h.budget_used) !== undefined) r.budgetUsed = int(h.budget_used);
  if (int(h.gate_runs_used) !== undefined) r.gateRunsUsed = int(h.gate_runs_used);
  if (int(h.criteria_unchecked) !== undefined) r.unchecked = int(h.criteria_unchecked);
  if (isObj(h.criteria_progress) && Object.keys(h.criteria_progress).length > 0) r.progress = true;
  return r;
}

const fileDay = (path: string) => /\/([0-9]{4}-[0-9]{2}-[0-9]{2})-[^/]*$/.exec(path)?.[1] ?? '';

/** Merge order as far as the tree tells it: the file name's date, a start record first, the batch number, the path. */
function mergeOrder(a: PlanRecord, b: PlanRecord): number {
  const d = fileDay(a.path).localeCompare(fileDay(b.path));
  if (d !== 0) return d;
  const rank = (r: PlanRecord) => (r.kind === 'start' ? 0 : 1);
  return rank(a) - rank(b) || (a.batch ?? 0) - (b.batch ?? 0) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

/** Run `fn` with the spec as the parsers' (and the id patterns), as history (old headers too) when `history`. */
function withSpecOf<T>(spec: TableSpec, history: boolean, fn: () => T): T {
  if (!history) return withSpec(spec, fn);
  const before = idKeys();
  configureIds(vocab(spec).ids);
  try {
    return withTableSpec(spec, fn, true);
  } finally {
    configureIds(before);
  }
}

/** The table spec of a metadata.md text, or undefined when it has none. */
function specOf(metadata: string | undefined, commit: string): TableSpec | undefined {
  if (metadata === undefined) return undefined;
  try {
    return tableSpecOf(metadata, commit);
  } catch {
    return undefined;
  }
}

/**
 * The plan at the tree's commit; `extra` adds stages (project → stage) to the overview's current ones;
 * `fallback` is the spec a commit without one is read with, as history.
 */
export async function readPlan(tree: GitTree, cache = new PlanCache(), extra: ReadonlyMap<string, string> = new Map(), fallback?: TableSpec): Promise<PlanAt> {
  const own = specOf(await tree.read('docs/governance/metadata.md'), tree.commit);
  const history = own === undefined;
  const ts = own ?? fallback;
  if (!ts) return { commit: tree.commit, stages: [], current: new Map() };
  // Without the overview (a repository that is not koine's whole tree), only the stages asked for.
  const overview = await tree.read(OVERVIEW);
  const read = overview === undefined ? { projects: [] } : withSpecOf(ts, history, () => parseProgressReadme(overview, { repo: 'casxi-build', path: OVERVIEW, sha: tree.commit }, history));
  const current = new Map<string, string>();
  for (const p of read.projects) {
    const m = p.statusPage ? STAGE_PAGE.exec(p.statusPage) : null;
    if (m && m[1] === p.project) current.set(p.project, m[2]);
  }
  const want = new Set([...current].map(([p, s]) => `${p}/${s}`));
  for (const [p, s] of extra) want.add(`${p}/${s}`);
  const plans = await tree.list('plans');
  const metaBlob = (await tree.list('docs/governance')).find(e => e.path === 'docs/governance/metadata.md')?.blob ?? '';
  const stages: PlanStage[] = [];
  for (const key of [...want].sort()) {
    const [project, stage] = key.split('/');
    const path = `plans/${project}-${stage}.md`;
    const entry = plans.find(e => e.path === path);
    if (!entry) continue;
    const pages = plans.filter(e => e.path.startsWith(`plans/${project}-${stage}-`) && /-[a-z][0-9]{2}\.md$/.test(e.path));
    const blobKey = [history ? `history:${ts.fingerprint}` : metaBlob, entry.blob, ...pages.map(p => `${p.path}:${p.blob}`)].join('\u0000');
    let tasks = cache.plans.get(blobKey);
    if (!tasks) {
      const texts = await tree.readMany([path, ...pages.map(p => p.path)]);
      const parsed = withSpecOf(ts, history, () => parseStagePlan(texts.get(path) ?? '', path, parseCtx(tree.commit), pages.map(p => ({ path: p.path, text: texts.get(p.path) ?? '' })), history));
      tasks = [
        ...(parsed?.tasks ?? []).map((t): PlanTask => ({
          id: t.id, ...(t.queue !== undefined ? { queue: t.queue } : {}), deps: t.deps,
          criteria: t.criteria.map(c => c.slice(c.lastIndexOf('#') + 1)), ...(t.reserved !== undefined ? { reserved: true } : {}), budget: t.budget.raw,
        })),
        ...(parsed?.cancelled ?? []).map((t): PlanTask => ({ id: t.id, deps: [], criteria: [], cancelled: true })),
      ];
      if (cache.plans.size >= 256) cache.plans.clear();
      cache.plans.set(blobKey, tasks);
    }
    const files = (await tree.list(`progress/history/${project}`)).filter(e => e.path.endsWith('.md'));
    if (cache.heads.size + files.length > 50_000) cache.heads.clear();
    const unread = files.filter(f => !cache.heads.has(f.blob));
    if (unread.length > 0) {
      const texts = await tree.readMany(unread.map(f => f.path));
      for (const f of unread) cache.heads.set(f.blob, readHead(texts.get(f.path)) ?? null);
    }
    const records: PlanRecord[] = [];
    let closed = false;
    for (const f of files) {
      const h = cache.heads.get(f.blob);
      if (!h) continue;
      if (h.kind === 'checkpoint' && typeof h.tag === 'string' && h.tag.endsWith(`@v${stage}.0`)) closed = true;
      const r = planRecord(f.path, h, `${project}/${stage}/`);
      if (r) records.push(r);
    }
    stages.push({ project, stage, tasks, records: records.sort(mergeOrder), ...(closed ? { closed } : {}) });
  }
  return { commit: tree.commit, stages, current };
}

/**
 * The plan view on a projection (or its main group): the stages of `plan` and the facts of the main
 * group (and of `events` when given: the stops' until, the waits' seq, the pending claims, the imported
 * findings).
 */
export function viewOn(spec: LedgerSpec, plan: PlanAt, state: Projection | Group, events?: readonly LedgerEvent[], reading: Reading = spec): PlanViewAll {
  const index = events ? factsIndex(spec, events) : undefined;
  const g = 'groups' in state ? state.groups.main : state;
  return planView(plan.stages, project => ledgerFacts(spec, g, project, index), plan.current, reading);
}

/** The plans of the last commits read (the reconciler and the mirror walk commits in order). */
export class PlanSource {
  private readonly cache = new PlanCache();
  private readonly byCommit = new Map<string, PlanAt>();

  /** `fallback`: the spec a commit without one is read with (main's, or the pinned commit's). */
  constructor(private readonly repo: string, private readonly o: { fallback?: () => TableSpec | undefined; keep?: number } = {}) {}

  /** Read the plan at `commit` (again only what changed since the commits read before). */
  async load(commit: string): Promise<PlanAt> {
    const have = this.byCommit.get(commit);
    if (have) return have;
    const plan = await readPlan(new GitTree(this.repo, commit, this.cache.blobs), this.cache, new Map(), this.o.fallback?.());
    this.byCommit.set(commit, plan);
    while (this.byCommit.size > (this.o.keep ?? 16)) this.byCommit.delete(this.byCommit.keys().next().value!);
    return plan;
  }

  /** The plan read at `commit`, or undefined when `load` has not read it. */
  at(commit: string): PlanAt | undefined {
    return this.byCommit.get(commit);
  }

  /** The plan view at `commit` on a projection (and its events); before `load` read the commit, every answer is undefined. */
  view(spec: LedgerSpec, commit: string, state: Projection, events?: readonly LedgerEvent[]): PlanViewAll {
    const plan = this.at(commit);
    return plan ? viewOn(spec, plan, state, events) : UNKNOWN;
  }
}

/** The view of a plan not read: every answer undefined (the guards refuse, the reconciler holds). */
export const UNKNOWN: PlanViewAll = {
  inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined,
  criteria: () => undefined, cancelled: () => undefined, slots: () => undefined,
};
