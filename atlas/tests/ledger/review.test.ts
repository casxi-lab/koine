// The periodic review of the ledger (koine/0.3/A05/T01 batch 3: D4; the start record's inventory,
// progress/data/koine-0.3/a05-t01-inventory.tsv, rows no 57–64). koine is a temporary bare repository:
// main merges pull requests the way GitHub does (`--no-ff`), with koine's own metadata.md, a tracking.md
// whose effectivity table reads koine 影子, and a key directory; the reconciler writes through the real
// ledger agent into the in-memory stand-in of the server (agent-fixture.ts), and its events go to a
// `ledger` branch written as the export writes it (JCS lines, HEAD.json with reconciled_through).

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { Store } from '../../ledger/agent/store.ts';
import { publicPem } from '../../ledger/export/keys.ts';
import { eventHash } from '../../ledger/hash.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { projectionDigest } from '../../ledger/rebuild.ts';
import type { ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { CliGit } from '../../ledger/reconcile/git.ts';
import { Reconciler, RECONCILER_ACTOR, type ReconcileState } from '../../ledger/reconcile/reconcile.ts';
import { reconcileViews } from '../../ledger/reconcile/views.ts';
import { reviewDiagnostics, reviewSource } from '../../ledger/review/file.ts';
import { reviewLine, reviewMain } from '../../ledger/review/main.ts';
import { expectedTags, MERGE_QUEUE_BRANCH, notCarried, parseRemoteRefs, review, REVIEW_CODES, unexpectedRefs, type RemoteRef, type ReviewOptions } from '../../ledger/review/review.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, lastSeq, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { sync } from '../../extractor/main.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import type { Core } from '../../shared/model.ts';
import { gitSync } from '../lib/ledger-branch.ts';
import { sampleRepo } from '../lib/sample-tree.ts';
import { A, ACTOR, FakeServer, hideObject, samplePlan } from './agent-fixture.ts';
import { stagePlanText } from './plan-fixture.ts';

const LIMIT = { timeout: 60_000 };
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'rv-'));
  dirs.push(d);
  return d;
};

const GIT_ENV = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: GIT_ENV }).trim();
// Fed through stdin; gitSync kills a command that does not finish within GIT_TIMEOUT_MS and names it and its
// directory, so the directory goes as cwd rather than -C (DD-297).
const gitIn = (cwd: string, input: string, ...args: string[]) => gitSync(args, { cwd, env: GIT_ENV, input }).trim();

// The pinned copy of koine's metadata.md (DD-234: the cases do not read the page as it is now).
const METADATA = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8');
/** The overview and koine's 0.3 status page of the import's samples, for the import the command computes at the start (importAt reads them). */
const PAGES = Object.fromEntries(['progress/README.md', 'progress/projects/koine-0.3.md'].map(p => [p, readFileSync(new URL(`../fixtures/import/${p}`, import.meta.url), 'utf8')]));
/** The ledger spec of koine's metadata.md, the one the review builds from main. */
const spec = ledgerSpec(tableSpecOf(METADATA, '0'.repeat(40)));
const START = 'progress/history/koine/2026-12-04-a05-t00-start.md';
const B1 = 'progress/history/koine/2026-12-05-a05-t00-batch1.md';
const B2 = 'progress/history/koine/2026-12-05-a05-t00-batch2.md';
const PLAN_CHANGE = 'progress/history/koine/2026-12-06-a05-t00-plan-change.md';
const tracking = (rows: Record<string, string>) =>
  ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...Object.entries(rows).map(([p, s]) => `| ${p} | 0.3 | ${s} |`), ''].join('\n');
const rec = (head: Record<string, unknown>, body = '# 记录\n') => `---\n${Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}`;
const startRec = (task = A, extra: Record<string, unknown> = {}) => rec({ kind: 'start', date: '2026-12-04', task, baseline: ['koine@3191947d'], ...extra });
const batchRec = (task: string, batch: number, extra: Record<string, unknown>) => rec({ kind: 'batch', date: '2026-12-05', task, batch, ...extra });

/** A key directory's files: one row per key and its range, the last one open (`-`). */
function keyFiles(keys: { name: string; key: KeyObject; first: number; last?: number }[]): Record<string, string> {
  const rows = keys.map(k => `${k.name}\t${k.first}\t${k.last ?? '-'}\t${k.name}`);
  return {
    'atlas/ledger/keys/keys.tsv': ['key\tfirst_seq\tlast_seq\tnote', ...rows, ''].join('\n'),
    ...Object.fromEntries(keys.map(k => [`atlas/ledger/keys/${k.name}.pem`, publicPem(k.key)])),
  };
}

/** koine: a bare origin whose main merges pull requests from a work tree. */
class Koine {
  readonly origin: string;
  readonly work: string;
  private n = 0;
  constructor(files: Record<string, string>) {
    const d = tmp();
    this.origin = path.join(d, 'origin.git');
    this.work = path.join(d, 'work');
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', this.origin], { env: GIT_ENV });
    execFileSync('git', ['clone', '-q', this.origin, this.work], { env: GIT_ENV, stdio: 'ignore' });
    git(this.work, 'checkout', '-q', '-b', 'main');
    this.write({ 'README.md': 'koine\n', 'docs/governance/metadata.md': METADATA, 'docs/governance/tracking.md': tracking({ koine: '影子' }), ...files });
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', 'root');
    git(this.work, 'push', '-q', 'origin', 'main');
  }
  private write(files: Record<string, string>): void {
    for (const [p, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(this.work, p)), { recursive: true });
      writeFileSync(path.join(this.work, p), text);
    }
  }
  head(): string {
    return git(this.origin, 'rev-parse', 'main');
  }
  /** A pull request adding or changing `files`, merged with `--no-ff`: the merge commit and the pull request's own commit. */
  merge(files: Record<string, string>): { merge: string; head: string } {
    const branch = `pr-${++this.n}`;
    git(this.work, 'checkout', '-q', '-b', branch, 'main');
    this.write(files);
    git(this.work, 'add', '-A');
    git(this.work, 'commit', '-q', '-m', `change ${this.n}`);
    const head = git(this.work, 'rev-parse', 'HEAD');
    git(this.work, 'checkout', '-q', 'main');
    git(this.work, 'merge', '-q', '--no-ff', '-m', `Merge pull request #${this.n}`, branch);
    git(this.work, 'push', '-q', 'origin', 'main');
    return { merge: this.head(), head };
  }
  /** The export branch `ledger` with these events (one file per day of `at`, JCS lines) and HEAD.json; its commit. */
  ledger(events: readonly LedgerEvent[], head: Record<string, unknown>, extra: Record<string, string> = {}): string {
    const byDay = new Map<string, string>();
    for (const e of events) {
      const day = `events/${String(e.at ?? '2026-12-07').slice(0, 10)}.jsonl`;
      byDay.set(day, `${byDay.get(day) ?? ''}${jcs(e)}\n`);
    }
    const blob = (text: string) => gitIn(this.origin, text, 'hash-object', '-w', '--stdin');
    const files = [...byDay].map(([p, text]) => [p, blob(text)] as const);
    const eventsTree = gitIn(this.origin, files.map(([p, b]) => `100644 blob ${b}\t${p.slice('events/'.length)}`).join('\n'), 'mktree');
    const root = [`040000 tree ${eventsTree}\tevents`, `100644 blob ${blob(`${JSON.stringify(head)}\n`)}\tHEAD.json`, ...Object.entries(extra).map(([p, t]) => `100644 blob ${blob(t)}\t${p}`)];
    const tree = gitIn(this.origin, root.join('\n'), 'mktree');
    const commit = gitIn(this.origin, '', 'commit-tree', tree, '-m', 'ledger export');
    git(this.origin, 'update-ref', 'refs/heads/ledger', commit);
    return commit;
  }
}

/** Events chained from seq 1 (prev, hash, and `expect`), each signed with the key its seq falls to. */
function chain(events: readonly Record<string, unknown>[], keyFor: (seq: number) => KeyObject): LedgerEvent[] {
  let prev = ZERO_HASH;
  const p = emptyProjection();
  return events.map((e, i) => {
    const { seq: _s, prev: _p, hash: _h, sig: _g, ...body } = e;
    body.expect = lastSeq(spec, p, body as unknown as LedgerEvent);
    const signed = { ...body, sig: signEvent(keyFor(i + 1), body) };
    const ev = { ...signed, seq: i + 1, prev } as unknown as LedgerEvent;
    ev.hash = eventHash(ev);
    prev = ev.hash as string;
    applyEvent(spec, p, ev);
    return ev;
  });
}

let nid = 0;
const notice = (at = '2026-12-07T10:00:00Z') => ({
  id: `rv-${String(++nid).padStart(6, '0')}`, type: 'notice.send', project: 'koine', subject: 'koine', expect: 0, mode: 'shadow', source: 'session', actor: ACTOR, at,
  payload: { to: ['kalyx'], about: 'koine#1', kind: 'consult' },
});

const PLAN: ReconcilePlan = { ...samplePlan({ slots: [A], complete: [A] }), criteria: () => ['D1', 'D2'], cancelled: () => false };
const VIEWS = { views: () => ({ planAt: () => PLAN, planReady: async () => undefined, findingsAt: () => ({ assignees: () => undefined }) }), held: async () => [] };

/** The reconciler on a koine whose root holds the agent's key; its events exported with `export()`. */
function world(o: { pages?: boolean } = {}) {
  const { privateKey } = generateKeyPairSync('ed25519');
  const k = new Koine({ ...keyFiles([{ name: 'agent', key: privateKey, first: 1 }]), ...(o.pages ? PAGES : {}) });
  const since = k.head();
  const clone = path.join(tmp(), 'clone');
  execFileSync('git', ['clone', '-q', k.origin, clone], { env: GIT_ENV, stdio: 'ignore' });
  const server = new FakeServer();
  const store = new Store(path.join(tmp(), 'state'));
  let t = 0;
  let id = 0;
  const now = () => `2026-12-07T10:${String(t++ % 60).padStart(2, '0')}:00Z`;
  const agent = new Agent({ spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan(), effectivity: () => '影子', now, newId: () => `agent-rv-${String(++id).padStart(6, '0')}` });
  let saved: ReconcileState | undefined;
  const rc = new Reconciler({
    spec: () => spec, git: new CliGit(clone), events: () => store.mirror(), write: compute => agent.runInternal('reconciler', RECONCILER_ACTOR, compute),
    planAt: () => PLAN, findingsAt: () => ({ assignees: () => undefined }), effectiveDay: () => undefined,
    state: { load: () => saved, save: s => (saved = JSON.parse(JSON.stringify(s)) as ReconcileState) }, since, now,
  });
  /** Another writer's event (a session's claim, the import's), signed with the agent's key as the agent would. */
  const inject = (ev: Record<string, unknown>) => {
    const x = { ...ev, expect: server.expects(ev) };
    return server.inject({ ...x, sig: signEvent(privateKey, x) });
  };
  let at = 0;
  const propose = (subject: string, claim: string, record: string, values: Record<string, unknown>) => inject({
    id: `session-${String(++at).padStart(6, '0')}`, type: 'claim.propose', project: 'koine', subject, expect: 0, mode: 'shadow', source: 'session', actor: ACTOR,
    at: `2026-12-07T09:${String(at).padStart(2, '0')}:00Z`, payload: { claim, record, values },
  });
  /** The import's genesis fact at `since` (its id names the import's commit; ledger/import/write.ts). */
  const genesis = (source = `koine@${since.slice(0, 8)}:docs/governance/metadata.md:1`) => inject({
    id: `ig-${since.slice(0, 12)}-${String(++at).padStart(16, '0')}`, type: 'genesis', project: 'koine', subject: 'koine', expect: 0, mode: 'derived', source: 'importer',
    actor: { session: 'project', label: 'ledger-importer' }, at: '2026-12-07T08:00:00Z', payload: { fact: 'id.floor', value: { prefix: 'DD', max: 3 }, source },
  });
  /** The export: the events the server holds and HEAD.json with the reconciler's reconciled_through. */
  const exported = (events: readonly LedgerEvent[] = server.events, through: unknown = rc.reconciledThrough(events.at(-1)?.seq ?? 0)) => {
    const last = events.at(-1);
    return k.ledger(events, { seq: last?.seq ?? 0, hash: last?.hash ?? ZERO_HASH, reconciled_through: through, exported_at: '2026-12-07T11:00:00Z' });
  };
  /** The review of the export, with the world's views. */
  const run = (o: Partial<ReviewOptions> = {}) => review({ repo: k.origin, main: k.head(), ledger: git(k.origin, 'rev-parse', 'ledger'), refs: [], ...VIEWS, ...o });
  return { k, since, server, store, rc, privateKey, inject, propose, genesis, exported, run };
}

const codes = (r: { diagnostics: { level: string; code: string }[] }) => r.diagnostics.map(d => `${d.level} ${d.code}`);
const payload = (e: LedgerEvent) => e.payload as Record<string, unknown>;
/** The events with one changed, chained and signed again (a forged value with a valid chain and signature). */
const forged = (events: readonly LedgerEvent[], i: number, change: (e: LedgerEvent) => LedgerEvent, key: KeyObject) =>
  chain(events.map((e, j) => (j === i ? change(e) : e)), () => key);

describe('the workflow (no 57)', () => {
  // Read as text (only parse/ reads YAML, tests/parse/imports.test.ts): the lines that matter, comments left out.
  const text = readFileSync(new URL('../../../.github/workflows/ledger-review.yml', import.meta.url), 'utf8');
  const lines = text.split('\n').filter(l => !/^\s*#/.test(l) && l.trim() !== '');
  const block = (start: string) => {
    const i = lines.indexOf(start);
    const out: string[] = [];
    for (let j = i + 1; j < lines.length && /^\s/.test(lines[j]); j++) out.push(lines[j].trim());
    return out;
  };
  it('runs every 6 hours and by hand, on no pull request or push, reading main and ledger only, and runs the review command', () => {
    expect(block('on:')).toEqual(['schedule:', '- cron: "41 */6 * * *"', 'workflow_dispatch:']);
    expect(lines.slice(lines.indexOf('jobs:')).filter(l => /^  [a-z-]+:$/.test(l))).toEqual(['  review:']);
    expect(text).toMatch(/\n    permissions:\n      contents: read\n/);
    expect(text).toMatch(/uses: actions\/checkout@[0-9a-f]{40} # v[0-9.]+\n        with:\n          ref: main\n          fetch-depth: 0\n          persist-credentials: false\n/);
    expect(text).toMatch(/ls-remote origin > "\$RUNNER_TEMP\/ls-remote.txt"/);
    expect(text).toMatch(/run: npm run -s ledger:review -- --repo \.\. --refs "\$RUNNER_TEMP\/ls-remote.txt" --out "\$RUNNER_TEMP\/ledger-review.json"\n/);
    // the result file kept as the run's artifact, a failed run's too (review 1, low 6)
    expect(text).toMatch(/if: \$\{\{ !cancelled\(\) \}\}\n        uses: actions\/upload-artifact@[0-9a-f]{40} # v[0-9.]+\n        with:\n          name: ledger-review-\$\{\{ github.run_id \}\}-\$\{\{ github.run_attempt \}\}\n          path: \$\{\{ runner.temp \}\}\/ledger-review.json\n          if-no-files-found: warn\n          retention-days: 90\n/);
    // not required: the ruleset requires the job check of check.yml, never this one
    expect(text).not.toMatch(/pull_request|push:/);
  });
});

describe('chain and signatures (no 58)', () => {
  it('every event verifies with main\'s key for its seq; after a change of key the old events with the old key; a forged signature is an error at its line', LIMIT, async () => {
    const k1 = generateKeyPairSync('ed25519').privateKey, k2 = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'old', key: k1, first: 1, last: 2 }, { name: 'new', key: k2, first: 3 }]));
    const events = chain([notice('2026-12-06T10:00:00Z'), notice('2026-12-06T11:00:00Z'), notice(), notice()], seq => (seq <= 2 ? k1 : k2));
    const head = (evs: LedgerEvent[]) => ({ seq: evs.at(-1)!.seq, hash: evs.at(-1)!.hash, reconciled_through: 0 });
    const ok = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(events, head(events)), refs: [] });
    expect(codes(ok)).toEqual([]);
    expect(ok.counts.events).toBe(4);
    // seq 3 signed with the old key after its range closed: the signature fails there
    const bad = chain([notice('2026-12-06T10:00:00Z'), notice('2026-12-06T11:00:00Z'), notice(), notice()], seq => (seq <= 3 ? k1 : k2));
    const r = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(bad, head(bad)), refs: [] });
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.signature}`]);
    expect(r.diagnostics[0]).toMatchObject({ message: expect.stringMatching(/event 3: the signature does not verify with key new; the 2 event\(s\) from seq 3 on/), src: { path: 'events/2026-12-07.jsonl', line: 1 } });
    // a broken chain (a hash changed): the branch does not load as the export loads it
    const broken = events.map((e, i) => (i === 1 ? { ...e, hash: 'f'.repeat(64) } : e));
    const b = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(broken, head(events)), refs: [] });
    expect(codes(b)).toEqual([`error ${REVIEW_CODES.branch}`]);
    expect(b.diagnostics[0].message).toMatch(/the chain of the exported events breaks at seq 2/);
  });
  it('a key directory that does not load is an error; an event no key covers is a signature error', LIMIT, async () => {
    const k1 = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine({ ...keyFiles([{ name: 'old', key: k1, first: 1, last: 1 }]) });
    const events = chain([notice(), notice()], () => k1);
    const r = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(events, { seq: 2, hash: events[1].hash, reconciled_through: 0 }), refs: [] });
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.signature}`]);
    expect(r.diagnostics[0].message).toMatch(/no key of atlas\/ledger\/keys on main covers seq 2/);
    const k2 = new Koine({ 'atlas/ledger/keys/keys.tsv': 'key\tfirst_seq\n' });
    const r2 = await review({ repo: k2.origin, main: k2.head(), ledger: k2.ledger(events, { seq: 2, hash: events[1].hash, reconciled_through: 0 }), refs: [] });
    expect(codes(r2)).toContain(`error ${REVIEW_CODES.keys}`);
  });
});

describe('the projection replayed (no 59)', () => {
  it('replays every event into the shared projection and gives its digest; an event whose form main\'s spec refuses is an error', LIMIT, async () => {
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'agent', key, first: 1 }]));
    const events = chain([notice(), notice()], () => key);
    const r = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(events, { seq: 2, hash: events[1].hash, reconciled_through: 0 }), refs: [] });
    expect(r.digest).toBe(projectionDigest(spec, events));
    expect(codes(r)).toEqual([]);
    // an unknown key, chained and signed: the chain and the signature pass, the form does not
    const odd = chain([notice(), { ...notice(), extra: 1 }], () => key);
    const bad = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(odd, { seq: 2, hash: odd[1].hash, reconciled_through: 0 }), refs: [] });
    expect(codes(bad)).toEqual([`error ${REVIEW_CODES.form}`]);
    expect(bad.diagnostics[0]).toMatchObject({ message: 'event 2: unknown key extra (the server refuses it at its start, status 400)', src: { line: 2 } });
  });
});

describe('the claims computed again on reconciled_through (no 60)', () => {
  it('from the import\'s genesis to reconciled_through, each commit\'s events computed again equal the export\'s; a backfill is confirmed as D1 does', LIMIT, async () => {
    const w = world();
    w.genesis();
    w.propose(A, 'checked', B1, { criteria_checked: ['D1', 'D2'] });
    w.k.merge({ [START]: startRec(A, { denominators: { D2: 4 } }) });
    w.k.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'], criteria_progress: { D2: '1/9' } }) });
    // a backfill of an old record's head (ADR-0081 decision 27): its new checks are confirmed
    w.k.merge({ [B2]: batchRec(A, 2, {}) });
    w.k.merge({ [B2]: batchRec(A, 2, { criteria_checked: ['D2'] }) });
    w.k.merge({ [PLAN_CHANGE]: rec({ kind: 'plan-change', date: '2026-12-06', task: A, tasks: [A], criteria_reopened: [{ task: A, after_batch: 2, criteria: ['D2'] }] }) });
    await w.rc.tick();
    w.exported();
    const r = await w.run();
    expect(codes(r)).toEqual([]);
    expect(r).toMatchObject({ start: w.since, reconciledThrough: w.k.head(), counts: { computed: 5 } });
    // the same with the import's commit given (a ledger the import did not write)
    expect(codes(await w.run({ since: w.since }))).toEqual([]);
  });
  it('a value changed in the export (chained and signed again) is a difference: ledger-reconcile-mismatch, and the run fails', LIMIT, async () => {
    const w = world();
    w.genesis();
    w.k.merge({ [START]: startRec(A, { denominators: { D2: 4 } }) });
    w.k.merge({ [B1]: batchRec(A, 1, { criteria_checked: ['D1'], criteria_progress: { D2: '1/9' } }) });
    await w.rc.tick();
    const events = w.server.events;
    const i = events.findIndex(e => e.source === 'reconciler' && payload(e).claim === 'progress');
    w.exported(forged(events, i, e => ({ ...e, payload: { ...payload(e), values: { criteria_progress: { D2: '4/4' } } } }), w.privateKey), w.rc.reconciledThrough(events.at(-1)!.seq));
    const r = await w.run();
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.mismatch}`, `error ${REVIEW_CODES.reread}`]);
    expect(r.diagnostics[0].message).toMatch(/computed again from the import's commit .{8} to reconciled_through .{8}: .{8} event 2: the ledger holds .*4\/4.*main gives .*1\/4/);
    expect(r.diagnostics[1].message).toMatch(/does not carry it: its head's criteria_progress gives D2 "1\/9", the confirmation "4\/4"/);
  });
  it('reconciled_through 0: nothing is computed; one off main, or without an import to start from, is a difference', LIMIT, async () => {
    const w = world();
    w.k.merge({ [START]: startRec(A) });
    await w.rc.tick();
    w.exported(w.server.events, 0);
    expect(codes(await w.run())).toEqual([]);
    w.exported(w.server.events, 'a'.repeat(40));
    expect((await w.run()).diagnostics.map(d => d.message)).toEqual([expect.stringMatching(/reconciled_through aaaaaaaa is not on main's first-parent history/)]);
    w.exported();
    // no genesis: the ledger names no import commit
    expect((await w.run()).diagnostics.map(d => d.message)).toEqual([expect.stringMatching(/the ledger holds no event of the import \(ig-, ic-\)/)]);
    expect(codes(await w.run({ since: w.since }))).toEqual([]);
  });
});

describe('every reference re-read (no 61)', () => {
  it('a confirmation names a first-parent commit and a record there whose head carries it; a genesis source names lines that are there', LIMIT, async () => {
    const w = world();
    w.genesis();
    w.genesis(`koine@${w.since.slice(0, 8)}:docs/governance/metadata.md:999999`);
    const { head } = w.k.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const events = w.server.events;
    w.exported();
    const r = await w.run();
    expect(r.counts).toMatchObject({ confirmations: 1, merged: 1, genesis: 2 });
    expect(r.diagnostics.map(d => d.message)).toEqual([expect.stringMatching(/event 2 \(genesis koine\): docs\/governance\/metadata.md has [0-9]+ line\(s\) at .{8}, not line 999999/)]);
    // the merge commit replaced by the pull request's own commit, and a record that is not there
    const i = events.findIndex(e => e.type === 'record.merged');
    const j = events.findIndex(e => e.type === 'claim.confirm');
    let evs = forged(events.slice(0, 1).concat(events.slice(2)), i - 1, e => ({ ...e, payload: { commit: head } }), w.privateKey);
    evs = forged(evs, j - 1, e => ({ ...e, payload: { ...payload(e), record: 'progress/history/koine/2026-12-04-none.md' } }), w.privateKey);
    w.exported(evs, 0);
    const bad = await w.run();
    expect(bad.diagnostics.filter(d => d.code === REVIEW_CODES.reread).map(d => d.message)).toEqual([
      expect.stringMatching(/^event 2 \(claim.confirm koine\/0.3\/A05\/T00\): progress\/history\/koine\/2026-12-04-none.md is not there at/),
      expect.stringMatching(/^event 3 \(record.merged progress\/history\/koine\/2026-12-04-a05-t00-start.md\): its commit .{8} is not on main's first-parent history/),
    ]);
  });
  it('a single record that names one finding in absorbs and in resolves: the reconciler confirms both, and its head carries each (DD-525)', LIMIT, async () => {
    const w = world();
    w.genesis();
    const single = 'progress/history/koine/2026-12-05-a05-t00-single.md';
    w.k.merge({ [single]: rec({ kind: 'single', date: '2026-12-05', task: A, baseline: ['koine@3191947d'], absorbs: ['DD-205'], batch: 1, criteria_checked: ['D1', 'D2'], closes: true, result: 'PASS', resolves: ['DD-205'] }) });
    await w.rc.tick();
    expect(w.server.events.filter(e => payload(e).claim === 'finding').map(e => [e.type, e.subject, payload(e).values])).toEqual([
      ['claim.confirm', 'DD-205', { resolves: ['DD-205'] }], ['claim.confirm', 'DD-205', { absorbs: ['DD-205'] }],
    ]);
    w.exported();
    expect((await w.run()).diagnostics.map(d => d.message)).toEqual([]);
  });
  it('what a head carries: checks among its checks, a count\'s numerator, a reopen within an entry of the head, else the same values', () => {
    const head = { kind: 'batch', task: A, batch: 1, criteria_checked: ['D1', 'D2'], criteria_progress: { D3: '2/9' }, resolves: ['DD-205'] };
    const p = (claim: string, values: Record<string, unknown>) => ({ claim, record: B1, values, commit: 'c' });
    expect(notCarried(spec, B1, A, p('checked', { criteria_checked: ['D2'] }), head)).toBeUndefined();
    expect(notCarried(spec, B1, A, p('checked', { criteria_checked: ['D4'] }), head)).toBe('its head\'s criteria_checked lacks D4');
    expect(notCarried(spec, B1, A, p('progress', { criteria_progress: { D3: '2/4' } }), head)).toBeUndefined();
    expect(notCarried(spec, B1, A, p('progress', { criteria_progress: { D3: '3/4' } }), head)).toMatch(/gives D3 "2\/9", the confirmation "3\/4"/);
    expect(notCarried(spec, B1, 'DD-205', p('finding', { resolves: ['DD-205'] }), head)).toBeUndefined();
    expect(notCarried(spec, B1, A, p('close', { result: 'PASS' }), head)).toBe(`its head carries no close of ${A}`);
    expect(notCarried(spec, B1, A, p('checked', {}), undefined)).toBe('the record has no YAML head there');
    // a finding the head of a single record names under two keys: each of its two confirmations is carried (DD-525; the
    // keys as in progress/history/krino/2026-12-23-h00-t01-single.md at koine@06839650), another key's is not
    const single = { kind: 'single', task: A, batch: 1, absorbs: ['DD-205', 'DD-206'], criteria_checked: ['D1'], closes: true, result: 'PASS', resolves: ['DD-205', 'OD-D14'] };
    expect(notCarried(spec, B1, 'DD-205', p('finding', { resolves: ['DD-205'] }), single)).toBeUndefined();
    expect(notCarried(spec, B1, 'DD-205', p('finding', { absorbs: ['DD-205'] }), single)).toBeUndefined();
    expect(notCarried(spec, B1, 'DD-206', p('finding', { absorbs: ['DD-206'] }), single)).toBeUndefined();
    expect(notCarried(spec, B1, 'DD-206', p('finding', { resolves: ['DD-206'] }), single)).toBe('its head gives {"absorbs":["DD-206"]}, the confirmation {"resolves":["DD-206"]}');
    expect(notCarried(spec, B1, 'DD-205', p('finding', { defers: ['DD-205'] }), single)).toBe('its head gives {"resolves":["DD-205"]} and {"absorbs":["DD-205"]}, the confirmation {"defers":["DD-205"]}');
    const pc = { kind: 'plan-change', tasks: [A], criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D1', 'D2'] }] };
    expect(notCarried(spec, PLAN_CHANGE, A, p('merged', { criteria_reopened: [{ task: A, after_batch: 1, criteria: ['D2'] }] }), pc)).toBeUndefined();
    expect(notCarried(spec, PLAN_CHANGE, A, p('merged', { criteria_reopened: [{ task: A, after_batch: 2, criteria: ['D2'] }] }), pc)).toMatch(/has no entry of .* with D2/);
  });
});

describe('unexpected branches and tags (no 62)', () => {
  it('expected: main, ledger, a branch at a pull request\'s head, a tag a checkpoint record of koine names; the others are warnings, and the run does not fail', LIMIT, async () => {
    const refs: RemoteRef[] = parseRemoteRefs([
      `${'1'.repeat(40)}\trefs/heads/main`, `${'2'.repeat(40)}\trefs/heads/ledger`, `${'3'.repeat(40)}\trefs/heads/koine/0.3-x`, `${'3'.repeat(40)}\trefs/pull/7/head`,
      `${'4'.repeat(40)}\trefs/pull/7/merge`, `${'5'.repeat(40)}\trefs/heads/stray`, `${'6'.repeat(40)}\trefs/tags/v0.1.0`, `aa8e3e6${'7'.repeat(33)}\trefs/tags/v0.1.0^{}`,
      `${'8'.repeat(40)}\trefs/tags/v9`, 'not a line',
    ].join('\n'));
    expect(refs).toHaveLength(9);
    expect(unexpectedRefs(refs, new Set(['v0.1.0'])).map(r => r.ref)).toEqual(['refs/heads/stray', 'refs/tags/v9']);
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'agent', key, first: 1 }]));
    k.merge({
      'progress/history/koine/2026-11-24-checkpoint-v0.1.0.md': rec({ kind: 'checkpoint', date: '2026-11-24', tag: 'casxi-build@v0.1.0', commit: 'casxi-build@aa8e3e6' }),
      'progress/history/koine/2026-12-20-checkpoint-v0.3.0.md': rec({ kind: 'checkpoint', date: '2026-12-20', tag: 'koine@v0.3.0', commit: 'koine@aa8e3e6' }),
      'progress/history/krepi/2026-12-01-checkpoint-v0.1.0.md': rec({ kind: 'checkpoint', date: '2026-12-01', tag: 'krepi@v9', commit: 'krepi@aa8e3e6' }),
    });
    expect([...(await expectedTags(k.origin, k.head())).keys()].sort()).toEqual(['v0.1.0', 'v0.3.0']);
    const events = chain([notice()], () => key);
    const r = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 0 }), refs });
    expect(codes(r)).toEqual([`warning ${REVIEW_CODES.unexpectedRef}`, `warning ${REVIEW_CODES.unexpectedRef}`]);
    expect(r.diagnostics.map(d => d.message)).toEqual([
      'the branch stray (55555555) is neither main nor ledger, and its tip is no pull request\'s head',
      `the tag v9 (88888888) is named by no checkpoint record of koine on main ${k.head().slice(0, 8)}`,
    ]);
    // the refs that cannot be listed are an error (info only without the export)
    expect(codes(await review({ repo: k.origin, main: k.head(), ledger: git(k.origin, 'rev-parse', 'ledger'), refsError: 'no network' }))).toEqual([`error ${REVIEW_CODES.refs}`]);
    expect(codes(await review({ repo: k.origin, main: k.head(), refsError: 'no network' }))).toEqual([`info ${REVIEW_CODES.noExport}`, `info ${REVIEW_CODES.refs}`]);
  });

  it('DD-238: a tag that names another commit than its checkpoint record gives is a warning, an annotated tag by the commit its ^{} line names; of several records the one merged last counts, and a record without a commit of koine says nothing (koine/0.4/A05/T01)', LIMIT, async () => {
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'agent', key, first: 1 }]));
    const at = (name: string) => `progress/history/koine/2026-12-20-checkpoint-${name}.md`;
    const checkpoint = (tag: string, commit?: string) => rec({ kind: 'checkpoint', date: '2026-12-20', tag, ...(commit === undefined ? {} : { commit }) });
    k.merge({
      [at('v0.1.0')]: checkpoint('casxi-build@v0.1.0', 'casxi-build@aa8e3e6'), [at('v0.2.0')]: checkpoint('koine@v0.2.0', 'koine@ec6f2b6'),
      [at('v0.3.0')]: checkpoint('koine@v0.3.0', 'koine@386aa19'), [at('v0.4.0')]: checkpoint('koine@v0.4.0', `koine@${'c'.repeat(40)}`),
      [at('v0.5.0')]: checkpoint('koine@v0.5.0'), [at('v0.6.0')]: checkpoint('koine@v0.6.0', 'krepi@1234567'), [at('v0.7.0')]: checkpoint('koine@v0.7.0', 'main'),
      // tagged again in one pull request: the names in order
      [at('v0.8.0')]: checkpoint('koine@v0.8.0', 'koine@1111111'), [at('v0.8.0-retag')]: checkpoint('koine@v0.8.0', 'koine@2222222'),
    });
    const events = chain([notice()], () => key);
    const ledger = k.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 0 });
    const full = (sha: string) => sha.padEnd(40, '0');
    const said = async (tags: Record<string, string>) => {
      const refs = parseRemoteRefs(Object.entries(tags).map(([name, sha]) => `${full(sha)}\trefs/tags/${name}`).join('\n'));
      return (await review({ repo: k.origin, main: k.head(), ledger, refs })).diagnostics.map(d => [d.level, d.code, d.src?.path, d.message]);
    };
    // annotated tags (the tag object, then its commit) and a lightweight one, where the records say; v0.4.0 is not on the remote
    const tags = { 'v0.1.0': '6', 'v0.1.0^{}': 'aa8e3e6b', 'v0.2.0': '7', 'v0.2.0^{}': 'ec6f2b64', 'v0.3.0': '386aa19b', 'v0.5.0': '5', 'v0.6.0': '5', 'v0.7.0': '5', 'v0.8.0': '2222222' };
    expect(await said(tags)).toEqual([]);
    const moved = (name: string, now: string, commit: string, record = name) => ['warning', REVIEW_CODES.movedTag, at(record), `the tag ${name} names ${full(now).slice(0, 8)} on the remote, not the commit ${commit} its checkpoint record gives`];
    expect(await said({ ...tags, 'v0.1.0^{}': 'bbbbbbbb', 'v0.3.0': '386aa18', 'v0.8.0': '1111111' })).toEqual([
      moved('v0.1.0', 'bbbbbbbb', 'aa8e3e6'), moved('v0.3.0', '386aa18', '386aa19'), moved('v0.8.0', '1111111', '2222222', 'v0.8.0-retag'),
    ]);
    // v0.3.0 tagged again: its new record, though its name comes before the old one's
    k.merge({ [at('again-v0.3.0')]: checkpoint('koine@v0.3.0', 'koine@386aa18') });
    expect(await said({ ...tags, 'v0.3.0': '386aa18' })).toEqual([]);
    expect(await said(tags)).toEqual([moved('v0.3.0', '386aa19b', '386aa18', 'again-v0.3.0')]);
  });

  it('a merge queue\'s temporary branch (gh-readonly-queue/main/pr-<n>-<sha> with refs/pull/<n>/head, OD-D461) is expected, its tip no pull request\'s head; nothing else under the prefix', () => {
    expect(MERGE_QUEUE_BRANCH.source).toBe('^gh-readonly-queue\\/main\\/pr-([0-9]+)-[0-9a-f]{40}$');
    const sha = '1'.repeat(40);
    const refs: RemoteRef[] = parseRemoteRefs([
      `${'1'.repeat(40)}\trefs/heads/main`, `${'2'.repeat(40)}\trefs/heads/ledger`,
      `${'3'.repeat(40)}\trefs/heads/gh-readonly-queue/main/pr-7-${sha}`, `${'4'.repeat(40)}\trefs/pull/7/head`,
      `${'5'.repeat(40)}\trefs/heads/gh-readonly-queue-main`, `${'6'.repeat(40)}\trefs/heads/koine/gh-readonly-queue/main`,
      `${'7'.repeat(40)}\trefs/heads/Gh-readonly-queue/main/pr-8`, `${'8'.repeat(40)}\trefs/tags/gh-readonly-queue/main/pr-7`,
      // under the prefix, but not the queue's branch of a pull request among the refs (review 1, medium 1)
      `${'9'.repeat(40)}\trefs/heads/gh-readonly-queue/foo`, `${'a'.repeat(40)}\trefs/heads/gh-readonly-queue/main/pr-99-${sha}`,
      `${'b'.repeat(40)}\trefs/heads/gh-readonly-queue/other/pr-7-${sha}`,
    ].join('\n'));
    expect(unexpectedRefs(refs, new Set()).map(r => r.ref)).toEqual([
      'refs/heads/gh-readonly-queue-main', 'refs/heads/koine/gh-readonly-queue/main', 'refs/heads/Gh-readonly-queue/main/pr-8', 'refs/tags/gh-readonly-queue/main/pr-7',
      'refs/heads/gh-readonly-queue/foo', `refs/heads/gh-readonly-queue/main/pr-99-${sha}`, `refs/heads/gh-readonly-queue/other/pr-7-${sha}`,
    ]);
  });
});

describe('a file git lists and does not read (koine/0.3/A05/T09 D2, D3; DD-453, DD-457)', () => {
  it('on the export branch: an error with the path and the blob, not a branch that does not load', LIMIT, async () => {
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'agent', key, first: 1 }]));
    const events = chain([notice()], () => key);
    const ledger = k.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 0 });
    const run = () => review({ repo: k.origin, main: k.head(), ledger, refs: [] });
    const file = 'events/2026-12-07.jsonl';
    const h = hideObject(k.origin, `${ledger}:${file}`);
    const r = await run();
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.branch}`]);
    expect(r.diagnostics[0].message).toContain(`the export branch ledger ${ledger.slice(0, 8)} cannot be read: git cat-file --batch: exit 0: ${file} at ${ledger.slice(0, 8)}: ls-tree lists its blob ${h.id}`);
    h.back();
    expect(codes(await run())).toEqual([]);
  });

  it('the plan at a commit computed again: the claims cannot be computed again, and no difference is told', LIMIT, async () => {
    const PLAN_PAGE = 'plans/koine-0.3.md';
    const planText = (criteria: string[]) => stagePlanText('koine', '0.3', [{ id: A, criteria }]);
    const w = world({ pages: true });
    w.genesis();
    const c = w.k.merge({ [START]: startRec(A), [PLAN_PAGE]: planText(['D1', 'D2']) }).merge;
    await w.rc.tick();
    w.exported();
    const run = () => w.run({ views: (s, t) => reconcileViews(w.k.origin, () => s, () => t) });
    const h = hideObject(w.k.origin, `${c}:${PLAN_PAGE}`);
    const r = await run();
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.mismatch}`]);
    expect(r.diagnostics[0].message).toMatch(new RegExp(`^the claims cannot be computed again from ${w.since.slice(0, 8)} to ${c.slice(0, 8)}: .*${PLAN_PAGE} at ${c.slice(0, 8)}: ls-tree lists its blob ${h.id}`));
    h.back();
    expect(codes(await run())).toEqual([]);
  });

  it('a checkpoint record: an error, and no tag told unexpected; the branches are judged still', LIMIT, async () => {
    const page = 'progress/history/koine/2026-12-20-checkpoint-v0.3.0.md';
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine(keyFiles([{ name: 'agent', key, first: 1 }]));
    k.merge({ [page]: rec({ kind: 'checkpoint', date: '2026-12-20', tag: 'koine@v0.3.0', commit: 'koine@aa8e3e6' }) });
    const events = chain([notice()], () => key);
    const ledger = k.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 0 });
    const refs = parseRemoteRefs([`${'5'.repeat(40)}\trefs/heads/stray`, `${'6'.repeat(40)}\trefs/tags/v0.3.0`].join('\n'));
    const h = hideObject(k.origin, `${k.head()}:${page}`);
    await expect(expectedTags(k.origin, k.head())).rejects.toThrow(`unable to read ${h.id}`);
    const r = await review({ repo: k.origin, main: k.head(), ledger, refs });
    expect(codes(r)).toEqual([`error ${REVIEW_CODES.refs}`, `warning ${REVIEW_CODES.unexpectedRef}`]);
    expect(r.diagnostics[0].message).toMatch(new RegExp(`^the checkpoint records of koine on main .{8} cannot be read, so no tag is judged: git grep .*unable to read ${h.id}`));
    expect(r.diagnostics[1].message).toMatch(/^the branch stray /);
  });

  it('a reference read by its commit and path (row 61): "is not there" for a path not there and for one git does not read, as before', LIMIT, async () => {
    const w = world();
    w.genesis();
    w.genesis(`koine@${w.since.slice(0, 8)}:docs/none.md:1`);
    w.exported(w.server.events, 0);
    const lines = async () => (await w.run()).diagnostics.filter(d => d.code === REVIEW_CODES.reread).map(d => d.message);
    const none = expect.stringMatching(/^event 2 \(genesis koine\): docs\/none\.md is not there at /);
    expect(await lines()).toEqual([none]);
    // tracking.md is another file: main's spec and key directory do not read it
    w.genesis(`koine@${w.since.slice(0, 8)}:docs/governance/tracking.md:1`);
    w.exported(w.server.events, 0);
    hideObject(w.k.origin, `${w.since}:docs/governance/tracking.md`);
    expect(await lines()).toEqual([none, expect.stringMatching(/^event 3 \(genesis koine\): docs\/governance\/tracking\.md is not there at /)]);
  });
});

describe('the command and /quality (no 63, 64)', () => {
  it('the command: one line per diagnostic and a summary; exit 0 with warnings and infos, 1 with an error, 2 on usage; --out is the file the extractor reads', LIMIT, async () => {
    const w = world({ pages: true });
    w.k.merge({ [START]: startRec(A) });
    await w.rc.tick();
    const clone = path.join(tmp(), 'koine');
    execFileSync('git', ['clone', '-q', w.k.origin, clone], { env: GIT_ENV, stdio: 'ignore' });
    const refs = path.join(tmp(), 'ls-remote.txt');
    writeFileSync(refs, `${w.k.head()}\trefs/heads/main\n${'5'.repeat(40)}\trefs/heads/stray\n`);
    const out = path.join(tmp(), 'review.json');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      // no export yet: info only, exit 0 (row 64)
      expect(await reviewMain(['--repo', clone, '--refs', refs, '--out', out])).toBe(0);
      const first = JSON.parse(readFileSync(out, 'utf8')) as Record<string, any>;
      expect(first).toMatchObject({ ledger: null, infoOnly: 'the export branch ledger does not exist', levels: { error: 0, warning: 0, info: 2 } });
      expect(first.diagnostics.map((d: { code: string }) => d.code)).toEqual([REVIEW_CODES.noExport, REVIEW_CODES.unexpectedRef]);
      // the export, its claims not computable without an import (an error): exit 1
      w.exported();
      git(clone, 'fetch', '-q', 'origin');
      log.mockClear();
      expect(await reviewMain(['--repo', clone, '--refs', refs, '--out', out])).toBe(1);
      const lines = log.mock.calls.map(c => String(c[0]));
      expect(lines[0]).toMatch(/^error: ledger-reconcile-mismatch: HEAD.json's reconciled_through is .{8}, but the ledger holds no event of the import/);
      expect(lines[1]).toMatch(/^warning: ledger-review-unexpected-ref: the branch stray/);
      expect(JSON.parse(lines[2])).toMatchObject({ levels: { error: 1, warning: 1, info: 0 }, ledger: git(clone, 'rev-parse', 'origin/ledger') });
      expect(reviewDiagnostics(readFileSync(out, 'utf8'), ['casxi-build'])).toHaveLength(2);
      log.mockClear();
      const code = await reviewMain(['--repo', clone, '--refs', refs, '--since', w.since]);
      expect(code, log.mock.calls.map(c => String(c[0])).join('\n')).toBe(0);
      expect(await reviewMain(['--repo', clone, '--since', 'abc'])).toBe(2);
      expect(await reviewMain(['--bogus'])).toBe(2);
      expect(await reviewMain(['--repo', clone, '--main', 'nope'])).toBe(3);
      // a --ledger given that does not resolve is a usage error, not "no export" (review 1, low 4)
      expect(await reviewMain(['--repo', clone, '--refs', refs, '--ledger', 'refs/heads/nope'])).toBe(2);
      expect(String(err.mock.calls.at(-1)?.[0])).toMatch(/^--ledger refs\/heads\/nope: not a commit of /);
    } finally {
      log.mockRestore();
      err.mockRestore();
    }
    expect(reviewLine({ level: 'error', code: 'ledger-x', message: 'm', src: { repo: 'casxi-build', path: 'events/d.jsonl', sha: 'a'.repeat(40), line: 3 } })).toBe('error: ledger-x: m (events/d.jsonl:3)');
  });
  it('without a key on main every diagnostic is info, a forged signature too, and nothing fails (row 64)', LIMIT, async () => {
    const key = generateKeyPairSync('ed25519').privateKey;
    const k = new Koine({});
    const events = chain([notice()], () => key);
    const r = await review({ repo: k.origin, main: k.head(), ledger: k.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 'b'.repeat(40) }), refs: parseRemoteRefs(`${'5'.repeat(40)}\trefs/heads/stray\n`) });
    expect(r.infoOnly).toBe('atlas/ledger/keys is not on main ' + k.head().slice(0, 8));
    expect(codes(r)).toEqual([`info ${REVIEW_CODES.noKey}`, `info ${REVIEW_CODES.mismatch}`, `info ${REVIEW_CODES.unexpectedRef}`]);
    const header = new Koine({ 'atlas/ledger/keys/keys.tsv': 'key\tfirst_seq\tlast_seq\tnote\n' });
    expect((await review({ repo: header.origin, main: header.head(), ledger: header.ledger(events, { seq: 1, hash: events[0].hash, reconciled_through: 0 }), refs: [] })).infoOnly).toMatch(/holds no key/);
  });
  it('the extractor puts the review\'s diagnostics into the bundle (/quality); its exit code stays its own; a file of another form is a usage error', LIMIT, async () => {
    const d = tmp();
    const rev = sampleRepo(path.join(d, 'koine'));
    const repos = path.join(d, 'repos');
    mkdirSync(repos);
    execFileSync('ln', ['-s', path.join(d, 'koine'), path.join(repos, BUILD)]);
    const file = path.join(d, 'review.json');
    const mine = [
      { level: 'error', code: REVIEW_CODES.mismatch, message: 'computed again: a difference' },
      { level: 'warning', code: REVIEW_CODES.unexpectedRef, message: 'the branch stray' },
    ];
    // `ledger` stands for a commit of the export branch: any commit the repository read has gives its time.
    writeFileSync(file, JSON.stringify({ main: rev, ledger: rev, seq: 7, diagnostics: mine }));
    const env = { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' };
    const spies = (['log', 'warn', 'error'] as const).map(m => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      const plain = await sync(['--ref', `${BUILD}=${rev}`, '--out', path.join(d, 'a', 'data')], env);
      const errors = spies[2].mock.calls.length;
      const code = await sync(['--ref', `${BUILD}=${rev}`, '--out', path.join(d, 'b', 'data'), '--ledger-review', file], env);
      expect(code).toBe(plain);
      // the review's error is not one of the extractor's own (no error line for it)
      expect(spies[2].mock.calls.slice(errors).map(c => String(c[0])).filter(l => l.includes(REVIEW_CODES.mismatch))).toEqual([]);
      const core = (x: string) => JSON.parse(readFileSync(path.join(d, x, 'data', 'core.json'), 'utf8')) as Core;
      const read = (x: string) => core(x).diagnostics;
      expect(read('b').slice(-2)).toEqual(mine);
      expect(read('b').slice(0, -2)).toEqual(read('a'));
      // what the review read, with the export's own time (0.3's DD-506); without the option the bundle has no such entry
      expect(core('b').ledgerReview).toEqual({ main: rev, ledger: rev, seq: 7, exportedAt: git(path.join(d, 'koine'), 'show', '-s', '--format=%cI', rev) });
      expect(core('a')).not.toHaveProperty('ledgerReview');
      writeFileSync(file, '{"diagnostics": [{"level": "error", "code": "link-target-missing", "message": "m"}]}');
      expect(await sync(['--ref', `${BUILD}=${rev}`, '--out', path.join(d, 'c', 'data'), '--ledger-review', file], env)).toBe(2);
      expect(String(spies[2].mock.calls.at(-1)?.[0])).toMatch(/--ledger-review .*: diagnostic 1: code is not a code of the ledger/);
    } finally {
      for (const s of spies) s.mockRestore();
    }
  });
  it('the result file as the extractor reads it: the diagnostics, each with a code of the ledger; another form is refused, saying why', () => {
    const ok = JSON.stringify({ main: 'x', diagnostics: [{ level: 'warning', code: 'ledger-review-unexpected-ref', message: 'm' }, { level: 'error', code: 'ledger-reconcile-mismatch', message: 'n', src: { repo: 'casxi-build', path: 'events/d.jsonl', sha: 'a'.repeat(40), line: 2 } }] });
    expect(reviewDiagnostics(ok, ['casxi-build'])).toEqual([
      { level: 'warning', code: 'ledger-review-unexpected-ref', message: 'm' },
      { level: 'error', code: 'ledger-reconcile-mismatch', message: 'n', src: { repo: 'casxi-build', path: 'events/d.jsonl', sha: 'a'.repeat(40), line: 2 } },
    ]);
    const bad = (diagnostics: unknown) => () => reviewDiagnostics(JSON.stringify({ diagnostics }), ['casxi-build']);
    expect(() => reviewDiagnostics('nope', [])).toThrow('it is not JSON');
    expect(bad(undefined)).toThrow('it has no diagnostics list');
    expect(bad([{ level: 'fatal', code: 'ledger-x', message: 'm' }])).toThrow(/level is not/);
    expect(bad([{ level: 'error', code: 'link-target-missing', message: 'm' }])).toThrow(/not a code of the ledger/);
    expect(bad([{ level: 'error', code: 'ledger-x', message: '' }])).toThrow(/message/);
    expect(bad([{ level: 'error', code: 'ledger-x', message: 'm', src: { repo: 'nope', path: 'p', sha: 'a'.repeat(40) } }])).toThrow(/src is not/);
  });
  it('what the review read, by the same file: the review\'s own summary, and a review that did not run to its end by the key `failed`', () => {
    const [M, L] = ['a'.repeat(40), 'b'.repeat(40)];
    const source = (v: Record<string, unknown>) => reviewSource(JSON.stringify({ ...v, diagnostics: [] }));
    expect(source({ main: M, ledger: L, seq: 12, digest: 'x', ms: 5 })).toEqual({ main: M, ledger: L, seq: 12 });
    expect(source({ main: M, ledger: null, seq: 0 })).toEqual({ main: M });  // no export branch
    expect(source({ main: M, ledger: L, seq: 0 })).toEqual({ main: M, ledger: L });  // a branch that did not load
    // as the pusher writes it, the earlier ones too: an exit code, or null at the time limit; the ledger null without an export
    expect(source({ ledger: L, generator: M, failed: 3 })).toEqual({ ledger: L, failed: true });
    expect(source({ ledger: L, generator: M, failed: null })).toEqual({ ledger: L, failed: true });
    expect(source({ ledger: null, generator: M, failed: null })).toEqual({ failed: true });
    // another form is left out, not refused
    expect(source({ main: 'x', ledger: 7, seq: '12' })).toEqual({});
  });
});
