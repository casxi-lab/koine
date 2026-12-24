// The reconciler (koine/0.3/A05/T01 batch 1: D1 and D2; the start record's inventory,
// progress/data/koine-0.3/a05-t01-inventory.tsv, rows no 1–34; review 1's probes R1–R10). Main is a
// temporary repository whose commits merge pull requests the way GitHub does (`--no-ff`, the first
// parent is main), with koine's own metadata.md and a tracking.md whose effectivity table (T55) the
// tests change by merges; the reconciler reads its own clone, and writes through the real ledger agent
// (its runInternal) into the in-memory stand-in of the server's ledger paths (agent-fixture.ts).
// Sessions' pending claims are stored straight into that stand-in, as another writer's.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { Unreachable } from '../../ledger/agent/server.ts';
import { verifyEvent } from '../../ledger/agent/sign.ts';
import { Store } from '../../ledger/agent/store.ts';
import { decideMerge, emptyCarry, NO_TABLE, pendingClaims, type ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit, type ReconcileGit } from '../../ledger/reconcile/git.ts';
import type { ClosedPull, PullsReader } from '../../ledger/reconcile/github.ts';
import { githubPulls, RateLimited } from '../../ledger/reconcile/github.ts';
import { readMerge, recompute, reconcileEveryMs, Reconciler, RECONCILER_ACTOR, SELF_CHECK_MS, TableReader, type ReconcilerDeps, type ReconcileState } from '../../ledger/reconcile/reconcile.ts';
import { alternate } from '../../ledger/import/mirror.ts';
import { Extras, KNOWN, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { isOld, readHead, readRecord } from '../../ledger/reconcile/records.ts';
import { reconcileViews } from '../../ledger/reconcile/views.ts';
import { notCarried } from '../../ledger/review/review.ts';
import { findingView } from '../../shared/ledger/findings.ts';
import { dispositionGuard, hasDecisionBasis, type FindingView, type LedgerState } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import { isClosedWithoutMerge } from '../../shared/ledger/reasons.ts';
import { A, ACTOR, FakeServer, gitStub, hideObject, KYKLO_METADATA, samplePlan, spec, stored } from './agent-fixture.ts';
import { stagePlanText } from './plan-fixture.ts';

const LIMIT = { timeout: 30_000 };
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'rc-'));
  dirs.push(d);
  return d;
};

const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV }).trim();

const B = 'koine/0.3/A05/T01';
const K = 'krepi/0.1/F03/T05';
const START = 'progress/history/koine/2026-12-04-a05-t00-start.md';
const B1 = 'progress/history/koine/2026-12-05-a05-t00-batch1.md';
const B2 = 'progress/history/koine/2026-12-05-a05-t00-batch2.md';
const KSTART = 'progress/history/krepi/2026-12-05-f03-t05-start.md';
const STAGES: Record<string, string> = { koine: '0.3', krepi: '0.1' };
/** The root commit's time: pull requests closed before it are the import's (L4). */
const ROOT_TIME = '2026-12-06T08:00:00Z';

const METADATA = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
/** tracking.md with the effectivity table (T55) only. */
const tracking = (rows: Record<string, LedgerState>, stages: Record<string, string>) =>
  ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...Object.entries(rows).map(([p, s]) => `| ${p} | ${stages[p] ?? '0.1'} | ${s} |`), ''].join('\n');

/** A record's text: its YAML head (each value as JSON, which YAML reads alike) and a body. */
const rec = (head: Record<string, unknown>, body = '# 记录\n') => `---\n${Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}`;

/** koine's main: a work tree that merges pull requests into a bare origin, and the agent's clone of it. */
class Main {
  readonly work: string;
  readonly origin: string;
  readonly clone: string;
  private n = 0;
  constructor(rows?: Record<string, LedgerState>, stages: Record<string, string> = STAGES) {
    const d = tmp();
    this.origin = path.join(d, 'origin.git');
    this.work = path.join(d, 'work');
    this.clone = path.join(d, 'clone');
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', this.origin], { env: GIT_ENV });
    execFileSync('git', ['clone', '-q', this.origin, this.work], { env: GIT_ENV, stdio: 'ignore' });
    git(this.work, 'checkout', '-q', '-b', 'main');
    this.write({ 'README.md': 'koine\n', 'docs/governance/metadata.md': METADATA, ...(rows ? { 'docs/governance/tracking.md': tracking(rows, stages) } : {}) });
    git(this.work, 'add', '-A');
    execFileSync('git', ['-C', this.work, 'commit', '-q', '-m', 'root'], { env: { ...GIT_ENV, GIT_AUTHOR_DATE: ROOT_TIME, GIT_COMMITTER_DATE: ROOT_TIME } });
    git(this.work, 'push', '-q', 'origin', 'main');
    execFileSync('git', ['clone', '-q', this.origin, this.clone], { env: GIT_ENV, stdio: 'ignore' });
  }
  private write(files: Record<string, string>): void {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(this.work, p)), { recursive: true });
      writeFileSync(path.join(this.work, p), text);
    }
  }
  head(): string {
    return git(this.work, 'rev-parse', 'main');
  }
  /** A pull request that changes the work tree as `change` does, merged with `--no-ff`; returns the merge commit. */
  private pr(change: () => void): string {
    const branch = `pr-${++this.n}`;
    git(this.work, 'checkout', '-q', '-b', branch, 'main');
    change();
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', `change ${this.n}`);
    git(this.work, 'checkout', '-q', 'main');
    git(this.work, 'merge', '-q', '--no-ff', '-m', `Merge pull request #${this.n}`, branch);
    git(this.work, 'push', '-q', 'origin', 'main');
    return this.head();
  }
  /** A pull request that adds or changes these files. */
  merge(files: Record<string, string>): string {
    return this.pr(() => this.write(files));
  }
  /** A pull request that renames a file (and may change it). */
  rename(from: string, to: string, text?: string): string {
    return this.pr(() => {
      mkdirSync(path.dirname(path.join(this.work, to)), { recursive: true });
      git(this.work, 'mv', from, to);
      if (text !== undefined) writeFileSync(path.join(this.work, to), text);
    });
  }
  /** A pull request that changes the effectivity table (an import, a cutover, a new stage). */
  table(rows: Record<string, LedgerState>, stages: Record<string, string> = STAGES): string {
    return this.merge({ 'docs/governance/tracking.md': tracking(rows, stages) });
  }
  /** A commit straight on main. */
  direct(files: Record<string, string>): string {
    this.write(files);
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', 'direct');
    git(this.work, 'push', '-q', 'origin', 'main');
    return this.head();
  }
}

interface WorldOptions {
  /** The effectivity table at the start (the root commit's); tests change it with `w.m.table`. */
  effectivity?: Record<string, LedgerState>;
  stages?: Record<string, string>;
  slots?: string[];
  complete?: string[];
  criteria?: Record<string, string[]>;
  cancelled?: string[];
  planUnknown?: boolean;
  assignees?: Record<string, string[]>;
  /** The views on the ledger's state (H2); they replace the sample plan and assignees. */
  planAt?: (commit: string, state: Projection) => ReconcilePlan;
  findingsAt?: (state: Projection) => FindingView;
  effectiveDay?: string;
  pulls?: PullsReader;
  git?: (g: ReconcileGit) => ReconcileGit;
  /** Merges before the reconciler's start (the prime, M3). */
  before?: (m: Main) => void;
  now?: () => string;
}

/** The reconciler on a temporary main, writing through a real agent into the stand-in ledger. */
function world(o: WorldOptions = {}) {
  const rows = { ...(o.effectivity ?? { koine: '影子', krepi: '影子' }) } as Record<string, LedgerState>;
  const m = new Main(rows, { ...STAGES, ...o.stages });
  o.before?.(m);
  const since = m.head();
  const dir = tmp();
  const server = new FakeServer();
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const store = new Store(path.join(dir, 'state'));
  let t = 0;
  let id = 0;
  const now = o.now ?? (() => `2026-12-06T10:${String(t++ % 60).padStart(2, '0')}:00Z`);
  // The agent's own table is main's head's (sessions' mode); the reconciler's is each commit's first parent's.
  const head = { rows };
  const agent = new Agent({
    spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan(), effectivity: p => (Object.hasOwn(head.rows, p) ? head.rows[p] : undefined), now,
    newId: () => `agent-rc-${String(++id).padStart(6, '0')}`,
  });
  const plan: ReconcilePlan = o.planUnknown
    ? { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined, criteria: () => undefined, cancelled: () => undefined }
    : { ...samplePlan({ slots: o.slots ?? [A, B], complete: o.complete ?? [A, B] }), criteria: task => o.criteria?.[task], cancelled: task => (o.cancelled ?? []).includes(task) };
  let saved: ReconcileState | undefined;
  let tampered: LedgerEvent[] | undefined;
  const logs: string[] = [];
  const cli = new CliGit(m.clone);
  const deps: ReconcilerDeps = {
    spec: () => spec, git: o.git ? o.git(cli) : cli, pulls: o.pulls, events: () => tampered ?? store.mirror(),
    write: compute => agent.runInternal('reconciler', RECONCILER_ACTOR, compute),
    planAt: o.planAt ?? (() => plan), findingsAt: o.findingsAt ?? (() => ({ assignees: f => o.assignees?.[f] })),
    effectiveDay: () => o.effectiveDay, state: { load: () => saved, save: s => (saved = JSON.parse(JSON.stringify(s)) as ReconcileState) },
    since, now, log: x => logs.push(x),
  };
  const rc = new Reconciler(deps);
  let at = 0;
  /** A session's pending claim, stored as another writer's (its `at` before any later close). */
  const propose = (subject: string, claim: string, record: string, values: Record<string, unknown>, mode = 'shadow', project = 'koine') =>
    server.inject({
      id: `session-${String(++at).padStart(6, '0')}`, type: 'claim.propose', project, subject, expect: 0, mode, source: 'session', actor: ACTOR,
      at: `2026-12-06T09:${String(at).padStart(2, '0')}:00Z`, payload: { claim, record, values }, sig: `${'A'.repeat(86)}==`,
    });
  const written = () => server.events.filter(e => e.source === 'reconciler');
  const brief = () => written().map(e => [e.type, e.subject, (e.payload as Record<string, unknown>).claim ?? null]);
  const projection = () => replay(spec, server.events);
  /** A pull request that changes the table, as the agent's own main then reads it. */
  const table = (r: Record<string, LedgerState>, stages: Record<string, string> = STAGES) => {
    head.rows = { ...r };
    return m.table(r, stages);
  };
  /** The self-check reads these events instead of the mirror (a ledger changed behind the agent). */
  const tamper = (evs: LedgerEvent[] | undefined) => (tampered = evs);
  return { m, since, server, store, agent, rc, deps, publicKey, propose, written, brief, projection, logs, state: () => saved, plan, table, tamper };
}

/** The same reconciler with its state lost (reconcile.json gone): a new one on the same main, agent and ledger. */
function lost(w: ReturnType<typeof world>) {
  let again: ReconcileState | undefined;
  const rc = new Reconciler({ ...w.deps, state: { load: () => again, save: s => (again = JSON.parse(JSON.stringify(s)) as ReconcileState) } });
  return { rc, state: () => again };
}

const startRec = (task = A, extra: Record<string, unknown> = {}) => rec({ kind: 'start', date: '2026-12-04', task, baseline: ['koine@3191947d'], ...extra });
const batchRec = (task: string, batch: number, extra: Record<string, unknown>) => rec({ kind: 'batch', date: '2026-12-05', task, batch, ...extra });
const payload = (e: LedgerEvent) => e.payload as Record<string, unknown>;

// --- D1: the reconciler -----------------------------------------------------------------------

describe('following main (no 1–3)', () => {
  it('walks the first-parent history from reconciled_through, one commit at a time; one round can cross several merges, and a commit straight on main is read the same (no 1)', LIMIT, async () => {
    const w = world();
    const c1 = w.m.merge({ [START]: startRec() });
    expect((await w.rc.tick()).reconciled).toBe(1);
    expect(w.rc.reconciledThrough()).toBe(c1);
    const c2 = w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const c3 = w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    expect((await w.rc.tick()).reconciled).toBe(2);
    expect(w.rc.reconciledThrough()).toBe(c3);
    const c4 = w.m.direct({ 'progress/history/koine/2026-12-06-a05-t00-batch3.md': batchRec(A, 3, { criteria_checked: ['D3'] }) });
    expect((await w.rc.tick()).reconciled).toBe(1);
    // each event names the commit that merged its record
    const commits = w.written().filter(e => e.type === 'record.merged').map(e => payload(e).commit);
    expect(commits).toEqual([c1, c2, c3, c4]);
    // nothing new: nothing written
    const n = w.written().length;
    expect((await w.rc.tick()).reconciled).toBe(0);
    expect(w.written().length).toBe(n);
  });
  it('reads only the records a commit adds or changes, from the YAML head; two records of one merge each give their events (no 2)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A), 'progress/history/koine/2026-12-04-a05-t01-start.md': startRec(B), 'docs/x.md': '# not a record\n' });
    await w.rc.tick();
    expect(w.brief()).toEqual([
      ['claim.confirm', A, 'start'], ['record.merged', START, null],
      ['claim.confirm', B, 'start'], ['record.merged', 'progress/history/koine/2026-12-04-a05-t01-start.md', null],
    ]);
    // a later merge that does not touch them reads them not again; the body is never read for claims
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }).replace('# 记录', '本批勾选：D1–D6') });
    await w.rc.tick();
    expect(w.brief().slice(4)).toEqual([['claim.confirm', A, 'checked'], ['record.merged', B1, null]]);
    expect(payload(w.written()[4]).values).toEqual({ criteria_checked: ['D1'] });
  });
  it('asks with ls-remote each round and fetches only when main moved; every 60 seconds unless the config says otherwise (no 3)', LIMIT, async () => {
    const calls: string[] = [];
    const w = world({
      git: g => ({
        remoteMain: () => (calls.push('ls-remote'), g.remoteMain()), fetch: () => (calls.push('fetch'), g.fetch()), head: () => g.head(),
        firstParents: (a, b) => g.firstParents(a, b), changes: c => g.changes(c), show: (c, p) => g.show(c, p), parent: c => g.parent(c),
        isAncestor: (a, b) => g.isAncestor(a, b), commitTime: c => g.commitTime(c), has: c => g.has(c),
      }),
    });
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote']);
    w.m.merge({ [START]: startRec() });
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote', 'ls-remote', 'fetch']);
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote', 'ls-remote', 'fetch', 'ls-remote']);
    expect(reconcileEveryMs(undefined)).toBe(60_000);
    expect(reconcileEveryMs(10)).toBe(10_000);
    for (const bad of ['60', 0.5, 5, 7200, Number.NaN]) expect(() => reconcileEveryMs(bad)).toThrow(/whole number from 10 to 3600/);
  });
});

describe('confirming, rejecting and inferring (no 4–6, 12)', () => {
  it('a pending claim the record carries is confirmed with the merge commit and the record, by the reconciler, signed by the agent (no 4)', LIMIT, async () => {
    const w = world();
    w.propose(A, 'start', START, {});
    const c = w.m.merge({ [START]: startRec() });
    await w.rc.tick();
    const [conf] = w.written();
    expect(conf).toMatchObject({ type: 'claim.confirm', subject: A, source: 'reconciler', mode: 'shadow', actor: RECONCILER_ACTOR, payload: { claim: 'start', record: START, values: {}, commit: c } });
    expect(verifyEvent(w.publicKey, conf as unknown as Record<string, unknown>)).toBe(true);
    expect(w.projection().groups.shadow.tasks[A].start).toBe('effective');
    expect(pendingClaims(w.server.events).size).toBe(0);
  });
  it('a pending claim with other values is rejected, and the record\'s values confirmed (no 5)', LIMIT, async () => {
    const w = world();
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    await w.rc.tick();
    const [rej, conf] = w.written();
    expect(rej).toMatchObject({ type: 'claim.reject', subject: A, payload: { claim: 'checked', record: B1, values: { criteria_checked: ['D1', 'D2'] }, reason: 'the merged record carries other values' } });
    expect(conf).toMatchObject({ type: 'claim.confirm', payload: { claim: 'checked', values: { criteria_checked: ['D1'] } } });
    const t = w.projection().groups.shadow.tasks[A];
    expect([t.checked, t.pending, t.rejected]).toEqual([['D1'], [], ['D2']]);
  });
  it('a claim the ledger does not hold (a handwritten record, a cloud session) is inferred and effective (no 6, 30)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D3'], criteria_progress: { D4: '2/5' } }) });
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.confirm', A, 'checked'], ['claim.confirm', A, 'progress'], ['record.merged', B1, null]]);
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D3']);
  });
  it('a pending claim of a merged record that the record does not carry is rejected (no 5)', LIMIT, async () => {
    const w = world();
    w.propose(A, 'unchecked', B1, { criteria_unchecked: 1 });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    await w.rc.tick();
    expect(w.written().find(e => e.type === 'claim.reject')).toMatchObject({ payload: { claim: 'unchecked', reason: 'the merged record does not carry it' } });
  });
  it('every record a commit adds or changes gets record.merged; each appended section its own, with its own commit (no 12, 28, 33)', LIMIT, async () => {
    const w = world();
    const weekly = 'progress/history/koine/2026-12-06-weekly.md';
    const head = { kind: 'review', date: '2026-12-06', resolves: ['DD-205'] };
    const c1 = w.m.merge({ [weekly]: rec(head) });
    const c2 = w.m.merge({ [weekly]: rec({ ...head, resolves: ['DD-205', 'DD-206'] }, '# 记录\n\n## 追加\n') });
    const c3 = w.m.merge({ [weekly]: rec({ ...head, resolves: ['DD-205', 'DD-206', 'DD-207'] }, '# 记录\n\n## 追加\n\n## 再追加\n') });
    await w.rc.tick();
    const merged = w.written().filter(e => e.type === 'record.merged').map(e => payload(e).commit);
    expect(merged).toEqual([c1, c2, c3]);
    // only the new values, each confirmed with the commit that appended it; old ones not again
    const finds = w.written().filter(e => e.type === 'claim.confirm').map(e => [e.subject, payload(e).commit]);
    expect(finds).toEqual([['DD-205', c1], ['DD-206', c2], ['DD-207', c3]]);
  });
});

describe('pull requests closed without a merge (no 7; review 1 L4)', () => {
  const pulls = (closed: ClosedPull[], open: string[] = []): PullsReader & { asked: (string | undefined)[] } => {
    const asked: (string | undefined)[] = [];
    return {
      asked,
      closedUnmerged: async since => (asked.push(since), closed.filter(p => since === undefined || p.closedAt >= since)),
      openFiles: async () => new Set(open),
    };
  };
  it('rejects a pending claim of a record the closed pull request changed, proposed before it closed, unless an open one changes the record; reads from the start\'s time, then from the last close', LIMIT, async () => {
    const p = pulls([{ number: 950, closedAt: '2026-12-06T09:30:00Z', files: [START, B1, B2] }], [B2]);
    const w = world({ pulls: p });
    w.propose(A, 'start', START, {}); // 09:01
    w.propose(A, 'checked', B2, { criteria_checked: ['D2'] }); // 09:02, but an open pull request changes B2
    await w.rc.tick();
    expect(w.written()).toHaveLength(1);
    expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: A, mode: 'shadow', payload: { claim: 'start', record: START, reason: 'the pull request koine#950 was closed without merging' } });
    // the ledger group of /quality recognises the reason the reconciler writes (shared/ledger/reasons.ts; koine/0.3/A05/T02 D3, review 1 M3)
    expect(isClosedWithoutMerge(payload(w.written()[0]).reason as string)).toBe(true);
    expect(w.state()?.closedAt).toBe('2026-12-06T09:30:00Z');
    await w.rc.tick();
    expect(p.asked).toEqual([ROOT_TIME, '2026-12-06T09:30:00Z']);
    expect(w.written()).toHaveLength(1);
  });
  it('a pull request closed in the same second as the last one handled is not missed, and the handled one is not read again', LIMIT, async () => {
    const closed: ClosedPull[] = [{ number: 960, closedAt: '2026-12-06T09:30:00Z', files: [START] }];
    const w = world({ pulls: pulls(closed) });
    w.propose(A, 'start', START, {});
    w.propose(A, 'checked', B1, { criteria_checked: ['D1'] });
    await w.rc.tick();
    expect(w.written().map(e => payload(e).reason)).toEqual(['the pull request koine#960 was closed without merging']);
    closed.push({ number: 961, closedAt: '2026-12-06T09:30:00Z', files: [B1] });
    await w.rc.tick();
    expect(w.written().map(e => payload(e).reason)).toEqual(['the pull request koine#960 was closed without merging', 'the pull request koine#961 was closed without merging']);
    expect(w.state()).toMatchObject({ closedAt: '2026-12-06T09:30:00Z', closedDone: [960, 961] });
  });
  it('a claim proposed after the close (the record reopened in a new pull request) is not rejected; a refused token is an alarm, not a rejection; a rate limit waits', LIMIT, async () => {
    const p = pulls([{ number: 951, closedAt: '2026-12-06T08:00:00Z', files: [START] }]);
    const w = world({ pulls: p });
    w.propose(A, 'start', START, {}); // 09:01, after the close
    await w.rc.tick();
    expect(w.written()).toHaveLength(0);
    const failing: PullsReader = { closedUnmerged: async () => { throw new Error('GitHub /repos/x/pulls: 401'); }, openFiles: async () => new Set() };
    const w2 = world({ pulls: failing });
    w2.propose(A, 'start', START, {});
    await w2.rc.tick();
    expect(w2.written()).toHaveLength(0);
    expect(w2.state()?.alarms.github).toMatchObject({ code: 'github' });
    let clock = '2026-12-06T10:00:00Z';
    let asks = 0;
    const limited: PullsReader = { closedUnmerged: async () => { asks++; throw new RateLimited(120, undefined); }, openFiles: async () => new Set() };
    const w3 = world({ pulls: limited, now: () => clock });
    await w3.rc.tick();
    expect(w3.state()?.pullsAfter).toBe('2026-12-06T10:02:00Z');
    expect(w3.state()?.alarms).toEqual({});
    await w3.rc.tick();
    expect(asks).toBe(1);
    clock = '2026-12-06T10:03:00Z';
    await w3.rc.tick();
    expect(asks).toBe(2);
  });
  /** Where a pull request's branch is, as GitHub answers it: a repository by name; null, a fork that is gone. `koine`: koine's name there. */
  const from = (repo: string | null, koine = 'casxi-lab/koine') => ({ head: { repo: repo === null ? null : { full_name: repo } }, base: { repo: { full_name: koine } } });
  const OURS = from('casxi-lab/koine');
  it('the GitHub reader keeps closed pull requests without a merge at or after the last close handled, with their files, oldest first; a rate limit is RateLimited', async () => {
    const pages: Record<string, unknown> = {
      '/repos/casxi-lab/koine/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=1': [
        { number: 3, closed_at: '2026-12-06T10:00:00Z', merged_at: null, updated_at: '2026-12-06T10:00:00Z', ...OURS },
        { number: 2, closed_at: '2026-12-06T09:00:00Z', merged_at: '2026-12-06T09:00:00Z', updated_at: '2026-12-06T09:00:00Z', ...OURS },
        { number: 1, closed_at: '2026-12-06T08:00:00Z', merged_at: null, updated_at: '2026-12-06T08:00:00Z', ...OURS },
      ],
      '/repos/casxi-lab/koine/pulls/3/files?per_page=100&page=1': [{ filename: START }],
      '/repos/casxi-lab/koine/pulls/1/files?per_page=100&page=1': [{ filename: B1 }],
    };
    const seen: string[] = [];
    const f = (async (url: string, init: RequestInit) => {
      const u = new URL(url);
      seen.push((init.headers as Record<string, string>).authorization);
      const body = pages[u.pathname + u.search];
      return { ok: body !== undefined, status: body === undefined ? 404 : 200, headers: new Headers(), json: async () => body };
    }) as unknown as typeof fetch;
    const r = githubPulls({ repo: 'casxi-lab/koine', token: 'tok', fetch: f });
    expect(await r.closedUnmerged('2026-12-06T07:00:00Z')).toEqual([
      { number: 1, closedAt: '2026-12-06T08:00:00Z', files: [B1] }, { number: 3, closedAt: '2026-12-06T10:00:00Z', files: [START] },
    ]);
    expect((await r.closedUnmerged('2026-12-06T08:00:00Z')).map(p => p.number)).toEqual([1, 3]);
    expect((await r.closedUnmerged('2026-12-06T08:00:01Z')).map(p => p.number)).toEqual([3]);
    expect(seen.every(h => h === 'Bearer tok')).toBe(true);
    const limited = (status: number, headers: Record<string, string>) =>
      githubPulls({ repo: 'casxi-lab/koine', token: 'tok', fetch: (async () => ({ ok: false, status, headers: new Headers(headers), json: async () => ({}) })) as unknown as typeof fetch });
    const e1 = await limited(429, { 'retry-after': '30' }).closedUnmerged(undefined).catch(e => e);
    expect(e1).toBeInstanceOf(RateLimited);
    expect((e1 as RateLimited).until('2026-12-06T10:00:00Z')).toBe('2026-12-06T10:00:30Z');
    const e2 = await limited(403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Date.parse('2026-12-06T11:00:00Z') / 1000) }).closedUnmerged(undefined).catch(e => e);
    expect((e2 as RateLimited).until('2026-12-06T10:00:00Z')).toBe('2026-12-06T11:00:00Z');
    await expect(limited(403, {}).closedUnmerged(undefined)).rejects.toThrow('GitHub /repos/casxi-lab/koine/pulls: 403');
  });
  it('the GitHub reader pages: a full page of 100 asks for the next, up to a page that reaches before the last close; a pull request\'s files page too (no 7)', async () => {
    const at = (m: number) => `2026-12-06T${String(9 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00Z`;
    const list = '/repos/casxi-lab/koine/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=';
    const files = '/repos/casxi-lab/koine/pulls/150/files?per_page=100&page=';
    const many = Array.from({ length: 100 }, (_, i) => `progress/history/koine/2026-12-06-f${i}.md`);
    const pages: Record<string, unknown> = {
      // page 1: 100 pull requests, newest first, merged or from a fork (DD-520: left out, the page still a full one);
      // page 2: one closed without a merge, then one before the last close
      [`${list}1`]: Array.from({ length: 100 }, (_, i) => ({ number: 300 - i, closed_at: at(200 - i), merged_at: i % 2 ? null : at(200 - i), updated_at: at(200 - i), ...(i % 2 ? from('someone/koine') : OURS) })),
      [`${list}2`]: [{ number: 150, closed_at: at(50), merged_at: null, updated_at: at(50), ...OURS }, { number: 149, closed_at: '2026-12-06T07:00:00Z', merged_at: null, updated_at: '2026-12-06T07:00:00Z', ...OURS }],
      [`${files}1`]: many.map(filename => ({ filename })),
      [`${files}2`]: [{ filename: START }],
    };
    const asked: string[] = [];
    const f = (async (url: string) => {
      const u = new URL(url);
      asked.push(u.pathname + u.search);
      const body = pages[u.pathname + u.search];
      return { ok: body !== undefined, status: body === undefined ? 404 : 200, headers: new Headers(), json: async () => body };
    }) as unknown as typeof fetch;
    const r = githubPulls({ repo: 'casxi-lab/koine', token: 'tok', fetch: f });
    expect(await r.closedUnmerged(ROOT_TIME)).toEqual([{ number: 150, closedAt: at(50), files: [...many, START] }]);
    expect(asked).toEqual([`${list}1`, `${list}2`, `${files}1`, `${files}2`]);
  });
  /** GitHub's lists of closed and open pull requests, each changing START; `asked`: the ones whose files are asked for. */
  const github = (lists: { closed: unknown[]; open: unknown[] }) => {
    const asked: string[] = [];
    const f = (async (url: string) => {
      const u = new URL(url);
      const n = /\/pulls\/([0-9]+)\/files$/.exec(u.pathname)?.[1];
      if (n) asked.push(n);
      const body = n ? [{ filename: START }] : lists[u.searchParams.get('state') as keyof typeof lists];
      return { ok: true, status: 200, headers: new Headers(), json: async () => body };
    }) as unknown as typeof fetch;
    return { asked, pulls: githubPulls({ repo: 'casxi-lab/koine', token: 'tok', fetch: f }) };
  };
  const pull = (number: number, repo: string | null, closed: string | null, koine?: string) => ({ number, closed_at: closed, merged_at: null, updated_at: closed ?? '2026-12-06T09:00:00Z', ...from(repo, koine) });
  // The three cases of DD-520 are row 23 of progress/data/koine-0.4/a00-t00-inbound-cases.tsv (koine/0.4/A00/T00 D4).
  it('a pull request from a fork, or from one that is gone, closed without a merge rejects no pending claim; koine\'s own does; a fork\'s files are not asked for (DD-520)', LIMIT, async () => {
    const lists = { closed: [pull(971, null, '2026-12-06T09:31:00Z'), pull(970, 'someone/koine', '2026-12-06T09:30:00Z')], open: [] };
    const g = github(lists);
    const w = world({ pulls: g.pulls });
    w.propose(A, 'start', START, {}); // 09:01
    await w.rc.tick();
    expect(w.written().map(e => payload(e).reason)).toEqual([]);
    lists.closed.unshift(pull(974, 'casxi-lab/koine', '2026-12-06T09:32:00Z'));
    await w.rc.tick();
    expect(w.written().map(e => payload(e).reason)).toEqual(['the pull request koine#974 was closed without merging']);
    expect(g.asked).toEqual(['974']);
  });
  it('koine renamed, the agent\'s config not: its own pull requests count under the name GitHub gives now, a fork\'s under koine\'s old name does not (DD-520; review 1 M1)', async () => {
    const now = 'casxi-lab/koine-renamed';
    const g = github({
      closed: [pull(976, now, '2026-12-06T09:33:00Z', now), pull(970, 'someone/koine', '2026-12-06T09:30:00Z', now)],
      open: [pull(977, now, null, now), pull(972, 'casxi-lab/koine', null, now)],
    });
    expect((await g.pulls.closedUnmerged(ROOT_TIME)).map(p => p.number)).toEqual([976]);
    expect([...(await g.pulls.openFiles())]).toEqual([START]);
    expect(g.asked).toEqual(['976', '977']);
  });
  it('a pull request from a fork, or from one that is gone, left open keeps no claim from being rejected; koine\'s own does (DD-520)', LIMIT, async () => {
    const closed = [pull(974, 'casxi-lab/koine', '2026-12-06T09:32:00Z')];
    const forks = [pull(973, null, null), pull(972, 'someone/koine', null)];
    for (const [open, reasons, asked] of [
      [forks, ['the pull request koine#974 was closed without merging'], ['974']],
      [[...forks, pull(975, 'casxi-lab/koine', null)], [], ['974', '975']],
    ]) {
      const g = github({ closed, open });
      const w = world({ pulls: g.pulls });
      w.propose(A, 'start', START, {});
      await w.rc.tick();
      expect(w.written().map(e => payload(e).reason)).toEqual(reasons);
      expect(g.asked).toEqual(asked);
    }
  });
});

describe('old records and the backfill (no 8, DD-208; OD-D279 question 2)', () => {
  it('a record dated before the effective day: a backfilled head gives only its new checks; adding the kind and task infers no start', LIMIT, async () => {
    const w = world({ effectiveDay: '2026-12-08' });
    const old = 'progress/history/koine/2026-11-20-a05-t00-batch1.md';
    w.m.merge({ [old]: '# 批次记录\n\n本批勾选：D1\n' }); // no head: nothing to claim
    await w.rc.tick();
    expect(w.brief()).toEqual([]);
    const c = w.m.merge({ [old]: rec({ kind: 'batch', date: '2026-11-20', task: A, batch: 1, criteria_checked: ['D1'] }, '# 批次记录\n\n本批勾选：D1\n') });
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.confirm', A, 'checked'], ['record.merged', old, null]]);
    expect(payload(w.written()[0]).commit).toBe(c);
    expect(isOld(old, undefined)).toBe(true); // before the day is written, every record is old
  });
  it('an old start record whose head is backfilled infers no start; a record dated on or after the day is reconciled in full', () => {
    const before = {};
    const now = { kind: 'start', date: '2026-11-20', task: A, baseline: ['koine@1234567'] };
    expect(readRecord(spec, 'progress/history/koine/2026-11-20-a05-t00-start.md', now, before, true).claims).toEqual([]);
    const after = readRecord(spec, 'progress/history/koine/2026-12-09-a05-t00-close.md', { kind: 'close', task: A, batch: 2, closes: true, result: 'PASS' }, { kind: 'close', task: A, batch: 2, closes: true, result: 'FAILED' }, false);
    expect(after.claims).toEqual([{ subject: A, claim: 'close', values: { result: 'PASS' } }]);
    expect(readRecord(spec, 'progress/history/koine/2026-12-01-x.md', { kind: 'close', task: A, closes: true, result: 'PASS' }, { kind: 'close', task: A, closes: true, result: 'FAILED' }, true).claims).toEqual([]);
  });
});

describe('the import\'s range (no 9)', () => {
  it('nothing is written for a project without a row in the effectivity table, nor for a task of another stage', LIMIT, async () => {
    const w = world({ effectivity: { koine: '影子' } });
    w.m.merge({
      [KSTART]: startRec(K),
      'progress/history/koine/2026-11-20-a05-t00-start.md': startRec('koine/0.2/A05/T00'),
    });
    await w.rc.tick();
    // the koine record is merged, but its task is of 0.2, not the current stage
    expect(w.brief()).toEqual([['record.merged', 'progress/history/koine/2026-11-20-a05-t00-start.md', null]]);
  });
});

describe('the effectivity table of the commit reconciled (review 1 H1)', () => {
  it('R1: a new stage merged later changes nothing for the commits before it: the self-check finds no difference; a commit after it reads the new stage', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    expect(w.brief()[0]).toEqual(['claim.confirm', A, 'start']);
    w.table({ koine: '影子', krepi: '影子' }, { koine: '0.4', krepi: '0.1' }); // a later instantiation of koine 0.4
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    await w.rc.tick();
    // A is of 0.3, the table on that merge's first parent gives 0.4: only the record is merged
    expect(w.brief().slice(2)).toEqual([['record.merged', B1, null]]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
    expect(w.state()?.alarms['self-check']).toBeUndefined();
  });
  it('R2: a record merged before the cutover and reconciled after it is replayed without the guards, in shadow; one merged with the cutover too; one after it is judged (ledger)', LIMIT, async () => {
    const w = world({ effectivity: { koine: '影子' }, complete: [], slots: [] });
    w.m.merge({ [START]: startRec(A) }); // merged while koine is 影子
    // the cutover pull request, which also merges a record: its first parent still reads 影子
    w.m.merge({ 'docs/governance/tracking.md': tracking({ koine: '台账' }, STAGES), 'progress/history/koine/2026-12-04-a05-t01-start.md': startRec(B) });
    w.m.merge({ 'progress/history/koine/2026-12-06-a05-t02-start.md': startRec('koine/0.3/A05/T02') });
    await w.rc.tick(); // the agent's own main reads 台账 already
    const starts = w.written().filter(e => payload(e).claim === 'start').map(e => [e.type, e.subject, e.mode]);
    expect(starts).toEqual([
      ['claim.confirm', A, 'shadow'], ['claim.confirm', B, 'shadow'], ['claim.reject', 'koine/0.3/A05/T02', 'ledger'],
    ]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('R4: a project imported after a commit: its earlier records stay out of range, also for the self-check; its records after the import are reconciled', LIMIT, async () => {
    const w = world({ effectivity: { koine: '影子' } });
    w.m.merge({ [KSTART]: startRec(K) });
    await w.rc.tick();
    expect(w.written()).toEqual([]);
    w.table({ koine: '影子', krepi: '影子' }); // krepi's import adds its row
    w.m.merge({ 'progress/history/krepi/2026-12-06-f03-t05-batch1.md': batchRec(K, 1, { criteria_checked: ['D1'] }) });
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.confirm', K, 'checked'], ['record.merged', 'progress/history/krepi/2026-12-06-f03-t05-batch1.md', null]]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('the table reader: no first parent or no table section, no rows; a table that does not read stops the round with an alarm', LIMIT, async () => {
    const m = new Main(undefined);
    const g = new CliGit(m.clone);
    const c1 = m.merge({ [START]: startRec(A) }); // no tracking.md on its first parent
    const c2 = m.table({ koine: '台账' });
    const c3 = m.merge({ [B1]: batchRec(A, 1, {}) });
    execFileSync('git', ['-C', m.clone, 'fetch', '-q', 'origin'], { env: GIT_ENV });
    const r = new TableReader(g);
    expect((await r.at(c1)).effectivity('koine')).toBeUndefined();
    expect((await r.at(c2)).effectivity('koine')).toBeUndefined();
    expect([(await r.at(c3)).effectivity('koine'), (await r.at(c3)).stage('koine')]).toEqual(['台账', '0.3']);
    const w = world();
    w.m.merge({ 'docs/governance/tracking.md': tracking({ koine: '影子' }, STAGES).replace('影子', '切换中') });
    w.m.merge({ [START]: startRec(A) });
    expect((await w.rc.tick()).stopped).toBe('effectivity');
    expect(w.state()?.alarms.main).toMatchObject({ code: 'effectivity' });
  });
});

describe('plan changes (no 10, 11, 29; review 1 L1)', () => {
  const pc = 'progress/history/koine/2026-12-06-a05-t00-plan-change.md';
  it('the pending claims of a task the plan cancels are rejected; the plan view not knowing holds the commit, with an alarm', LIMIT, async () => {
    const w = world({ cancelled: [B] });
    w.propose(B, 'start', 'progress/history/koine/2026-12-04-a05-t01-start.md', {});
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', tasks: [B] }, '负责人 OD-D282 定。') });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: B, payload: { reason: `${B} is cancelled by ${pc}` } });
    const u = world({ planUnknown: true });
    const before = u.since;
    u.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', tasks: [B] }) });
    const r = await u.rc.tick();
    expect(r.stopped).toBe('plan-unknown');
    expect(u.written()).toEqual([]);
    expect(u.rc.reconciledThrough()).toBe(before);
    expect(u.state()?.alarms.main?.code).toBe('plan-unknown');
  });
  it('criteria_reopened: the reconciler confirms the record for each task it names, and the criteria are unchecked until a later record checks them again', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] }) });
    await w.rc.tick();
    const reopen = w.written().find(e => payload(e).claim === 'merged');
    expect(reopen).toMatchObject({ type: 'claim.confirm', subject: A, payload: { record: pc, values: { criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] } } });
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1']);
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
  });
  it('R8: a plan change reopening D2 and the batch that checks D2 again, in one merge: the reopen comes first and D2 stays checked', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] }), [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('after_batch is read: a criterion a later batch checked again in an earlier merge is not reopened; the others are', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2', 'D3'] }) });
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) }); // batch 2 merges before the plan change
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2', 'D3'] }] }) });
    await w.rc.tick();
    const reopen = w.written().find(e => payload(e).claim === 'merged');
    expect(payload(reopen!).values).toEqual({ criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D3'] }] });
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
  });
  it('V5 (N2): after_batch is compared with the highest batch that checked a criterion, not the last merged', LIMIT, async () => {
    const w = world();
    const B3 = 'progress/history/koine/2026-12-06-a05-t00-batch3.md';
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    w.m.merge({ [B3]: batchRec(A, 3, { criteria_checked: ['D2'] }) });
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) }); // batch 2's record merges after batch 3's
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 2, criteria: ['D2'] }] }) });
    await w.rc.tick();
    expect(w.state()?.checkedBy[A]).toEqual({ D1: 1, D2: 3 });
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
    expect(w.written().some(e => payload(e).claim === 'merged')).toBe(false);
  });
});

describe('the guards when the record merges (no 13, 14, 34; review 1 H2)', () => {
  it('after the cutover: a start whose dependencies are not COMPLETE is rejected, pending or not; the self-check then finds no difference', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, complete: [] });
    w.propose(A, 'start', START, {}, 'ledger');
    w.m.merge({ [START]: startRec(A), 'progress/history/koine/2026-12-04-a05-t01-start.md': startRec(B) });
    await w.rc.tick();
    expect(w.brief()).toEqual([
      ['claim.reject', A, 'start'], ['record.merged', START, null],
      ['claim.reject', B, 'start'], ['record.merged', 'progress/history/koine/2026-12-04-a05-t01-start.md', null],
    ]);
    expect((w.written()[0].payload as Record<string, string>).reason).toMatch(/^dependencies-incomplete/);
    expect(w.projection().groups.main.tasks[A].start).toBe('none');
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('the plan view not knowing holds the commit; before the cutover the guards are not applied (records replayed as they are)', LIMIT, async () => {
    const held = world({ effectivity: { koine: '台账' }, planUnknown: true });
    held.m.merge({ [START]: startRec(A) });
    expect((await held.rc.tick()).stopped).toBe('plan-unknown');
    const shadow = world({ effectivity: { koine: '影子' }, complete: [], slots: [] });
    shadow.m.merge({ [START]: startRec(A) });
    await shadow.rc.tick();
    expect(shadow.brief()).toEqual([['claim.confirm', A, 'start'], ['record.merged', START, null]]);
  });
  const DEP = 'koine/0.3/A04/T00';
  /** A plan view on the ledger's state: A's dependency DEP is COMPLETE once the ledger holds it closed. */
  const depPlan = (calls?: [string, number][]) => (commit: string, state: Projection): ReconcilePlan => {
    calls?.push([commit, state.seq]);
    const t = state.groups.main.tasks;
    return {
      ...samplePlan({ slots: [A, B] }), criteria: () => undefined, cancelled: () => false,
      dependenciesComplete: task => (task === A ? Object.hasOwn(t, DEP) && t[DEP].closed : true),
    };
  };
  it('the start\'s dependency becomes COMPLETE after the start merged: the rejection stands, and the self-check finds no difference', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, planAt: depPlan() });
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    expect(w.brief()[0]).toEqual(['claim.reject', A, 'start']);
    // DEP closes later in the ledger
    w.server.inject({
      id: 'session-dep-close', type: 'claim.confirm', project: 'koine', subject: DEP, expect: 0, mode: 'ledger', source: 'reconciler', actor: RECONCILER_ACTOR,
      at: '2026-12-06T11:00:00Z', payload: { claim: 'close', record: 'progress/history/koine/2026-12-06-a04-t00-close.md', values: { result: 'PASS' }, commit: 'f'.repeat(40) }, sig: `${'A'.repeat(86)}==`,
    });
    await w.agent.refresh();
    expect(replay(spec, w.store.mirror()).groups.main.tasks[DEP].closed).toBe(true);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('R3: a finding reassigned after its disposition merged: the confirmation stands, and the self-check finds no difference', LIMIT, async () => {
    let transfer = Number.POSITIVE_INFINITY;
    const findingsAt = (state: Projection): FindingView => ({ assignees: f => (f === 'DD-204' ? (state.seq >= transfer ? [B] : [A]) : undefined) });
    const w = world({ effectivity: { koine: '台账' }, findingsAt });
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-204'] }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.confirm', subject: 'DD-204' });
    transfer = w.server.inject({
      id: 'session-transfer', type: 'finding.transfer', project: 'koine', subject: 'DD-204', expect: 0, mode: 'ledger', source: 'session', actor: ACTOR,
      at: '2026-12-06T11:00:00Z', payload: { to: [B] }, sig: `${'A'.repeat(86)}==`,
    }).seq;
    await w.agent.refresh();
    expect(w.store.mirror().some(e => e.seq === transfer)).toBe(true);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('the plan view is asked at each commit on the ledger as it was before that commit\'s events', LIMIT, async () => {
    const calls: [string, number][] = [];
    const w = world({ effectivity: { koine: '台账' }, planAt: depPlan(calls) });
    const c1 = w.m.merge({ [START]: startRec(A) });
    const c2 = w.m.merge({ 'progress/history/koine/2026-12-04-a05-t01-start.md': startRec(B) });
    await w.rc.tick();
    expect(calls).toEqual([[c1, 0], [c2, 2]]);
  });
});

describe('a start proposed again on a record main holds (rejected when its record merged; DD-498)', () => {
  const START_B = 'progress/history/koine/2026-12-04-a05-t01-start.md';
  const AGAIN = 'progress/history/koine/2026-12-06-a05-t00-restart-start.md';
  const SINGLE = 'progress/history/koine/2026-12-05-a05-t00-single.md';
  const DEP = 'koine/0.3/A04/T00';
  type Tasks = Projection['groups']['main']['tasks'];
  const of = (t: Tasks, id: string) => (Object.hasOwn(t, id) ? t[id] : undefined);
  /** A plan view on the ledger's state, as the agent's is: a task holds a slot once the ledger assigns it one; `more` says the rest. */
  const slotPlan = (more: (t: Tasks) => Partial<ReconcilePlan> = () => ({})) => (_commit: string, state: Projection): ReconcilePlan => {
    const t = state.groups.main.tasks;
    return { ...samplePlan(), dependenciesComplete: () => true, inActiveSlot: id => of(t, id)?.slot === 'assign', criteria: () => ['D1', 'D2'], cancelled: () => false, ...more(t) };
  };
  /** Every start waits for DEP. */
  const depPlan = slotPlan(t => ({ dependenciesComplete: () => of(t, DEP)?.closed === true }));
  type World = ReturnType<typeof world>;
  let n = 0;
  /** Another writer's event of the main group, in the server (the agent reads it at its next request). */
  const inject = (w: World, type: string, subject: string, body: Record<string, unknown>, source = 'session') => w.server.inject({
    id: `other-${String(++n).padStart(6, '0')}`, type, project: 'koine', subject, expect: 0, mode: 'ledger', source, actor: source === 'session' ? ACTOR : RECONCILER_ACTOR,
    at: '2026-12-06T11:00:00Z', payload: body, sig: `${'A'.repeat(86)}==`,
  });
  const put = async (w: World, ...e: [string, string, Record<string, unknown>, string?]) => {
    inject(w, ...e);
    await w.agent.refresh();
  };
  const slot = (w: World, to: 'assign' | 'release', task = A) => put(w, `slot.${to}`, task, { decision: 'OD-D01' });
  const again = (w: World, record = START, task = A) => put(w, 'claim.propose', task, { claim: 'start', record, values: {} });
  const closeDep = (w: World, task = DEP) => put(w, 'claim.confirm', task, { claim: 'close', record: 'progress/history/koine/2026-12-06-x-close.md', values: { result: 'PASS' }, commit: 'f'.repeat(40) }, 'importer');
  /** koine in 台账, A's start proposed, its record merged while the guard refuses it. */
  const rejected = async (o: WorldOptions = {}) => {
    const w = world({ effectivity: { koine: '台账' }, planAt: slotPlan(), ...o });
    w.propose(A, 'start', START, {}, 'ledger');
    const merge = w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.reject', A, 'start'], ['record.merged', START, null]]);
    return { w, merge };
  };
  const started = (w: World, task = A) => w.projection().groups.main.tasks[task].start;
  /** The reconciler's events after the first `k`. */
  const since = (w: World, k: number) => w.brief().slice(k);

  it('back in its slot and proposed again, it is confirmed at the next round, main unmoved, with the merge of its record; once, after a restart and a lost state too; no commit is computed otherwise', LIMIT, async () => {
    const asked: string[] = [];
    const { w, merge } = await rejected({ planAt: (c, state) => (asked.push(c), slotPlan()(c, state)) });
    const head = w.m.merge({ 'docs/x.md': '# not a record\n' });
    await slot(w, 'assign');
    await w.rc.tick();
    expect(w.written()).toHaveLength(2); // not proposed again: the rejection stands
    await again(w);
    await w.rc.tick();
    expect(since(w, 2)).toEqual([['claim.confirm', A, 'start']]);
    const e = w.written()[2];
    expect([e.payload, e.mode]).toEqual([{ claim: 'start', record: START, values: {}, commit: merge }, 'ledger']);
    expect(String(e.id)).toMatch(/^rc-start-[0-9a-f]{16}$/); // named after no commit
    expect(verifyEvent(w.publicKey, e as unknown as Record<string, unknown>)).toBe(true);
    expect(started(w)).toBe('effective');
    expect(asked.at(-1)).toBe(head); // judged on the plan at the last commit reconciled, not at the merge
    // the periodic review re-reads it at that commit (review.ts, row 61)
    expect(notCarried(spec, START, A, payload(e), readHead(git(w.m.work, 'show', `${merge}:${START}`)))).toBeUndefined();
    await w.rc.tick();
    await new Reconciler(w.deps).tick(); // the agent restarted
    expect(w.written()).toHaveLength(3);
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    await w.rc.tick();
    expect(since(w, 3)).toEqual([['claim.confirm', A, 'checked'], ['record.merged', B1, null]]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
    const l = lost(w);
    await l.rc.tick();
    expect(w.written()).toHaveLength(5);
    expect(l.state()).toMatchObject({ through: w.m.head(), held: w.state()!.held, checkedBy: w.state()!.checkedBy });
    expect((await l.rc.selfCheck()).problems).toEqual([]);
  });

  it('two of them for one slot: the one proposed first takes it, and the other, judged on the ledger that leaves, waits for the next', LIMIT, async () => {
    // One slot, held by a started task that is not closed.
    const oneSlot = slotPlan(t => ({ dependenciesComplete: () => of(t, DEP)?.closed === true, inActiveSlot: id => Object.keys(t).every(x => x === id || t[x].start !== 'effective' || t[x].closed) }));
    const w = world({ effectivity: { koine: '台账' }, planAt: oneSlot });
    w.m.merge({ [START]: startRec(A), [START_B]: startRec(B) });
    await w.rc.tick();
    expect(w.brief().filter(x => x[0] === 'claim.reject')).toEqual([['claim.reject', A, 'start'], ['claim.reject', B, 'start']]);
    await closeDep(w);
    await again(w, START_B, B);
    await again(w);
    await w.rc.tick();
    expect(since(w, 4)).toEqual([['claim.confirm', B, 'start']]);
    await w.rc.tick();
    expect([started(w), w.written().length]).toEqual(['pending', 5]);
    await closeDep(w, B);
    await w.rc.tick();
    expect(since(w, 5)).toEqual([['claim.confirm', A, 'start']]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });

  it('what a session writes while the records are read counts: released from its slot meanwhile, it stays pending', LIMIT, async () => {
    let meanwhile: (() => void) | undefined;
    const { w } = await rejected({
      git: g => ({
        remoteMain: () => g.remoteMain(), fetch: () => g.fetch(), head: () => g.head(), firstParents: (a, b) => g.firstParents(a, b), changes: c => g.changes(c),
        show: (c, p) => { if (p === START) { meanwhile?.(); meanwhile = undefined; } return g.show(c, p); }, parent: c => g.parent(c),
        isAncestor: (a, b) => g.isAncestor(a, b), commitTime: c => g.commitTime(c), has: c => g.has(c),
      }),
    });
    await slot(w, 'assign');
    await again(w);
    let wrote = false;
    meanwhile = () => { wrote = true; inject(w, 'slot.release', A, { decision: 'OD-D01' }); };
    await w.rc.tick();
    expect([wrote, w.written().length, started(w)]).toEqual([true, 2, 'pending']);
    await slot(w, 'assign');
    await w.rc.tick();
    expect(since(w, 2)).toEqual([['claim.confirm', A, 'start']]);
  });

  it('the agent busy (stored and not read back, or waiting in its queue): written once, whichever round finds it', LIMIT, async () => {
    for (const stored of [true, false]) {
      const { w } = await rejected();
      await slot(w, 'assign');
      await again(w);
      const post = w.server.post.bind(w.server);
      let first = true;
      w.server.post = async events => {
        if (!first) return post(events);
        first = false;
        if (!stored) throw new Unreachable('the ledger server does not answer');
        const a = await post(events);
        w.server.online = false; // the link drops before the reading back
        return a;
      };
      await w.rc.tick();
      await w.rc.tick();
      expect([first, w.store.project('koine').queue.length, w.rc.status()?.alarms]).toEqual([false, stored ? 0 : 1, {}]);
      w.server.online = true;
      await w.agent.refresh();
      await w.rc.tick();
      await w.rc.tick();
      expect(since(w, 2)).toEqual([['claim.confirm', A, 'start']]);
      expect([started(w), w.rc.status()?.alarms, w.store.project('koine').rejections]).toEqual(['effective', {}, []]);
    }
  });

  it('refused again it stays pending without an event; a section appended to its record rejects it with that commit, as ever; proposed once more it is confirmed with the first merge', LIMIT, async () => {
    const { w, merge } = await rejected();
    await again(w);
    await w.rc.tick();
    expect([w.written().length, started(w), w.rc.status()?.alarms]).toEqual([2, 'pending', {}]);
    w.m.merge({ [START]: `${startRec(A)}\n## 追加的一节\n` });
    await w.rc.tick();
    expect(since(w, 2)).toEqual([['claim.reject', A, 'start'], ['record.merged', START, null]]);
    expect(payload(w.written()[2]).reason).toBe('the merged record does not carry it');
    await again(w);
    await slot(w, 'assign');
    await w.rc.tick();
    expect(since(w, 4)).toEqual([['claim.confirm', A, 'start']]);
    expect(payload(w.written()[4]).commit).toBe(merge);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });

  it('a plan view that does not know, or its project rolled back (that commit the last reconciled), leaves it pending', LIMIT, async () => {
    let known = false;
    const { w } = await rejected({ planAt: (c, state) => ({ ...slotPlan()(c, state), ...(known || state.seq < 4 ? {} : { inActiveSlot: () => undefined }) }) });
    await slot(w, 'assign');
    await again(w);
    await w.rc.tick();
    expect([w.written().length, w.rc.status()?.alarms]).toEqual([2, {}]);
    known = true;
    w.table({ koine: '已回退' });
    await w.rc.tick();
    expect([w.rc.reconciledThrough(), w.written().length, started(w)]).toEqual([w.m.head(), 2, 'pending']);
    w.table({ koine: '台账' });
    await w.rc.tick();
    expect(since(w, 2)).toEqual([['claim.confirm', A, 'start']]);
  });

  it('a read of git that fails there is the alarm `starts`: nothing written, judged again at the next round, which clears it', LIMIT, async () => {
    let fail = false;
    const { w } = await rejected({
      git: g => ({
        remoteMain: () => g.remoteMain(), fetch: () => g.fetch(), head: () => g.head(), firstParents: (a, b) => g.firstParents(a, b), changes: c => g.changes(c),
        show: (c, p) => (fail && p === START ? Promise.reject(new Error('git show: broken')) : g.show(c, p)), parent: c => g.parent(c),
        isAncestor: (a, b) => g.isAncestor(a, b), commitTime: c => g.commitTime(c), has: c => g.has(c),
      }),
    });
    await slot(w, 'assign');
    await again(w);
    fail = true;
    expect((await w.rc.tick()).stopped).toBeUndefined();
    expect(w.written()).toHaveLength(2);
    expect(w.rc.status()?.alarms).toMatchObject({ starts: { code: 'git', reason: expect.stringContaining('git show: broken') } });
    fail = false;
    await w.rc.tick();
    expect(since(w, 2)).toEqual([['claim.confirm', A, 'start']]);
    expect(w.rc.status()?.alarms).toEqual({});
  });

  it('one the server refuses is the alarm `starts`, and those after it are judged in the same round', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, planAt: slotPlan() });
    w.m.merge({ [START]: startRec(A), [START_B]: startRec(B) });
    await w.rc.tick();
    const k = w.written().length;
    for (const [record, task] of [[START, A], [START_B, B]]) {
      await slot(w, 'assign', task);
      await again(w, record, task);
    }
    const post = w.server.post.bind(w.server);
    w.server.post = async events => (events.some(e => e.subject === A)
      ? { status: 400, results: [{ index: 0, status: 400, error: 'refused' }], seq: w.server.events.length, hash: String(w.server.events.at(-1)!.hash) }
      : post(events));
    await w.rc.tick();
    expect(since(w, k)).toEqual([['claim.confirm', B, 'start']]);
    expect(w.rc.status()?.alarms).toMatchObject({ starts: { reason: expect.stringContaining(`the start of ${A} proposed again on ${START}`) } });
    w.server.post = post;
    await w.rc.tick();
    expect(since(w, k + 1)).toEqual([['claim.confirm', A, 'start']]);
    expect(w.rc.status()?.alarms).toEqual({});
  });

  it('a single record\'s, and that of a start record converted from one, on the acceptance dependencies only, as when it merged (ADR-0083 decision 5)', LIMIT, async () => {
    const single = rec({ kind: 'single', date: '2026-12-05', task: A, baseline: ['koine@3191947d'], batch: 1, criteria_checked: ['D1'], closes: true, result: 'PASS' });
    for (const [record, text] of [[SINGLE, single], [START, startRec(A)]]) {
      const w = world({ effectivity: { koine: '台账' }, planAt: depPlan, effectiveDay: '2026-12-01' });
      w.propose(A, 'start', SINGLE, {}, 'ledger');
      w.m.merge({ [record]: text });
      await w.rc.tick();
      expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: A, payload: { claim: 'start', record: SINGLE, reason: expect.stringMatching(/^dependencies-incomplete/) } });
      const k = w.written().length;
      await again(w, record);
      await w.rc.tick();
      expect(w.written()).toHaveLength(k);
      await closeDep(w);
      await w.rc.tick();
      expect(since(w, k)).toEqual([['claim.confirm', A, 'start']]); // A holds no slot
      expect(payload(w.written()[k]).record).toBe(record);
    }
  });

  it('as before: a draft single record\'s start, a start on a record that does not claim it, and a second start record of the task (koine#1586) after the first was rejected', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, planAt: slotPlan() });
    await slot(w, 'assign');
    w.m.merge({ [B1]: batchRec(A, 1, {}), [START_B]: startRec(B) });
    await w.rc.tick();
    const k = w.written().length;
    for (const record of [SINGLE, B1, START_B]) await again(w, record);
    await w.rc.tick();
    expect([w.written().length, w.rc.status()?.alarms]).toEqual([k, {}]);
    // the first record's start rejected, and proposed again or not; the second record, merged once A holds a slot, starts it, once
    for (const pending of [true, false]) {
      const { w: x, merge } = await rejected();
      if (pending) await again(x);
      await again(x, AGAIN);
      await x.rc.tick();
      expect(x.written()).toHaveLength(2);
      await slot(x, 'assign');
      const c = x.m.merge({ [AGAIN]: startRec(A, { date: '2026-12-06' }) });
      await x.rc.tick();
      await x.rc.tick();
      // The first record's, left pending, is judged too: the task is started already, and no claim stays pending on it.
      expect(since(x, 2)).toEqual([['claim.confirm', A, 'start'], ['record.merged', AGAIN, null], ...(pending ? [['claim.confirm', A, 'start']] : [])]);
      expect(payload(x.written()[2])).toMatchObject({ record: AGAIN, commit: c });
      if (pending) expect(payload(x.written()[4])).toMatchObject({ record: START, commit: merge });
      expect([started(x), [...pendingClaims(x.server.events).values()], x.rc.status()?.alarms]).toEqual(['effective', [], {}]);
      expect((await x.rc.selfCheck()).problems).toEqual([]);
    }
  });
});

describe('the hourly self-check and the replay (no 14, 15; review 1 L8)', () => {
  it('computes each commit\'s events again from main and finds none different; a changed event is a difference, an alarm and in the status', LIMIT, async () => {
    const w = world({ criteria: { [A]: ['D1', 'D2'] } });
    w.propose(A, 'checked', B1, { criteria_checked: ['D1'] });
    w.m.merge({ [START]: startRec(A, { denominators: { D2: 4 } }) });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'], criteria_progress: { D2: '1/9' } }) });
    w.m.merge({ 'progress/history/koine/2026-12-06-a05-t00-close.md': rec({ kind: 'close', date: '2026-12-06', task: A, batch: 2, closes: true, result: 'PASS', criteria_checked: ['D2'] }) });
    await w.rc.tick();
    expect((await w.rc.selfCheck()).problems).toEqual([]);
    expect(w.state()?.check).toMatchObject({ ok: true });
    // the same check from the outside, as the import and the review run it
    const again = await recompute({
      spec, git: new CliGit(w.m.clone), events: w.server.events, planAt: () => w.plan, findingsAt: () => ({ assignees: () => undefined }),
      effectiveDay: undefined, start: w.since, through: w.rc.reconciledThrough() as string, base: w.state()?.base,
    });
    expect(again).toEqual([]);
    // an event changed in the ledger (a forged value) is found
    const events = w.store.mirror().map(e => ({ ...e }));
    const i = events.findIndex(e => e.source === 'reconciler' && payload(e).claim === 'progress');
    events[i] = { ...events[i], payload: { ...payload(events[i]), values: { criteria_progress: { D2: '4/4' } } } };
    w.tamper(events);
    const r = await w.rc.selfCheck();
    expect(r.problems).toHaveLength(1);
    expect(r.problems[0]).toMatch(/event 2: the ledger holds .*4\/4.*main gives .*1\/4/);
    expect(w.state()?.alarms['self-check']).toMatchObject({ code: 'self-check' });
    expect(w.rc.status()).toMatchObject({ check: { ok: false }, alarms: { 'self-check': { code: 'self-check' } } });
    w.tamper(undefined);
    expect((await w.rc.selfCheck()).ok).toBe(true);
    expect(w.state()?.alarms['self-check']).toBeUndefined();
    // every hour: the agent's timer takes this interval (ledger/agent/main.ts)
    expect(SELF_CHECK_MS).toBe(3_600_000);
  });
  it('a self-check asked for while one is computed is that one, and the next one computes again; its plans are its own (koine/0.4/A00/T00 D6)', LIMIT, async () => {
    let walks = 0;
    const w = world({
      git: g => {
        const walk = g.firstParents.bind(g);
        g.firstParents = (a, b) => (walks++, walk(a, b));
        return g;
      },
    });
    const read: string[] = [];
    const { planAt } = w.deps;
    const rc = new Reconciler({ ...w.deps, planReady: async () => read.push('round'), check: { planAt, planReady: async () => read.push('check') } });
    w.m.merge({ [START]: startRec() });
    await rc.tick();
    expect(read).toEqual(['round']);
    walks = 0;
    const first = rc.selfCheck();
    expect(rc.selfCheck()).toBe(first);
    expect(await first).toEqual({ ok: true, problems: [] });
    expect([walks, read]).toEqual([1, ['round', 'check']]);
    await rc.selfCheck();
    expect(walks).toBe(2);
  });
  it('commits reconciled before a project\'s cutover are computed again without the new guards (the table on their first parents)', LIMIT, async () => {
    const w = world({ effectivity: { koine: '影子' }, complete: [], slots: [] });
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    expect(w.brief()[0]).toEqual(['claim.confirm', A, 'start']);
    w.table({ koine: '台账' }); // the cutover
    await w.rc.tick();
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('the replay of a range serves the import: readMerge and decideMerge from an empty ledger give the claims of every record', LIMIT, async () => {
    const m = new Main({ koine: '影子' });
    const since = m.head();
    m.merge({ [START]: startRec(A) });
    const c = m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const g = new CliGit(m.clone);
    execFileSync('git', ['-C', m.clone, 'fetch', '-q', 'origin'], { env: GIT_ENV });
    const plan: ReconcilePlan = { ...samplePlan(), criteria: () => undefined, cancelled: () => false };
    const tables = new TableReader(g);
    let carry = emptyCarry();
    const all: string[] = [];
    for (const commit of await g.firstParents(since, c)) {
      const state = replay(spec, []);
      const d = decideMerge({ spec, pending: new Map(), state, table: await tables.at(commit), plan, findings: { assignees: () => undefined } }, await readMerge(spec, g, commit, undefined), carry);
      if (d.kind !== 'write') throw new Error('held');
      carry = d.carry;
      all.push(...d.drafts.map(x => `${x.type} ${x.subject}`));
    }
    expect(all).toEqual([`claim.confirm ${A}`, `record.merged ${START}`, `claim.confirm ${A}`, `record.merged ${B1}`]);
    // without a table nothing is in range
    const none = decideMerge({ spec, pending: new Map(), state: replay(spec, []), table: NO_TABLE, plan, findings: { assignees: () => undefined } }, await readMerge(spec, g, c, undefined), emptyCarry());
    expect(none).toMatchObject({ kind: 'write', drafts: [] });
  });
});

describe('the state: HEAD.json, the prime, a lost state, the ids and the alarms (no 16; review 1 M1, M3, L2, L3, L5; verification 1 N1)', () => {
  it('reconciled_through is 0 before the reconciler starts, and for an export the last commit whose events it holds (L3)', LIMIT, async () => {
    const w = world();
    expect(w.rc.reconciledThrough()).toBe(w.since);
    const none = new Reconciler({ ...w.deps, state: { load: () => undefined, save: () => undefined }, since: undefined });
    expect(none.reconciledThrough()).toBe(0);
    expect(none.reconciledThrough(5)).toBe(0);
    const c = w.m.merge({ [START]: startRec() }); // two events: seq 1 and 2
    await w.rc.tick();
    expect(w.rc.reconciledThrough()).toBe(c);
    expect(w.state()?.through).toBe(c);
    expect([w.rc.reconciledThrough(0), w.rc.reconciledThrough(1)]).toEqual([w.since, w.since]);
    expect(w.rc.reconciledThrough(2)).toBe(c);
    const c2 = w.m.merge({ [B1]: batchRec(A, 1, {}) }); // seq 3
    await w.rc.tick();
    expect([w.rc.reconciledThrough(2), w.rc.reconciledThrough(3)]).toEqual([c, c2]);
  });
  it('the prime (M3): from the root to the start it keeps the frozen denominators and where decisions are recorded, writing nothing; again after the state is lost', LIMIT, async () => {
    const adr = 'docs/decisions/0084-x.md';
    const w = world({
      before: m => {
        m.merge({ [START]: startRec(A, { denominators: { D1: 16 }, resolves: ['OD-D276'] }) });
        m.merge({ [adr]: rec({ status: '已接受', concludes: ['OD-D280'] }) });
      },
    });
    await w.rc.tick();
    expect(w.written()).toEqual([]);
    expect(w.state()).toMatchObject({ primed: true, denominators: { [A]: { D1: 16 } }, recorded: { 'OD-D276': START, 'OD-D280': adr } });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_progress: { D1: '5/99' }, resolves: ['OD-D276', 'OD-D281'] }) });
    await w.rc.tick();
    const progress = w.written().find(e => payload(e).claim === 'progress');
    expect(payload(progress!).values).toEqual({ criteria_progress: { D1: '5/16' } });
    expect([w.rc.recordedIn('OD-D276'), w.rc.recordedIn('OD-D281')]).toEqual([START, B1]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
    // the state lost: primed again from the root, the same events found stored, nothing new written
    const n = w.written().length;
    let again: ReconcileState | undefined;
    const fresh = new Reconciler({ ...w.deps, state: { load: () => again, save: s => (again = JSON.parse(JSON.stringify(s)) as ReconcileState) } });
    await fresh.tick();
    expect(w.written()).toHaveLength(n);
    expect([fresh.reconciledThrough(), fresh.recordedIn('OD-D276')]).toEqual([w.rc.reconciledThrough(), START]);
  });
  it('V1 (N1): the state lost after the cutover: rebuilt from the ledger as the self-check computes it, nothing judged again on today\'s ledger; it goes on after', LIMIT, async () => {
    const CLOSE_A = 'progress/history/koine/2026-12-06-a05-t00-close.md';
    // A holds a slot until the ledger holds it closed (as an active-slot function would answer)
    const planAt = (_c: string, state: Projection): ReconcilePlan => {
      const t = state.groups.main.tasks;
      return { ...samplePlan({ slots: [A, B], complete: [A, B] }), inActiveSlot: task => !(Object.hasOwn(t, task) && t[task].closed), criteria: () => ['D1'], cancelled: () => false };
    };
    const w = world({ effectivity: { koine: '台账' }, planAt });
    w.propose(A, 'start', START, {}, 'ledger');
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    w.m.merge({ [CLOSE_A]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 1, closes: true, result: 'PASS', criteria_checked: ['D1'] }) });
    await w.rc.tick();
    expect(w.projection().groups.main.tasks[A]).toMatchObject({ start: 'effective', closed: true });
    const n = w.written().length;
    const f = lost(w);
    expect((await f.rc.tick()).stopped).toBeUndefined();
    expect(w.written()).toHaveLength(n);
    expect(f.state()).toMatchObject({ restored: true, through: w.rc.reconciledThrough(), held: [], checkedBy: { [A]: { D1: 1 } } });
    expect((await f.rc.selfCheck()).problems).toEqual([]);
    const next = 'progress/history/koine/2026-12-06-a05-t01-batch1.md';
    w.m.merge({ [next]: batchRec(B, 1, { criteria_checked: ['D1'] }) });
    await f.rc.tick();
    expect(w.brief().slice(n)).toEqual([['claim.confirm', B, 'checked'], ['record.merged', next, null]]);
  });
  it('V2 (N1): the state lost after a held close was confirmed at a later commit, or while one is held: rebuilt with the held closes, no close confirmed twice', LIMIT, async () => {
    const close = 'progress/history/koine/2026-12-06-a05-t00-close.md';
    const w = world({ criteria: { [A]: ['D1', 'D2'] } });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    w.m.merge({ [close]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 3, closes: true, result: 'PASS', criteria_checked: [] }) });
    await w.rc.tick();
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    expect(w.projection().groups.shadow.tasks[A]).toMatchObject({ closed: true });
    const n = w.written().length;
    const f = lost(w);
    await f.rc.tick();
    expect(w.written()).toHaveLength(n);
    expect((await f.rc.selfCheck()).problems).toEqual([]);
    // lost while the close is held: the rebuilt state holds it, and the batch merged later confirms it once
    const h = world({ criteria: { [A]: ['D1', 'D2'] } });
    h.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const c = h.m.merge({ [close]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 3, closes: true, result: 'PASS', criteria_checked: [] }) });
    await h.rc.tick();
    const g = lost(h);
    await g.rc.tick();
    expect(g.state()?.held).toEqual([{ commit: c, record: close, subject: A, values: { result: 'PASS' } }]);
    h.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await g.rc.tick();
    expect(h.written().filter(e => payload(e).claim === 'close')).toHaveLength(1);
    expect(h.projection().groups.shadow.tasks[A]).toMatchObject({ closed: true, result: 'PASS' });
  });
  it('V3 (N1): the state lost: until it is rebuilt the export is told nothing (it keeps its last reconciled_through), then the last commit reconciled', LIMIT, async () => {
    const w = world();
    const c = w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const last = w.server.events.length;
    expect(w.rc.reconciledThrough(last)).toBe(c);
    const f = lost(w);
    expect(f.rc.reconciledThrough(last)).toBeUndefined();
    await f.rc.tick();
    expect(f.rc.reconciledThrough(last)).toBe(c);
  });
  it('the state lost after main was rewritten: the ledger holds events of commits not on main, so the state is not rebuilt (state-lost)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const n = w.written().length;
    git(w.m.work, 'reset', '-q', '--hard', w.since);
    git(w.m.work, 'push', '-q', '--force', 'origin', 'main');
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const f = lost(w);
    expect((await f.rc.tick()).stopped).toBe('state-lost');
    expect(f.state()?.alarms.main).toMatchObject({ code: 'state-lost' });
    expect(f.rc.reconciledThrough(n)).toBeUndefined();
    expect((await f.rc.tick()).stopped).toBe('state-lost');
    expect(w.written()).toHaveLength(n);
  });
  it('R9 (M1): a refusal in the middle of a commit, then a retry: the ids come from the content, so the confirmation is written', LIMIT, async () => {
    const w = world();
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const post = w.server.post.bind(w.server);
    let refuseOnce = true;
    w.server.post = async (events: readonly Record<string, unknown>[]) => {
      if (refuseOnce && events.some(e => e.type === 'claim.confirm')) {
        refuseOnce = false;
        return { status: 409, results: [{ index: 0, status: 409, error: 'refused once' }], seq: w.server.events.length, hash: '' } as never;
      }
      return post(events);
    };
    const first = await w.rc.tick();
    const alarm = w.state()?.alarms.main;
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.reject', A, 'checked'], ['claim.confirm', A, 'checked'], ['record.merged', B1, null]]);
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1']);
    expect([first.stopped, alarm?.code, w.state()?.alarms.main]).toEqual(['refused', 'server-409', undefined]);
  });
  it('an id stored with other content stops the write with an alarm (id-conflict); with the same content it is skipped', LIMIT, async () => {
    const w = world();
    const draft = { id: 'rc-000000000000-0000000000000001', type: 'record.merged', project: 'koine', subject: START, mode: 'shadow', payload: { commit: 'a'.repeat(40) } };
    expect(await w.agent.runInternal('reconciler', RECONCILER_ACTOR, () => [draft])).toMatchObject([{ status: 'stored' }]);
    expect(await w.agent.runInternal('reconciler', RECONCILER_ACTOR, () => [draft])).toMatchObject([{ status: 'skipped', seq: 1 }]);
    expect(await w.agent.runInternal('reconciler', RECONCILER_ACTOR, () => [{ ...draft, payload: { commit: 'b'.repeat(40) } }, draft])).toEqual([
      { index: 0, id: draft.id, status: 'refused', code: 'id-conflict', reason: `${draft.id} is stored with other content (seq 1)` },
    ]);
    expect(w.server.events).toHaveLength(1);
  });
  it('R7 (L2): main rewritten, the last commit reconciled no longer on it: an alarm, and nothing more is reconciled', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const n = w.written().length;
    git(w.m.work, 'reset', '-q', '--hard', w.since);
    git(w.m.work, 'push', '-q', '--force', 'origin', 'main');
    w.m.merge({ [START]: startRec(A) });
    expect((await w.rc.tick()).stopped).toBe('main-rewritten');
    expect(w.written()).toHaveLength(n);
    expect(w.state()?.alarms.main).toMatchObject({ code: 'main-rewritten' });
  });
  it('a git failure while walking is an alarm in the status, cleared by the next good round; a renamed record claims only what is new (L2)', LIMIT, async () => {
    let fail = false;
    const w = world({
      git: g => ({
        remoteMain: () => g.remoteMain(), fetch: () => g.fetch(), head: () => g.head(), firstParents: (a, b) => g.firstParents(a, b),
        changes: c => (fail ? Promise.reject(new Error('git diff-tree: broken')) : g.changes(c)), show: (c, p) => g.show(c, p), parent: c => g.parent(c),
        isAncestor: (a, b) => g.isAncestor(a, b), commitTime: c => g.commitTime(c), has: c => g.has(c),
      }),
    });
    const weekly = 'progress/history/koine/2026-12-06-weekly.md';
    await w.rc.tick(); // primed
    w.m.merge({ [weekly]: rec({ kind: 'review', date: '2026-12-06', resolves: ['DD-205'] }) });
    fail = true;
    expect((await w.rc.tick()).stopped).toBe('git');
    expect(w.rc.status()?.alarms.git).toMatchObject({ code: 'git', reason: expect.stringContaining('git diff-tree: broken') });
    fail = false;
    await w.rc.tick();
    expect(w.state()?.alarms.git).toBeUndefined();
    const moved = 'progress/history/koine/2026-12-06-weekly-review.md';
    w.m.rename(weekly, moved, rec({ kind: 'review', date: '2026-12-06', resolves: ['DD-205', 'DD-206'] }));
    await w.rc.tick();
    expect(w.brief().slice(2)).toEqual([['claim.confirm', 'DD-206', 'finding'], ['record.merged', moved, null]]);
  });
  it('the alarms are kept per source (L5): the self-check\'s stays while main moves on and GitHub fails', LIMIT, async () => {
    const failing: PullsReader = { closedUnmerged: async () => { throw new Error('GitHub /repos/x/pulls: 401'); }, openFiles: async () => new Set() };
    const w = world({ pulls: failing });
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    w.tamper([]);
    await w.rc.selfCheck();
    w.tamper(undefined);
    w.m.merge({ [B1]: batchRec(A, 1, {}) });
    await w.rc.tick();
    expect(Object.keys(w.state()!.alarms).sort()).toEqual(['github', 'self-check']);
  });
});

describe('the agent\'s reading back and its queue (DD-404; koine/0.3/A05/T06 D1 (a), D2)', () => {
  /** The server's posts through `f`, which may change what it answers (the real one is `post`). */
  const posting = (w: ReturnType<typeof world>, f: (events: readonly Record<string, unknown>[], post: FakeServer['post']) => ReturnType<FakeServer['post']>) => {
    const post = w.server.post.bind(w.server);
    w.server.post = async (events: readonly Record<string, unknown>[]) => f(events, post);
  };

  it('a commit whose first event is stored and not read back: the next of its subject is not lost, the commit is written whole once the link is back (design row 3)', LIMIT, async () => {
    const w = world();
    // two events of A in one commit: the rejection of the pending claim, then the confirmation of the record's
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    // the link drops right after the first of them is stored (the client's 5-s timeout and 30-s backoff)
    let drop = true;
    posting(w, async (events, post) => {
      const a = await post(events);
      if (drop && a.results.some(r => r.status === 201)) {
        drop = false;
        w.server.online = false;
      }
      return a;
    });
    await w.rc.tick();
    w.server.online = true;
    await w.agent.refresh();
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.reject', A, 'checked'], ['claim.confirm', A, 'checked'], ['record.merged', B1, null]]);
    const ids = w.written().map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(w.store.project('koine').rejections).toEqual([]);
  });

  it('a queued event refused when it is posted later: the reconciler reads the alarm, and the commit is computed again and written (design row 11)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A) });
    // homelab does not answer the first post of the commit (it answered the read before it): the event waits
    let down = true;
    posting(w, async (events, post) => {
      if (!down) return post(events);
      down = false;
      throw new Unreachable('the ledger server does not answer');
    });
    expect(await w.rc.tick()).toMatchObject({ reconciled: 0, stopped: 'busy' });
    expect(w.store.project('koine').queue).toHaveLength(1);
    // meanwhile another writer stores an event of the same subject: the queued one's expect is stale
    w.propose(A, 'checked', B1, { criteria_checked: ['D1'] });
    await w.agent.refresh();
    expect(w.store.project('koine').queue).toEqual([]);
    // the reconciler's next write is told: the alarm, with the server's code, in the state the agent's status shows
    expect(await w.rc.tick()).toMatchObject({ reconciled: 0, stopped: 'refused' });
    expect(w.rc.status()?.alarms.main).toMatchObject({ code: 'server-409', reason: expect.stringContaining('waited in the queue and was refused when posted') });
    expect(w.logs.some(l => l.includes('ledger reconciler: "server-409"'))).toBe(true);
    // then the same commit computed again on what the server holds: its events written, the alarm gone
    expect(await w.rc.tick()).toMatchObject({ reconciled: 1 });
    expect(w.brief()).toEqual([['claim.confirm', A, 'start'], ['record.merged', START, null]]);
    expect(w.rc.status()?.alarms.main).toBeUndefined();
    expect(w.rc.reconciledThrough()).toBe(w.m.head());
  });
});

// --- D2: one case per evidence key ------------------------------------------------------------

describe('the evidence keys (宣称与证据键; no 17–34)', () => {
  it('start: kind start and task; the start record\'s criteria_checked is batch 0 (no 17)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A, { criteria_checked: ['D6'] }) });
    await w.rc.tick();
    expect(w.brief()).toEqual([['claim.confirm', A, 'start'], ['claim.confirm', A, 'checked'], ['record.merged', START, null]]);
    expect(w.projection().groups.shadow.tasks[A]).toMatchObject({ start: 'effective', checked: ['D6'] });
  });
  it('checked: criteria_checked, with the task and batch of the pending claim (no 18)', LIMIT, async () => {
    const w = world();
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.propose(A, 'checked', B2, { criteria_checked: ['D3'] }); // the same task's batch 2: another record
    w.propose(B, 'checked', B1, { criteria_checked: ['D1', 'D2'] }); // another task, the same record
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.confirm', subject: A, payload: { claim: 'checked', record: B1 } });
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
    // batch 2's claim waits for its record; the other task's claim on this record is rejected
    expect([...pendingClaims(w.server.events).values()].map(p => [p.subject, p.record])).toEqual([[A, B2]]);
    expect(w.written().find(e => e.type === 'claim.reject')).toMatchObject({ subject: B, payload: { reason: 'the merged record does not carry it' } });
  });
  it('a record of several tasks: criteria_others marks the task each reference names; without a task, one claim per named task (no 19)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'], criteria_others: [`${B}#D2`] }) });
    w.m.merge({ 'progress/history/koine/2026-12-06-backfill-plan-change.md': rec({ kind: 'plan-change', date: '2026-12-06', criteria_others: [`${B}#D3`, `${A}#D4`] }, 'OD-D282') });
    await w.rc.tick();
    const g = w.projection().groups.shadow.tasks;
    expect(g[A].checked).toEqual(['D1', 'D4']);
    expect(g[B].checked).toEqual(['D2', 'D3']);
  });
  it('unchecked: criteria_unchecked (no 20)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_unchecked: 1 }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ payload: { claim: 'unchecked', values: { criteria_unchecked: 1 } } });
  });
  it('progress: the denominator of the latest record that froze it — the start record, the batch that froze it, a plan change (no 21)', LIMIT, async () => {
    const w = world();
    const pc = 'progress/history/koine/2026-12-06-a05-t00-plan-change.md';
    w.m.merge({ [START]: startRec(A, { denominators: { D1: 16 } }) });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_progress: { D1: '5/99' } }) });
    w.m.merge({ [B2]: batchRec(A, 2, { denominators: { D2: 3 }, criteria_progress: { D1: '9/16', D2: '1/3' } }) });
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], denominators: { D1: 18, [`${B}#D2`]: 7 } }, 'OD-D282') });
    w.m.merge({ 'progress/history/koine/2026-12-06-a05-t00-batch3.md': batchRec(A, 3, { criteria_progress: { D1: '18/16', [`${B}#D2`]: '2/9' } }) });
    await w.rc.tick();
    const counts = w.written().filter(e => payload(e).claim === 'progress').map(e => (payload(e).values as Record<string, unknown>).criteria_progress);
    expect(counts).toEqual([{ D1: '5/16' }, { D1: '9/16', D2: '1/3' }, { D1: '18/18', [`${B}#D2`]: '2/7' }]);
    expect(w.projection().groups.shadow.tasks[B].progress).toEqual({ D2: '2/7' });
  });
  it('progress: a pending claim is compared with the record\'s own values, then confirmed with the frozen denominator (L6)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A, { denominators: { D1: 16 } }) });
    w.propose(A, 'progress', B1, { criteria_progress: { D1: '5/99' } });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_progress: { D1: '5/99' } }) });
    await w.rc.tick();
    expect(w.written().some(e => e.type === 'claim.reject')).toBe(false);
    expect(payload(w.written().find(e => payload(e).claim === 'progress')!).values).toEqual({ criteria_progress: { D1: '5/16' } });
    expect(pendingClaims(w.server.events).size).toBe(0);
  });
  it('close: closes and result, effective when every criterion is; held until a later record checks the rest (no 22)', LIMIT, async () => {
    const w = world({ criteria: { [A]: ['D1', 'D2'] } });
    const close = 'progress/history/koine/2026-12-06-a05-t00-close.md';
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const c = w.m.merge({ [close]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 3, closes: true, result: 'PASS', criteria_checked: [] }) });
    await w.rc.tick();
    expect(w.written().some(e => payload(e).claim === 'close')).toBe(false);
    expect(w.state()?.held).toHaveLength(1);
    // batch 2's record merges after the close (batch numbers do not order merges)
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    const conf = w.written().find(e => payload(e).claim === 'close');
    expect(conf).toMatchObject({ payload: { record: close, values: { result: 'PASS' }, commit: c } });
    expect(w.projection().groups.shadow.tasks[A]).toMatchObject({ closed: true, result: 'PASS' });
    expect(w.state()?.held).toEqual([]);
  });
  it('a close is judged after its commit\'s other records: one that checks the last criterion comes later in path order (no 22)', LIMIT, async () => {
    const w = world({ criteria: { [B]: ['D1', 'D2'] } });
    const close = 'progress/history/koine/2026-12-06-a05-t01-a-close.md';
    w.m.merge({
      [close]: rec({ kind: 'close', date: '2026-12-06', task: B, batch: 2, closes: true, result: 'QUALIFIED', criteria_checked: ['D1'] }),
      'progress/history/koine/2026-12-06-a05-t01-batch1.md': batchRec(B, 1, { criteria_checked: ['D2'] }),
    });
    await w.rc.tick();
    expect(w.brief().map(x => x[2])).toEqual(['checked', null, 'checked', null, 'close']);
    expect(w.projection().groups.shadow.tasks[B]).toMatchObject({ closed: true, result: 'QUALIFIED' });
  });
  it('a finding\'s disposition: resolves (listed again it confirms again and fails nothing), absorbs, rejects, defers (no 23–26)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A, { absorbs: ['DD-204'], rejects: ['DD-217'], defers: ['DD-210'], resolves: ['DD-209', 'OD-D276'] }) });
    const c = w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-209'], absorbs: ['DD-211'] }) }); // absorbs is not read from a batch record
    await w.rc.tick();
    const disp = w.written().filter(e => payload(e).claim === 'finding').map(e => [e.subject, payload(e).values]);
    expect(disp).toEqual([
      ['DD-209', { resolves: ['DD-209'] }], ['DD-204', { absorbs: ['DD-204'] }], ['DD-217', { rejects: ['DD-217'], task: A }], ['DD-210', { defers: ['DD-210'] }],
      ['DD-209', { resolves: ['DD-209'] }],
    ]);
    // listed again: no alarm, the reconciler goes on (OPEN, DEFERRED and RESOLVED are the findings projection's, koine/0.3/A03/T01)
    expect([w.rc.reconciledThrough(), w.state()?.alarms]).toEqual([c, {}]);
    expect(w.rc.recordedIn('OD-D276')).toBe(START);
  });
  it('the guards of a disposition after the cutover: assigned to the record\'s task; without a task by kind and basis; a maintenance record by its numbers\' project; never across projects (no 27)', () => {
    const view = { assignees: (id: string) => ({ 'DD-204': [A], 'DD-210': [] } as Record<string, string[]>)[id] };
    const d = (o: Partial<Parameters<typeof dispositionGuard>[2]>) => dispositionGuard(spec, view, { dir: 'koine', findings: [], basis: false, finding: 'DD-204', ...o });
    expect(d({ kind: 'batch', task: A })).toBeNull();
    expect(d({ kind: 'batch', task: B })?.code).toBe('not-assigned');
    expect(d({ kind: 'step', task: A })?.code).toBe('step-disposes');
    expect(d({ kind: 'plan-change' })?.code).toBe('no-basis');
    expect(d({ kind: 'plan-change', basis: true })).toBeNull();
    expect(d({ kind: 'review' })?.code).toBe('has-assignees');
    expect(d({ kind: 'review', finding: 'DD-210' })).toBeNull();
    expect(d({ kind: 'review', findings: ['DD-204'] })).toBeNull();
    expect(d({ kind: 'founding' })?.code).toBe('kind-cannot-dispose');
    expect(d({ kind: 'batch', task: A, finding: 'KD-12' })?.code).toBe('cross-project');
    expect(d({ kind: 'batch', task: A, finding: 'DD-999' })?.code).toBe('plan-unknown');
    expect(d({ kind: 'maintenance', owners: ['koine'], finding: 'DD-210' })).toBeNull();
    expect(d({ kind: 'maintenance', owners: ['koine', 'kyto'], finding: 'DD-210' })?.code).toBe('mixed-projects');
    // the basis is a decision of the project, written as an OD number or its answer number, nothing freer
    expect(hasDecisionBasis(spec, 'koine', '负责人以 OD-D282 第 2 题定')).toBe(true);
    expect(hasDecisionBasis(spec, 'koine', '负责人 OD-K40 定')).toBe(false);
    expect(hasDecisionBasis(spec, 'kyto', '照 kyto-150 的回答')).toBe(true);
    expect(hasDecisionBasis(spec, 'koine', '负责人第 3 项')).toBe(false);
    expect(hasDecisionBasis(spec, 'koine', 'koine-0.3 的计划')).toBe(false);
  });
  it('a finding the ledger does not hold: its disposition is refused (no-such-finding), with a task or without; only a view not wired is plan-unknown (koine/0.3/A05/T04 D3, design rows 11, 12, 14, 16)', () => {
    // the findings view on the ledger's main group (findingView): DD-204 assigned to A, DD-210 with no assignees; DD-299 not held
    const open = (seq: number, id: string, assignees: string[]) =>
      stored(seq, 'finding.open', id, { stage: 'koine/0.3', date: '2026-12-06', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees }, { mode: 'ledger' });
    const view = findingView(replay(spec, [open(1, 'DD-204', [A]), open(2, 'DD-210', [])]).groups.main);
    expect([view.assignees('DD-204'), view.assignees('DD-210'), view.assignees('DD-299')]).toEqual([[A], [], null]);
    const d = (o: Partial<Parameters<typeof dispositionGuard>[2]>, v: FindingView = view) => dispositionGuard(spec, v, { dir: 'koine', findings: [], basis: false, finding: 'DD-204', ...o });
    const why = (o: Partial<Parameters<typeof dispositionGuard>[2]>) => {
      const r = d(o);
      return r && `${r.code}: ${r.reason}`;
    };
    const NOT_HELD = 'no-such-finding: DD-299 is not in the ledger: a record disposes only of a finding the ledger holds (imported or registered)';
    // four kinds, the number held or not: with a task; a plan change and an instantiation with their basis; a review registering it
    for (const [kind, held] of [[{ kind: 'batch', task: A }, 'DD-204'], [{ kind: 'plan-change', basis: true }, 'DD-210'], [{ kind: 'instantiation', basis: true }, 'DD-210'], [{ kind: 'review' }, 'DD-210']] as const) {
      const self = kind.kind === 'review';
      expect(d({ ...kind, finding: held, ...(self ? { findings: [held] } : {}) })).toBeNull();
      expect(why({ ...kind, finding: 'DD-299', ...(self ? { findings: ['DD-299'] } : {}) })).toBe(NOT_HELD);
    }
    // a review disposing of a number the ledger does not hold and it does not register
    expect(why({ kind: 'review', finding: 'DD-299' })).toBe(NOT_HELD);
    // the guards before it stay first: across projects, a step record
    expect(d({ kind: 'batch', task: A, finding: 'KD-12' })?.code).toBe('cross-project');
    expect(d({ kind: 'step', task: A, finding: 'DD-299' })?.code).toBe('step-disposes');
    // a view that is not wired (the importer's, the mirror's and the stubs' `() => undefined`): plan-unknown, as before
    const unwired: FindingView = { assignees: () => undefined };
    expect(d({ kind: 'batch', task: A, finding: 'DD-299' }, unwired)?.code).toBe('plan-unknown');
    expect(d({ kind: 'review', finding: 'DD-299' }, unwired)?.code).toBe('plan-unknown');
    expect(d({ kind: 'plan-change', basis: true, finding: 'DD-299' }, unwired)).toBeNull();
  });
  it('R5 (M2): each project\'s answer number in its own shape, and only its own (koine\'s: koine/0.3/A05/T10 D3, DD-348)', () => {
    expect(hasDecisionBasis(spec, 'koine', '回答文件 `doc-governance-2026-11-17/koine-03/a05-t01/owner-answers.json`')).toBe(false);
    expect(hasDecisionBasis(spec, 'koine', '见 koine-03 的工件')).toBe(false);
    expect(hasDecisionBasis(spec, 'krepi', '负责人 krepi-349 定')).toBe(true);
    expect(hasDecisionBasis(spec, 'krepi', '见 krepi-0.1 的计划')).toBe(false);
    expect(hasDecisionBasis(spec, 'kyto', '照 kyto-150')).toBe(true);
    expect(hasDecisionBasis(spec, 'kalyx', '回答 kalyx-20261204T0915Z')).toBe(true);
    expect(hasDecisionBasis(spec, 'kalyx', 'worktree kalyx-0.2-cd57')).toBe(false);
    expect(hasDecisionBasis(spec, 'kosmo', '回答 kosmo-20261201T080000Z')).toBe(true);
    expect(hasDecisionBasis(spec, 'kosmo', 'kosmo-12')).toBe(false);
    expect(hasDecisionBasis(spec, 'koine', '负责人的回答 koine-20261222T0623Z 第 1 题定')).toBe(true);
    expect(hasDecisionBasis(spec, 'koine', '回答文件 `koine-03/owner-answers-koine-20261222T062301Z.json`')).toBe(false); // the file's name, not the number
    for (const free of ['koine-2026', 'koine-20261222', 'koine-20261222T0623', 'krepi-349', 'kosmo-20261222T0623Z']) expect([free, hasDecisionBasis(spec, 'koine', `负责人的回答 ${free}`)]).toEqual([free, false]);
    expect(hasDecisionBasis(spec, 'kalyx', '回答 koine-20261222T0623Z')).toBe(false);
  });
  it('a disposition refused by the guard after the cutover is rejected, also without a pending claim', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, assignees: { 'DD-204': [B] } });
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-204'] }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: 'DD-204', mode: 'ledger', payload: { claim: 'finding' } });
    expect((w.written()[0].payload as Record<string, string>).reason).toMatch(/^not-assigned/);
  });
  it('a koine plan change without a task whose basis is the answer number alone disposes of a finding (koine/0.3/A05/T10 D1 (v), DD-348)', LIMIT, async () => {
    const pc = 'progress/history/koine/2026-12-22-answer-plan-change.md';
    for (const [basis, type, code] of [['koine-20261222T0623Z', 'claim.confirm', ''], ['koine-2026', 'claim.reject', 'no-basis']] as const) {
      const w = world({ effectivity: { koine: '台账' }, assignees: { 'DD-204': [B] } });
      w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-22', tasks: [B], resolves: ['DD-204'] }, `# 记录\n\n负责人的回答 ${basis} 第 1 题定。\n`) });
      expect((await w.rc.tick()).stopped).toBeUndefined();
      const got = w.written().filter(e => e.subject === 'DD-204').map(e => [e.type, String(payload(e).reason ?? '').split(':')[0]]);
      expect([basis, got]).toEqual([basis, [[type, code]]]);
    }
  });
  it('the findings view the agent wires reads the assignees from the findings projection (reconcileViews(...).findingsAt over findingView; koine/0.3/A03/T01 no 32, review 1 M-2): assigned confirms, another task is refused, a finding the ledger lacks is refused and the commit goes on (koine/0.3/A05/T04 D3)', LIMIT, async () => {
    // the agent's and the review's wiring (ledger/reconcile/views.ts); the plan view is the world's
    const { findingsAt } = reconcileViews(path.join(tmpdir(), 'no-koine-clone'), () => spec, () => undefined);
    const w = world({ effectivity: { koine: '台账' }, findingsAt });
    const open = (id: string, assignees: string[]) => w.server.inject({
      id: `session-${id}`, type: 'finding.open', project: 'koine', subject: id, expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-06T10:00:00Z',
      payload: { stage: 'koine/0.3', date: '2026-12-06', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees }, sig: `${'A'.repeat(86)}==`,
    });
    open('DD-204', [A]);
    open('DD-210', [B]);
    await w.agent.refresh();
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-204', 'DD-210'] }) });
    await w.rc.tick();
    const disp = w.written().filter(e => (e.payload as Record<string, unknown>).claim === 'finding');
    expect(disp.map(e => [e.type, e.subject])).toEqual([['claim.confirm', 'DD-204'], ['claim.reject', 'DD-210']]);
    expect((disp[1].payload as Record<string, string>).reason).toMatch(/^not-assigned/);
    expect(replay(spec, w.store.mirror()).groups.main.findings['DD-204'].state).toBe('RESOLVED');
    // a finding the ledger does not hold (koine/0.3/A05/T04 D3, design row 13): refused, no-such-finding, not held; the
    // commit's other record, a review that registers DD-246 (in the ledger) and disposes of it, is confirmed; both merged
    open('DD-246', []);
    await w.agent.refresh();
    const n = w.written().length;
    const B2X = 'progress/history/koine/2026-12-07-a05-t00-batch2.md';
    const REVIEW = 'progress/history/koine/2026-12-07-review.md';
    const c = w.m.merge({ [B2X]: batchRec(A, 2, { resolves: ['DD-299'] }), [REVIEW]: rec({ kind: 'review', date: '2026-12-07', findings: ['DD-246'], resolves: ['DD-246'] }) });
    expect((await w.rc.tick()).stopped).toBeUndefined();
    expect([w.rc.reconciledThrough(), w.state()?.alarms]).toEqual([c, {}]);
    const here = w.written().slice(n);
    expect(here.filter(e => payload(e).claim === 'finding').map(e => [e.type, e.subject, e.mode])).toEqual([['claim.reject', 'DD-299', 'ledger'], ['claim.confirm', 'DD-246', 'ledger']]);
    expect(String(payload(here.find(e => e.subject === 'DD-299')!).reason)).toBe('no-such-finding: DD-299 is not in the ledger: a record disposes only of a finding the ledger holds (imported or registered)');
    expect(here.filter(e => e.type === 'record.merged').map(e => e.subject).sort()).toEqual([B2X, REVIEW]);
    expect(replay(spec, w.store.mirror()).groups.main.findings['DD-246'].state).toBe('RESOLVED');
    expect(Object.hasOwn(replay(spec, w.store.mirror()).groups.main.findings, 'DD-299')).toBe(false);
  });
  it('a finding\'s disposition proposed through the agent: refused when the ledger does not hold the finding, stored when it does (koine/0.3/A05/T04 D3, design row 15)', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' } });
    w.server.inject({
      id: 'session-DD-204', type: 'finding.open', project: 'koine', subject: 'DD-204', expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-06T10:00:00Z',
      payload: { stage: 'koine/0.3', date: '2026-12-06', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A] }, sig: `${'A'.repeat(86)}==`,
    });
    await w.agent.refresh();
    const propose = (id: string) => w.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'claim.propose', subject: id, project: 'koine', payload: { claim: 'finding', record: B1, values: { resolves: [id] } } }] }, '/w/worktrees/koine/0.3-a05-t00');
    expect(await propose('DD-299')).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'no-such-finding' }] });
    expect(await propose('DD-204')).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    expect(w.server.events.filter(e => e.type === 'claim.propose').map(e => e.subject)).toEqual(['DD-204']);
  });
  it('R10 (H3): a maintenance record is reconciled in the project of its numbers; one of several projects is refused after the cutover', LIMIT, async () => {
    const mnt = 'progress/history/maintenance/2026-12-06-x.md';
    const w = world();
    w.m.merge({ [mnt]: rec({ kind: 'maintenance', date: '2026-12-06', resolves: ['DD-210', 'OD-D152'] }) });
    await w.rc.tick();
    expect(w.written().map(e => [e.type, e.project, e.subject])).toEqual([['claim.confirm', 'koine', 'DD-210'], ['record.merged', 'koine', mnt]]);
    expect(w.rc.recordedIn('OD-D152')).toBe(mnt);
    const l = world({ effectivity: { koine: '台账', kyto: '台账' }, stages: { kyto: '0.1' }, assignees: { 'DD-210': [], 'MD-19': [] } });
    const mixed = 'progress/history/maintenance/2026-12-06-y.md';
    l.m.merge({ [mnt]: rec({ kind: 'maintenance', date: '2026-12-06', resolves: ['DD-210'] }) });
    l.m.merge({ [mixed]: rec({ kind: 'maintenance', date: '2026-12-06', resolves: ['DD-211', 'MD-19'] }) });
    await l.rc.tick();
    expect(l.written().map(e => [e.type, e.project, e.subject, (payload(e).reason as string | undefined)?.split(':')[0] ?? null])).toEqual([
      ['claim.confirm', 'koine', 'DD-210', null], ['record.merged', 'koine', mnt, null],
      ['claim.reject', 'koine', 'DD-211', 'mixed-projects'], ['claim.reject', 'kyto', 'MD-19', 'mixed-projects'], ['record.merged', 'koine', mixed, null],
    ]);
  });
  it('one batch, two records: each is evidence for its own keys (no 31); batch 2\'s record merged before batch 1\'s (no 32)', LIMIT, async () => {
    const w = world();
    const b1b = 'progress/history/koine/2026-12-05-a05-t00-batch1-fix.md';
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D3'] }) });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }), [b1b]: batchRec(A, 1, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    const checks = w.written().filter(e => payload(e).claim === 'checked').map(e => [payload(e).record, (payload(e).values as Record<string, unknown>).criteria_checked]);
    // in a commit, records in path order
    expect(checks).toEqual([[B2, ['D3']], [b1b, ['D2']], [B1, ['D1']]]);
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2', 'D3']);
  });
  it('records merged before the cutover are replayed without the new guards (no 34)', LIMIT, async () => {
    const w = world({ effectivity: { koine: '影子' } }); // no assignees known: before the cutover not asked
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-204'] }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.confirm', subject: 'DD-204' });
  });
});

describe('where a decision is recorded (DD-222; OD-D284: derived, not stored, written into T57 by the export; OD-D287: the first wins)', () => {
  const pc = 'progress/history/koine/2026-12-06-g00-t04-plan-change.md';
  const adr = 'docs/decisions/0084-x.md';
  /** Three decisions, recorded in a record with a task, a record without one, and an ADR. */
  const merged = (w: ReturnType<typeof world>) => {
    w.m.merge({ [START]: startRec(A, { resolves: ['OD-D276'] }) });
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', tasks: [A], resolves: ['OD-D277'] }, '负责人以 OD-D277 批准。') });
    w.m.merge({ [adr]: rec({ status: '已接受', concludes: ['OD-D282'] }) });
  };
  it('a record\'s resolves, with a task or without one, and an ADR\'s concludes, as each merges', LIMIT, async () => {
    const w = world();
    merged(w);
    await w.rc.tick();
    expect(w.rc.recordedIn('OD-D276')).toBe(START);
    expect(w.rc.recordedIn('OD-D277')).toBe(pc);
    expect(w.rc.recordedIn('OD-D282')).toBe(adr);
    expect(w.rc.recordedIn('OD-D1')).toBeUndefined();
    // not stored in the ledger: no event names where a decision is recorded
    expect(w.written().some(e => JSON.stringify(e.payload).includes('OD-D27'))).toBe(false);
  });
  it('R6: the first record or ADR that lists a decision keeps it; an ADR changed later takes nothing back; within one merge the ADR comes first; an ADR\'s new items only', LIMIT, async () => {
    const w = world();
    const adr2 = 'docs/decisions/0085-y.md';
    w.m.merge({ [adr]: rec({ concludes: ['OD-D276'] }) });
    w.m.merge({ [START]: startRec(A, { resolves: ['OD-D276', 'OD-D290'] }) });
    w.m.merge({ [adr]: rec({ concludes: ['OD-D276'] }, '# x\n\n## 后续变更\n') });
    w.m.merge({ [adr2]: rec({ concludes: ['OD-D290', 'OD-D291'] }), [B1]: batchRec(A, 1, { resolves: ['OD-D291', 'OD-D292'] }) });
    w.m.merge({ [adr]: rec({ concludes: ['OD-D276', 'OD-D292', 'OD-D293'] }) });
    await w.rc.tick();
    expect(['OD-D276', 'OD-D290', 'OD-D291', 'OD-D292', 'OD-D293'].map(d => w.rc.recordedIn(d))).toEqual([adr, START, adr2, B1, adr]);
  });
  it('the decisions of a founding are recorded in its ADR and its record though the reconciler took the commit before the agent read its key table, and in a state rebuilt later alike (koine/0.4/A05/T02 D2)', LIMIT, async () => {
    const w = world();
    const founding = 'progress/history/kyklo/2026-12-06-founding.md';
    let table = spec; // the spec the agent gives: of before the founding until it reads main's table again
    const reconciler = () => {
      let state: ReconcileState | undefined;
      return new Reconciler({ ...w.deps, spec: () => table, state: { load: () => state, save: s => (state = JSON.parse(JSON.stringify(s)) as ReconcileState) } });
    };
    const rc = reconciler();
    w.m.merge({ [founding]: rec({ kind: 'founding', date: '2026-12-06', projects: ['kyklo'], resolves: ['OD-Y01', 'OD-Y02'] }), [adr]: rec({ status: '已接受', concludes: ['OD-Y01'] }) });
    expect((await rc.tick()).reconciled).toBe(1);
    table = ledgerSpec(tableSpecOf(KYKLO_METADATA, '0'.repeat(40)));
    w.m.merge({ [START]: startRec(A) });
    await rc.tick();
    const later = reconciler();
    await later.tick();
    for (const r of [rc, later]) expect(['OD-Y01', 'OD-Y02', 'OD-Y03'].map(d => r.recordedIn(d))).toEqual([adr, founding, undefined]);
  });
  it('the export writes it into T57\'s recorded_in through the injection; a decision recorded nowhere keeps `-`', LIMIT, async () => {
    const w = world();
    for (const id of ['OD-D276', 'OD-D277', 'OD-D282', 'OD-D283']) {
      w.server.inject({
        id: `decision-${id}`, type: 'decision.open', project: 'koine', subject: id, expect: 0, mode: 'ledger', source: 'session', actor: ACTOR,
        at: '2026-12-06T08:00:00Z', payload: { question: 'q', options: ['a', 'b'], tasks: [A], criteria: [], asked_by: 'Koine 0.3' }, sig: `${'A'.repeat(86)}==`,
      });
    }
    merged(w);
    await w.rc.tick();
    const events = w.server.events;
    const view: ExportView = {
      columns: t => KNOWN[t], stages: new Map([['koine', '0.3']]), planTasks: () => [], inActiveSlot: () => true,
      recordedIn: d => w.rc.recordedIn(d),
    };
    const out = snapshotFiles(spec, replay(spec, events), Extras.from(spec, events), view, events);
    const [head, ...rows] = out.files.get('snapshot/koine-0.3/decisions.tsv')!.trim().split('\n').map(l => l.split('\t'));
    const col = head.indexOf('recorded_in');
    expect(Object.fromEntries(rows.map(r => [r[0], r[col]]))).toEqual({ 'OD-D276': START, 'OD-D277': pc, 'OD-D282': adr, 'OD-D283': '-' });
  });
});

describe('the clone\'s git', () => {
  it('a root commit\'s records are all added; a file a commit does not hold is undefined; the commit time; ancestry', LIMIT, async () => {
    const d = tmp();
    execFileSync('git', ['init', '-q', '-b', 'main', d], { env: GIT_ENV });
    mkdirSync(path.join(d, 'progress/history/koine'), { recursive: true });
    writeFileSync(path.join(d, START), startRec());
    git(d, 'add', '-A');
    execFileSync('git', ['-C', d, 'commit', '-q', '-m', 'root'], { env: { ...GIT_ENV, GIT_COMMITTER_DATE: ROOT_TIME } });
    const g = new CliGit(d);
    const root = git(d, 'rev-parse', 'HEAD');
    expect(await g.parent(root)).toBeUndefined();
    expect(await g.changes(root)).toEqual([{ path: START, status: 'A' }]);
    expect(await g.show(root, 'no/such.md')).toBeUndefined();
    expect(await g.commitTime(root)).toBe(ROOT_TIME);
    writeFileSync(path.join(d, B1), batchRec(A, 1, {}));
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', 'second');
    const second = git(d, 'rev-parse', 'HEAD');
    expect([await g.isAncestor(root, second), await g.isAncestor(second, root)]).toEqual([true, false]);
    expect([await g.has(second), await g.has('0'.repeat(40))]).toEqual([true, false]);
    expect(await g.firstParents(undefined, second)).toEqual([root, second]);
  });
});

// --- koine/0.3/A05/T08 D1 (a) and D2: a read of git that fails is not a file or a parent that is not there (DD-430) ---

describe('a read of git that fails (koine/0.3/A05/T08 D1 (a), D2; DD-430; design rows 3, 6, 7)', () => {
  const START2 = 'progress/history/koine/2026-12-04-a05-t01-start.md';
  const TRACKING = 'docs/governance/tracking.md';
  const FATAL = 'fatal: injected read failure (test)';
  /** The world, its CliGit running a stub git whose next call that matches fails once (gitStub). */
  const failing = (o: WorldOptions = {}) => {
    const stub = gitStub(tmp());
    let clone = '';
    const w = world({ ...o, before: m => ((clone = m.clone), o.before?.(m)), git: () => new CliGit(clone, stub.script) });
    return { ...w, stub };
  };
  /** The call that takes a commit's first parent: before the fix `rev-parse --verify --quiet <c>^1`, after it `rev-list --parents -n 1 <c>`. */
  const parentCall = (c: string) => [`rev-parse --verify --quiet ${c}^1`, `rev-list --parents -n 1 ${c}`];

  it('D1 (a) (i): the self-check, `show` of the merged record exiting 128 once: the claims cannot be computed again at that commit, and no difference is told', LIMIT, async () => {
    const w = failing();
    const c = w.m.merge({ [START]: startRec(A) });
    expect((await w.rc.tick()).reconciled).toBe(1);
    expect(w.brief()).toEqual([['claim.confirm', A, 'start'], ['record.merged', START, null]]);
    expect((await w.rc.selfCheck()).problems).toEqual([]);
    w.stub.fail(128, `show ${c}:${START}`);
    const r = await w.rc.selfCheck();
    expect(w.stub.fired()).toBe(true);
    expect(r).toMatchObject({ ok: false, problems: [] });
    const why = `the claims cannot be computed again from ${w.since.slice(0, 8)} to ${c.slice(0, 8)}: ${c.slice(0, 8)}: git show ${c}:${START}: exit 128: ${FATAL}`;
    expect(r.notComputed).toBe(why);
    expect(w.state()?.check).toMatchObject({ ok: false, problems: [], notComputed: why });
    expect(w.state()?.alarms['self-check']).toMatchObject({ code: 'not-computed', reason: why });
    // the next check reads it: no difference, the alarm gone
    expect(await w.rc.selfCheck()).toEqual({ ok: true, problems: [] });
    expect(w.state()?.alarms['self-check']).toBeUndefined();
  });

  it('D1 (a) (ii): the self-check, the call that takes the merge\'s first parent exiting 1 once: the claims cannot be computed again, the merge is not read as a root', LIMIT, async () => {
    const w = failing();
    const c = w.m.merge({ [START]: startRec(A) });
    expect((await w.rc.tick()).reconciled).toBe(1);
    w.stub.fail(1, ...parentCall(c));
    const r = await w.rc.selfCheck();
    expect(w.stub.fired()).toBe(true);
    expect(r).toMatchObject({ ok: false, problems: [] });
    expect(r.notComputed).toBe(`the claims cannot be computed again from ${w.since.slice(0, 8)} to ${c.slice(0, 8)}: ${c.slice(0, 8)}: git rev-list --parents -n 1 ${c}: exit 1: ${FATAL}`);
    expect(w.state()?.alarms['self-check']).toMatchObject({ code: 'not-computed' });
    expect(await w.rc.selfCheck()).toEqual({ ok: true, problems: [] });
  });

  it('D1 (a) (iii): the tick, `show` of the next merge\'s record exiting 128 once: it stops at that commit with the alarm git, nothing written, through stays; the next round writes it', LIMIT, async () => {
    const w = failing();
    const c1 = w.m.merge({ [START]: startRec(A) });
    expect((await w.rc.tick()).reconciled).toBe(1);
    const n = w.written().length;
    const c2 = w.m.merge({ [START2]: startRec(B) });
    w.stub.fail(128, `show ${c2}:${START2}`);
    const t = await w.rc.tick();
    expect(w.stub.fired()).toBe(true);
    expect(t).toEqual({ reconciled: 0, closed: 0, stopped: 'git' });
    expect(w.rc.reconciledThrough()).toBe(c1);
    expect(w.written()).toHaveLength(n);
    expect(w.state()?.alarms.git).toMatchObject({ code: 'git', reason: `${c2.slice(0, 8)}: git show ${c2}:${START2}: exit 128: ${FATAL}` });
    // the next round reads it: its events written, the alarm cleared, and the self-check finds no difference
    expect(await w.rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect(w.rc.reconciledThrough()).toBe(c2);
    expect(w.brief().slice(n)).toEqual([['claim.confirm', B, 'start'], ['record.merged', START2, null]]);
    expect(w.state()?.alarms.git).toBeUndefined();
    expect(await w.rc.selfCheck()).toEqual({ ok: true, problems: [] });
  });

  it('D2 (AT): the tick, `show` of tracking.md on the first parent exiting 128 once: the alarm git, not effectivity; through stays; the next round writes the commit', LIMIT, async () => {
    const w = failing();
    const c1 = w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const n = w.written().length;
    const c2 = w.m.merge({ [START2]: startRec(B) });
    w.stub.fail(128, `show ${c1}:${TRACKING}`);
    const t = await w.rc.tick();
    expect(w.stub.fired()).toBe(true);
    expect(t).toEqual({ reconciled: 0, closed: 0, stopped: 'git' });
    expect(w.state()?.alarms.git).toMatchObject({ code: 'git', reason: `${c2.slice(0, 8)}: the effectivity table on its first parent: git show ${c1}:${TRACKING}: exit 128: ${FATAL}` });
    expect(w.state()?.alarms.main).toBeUndefined();
    expect(w.rc.reconciledThrough()).toBe(c1);
    expect(w.written()).toHaveLength(n);
    expect(await w.rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect(w.state()?.alarms.git).toBeUndefined();
    expect(w.brief().slice(n)).toEqual([['claim.confirm', B, 'start'], ['record.merged', START2, null]]);
  });

  it('design row 7 (i): what is not there stays not there: no table before tracking.md or metadata.md; a root commit has no first parent, its records listed with --root', LIMIT, async () => {
    const d = tmp();
    execFileSync('git', ['init', '-q', '-b', 'main', d], { env: GIT_ENV });
    const commit = (files: Record<string, string>, message: string) => {
      for (const [p, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(d, p)), { recursive: true });
        writeFileSync(path.join(d, p), text);
      }
      git(d, 'add', '-A');
      git(d, 'commit', '-q', '-m', message);
      return git(d, 'rev-parse', 'HEAD');
    };
    const adr = 'docs/decisions/0084-x.md';
    const root = commit({ [START]: startRec(A), [adr]: rec({ status: '已接受', concludes: ['OD-D282'] }) }, 'root');
    const c1 = commit({ [TRACKING]: tracking({ koine: '影子' }, STAGES) }, 'tracking.md, no metadata.md yet');
    const c2 = commit({ 'docs/governance/metadata.md': METADATA }, 'metadata.md');
    const c3 = commit({ [B1]: batchRec(A, 1, {}) }, 'a batch');
    const g = new CliGit(d);
    expect([await g.parent(root), await g.parent(c1)]).toEqual([undefined, root]);
    expect(await g.changes(root)).toEqual([{ path: adr, status: 'A' }, { path: START, status: 'A' }]);
    expect([await g.show(root, TRACKING), await g.show(c1, 'docs/governance/metadata.md'), await g.show(c3, 'no/such.md')]).toEqual([undefined, undefined, undefined]);
    const r = new TableReader(g);
    for (const t of [await r.at(root), await r.on(root), await r.at(c1), await r.at(c2), await r.on(c1)]) expect(t).toBe(NO_TABLE);
    expect([(await r.at(c3)).effectivity('koine'), (await r.on(c2)).stage('koine')]).toEqual(['影子', '0.3']);
    const m = await readMerge(spec, g, root, undefined);
    expect([m.readings.map(x => x.path), m.adrs]).toEqual([[START], [{ path: adr, concludes: ['OD-D282'] }]]);
  });

  it('design row 7 (ii): with every read good, the tick and the self-check give what they gave before the fix (the output is written to T08_COMPARE_OUT when it is set)', LIMIT, async () => {
    const w = world({ criteria: { [A]: ['D1', 'D2'] } });
    const adr = 'docs/decisions/0084-x.md';
    const moved = 'progress/history/koine/2026-12-05-a05-t00-batch1-moved.md';
    const out: [string, unknown][] = [];
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.m.merge({ [START]: startRec(A, { denominators: { D2: 4 }, resolves: ['OD-D276'] }) });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'], criteria_progress: { D2: '1/4' } }) });
    out.push(['tick', await w.rc.tick()]);
    w.m.merge({ [adr]: rec({ status: '已接受', concludes: ['OD-D282'] }), [KSTART]: startRec(K) });
    w.m.direct({ 'README.md': 'koine, straight on main\n' });
    w.m.merge({ [adr]: rec({ status: '已接受', concludes: ['OD-D282', 'OD-D283'] }) });
    w.m.rename(B1, moved, batchRec(A, 1, { criteria_checked: ['D1'], criteria_progress: { D2: '1/4' }, resolves: ['DD-205'] }));
    w.m.merge({ 'progress/history/koine/2026-12-06-a05-t00-close.md': rec({ kind: 'close', date: '2026-12-06', task: A, batch: 2, closes: true, result: 'PASS', criteria_checked: ['D2'] }) });
    w.table({ koine: '台账', krepi: '影子' });
    w.m.merge({ 'progress/history/krepi/2026-12-06-f03-t05-batch1.md': batchRec(K, 1, { criteria_checked: ['D1'] }) });
    out.push(['tick', await w.rc.tick()]);
    // what the ledger holds of the reconciler (the signature and the chain left out: the agent's key is new each run)
    out.push(['events', w.written().map(({ sig: _sig, hash: _hash, prev: _prev, ...e }) => e)]);
    const check = await w.rc.selfCheck();
    out.push(['self-check', check]);
    const again = await recompute({
      spec, git: new CliGit(w.m.clone), events: w.server.events, planAt: () => w.plan, findingsAt: () => ({ assignees: () => undefined }),
      effectiveDay: undefined, start: w.since, through: w.rc.reconciledThrough() as string, base: w.state()?.base,
    });
    out.push(['recompute', again]);
    out.push(['state', w.state()]);
    if (process.env.T08_COMPARE_OUT) writeFileSync(process.env.T08_COMPARE_OUT, `${JSON.stringify(out, null, 1)}\n`);
    expect(check).toEqual({ ok: true, problems: [] });
    expect(again).toEqual([]);
    expect(w.state()?.alarms).toEqual({});
    expect(w.rc.reconciledThrough()).toBe(w.m.head());
    expect(w.rc.recordedIn('OD-D283')).toBe(adr);
  });
});

describe('a stage plan main lists and git does not read (koine/0.3/A05/T09 D1 (iii), D2, D3; DD-453)', () => {
  const PLAN = 'plans/koine-0.3.md';
  const CLOSE = 'progress/history/koine/2026-12-06-a05-t00-close.md';
  const planText = (criteria: string[]) => stagePlanText('koine', '0.3', [{ id: A, criteria }]);
  const OVERVIEW = readFileSync(new URL('../fixtures/import/progress/README.md', import.meta.url), 'utf8');
  /** The world with the plan read from main, as the agent wires it (ledger/reconcile/views.ts); `process()`: a new agent process, nothing read yet. */
  const planned = () => {
    const w = world({ before: m => m.merge({ 'progress/README.md': OVERVIEW, [PLAN]: planText(['D1', 'D2']) }) });
    const process = () => new Reconciler({ ...w.deps, ...reconcileViews(w.m.clone, () => spec, () => tableSpecOf(METADATA, '0'.repeat(40))) });
    return { ...w, process };
  };
  const unread = (c: string, blob: string) => `${PLAN} at ${c.slice(0, 8)}: ls-tree lists its blob ${blob}, and cat-file does not read it`;

  it('the tick stops before the commit with the alarm git, nothing written; the plan back, the next round writes it, and a close after it is judged on the plan', LIMIT, async () => {
    const w = planned();
    const rc = w.process();
    await rc.tick();
    // the commit changes the plan: the close below needs the criteria it gives
    const c = w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }), [PLAN]: planText(['D1', 'D2', 'D3']) });
    git(w.m.clone, 'fetch', '-q', 'origin');
    const h = hideObject(w.m.clone, `${c}:${PLAN}`);
    expect(await rc.tick()).toEqual({ reconciled: 0, closed: 0, stopped: 'git' });
    expect(w.state()?.alarms.git).toMatchObject({ code: 'git', reason: expect.stringContaining(`${c.slice(0, 8)}: the plan does not read: git cat-file --batch: exit 0: ${unread(c, h.id)}`) });
    expect(rc.reconciledThrough()).toBe(w.since);
    expect(w.written()).toEqual([]);
    h.back();
    expect(await rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect(w.state()?.alarms.git).toBeUndefined();
    const c2 = w.m.merge({ [CLOSE]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 2, closes: true, result: 'PASS', criteria_checked: ['D3'] }) });
    expect(await rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect(rc.reconciledThrough()).toBe(c2);
    expect(w.brief()).toContainEqual(['claim.confirm', A, 'close']);
    expect(await rc.selfCheck()).toEqual({ ok: true, problems: [] });
  });

  it('the self-check says the claims cannot be computed again, with the commit and the path, and tells no difference; the plan back, it finds none', LIMIT, async () => {
    const w = planned();
    const c = w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }), [PLAN]: planText(['D1', 'D2', 'D3']) });
    w.m.merge({ [CLOSE]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 2, closes: true, result: 'PASS', criteria_checked: ['D2', 'D3'] }) });
    expect(await w.process().tick()).toEqual({ reconciled: 2, closed: 0 });
    const h = hideObject(w.m.clone, `${c}:${PLAN}`);
    const rc = w.process();
    const r = await rc.selfCheck();
    expect(r).toMatchObject({ ok: false, problems: [], notComputed: expect.stringMatching(/^the claims cannot be computed again from /) });
    expect(r.notComputed).toContain(`${c.slice(0, 8)}: `);
    expect(r.notComputed).toContain(unread(c, h.id));
    expect(w.state()?.alarms['self-check']).toMatchObject({ code: 'not-computed' });
    h.back();
    expect(await rc.selfCheck()).toEqual({ ok: true, problems: [] });
  });
});

describe('the plan is read for the stages of the table a commit is reconciled on (koine/0.3/A05/T10 D1 (vi), D4; DD-381)', () => {
  const OVERVIEW = readFileSync(new URL('../fixtures/import/progress/README.md', import.meta.url), 'utf8');
  /** The overview with koine at `stage`. */
  const overview = (stage: string) => OVERVIEW.replaceAll('koine-0.3.md', `koine-${stage}.md`).replaceAll('koine 0.3', `koine ${stage}`);
  const NEXT = 'koine/0.4/A00/T00';
  const CLOSE = { 'progress/history/koine/2026-12-06-a05-t00-close.md': rec({ kind: 'close', date: '2026-12-06', task: A, batch: 1, closes: true, result: 'PASS', criteria_checked: ['D1'] }) };
  /** An instantiation of koine 0.4: its plan, the overview and koine's row of the effectivity table. */
  const INSTANTIATION = {
    'progress/README.md': overview('0.4'), 'plans/koine-0.4.md': stagePlanText('koine', '0.4', [{ id: NEXT, criteria: ['D1'] }]), 'docs/governance/tracking.md': tracking({ koine: '台账' }, { koine: '0.4' }),
    'progress/history/koine/2026-12-06-koine-0.4-instantiation.md': rec({ kind: 'instantiation', date: '2026-12-06' }),
  };
  /** koine on the ledger at 0.3 with A's start effective; `process()`: a new agent process with the views as the agent wires them (ledger/reconcile/views.ts). */
  const real = () => {
    const w = world({
      effectivity: { koine: '台账' },
      before: m => {
        m.merge({ 'progress/README.md': overview('0.3'), 'plans/koine-0.3.md': stagePlanText('koine', '0.3', [{ id: A, criteria: ['D1'] }, { id: B, criteria: ['D1'] }]) });
        m.merge({ [START]: startRec(A) });
      },
    });
    w.server.inject({
      id: 'import-000001', type: 'claim.confirm', project: 'koine', subject: A, expect: 0, mode: 'ledger', source: 'reconciler', actor: RECONCILER_ACTOR, at: ROOT_TIME,
      payload: { claim: 'start', record: START, values: {}, commit: w.since }, sig: `${'A'.repeat(86)}==`,
    });
    const views = () => reconcileViews(w.m.clone, () => spec, () => undefined);
    return { ...w, views, process: () => new Reconciler({ ...w.deps, ...views() }) };
  };
  const task = (w: ReturnType<typeof real>) => {
    const { closed, result, checked } = w.projection().groups.main.tasks[A];
    return { closed, result, checked };
  };

  it('the merge of an instantiation holds the close record of a task of the old stage: reconciled, and the task is COMPLETE; the self-check, a rebuilt state and the review compute it the same', LIMIT, async () => {
    const w = real();
    const c = w.m.merge({ ...INSTANTIATION, ...CLOSE });
    const rc = w.process();
    expect(await rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect([rc.reconciledThrough(), w.state()?.alarms]).toEqual([c, {}]);
    expect(w.written().slice(1).map(e => [e.type, e.subject, payload(e).claim ?? null, payload(e).commit])).toEqual([
      ['claim.confirm', A, 'checked', c], ['record.merged', 'progress/history/koine/2026-12-06-a05-t00-close.md', null, c],
      ['record.merged', 'progress/history/koine/2026-12-06-koine-0.4-instantiation.md', null, c], ['claim.confirm', A, 'close', c],
    ]);
    expect(task(w)).toEqual({ closed: true, result: 'PASS', checked: ['D1'] });
    // the hourly check of a new process, and the state rebuilt after it was lost (nothing written)
    expect(await w.process().selfCheck()).toEqual({ ok: true, problems: [] });
    const n = w.server.events.length;
    const again = lost({ ...w, deps: { ...w.deps, ...w.views() } });
    expect(await again.rc.tick()).toEqual({ reconciled: 0, closed: 0 });
    expect([again.rc.reconciledThrough(), again.state()?.alarms, w.server.events.length]).toEqual([c, {}, n]);
    // the periodic review's recompute (ledger/review/review.ts), with views of its own
    expect(await recompute({ spec, git: new CliGit(w.m.clone), events: w.server.events, ...w.views(), effectiveDay: undefined, start: w.since, through: c, base: w.state()?.base, tables: new TableReader(new CliGit(w.m.clone)) })).toEqual([]);
    // the next commit is on the new stage's table
    const c2 = w.m.merge({ 'progress/history/koine/2026-12-07-a00-t00-start.md': startRec(NEXT) });
    expect(await rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect([rc.reconciledThrough(), w.projection().groups.main.tasks[NEXT].start]).toEqual([c2, 'effective']);
  });

  it('kept: a stage of the table without a plan page at the commit stays unknown, and the close waits for it with plan-unknown', LIMIT, async () => {
    const w = real();
    git(w.m.work, 'rm', '-q', 'plans/koine-0.3.md');
    w.m.merge({ ...INSTANTIATION, ...CLOSE });
    expect(await w.process().tick()).toEqual({ reconciled: 0, closed: 0, stopped: 'plan-unknown' });
    expect(w.state()?.alarms.main).toMatchObject({ code: 'plan-unknown' });
  });

  it('kept: with the overview and the table at one stage, the events, the state and the self-check are what they were before the fix (written to T10_COMPARE_OUT when it is set)', LIMIT, async () => {
    const w = real();
    const rc = w.process();
    const out: [string, unknown][] = [];
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['OD-D276'] }) });
    out.push(['tick', await rc.tick()]);
    w.m.merge({ ...CLOSE, 'progress/history/koine/2026-12-05-a05-t01-start.md': startRec(B) });
    w.m.direct({ 'README.md': 'koine, straight on main\n' });
    w.m.merge({ 'progress/history/koine/2026-12-06-a05-t01-close.md': rec({ kind: 'close', date: '2026-12-06', task: B, batch: 1, closes: true, result: 'QUALIFIED', criteria_checked: ['D1'] }) });
    out.push(['tick', await rc.tick()]);
    // the signature and the chain left out: the agent's key is new each run
    out.push(['events', w.written().map(({ sig: _sig, hash: _hash, prev: _prev, ...e }) => e)]);
    const check = await rc.selfCheck();
    out.push(['self-check', check], ['state', w.state()]);
    if (process.env.T10_COMPARE_OUT) writeFileSync(process.env.T10_COMPARE_OUT, `${JSON.stringify(out, null, 1)}\n`);
    expect(check).toEqual({ ok: true, problems: [] });
    expect([w.state()?.alarms, rc.reconciledThrough(), task(w).closed, w.projection().groups.main.tasks[B].result]).toEqual([{}, w.m.head(), true, 'QUALIFIED']);
  });
});

describe('the time of a self-check that finds the same difference again (koine/0.3/A05/T10 D1 (vii), D4; DD-454)', () => {
  it('each check is saved, so a new process reads the last one\'s time; the alarm keeps its first time and is logged once', LIMIT, async () => {
    const w = world({ criteria: { [A]: ['D1'] } });
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const events = w.store.mirror().map(e => ({ ...e }));
    const i = events.findIndex(e => e.source === 'reconciler' && e.type === 'claim.confirm');
    events[i] = { ...events[i], payload: { ...payload(events[i]), values: { x: 1 } } };
    w.tamper(events);
    const saved: (string | undefined)[] = [];
    const shown: (string | undefined)[] = [];
    for (let n = 0; n < 3; n++) {
      expect((await w.rc.selfCheck()).problems).toHaveLength(1);
      saved.push(w.state()?.check?.at);
      shown.push(w.rc.status()?.check?.at);
    }
    expect(new Set(shown).size).toBe(3);
    expect(saved).toEqual(shown);
    expect(new Reconciler({ ...w.deps }).status()?.check).toEqual(w.rc.status()?.check);
    expect(w.state()!.alarms['self-check']!.at < saved[2]!).toBe(true);
    expect(w.logs.filter(l => l.includes('"self-check"'))).toHaveLength(1);
  });
});

describe('an error thrown in a round that has no alarm of its own (koine/0.4/A05/T01 D4; DD-530)', () => {
  const START2 = 'progress/history/koine/2026-12-04-a05-t01-start.md';
  /** The alarms that say `unexpected` in the log. */
  const told = (w: ReturnType<typeof world>) => w.logs.filter(l => l.includes('"unexpected"'));

  it('a view that throws while a commit\'s events are computed: the round ends with the alarm `unexpected`, which names the commit; told once, beside the others\'; a new process goes on from it; gone once the commit is written', LIMIT, async () => {
    let bad: string | undefined;
    const w = world({
      planAt: (commit): ReconcilePlan => {
        if (commit === bad) throw new Error('no plan in this test');
        return { ...samplePlan({ slots: [A, B], complete: [A, B] }), criteria: () => undefined, cancelled: () => false };
      },
      pulls: { closedUnmerged: async () => { throw new Error('GitHub /repos/x/pulls: 401'); }, openFiles: async () => new Set() },
    });
    await w.rc.tick();
    const c1 = w.m.merge({ [START]: startRec(A) });
    bad = w.m.merge({ [START2]: startRec(B) });
    const others = w.state()!.alarms;
    expect(Object.keys(others)).toEqual(['github']);
    // the first commit is counted, the second holds
    expect(await w.rc.tick()).toEqual({ reconciled: 1, closed: 0, stopped: 'unexpected' });
    expect(w.rc.reconciledThrough()).toBe(c1);
    const alarms = { ...others, unexpected: { code: 'unexpected', reason: `${bad.slice(0, 8)}: no plan in this test`, at: expect.any(String) } };
    expect(w.rc.status()?.alarms).toEqual(alarms);
    // again each round, neither logged nor saved again; the mirror and the reconciler in turn come to an end
    const saved = w.state();
    let turns = 0;
    await alternate({ tick: async () => (turns++, { imported: [], mirrored: 0 }) }, w.rc, 10);
    expect([turns, w.state() === saved, told(w)]).toEqual([1, true, [`ledger reconciler: "unexpected" "${bad.slice(0, 8)}: no plan in this test"`]]);
    // the agent started again on that state
    const rc = new Reconciler(w.deps);
    expect(rc.status()?.alarms).toEqual(saved!.alarms);
    expect((await rc.tick()).stopped).toBe('unexpected');
    expect([rc.status()?.alarms, told(w).length]).toEqual([saved!.alarms, 1]);
    const c2 = bad;
    bad = undefined;
    expect(await rc.tick()).toEqual({ reconciled: 1, closed: 0 });
    expect(w.state()?.alarms).toEqual(others);
    expect(w.brief()).toEqual([['claim.confirm', A, 'start'], ['record.merged', START, null], ['claim.confirm', B, 'start'], ['record.merged', START2, null]]);
    expect(rc.reconciledThrough()).toBe(c2);
    expect(await rc.selfCheck()).toEqual({ ok: true, problems: [] });
  });

  it('one thrown past main, at a pull request closed without a merge: its alarm is not taken back by the commits that go well meanwhile, and goes when the pull request is read', LIMIT, async () => {
    let step = '';
    let broken = true;
    const w = world({
      git: g => ({
        remoteMain: () => ((step = 'main'), g.remoteMain()), fetch: () => g.fetch(), head: () => g.head(), firstParents: (a, b) => g.firstParents(a, b),
        changes: c => g.changes(c), show: (c, p) => g.show(c, p), parent: c => g.parent(c), isAncestor: (a, b) => g.isAncestor(a, b), commitTime: c => g.commitTime(c), has: c => g.has(c),
      }),
      pulls: { closedUnmerged: async () => ((step = 'pulls'), [{ number: 950, closedAt: '2026-12-06T09:30:00Z', files: [B2] }]), openFiles: async () => new Set() },
    });
    const { write } = w.deps;
    w.deps.write = compute => (broken && step === 'pulls' ? Promise.reject(new Error('the agent stopped')) : write(compute));
    w.propose(A, 'checked', B2, { criteria_checked: ['D2'] });
    expect(await w.rc.tick()).toEqual({ reconciled: 0, closed: 0, stopped: 'unexpected' });
    const alarm = w.state()!.alarms;
    expect(alarm).toEqual({ unexpected: { code: 'unexpected', reason: 'koine#950, closed without a merge: the agent stopped', at: expect.any(String) } });
    w.m.merge({ [START]: startRec(A) });
    expect(await w.rc.tick()).toEqual({ reconciled: 1, closed: 0, stopped: 'unexpected' });
    expect([w.state()!.alarms, told(w).length]).toEqual([alarm, 1]);
    broken = false;
    expect(await w.rc.tick()).toEqual({ reconciled: 0, closed: 1 });
    expect(w.state()!.alarms).toEqual({});
    expect(w.brief().at(-1)).toEqual(['claim.reject', A, 'checked']);
  });

  it('a state that does not save: the round still ends well, the alarm in the status and what does not save in the log, once; saved again, the state holds the commits and no alarm, and nothing was written twice', LIMIT, async () => {
    const w = world();
    await w.rc.tick();
    const { save } = w.deps.state;
    w.deps.state.save = () => { throw new Error('no space left on device'); };
    const c = w.m.merge({ [START]: startRec(A) });
    const at = c.slice(0, 8);
    expect(await w.rc.tick()).toEqual({ reconciled: 1, closed: 0, stopped: 'unexpected' });
    expect(w.rc.status()?.alarms).toMatchObject({ unexpected: { reason: `${at}: no space left on device` } });
    const logs = [`ledger reconciler: "unexpected" "${at}: no space left on device"`, 'ledger reconciler: the state with that alarm does not save: "no space left on device"'];
    expect(w.logs).toEqual(logs);
    await w.rc.tick();
    expect([w.logs, Object.keys(w.rc.status()!.alarms), w.state()!.through === c]).toEqual([logs, ['unexpected'], false]);
    w.deps.state.save = save;
    expect(await w.rc.tick()).toEqual({ reconciled: 0, closed: 0 });
    expect(w.state()).toMatchObject({ through: c, alarms: {} });
    expect(w.brief()).toEqual([['claim.confirm', A, 'start'], ['record.merged', START, null]]);
  });
});
