// The ledger's test service (koine/0.3/A05/T00 batch 3, D4; inventory row 79): one command starts
// the server, the agent and the export on this machine; an event a session writes through the socket
// reaches the temporary koine's `ledger` branch, signed with the test key. The service and its
// children run in their own process group, stopped after the case; every wait has a time limit, and
// nothing here waits synchronously on a process.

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
import { withEffectivity } from '../../ledger/test-service.ts';
import { jcs } from '../../shared/ledger/jcs.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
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

/** One request on the socket, its answer; fails after 10 s. */
function ask(sock: string, request: unknown): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.setTimeout(10_000, () => c.destroy(new Error('no answer within 10 s')));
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
    expect(() => withEffectivity('# t\n', [])).toThrow(/no effectivity table/);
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
    expect(ready).toMatchObject({ ready: true, socket: path.join(dir, 'sock', 's'), origin: path.join(dir, 'origin.git') });
    const answer = await ask(String(ready.socket), {
      op: 'submit', cwd, actor: { session: 'project', label: 'test' },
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
    const status = await ask(String(ready.socket), { op: 'status', cwd, actor: { session: 'project', label: 'test' } });
    expect(status).toMatchObject({ ok: true, koine: expect.stringMatching(/^[0-9a-f]{40}$/), export: { head: { seq: 1 } } });
    await stopGroup(service);
    expect(service.exitCode ?? service.signalCode).not.toBeNull();
  });
});
