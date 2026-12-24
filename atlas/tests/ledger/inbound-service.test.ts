// GitHub's events through the whole test service (koine/0.4/A00/T00 D2, D3 and D6; ledger/test-service.ts, --inbound): a
// signed delivery to the server's hooks port starts a round of the agent's reconciler, whose own timer is set to an
// hour (--poll), while GitHub limits the backfill. "Row n" is a row of progress/data/koine-0.4/a00-t00-inbound-cases.tsv;
// the backfill and the waker by themselves are in inbound.test.ts.

import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { PULLS_REPO, type PullsFile } from '../../ledger/test-service.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
/** The seed of the test service's own cases (test-service.test.ts): this checkout's progress/ and plans/ are not read. */
const SEED = fileURLToPath(new URL('../fixtures/test-service/seed/', import.meta.url));

let service: ChildProcess | undefined;
let dir: string | undefined;
afterEach(async () => {
  const c = service;
  if (c && c.exitCode === null && c.signalCode === null) {
    await new Promise<void>(resolve => {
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
  if (dir) rmSync(dir, { recursive: true, force: true });
}, 20_000);

const git = (repo: string, ...args: string[]): Promise<string> => new Promise((resolve, reject) => {
  execFile('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@koine.invalid', ...args], { encoding: 'utf8', timeout: 20_000 }, (e, out) => (e ? reject(e) : resolve(out.trimEnd())));
});

describe('GitHub\'s events through the test service', () => {
  it.skipIf(!existsSync(PEERCRED_PATH))('a push, and a pull request of koine\'s own closed without a merge, each start a round at once; GitHub\'s limit on the backfill holds neither the rounds nor a session (rows 31, 34)', { timeout: 180_000 }, async () => {
    const d = (dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'is-'))));
    const cwd = path.join(d, 'w', 'koine', '0.3-x');
    mkdirSync(cwd, { recursive: true });
    const pulls = path.join(d, 'pulls.json');
    // the paths only the backfill reads; the reconciler asks for pull requests alone
    const limited: PullsFile = { repos: { [PULLS_REPO]: { pulls: [] } }, fail: { path: '/commits', status: 403, headers: { 'retry-after': '600' } } };
    writeFileSync(pulls, JSON.stringify(limited));
    service = spawn(path.join(ATLAS, 'node_modules', '.bin', 'tsx'), [
      'ledger/test-service.ts', '--dir', path.join(d, 's'), '--state', 'koine:0.3:影子', '--worktrees', path.join(d, 'w'), '--every', '1',
      '--reconcile', '--poll', '3600', '--pulls', pulls, '--inbound', '--seed', SEED,
    ], { cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const running = service;
    let err = '';
    running.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, string>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      running.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, string>));
      });
      running.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });

    /** One request on the socket, from the worktree the agent reads this process's directory for. */
    const ask = async (request: Record<string, unknown>, ms = 60_000): Promise<Record<string, any>> => {
      const was = process.cwd();
      process.chdir(cwd);
      try {
        return await new Promise<Record<string, any>>((resolve, reject) => {
          const c = net.createConnection(ready.socket);
          let data = '';
          c.setEncoding('utf8');
          c.setTimeout(ms, () => c.destroy(new Error(`no answer within ${ms / 1000} s:\n${err}`)));
          c.on('connect', () => c.write(`${JSON.stringify({ ...request, actor: { session: 'project', label: 'test' } })}\n`));
          c.on('data', x => (data += x));
          c.on('end', () => resolve(JSON.parse(data) as Record<string, any>));
          c.on('error', reject);
        });
      } finally {
        process.chdir(was);
      }
    };
    /** Asks until there is an answer; a little under the case's limit in all, to end with the service's log. The first round imports the project. */
    const end = Date.now() + 165_000;
    const until = async <T>(what: string, look: () => Promise<T | undefined>): Promise<T> => {
      for (;;) {
        const got = await look();
        if (got !== undefined) return got;
        if (Date.now() > end) throw new Error(`${what} did not come:\n${err}`);
        await new Promise(r => setTimeout(r, 200));
      }
    };
    const status = (what: string, ok: (s: Record<string, any>) => boolean) => until(what, async () => {
      const s = await ask({ op: 'status' }, 120_000);
      return ok(s) ? s : undefined;
    });
    const deliver = async (event: string, value: Record<string, unknown>) => {
      const body = JSON.stringify({ repository: { full_name: PULLS_REPO }, ...value });
      const res = await fetch(`${ready.hooks}/github`, {
        method: 'POST', body, signal: AbortSignal.timeout(20_000),
        headers: {
          'content-type': 'application/json', 'x-github-event': event, 'x-github-delivery': randomUUID(),
          'x-hub-signature-256': `sha256=${createHmac('sha256', readFileSync(ready.hooksSecret, 'utf8')).update(body).digest('hex')}`,
        },
      });
      expect([res.status, await res.json()]).toEqual([202, expect.objectContaining({ changed: 1 })]);
    };

    // It wakes for what comes after it first asked; before that the rounds have only their timer.
    const before = await status('the first answer of the run table', s => s.inbound?.wake?.cursor !== undefined && s.inbound?.backfill?.github !== undefined);
    expect(before.inbound).toMatchObject({ backfill: { github: { reason: 'GitHub\'s rate limit: wait 600 s', tries: 1 } }, wake: { cursor: 0 } });
    expect([before.inbound.wake.woken, before.reconcile?.through]).toEqual([undefined, ready.since]); // no round yet

    const work = path.join(d, 'pr');
    await git(d, 'clone', '-q', ready.origin, work);
    writeFileSync(path.join(work, 'a.md'), '# a\n');
    await git(work, 'add', '-A');
    await git(work, 'commit', '-q', '-m', 'a merge');
    await git(work, 'push', '-q', 'origin', 'HEAD:main');
    const head = await git(work, 'rev-parse', 'HEAD');
    await deliver('push', { ref: 'refs/heads/main', before: ready.since, after: head, deleted: false, head_commit: { id: head, timestamp: await git(work, 'show', '-s', '--format=%cI', 'HEAD') } });
    const woken = await status('the round after the push', s => s.reconcile?.through === head);
    expect(woken.inbound).toMatchObject({ backfill: { github: { tries: 1 } }, wake: { cursor: 1, woken: expect.any(String) } });
    // and the plan and the records the guards judge on are read again: their own timer (five minutes) comes after this case's limit (DD-546)
    await status('main read again after the push', s => s.koine === head);

    const record = 'progress/history/koine/2026-12-07-a05-t01-x-batch1.md';
    const answer = await ask({ op: 'submit', events: [{ type: 'claim.propose', subject: 'koine/0.3/A05/T01', payload: { claim: 'checked', record, values: { criteria_checked: ['D1'] } } }] });
    expect(answer, err).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });

    // GitHub's times are whole seconds, and a close before the claim says nothing about it
    const closed = `${new Date(Date.now() + 2000).toISOString().slice(0, 19)}Z`;
    const pull = {
      number: 7, state: 'closed', draft: false, merged_at: null, merge_commit_sha: null, updated_at: closed, closed_at: closed,
      head: { sha: head, ref: 'topic', repo: { full_name: PULLS_REPO } }, base: { repo: { full_name: PULLS_REPO } },
    };
    writeFileSync(pulls, JSON.stringify({ ...limited, repos: { [PULLS_REPO]: { pulls: [{ ...pull, files: [record] }] } } } satisfies PullsFile));
    await deliver('pull_request', { action: 'closed', pull_request: pull });
    const reject = await until('the rejection of the claim', async () => {
      const files = (await git(ready.origin, 'ls-tree', '--name-only', 'ledger', 'events/').catch(() => '')).split('\n').filter(Boolean);
      for (const f of files) {
        for (const l of (await git(ready.origin, 'show', `ledger:${f}`)).split('\n').filter(Boolean)) {
          const e = JSON.parse(l) as Record<string, any>;
          if (e.type === 'claim.reject' && e.payload?.record === record) return e;
        }
      }
      return undefined;
    });
    expect(reject, err).toMatchObject({ source: 'reconciler', subject: 'koine/0.3/A05/T01', payload: { claim: 'checked' } });
  });
});
