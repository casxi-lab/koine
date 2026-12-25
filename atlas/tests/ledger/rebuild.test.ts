// Rebuilding the ledger from the `ledger` branch (koine/0.3/A05/T00 batch 4, D5; inventory rows 81–83
// and 86): the events read from the branch go into an empty ledger with their seq, prev and hash, the
// agent's mirror adds what it stored after the branch's head and its queue follows (row 82), and the
// projection's digest is the same before and after. The atlas server runs on the loopback (python3)
// for the cases that need its checks; it is stopped after each case, every wait has a time limit, and
// git runs asynchronously in the export's code. The large sample (row 84) is ledger/bench.ts.

import { execFile, execFileSync, type ChildProcess } from 'node:child_process';
import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { httpServer, type LedgerServer, type PostAnswer } from '../../ledger/agent/server.ts';
import { Store } from '../../ledger/agent/store.ts';
import { branchFiles, resign } from '../../ledger/bench.ts';
import { loadBranch } from '../../ledger/export/branch.ts';
import { LedgerRepo } from '../../ledger/export/repo.ts';
import { randomChain } from '../../ledger/fixtures.ts';
import { eventHash } from '../../ledger/hash.ts';
import { secretFile, startLedgerServer, stopProcess, TEST_PG, TEST_PG_PASSWORD, UsageError, type LocalServer } from '../../ledger/local-server.ts';
import { compare, digestOf, firstDifference, mirrorAfter, projectionDigest, readMirror, rebuild, serverEvents } from '../../ledger/rebuild.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { A, ACTOR, FakeServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const SPEC_FILE = path.join(ATLAS, 'tests', 'fixtures', 'ledger', 'spec.json');
const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
const LIMIT = { timeout: 30_000 };
const dirs: string[] = [];
const servers: ChildProcess[] = [];
afterEach(async () => {
  for (const c of servers.splice(0)) await stopProcess(c);
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}, 20_000);
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'lr-'));
  dirs.push(d);
  return d;
};
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.invalid', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.invalid' };

/**
 * The first `n` events (at most 400) of the fixtures' fixed-seed chain (every kind, both groups),
 * signed with a new key and chained again: two calls give two different chains.
 */
function chain(n: number): { events: LedgerEvent[]; key: KeyObject } {
  const { privateKey } = generateKeyPairSync('ed25519');
  return { events: resign(randomChain(spec).slice(0, n), privateKey), key: privateKey };
}

/** A bare repository whose `ledger` holds `events` as the export leaves them (a file per day, HEAD.json), and a clone of it. */
async function branchOf(events: readonly LedgerEvent[]): Promise<{ repo: LedgerRepo; tip: string; clone: string }> {
  const d = tmp();
  execFileSync('git', ['init', '-q', '--bare', path.join(d, 'origin.git')], { env: GIT_ENV });
  execFileSync('git', ['clone', '-q', '--bare', path.join(d, 'origin.git'), path.join(d, 'export')], { env: GIT_ENV, stdio: 'ignore' });
  const repo = new LedgerRepo(path.join(d, 'export'), { identity: { name: 't', email: 't@example.invalid' }, timeoutMs: 15_000 });
  const tip = await repo.commit(null, branchFiles(events, '2026-12-06T10:00:00Z'), 'ledger: export', '2026-12-06T10:00:00Z');
  expect(await repo.push(tip)).toBe('pushed');
  return { repo, tip, clone: path.join(d, 'export') };
}

/** The server's ledger paths in memory, with the rebuild: stored events taken as they are when they continue the chain. */
class RebuildServer extends FakeServer {
  async rebuild(events: readonly Record<string, unknown>[]): Promise<PostAnswer> {
    if (!this.online) throw new Error('offline');
    const results = [];
    for (const [i, ev] of events.entries()) {
      const last = this.events[this.events.length - 1];
      const head = last ? { seq: last.seq, hash: last.hash as string } : { seq: 0, hash: ZERO_HASH };
      if (ev.seq !== head.seq + 1 || ev.prev !== head.hash || ev.hash !== eventHash(ev)) return { status: 409, results: [...results, { index: i, status: 409, error: 'the chain breaks' }], ...head };
      this.events.push(ev as unknown as LedgerEvent);
      results.push({ index: i, status: 201, seq: ev.seq as number, hash: ev.hash as string });
    }
    const last = this.events[this.events.length - 1];
    return { status: 200, results, seq: last.seq, hash: last.hash as string };
  }
}

/** A server on the loopback with a new ledger in `dir`, stopped after the case. */
async function server(dir: string): Promise<LocalServer & { client: LedgerServer }> {
  const s = await startLedgerServer({ dir, spec: SPEC_FILE, quiet: true });
  servers.push(s.child);
  return { ...s, client: httpServer(s.upload, s.ledgerToken, { timeoutMs: 20_000 }) };
}

/** The digest of the projection the server itself holds (GET /api/ledger/state on the pages port, behind the login header). */
async function stateDigest(s: LocalServer): Promise<{ seq: number; digest: string }> {
  const res = await fetch(`${s.pages}/api/ledger/state`, { headers: { 'X-authentik-username': 'test' }, signal: AbortSignal.timeout(10_000) });
  expect(res.status).toBe(200);
  const v = (await res.json()) as { seq: number; projection: unknown };
  return { seq: v.seq, digest: digestOf(v.projection) };
}

/** Run a command; its exit code and output (60 s at most). */
function run(cmd: string, args: string[], o: { cwd: string; env?: NodeJS.ProcessEnv }): Promise<{ code: number; out: string; err: string }> {
  return new Promise(resolve => {
    execFile(cmd, args, { cwd: o.cwd, env: o.env ?? process.env, encoding: 'utf8', timeout: 60_000 }, (e, out, err) => {
      resolve({ code: e ? (typeof e.code === 'number' ? e.code : 1) : 0, out, err });
    });
  });
}

/** Run the rebuild's CLI from this checkout (tsx); its exit code and output (60 s at most). */
const cli = (args: string[]) => run(TSX, ['ledger/rebuild.ts', ...args], { cwd: ATLAS });

/** `other`'s events chained again after `before` (their bodies as they are). */
function rechainAfter(before: readonly LedgerEvent[], other: readonly LedgerEvent[]): LedgerEvent[] {
  let prev = before[before.length - 1].hash as string;
  return other.map((e, i) => {
    const ev = { ...e, seq: before.length + i + 1, prev } as LedgerEvent;
    ev.hash = eventHash(ev);
    prev = ev.hash as string;
    return ev;
  });
}

describe('the rebuild\'s parts (rows 81–83)', () => {
  it('the first difference of two chains, by JCS text or one ending first; the projection\'s digest', () => {
    const { events } = chain(5);
    expect(firstDifference(events, events)).toBeUndefined();
    expect(firstDifference(events, events.slice(0, 3))).toBe(4);
    expect(firstDifference(events, [...events.slice(0, 2), { ...events[2], note: 'x' }, ...events.slice(3)])).toBe(3);
    expect(projectionDigest(spec, events)).toBe(projectionDigest(spec, JSON.parse(JSON.stringify(events)) as LedgerEvent[]));
    expect(projectionDigest(spec, events)).not.toBe(projectionDigest(spec, events.slice(0, 4)));
  });
  it('--check\'s three answers: same; ahead when the server holds the chain and more after it; else different at the first seq (batch 4, review L1)', () => {
    const { events } = chain(6);
    const other = chain(6).events;
    expect(compare(events, events)).toEqual({ check: 'same', firstDifference: null });
    expect(compare(events.slice(0, 4), events)).toEqual({ check: 'ahead', firstDifference: null });
    expect(compare(events, events.slice(0, 4))).toEqual({ check: 'different', firstDifference: 5 });
    expect(compare(events.slice(0, 4), [...events.slice(0, 2), ...other.slice(2)])).toEqual({ check: 'different', firstDifference: 3 });
    expect(compare([], [])).toEqual({ check: 'same', firstDifference: null });
  });
  it('the mirror after the branch\'s head must continue its chain; a mirror that differs before it is refused (row 82)', () => {
    const { events } = chain(6);
    expect(mirrorAfter(events.slice(0, 4), events)).toEqual(events.slice(4));
    expect(mirrorAfter(events, events.slice(0, 3))).toEqual([]);
    expect(mirrorAfter([], events.slice(0, 2))).toEqual(events.slice(0, 2));
    const other = chain(6).events;
    expect(() => mirrorAfter(events.slice(0, 4), [...events.slice(0, 3), other[3], ...events.slice(4)])).toThrow(/differs from the ledger branch at seq 4/);
    expect(() => mirrorAfter(events.slice(0, 4), [...events.slice(0, 4), other[4]])).toThrow(/does not continue the branch's chain at seq 5/);
  });
  it('posts in requests of at most 100 with seq, prev and hash, refuses a server that holds events, and stops where the chain breaks (row 81)', LIMIT, async () => {
    const { events } = chain(250);
    const s = new RebuildServer();
    const sizes: number[] = [];
    const counting = { after: (n: number) => s.after(n), rebuild: (evs: readonly Record<string, unknown>[]) => (sizes.push(evs.length), s.rebuild(evs)) };
    const r = await rebuild(spec, counting, events);
    expect(sizes).toEqual([100, 100, 50]);
    expect(r).toMatchObject({ posted: 250, seq: 250 });
    expect(s.events).toEqual(events);
    await expect(rebuild(spec, counting, events)).rejects.toThrow(/holds 250 events: rebuild into an empty ledger/);
    await expect(rebuild(spec, new RebuildServer(), [events[0], events[2]])).rejects.toThrow(/refused the rebuild at seq 3: the chain breaks/);
  });
  it('reads back what it posted: a server that gives back another event, or fewer, is a failed rebuild (row 83)', LIMIT, async () => {
    const { events } = chain(30);
    const r = await rebuild(spec, new RebuildServer(), events);
    expect(r.digestAfter).toBe(r.digestBefore);
    expect(r.digestAfter).toBe(projectionDigest(spec, events));
    const changed = new RebuildServer();
    const after = changed.after.bind(changed);
    changed.after = async n => {
      const a = await after(n);
      return { ...a, events: a.events.map(e => (e.seq === 7 ? { ...e, note: 'changed' } : e)) };
    };
    await expect(rebuild(spec, changed, events)).rejects.toThrow(/event at seq 7 is not the one posted/);
    const short = new RebuildServer();
    const shortAfter = short.after.bind(short);
    short.after = async n => {
      const a = await shortAfter(n);
      return { ...a, events: a.events.filter(e => e.seq <= 20) };
    };
    await expect(rebuild(spec, short, events)).rejects.toThrow(/holds 20 events, not the 30 posted/);
  });
  it('DD-529: a branch with events of a project the spec does not know yet is rebuilt, the digest the same on both sides; of the projects it knows the digest is the one it was (koine/0.4/A05/T01)', LIMIT, async () => {
    const { events } = chain(400);
    // kyklo, founded after the commit whose key table `spec` is of (the pinned page gives it no main lines): a batch of its task
    const founded = rechainAfter(events, [{ ...events[0], id: 'founded-000001', type: 'batch.open', project: 'kyklo', subject: 'kyklo/0.1/G00/T00', expect: 0, mode: 'ledger', payload: { batch: 1, criteria: ['D1'] } }]);
    const r = await rebuild(spec, new RebuildServer(), [...events, ...founded]);
    expect([r.seq, r.digestAfter]).toEqual([401, r.digestBefore]);
    expect(r.digestBefore).not.toBe(projectionDigest(spec, events));
    expect(projectionDigest(spec, events)).toBe(digestOf(replay(spec, events)));
  });
});

describe('after a rebuild the agent goes on (row 82)', () => {
  it('the mirror\'s events after the branch go in with it, then the agent posts what waits in its queue', LIMIT, async () => {
    const dir = tmp();
    const store = new Store(dir);
    const first = new RebuildServer();
    let current: LedgerServer = first;
    const server: LedgerServer = { post: evs => current.post(evs), quote: (p, m) => current.quote(p, m), after: s => current.after(s) };
    const { privateKey } = generateKeyPairSync('ed25519');
    let t = 0;
    const agent = new Agent({
      spec, store, server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan({ slots: [A], complete: [A], merged: [A] }),
      effectivity: sampleEffectivity({ koine: '影子' }), now: () => `2026-12-05T11:${String(t++ % 60).padStart(2, '0')}:00Z`,
    });
    const submit = (about: string) => agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about, kind: 'consult' } }] }, '/w/worktrees/koine/0.3-b4');
    for (let i = 1; i <= 5; i++) expect(await submit(`koine#${i}`)).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    first.online = false;
    expect(await submit('koine#6')).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    // The branch holds the first 3; the mirror 5; the queue 1. The server is lost and a new one is empty.
    const branch = store.mirror().slice(0, 3);
    const rebuilt = new RebuildServer();
    const r = await rebuild(spec, rebuilt, [...branch, ...mirrorAfter(branch, readMirror(dir))]);
    expect(r.seq).toBe(5);
    current = rebuilt;
    expect(await agent.refresh()).toBe(true);
    expect(rebuilt.events.map(e => e.payload.about)).toEqual(['koine#1', 'koine#2', 'koine#3', 'koine#4', 'koine#5', 'koine#6']);
    expect(store.mirror().map(e => e.seq)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(store.project('koine').queue).toEqual([]);
  });
});

describe('against the atlas server (rows 81–83, 86)', () => {
  it('without the temporary PostgreSQL 17 a local server is a usage error that says how to start one (koine/0.3/A05/T05, design row 20)', LIMIT, async () => {
    const dir = tmp();
    const bare = { PATH: process.env.PATH, HOME: process.env.HOME };
    await expect(startLedgerServer({ dir, spec: SPEC_FILE, quiet: true, env: bare })).rejects.toThrow(UsageError);
    await expect(startLedgerServer({ dir, spec: SPEC_FILE, quiet: true, env: bare })).rejects.toThrow(/ATLAS_LEDGER_TEST_PG is not set.*pgtemp\.py start --dir/);
    // Named, but nothing answers there: the same usage error, from deploy/pgtemp.py check.
    const conninfo = secretFile(path.join(dir, 'conninfo'), 'host=127.0.0.1 port=1 dbname=postgres user=postgres sslmode=disable\n');
    const password = secretFile(path.join(dir, 'password'), 'x\n');
    await expect(startLedgerServer({ dir, spec: SPEC_FILE, quiet: true, env: { ...bare, [TEST_PG]: conninfo, [TEST_PG_PASSWORD]: password } }))
      .rejects.toThrow(/does not answer.*pgtemp\.py start --dir/);
  });
  it('the ledger deleted, a new one rebuilt from the branch and the agent\'s mirror holds the same events and the same projection digest', { timeout: 90_000 }, async () => {
    const { events } = chain(320);
    const dir = tmp();
    // The ledger as the agent wrote it: the events posted one request at a time, the server filling
    // in seq, prev and hash (the same chain, since the bodies are the same).
    const before = await server(path.join(dir, 'server'));
    for (let i = 0; i < events.length; i += 100) {
      const bodies = events.slice(i, i + 100).map(({ seq: _s, prev: _p, hash: _h, ...b }) => b);
      const ans = await before.client.post(bodies);
      expect(ans.results.every(r => r.status === 201), JSON.stringify(ans.results.find(r => r.status !== 201))).toBe(true);
    }
    const held = await serverEvents(before.client);
    expect(firstDifference(events, held)).toBeUndefined();
    const digestBefore = await stateDigest(before);
    expect(digestBefore).toEqual({ seq: 320, digest: projectionDigest(spec, events) });
    // The export is 20 events behind; the agent's mirror holds all 320.
    const { clone } = await branchOf(held.slice(0, 300));
    const state = tmp();
    new Store(state).append(held);
    // The ledger is lost; the server starts on a new one (every local server has a new schema).
    await stopProcess(before.child);
    const after = await server(path.join(dir, 'server'));
    expect((await stateDigest(after)).seq).toBe(0);
    const run = await cli(['--repo', clone, '--server', after.upload, '--token-file', after.ledgerTokenFile, '--spec', SPEC_FILE, '--mirror', state]);
    expect(run.code, run.err).toBe(0);
    expect(JSON.parse(run.out)).toMatchObject({ rebuilt: 320, branch: 300, mirrorAfter: 20, seq: 320, digestBefore: digestBefore.digest, digestAfter: digestBefore.digest });
    expect(firstDifference(events, await serverEvents(after.client))).toBeUndefined();
    expect(await stateDigest(after)).toEqual(digestBefore);
    const check = await cli(['--repo', clone, '--server', after.upload, '--token-file', after.ledgerTokenFile, '--spec', SPEC_FILE, '--mirror', state, '--check']);
    expect(check.code).toBe(0);
    expect(JSON.parse(check.out)).toMatchObject({ check: 'same', branch: 300, mirrorAfter: 20, server: 320 });
    // Without the mirror the server is ahead of the branch (the export's lag): not a reason to rebuild (review L1).
    const ahead = await cli(['--repo', clone, '--server', after.upload, '--token-file', after.ledgerTokenFile, '--spec', SPEC_FILE, '--check']);
    expect(ahead.code).toBe(3);
    expect(JSON.parse(ahead.out)).toMatchObject({ check: 'ahead', firstDifference: null, branch: 300, mirrorAfter: 0, server: 320 });
  });
  it('bundled into one file, the rebuild runs with only Node (no node_modules, no transpiler) and reads the ledger spec from the agent\'s koine clone (batch 4, review M1)', { timeout: 90_000 }, async () => {
    const d = tmp();
    const bundle = path.join(d, 'bin', 'ledger-rebuild.mjs');
    const out = await run(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), '--rebuild', bundle], { cwd: ATLAS });
    expect(out.code, out.err).toBe(0);
    expect(out.out).toMatch(/ledger-rebuild\.mjs [0-9a-f]{64}\n$/);
    // The agent's koine clone: main holds the metadata.md whose table spec the fixtures' ledger spec comes from.
    const seed = path.join(d, 'seed');
    mkdirSync(path.join(seed, 'docs', 'governance'), { recursive: true });
    copyFileSync(path.join(ATLAS, 'tests', 'fixtures', 'lib', 'metadata.md'), path.join(seed, 'docs', 'governance', 'metadata.md'));
    execFileSync('git', ['init', '-q', '-b', 'main', seed], { env: GIT_ENV });
    execFileSync('git', ['-C', seed, 'add', '-A'], { env: GIT_ENV });
    execFileSync('git', ['-C', seed, 'commit', '-qm', 'main'], { env: GIT_ENV });
    execFileSync('git', ['clone', '-q', seed, path.join(d, 'koine')], { env: GIT_ENV });
    const { events } = chain(120);
    const { clone } = await branchOf(events);
    const s = await server(path.join(d, 'server'));
    const agentTmp = path.join(d, 'tmp');
    mkdirSync(agentTmp, { mode: 0o700 });
    const opts = { cwd: path.join(d, 'bin'), env: { PATH: '/usr/bin:/bin', TMPDIR: agentTmp } };
    const args = ['--repo', clone, '--server', s.upload, '--token-file', s.ledgerTokenFile, '--koine', path.join(d, 'koine')];
    const r = await run(process.execPath, [bundle, ...args], opts);
    expect(r.code, r.err).toBe(0);
    expect(JSON.parse(r.out)).toMatchObject({ rebuilt: 120, branch: 120, seq: 120, digestAfter: projectionDigest(spec, events) });
    expect(await stateDigest(s)).toEqual({ seq: 120, digest: projectionDigest(spec, events) });
    expect((await run(process.execPath, [bundle, ...args, '--check'], opts)).code).toBe(0);
    // Beside an installed bundle there is no checkout's metadata.md: the spec must be named.
    const usage = await run(process.execPath, [bundle, '--repo', clone, '--server', s.upload, '--token-file', s.ledgerTokenFile, '--check'], opts);
    expect(usage.code).toBe(2);
    expect(usage.err).toMatch(/usage: .*--koine <koine clone>/);
  });
  it('a server whose chain is not the branch\'s is found by --check, and a new ledger rebuilt from the branch holds the branch\'s (row 86)', { timeout: 90_000 }, async () => {
    const { events } = chain(300);
    const { repo, tip, clone } = await branchOf(events);
    const branch = await loadBranch(repo, tip);
    expect(branch.head.seq).toBe(300);
    expect(branch.events).toEqual(events);
    // A server that went its own way at seq 201 (another note there, the chain made again after it).
    const diverged = [...events.slice(0, 200), ...rechainAfter(events.slice(0, 200), events.slice(200, 250).map((e, i) => (i === 0 ? { ...e, note: 'diverged' } : e)))];
    const a = await server(path.join(tmp(), 'a'));
    await rebuild(spec, a.client, diverged);
    const found = await cli(['--repo', clone, '--server', a.upload, '--token-file', a.ledgerTokenFile, '--spec', SPEC_FILE, '--check']);
    expect(found.code).toBe(1);
    expect(JSON.parse(found.out)).toMatchObject({ check: 'different', firstDifference: 201, branch: 300, server: 250 });
    // The rebuild goes into an empty ledger only.
    const refused = await cli(['--repo', clone, '--server', a.upload, '--token-file', a.ledgerTokenFile, '--spec', SPEC_FILE]);
    expect(refused.code).toBe(1);
    expect(refused.err).toMatch(/holds 250 events: rebuild into an empty ledger/);
    const b = await server(path.join(tmp(), 'b'));
    const run = await cli(['--repo', clone, '--server', b.upload, '--token-file', b.ledgerTokenFile, '--spec', SPEC_FILE]);
    expect(run.code, run.err).toBe(0);
    expect(JSON.parse(run.out)).toMatchObject({ rebuilt: 300, branch: 300, mirrorAfter: 0, seq: 300, digestAfter: projectionDigest(spec, events) });
    expect(await stateDigest(b)).toEqual({ seq: 300, digest: projectionDigest(spec, events) });
    expect((await cli(['--repo', clone, '--server', b.upload, '--token-file', b.ledgerTokenFile, '--spec', SPEC_FILE, '--check'])).code).toBe(0);
  });
  it('the server checks the chain of a rebuild itself: a gap is refused, and so is a changed event', { timeout: 60_000 }, async () => {
    // A rebuild request is one transaction (koine/0.3/A05/T05, design row 9): the events before the refused one are
    // rolled back with it (rolledBack) and those after it skipped; the seq reported is the refused one's (DD-382).
    const { events } = chain(20);
    const s = await server(tmp());
    await expect(rebuild(spec, s.client, [...events.slice(0, 5), ...events.slice(6)])).rejects.toThrow(/refused the rebuild at seq 7: the chain breaks: expected seq 6 after/);
    expect((await s.client.after(0)).seq).toBe(0);
    const s2 = await server(tmp());
    await expect(rebuild(spec, s2.client, [events[0], { ...events[1], note: 'changed' }, ...events.slice(2)])).rejects.toThrow(/refused the rebuild at seq 2: the chain breaks: expected seq 2 after/);
    expect((await s2.client.after(0)).seq).toBe(0);
  });
  it('a branch the export would not load is not rebuilt from', LIMIT, async () => {
    const { events } = chain(10);
    const { repo, clone } = await branchOf(events);
    const bad = await repo.commit(null, new Map([...branchFiles(events, '2026-12-06T10:00:00Z'), ['.github/workflows/x.yml', 'on: push\n']]), 'ledger: export', '2026-12-06T10:00:00Z');
    await repo.run(['update-ref', 'refs/heads/bad', bad]);
    const s = await server(tmp());
    const run = await cli(['--repo', clone, '--ref', 'refs/heads/bad', '--server', s.upload, '--token-file', s.ledgerTokenFile, '--spec', SPEC_FILE]);
    expect(run.code).toBe(1);
    expect(run.err).toMatch(/the ledger branch holds \\".github\/workflows\/x.yml\\" is not a file the export writes/);
    expect((await serverEvents(s.client)).length).toBe(0);
  });
});
