// The reconciler (koine/0.3/A05/T01 batch 1: D1 and D2; the start record's inventory,
// progress/data/koine-0.3/a05-t01-inventory.tsv, rows no 1–34). Main is a temporary repository whose
// commits merge pull requests the way GitHub does (`--no-ff`, the first parent is main); the
// reconciler reads its own clone, and writes through the real ledger agent (its runInternal) into the
// in-memory stand-in of the server's ledger paths (agent-fixture.ts). Sessions' pending claims are
// stored straight into that stand-in, as another writer's.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { verifyEvent } from '../../ledger/agent/sign.ts';
import { Store } from '../../ledger/agent/store.ts';
import { decideMerge, emptyCarry, pendingClaims, type ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit, type ReconcileGit } from '../../ledger/reconcile/git.ts';
import type { ClosedPull, PullsReader } from '../../ledger/reconcile/github.ts';
import { githubPulls } from '../../ledger/reconcile/github.ts';
import { readMerge, recompute, Reconciler, RECONCILER_ACTOR, type ReconcileState } from '../../ledger/reconcile/reconcile.ts';
import { Extras, KNOWN, snapshotFiles, type ExportView } from '../../ledger/export/snapshot.ts';
import { isOld, readRecord } from '../../ledger/reconcile/records.ts';
import { dispositionGuard, hasDecisionBasis, type LedgerState } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { A, ACTOR, FakeServer, sampleEffectivity, samplePlan, spec } from './agent-fixture.ts';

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

/** A record's text: its YAML head (each value as JSON, which YAML reads alike) and a body. */
const rec = (head: Record<string, unknown>, body = '# 记录\n') => `---\n${Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}`;

/** koine's main: a work tree that merges pull requests into a bare origin, and the agent's clone of it. */
class Main {
  readonly work: string;
  readonly origin: string;
  readonly clone: string;
  private n = 0;
  constructor() {
    const d = tmp();
    this.origin = path.join(d, 'origin.git');
    this.work = path.join(d, 'work');
    this.clone = path.join(d, 'clone');
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', this.origin], { env: GIT_ENV });
    execFileSync('git', ['clone', '-q', this.origin, this.work], { env: GIT_ENV, stdio: 'ignore' });
    git(this.work, 'checkout', '-q', '-b', 'main');
    this.write({ 'README.md': 'koine\n' });
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', 'root');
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
  /** A pull request that adds or changes these files, merged with `--no-ff`; returns the merge commit. */
  merge(files: Record<string, string>): string {
    const branch = `pr-${++this.n}`;
    git(this.work, 'checkout', '-q', '-b', branch, 'main');
    this.write(files);
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', `change ${this.n}`);
    git(this.work, 'checkout', '-q', 'main');
    git(this.work, 'merge', '-q', '--no-ff', '-m', `Merge pull request #${this.n}`, branch);
    git(this.work, 'push', '-q', 'origin', 'main');
    return this.head();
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
  effectivity?: Record<string, LedgerState>;
  slots?: string[];
  complete?: string[];
  criteria?: Record<string, string[]>;
  cancelled?: string[];
  planUnknown?: boolean;
  assignees?: Record<string, string[]>;
  effectiveDay?: string;
  pulls?: PullsReader;
  git?: (g: ReconcileGit) => ReconcileGit;
}

/** The reconciler on a temporary main, writing through a real agent into the stand-in ledger. */
function world(o: WorldOptions = {}) {
  const m = new Main();
  const since = m.head();
  const dir = tmp();
  const server = new FakeServer();
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const store = new Store(path.join(dir, 'state'));
  let t = 0;
  let id = 0;
  const now = () => `2026-12-06T10:${String(t++ % 60).padStart(2, '0')}:00Z`;
  const effectivity = sampleEffectivity(o.effectivity ?? { koine: '影子', krepi: '影子' });
  const agent = new Agent({
    spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan(), effectivity, now,
    newId: () => `agent-rc-${String(++id).padStart(6, '0')}`,
  });
  const plan: ReconcilePlan = o.planUnknown
    ? { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined, criteria: () => undefined, cancelled: () => undefined }
    : { ...samplePlan({ slots: o.slots ?? [A, B], complete: o.complete ?? [A, B] }), criteria: task => o.criteria?.[task], cancelled: task => (o.cancelled ?? []).includes(task) };
  let saved: ReconcileState | undefined;
  const logs: string[] = [];
  const cli = new CliGit(m.clone);
  const rc = new Reconciler({
    spec: () => spec, git: o.git ? o.git(cli) : cli, pulls: o.pulls, events: () => store.mirror(),
    write: compute => agent.runInternal('reconciler', RECONCILER_ACTOR, compute), planAt: () => plan,
    findings: { assignees: f => o.assignees?.[f] }, effectivity, stage: p => ({ koine: '0.3', krepi: '0.1' } as Record<string, string>)[p],
    effectiveDay: () => o.effectiveDay, state: { load: () => saved, save: s => (saved = JSON.parse(JSON.stringify(s)) as ReconcileState) },
    since, now, log: x => logs.push(x),
  });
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
  return { m, since, server, store, agent, rc, publicKey, propose, written, brief, projection, logs, state: () => saved, plan };
}

const startRec = (task = A, extra: Record<string, unknown> = {}) => rec({ kind: 'start', date: '2026-12-04', task, baseline: ['koine@3191947d'], ...extra });
const batchRec = (task: string, batch: number, extra: Record<string, unknown>) => rec({ kind: 'batch', date: '2026-12-05', task, batch, ...extra });

// --- D1: the reconciler -----------------------------------------------------------------------

describe('following main (no 1–3)', () => {
  it('walks the first-parent history from reconciled_through, one commit at a time; one round can cross several merges (no 1)', LIMIT, async () => {
    const w = world();
    const c1 = w.m.merge({ [START]: startRec() });
    expect((await w.rc.tick()).reconciled).toBe(1);
    expect(w.rc.reconciledThrough()).toBe(c1);
    const c2 = w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const c3 = w.m.direct({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    expect((await w.rc.tick()).reconciled).toBe(2);
    expect(w.rc.reconciledThrough()).toBe(c3);
    // each event names the commit that merged its record
    const commits = w.written().filter(e => e.type === 'record.merged').map(e => (e.payload as Record<string, string>).commit);
    expect(commits).toEqual([c1, c2, c3]);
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
    expect((w.written()[4].payload as Record<string, unknown>).values).toEqual({ criteria_checked: ['D1'] });
  });
  it('asks with ls-remote each round and fetches only when main moved (no 3)', LIMIT, async () => {
    const calls: string[] = [];
    const w = world({
      git: g => ({
        remoteMain: () => (calls.push('ls-remote'), g.remoteMain()), fetch: () => (calls.push('fetch'), g.fetch()), head: () => g.head(),
        firstParents: (a, b) => g.firstParents(a, b), changes: c => g.changes(c), show: (c, p) => g.show(c, p), parent: c => g.parent(c),
      }),
    });
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote']);
    w.m.merge({ [START]: startRec() });
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote', 'ls-remote', 'fetch']);
    await w.rc.tick();
    expect(calls).toEqual(['ls-remote', 'ls-remote', 'fetch', 'ls-remote']);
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
    const merged = w.written().filter(e => e.type === 'record.merged').map(e => (e.payload as Record<string, string>).commit);
    expect(merged).toEqual([c1, c2, c3]);
    // only the new values, each confirmed with the commit that appended it; old ones not again
    const finds = w.written().filter(e => e.type === 'claim.confirm').map(e => [e.subject, (e.payload as Record<string, string>).commit]);
    expect(finds).toEqual([['DD-205', c1], ['DD-206', c2], ['DD-207', c3]]);
  });
});

describe('pull requests closed without a merge (no 7)', () => {
  const pulls = (closed: ClosedPull[], open: string[] = []): PullsReader & { asked: (string | undefined)[] } => {
    const asked: (string | undefined)[] = [];
    return {
      asked,
      closedUnmerged: async since => (asked.push(since), closed.filter(p => since === undefined || p.closedAt > since)),
      openFiles: async () => new Set(open),
    };
  };
  it('rejects a pending claim of a record the closed pull request changed, proposed before it closed, unless an open one changes the record; then reads after the last close', LIMIT, async () => {
    const p = pulls([{ number: 950, closedAt: '2026-12-06T09:30:00Z', files: [START, B1, B2] }], [B2]);
    const w = world({ pulls: p });
    w.propose(A, 'start', START, {}); // 09:01
    w.propose(A, 'checked', B2, { criteria_checked: ['D2'] }); // 09:02, but an open pull request changes B2
    await w.rc.tick();
    expect(w.written()).toHaveLength(1);
    expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: A, payload: { claim: 'start', record: START, reason: 'the pull request koine#950 was closed without merging' } });
    expect(w.state()?.closedAt).toBe('2026-12-06T09:30:00Z');
    await w.rc.tick();
    expect(p.asked).toEqual([undefined, '2026-12-06T09:30:00Z']);
    expect(w.written()).toHaveLength(1);
  });
  it('a claim proposed after the close (the record reopened in a new pull request) is not rejected; a refused token is an alarm, not a rejection', LIMIT, async () => {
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
    expect(w2.state()?.alarm).toMatchObject({ code: 'github' });
  });
  it('the GitHub reader keeps closed pull requests without a merge after the last one handled, with their files, oldest first', async () => {
    const pages: Record<string, unknown> = {
      '/repos/casxi-lab/koine/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=1': [
        { number: 3, closed_at: '2026-12-06T10:00:00Z', merged_at: null, updated_at: '2026-12-06T10:00:00Z' },
        { number: 2, closed_at: '2026-12-06T09:00:00Z', merged_at: '2026-12-06T09:00:00Z', updated_at: '2026-12-06T09:00:00Z' },
        { number: 1, closed_at: '2026-12-06T08:00:00Z', merged_at: null, updated_at: '2026-12-06T08:00:00Z' },
      ],
      '/repos/casxi-lab/koine/pulls/3/files?per_page=100&page=1': [{ filename: START }],
      '/repos/casxi-lab/koine/pulls/1/files?per_page=100&page=1': [{ filename: B1 }],
    };
    const seen: string[] = [];
    const f = (async (url: string, init: RequestInit) => {
      const u = new URL(url);
      seen.push((init.headers as Record<string, string>).authorization);
      const body = pages[u.pathname + u.search];
      return { ok: body !== undefined, status: body === undefined ? 404 : 200, json: async () => body };
    }) as unknown as typeof fetch;
    const r = githubPulls({ repo: 'casxi-lab/koine', token: 'tok', fetch: f });
    expect(await r.closedUnmerged('2026-12-06T07:00:00Z')).toEqual([
      { number: 1, closedAt: '2026-12-06T08:00:00Z', files: [B1] }, { number: 3, closedAt: '2026-12-06T10:00:00Z', files: [START] },
    ]);
    expect(await r.closedUnmerged('2026-12-06T08:00:00Z')).toEqual([{ number: 3, closedAt: '2026-12-06T10:00:00Z', files: [START] }]);
    expect(seen.every(h => h === 'Bearer tok')).toBe(true);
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
    expect((w.written()[0].payload as Record<string, unknown>).commit).toBe(c);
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
      'progress/history/krepi/2026-12-05-f03-t05-start.md': startRec(K),
      'progress/history/koine/2026-11-20-a05-t00-start.md': startRec('koine/0.2/A05/T00'),
    });
    await w.rc.tick();
    // the koine record is merged, but its task is of 0.2, not the current stage
    expect(w.brief()).toEqual([['record.merged', 'progress/history/koine/2026-11-20-a05-t00-start.md', null]]);
  });
});

describe('plan changes (no 10, 11, 29)', () => {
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
    expect(u.state()?.alarm?.code).toBe('plan-unknown');
  });
  it('criteria_reopened: the reconciler confirms the record for each task it names, and the criteria are unchecked until a later record checks them again', LIMIT, async () => {
    const w = world();
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    w.m.merge({ [pc]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] }) });
    await w.rc.tick();
    const reopen = w.written().find(e => (e.payload as Record<string, unknown>).claim === 'merged');
    expect(reopen).toMatchObject({ type: 'claim.confirm', subject: A, payload: { record: pc, values: { criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] } } });
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1']);
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
  });
});

describe('the guards when the record merges (no 13, 14, 34)', () => {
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
});

describe('the hourly self-check and the replay (no 14, 15)', () => {
  it('computes each commit\'s events again from main and finds none different; a changed event is a difference and an alarm', LIMIT, async () => {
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
      spec, git: new CliGit(w.m.clone), events: w.server.events, planAt: () => w.plan, findings: { assignees: () => undefined },
      effectivity: sampleEffectivity({ koine: '影子' }), stage: () => '0.3', effectiveDay: undefined, start: w.since, through: w.rc.reconciledThrough() as string,
    });
    expect(again).toEqual([]);
    // an event changed in the ledger (a forged value) is found
    const i = w.server.events.findIndex(e => e.source === 'reconciler' && (e.payload as Record<string, unknown>).claim === 'progress');
    w.server.events[i] = { ...w.server.events[i], payload: { ...(w.server.events[i].payload as object), values: { criteria_progress: { D2: '4/4' } } } } as LedgerEvent;
    const tampered = await recompute({
      spec, git: new CliGit(w.m.clone), events: w.server.events, planAt: () => w.plan, findings: { assignees: () => undefined },
      effectivity: sampleEffectivity({ koine: '影子' }), stage: () => '0.3', effectiveDay: undefined, start: w.since, through: w.rc.reconciledThrough() as string,
    });
    expect(tampered).toHaveLength(1);
    expect(tampered[0]).toMatch(/event 2: the ledger holds .*4\/4.*main gives .*1\/4/);
  });
  it('commits reconciled before a project\'s cutover are computed again without the new guards (their events\' mode tells)', LIMIT, async () => {
    const rows: Record<string, LedgerState> = { koine: '影子' };
    const w = world({ effectivity: rows, complete: [], slots: [] });
    w.m.merge({ [START]: startRec(A) });
    await w.rc.tick();
    expect(w.brief()[0]).toEqual(['claim.confirm', A, 'start']);
    rows.koine = '台账'; // the cutover
    expect((await w.rc.selfCheck()).problems).toEqual([]);
  });
  it('the replay of a range serves the import: readMerge and decideMerge from an empty ledger give the claims of every record', LIMIT, async () => {
    const m = new Main();
    const since = m.head();
    m.merge({ [START]: startRec(A) });
    const c = m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const g = new CliGit(m.clone);
    execFileSync('git', ['-C', m.clone, 'fetch', '-q', 'origin'], { env: GIT_ENV });
    const plan: ReconcilePlan = { ...samplePlan(), criteria: () => undefined, cancelled: () => false };
    const ctx = { spec, events: [] as LedgerEvent[], state: replay(spec, []), effectivity: sampleEffectivity({ koine: '影子' }), stage: () => '0.3', findings: { assignees: () => undefined } };
    let carry = emptyCarry();
    const all: string[] = [];
    for (const commit of await g.firstParents(since, c)) {
      const d = decideMerge(ctx, await readMerge(spec, g, commit, plan, undefined), carry);
      if (d.kind !== 'write') throw new Error('held');
      carry = d.carry;
      all.push(...d.drafts.map(x => `${x.type} ${x.subject}`));
    }
    expect(all).toEqual([`claim.confirm ${A}`, `record.merged ${START}`, `claim.confirm ${A}`, `record.merged ${B1}`]);
  });
});

describe('HEAD.json and the state (no 16)', () => {
  it('reconciled_through is 0 before the reconciler starts and its last commit after', LIMIT, async () => {
    const w = world();
    expect(w.rc.reconciledThrough()).toBe(w.since);
    const none = new Reconciler({
      spec: () => spec, git: new CliGit(w.m.clone), events: () => [], write: async () => [], planAt: () => w.plan, findings: { assignees: () => undefined },
      effectivity: () => undefined, stage: () => undefined, effectiveDay: () => undefined, state: { load: () => undefined, save: () => undefined }, now: () => 'x',
    });
    expect(none.reconciledThrough()).toBe(0);
    const c = w.m.merge({ [START]: startRec() });
    await w.rc.tick();
    expect(w.rc.reconciledThrough()).toBe(c);
    expect(w.state()?.through).toBe(c);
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
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1', 'D2'] }) });
    await w.rc.tick();
    expect(w.brief()[0]).toEqual(['claim.confirm', A, 'checked']);
    expect(w.projection().groups.shadow.tasks[A].checked).toEqual(['D1', 'D2']);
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
    const counts = w.written().filter(e => (e.payload as Record<string, unknown>).claim === 'progress').map(e => ((e.payload as Record<string, Record<string, unknown>>).values.criteria_progress));
    expect(counts).toEqual([{ D1: '5/16' }, { D1: '9/16', D2: '1/3' }, { D1: '18/18', [`${B}#D2`]: '2/7' }]);
    expect(w.projection().groups.shadow.tasks[B].progress).toEqual({ D2: '2/7' });
  });
  it('close: closes and result, effective when every criterion is; held until a later record checks the rest (no 22)', LIMIT, async () => {
    const w = world({ criteria: { [A]: ['D1', 'D2'] } });
    const close = 'progress/history/koine/2026-12-06-a05-t00-close.md';
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }) });
    const c = w.m.merge({ [close]: rec({ kind: 'close', date: '2026-12-06', task: A, batch: 3, closes: true, result: 'PASS', criteria_checked: [] }) });
    await w.rc.tick();
    expect(w.written().some(e => (e.payload as Record<string, unknown>).claim === 'close')).toBe(false);
    expect(w.state()?.held).toHaveLength(1);
    // batch 2's record merges after the close (batch numbers do not order merges)
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    const conf = w.written().find(e => (e.payload as Record<string, unknown>).claim === 'close');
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
  it('a finding\'s disposition: resolves (OPEN or DEFERRED; listed again it confirms again and fails nothing), absorbs, rejects, defers (no 23–26)', LIMIT, async () => {
    const w = world();
    w.m.merge({ [START]: startRec(A, { absorbs: ['DD-204'], rejects: ['DD-217'], defers: ['DD-210'], resolves: ['DD-209', 'OD-D276'] }) });
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-209'], absorbs: ['DD-211'] }) }); // absorbs is not read from a batch record
    await w.rc.tick();
    const disp = w.written().filter(e => (e.payload as Record<string, unknown>).claim === 'finding').map(e => [e.subject, (e.payload as Record<string, unknown>).values]);
    expect(disp).toEqual([
      ['DD-209', { resolves: ['DD-209'] }], ['DD-204', { absorbs: ['DD-204'] }], ['DD-217', { rejects: ['DD-217'] }], ['DD-210', { defers: ['DD-210'] }],
      ['DD-209', { resolves: ['DD-209'] }],
    ]);
    expect(w.rc.recordedIn('OD-D276')).toBe(START);
  });
  it('the guards of a disposition after the cutover: assigned to the record\'s task; without a task by kind and basis; never across projects (no 27)', () => {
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
    // the basis is a decision of the project, written as an OD number or an answer number, nothing freer
    expect(hasDecisionBasis(spec, 'koine', '负责人以 OD-D282 第 2 题定')).toBe(true);
    expect(hasDecisionBasis(spec, 'koine', '负责人 OD-K40 定')).toBe(false);
    expect(hasDecisionBasis(spec, 'kyto', '照 kyto-150 的回答')).toBe(true);
    expect(hasDecisionBasis(spec, 'koine', '负责人第 3 项')).toBe(false);
    expect(hasDecisionBasis(spec, 'koine', 'koine-0.3 的计划')).toBe(false);
  });
  it('a disposition refused by the guard after the cutover is rejected, also without a pending claim', LIMIT, async () => {
    const w = world({ effectivity: { koine: '台账' }, assignees: { 'DD-204': [B] } });
    w.m.merge({ [B1]: batchRec(A, 1, { resolves: ['DD-204'] }) });
    await w.rc.tick();
    expect(w.written()[0]).toMatchObject({ type: 'claim.reject', subject: 'DD-204', payload: { claim: 'finding' } });
    expect((w.written()[0].payload as Record<string, string>).reason).toMatch(/^not-assigned/);
  });
  it('one batch, two records: each is evidence for its own keys (no 31); batch 2\'s record merged before batch 1\'s (no 32)', LIMIT, async () => {
    const w = world();
    const b1b = 'progress/history/koine/2026-12-05-a05-t00-batch1-fix.md';
    w.m.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D3'] }) });
    w.m.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'] }), [b1b]: batchRec(A, 1, { criteria_checked: ['D2'] }) });
    await w.rc.tick();
    const checks = w.written().filter(e => (e.payload as Record<string, unknown>).claim === 'checked').map(e => [(e.payload as Record<string, unknown>).record, (e.payload as Record<string, Record<string, unknown>>).values.criteria_checked]);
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

describe('where a decision is recorded (DD-222; OD-D284: derived, not stored, written into T57 by the export)', () => {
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
  it('a root commit\'s records are all added; a file a commit does not hold is undefined', LIMIT, async () => {
    const d = tmp();
    execFileSync('git', ['init', '-q', '-b', 'main', d], { env: GIT_ENV });
    mkdirSync(path.join(d, 'progress/history/koine'), { recursive: true });
    writeFileSync(path.join(d, START), startRec());
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', 'root');
    const g = new CliGit(d);
    const root = git(d, 'rev-parse', 'HEAD');
    expect(await g.parent(root)).toBeUndefined();
    expect(await g.changes(root)).toEqual([{ path: START, status: 'A' }]);
    expect(await g.show(root, 'no/such.md')).toBeUndefined();
  });
});
