// The plan read from git (ledger/plan.ts) and where the plan view and the active slots are wired
// (koine/0.3/A03/T01 D2, inventory no 73–79): the agent's guards, the reconciler's plan at each commit,
// the export's T56, the same active slots in the places that call the function, and the injection the
// shadow comparison of koine/0.3/A05/T02 D4 takes. The repositories are temporary, holding the
// overview of the import samples, the real metadata.md, and invented stage plans and records.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setFlagsFromString } from 'node:v8';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it } from 'vitest';
import { pageSlots } from '../../extractor/old-reading/slots.ts';
import { ledgerSlots } from '../../extractor/page-slots.ts';
import { Agent } from '../../ledger/agent/agent.ts';
import { Store } from '../../ledger/agent/store.ts';
import { Extras, KNOWN, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { GitTree } from '../../ledger/import/tree.ts';
import { AddOrder, PlanCache, PlanSource, readPlan, tasksNow, UNKNOWN, viewOn, type PlanAt } from '../../ledger/plan.ts';
import { decideMerge, emptyCarry, pendingClaims } from '../../ledger/reconcile/decide.ts';
import { readRecord } from '../../ledger/reconcile/records.ts';
import { reconcileViews } from '../../ledger/reconcile/views.ts';
import { batchPlan, nextSteps, type NextStepsFn, type PlanStage } from '../../shared/ledger/next.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { guard } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { ACTOR, FakeServer, hideObject, sampleEffectivity, spec } from './agent-fixture.ts';
import { recordText, stagePlanText } from './plan-fixture.ts';

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'pl-'));
  dirs.push(d);
  return d;
};
const LIMIT = { timeout: 60_000 };
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid', GIT_AUTHOR_DATE: '2026-12-06T08:00:00Z', GIT_COMMITTER_DATE: '2026-12-06T08:00:00Z' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV }).trim();
const METADATA = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
const OVERVIEW = readFileSync(new URL('../fixtures/import/progress/README.md', import.meta.url), 'utf8');

const A = 'koine/0.3/A00/T00', B = 'koine/0.3/A00/T01', C = 'koine/0.3/A01/T00', R = 'koine/0.3/A04/T00', Y = 'koine/0.3/A01/T01';
const H = 'progress/history/koine';

/** A repository with the overview, metadata.md and `files`, one commit per call of `commit`. */
class Repo {
  readonly work = path.join(tmp(), 'work');
  constructor(files: Record<string, string>) {
    mkdirSync(this.work);
    git(this.work, 'init', '-q', '-b', 'main');
    this.commit({ 'docs/governance/metadata.md': METADATA, 'progress/README.md': OVERVIEW, ...files });
  }
  commit(files: Record<string, string>): string {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(this.work, p)), { recursive: true });
      writeFileSync(path.join(this.work, p), text);
    }
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', 'c');
    return git(this.work, 'rev-parse', 'HEAD');
  }
}

const KOINE_PLAN = stagePlanText('koine', '0.3', [
  { id: A }, { id: B, deps: [A] }, { id: C, criteria: ['D1', 'D2', 'D3'], budget: 'M；≤4 个 `atlas/` 的 PR；用尽按 TS-07 停止' }, { id: Y }, { id: R, criteria: ['D1'] },
], { reserved: [R] });
const RECORDS = {
  [`${H}/2026-12-01-a00-t00-start.md`]: recordText({ kind: 'start', date: '2026-12-01', task: A, baseline: '[koine@0000000]', batches: '{1: [D1], 2: []}', review_limits: '{1: 3, 2: 2}' }),
  [`${H}/2026-12-01-a00-t00-batch1.md`]: recordText({ kind: 'batch', date: '2026-12-01', task: A, batch: 1, criteria_checked: '[D1]', budget_used: 1 }),
  [`${H}/2026-12-02-a00-t00-batch2.md`]: recordText({ kind: 'batch', date: '2026-12-02', task: A, batch: 2, criteria_unchecked: 1, budget_used: 2, gate_runs_used: 0 }),
  [`${H}/2026-12-02-a01-t00-start.md`]: recordText({ kind: 'start', date: '2026-12-02', task: C, baseline: '[koine@0000000]' }),
  [`${H}/2026-11-30-other-start.md`]: recordText({ kind: 'start', date: '2026-11-30', task: 'koine/0.2/A00/T00', baseline: '[koine@0000000]' }),
};

/** The plan stage of koine 0.3 a PlanAt holds. */
const koineOf = (p: PlanAt) => p.stages.find(s => s.project === 'koine' && s.stage === '0.3')!;

describe('the plan read at a commit (ledger/plan.ts)', () => {
  it('the current stages\' tasks with their queue, dependencies, criterion keys, reserved rows, budgets and cancellations; the tasks\' records in merge order (a day\'s start records first); the gate\'s close', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const p = await readPlan(new GitTree(r.work, git(r.work, 'rev-parse', 'HEAD')));
    expect(p.current.get('koine')).toBe('0.3');
    expect(p.stages.map(s => `${s.project}/${s.stage}`)).toEqual(['koine/0.3']); // the other current stages have no plan in this repository
    const k = koineOf(p);
    expect(k.tasks.map(t => [t.id, t.queue, t.deps, t.criteria, t.reserved ?? false])).toEqual([
      [A, 1, [], ['D1', 'D2'], false], [B, 2, [A], ['D1', 'D2'], false], [C, 3, [], ['D1', 'D2', 'D3'], false], [Y, 4, [], ['D1', 'D2'], false], [R, 5, [], ['D1'], true],
    ]);
    expect(k.tasks.find(t => t.id === C)!.budget).toBe('M；≤4 个 `atlas/` 的 PR；用尽按 TS-07 停止');
    // The records of the stage's tasks only, start first within a day, then by batch.
    expect(k.records).toEqual([
      { path: `${H}/2026-12-01-a00-t00-start.md`, kind: 'start', task: A, batches: { 1: ['D1'], 2: [] }, reviewLimits: { 1: 3, 2: 2 } },
      { path: `${H}/2026-12-01-a00-t00-batch1.md`, kind: 'batch', task: A, batch: 1, budgetUsed: 1, checked: ['D1'] },
      { path: `${H}/2026-12-02-a01-t00-start.md`, kind: 'start', task: C },
      { path: `${H}/2026-12-02-a00-t00-batch2.md`, kind: 'batch', task: A, batch: 2, budgetUsed: 2, gateRunsUsed: 0, unchecked: 1 },
    ]);
    expect(k.closed).toBeUndefined();
    // A plan change cancels Y; the gate's checkpoint record closes the stage.
    const c2 = r.commit({
      'plans/koine-0.3.md': stagePlanText('koine', '0.3', [{ id: A }, { id: B, deps: [A] }, { id: C }, { id: R, criteria: ['D1'] }], { reserved: [R], cancelled: [Y] }),
      [`${H}/2026-12-09-checkpoint-v0.3.0.md`]: recordText({ kind: 'checkpoint', date: '2026-12-09', tag: 'casxi-build@v0.3.0', commit: 'casxi-build@0000000' }),
    });
    const k2 = koineOf(await readPlan(new GitTree(r.work, c2)));
    expect(k2.tasks.find(t => t.id === Y)).toEqual({ id: Y, deps: [], criteria: [], cancelled: true });
    expect(k2.closed).toBe(true);
  });

  it('DD-418: the milestones\' names: the 成果 of the milestone table before the first ：, without its inline marks; none for a 成果 that gives no name (koine/0.4/A05/T01)', LIMIT, async () => {
    const [m0, m1, m4] = [A, C, R].map(t => t.slice(0, t.lastIndexOf('/')));
    const plan = KOINE_PLAN
      .replace(`| ${m0} | 样例：样例 |`, `| ${m0} | **\`atlas/\` 的工具**（[设计](../docs/a.md)）；甲\\|乙：各写各的：一份 |`)
      .replace(`| ${m1} | 样例：样例 |`, `| ${m1} | 没有冒号的成果 |`)
      .replace(`| ${m4} | 样例：样例 |`, `| ${m4} | ：只有内容 |`);
    const r = new Repo({ 'plans/koine-0.3.md': plan });
    const at = async (rev: string, cache?: PlanCache) => koineOf(await readPlan(new GitTree(r.work, rev, cache?.blobs), cache)).milestones;
    const cache = new PlanCache();
    const c1 = git(r.work, 'rev-parse', 'HEAD');
    expect(await at(c1, cache)).toEqual({ [m0]: 'atlas/ 的工具（设计）；甲|乙', [m1]: '没有冒号的成果' });
    // the names are the plan's at the commit read, from the cache too
    const c2 = r.commit({ 'plans/koine-0.3.md': plan.replace('没有冒号的成果', '改过的名：成果') });
    expect([(await at(c2, cache))![m1], (await at(c1, cache))![m1]]).toEqual(['改过的名', '没有冒号的成果']);
  });

  it('DD-532: a stage without a checkpoint is closed by its gate record, `kind: review`, no `task`, named by date and stage, and its numbers can then be voided; no other review closes it (koine/0.4/A05/T01)', LIMIT, async () => {
    const gate = `${H}/2026-12-09-stage-gate-0.3-review.md`;
    const review = (o: Record<string, string> = {}) => recordText({ kind: 'review', date: '2026-12-09', ...o });
    const r = new Repo({
      'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS,
      // a review of a task, another stage's gate, another project's, a verification of the gate, and other names
      [`${H}/2026-12-08-stage-gate-0.3-review.md`]: review({ task: A }),
      [`${H}/2026-12-09-stage-gate-0.2-review.md`]: review(),
      'progress/history/kyto/2026-12-09-stage-gate-0.3-review.md': review(),
      [`${H}/2026-12-09-stage-gate-0.3-verify.md`]: review(),
      [`${H}/2026-12-09-stage-gate-0.3-review-round1.md`]: review(),
      [`${H}/2026-12-09-pre-stage-gate-0.3-review.md`]: review(),
      [`${H}/2026-12-10-stage-gate-0.3-review.md`]: recordText({ kind: 'decision', date: '2026-12-10' }),
    });
    const read = async (rev: string) => readPlan(new GitTree(r.work, rev));
    // the guard's answer to voiding the numbers koine leased, on the plan read
    const lease = { ...ev('id.lease', 'DD', { from: 2, to: 6 }), seq: 1 } as unknown as LedgerEvent;
    const state = replay(spec, [lease]);
    const voids = (p: PlanAt) => guard(
      { spec, state, plan: viewOn(spec, p, state, [lease]), effectivity: sampleEffectivity({ koine: '台账' }), writer: 'koine' },
      { type: 'id.void', project: 'koine', subject: 'DD', payload: { from: 2, to: 6 }, mode: 'ledger', source: 'session', actor: { session: 'project', label: 'x' } },
    )?.code;
    const before = await read(git(r.work, 'rev-parse', 'HEAD'));
    expect([koineOf(before).closed, voids(before)]).toEqual([undefined, 'void-too-early']);
    const after = await read(r.commit({ [gate]: review() }));
    expect([koineOf(after).closed, voids(after)]).toEqual([true, undefined]);
  });

  it('a commit whose metadata.md has no table spec is history: read with the fallback spec (main\'s, or the pinned commit\'s), else no stage', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, 'docs/governance/metadata.md': '# 文档元数据\n\n（表类型之前）\n', ...RECORDS });
    const old = git(r.work, 'rev-parse', 'HEAD');
    expect((await readPlan(new GitTree(r.work, old))).stages).toEqual([]);
    const now = r.commit({ 'docs/governance/metadata.md': METADATA });
    const fallback = tableSpecOf(METADATA, now);
    const k = koineOf(await readPlan(new GitTree(r.work, old), new PlanCache(), new Map(), fallback));
    expect(k.tasks.map(t => t.id)).toEqual([A, B, C, Y, R]);
    const src = new PlanSource(r.work, { fallback: () => fallback });
    await src.load(old);
    expect(src.view(spec, old, replay(spec, [])).criteria(C)).toEqual(['D1', 'D2', 'D3']);
  });

  it('the records in the order main\'s first parents added them (AddOrder), by name within a commit or without git (0.3\'s DD-207, review 1 M2)', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, [`${H}/2026-12-01-a00-t00-start.md`]: RECORDS[`${H}/2026-12-01-a00-t00-start.md`] });
    // Batch 1's record merges first, then a plan change of the same day that plans batch 2 again: by name the plan change
    // (no batch number) comes first, by the merges it is the later one.
    const c2 = r.commit({ [`${H}/2026-12-05-a00-t00-batch1.md`]: recordText({ kind: 'batch', date: '2026-12-05', task: A, batch: 1, criteria_checked: '[D1]', budget_used: 1, batches: '{2: [D2]}' }) });
    const c3 = r.commit({ [`${H}/2026-12-05-a00-t00-plan-change.md`]: recordText({ kind: 'plan-change', date: '2026-12-05', task: A, tasks: `[${A}]`, batches: '{2: [D1, D2]}' }) });
    const order = new AddOrder(r.work);
    const byGit = koineOf(await readPlan(new GitTree(r.work, c3), new PlanCache(), new Map(), undefined, order));
    expect(byGit.records.map(x => x.path.slice(H.length + 1))).toEqual(['2026-12-01-a00-t00-start.md', '2026-12-05-a00-t00-batch1.md', '2026-12-05-a00-t00-plan-change.md']);
    expect(batchPlan(byGit, A)?.batches).toEqual({ 2: ['D1', 'D2'] });
    const byName = koineOf(await readPlan(new GitTree(r.work, c3)));
    expect(byName.records.map(x => x.path.slice(H.length + 1))).toEqual(['2026-12-01-a00-t00-start.md', '2026-12-05-a00-t00-plan-change.md', '2026-12-05-a00-t00-batch1.md']);
    // The order is kept and extended as main moves on, and read again for a commit before the last one read.
    const ranks = await order.at(c3, []);
    expect(ranks.get(`${H}/2026-12-05-a00-t00-batch1.md`)! < ranks.get(`${H}/2026-12-05-a00-t00-plan-change.md`)!).toBe(true);
    const earlier = await new AddOrder(r.work).at(c2, [`${H}/2026-12-05-a00-t00-batch1.md`]);
    expect([...earlier.keys()].filter(k => k.startsWith(H)).sort()).toEqual([`${H}/2026-12-01-a00-t00-start.md`, `${H}/2026-12-05-a00-t00-batch1.md`]);
    // PlanSource orders by git too.
    expect(batchPlan(koineOf(await new PlanSource(r.work).load(c3)), A)?.batches).toEqual({ 2: ['D1', 'D2'] });
  });

  it('a record added by a --no-ff merge takes the place of the merge on the first parents, as main\'s records do (verification 1, low 4)', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, [`${H}/2026-12-01-a00-t00-start.md`]: RECORDS[`${H}/2026-12-01-a00-t00-start.md`] });
    // A pull request adds a plan change; before it merges, main gets batch 1's record; the pull request merges last. By
    // name the plan change (no batch number) would come first; only the merge's diff against its first parent puts it last.
    git(r.work, 'checkout', '-q', '-b', 'pr-1');
    const b1 = `${H}/2026-12-05-a00-t00-batch1.md`, pc = `${H}/2026-12-05-a00-t00-plan-change.md`;
    r.commit({ [pc]: recordText({ kind: 'plan-change', date: '2026-12-05', task: A, tasks: `[${A}]`, batches: '{2: [D1, D2]}' }) });
    git(r.work, 'checkout', '-q', 'main');
    r.commit({ [b1]: recordText({ kind: 'batch', date: '2026-12-05', task: A, batch: 1, criteria_checked: '[D1]', budget_used: 1, batches: '{2: [D2]}' }) });
    git(r.work, 'merge', '-q', '--no-ff', '-m', 'merge pr-1', 'pr-1');
    const head = git(r.work, 'rev-parse', 'HEAD');
    const k = koineOf(await readPlan(new GitTree(r.work, head), new PlanCache(), new Map(), undefined, new AddOrder(r.work)));
    expect(k.records.map(x => x.path)).toEqual([`${H}/2026-12-01-a00-t00-start.md`, b1, pc]);
    expect(batchPlan(k, A)?.batches).toEqual({ 2: ['D1', 'D2'] });
  });

  it('PlanSource reads each commit once and only what changed; before it read a commit every answer is undefined', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const c1 = git(r.work, 'rev-parse', 'HEAD');
    const c2 = r.commit({ [`${H}/2026-12-03-a01-t00-batch1.md`]: recordText({ kind: 'batch', date: '2026-12-03', task: C, batch: 1, criteria_checked: '[D1]', budget_used: 1 }) });
    const src = new PlanSource(r.work);
    expect(src.view(spec, c1, replay(spec, []))).toBe(UNKNOWN);
    const p1 = await src.load(c1);
    expect(await src.load(c1)).toBe(p1);
    const p2 = await src.load(c2);
    // The plan's text did not change: the same parsed tasks.
    expect(koineOf(p2).tasks).toBe(koineOf(p1).tasks);
    expect(koineOf(p2).records.map(x => x.path)).toContain(`${H}/2026-12-03-a01-t00-batch1.md`);
    expect(src.view(spec, c2, replay(spec, [])).criteria(C)).toEqual(['D1', 'D2', 'D3']);
    // The cache holds the heads by blob: a second reader with the same cache reads none again.
    const cache = new PlanCache();
    await readPlan(new GitTree(r.work, c1, cache.blobs), cache);
    const heads = cache.heads.size;
    await readPlan(new GitTree(r.work, c2, cache.blobs), cache);
    expect(cache.heads.size).toBe(heads + 1);
  });

  it('one beside another keeps last commits of its own, on the same cache: what one walks drops no plan the other is about to use (koine/0.4/A00/T00 D6)', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const c1 = git(r.work, 'rev-parse', 'HEAD');
    const c2 = r.commit({ 'a.md': '# a\n' });
    const src = new PlanSource(r.work, { keep: 1 });
    const other = src.beside();
    const p1 = await src.load(c1);
    expect(koineOf(await other.load(c1)).tasks).toBe(koineOf(p1).tasks);
    await other.load(c2);
    expect([src.at(c1), other.at(c1)]).toEqual([p1, undefined]);
    // so are the reconciler's plans and its self-check's
    const views = reconcileViews(r.work, () => spec, () => undefined);
    await views.planReady(c1);
    await views.check.planReady(c1);
    for (let i = 0; i < 16; i++) await views.check.planReady(r.commit({ 'a.md': `# ${i}\n` }));
    const none = replay(spec, []);
    expect([views.planAt(c1, none) === UNKNOWN, views.check.planAt(c1, none) === UNKNOWN]).toEqual([false, true]);
  });

  it('a cache that another reader clears while git is read takes no record from the plan', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const c1 = git(r.work, 'rev-parse', 'HEAD');
    const c2 = r.commit({ [`${H}/2026-12-03-a01-t00-batch1.md`]: recordText({ kind: 'batch', date: '2026-12-03', task: C, batch: 1, criteria_checked: '[D1]', budget_used: 1 }) });
    const cache = new PlanCache();
    await readPlan(new GitTree(r.work, c1, cache.blobs), cache);
    class Cleared extends GitTree {
      override async readMany(paths: readonly string[]) {
        const texts = await super.readMany(paths);
        if (paths.some(p => p.startsWith(H))) cache.heads.clear();
        return texts;
      }
    }
    const records = async (tree: GitTree, c?: PlanCache) => koineOf(await readPlan(tree, c)).records.map(x => x.path);
    expect(await records(new Cleared(r.work, c2, cache.blobs), cache)).toEqual(await records(new GitTree(r.work, c2)));
  });

  it('a blob id kept after its commit was read keeps nothing else of the commit\'s listing (koine/0.4/A00/T00 D6)', LIMIT, async () => {
    const work = path.join(tmp(), 'work');
    mkdirSync(work);
    git(work, 'init', '-q', '-b', 'main');
    const blob = execFileSync('git', ['-C', work, 'hash-object', '-w', '--stdin'], { input: 'a', encoding: 'utf8' }).trim();
    const files = Array.from({ length: 5000 }, (_, i) => `100644 ${blob}\t${'d'.repeat(150)}/${i}\n`); // a listing of over 1 MB
    execFileSync('git', ['-C', work, 'update-index', '--index-info'], { input: files.join('') });
    git(work, 'commit', '-q', '-m', 'c');
    const head = git(work, 'rev-parse', 'HEAD');
    setFlagsFromString('--expose-gc');
    const gc = runInNewContext('gc') as () => void;
    const used = () => (gc(), process.memoryUsage().heapUsed);
    const id = async () => (await new GitTree(work, head).list('d'.repeat(150)))[0].blob;
    const ids = [await id()];
    const before = used();
    for (let i = 0; i < 20; i++) ids.push(await id());
    expect(used() - before).toBeLessThan(10_000_000); // 20 listings are over 20 MB
    expect(new Set(ids)).toEqual(new Set([blob]));
  });

  it('PlanSource reads the stages asked for besides the overview\'s, a commit read already only when a stage was not asked for yet; what it keeps only grows (koine/0.3/A05/T10 D4)', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, 'plans/koine-0.4.md': stagePlanText('koine', '0.4', [{ id: 'koine/0.4/A00/T00' }]), ...RECORDS });
    const c = git(r.work, 'rev-parse', 'HEAD');
    const src = new PlanSource(r.work);
    const stages = (p: PlanAt) => p.stages.map(x => `${x.project}/${x.stage}`);
    const p1 = await src.load(c);
    expect([stages(p1), src.view(spec, c, replay(spec, [])).criteria('koine/0.4/A00/T00')]).toEqual([['koine/0.3'], undefined]);
    // the overview's own stage was asked for already: not read again
    expect(await src.load(c, [['koine', '0.3']])).toBe(p1);
    const p2 = await src.load(c, new Map([['koine', '0.4'], ['kyto', '0.9']]));
    expect([stages(p2), p2.current]).toEqual([['koine/0.3', 'koine/0.4'], p1.current]);
    expect(koineOf(p2)).toEqual(koineOf(p1));
    expect(src.view(spec, c, replay(spec, [])).criteria('koine/0.4/A00/T00')).toEqual(['D1', 'D2']);
    // a stage without a plan page (kyto 0.9) is left out and not looked for again; a call that asks less gets what is kept
    expect(await src.load(c, [['kyto', '0.9'], ['koine', '0.4']])).toBe(p2);
    expect(await src.load(c)).toBe(p2);
  });

  it('a stage plan or a record the commit lists and git does not read: `load` throws with the path and the blob, and nothing is kept; once it reads, the same source gives the plan as if it had never failed, at that commit and at a later one (koine/0.3/A05/T09 D1 (iii), D2; DD-453)', LIMIT, async () => {
    const record = `${H}/2026-12-02-a00-t00-batch2.md`;
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const c1 = git(r.work, 'rev-parse', 'HEAD');
    const c2 = r.commit({ 'README.md': 'x\n' });
    const src = new PlanSource(r.work);
    for (const file of ['plans/koine-0.3.md', record]) {
      const h = hideObject(r.work, `${c1}:${file}`);
      await expect(src.load(c1)).rejects.toThrow(`${file} at ${c1.slice(0, 8)}: ls-tree lists its blob ${h.id}, and cat-file does not read it`);
      expect(src.view(spec, c1, replay(spec, []))).toBe(UNKNOWN);
      h.back();
    }
    const good = new PlanSource(r.work);
    expect(await src.load(c1)).toEqual(await good.load(c1));
    expect([koineOf(await src.load(c1)).tasks.length, koineOf(await src.load(c1)).records.length]).toEqual([5, 4]);
    expect(await src.load(c2)).toEqual(await good.load(c2));
  });

  it('a read of main\'s order that fails leaves the ranks AddOrder holds, and the commits it read are not taken for read again without them (koine/0.3/A05/T09 D2)', LIMIT, async () => {
    const one = `${H}/2026-12-01-a00-t00-start.md`, two = `${H}/2026-12-05-a00-t00-batch1.md`, aside = `${H}/2026-12-05-a00-t00-batch2.md`;
    const r = new Repo({ [one]: 'one\n' });
    const root = git(r.work, 'rev-parse', 'HEAD');
    const c2 = r.commit({ [two]: 'two\n' });
    const order = new AddOrder(r.work);
    const ranks = [...(await order.at(c2, [one, two]))];
    // a commit not after the last one read: main's order is read from the root again
    git(r.work, 'checkout', '-q', '-b', 'aside', root);
    const c3 = r.commit({ [aside]: 'aside\n' });
    const h = hideObject(r.work, `${c3}:progress/history`);
    await expect(order.at(c3, [aside])).rejects.toThrow(/git log/);
    h.back();
    expect([...(await order.at(c2, [one, two]))]).toEqual(ranks);
    expect([...(await order.at(c3, [aside])).keys()].sort()).toEqual([one, aside]);
  });
});

// ---------------------------------------------------------------------------------------------
// The ledger: events as the agent's mirror stores them.

let n = 0;
const ev = (type: string, subject: string, payload: Record<string, unknown>, o: Partial<LedgerEvent> = {}): Record<string, unknown> => ({
  id: `pl-${++n}`, type, project: subject.split('/')[0].replace(/^(OD-D|DD).*/, 'koine'), subject, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-06T10:00:00Z', payload, ...o,
});
const confirmStart = (t: string) => ev('claim.confirm', t, { claim: 'start', record: `${H}/2026-12-01-start.md`, values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });

/** A plan with one stage of koine 0.3 (A, B after A, C, R reserved) and the records given. */
const planAt = (stage: Partial<PlanStage> = {}): PlanAt => ({
  commit: 'p'.repeat(40), current: new Map([['koine', '0.3']]),
  stages: [{
    project: 'koine', stage: '0.3',
    tasks: [{ id: A, queue: 1, deps: [], criteria: ['D1'] }, { id: B, queue: 2, deps: [A], criteria: ['D1'] }, { id: C, queue: 3, deps: [], criteria: ['D1'] }, { id: R, queue: 4, deps: [], criteria: ['D1'], reserved: true }],
    records: [{ path: `${H}/2026-12-01-a00-t00-start.md`, kind: 'start', task: A }, { path: `${H}/2026-12-01-a01-t00-start.md`, kind: 'start', task: C }],
    ...stage,
  }],
});

describe('what the ledger and the plan say of a task now, for the verifier (koine/0.4/A02/T01)', () => {
  const table = tableSpecOf(METADATA, 'm'.repeat(40));
  const now = (events: Record<string, unknown>[], tasks: string[], plan = planAt()) => {
    const stored = events.map((e, i) => ({ ...e, seq: i + 1 }) as unknown as LedgerEvent);
    return tasksNow(spec, table, plan, replay(spec, stored), stored, tasks);
  };
  const started = confirmStart(A), decide = (on: string[], id = 'OD-D301') => ev('decision.open', id, { question: '问', options: ['甲', '乙'], tasks: on, criteria: [], asked_by: 'x' });

  it('the next step by the page\'s own functions, whether the task stands still, and whether it is over', () => {
    expect(now([started], [A, C, R])).toEqual({
      [A]: { state: 'open', halted: false, step: { kind: 'open-batch', batch: 1 } }, [C]: { state: 'open', halted: false, step: { kind: 'start' } }, [R]: { state: 'open', halted: false, step: { kind: 'not-runnable' } },
    });
    const stop = ev('task.stop', A, { rule: 1, record: `${H}/2026-12-06-a00-t00-stop.md`, until: '另定' });
    expect(now([started, stop], [A])[A]).toMatchObject({ state: 'open', halted: true, step: { kind: 'unblock' } });
    const closed = ev('claim.confirm', A, { claim: 'close', record: `${H}/2026-12-06-a00-t00-close.md`, values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    expect(now([started, closed], [A])[A]).toMatchObject({ state: 'complete', halted: false, step: { kind: 'complete' } });
    const cancelled = planAt({ tasks: [{ id: C, deps: [], criteria: [], cancelled: true }] });
    expect(now([started], [C], cancelled)[C]).toEqual({ state: 'cancelled', halted: false, step: { kind: 'cancelled' } });
  });
  it('a decision holds up the tasks it names, and one that its own wait names though the decision names none (case 15)', () => {
    expect(now([started, decide([A])], [A])[A].step).toEqual({ kind: 'answer' });
    expect(now([started, decide([])], [A])[A].step).toEqual({ kind: 'open-batch', batch: 1 });
    const wait = ev('wait.set', A, { reason: 'owner-decision', criteria: [], on: 'OD-D301', until: '回答' });
    expect(now([started, decide([]), wait], [A])[A].step).toEqual({ kind: 'answer' });
    expect(now([started, decide([]), wait, ev('decision.answer', 'OD-D301', { answer: '甲', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) }, { source: 'transcribed' })], [A])[A].step).toEqual({ kind: 'open-batch', batch: 1 });
  });
  it('of a task whose plan is not read, or has no such, there is no step, and it says which; the ledger still says whether it is over', () => {
    const closed = ev('claim.confirm', 'koine/0.2/A00/T00', { claim: 'close', record: 'x.md', values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    expect(now([closed], ['koine/0.2/A00/T00', 'koine/0.2/A09/T09', 'koine/0.3/A09/T09', 'toString'])).toEqual({
      'koine/0.2/A00/T00': { state: 'complete', halted: false }, 'koine/0.2/A09/T09': { state: 'open', halted: false }, 'koine/0.3/A09/T09': { state: 'none', halted: false }, toString: { state: 'open', halted: false },
    });
    // One that the ledger has, and the plan does not, is still one.
    expect(now([confirmStart('koine/0.3/A09/T09')], ['koine/0.3/A09/T09'])['koine/0.3/A09/T09'].state).toBe('open');
  });
});

describe('the agent\'s guards on the plan view (no 73)', () => {
  function agentWith(plan: PlanAt, server = new FakeServer()) {
    const dir = tmp();
    const { privateKey } = generateKeyPairSync('ed25519');
    let t = 0;
    const agent = new Agent({
      spec, store: new Store(dir), server, key: privateKey, worktrees: '/w/worktrees',
      plan: (state, events) => viewOn(spec, plan, state, events), effectivity: sampleEffectivity({ koine: '台账' }),
      now: () => `2026-12-06T11:${String(t++ % 60).padStart(2, '0')}:00Z`, newId: () => `pl-agent-${++n}`,
    });
    return { agent, server };
  }
  const submit = (agent: Agent, events: unknown[]) => agent.handle({ op: 'submit', actor: ACTOR, events }, '/w/worktrees/koine/0.3-a03-t01-b1');

  it('opening a batch and proposing a start are judged by the slots, the dependencies and the last record; none answers plan-unknown', LIMIT, async () => {
    const server = new FakeServer();
    server.inject(confirmStart(A));
    server.inject(confirmStart(C));
    server.inject(ev('slots.set', 'koine', { slots: 1, decision: 'OD-D301', date: '2026-12-06', stage: '0.3' }));
    const { agent } = agentWith(planAt(), server);
    await agent.refresh();
    // N = 1: A holds the slot, C is out of it.
    const open = await submit(agent, [{ type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'] } }]);
    expect(open.outcomes!.map(o => [o.status, o.code])).toEqual([['stored', undefined]]);
    const out = await submit(agent, [{ type: 'batch.open', subject: C, payload: { batch: 1, criteria: ['D1'] } }]);
    expect(out.outcomes!.map(o => [o.status, o.code])).toEqual([['refused', 'not-in-slot']]);
    // A's batch 1 is open and its record not merged: batch 2 waits for it.
    const next = await submit(agent, [{ type: 'batch.open', subject: A, payload: { batch: 2, criteria: [] } }]);
    expect(next.outcomes!.map(o => o.code)).toEqual(['record-unmerged']);
    // B's start: its dependency A is not COMPLETE.
    const start = await submit(agent, [{ type: 'claim.propose', subject: B, payload: { claim: 'start', record: `${H}/2026-12-06-a00-t01-start.md`, values: {} } }]);
    expect(start.outcomes!.map(o => [o.status, o.code])).toEqual([['refused', 'dependencies-incomplete']]);
    expect([open, out, next, start].flatMap(a => a.outcomes!).some(o => o.code === 'plan-unknown')).toBe(false);
  });
});

describe('the reconciler\'s plan view at each commit (no 74, 75)', () => {
  it('a plan change cancelling a task rejects its pending claims; a close is held until the last criterion of the plan at the commit is effective', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const src = new PlanSource(r.work);
    const table = { effectivity: (p: string) => (p === 'koine' ? '台账' as const : undefined), stage: (p: string) => (p === 'koine' ? '0.3' : undefined) };
    const pc = `${H}/2026-12-07-a01-t01-plan-change.md`;
    const c2 = r.commit({
      'plans/koine-0.3.md': stagePlanText('koine', '0.3', [{ id: A }, { id: B, deps: [A] }, { id: C, criteria: ['D1', 'D2', 'D3'] }, { id: R, criteria: ['D1'] }], { reserved: [R], cancelled: [Y] }),
      [pc]: recordText({ kind: 'plan-change', date: '2026-12-07', tasks: `[${Y}]` }),
    });
    await src.load(c2);
    const events = [confirmStart(A), ev('claim.propose', Y, { claim: 'start', record: `${H}/2026-12-05-a01-t01-start.md`, values: {} })].map((e, i) => ({ ...e, seq: i + 1 }) as unknown as LedgerEvent);
    const state = replay(spec, events);
    const head = { kind: 'plan-change', date: '2026-12-07', tasks: [Y] };
    const input = { commit: c2, readings: [{ ...readRecord(spec, pc, head), basis: true }], adrs: [] };
    const d = decideMerge({ spec, pending: pendingClaims(events), state, table, plan: src.view(spec, c2, state, events), findings: { assignees: () => undefined } }, input, emptyCarry());
    expect(d.kind).toBe('write');
    if (d.kind !== 'write') return;
    expect(d.drafts.filter(x => x.type === 'claim.reject').map(x => [x.subject, String(x.payload.reason)])).toEqual([[Y, `${Y} is cancelled by ${pc}`]]);
    // A's close record merges with D1 effective: held until D2, by the plan at the commit (no plan-unknown).
    const close = `${H}/2026-12-08-a00-t00-close.md`;
    const c3 = r.commit({ [close]: recordText({ kind: 'close', date: '2026-12-08', task: A, batch: 3, closes: true, criteria_checked: '[D2]', result: 'PASS' }) });
    await src.load(c3);
    const evs = [...events, { ...ev('claim.confirm', A, { claim: 'checked', record: `${H}/2026-12-01-a00-t00-batch1.md`, values: { criteria_checked: ['D1'] }, commit: c2 }, { source: 'reconciler' }), seq: 3 } as unknown as LedgerEvent];
    const st = replay(spec, evs);
    const reading = { ...readRecord(spec, close, { kind: 'close', task: A, batch: 3, closes: true, criteria_checked: ['D2'], result: 'PASS' }), basis: false };
    const d3 = decideMerge({ spec, pending: pendingClaims(evs), state: st, table, plan: src.view(spec, c3, st, evs), findings: { assignees: () => undefined } }, { commit: c3, readings: [reading], adrs: [] }, emptyCarry());
    expect(d3.kind).toBe('write');
    if (d3.kind !== 'write') return;
    expect(d3.drafts.some(x => x.type === 'claim.confirm' && x.payload.claim === 'close')).toBe(true);
    expect(d3.carry.held).toEqual([]);
  });
});

describe('the reconciler\'s start guard at the merge (no 75, review 1 M3)', () => {
  it('after the cutover a start record is judged again with the plan at its commit: refused when a dependency is not COMPLETE or no slot is held, confirmed when both hold', LIMIT, async () => {
    const r = new Repo({ 'plans/koine-0.3.md': KOINE_PLAN, ...RECORDS });
    const src = new PlanSource(r.work);
    const table = { effectivity: (p: string) => (p === 'koine' ? '台账' as const : undefined), stage: (p: string) => (p === 'koine' ? '0.3' : undefined) };
    const path = `${H}/2026-12-07-a00-t01-start.md`;
    const head = { kind: 'start', date: '2026-12-07', task: B, baseline: '[koine@0000000]' };
    const commit = r.commit({ [path]: recordText(head) });
    await src.load(commit);
    const input = { commit, readings: [{ ...readRecord(spec, path, { ...head, baseline: ['koine@0000000'] }), basis: false }], adrs: [] };
    const decide = (evs: Record<string, unknown>[]) => {
      const events = evs.map((e, i) => ({ ...e, seq: i + 1 }) as unknown as LedgerEvent);
      const state = replay(spec, events);
      const d = decideMerge({ spec, pending: pendingClaims(events), state, table, plan: src.view(spec, commit, state, events), findings: { assignees: () => undefined } }, input, emptyCarry());
      if (d.kind !== 'write') throw new Error(`held: ${d.code}`);
      return d.drafts.filter(x => x.payload.claim === 'start').map(x => [x.type, x.subject, String(x.payload.reason ?? '').split(':')[0]]);
    };
    const closeA = ev('claim.confirm', A, { claim: 'close', record: `${H}/2026-12-02-a00-t00-close.md`, values: { result: 'PASS' }, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    // B's dependency A is not COMPLETE.
    expect(decide([confirmStart(A)])).toEqual([['claim.reject', B, 'dependencies-incomplete']]);
    // A is COMPLETE, but the one slot is the owner's designation of C.
    expect(decide([confirmStart(A), closeA, ev('slots.set', 'koine', { slots: 1, decision: 'OD-D301', date: '2026-12-06', stage: '0.3' }), ev('slot.assign', C, { decision: 'OD-D302' })]))
      .toEqual([['claim.reject', B, 'not-in-slot']]);
    // A is COMPLETE and B holds a slot: confirmed.
    expect(decide([confirmStart(A), closeA])).toEqual([['claim.confirm', B, '']]);
  });
});

describe('the export\'s T56 (no 76) and the same slots in every place that calls the function (no 77, 79)', () => {
  const COLUMNS = (t: keyof typeof KNOWN) => [...KNOWN[t]];
  const events = (): LedgerEvent[] => [
    confirmStart(A), confirmStart(C), confirmStart(R), ev('batch.open', R, { batch: 1, criteria: ['D1'] }),
    ev('slots.set', 'koine', { slots: 1, decision: 'OD-D301', date: '2026-12-06', stage: '0.3' }),
  ].map((e, i) => ({ ...e, seq: i + 1 }) as unknown as LedgerEvent);
  const plan = planAt({ records: [{ path: `${H}/2026-12-01-a00-t00-start.md`, kind: 'start', task: A }, { path: `${H}/2026-12-01-a01-t00-start.md`, kind: 'start', task: C }, { path: `${H}/2026-12-01-a04-t00-start.md`, kind: 'start', task: R }, { path: `${H}/2026-12-02-a04-t00-batch1.md`, kind: 'batch', task: R, batch: 1 }] });

  it('T56: the plan\'s tasks, and the function\'s slot, wait and work state (an idle reserved row PLANNED, a started task out of the slots BLOCKED)', () => {
    const evs = events();
    const view: ExportView = {
      columns: COLUMNS, stages: new Map([['koine', '0.3']]), inActiveSlot: () => false,
      planTasks: (p, s) => plan.stages.find(x => x.project === p && x.stage === s)?.tasks.map(t => t.id),
      slots: (p, s, input) => viewOn(spec, plan, input.group, input.events).slots(p, s),
    };
    const out = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), view, evs);
    const rows = out.files.get('snapshot/koine-0.3/tasks.tsv')!.trim().split('\n').map(l => l.split('\t'));
    expect(rows.map(r => [r[0], r[1], r[7], r[10]])).toEqual([
      ['task', 'work_state', 'wait', 'slot'],
      [A, 'IN PROGRESS', '-', '是'], [B, 'PLANNED', '-', '否'], [C, 'BLOCKED', 'not-in-slot', '否'], [R, 'PLANNED', '-', '否'],
    ]);
  });

  it('the agent\'s plan view, T56 and the extractor\'s switched path give the same active slots for the same input; the page path for the same facts too', () => {
    const evs = events();
    const v = viewOn(spec, plan, replay(spec, evs), evs);
    const agent = plan.stages[0].tasks.filter(t => v.inActiveSlot(t.id)).map(t => t.id);
    const view: ExportView = {
      columns: COLUMNS, stages: new Map([['koine', '0.3']]), inActiveSlot: () => false,
      planTasks: () => plan.stages[0].tasks.map(t => t.id), slots: (p, s, input) => viewOn(spec, plan, input.group, input.events).slots(p, s),
    };
    const t56 = snapshotFiles(spec, replay(spec, evs), Extras.from(spec, evs), view, evs).files.get('snapshot/koine-0.3/tasks.tsv')!
      .trim().split('\n').slice(1).map(l => l.split('\t')).filter(r => r[10] === '是').map(r => r[0]);
    const extractor = ledgerSlots(spec, plan.stages[0], evs).active;
    expect(agent).toEqual([A]);
    expect(t56).toEqual(agent);
    expect(extractor).toEqual(agent);
    // The page path (a project not switched) is the same function: the same facts written on a page give the same slots.
    const page = pageSlots('koine', '0.3', [
      { id: A, queue: 1, work: 'IN PROGRESS', deps: [] }, { id: B, queue: 2, work: 'PLANNED', deps: [A] },
      { id: C, queue: 3, work: 'BLOCKED', note: '不在活动位，按 TS-18 记 BLOCKED', deps: [] }, { id: R, queue: 4, work: 'PLANNED', deps: [], reserved: { runnable: false } },
    ], () => undefined, { slots: 1 });
    expect(page.active).toEqual(agent);
    expect(ledgerFacts(spec, replay(spec, evs).groups.main, 'koine', factsIndex(spec, evs)).slots).toBe(1);
  });
});

describe('the shadow comparison\'s injection (no 78)', () => {
  it('nextSteps is the NextStepsFn the comparison of koine/0.3/A05/T02 D4 is given: its items are T10\'s for the export\'s ledger', () => {
    const evs = [confirmStart(A)].map((e, i) => ({ ...e, seq: i + 1 }) as unknown as LedgerEvent);
    const compare = (f: NextStepsFn, stage: PlanStage) => f(stage, ledgerFacts(spec, replay(spec, evs).groups.main, 'koine', factsIndex(spec, evs)), spec).items.map(i => i.text);
    // The sample plan's tasks have no budget cell: the remaining budget is the use alone.
    expect(compare(nextSteps, planAt().stages[0])).toEqual([`\`${A}\`（活动，已开工）：D1；剩余预算 用 0。`, `\`${C}\`（活动，未开工）：本批判据待开工记录；剩余预算 用 0。`]);
  });
});
