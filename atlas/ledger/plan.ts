// The plan entities at a commit of koine (koine/0.3/A03/T01 D2, inventory no 73–76): what the
// active-slot and next-step functions of atlas/shared/ledger/next.ts read from git. For each project's
// current stage (the stage the overview's status page link names, and any other stage asked for, such
// as the effectivity table's) it reads
// - the stage plan: tasks, their queue positions, acceptance dependencies, criterion keys, reserved
//   rows, budget cells and cancellations, and its milestones' names, by the extractor's own reading
//   (parseStagePlan, with the milestone pages of a split plan and the table spec of the same commit's metadata.md);
// - the YAML heads of the records under progress/history/<project>/ that name a task of the stage
//   (`task`): kind, batch, `batches`, `review_limits`, `budget_used`, `gate_runs_used`, `criteria_checked`,
//   `criteria_unchecked` and whether `criteria_progress` is there; in the order they were merged: the first-parent
//   commit of main that added each file (AddOrder, `git log --first-parent --diff-filter=A`), and, where that is not
//   known, the file name's date, a start record first, the batch number and the path (the ledger's
//   `record.merged` comes first where it holds them, next.ts; 0.3's DD-207, review 1 M2);
// - whether the stage's gate is closed: the checkpoint record of its tag v<stage>.0 is merged (阶段门的
//   关闭记录, metadata.md 编号与租约, 作废; the checkpoint records' `tag`), or, of a project that sets no
//   checkpoint, its gate record (closesStage; koine/0.4/A05/T01, DD-532). Its head has no key for the
//   conclusion and nothing is read from prose: the project session that writes the `id.void` checks that it
//   closes the stage.
// A commit whose metadata.md has no table spec (before ADR-0078) is history, read as the extractor
// reads it (extractor/lib/spec.ts): with a later spec (`fallback`: main's, or the pinned commit's) and
// the old headers of lib/legacy.ts too. Without any spec, no stage is read.
// Nothing is read from prose. Texts are read through the import's GitTree (one cat-file per commit for
// what is new, by blob), and the parsed plans and heads are kept by blob, so walking commits one by
// one reads only what changed. PlanSource keeps the last commits read for the reconciler and the
// continuous mirror (their planAt is synchronous: `load` first, then `view`), each with the stages it was
// read for: the overview's, and those of the effectivity table on the commit's first parent
// (reconcile/views.ts; koine/0.3/A05/T10 D4).

import { parseCtx } from '../extractor/lib/context.ts';
import { withTableSpec, type TableSpec } from '../extractor/lib/spec.ts';
import { vocab } from '../extractor/lib/vocab.ts';
import { configureIds, idKeys } from '../shared/ids.ts';
import { parseStagePlan } from '../extractor/sources/plans-stage.ts';
import { outcomeName } from '../extractor/sources/plans-util.ts';
import { parseProgressReadme } from '../extractor/sources/status.ts';
import { decisionsHolding, decisionsNaming, factsIndex, ledgerFacts, type IndexSource } from '../shared/ledger/facts.ts';
import { closesStage, isHalted, nextSteps, planView, type PlanRecord, type PlanStage, type PlanTask, type PlanViewAll, type Reading, type Step } from '../shared/ledger/next.ts';
import type { Group, Projection } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { tableSpecOf, withSpec } from './import/read.ts';
import { BlobCache, GitTree, readGit } from './import/tree.ts';
import { readHead, type Head } from './reconcile/records.ts';

/** A stage's plan, and what only the rendered pages take from it. */
export interface StagePlan extends PlanStage {
  /** The name of each milestone of the plan's milestone table (T01: its 成果 before the first ：), by ID (0.3's DD-418). */
  milestones?: Readonly<Record<string, string>>;
}

/** The plan at a commit: its stages and each project's current stage. */
export interface PlanAt {
  commit: string;
  stages: StagePlan[];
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
  readonly plans = new Map<string, { tasks: PlanTask[]; milestones: Record<string, string> }>();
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
  if (isObj(h.review_limits)) r.reviewLimits = Object.fromEntries(Object.entries(h.review_limits).filter((e): e is [string, number] => int(e[1]) !== undefined));
  if (int(h.budget_used) !== undefined) r.budgetUsed = int(h.budget_used);
  if (int(h.gate_runs_used) !== undefined) r.gateRunsUsed = int(h.gate_runs_used);
  if (Array.isArray(h.criteria_checked)) r.checked = h.criteria_checked.filter((x): x is string => typeof x === 'string');
  if (int(h.criteria_unchecked) !== undefined) r.unchecked = int(h.criteria_unchecked);
  if (isObj(h.criteria_progress) && Object.keys(h.criteria_progress).length > 0) r.progress = true;
  return r;
}

const fileDay = (path: string) => /\/([0-9]{4}-[0-9]{2}-[0-9]{2})-[^/]*$/.exec(path)?.[1] ?? '';

/** The order without git's: the file name's date, a start record first, the batch number, the path. */
function byName(a: PlanRecord, b: PlanRecord): number {
  const d = fileDay(a.path).localeCompare(fileDay(b.path));
  if (d !== 0) return d;
  const rank = (r: PlanRecord) => (r.kind === 'start' ? 0 : 1);
  return rank(a) - rank(b) || (a.batch ?? 0) - (b.batch ?? 0) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

/** Merge order: by the commit that added each file where every record has one, the name's order within a commit; else by name. */
function mergeOrder(records: PlanRecord[], ranks: ReadonlyMap<string, number> | undefined): PlanRecord[] {
  if (!ranks || records.some(r => !ranks.has(r.path))) return records.sort(byName);
  return records.sort((a, b) => ranks.get(a.path)! - ranks.get(b.path)! || byName(a, b));
}

/**
 * The order the files under progress/history/ were added along main's first parents: each file's rank
 * is the position of the first-parent commit that added it (a merge's: by its diff against the first
 * parent). Renames are not followed: a renamed record takes the rank of the commit that renamed it, so
 * it reads as merged then (main's progress/history/ has no rename so far). Kept and extended
 * as main moves on (only the commits after the last one read); read again from the root when the commit
 * asked for is not after it.
 */
export class AddOrder {
  private ranks = new Map<string, number>();
  private head: string | undefined;
  private next = 0;

  constructor(private readonly repo: string) {}

  /** The ranks at `commit`, read so that every one of `paths` added on its first parents has one. */
  async at(commit: string, paths: readonly string[]): Promise<ReadonlyMap<string, number>> {
    if (paths.every(p => this.ranks.has(p))) return this.ranks;
    const after = this.head !== undefined && (await readGit(this.repo, ['merge-base', '--is-ancestor', this.head, commit], [0, 1])).code === 0;
    const range = after ? `${this.head}..${commit}` : commit;
    // A merge commit's files are its diff against the first parent (stated, not left to git's default).
    const out = (await readGit(this.repo, ['log', '--first-parent', '--diff-merges=first-parent', '--reverse', '--diff-filter=A', '--no-renames', '--name-only', '--format=%x00', range, '--', 'progress/history'])).out;
    // Only once it is read: a read that fails leaves the ranks and the head as they were, for the next one.
    if (!after) {
      this.ranks = new Map();
      this.next = 0;
    }
    for (const block of out.split('\0').slice(1)) {
      const rank = this.next++;
      for (const line of block.split('\n')) if (line && !this.ranks.has(line)) this.ranks.set(line, rank);
    }
    this.head = commit;
    return this.ranks;
  }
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
 * The plan at the tree's commit; `extra` adds stages (project and stage; one whose plan is not at the commit is
 * left out) to the overview's current ones; `fallback` is the spec a commit without one is read with, as history;
 * `order` gives the records' merge order from git (without it, the order of their names).
 */
export async function readPlan(tree: GitTree, cache = new PlanCache(), extra: Iterable<readonly [string, string]> = [], fallback?: TableSpec, order?: AddOrder): Promise<PlanAt> {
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
  const stages: StagePlan[] = [];
  for (const key of [...want].sort()) {
    const [project, stage] = key.split('/');
    const path = `plans/${project}-${stage}.md`;
    const entry = plans.find(e => e.path === path);
    if (!entry) continue;
    const pages = plans.filter(e => e.path.startsWith(`plans/${project}-${stage}-`) && /-[a-z][0-9]{2}\.md$/.test(e.path));
    const blobKey = [history ? `history:${ts.fingerprint}` : metaBlob, entry.blob, ...pages.map(p => `${p.path}:${p.blob}`)].join('\u0000');
    let plan = cache.plans.get(blobKey);
    if (!plan) {
      const texts = await tree.readMany([path, ...pages.map(p => p.path)]);
      const parsed = withSpecOf(ts, history, () => parseStagePlan(texts.get(path) ?? '', path, parseCtx(tree.commit), pages.map(p => ({ path: p.path, text: texts.get(p.path) ?? '' })), history));
      const tasks = [
        ...(parsed?.tasks ?? []).map((t): PlanTask => ({
          id: t.id, ...(t.queue !== undefined ? { queue: t.queue } : {}), deps: t.deps,
          criteria: t.criteria.map(c => c.slice(c.lastIndexOf('#') + 1)), ...(t.reserved !== undefined ? { reserved: true } : {}), budget: t.budget.raw,
        })),
        ...(parsed?.cancelled ?? []).map((t): PlanTask => ({ id: t.id, deps: [], criteria: [], cancelled: true })),
      ];
      plan = { tasks, milestones: Object.fromEntries((parsed?.milestones ?? []).map(m => [m.id, outcomeName(m.outcome)] as const).filter(([, name]) => name !== '')) };
      if (cache.plans.size >= 256) cache.plans.clear();
      cache.plans.set(blobKey, plan);
    }
    const files = (await tree.list(`progress/history/${project}`)).filter(e => e.path.endsWith('.md'));
    if (cache.heads.size + files.length > 50_000) cache.heads.clear();
    // Those it uses, taken before it waits for git: another reader of the cache may clear it meanwhile (`beside`).
    const heads = new Map(files.map(f => [f.blob, cache.heads.get(f.blob)]));
    const unread = files.filter(f => heads.get(f.blob) === undefined);
    if (unread.length > 0) {
      const texts = await tree.readMany(unread.map(f => f.path));
      for (const f of unread) {
        const head = readHead(texts.get(f.path)) ?? null;
        heads.set(f.blob, head);
        cache.heads.set(f.blob, head);
      }
    }
    const records: PlanRecord[] = [];
    let closed = false;
    for (const f of files) {
      const h = heads.get(f.blob);
      if (!h) continue;
      if (closesStage({ kind: h.kind, task: h.task, tag: h.tag, path: f.path }, stage)) closed = true;
      const r = planRecord(f.path, h, `${project}/${stage}/`);
      if (r) records.push(r);
    }
    stages.push({ project, stage, ...plan, records, ...(closed ? { closed } : {}) });
  }
  const ranks = order ? await order.at(tree.commit, stages.flatMap(x => x.records.map(r => r.path))) : undefined;
  return { commit: tree.commit, stages: stages.map(x => ({ ...x, records: mergeOrder([...x.records], ranks) })), current };
}

/**
 * The plan view on a projection (or its main group): the stages of `plan` and the facts of the main
 * group (and of `events` when given: the stops' until, the waits' seq, the pending claims, the imported
 * findings). `events` may be the index itself, kept as the events came (DD-217: the agent's and the
 * reconciler's self-check), so no judgement reads the events again.
 */
export function viewOn(spec: LedgerSpec, plan: PlanAt, state: Projection | Group, events?: IndexSource, reading: Reading = spec): PlanViewAll {
  // The index of the events is computed the first time a fact needs it, once for every project (review 1, low 2).
  let index: ReturnType<typeof factsIndex> | undefined;
  const lazy = () => (events ? (index ??= typeof events === 'function' ? events() : factsIndex(spec, events)) : undefined);
  const g = 'groups' in state ? state.groups.main : state;
  return planView(plan.stages, (project, stage) => ledgerFacts(spec, g, project, lazy, stage), plan.current, reading);
}

/** What the ledger and the plan say of a task now, for the verifier, which has something done of it. */
export interface TaskNow {
  /** `none`: the plan of its stage is read and has no such task, nor has the ledger. */
  state: 'open' | 'complete' | 'cancelled' | 'none';
  /** Of `complete`, from the agent: the seq of the event that closed it, whose signature it has checked (agent/agent.ts). */
  by?: number;
  /** It stands still: stopped, paused, or waiting for what blocks it. */
  halted: boolean;
  /** Its next step, as the site works it out; absent where the plan of its stage is not read, or has no such task. */
  step?: Pick<Step, 'kind' | 'batch'>;
}

/**
 * `TaskNow` of each of `tasks`, by the functions and rules of the site (src/board/steps.ts). Of the decisions that hold up a task it
 * knows those that name it in the ledger and those its own wait names; the site knows of the bundle's, too: one that was registered
 * without its tasks while no wait names it holds up nothing here (atlas/README.md, Carrying out a command).
 */
export function tasksNow(spec: LedgerSpec, table: TableSpec, plan: PlanAt, state: Projection, events: IndexSource, tasks: readonly string[]): Record<string, TaskNow> {
  const g = state.groups.main, steps = new Map<StagePlan, ReturnType<typeof nextSteps>>();
  return withSpec(table, () => Object.fromEntries(tasks.map(id => {
    const [project, stage] = id.split('/'), read = plan.stages.find(x => x.project === project && x.stage === stage), of = read?.tasks.some(t => t.id === id) ? read : undefined;
    if (of && !steps.has(of)) {
      const facts = ledgerFacts(spec, g, project, typeof events === 'function' ? events : factsIndex(spec, events), stage);
      steps.set(of, nextSteps(of, { ...facts, decisions: decisionsHolding(facts, decisionsNaming(g)) }, spec));
    }
    const x = Object.hasOwn(g.tasks, id) ? g.tasks[id] : undefined, step = of && steps.get(of)!.tasks.get(id)!.step;
    return [id, {
      state: x?.closed ? 'complete' : step?.kind === 'cancelled' ? 'cancelled' : read && !of && !x ? 'none' : 'open', halted: isHalted(spec, x),
      ...(step && { step: { kind: step.kind, ...(step.batch === undefined ? {} : { batch: step.batch }) } }),
    } satisfies TaskNow];
  })));
}

/** The plans of the last commits read (the reconciler and the mirror walk commits in order). */
export class PlanSource {
  private readonly cache: PlanCache;
  /** The plan read at each commit, and the stages it was read for (`<project>/<stage>`), those without a plan there too. */
  private readonly byCommit = new Map<string, { plan: PlanAt; asked: ReadonlySet<string> }>();
  private readonly order: AddOrder;

  /** `fallback`: the spec a commit without one is read with (main's, or the pinned commit's). */
  constructor(private readonly repo: string, private readonly o: { fallback?: () => TableSpec | undefined; keep?: number; cache?: PlanCache } = {}) {
    this.cache = o.cache ?? new PlanCache();
    this.order = new AddOrder(repo);
  }

  /** Another one on the same cache, with last commits of its own: one that walks many commits beside this one drops none this one is about to use. */
  beside(): PlanSource {
    return new PlanSource(this.repo, { ...this.o, cache: this.cache });
  }

  /**
   * Read the plan at `commit` (again only what changed since the commits read before): the stages the overview links,
   * and `extra`. Kept for the commit it answers any later call that asks no other stage; one that does reads it once
   * more, with every stage asked for so far, so what is kept only grows.
   */
  async load(commit: string, extra: Iterable<readonly [string, string]> = []): Promise<PlanAt> {
    const have = this.byCommit.get(commit);
    const stages = [...extra].map(([p, s]) => `${p}/${s}`);
    if (have && stages.every(k => have.asked.has(k))) return have.plan;
    const asked = new Set([...(have?.asked ?? []), ...stages]);
    const plan = await readPlan(new GitTree(this.repo, commit, this.cache.blobs), this.cache, [...asked].map(k => k.split('/') as [string, string]), this.o.fallback?.(), this.order);
    for (const [p, s] of plan.current) asked.add(`${p}/${s}`);
    this.byCommit.set(commit, { plan, asked });
    while (this.byCommit.size > (this.o.keep ?? 16)) this.byCommit.delete(this.byCommit.keys().next().value!);
    return plan;
  }

  /** The plan read at `commit`, or undefined when `load` has not read it. */
  at(commit: string): PlanAt | undefined {
    return this.byCommit.get(commit)?.plan;
  }

  /** The plan view at `commit` on a projection (and its events); before `load` read the commit, every answer is undefined. */
  view(spec: LedgerSpec, commit: string, state: Projection, events?: IndexSource): PlanViewAll {
    const plan = this.at(commit);
    return plan ? viewOn(spec, plan, state, events) : UNKNOWN;
  }
}

/** The view of a plan not read: every answer undefined (the guards refuse, the reconciler holds). */
export const UNKNOWN: PlanViewAll = {
  inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, lastRecordedBatch: () => undefined, singleStart: () => undefined, stageClosed: () => undefined,
  criteria: () => undefined, cancelled: () => undefined, taskDefined: () => undefined, stageRead: () => false, slots: () => undefined,
};
