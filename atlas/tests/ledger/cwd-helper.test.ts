// The project from the peer process's working directory (koine/0.3/A05/T03 D3, DD-278; OD-D388): the
// reading of processes (ledger/agent/proc.ts), the working-directory helper (ledger/cwd-helper/) and the
// agent's socket asking it (ledger/agent/socket.ts, cwd.ts).
//
// What runs for real and what is injected. With the native module built (`npm run -s native:build`;
// LEDGER_NATIVE_REQUIRED=1 in CI makes a missing module fail instead of skip), the reading of this
// machine's processes is real: macOS's sysctl and proc_pidinfo on the owner's Mac (through heavy.sh),
// Linux's /proc in CI. Here one user stands for the owner and for the agent's user alike (there is no
// agent user on the Mac, and none is made for the tests): the helper, the agent's socket and the
// clients all run as this user, so the uid checks pass for real and the refusals of other uids are
// checked with an injected peer reader. Clients that must be in a worktree are child processes started
// there; Linux's "cannot read, so refuse" is checked with an injected reading of /proc on every
// platform. The servers answer in this process: nothing here waits for a child synchronously (see
// agent-socket.test.ts), and every case that opens a socket or starts a process has its own time limit.

import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, chownSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { askCwd, CwdUnread, peerProcess } from '../../ledger/agent/cwd.ts';
import { parseStat, parseStatusUids, ProcError, ProcGone, procOf, startOf, type LinuxFs, type Proc } from '../../ledger/agent/proc.ts';
import { listen, loadNative, PEERCRED_PATH, type PeerProcess, type ReadPeer } from '../../ledger/agent/socket.ts';
import { Store } from '../../ledger/agent/store.ts';
import { answerFor, checkHelperSocketDir, primaryGroupOf, serveHelper } from '../../ledger/cwd-helper/helper.ts';
import { ACTOR, FakeServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const built = existsSync(PEERCRED_PATH);
const required = process.env.LEDGER_NATIVE_REQUIRED === '1';
const UID = process.getuid!();
const LIMIT = { timeout: 30_000 };
const dirs: string[] = [];
const servers: net.Server[] = [];
const children: ChildProcess[] = [];
const workers: Worker[] = [];
afterEach(async () => {
  for (const w of workers.splice(0)) await w.terminate();
  for (const c of children.splice(0)) if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
  for (const s of servers.splice(0)) s.close();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
/** A new directory, by its real path (the working directories read are real paths); short, for the sockets. */
const tmp = () => {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'lc-')));
  dirs.push(d);
  return d;
};
const native = () => loadNative(PEERCRED_PATH);

/** A child that sleeps in `cwd` until killed or its stdin closes. */
function sleeper(cwd: string): ChildProcess {
  const c = spawn(process.execPath, ['-e', "process.stdin.on('end', () => process.exit(0)); process.stdin.resume(); setTimeout(() => {}, 60000);"], { cwd, stdio: ['pipe', 'ignore', 'ignore'] });
  children.push(c);
  return c;
}

const exited = (c: ChildProcess) => new Promise<void>(resolve => (c.exitCode !== null || c.signalCode !== null ? resolve() : c.once('exit', () => resolve())));

/**
 * A client process in `cwd`: connects to `sock`, sends `request`, prints the answer and exits. With
 * `hold`, after sending it waits for its stdin to close and exits without reading (a peer that leaves).
 */
function client(cwd: string, sock: string, request: unknown, hold = false): { child: ChildProcess; answer: Promise<{ status: number | null; stdout: string; stderr: string }> } {
  const script = [
    "import net from 'node:net';",
    "setTimeout(() => { console.error('no answer within 10 s'); process.exit(4); }, 10000).unref();",
    'const c = net.createConnection(process.argv[1]);',
    "let d = ''; c.setEncoding('utf8');",
    `c.on('connect', () => c.write(process.argv[2] + '\\n', () => { if (${hold}) { process.stdin.on('end', () => process.exit(0)); process.stdin.resume(); } }));`,
    "c.on('data', x => (d += x)); c.on('end', () => { process.stdout.write(d); process.exit(0); });",
    "c.on('error', e => { console.error(e.message); process.exit(3); });",
  ].join('\n');
  const child = spawn(process.execPath, ['--input-type=module', '-e', script, sock, JSON.stringify(request)], { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
  children.push(child);
  let stdout = '';
  let stderr = '';
  child.stdout!.setEncoding('utf8').on('data', (x: string) => (stdout += x));
  child.stderr!.setEncoding('utf8').on('data', (x: string) => (stderr += x));
  const answer = new Promise<{ status: number | null; stdout: string; stderr: string }>(resolve => child.on('close', status => resolve({ status, stdout, stderr })));
  return { child, answer };
}

/** One request from this process on `sock`, its answer. */
function ask(sock: string, request: unknown): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.setTimeout(10_000, () => c.destroy(new Error(`no answer on ${sock} within 10 s`)));
    c.on('connect', () => c.write(`${JSON.stringify(request)}\n`));
    c.on('data', x => (data += x));
    c.on('end', () => resolve(JSON.parse(data) as Record<string, unknown>));
    c.on('error', reject);
  });
}

/** A /proc of injected files (Linux's reading, on any platform). */
function fakeProcFs(files: Record<string, string | NodeJS.ErrnoException>, links: Record<string, string | NodeJS.ErrnoException>): LinuxFs {
  const get = (m: Record<string, string | NodeJS.ErrnoException>, f: string) => {
    const v = m[f];
    if (v === undefined) throw Object.assign(new Error(`ENOENT: ${f}`), { code: 'ENOENT' });
    if (typeof v !== 'string') throw v;
    return v;
  };
  return { readFileSync: f => get(files, f), readlinkSync: f => get(links, f) };
}
const errno = (code: string) => Object.assign(new Error(code), { code }) as NodeJS.ErrnoException;
const STAT = (pid: number, state = 'S', start = '123456') => `${pid} (node (x) y) ${state} 1 ${pid} ${pid} 0 -1 4194304 1 0 0 0 0 0 0 0 20 0 7 0 ${start} 1000 100\n`;
const STATUS = (ruid: number, uid = ruid) => `Name:\tnode\nState:\tS (sleeping)\nUid:\t${ruid}\t${uid}\t${uid}\t${uid}\nGid:\t20\t20\t20\t20\n`;

describe('reading a process (ledger/agent/proc.ts)', () => {
  it('is built where CI requires it', () => {
    if (required) expect(built).toBe(true);
  });

  it('Linux: field 22 of /proc/<pid>/stat is the start, field 3 the state, past a command holding spaces and parentheses; the Uid line of status', () => {
    expect(parseStat(STAT(42, 'S', '987654321'))).toEqual({ state: 'S', start: '987654321' });
    expect(parseStat(STAT(42, 'Z'))).toMatchObject({ state: 'Z' });
    expect(() => parseStat('42 (x) S 1 2')).toThrow(ProcError);
    expect(parseStatusUids(STATUS(501, 0))).toEqual({ ruid: 501, uid: 0 });
    expect(() => parseStatusUids('Name:\tx\n')).toThrow(ProcError);
  });

  it('Linux, through an injected /proc: no such process is gone, an exited one too; a directory that cannot be read is refused with its errno; a removed one too', () => {
    const fs = fakeProcFs(
      { '/proc/7/stat': STAT(7), '/proc/7/status': STATUS(UID), '/proc/8/stat': STAT(8, 'Z'), '/proc/8/status': STATUS(UID), '/proc/9/stat': STAT(9), '/proc/9/status': STATUS(UID), '/proc/10/stat': errno('EACCES') },
      { '/proc/7/cwd': '/w/worktrees/koine/kalyx-0.2-x/atlas', '/proc/9/cwd': errno('EACCES'), '/proc/8/cwd': '/w/worktrees/koine/x (deleted)' },
    );
    const p = procOf({}, 'linux', fs);
    expect(p.info(7)).toEqual({ uid: UID, ruid: UID, start: '123456', zombie: false });
    expect(startOf(p, 7)).toBe('123456');
    expect(p.cwd(7)).toBe('/w/worktrees/koine/kalyx-0.2-x/atlas');
    expect(() => p.info(6)).toThrow(ProcGone);
    expect(() => p.cwd(6)).toThrow(ProcGone);
    expect(() => startOf(p, 8)).toThrow(ProcGone);
    expect(() => p.cwd(8)).toThrow(/no current directory/);
    expect(() => p.cwd(9)).toThrow(expect.objectContaining({ code: 'EACCES' }));
    expect(() => p.info(10)).toThrow(expect.objectContaining({ code: 'EACCES' }));
    expect(() => p.info(0)).toThrow(/not a pid/);
    expect(() => p.cwd(-1)).toThrow(/not a pid/);
    expect(() => procOf({}, 'darwin')).toThrow(/no procinfo/);
  });

  it.skipIf(!built)('on this platform, for real: this process\'s uids and a start that does not change; a child\'s working directory; gone once it exited; another user\'s directory refused', LIMIT, async () => {
    const p = procOf(native());
    const me = p.info(process.pid);
    expect(me).toMatchObject({ uid: UID, ruid: UID, zombie: false });
    expect(p.info(process.pid).start).toBe(me.start);
    const d = tmp();
    const c = sleeper(d);
    await new Promise(r => setTimeout(r, 200));
    const start = startOf(p, c.pid!);
    expect(start).not.toBe(me.start);
    expect(p.cwd(c.pid!)).toBe(d);
    c.stdin!.end();
    await exited(c);
    expect(() => startOf(p, c.pid!)).toThrow(ProcGone);
    // pid 1 is root's: its start is read without any right over it, its directory is not
    expect(p.info(1)).toMatchObject({ uid: 0 });
    expect(() => p.cwd(1)).toThrow(ProcError);
  });
});

describe('the working-directory helper (ledger/cwd-helper/)', () => {
  const fake = (o: { uid?: number; ruid?: number; zombie?: boolean; gone?: boolean; cwd?: string | Error } = {}): Proc => ({
    info: () => {
      if (o.gone) throw new ProcGone('no process 7');
      return { uid: o.uid ?? UID, ruid: o.ruid ?? o.uid ?? UID, start: 's', zombie: o.zombie ?? false };
    },
    cwd: () => {
      if (o.cwd instanceof Error) throw o.cwd;
      return o.cwd ?? '/w/worktrees/koine/x';
    },
  });

  it('answers only for the owner\'s processes, after the uid; refuses what is not one pid', () => {
    const o = (p: Proc) => ({ owner: UID, proc: p });
    expect(answerFor(o(fake()), '{"pid":7}')).toEqual({ ok: true, cwd: '/w/worktrees/koine/x' });
    expect(answerFor(o(fake({ uid: UID + 1 })), '{"pid":7}')).toMatchObject({ ok: false, code: 'not-owner' });
    expect(answerFor(o(fake({ uid: UID, ruid: 0 })), '{"pid":7}')).toMatchObject({ ok: false, code: 'not-owner' });
    expect(answerFor(o(fake({ gone: true })), '{"pid":7}')).toMatchObject({ ok: false, code: 'no-process' });
    expect(answerFor(o(fake({ zombie: true })), '{"pid":7}')).toMatchObject({ ok: false, code: 'no-process' });
    expect(answerFor(o(fake({ cwd: new ProcError('EPERM', 'the working directory of process 7: EPERM') })), '{"pid":7}')).toMatchObject({ ok: false, code: 'cwd-unreadable', reason: expect.stringContaining('EPERM') });
    for (const bad of ['x', '{}', '{"pid":0}', '{"pid":-3}', '{"pid":1.5}', '{"pid":"7"}', 'null', '{"pid":4294967296}']) {
      expect(answerFor(o(fake()), bad)).toMatchObject({ ok: false, code: 'bad-request' });
    }
  });

  it('serves only the agent\'s uid, before any request is read; the agent takes an answer only from the owner\'s uid; a helper that is not there does not answer', LIMIT, async () => {
    const d = tmp();
    const sock = path.join(d, 'h');
    const seen: string[] = [];
    const proc: Proc = { info: () => ({ uid: UID, ruid: UID, start: 's', zombie: false }), cwd: pid => (seen.push(String(pid)), `/w/worktrees/koine/p${pid}`) };
    const peerAs = (uid: number): ReadPeer => () => ({ uid, gid: 20, pid: 4242 });
    // the helper sees a peer of another uid: refused, nothing read
    servers.push(await serveHelper({ path: sock, agent: UID + 1, owner: UID, readPeer: peerAs(UID), proc }));
    expect(await ask(sock, { pid: 7 })).toMatchObject({ ok: false, code: 'peer-uid', uid: UID });
    expect(seen).toEqual([]);
    servers.splice(0).forEach(s => s.close());
    // the agent's uid: answered
    servers.push(await serveHelper({ path: sock, agent: UID, owner: UID, readPeer: peerAs(UID), proc }));
    expect(await askCwd({ socket: sock, owner: UID, readPeer: peerAs(UID) }, 7)).toBe('/w/worktrees/koine/p7');
    expect(statSync(sock).mode & 0o777).toBe(0o660);
    // the agent reads the helper's uid and takes nothing from another
    await expect(askCwd({ socket: sock, owner: UID, readPeer: peerAs(UID + 1) }, 7)).rejects.toMatchObject({ code: 'cwd-helper-uid' });
    // the helper's refusal is the agent's reason
    await expect(askCwd({ socket: sock, owner: UID, readPeer: peerAs(UID) }, 0)).rejects.toMatchObject({ code: 'bad-request' });
    // not there
    await expect(askCwd({ socket: path.join(d, 'none'), owner: UID, readPeer: peerAs(UID) }, 7)).rejects.toMatchObject({ code: 'cwd-helper-unreachable', message: expect.stringContaining('does not answer') });
    expect(seen).toEqual(['7']);
  });

  it.skipIf(!built)('for real: the agent\'s uid gets a child\'s working directory', LIMIT, async () => {
    const d = tmp();
    const sock = path.join(d, 'h');
    const n = native();
    servers.push(await serveHelper({ path: sock, agent: UID, owner: UID, readPeer: n.peercred, proc: procOf(n) }));
    const w = path.join(d, 'w', 'koine', 'kalyx-0.2-f04-t00');
    mkdirSync(w, { recursive: true });
    const c = sleeper(w);
    await new Promise(r => setTimeout(r, 200));
    expect(await askCwd({ socket: sock, owner: UID, readPeer: n.peercred }, c.pid!)).toBe(w);
    await expect(askCwd({ socket: sock, owner: UID, readPeer: n.peercred }, 1)).rejects.toMatchObject({ code: 'not-owner' });
  });

  it('a request over 256 bytes is refused, and the connection closed once the peer ends; a connection held open is closed at the time limit, unanswered', LIMIT, async () => {
    const d = tmp();
    const logs: string[] = [];
    const me: ReadPeer = () => ({ uid: UID, gid: 20, pid: 4242 });
    const proc: Proc = { info: () => { throw new Error('not asked'); }, cwd: () => { throw new Error('not asked'); } };
    const big = await serveHelper({ path: path.join(d, 'h'), agent: UID, owner: UID, readPeer: me, proc, log: m => logs.push(m), timeoutMs: 10_000 });
    servers.push(big);
    for (const body of ['x'.repeat(300), `{"pid":7,"pad":"${'x'.repeat(300)}"}\n`]) {
      const answer = await new Promise<string>((resolve, reject) => {
        const c = net.createConnection(path.join(d, 'h'));
        let data = '';
        c.setEncoding('utf8');
        c.on('connect', () => c.write(body));
        c.on('data', x => (data += x));
        c.on('end', () => (resolve(data), c.end()));
        c.on('error', reject);
      });
      expect(JSON.parse(answer)).toEqual({ ok: false, code: 'bad-request', reason: 'the request is too large' });
      // closed by the peer's end, well within the time limit (10 s here)
      let open = -1;
      for (let i = 0; i < 20 && open !== 0; i++) {
        await new Promise(r => setTimeout(r, 50));
        open = await new Promise<number>(r => big.getConnections((_e, n) => r(n)));
      }
      expect(open).toBe(0);
    }
    expect(logs.filter(l => l.includes('closed a connection'))).toEqual([]);
    // a request never finished: closed at the time limit (0.2 s here), with no answer
    servers.push(await serveHelper({ path: path.join(d, 't'), agent: UID, owner: UID, readPeer: me, proc, log: m => logs.push(m), timeoutMs: 200 }));
    const t0 = Date.now();
    const held = await new Promise<{ data: string; ms: number }>(resolve => {
      const c = net.createConnection(path.join(d, 't'));
      let data = '';
      c.setEncoding('utf8');
      c.on('connect', () => c.write('{"pid":'));
      c.on('data', x => (data += x));
      c.on('close', () => resolve({ data, ms: Date.now() - t0 }));
      c.on('error', () => undefined);
    });
    expect(held.data).toBe('');
    expect(held.ms).toBeGreaterThanOrEqual(150);
    expect(held.ms).toBeLessThan(5000);
    expect(logs).toContain('cwd helper: closed a connection after 0.2 s');
  });

  it('the agent gives up on a helper that does not answer within its time limit, and on one that answers more than 4 KiB (the connection closed)', LIMIT, async () => {
    const d = tmp();
    const me: ReadPeer = () => ({ uid: UID, gid: 20, pid: 4242 });
    const listenOn = async (name: string, onConnection: (s: net.Socket) => void) => {
      const s = net.createServer(onConnection);
      await new Promise<void>(resolve => s.listen(path.join(d, name), () => resolve()));
      servers.push(s);
      return path.join(d, name);
    };
    // accepts, reads, never answers
    const mute = await listenOn('m', s => (s.on('error', () => undefined), s.resume()));
    await expect(askCwd({ socket: mute, owner: UID, readPeer: me, timeoutMs: 200 }, 7)).rejects.toThrow('did not answer within 0.2 s');
    // answers 5,000 bytes and holds the connection: refused, and the agent closes it
    let closed!: () => void;
    const wasClosed = new Promise<void>(resolve => (closed = resolve));
    const chatty = await listenOn('c', s => {
      s.on('error', () => undefined);
      s.on('close', () => closed());
      s.resume();
      s.write('x'.repeat(5000));
    });
    await expect(askCwd({ socket: chatty, owner: UID, readPeer: me }, 7)).rejects.toMatchObject({ code: 'cwd-helper-answer', message: expect.stringContaining('answered more than 4 KiB') });
    await wasClosed;
    // an answer of exactly 4 KiB is taken
    const frame = `${JSON.stringify({ ok: true, cwd: '/' })}\n`.length;
    const long = `/${'a'.repeat(4096 - frame)}`;
    const full = await listenOn('f', s => {
      s.on('error', () => undefined);
      s.end(`${JSON.stringify({ ok: true, cwd: long })}\n`);
    });
    expect(Buffer.byteLength(`${JSON.stringify({ ok: true, cwd: long })}\n`)).toBe(4096);
    expect(await askCwd({ socket: full, owner: UID, readPeer: me }, 7)).toBe(long);
  });

  /**
   * A helper on a thread of its own (`script`: its body, with `s` the connection and `did` to call), so that this thread
   * can be held, as the agent's is under load, while the helper goes on; `held` holds it until `did` was called.
   */
  async function helperThread(name: string, script: string): Promise<{ socket: string; held: () => void }> {
    const socket = path.join(tmp(), name);
    const flag = new Int32Array(new SharedArrayBuffer(4));
    const w = new Worker(`
      const { workerData: { socket, flag }, parentPort } = require('node:worker_threads');
      const did = () => { Atomics.store(flag, 0, 1); Atomics.notify(flag, 0); };
      require('node:net').createServer(s => { s.on('error', () => undefined); ${script} }).listen(socket, () => parentPort.postMessage('up'));`,
    { eval: true, workerData: { socket, flag } });
    workers.push(w);
    await new Promise((resolve, reject) => (w.once('message', resolve), w.once('error', reject)));
    return { socket, held: () => expect(Atomics.wait(flag, 0, 0, 20_000)).not.toBe('timed-out') };
  }
  /** This thread held for `ms` more. */
  const hold = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  const peerMe: ReadPeer = () => ({ uid: UID, gid: 20, pid: 4242 });
  const ANSWER = JSON.stringify(`${JSON.stringify({ ok: true, cwd: '/w' })}\n`);
  const why = (p: Promise<unknown>) => p.then(a => a, (e: Error) => ({ is: e.constructor.name, code: (e as CwdUnread).code, message: e.message }));

  it('DD-528: a helper that took the connection and gives no word is told from one that is not there: no answer in time, the end or a reset without one is CwdTimeout; not there, another user\'s, too long, not JSON and a refusal are CwdUnread', LIMIT, async () => {
    const at = async (script: string, o: { timeoutMs?: number; readPeer?: ReadPeer } = {}) => {
      const h = await helperThread('h', script);
      return why(askCwd({ socket: h.socket, owner: UID, readPeer: peerMe, ...o }, 7));
    };
    expect(await at('s.resume();', { timeoutMs: 200 })).toMatchObject({ is: 'CwdTimeout', message: expect.stringContaining('did not answer within 0.2 s') });
    // the helper's own time limit (it closes unanswered), and its process ended with the request unread
    expect(await at("s.once('data', () => s.end());")).toMatchObject({ is: 'CwdTimeout', message: expect.stringContaining('gave no answer: it closed the connection') });
    expect(await at('s.destroy();')).toMatchObject({ is: 'CwdTimeout', message: expect.stringContaining('gave no answer: it closed the connection') });
    expect(await why(askCwd({ socket: path.join(tmp(), 'none'), owner: UID, readPeer: peerMe }, 7))).toMatchObject({ is: 'CwdUnread', code: 'cwd-helper-unreachable' });
    expect(await at('s.resume();', { readPeer: () => ({ uid: UID + 1, gid: 20, pid: 1 }) })).toMatchObject({ is: 'CwdUnread', code: 'cwd-helper-uid' });
    expect(await at("s.resume(); s.end('x'.repeat(5000));")).toMatchObject({ is: 'CwdUnread', code: 'cwd-helper-answer' });
    // an answer cut off is an answer that is not JSON
    expect(await at("s.resume(); s.end('{\"ok\":');")).toMatchObject({ is: 'CwdUnread', code: 'cwd-helper-answer', message: expect.stringContaining('not JSON') });
    expect(await at("s.resume(); s.end('{\"ok\":false,\"code\":\"not-owner\",\"reason\":\"x\"}');")).toMatchObject({ is: 'CwdUnread', code: 'not-owner' });
  });

  it('DD-528: this process held past the limit is not the helper\'s silence: an answer that is there by then is taken, and a connection made by then gets its time', LIMIT, async () => {
    // held after the request is written until the answer is in the socket, and on past the limit
    const early = await helperThread('e', `s.resume(); s.end(${ANSWER}, did);`);
    const readPeer: ReadPeer = fd => (process.nextTick(() => (early.held(), hold(400))), peerMe(fd));
    expect(await why(askCwd({ socket: early.socket, owner: UID, readPeer, timeoutMs: 200 }, 7))).toBe('/w');
    // held past the limit before this process has seen that it is connected
    const late = await helperThread('l', `did(); s.once('data', () => s.end(${ANSWER}));`);
    const asked = why(askCwd({ socket: late.socket, owner: UID, readPeer: peerMe, timeoutMs: 2000 }, 7));
    late.held();
    hold(2200);
    expect(await asked).toBe('/w');
    // held until the helper gave up: closed without a word, however late that is seen
    const gone = await helperThread('g', "s.on('close', did); s.destroy();");
    const left = why(askCwd({ socket: gone.socket, owner: UID, readPeer: peerMe }, 7));
    gone.held();
    expect(await left).toMatchObject({ is: 'CwdTimeout', message: expect.stringContaining('gave no answer: it closed the connection') });
  });

  it('the socket directory: the owner\'s, its group the agent\'s primary group, written by no one else and nothing for others; the primary group read with id -g', () => {
    const st = (o: { uid?: number; gid?: number; mode: number; dir?: boolean }) => () => ({ isFile: () => false, isDirectory: () => o.dir ?? true, uid: o.uid ?? UID, gid: o.gid ?? 460, mode: 0o40000 | o.mode });
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o750 }))).not.toThrow();
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o710 }))).not.toThrow();
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o751 }))).toThrow(/mode 751: others may read or search it/);
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o754 }))).toThrow(/others may read or search it/);
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o770 }))).toThrow(/group or others may write it/);
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o750, gid: 20 }))).toThrow(/has group 20, not the agent's primary group 460/);
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o750, uid: UID + 1 }))).toThrow(/belongs to uid/);
    expect(() => checkHelperSocketDir('/d', UID, 460, st({ mode: 0o750, dir: false }))).toThrow(/not a directory/);
    const calls: string[][] = [];
    expect(primaryGroupOf(460, (file, args) => (calls.push([file, ...args]), '460\n'))).toBe(460);
    expect(calls).toEqual([['/usr/bin/id', '-g', '460']]);
    expect(() => primaryGroupOf(9, () => { throw Object.assign(new Error('Command failed'), { stderr: 'id: 9: no such user\n' }); })).toThrow('the agent\'s uid 9 has no primary group (/usr/bin/id -g: id: 9: no such user)');
    expect(() => primaryGroupOf(9, () => 'x\n')).toThrow(/not a group id/);
    // for real, this user's
    expect(primaryGroupOf(UID)).toBe(process.getgid!());
  });

  it.skipIf(!built)('the bundle starts with only Node, itself and the native module; it refuses a socket directory group or others may write, others may search, or whose group is not the agent\'s primary group', { timeout: 60_000 }, async () => {
    const d = tmp();
    const bundle = path.join(d, 'ledger-cwd-helper.mjs');
    const out = execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), '--cwd-helper', bundle], { encoding: 'utf8', cwd: ATLAS });
    expect(out).toMatch(/ledger-cwd-helper\.mjs [0-9a-f]{64}/);
    const start = (sockDir: string, mode: number, agentUid = UID) => {
      mkdirSync(sockDir);
      chmodSync(sockDir, mode);
      // its group this user's primary group, the agent's here (a new directory takes its parent's group on macOS)
      chownSync(sockDir, UID, process.getgid!());
      const child = spawn(process.execPath, [bundle, '--socket', path.join(sockDir, 's'), '--agent-uid', String(agentUid), '--peercred', PEERCRED_PATH], { cwd: d, env: { PATH: '/usr/bin:/bin' }, stdio: ['ignore', 'ignore', 'pipe'] });
      children.push(child);
      let err = '';
      child.stderr!.setEncoding('utf8');
      return new Promise<{ state: string | number; err: string }>(resolve => {
        const timer = setTimeout(() => resolve({ state: 'no answer', err }), 15_000);
        child.stderr!.on('data', (x: string) => {
          err += x;
          if (err.includes('listening on')) (clearTimeout(timer), resolve({ state: 'listening', err }));
        });
        child.on('exit', code => (clearTimeout(timer), resolve({ state: code ?? -1, err })));
      });
    };
    const ok = await start(path.join(d, 'a'), 0o750);
    expect(ok.state, ok.err).toBe('listening');
    const c = sleeper(d);
    await new Promise(r => setTimeout(r, 200));
    expect(await askCwd({ socket: path.join(d, 'a', 's'), owner: UID, readPeer: native().peercred }, c.pid!)).toBe(d);
    const loose = await start(path.join(d, 'b'), 0o770);
    expect(loose.state).toBe(1);
    expect(loose.err).toMatch(/group or others may write it/);
    const searchable = await start(path.join(d, 'c'), 0o755);
    expect(searchable.state).toBe(1);
    expect(searchable.err).toMatch(/mode 755: others may read or search it/);
    // root's primary group (0) is not this directory's
    const otherGroup = await start(path.join(d, 'e'), 0o750, 0);
    expect(otherGroup.state).toBe(1);
    expect(otherGroup.err).toMatch(new RegExp(`has group ${process.getgid!()}, not the agent's primary group 0`));
    const noUser = await start(path.join(d, 'f'), 0o750, 2147483646);
    expect(noUser.state).toBe(1);
    expect(noUser.err).toMatch(/the agent's uid 2147483646 has no primary group/);
  });

  it('the launchd template runs the helper as the owner, kept alive; deploy/README.md says how to install it', () => {
    const plist = readFileSync(path.join(ATLAS, 'deploy', 'launchd', 'ledger-cwd-helper.plist'), 'utf8');
    expect(plist).toMatch(/<key>UserName<\/key><string>@OWNER@<\/string>/);
    expect(plist).toMatch(/<key>KeepAlive<\/key><true\/>/);
    expect(plist).toMatch(/<string>@NODE@<\/string>\s*<string>@HELPER@<\/string>\s*<string>--socket<\/string><string>@SOCKET@<\/string>\s*<string>--agent-uid<\/string><string>@AGENT_UID@<\/string>\s*<string>--peercred<\/string><string>@PEERCRED@<\/string>/);
    expect(plist).not.toMatch(/tsx/);
    const readme = readFileSync(path.join(ATLAS, 'deploy', 'README.md'), 'utf8');
    expect(readme).toContain('launchd/ledger-cwd-helper.plist');
    expect(readme).toContain('launchctl bootstrap system /Library/LaunchDaemons/casxi.ledger-cwd-helper.plist');
  });
});

describe('the agent recognises the project from its peer\'s working directory (D3, DD-278)', () => {
  /** The ledger agent over the in-memory server, worktrees under `w`; kalyx writes `ledger`, koine `shadow`. */
  function agentOver(w: string): { agent: Agent; server: FakeServer; seen: string[] } {
    const server = new FakeServer();
    let t = 0;
    let id = 0;
    const agent = new Agent({
      spec, store: new Store(path.join(w, '..', 'state')), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: w,
      plan: samplePlan({}), effectivity: sampleEffectivity({ koine: '影子', kalyx: '台账' }),
      now: () => `2026-12-10T11:${String(t++ % 60).padStart(2, '0')}:00Z`, newId: () => `cwd-test-${String(++id).padStart(6, '0')}`,
    });
    const seen: string[] = [];
    const real = agent.handle.bind(agent);
    agent.handle = (r: unknown, cwd: string) => (seen.push(cwd), real(r, cwd));
    return { agent, server, seen };
  }
  const notice = (subject: string) => ({ type: 'notice.send', subject, payload: { to: [subject === 'kalyx' ? 'koine' : 'kalyx'], about: `${subject}#1`, kind: 'consult' } });

  /** The helper and the agent's socket, both for real (this user standing for the owner and the agent's user). */
  async function chain(o: { peer?: (real: PeerProcess) => PeerProcess } = {}) {
    const d = tmp();
    const w = path.join(d, 'w');
    for (const x of ['koine/0.3-a05-t03-b2', 'koine/kalyx-0.2-f04-t00']) mkdirSync(path.join(w, x, 'atlas'), { recursive: true });
    const n = native();
    const helper = path.join(d, 'h');
    servers.push(await serveHelper({ path: helper, agent: UID, owner: UID, readPeer: n.peercred, proc: procOf(n) }));
    const real = peerProcess(procOf(n), { socket: helper, owner: UID, readPeer: n.peercred });
    const a = agentOver(w);
    const logs: string[] = [];
    const sock = path.join(d, 'a');
    servers.push(await listen({ path: sock, owner: UID, readPeer: n.peercred, peer: o.peer ? o.peer(real) : real, handle: (r, cwd) => a.agent.handle(r, cwd), log: m => logs.push(m) }));
    return { ...a, sock, logs, koine: path.join(w, 'koine/0.3-a05-t03-b2/atlas'), kalyx: path.join(w, 'koine/kalyx-0.2-f04-t00/atlas'), kalyxTop: path.join(w, 'koine/kalyx-0.2-f04-t00') };
  }

  it.skipIf(!built)('a peer running in a kalyx- koine worktree is kalyx\'s, read from the process (the helper and the socket for real)', LIMIT, async () => {
    const c = await chain();
    const r = await client(c.kalyx, c.sock, { op: 'submit', actor: ACTOR, events: [notice('kalyx')] }).answer;
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: true, project: 'kalyx', outcomes: [{ status: 'stored' }] });
    expect(c.seen).toEqual([c.kalyx]);
    expect(c.server.events).toMatchObject([{ project: 'kalyx', subject: 'kalyx', mode: 'ledger' }]);
  });

  it.skipIf(!built)('DD-278: a peer in a koine worktree whose request names a kalyx- worktree is koine\'s, and kalyx\'s subject is refused', LIMIT, async () => {
    const c = await chain();
    const r = await client(c.koine, c.sock, { op: 'submit', cwd: c.kalyxTop, actor: ACTOR, events: [notice('kalyx')] }).answer;
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: false, project: 'koine', outcomes: [{ status: 'refused', code: 'other-project-subject' }] });
    expect(c.seen).toEqual([c.koine]);
    expect(c.server.events).toEqual([]);
    // the same request from the kalyx- worktree is written
    const k = await client(c.kalyxTop, c.sock, { op: 'submit', cwd: c.koine, actor: ACTOR, events: [notice('kalyx')] }).answer;
    expect(JSON.parse(k.stdout)).toMatchObject({ ok: true, project: 'kalyx' });
  });

  it.skipIf(!built)('a peer that has left once its directory was read is refused (peer-gone), and its request is not handled', LIMIT, async () => {
    let leave: (() => Promise<void>) | undefined;
    const c = await chain({
      peer: real => ({
        started: pid => real.started(pid),
        cwd: async pid => {
          const cwd = await real.cwd(pid);
          await leave!();
          return cwd;
        },
      }),
    });
    const cl = client(c.koine, c.sock, { op: 'submit', actor: ACTOR, events: [notice('koine')] }, true);
    leave = async () => {
      cl.child.stdin!.end();
      await exited(cl.child);
    };
    await cl.answer;
    for (let i = 0; i < 50 && !c.logs.some(l => l.includes('peer-gone')); i++) await new Promise(r => setTimeout(r, 50));
    expect(c.logs.join('\n')).toMatch(/refused peer-gone: pid [0-9]+ is gone/);
    expect(c.seen).toEqual([]);
    expect(c.server.events).toEqual([]);
  });

  it('injected readings: a start that differs is refused (peer-gone); a directory that cannot be read, or a helper that is stopped, is refused with the reason (peer-cwd); Linux\'s /proc refusing the read, too', LIMIT, async () => {
    const d = tmp();
    const w = path.join(d, 'w');
    mkdirSync(path.join(w, 'koine', '0.3-x'), { recursive: true });
    const a = agentOver(w);
    const me: ReadPeer = () => ({ uid: UID, gid: 20, pid: 4242 });
    const serve = async (name: string, peer: PeerProcess) => {
      const sock = path.join(d, name);
      servers.push(await listen({ path: sock, owner: UID, readPeer: me, peer, handle: (r, cwd) => a.agent.handle(r, cwd) }));
      return sock;
    };
    const status = { op: 'status', actor: ACTOR };
    // another process under the pid by the second reading
    let n = 0;
    const moved = await serve('m', { started: () => String(++n), cwd: async () => path.join(w, 'koine', '0.3-x') });
    expect(await ask(moved, status)).toMatchObject({ ok: false, code: 'peer-gone', reason: expect.stringContaining('another process now') });
    // gone at the first reading
    const gone = await serve('g', { started: () => { throw new ProcGone('no process 4242'); }, cwd: async () => '/' });
    expect(await ask(gone, status)).toMatchObject({ ok: false, code: 'peer-gone' });
    // the helper stopped (its socket not there): the agent refuses every request, saying why
    const proc: Proc = { info: () => ({ uid: UID, ruid: UID, start: 's', zombie: false }), cwd: () => '/' };
    const stopped = await serve('s', peerProcess(proc, { socket: path.join(d, 'no-helper'), owner: UID, readPeer: me }));
    expect(await ask(stopped, status)).toMatchObject({ ok: false, code: 'peer-cwd', reason: expect.stringMatching(/working-directory helper .* does not answer/) });
    // the helper there and silent: a code of its own, which the writing tool asks again on (DD-528)
    servers.push(net.createServer(s => (s.on('error', () => undefined), s.resume())).listen(path.join(d, 'mute')));
    const slow = await serve('t', peerProcess(proc, { socket: path.join(d, 'mute'), owner: UID, readPeer: me, timeoutMs: 100 }));
    expect(await ask(slow, status)).toMatchObject({ ok: false, code: 'peer-cwd-timeout', reason: expect.stringMatching(/^the working directory of pid 4242 cannot be read: the working-directory helper .* did not answer within 0\.1 s$/) });
    // Linux: /proc/<pid>/cwd refuses the read (EACCES) in the helper; the agent refuses with the helper's reason
    const fs = fakeProcFs({ '/proc/4242/stat': STAT(4242), '/proc/4242/status': STATUS(UID) }, { '/proc/4242/cwd': errno('EACCES') });
    const helper = path.join(d, 'h');
    servers.push(await serveHelper({ path: helper, agent: UID, owner: UID, readPeer: me, proc: procOf({}, 'linux', fs) }));
    const unread = await serve('u', peerProcess(procOf({}, 'linux', fs), { socket: helper, owner: UID, readPeer: me }));
    expect(await ask(unread, status)).toMatchObject({ ok: false, code: 'peer-cwd', reason: expect.stringMatching(/cwd-unreadable.*EACCES/) });
    // none of them reached the agent; a peer read whole does
    expect(a.seen).toEqual([]);
    const fine = await serve('f', { started: () => 's', cwd: async () => path.join(w, 'koine', '0.3-x') });
    expect(await ask(fine, { ...status, cwd: '/elsewhere' })).toMatchObject({ ok: true, project: 'koine' });
    expect(a.seen).toEqual([path.join(w, 'koine', '0.3-x')]);
    expect(() => { throw new CwdUnread('x', 'y'); }).toThrow(CwdUnread);
  });

  it('injected readings: a peer that leaves while its directory is read is gone (peer-gone), not unread; a start that cannot be read then leaves the directory\'s reason (peer-cwd); a second reading that fails otherwise is peer-unknown', LIMIT, async () => {
    const d = tmp();
    const w = path.join(d, 'w');
    mkdirSync(path.join(w, 'koine', '0.3-x'), { recursive: true });
    const a = agentOver(w);
    const me: ReadPeer = () => ({ uid: UID, gid: 20, pid: 4242 });
    const serve = async (name: string, peer: PeerProcess) => {
      const sock = path.join(d, name);
      servers.push(await listen({ path: sock, owner: UID, readPeer: me, peer, handle: (r, cwd) => a.agent.handle(r, cwd) }));
      return sock;
    };
    const status = { op: 'status', actor: ACTOR };
    /** A start read as `s` the first time, then what `next` gives or throws. */
    const startThen = (next: () => string) => {
      let n = 0;
      return () => (++n === 1 ? 's' : next());
    };
    // the peer exits while the helper reads: the helper answers no-process (its /proc says Z), the agent's second reading finds it gone
    const fs = fakeProcFs({ '/proc/4242/stat': STAT(4242, 'Z'), '/proc/4242/status': STATUS(UID) }, {});
    const helper = path.join(d, 'h');
    servers.push(await serveHelper({ path: helper, agent: UID, owner: UID, readPeer: me, proc: procOf({}, 'linux', fs) }));
    const agentProc: Proc = { info: () => ({ uid: UID, ruid: UID, start: 's', zombie: false }), cwd: () => '/' };
    const helperPeer = peerProcess(agentProc, { socket: helper, owner: UID, readPeer: me });
    const gone = await serve('g', { started: startThen(() => { throw new ProcGone('no process 4242'); }), cwd: pid => helperPeer.cwd(pid) });
    expect(await ask(gone, status)).toMatchObject({ ok: false, code: 'peer-gone', reason: expect.stringMatching(/^pid 4242 is gone: its working directory was not read \(.*no-process/) });
    // another process under the pid by then
    const another = await serve('a', { started: startThen(() => 't'), cwd: async () => { throw new CwdUnread('no-process', 'process 4242 has exited'); } });
    expect(await ask(another, status)).toMatchObject({ ok: false, code: 'peer-gone', reason: expect.stringContaining('is another process now') });
    // the start cannot be read then either, for another reason: the directory's reason stands
    const unread = await serve('u', { started: startThen(() => { throw new ProcError('EIO', 'the start time of process 4242: EIO'); }), cwd: async () => { throw new CwdUnread('cwd-unreadable', 'the working-directory helper refused: cwd-unreadable: EACCES'); } });
    expect(await ask(unread, status)).toMatchObject({ ok: false, code: 'peer-cwd', reason: expect.stringContaining('cwd-unreadable: EACCES') });
    // the directory read, the second reading of the start fails other than gone (socket.ts): peer-unknown
    const unknown = await serve('k', { started: startThen(() => { throw new ProcError('EIO', 'the start time of process 4242: EIO'); }), cwd: async () => path.join(w, 'koine', '0.3-x') });
    expect(await ask(unknown, status)).toMatchObject({ ok: false, code: 'peer-unknown', reason: 'pid 4242: the start time of process 4242: EIO' });
    expect(a.seen).toEqual([]);
  });

  it('a connection is accepted paused: not a byte of the request is read off it before the directory is known (pauseOnConnect)', LIMIT, async () => {
    const d = tmp();
    const w = path.join(d, 'w');
    mkdirSync(path.join(w, 'koine', '0.3-x'), { recursive: true });
    const a = agentOver(w);
    const accepted: net.Socket[] = [];
    let written!: () => void;
    const wrote = new Promise<void>(resolve => (written = resolve));
    let before: { bytesRead: number; buffered: number } | undefined;
    const sock = path.join(d, 'p');
    const server = await listen({
      path: sock, owner: UID, readPeer: () => ({ uid: UID, gid: 20, pid: 4242 }), handle: (r, cwd) => a.agent.handle(r, cwd),
      peer: {
        started: () => 's',
        cwd: async () => {
          // the whole request is in the socket by now; give the server time to read it, were it reading
          await wrote;
          await new Promise(r => setTimeout(r, 300));
          before = { bytesRead: accepted[0].bytesRead, buffered: accepted[0].readableLength };
          return path.join(w, 'koine', '0.3-x');
        },
      },
    });
    servers.push(server);
    server.on('connection', s => accepted.push(s));
    const line = `${JSON.stringify({ op: 'status', actor: ACTOR, pad: 'x'.repeat(1000) })}\n`;
    const answer = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const c = net.createConnection(sock);
      let data = '';
      c.setEncoding('utf8');
      c.setTimeout(10_000, () => c.destroy(new Error(`no answer on ${sock} within 10 s`)));
      c.on('connect', () => c.write(line, () => written()));
      c.on('data', x => (data += x));
      c.on('end', () => resolve(JSON.parse(data) as Record<string, unknown>));
      c.on('error', reject);
    });
    expect(before).toEqual({ bytesRead: 0, buffered: 0 });
    expect(answer).toMatchObject({ ok: true, project: 'koine' });
    expect(accepted[0].bytesRead).toBe(Buffer.byteLength(line));
  });
});
