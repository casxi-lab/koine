// The ledger's test service (koine/0.3/A05/T00 batch 3, D4; inventory row 79): one command starts
// the server, the agent, its working-directory helper and the export on this machine; an event a
// session writes through the socket reaches the temporary koine's `ledger` branch, signed with the test
// key. The service and its children run in their own process group, stopped after the case; every wait
// has a time limit, and nothing here waits synchronously on a process. The agent recognises the project
// from the working directory of the process on its socket, read through the helper (koine/0.3/A05/T03
// D3): this process asks from the case's worktree (`inDir`).

import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { createPublicKey } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { verifyEvent } from '../../ledger/agent/sign.ts';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { defaultStates, pullsStandIn, PULLS_REPO, seedFiles, statesOf, withEffectivity } from '../../ledger/test-service.ts';
import { judgeLedgerRefs, readLedgerRefs } from '../../ci/ledger-refs.ts';
import { run as writeTool } from '../../ledger/write/main.ts';
import { githubPulls } from '../../ledger/reconcile/github.ts';
import { writeFileSync } from 'node:fs';
import { jcs } from '../../shared/ledger/jcs.ts';
import { isClosedWithoutMerge } from '../../shared/ledger/reasons.ts';
import { RollbackError, submit } from '../../ledger/rollback/main.ts';
import { floorLine } from '../../ledger/rollback/rollback.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
/**
 * The seed of the cases that start the service with --reconcile (--seed; koine/0.3/A04/T04, OD-D573): the overview
 * and the five projects' stage pages of koine@0281dacb, reduced (tests/fixtures/test-service/seed/), so that these
 * cases read no progress/ or plans/ of the checkout and a change there does not change their result (ADR-0101
 * decision 13). metadata.md and tracking.md still come from the checkout.
 */
const SEED = fileURLToPath(new URL('../fixtures/test-service/seed/', import.meta.url));
const built = existsSync(PEERCRED_PATH);
const dirs: string[] = [];
const groups: ChildProcess[] = [];

/** Stop a process group: SIGTERM, then SIGKILL after 5 s; resolves when the leader has exited. */
function stopGroup(c: ChildProcess): Promise<void> {
  return new Promise(resolve => {
    if (c.exitCode !== null || c.signalCode !== null) return resolve();
    const kill = (sig: NodeJS.Signals) => {
      try {
        process.kill(-c.pid!, sig);
      } catch {
        // already gone
      }
    };
    const timer = setTimeout(() => kill('SIGKILL'), 5000);
    c.once('exit', () => (clearTimeout(timer), resolve()));
    kill('SIGTERM');
  });
}

afterEach(async () => {
  for (const c of groups.splice(0)) await stopGroup(c);
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}, 20_000);

const gitAsync = (repo: string, ...args: string[]): Promise<string> => new Promise((resolve, reject) => {
  execFile('git', ['-C', repo, ...args], { encoding: 'utf8', timeout: 5000 }, (e, out) => (e ? reject(e) : resolve(out)));
});

/** Run `f` with this process in `dir` (the agent reads this process's working directory). */
async function inDir<T>(dir: string, f: () => Promise<T>): Promise<T> {
  const was = process.cwd();
  process.chdir(dir);
  try {
    return await f();
  } finally {
    process.chdir(was);
  }
}

/** One request on the socket from `cwd`, its answer; fails after `ms` (10 s unless given). */
function ask(sock: string, cwd: string, request: unknown, ms = 10_000): Promise<Record<string, unknown>> {
  return inDir(cwd, () => askHere(sock, request, ms));
}

function askHere(sock: string, request: unknown, ms: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.setTimeout(ms, () => c.destroy(new Error(`no answer within ${ms / 1000} s`)));
    c.on('connect', () => c.write(`${JSON.stringify(request)}\n`));
    c.on('data', x => (data += x));
    c.on('end', () => resolve(JSON.parse(data) as Record<string, unknown>));
    c.on('error', reject);
  });
}

describe('the test service (row 79)', () => {
  it('writes the --state rows into the effectivity table of the temporary koine', () => {
    const tracking = '# t\n\n## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n\n## next\n';
    expect(withEffectivity(tracking, ['| koine | 0.3 | 台账 |'])).toBe('# t\n\n## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n| koine | 0.3 | 台账 |\n\n## next\n');
    expect(withEffectivity(tracking.replace('| --- | --- | --- |\n', '| --- | --- | --- |\n| kalyx | 0.2 | 影子 |\n| koine | 0.3 | 影子 |\n'), ['| koine | 0.3 | 台账 |'])).toBe(withEffectivity(tracking, ['| koine | 0.3 | 台账 |']));
    expect(() => withEffectivity('# t\n', [])).toThrow(/no effectivity table/);
  });

  it('the stand-in for GitHub (--pulls) answers the reconciler\'s reader from its file, read again at each request', async () => {
    const d = mkdtempSync(path.join(tmpdir(), 'ts-'));
    dirs.push(d);
    const file = path.join(d, 'pulls.json');
    writeFileSync(file, JSON.stringify({ closed: [], open: [] }));
    const s = pullsStandIn(file);
    await new Promise<void>(r => s.listen(0, '127.0.0.1', () => r()));
    try {
      const reader = githubPulls({ repo: PULLS_REPO, token: 't', api: `http://127.0.0.1:${(s.address() as { port: number }).port}` });
      expect(await reader.closedUnmerged(undefined)).toEqual([]);
      writeFileSync(file, JSON.stringify({
        closed: [
          { number: 2, closed_at: '2026-12-07T10:00:00Z', merged_at: null, updated_at: '2026-12-07T10:00:00Z', files: ['progress/history/koine/a.md'] },
          { number: 3, closed_at: '2026-12-07T10:01:00Z', merged_at: '2026-12-07T10:01:00Z', updated_at: '2026-12-07T10:01:00Z', files: ['x'] },
          // from a fork, and from one that is gone (DD-520)
          { number: 5, closed_at: '2026-12-07T10:02:00Z', merged_at: null, updated_at: '2026-12-07T10:02:00Z', files: ['progress/history/koine/c.md'], head_repo: 'someone/koine' },
          { number: 6, closed_at: '2026-12-07T10:03:00Z', merged_at: null, updated_at: '2026-12-07T10:03:00Z', files: ['progress/history/koine/d.md'], head_repo: null },
        ],
        open: [{ number: 4, files: ['progress/history/koine/b.md'] }, { number: 7, files: ['progress/history/koine/e.md'], head_repo: 'someone/koine' }],
      }));
      expect(await reader.closedUnmerged('2026-12-07T09:00:00Z')).toEqual([{ number: 2, closedAt: '2026-12-07T10:00:00Z', files: ['progress/history/koine/a.md'] }]);
      expect([...(await reader.openFiles())]).toEqual(['progress/history/koine/b.md']);
    } finally {
      s.close();
    }
  });

  it('--seed goes with --reconcile, and its directory holds progress/README.md; else a usage error before anything is made (koine/0.3/A04/T04, OD-D573)', async () => {
    const d = mkdtempSync(path.join(tmpdir(), 'ts-'));
    dirs.push(d);
    const run = (args: string[]) => new Promise<{ code: number | null; err: string }>(resolve => {
      execFile(TSX, ['ledger/test-service.ts', '--dir', path.join(d, 's'), '--state', 'koine:0.3:影子', ...args], { cwd: ATLAS, encoding: 'utf8', timeout: 60_000 }, (e, _out, err) => {
        resolve({ code: e ? (typeof e.code === 'number' ? e.code : null) : 0, err });
      });
    });
    const alone = await run(['--seed', SEED]);
    expect(alone.code).toBe(2);
    expect(alone.err).toMatch(/^--seed goes with --reconcile\nusage: npm run -s ledger:test-service -- .*\[--seed <dir>\]\]\n$/);
    const empty = await run(['--reconcile', '--seed', d]);
    expect(empty.code).toBe(2);
    expect(empty.err).toContain(`--seed ${d} holds no progress/README.md\n`);
    expect(existsSync(path.join(d, 's'))).toBe(false);
  });

  it.skipIf(!built)('with --reconcile the agent imports koine at the first commit and reconciles main; with --pulls a pending claim of a record a closed pull request changed is rejected (koine/0.3/A05/T01 D5)', { timeout: 180_000 }, async () => {
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'ts-')));
    dirs.push(d);
    const cwd = path.join(d, 'w', 'koine', '0.3-x');
    mkdirSync(cwd, { recursive: true });
    const pulls = path.join(d, 'pulls.json');
    writeFileSync(pulls, JSON.stringify({ closed: [], open: [] }));
    const dir = path.join(d, 's');
    const service = spawn(TSX, ['ledger/test-service.ts', '--dir', dir, '--state', 'koine:0.3:影子', '--worktrees', path.join(d, 'w'), '--every', '1', '--reconcile', '--pulls', pulls, '--seed', SEED], {
      cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    groups.push(service);
    let err = '';
    service.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, unknown>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      service.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, unknown>));
      });
      service.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });
    expect(ready).toMatchObject({ since: expect.stringMatching(/^[0-9a-f]{40}$/), github: expect.stringMatching(/^http:\/\/127\.0\.0\.1:[0-9]+$/) });
    const actor = { session: 'project', label: 'test' };
    // The agent answers one request at a time, in arrival order (ledger/agent/agent.ts, `handle`), and
    // the import signs and posts its two hundred events in one turn (`runInternal`): a status sent
    // meanwhile waits for all of them, about 1 s on a workstation and over 10 s on the CI runner
    // (koine#991). So the status asks here wait up to 60 s, never past this wait's end (120 s), and an ask with no
    // answer in its time is no failure, as in r12 below: with the ledger in PostgreSQL the whole case took 82.5 s on
    // the CI runner (koine#1289), most of it in this wait, which then ended after 90 s with one 60 s ask. The limits of
    // the case's steps add up to more than its 180 s (about 280 s): the case's own limit is the one that bounds it.
    const until = async (what: string, ok: (s: Record<string, any>) => boolean) => {
      const end = Date.now() + 120_000;
      for (;;) {
        let s: Record<string, any> | undefined;
        try {
          s = await ask(String(ready.socket), cwd, { op: 'status', actor }, Math.max(1_000, Math.min(60_000, end - Date.now())));
        } catch (e) {
          if (!/^no answer within /.test((e as Error).message)) throw e;
        }
        if (s && ok(s)) return s;
        if (Date.now() > end) throw new Error(`${what} not within 120 s: ${s ? JSON.stringify(s.reconcile ?? s.import ?? {}) : 'no answer'}\n${err}`);
        await new Promise(r => setTimeout(r, 1000));
      }
    };
    // the import of koine at the first commit, then the reconciler's start there
    await until('the reconciler\'s start', s => s.reconcile?.through === ready.since && s.reconcile?.restored === true);
    const record = 'progress/history/koine/2026-12-07-a05-t01-x-batch1.md';
    const answer = await ask(String(ready.socket), cwd, { op: 'submit', actor, events: [{ type: 'claim.propose', subject: 'koine/0.3/A05/T01', payload: { claim: 'checked', record, values: { criteria_checked: ['D1'] } } }] });
    expect(answer, err).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    await new Promise(r => setTimeout(r, 1100));
    const closed = `${new Date().toISOString().slice(0, 19)}Z`;
    writeFileSync(pulls, JSON.stringify({ closed: [{ number: 7, closed_at: closed, merged_at: null, updated_at: closed, files: [record] }], open: [] }));
    const origin = String(ready.origin);
    let reject: Record<string, any> | undefined;
    for (let i = 0; i < 90 && !reject; i++) {
      const tip = await gitAsync(origin, 'rev-parse', 'ledger').then(t => t.trim(), () => '');
      if (tip) {
        const files = (await gitAsync(origin, 'ls-tree', '--name-only', `${tip}:events`)).split('\n').filter(Boolean);
        for (const f of files) {
          for (const l of (await gitAsync(origin, 'show', `${tip}:events/${f}`)).split('\n').filter(Boolean)) {
            const e = JSON.parse(l) as Record<string, any>;
            if (e.type === 'claim.reject' && e.payload?.record === record) reject = e;
          }
        }
      }
      if (!reject) await new Promise(r => setTimeout(r, 1000));
    }
    expect(reject, err).toMatchObject({ source: 'reconciler', subject: 'koine/0.3/A05/T01', payload: { claim: 'checked' } });
    // the reconciler's wording, read where /quality reads it (shared/ledger/reasons.ts)
    expect(isClosedWithoutMerge(String(reject?.payload?.reason)) && String(reject?.payload?.reason).includes('koine#7')).toBe(true);
    await stopGroup(service);
  });

  it.skipIf(!built)('a rollback voids the project\'s unused leases in main: the rollback command after the rollback pull request (koine/0.3/A05/T02 no 128)', { timeout: 180_000 }, async () => {
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'ts-')));
    dirs.push(d);
    const cwd = path.join(d, 'w', 'koine', '0.3-x');
    mkdirSync(cwd, { recursive: true });
    const dir = path.join(d, 's');
    const service = spawn(TSX, ['ledger/test-service.ts', '--dir', dir, '--state', 'koine:0.3:台账', '--worktrees', path.join(d, 'w'), '--every', '1', '--fetch', '1'], {
      cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    groups.push(service);
    let err = '';
    service.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, unknown>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      service.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, unknown>));
      });
      service.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });
    const socket = String(ready.socket);
    const actor = { session: 'project', label: 'test' };
    const origin = String(ready.origin);
    // the switched project takes a number: the agent leases DD's first segment
    const took = await ask(socket, cwd, { op: 'take', actor, prefix: 'DD' });
    expect(took, err).toMatchObject({ ok: true, number: expect.stringMatching(/^DD-[0-9]{2,3}$/) });
    const leases = async () => gitAsync(origin, 'show', 'ledger:snapshot/koine-0.3/leases.tsv').catch(() => '');
    const until = async (what: string, ok: () => Promise<boolean>) => {
      for (let i = 0; i < 60; i++) {
        if (await ok()) return;
        await new Promise(r => setTimeout(r, 1000));
      }
      throw new Error(`${what} not within 60 s:\n${err}`);
    };
    await until('the lease in the export', async () => (await leases()).includes('\t在用\t'));
    // the rollback pull request merged: the row reads 已回退, the status page gives the floor (the lease's end)
    const work = path.join(d, 'pr');
    await gitAsync(d, 'clone', '-q', origin, work);
    const tracking = readFileSync(path.join(work, 'docs/governance/tracking.md'), 'utf8');
    writeFileSync(path.join(work, 'docs/governance/tracking.md'), tracking.replace('| koine | 0.3 | 台账 |', '| koine | 0.3 | 已回退 |'));
    const leased = (await leases()).split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
    // (the temporary koine has no status page of a project in 台账: the rendered page's head is enough here)
    mkdirSync(path.join(work, 'progress/projects'), { recursive: true });
    writeFileSync(path.join(work, 'progress/projects/koine-0.3.md'), `# koine 0.3 阶段：当前状态\n\n${floorLine(new Map([['DD', Number(leased[0][2])]]), 'koine')}\n`);
    await gitAsync(work, 'add', '-A');
    await gitAsync(work, '-c', 'user.name=t', '-c', 'user.email=t@koine.invalid', 'commit', '-q', '-m', 'rollback of koine');
    await gitAsync(work, 'push', '-q', 'origin', 'HEAD:main');
    const merge = (await gitAsync(work, 'rev-parse', 'HEAD')).trim();
    await gitAsync(work, 'fetch', '-q', 'origin', '+refs/heads/ledger:refs/remotes/origin/ledger');
    // the command, once the agent reads the row (it fetches main every second here)
    let r: Awaited<ReturnType<typeof submit>> | undefined;
    for (let i = 0; i < 30 && !r; i++) {
      // step 2 runs in the session's worktree (no --cwd)
      r = await inDir(cwd, () => submit({ repo: work, project: 'koine', socket, agentUid: process.getuid!(), commit: merge })).catch(e => {
        if (!(e instanceof RollbackError) || !String(e.message).includes('effectivity')) throw e;
        return undefined;
      });
      if (!r) await new Promise(res => setTimeout(res, 1000));
    }
    expect(r?.rollback, err).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    expect(r?.drafts.length).toBe(1);
    expect(r?.voids, err).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    // in main: T58 holds the segment void, nothing leased; the floor is the segment's end
    await until('the void in the export', async () => (await leases()).includes('\t作废\t'));
    const rows = (await leases()).split('\n').slice(1).filter(Boolean).map(l => l.split('\t'));
    expect(rows.map(x => x[4])).toEqual(['作废']);
    const ev = (await gitAsync(origin, 'show', `ledger:${(await gitAsync(origin, 'ls-tree', '--name-only', 'ledger', 'events/')).trim().split('\n').pop()}`)).trim().split('\n').map(l => JSON.parse(l) as Record<string, any>);
    expect(ev.filter(e => e.type === 'id.void').map(e => [e.mode, e.payload.from, e.payload.to])).toEqual([['shadow', Number(rows[0][1]), Number(rows[0][2])]]);
    await stopGroup(service);
  });

  it.skipIf(!built)('one command starts the server, the agent and the export; a session\'s event reaches the temporary koine\'s ledger, signed with the test key', { timeout: 120_000 }, async () => {
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'ts-')));
    dirs.push(d);
    const cwd = path.join(d, 'w', 'koine', '0.3-x');
    mkdirSync(cwd, { recursive: true });
    const dir = path.join(d, 's');
    const service = spawn(TSX, ['ledger/test-service.ts', '--dir', dir, '--state', 'koine:0.3:台账', '--worktrees', path.join(d, 'w'), '--every', '1'], {
      cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    groups.push(service);
    let err = '';
    service.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, unknown>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      service.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, unknown>));
      });
      service.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });
    expect(ready).toMatchObject({ ready: true, socket: path.join(dir, 'sock', 's'), origin: path.join(dir, 'origin.git'), cwdHelper: path.join(dir, 'cwd', 's') });
    const answer = await ask(String(ready.socket), cwd, {
      op: 'submit', actor: { session: 'project', label: 'test' },
      events: [{ type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about: 'koine#1', kind: 'consult' } }],
    });
    expect(answer, err).toMatchObject({ ok: true, project: 'koine', outcomes: [{ status: 'stored', seq: 1 }] });
    const origin = String(ready.origin);
    let head: Record<string, unknown> | undefined;
    for (let i = 0; i < 40 && !head; i++) {
      head = await gitAsync(origin, 'show', 'ledger:HEAD.json').then(t => JSON.parse(t) as Record<string, unknown>, () => undefined);
      if (!head) await new Promise(r => setTimeout(r, 500));
    }
    expect(head, err).toMatchObject({ seq: 1, reconciled_through: 0 });
    const line = (await gitAsync(origin, 'ls-tree', '--name-only', 'ledger', 'events/')).trim();
    const text = await gitAsync(origin, 'show', `ledger:${line}`);
    const ev = JSON.parse(text) as Record<string, unknown>;
    expect(text).toBe(`${jcs(ev)}\n`);
    expect(ev).toMatchObject({ seq: 1, type: 'notice.send', project: 'koine', mode: 'ledger', source: 'session' });
    expect(verifyEvent(createPublicKey(readFileSync(path.join(dir, 'key.pem'), 'utf8')), ev)).toBe(true);
    expect(await gitAsync(origin, 'show', 'ledger:snapshot/koine-0.3/notices.tsv')).toBe('seq\tkind\tabout\tto\tacked\n1\tconsult\tkoine#1\tkalyx\t-\n');
    const status = await ask(String(ready.socket), cwd, { op: 'status', actor: { session: 'project', label: 'test' } });
    expect(status).toMatchObject({ ok: true, koine: expect.stringMatching(/^[0-9a-f]{40}$/), export: { head: { seq: 1 } } });
    await stopGroup(service);
    expect(service.exitCode ?? service.signalCode).not.toBeNull();
  });

  it.skipIf(!built)('the writing tool through the socket; with the server stopped the agent queues and the tool says how many wait; continued, they are posted (koine/0.3/A03/T01 no 80)', { timeout: 180_000 }, async () => {
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'ts-')));
    dirs.push(d);
    const cwd = path.join(d, 'w', 'koine', '0.3-x');
    mkdirSync(cwd, { recursive: true });
    const dir = path.join(d, 's');
    const service = spawn(TSX, ['ledger/test-service.ts', '--dir', dir, '--state', 'koine:0.3:影子', '--worktrees', path.join(d, 'w'), '--every', '1'], {
      cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
    });
    groups.push(service);
    let err = '';
    service.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, unknown>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      service.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, unknown>));
      });
      service.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });
    expect(ready.serverPid).toEqual(expect.any(Number));
    const tool = async (argv: string[]) => {
      const lines: string[] = [];
      // run from the worktree, as `npm run` there would: the agent reads this process's directory
      const code = await inDir(cwd, () => writeTool({
        argv: [...argv, '--koine', path.join(dir, 'koine'), '--worktrees', path.join(d, 'w')], cwd: process.cwd(), now: () => `${new Date().toISOString().slice(0, 19)}Z`,
        env: { ATLAS_SESSION_LABEL: 'test', ATLAS_LEDGER_SOCKET: String(ready.socket), ATLAS_LEDGER_AGENT_USER: String(process.getuid!()) },
        out: l => lines.push(l), err: l => lines.push(l),
      }));
      return { code, text: lines.join('\n') };
    };
    const send = (about: string) => ['notice.send', 'koine', '--to', 'kalyx', '--about', about, '--kind', 'consult', '--write'];
    const first = await tool(send('koine#1'));
    expect(first, err).toMatchObject({ code: 0 });
    expect(first.text).toContain('koine: 影子 in the effectivity table, mode shadow');
    expect(first.text).toContain('stored as seq 1');
    // sent again under its id, as after a write with no answer (DD-427): the server's own refusal is told as what it is, and nothing is stored
    const id = /stored as seq 1 \((\S+)\)/.exec(first.text)![1];
    const again = await tool([...send('koine#1'), '--id', id]);
    expect(again.code, again.text).toBe(1);
    expect(again.text).toMatch(/refused: server-409: id \S+ is already the id of seq 1 with other content\nthe ledger holds the id \S+ already, seq 1, which this checkout's export does not show yet: /);
    const pid = Number(ready.serverPid);
    process.kill(pid, 'SIGSTOP');
    let queued;
    try {
      queued = await tool(send('koine#2'));
    } finally {
      process.kill(pid, 'SIGCONT');
    }
    expect(queued.code, `${queued.text}\n${err}`).toBe(0);
    expect(queued.text).toContain('queued');
    expect(queued.text).toContain('1 event(s) of this project wait in the agent\'s queue');
    // Continued, the server answers again; the agent's client tries it only once its back-off after
    // the timed-out post has passed (30 s, ledger/agent/server.ts), and the queue is posted then.
    const until = Date.now() + 75_000;
    let flushed = await tool(['flush']);
    while (flushed.text.includes('wait in the agent') && Date.now() < until) {
      await new Promise(r => setTimeout(r, 2000));
      flushed = await tool(['flush']);
    }
    expect(flushed.code, flushed.text).toBe(0);
    expect(flushed.text).not.toContain('wait in the agent');
    const origin = String(ready.origin);
    let head: Record<string, unknown> | undefined;
    for (let i = 0; i < 40 && head?.seq !== 2; i++) {
      head = await gitAsync(origin, 'show', 'ledger:HEAD.json').then(t => JSON.parse(t) as Record<string, unknown>, () => undefined);
      if (head?.seq !== 2) await new Promise(r => setTimeout(r, 500));
    }
    expect(head, err).toMatchObject({ seq: 2 });
    await stopGroup(service);
  });
});

// koine/0.3/A04/T03 D5 (0.3's DD-374): the default start and the seed. The cases that start the service take their
// --state from a checked-in effectivity table (tests/fixtures/test-service/effectivity-five-shadow.md: the five
// projects in 影子, the default start of the cutover rehearsal, koine/0.3/C01/T00 batch 2) by the function of the
// default start, not from the status values of this checkout's tracking.md, which a project's cutover changes
// (0.3's DD-370, DD-371).
const FIVE = readFileSync(new URL('../fixtures/test-service/effectivity-five-shadow.md', import.meta.url), 'utf8');
const METADATA = readFileSync(path.join(ATLAS, '..', 'docs', 'governance', 'metadata.md'), 'utf8');

/** The service started in `<d>/s` with `args`: its ready line, and its stderr so far. */
async function startService(d: string, args: readonly string[]): Promise<{ service: ChildProcess; ready: Record<string, unknown>; err: () => string }> {
  const service = spawn(TSX, ['ledger/test-service.ts', '--dir', path.join(d, 's'), ...args], {
    cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true,
  });
  groups.push(service);
  let err = '';
  service.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
  const ready = await new Promise<Record<string, unknown>>((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
    service.stdout!.setEncoding('utf8').on('data', (x: string) => {
      out += x;
      if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, unknown>));
    });
    service.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
  });
  return { service, ready, err: () => err };
}

/** A commit of `files` on HEAD of the clone `work`; its hash. */
async function commitFiles(work: string, files: Record<string, string>, message: string): Promise<string> {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(work, p)), { recursive: true });
    writeFileSync(path.join(work, p), text);
  }
  await gitAsync(work, 'add', '-A');
  await gitAsync(work, '-c', 'user.name=t', '-c', 'user.email=t@koine.invalid', 'commit', '-q', '-m', message);
  return (await gitAsync(work, 'rev-parse', 'HEAD')).trim();
}

/**
 * The rehearsal's r12 (r12-cross-project) against the service started with `states` and --reconcile: once the
 * import is in the export, a pull request on the temporary koine's main whose first parent turns koine's row to
 * 台账 and whose change adds a koine batch record citing kalyx's CD-26, kosmo's UD-73, kyto's MD-29, krepi's
 * KD-338 and koine's DD-216, judged by the CI step (ci/ledger-refs.ts) as the job judges it. The first parent
 * also holds a page naming the five numbers, as koine's main holds them in each project's pages (the temporary
 * koine holds only the seed, and UD-73 is on kosmo's closed 0.1 page): they are references, not new numbers.
 */
async function r12(states: readonly string[]) {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'ts-')));
  dirs.push(d);
  const cwd = path.join(d, 'w', 'koine', '0.3-x');
  mkdirSync(cwd, { recursive: true });
  const begun = Date.now();
  const { service, ready, err } = await startService(d, [...states.flatMap(s => ['--state', s]), '--worktrees', path.join(d, 'w'), '--every', '1', '--fetch', '1', '--reconcile', '--seed', SEED]);
  const actor = { session: 'project', label: 'test' };
  const origin = String(ready.origin);
  const exported = (): Promise<Record<string, unknown>> => gitAsync(origin, 'show', 'ledger:HEAD.json').then(t => JSON.parse(t) as Record<string, unknown>, e => ({ error: String(e) }));
  // The agent answers one request at a time, in arrival order (ledger/agent/agent.ts, `handle`), and the import of
  // every --state project signs and posts its events in one turn (`runInternal`): a status sent meanwhile is answered
  // after it, which with five projects took over a minute on the CI runner (koine#1289, review 1). An ask with no
  // answer in its time (60 s, never past the wait's end) is therefore no failure: the wait asks again, and only its
  // own end bounds it. Its failure names how far the export got, which git reads without waiting on the agent.
  const status = async (end: number): Promise<Record<string, any> | undefined> => {
    try {
      return await ask(String(ready.socket), cwd, { op: 'status', actor }, Math.max(1_000, Math.min(60_000, end - Date.now())));
    } catch (e) {
      if (/^no answer within /.test((e as Error).message)) return undefined;
      throw e;
    }
  };
  const until = async (what: string, ok: (s: Record<string, any>) => boolean, seconds: number, from = Date.now()) => {
    const end = from + seconds * 1000;
    for (;;) {
      const s = await status(end);
      if (s && ok(s)) return s;
      if (Date.now() > end) throw new Error(`${what} not within ${seconds} s: ${s ? JSON.stringify(s.reconcile ?? s.import ?? {}) : 'no answer'}; the export's HEAD.json: ${JSON.stringify(await exported())}\n${err()}`);
      await new Promise(r => setTimeout(r, 1000));
    }
  };
  // The reconciler starts once the import is written; a round of the export after that (every second here) exports
  // every event stored, and the rounds after it are idle. (HEAD.json's reconciled_through is not waited for: an
  // export that reached the import's last event before the reconciler was primed keeps what it wrote until the next
  // event.) The start is waited for from the service's start, within the case's 300 s: the five rows took 158.9 s
  // of the 180 s they had on the CI runner (koine#1289, verify 1), so these two cases have 300 s.
  await until('the reconciler\'s start (from the service\'s start)', s => s.reconcile?.through === ready.since && s.reconcile?.restored === true, 270, begun);
  const started = Date.now();
  for (;;) {
    await new Promise(r => setTimeout(r, 1000));
    const s = await status(started + 60_000);
    const head = await exported();
    if (s && Date.now() - started > 3000 && s.export?.state === 'idle' && typeof head.seq === 'number' && head.seq > 0 && head.seq === s.export?.head?.seq) break;
    if (Date.now() - started > 60_000) throw new Error(`the export is not idle within 60 s: ${s ? JSON.stringify(s.export) : 'no answer'} ${JSON.stringify(head)}\n${err()}`);
  }
  const work = path.join(d, 'pr');
  await gitAsync(d, 'clone', '-q', origin, work);
  await gitAsync(work, 'fetch', '-q', 'origin', '+refs/heads/ledger:refs/remotes/origin/ledger');
  const tracking = readFileSync(path.join(work, 'docs/governance/tracking.md'), 'utf8');
  expect(tracking).toContain('| koine | 0.3 | 影子 |');
  await commitFiles(work, {
    'docs/governance/tracking.md': tracking.replace('| koine | 0.3 | 影子 |', '| koine | 0.3 | 台账 |'),
    'docs/r12-numbers.md': '# 跨项目的编号\n\nkalyx 的 CD-26、kosmo 的 UD-73、kyto 的 MD-29、krepi 的 KD-338、koine 的 DD-216。\n',
  }, 'koine cutover');
  const rev = await commitFiles(work, {
    'progress/history/koine/2026-12-15-c01-t00-batch3.md': [
      '---', 'kind: batch', 'date: 2026-12-15', 'task: koine/0.3/C01/T00', 'batch: 3', 'criteria_unchecked: 1', '---', '',
      '本批未勾选（第 1 次）', '', '# 批次记录：koine/0.3/C01/T00 批 3', '',
      '- 跨项目：kalyx 的 CD-26、kosmo 的 UD-73、kyto 的 MD-29、krepi 的 KD-338 照各自的切换任务处置；koine 的 DD-216 见开工记录。', '',
    ].join('\n'),
  }, 'r12: cross-project references');
  const refs = await readLedgerRefs(work, rev);
  expect([...refs.ledger], err()).toEqual([['koine', '0.3']]);
  expect(refs.infoOnly).toBeUndefined();
  const judged = await judgeLedgerRefs(work, refs);
  const problems = judged.lines.flatMap(l => /^error: (ledger-ref-[a-z-]+): ([A-Z]+-[0-9]+) /.exec(l)?.slice(1, 3).join(' ') ?? []).sort();
  return { d, ready, err, until, service, judged, problems };
}

describe('the default start and the seed (koine/0.3/A04/T03 D5, 0.3\'s DD-374)', () => {
  it('without --state the rows of the effectivity table, a usage error when it does not read or has none; the seed holds each --state project\'s current stage status page and plan and its row\'s plan, with a split stage\'s milestone pages', () => {
    const states = defaultStates(FIVE, METADATA);
    expect(states).toEqual(['koine:0.3:影子', 'kalyx:0.3:影子', 'kosmo:0.2:影子', 'kyto:0.1:影子', 'krepi:0.1:影子']);
    expect(defaultStates(FIVE.replace('| koine | 0.3 | 影子 |', '| koine | 0.3 | 台账 |'), METADATA)[0]).toBe('koine:0.3:台账');
    expect(statesOf(undefined, FIVE, METADATA)).toEqual(states);
    expect(statesOf(['koine:0.3:台账'], '# t\n', METADATA)).toEqual(['koine:0.3:台账']);
    expect(() => statesOf(undefined, '# t\n', METADATA)).toThrow(/^the effectivity table of docs\/governance\/tracking\.md does not read \(tracking\.md has no 台账生效表 section\); give --state$/);
    expect(() => statesOf(undefined, withEffectivity(FIVE, []), METADATA)).toThrow(/^the effectivity table of docs\/governance\/tracking\.md has no row; give --state$/);
    const row = (p: string, x: string) => `| casξ · ${p} | 进行 | IN PROGRESS | 2026-11-03 | — | ${p} | [${p} ${x} 状态](projects/${p}-${x}.md)；[${x} 阶段计划](../plans/${p}-${x}.md) |`;
    // kyto's row links no status page here: it has only its row's plan.
    const overview = [
      '# 进度总览', '', '## 已启动项目', '',
      '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |', '| --- | --- | --- | --- | --- | --- | --- |',
      row('krepi', '0.1'), row('kalyx', '0.3'), row('kosmo', '0.2'), '| casξ · kyto | 进行 | IN PROGRESS | 2026-11-08 | — | kyto | — |', row('koine', '0.3'), '',
    ].join('\n');
    const files = [
      'plans/kalyx-0.2.md', 'plans/kalyx-0.3.md', 'plans/koine-0.3.md', 'plans/koine-target-scope.md', 'plans/krepi-0.1-f00.md',
      'plans/krepi-0.1-v00.md', 'plans/krepi-0.1.md', 'plans/krepi-target-v0.2.md', 'plans/kyto-0.1.md',
      'progress/projects/kalyx-0.3.md', 'progress/projects/koine-0.2.md', 'progress/projects/koine-0.3.md', 'progress/projects/kosmo-0.2.md',
      'progress/projects/krepi-0.1-f00.md', 'progress/projects/krepi-0.1-v00.md', 'progress/projects/krepi-0.1.md', 'progress/projects/kyto-0.1.md',
    ];
    expect(seedFiles(['koine:0.3:影子'], overview, METADATA, files)).toEqual(['progress/README.md', 'progress/projects/koine-0.3.md', 'plans/koine-0.3.md']);
    expect(seedFiles(states, overview, METADATA, files)).toEqual([
      'progress/README.md',
      'progress/projects/koine-0.3.md', 'plans/koine-0.3.md',
      'progress/projects/kalyx-0.3.md', 'plans/kalyx-0.3.md',
      // kosmo's plan is not among the files
      'progress/projects/kosmo-0.2.md',
      'plans/kyto-0.1.md',
      'progress/projects/krepi-0.1.md', 'progress/projects/krepi-0.1-f00.md', 'progress/projects/krepi-0.1-v00.md',
      'plans/krepi-0.1.md', 'plans/krepi-0.1-f00.md', 'plans/krepi-0.1-v00.md',
    ]);
    // A row's stage other than the overview's (a project's next stage instantiated, the checked-in table still on
    // the earlier one): the plan of the row's stage too, with its milestone pages, not its status pages.
    expect(seedFiles(['kalyx:0.2:影子'], overview, METADATA, files)).toEqual(['progress/README.md', 'progress/projects/kalyx-0.3.md', 'plans/kalyx-0.3.md', 'plans/kalyx-0.2.md']);
    const next = overview.replace(row('krepi', '0.1'), row('krepi', '0.2'));
    expect(seedFiles(['krepi:0.1:影子'], next, METADATA, [...files, 'plans/krepi-0.2.md', 'progress/projects/krepi-0.2.md'])).toEqual([
      'progress/README.md', 'progress/projects/krepi-0.2.md', 'plans/krepi-0.2.md', 'plans/krepi-0.1.md', 'plans/krepi-0.1-f00.md', 'plans/krepi-0.1-v00.md',
    ]);
  });

  it.skipIf(!built)('the default start (five rows): the rehearsal\'s r12 has no problem, and a record of another project merged into main does not stop the reconciler', { timeout: 300_000 }, async () => {
    const { d, ready, err, until, service, judged, problems } = await r12(defaultStates(FIVE, METADATA));
    expect(problems, judged.lines.join('\n')).toEqual([]);
    expect(judged.lines).toContain('ledger references: 0 problem(s)');
    // A record of krepi naming a task of its stage (the rehearsal's reconciler stopped at such a record with
    // `plan-unknown`: whether the task is cancelled was not known, the plan view had only koine's plan).
    const other = path.join(d, 'other');
    await gitAsync(d, 'clone', '-q', String(ready.origin), other);
    const merged = await commitFiles(other, {
      'progress/history/krepi/2026-12-15-r12-plan-change.md': [
        '---', 'kind: plan-change', 'date: 2026-12-15', 'tasks: [krepi/0.1/F04/T07]', '---', '',
        '# krepi 0.1 计划变更（测试服务的样例）', '', '- 不改计划：对账器问计划视图该任务是否取消。', '',
      ].join('\n'),
    }, 'krepi: a plan change');
    await gitAsync(other, 'push', '-q', 'origin', 'HEAD:main');
    const s: Record<string, any> = await until('the reconciler through the record of krepi', x => x.reconcile?.through === merged, 90);
    expect(s.reconcile?.alarms ?? {}, err()).toEqual({});
    expect(s.reconcile?.mirror, err()).toBeUndefined();
    await stopGroup(service);
  });

  it.skipIf(!built)('koine alone: the r12 references of the other projects have no floor (ledger-ref-unknown ×4), as before the default start took every row', { timeout: 300_000 }, async () => {
    const { judged, problems, service } = await r12(defaultStates(FIVE, METADATA).filter(s => s.startsWith('koine:')));
    expect(problems, judged.lines.join('\n')).toEqual(['ledger-ref-unknown CD-26', 'ledger-ref-unknown KD-338', 'ledger-ref-unknown MD-29', 'ledger-ref-unknown UD-73']);
    await stopGroup(service);
  });
});
