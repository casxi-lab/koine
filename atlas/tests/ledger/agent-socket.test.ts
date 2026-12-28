// The ledger agent's socket, secrets and launchd template (koine/0.3/A05/T00 batch 2, D3; inventory
// rows 48–50). The peer check uses the in-repo N-API module atlas/native/peercred, built by
// `npm run -s native:build`: LOCAL_PEERCRED on macOS (run on the owner's Mac through heavy.sh), the
// SO_PEERCRED branch on Linux (CI builds it before the unit tests and sets LEDGER_NATIVE_REQUIRED=1,
// so a missing module fails there instead of skipping). With LEDGER_PEER_SUDO=1 (CI) a client run as
// `nobody` through `sudo -n` must be refused for its uid.
//
// The server under test answers in this process, so a client run here must never be waited for
// synchronously: a spawnSync holds the event loop, the server never accepts, and both wait for good
// (the hang of the first CI run of koine#920). Clients run through `run` below, which kills them
// at a time limit; every case here that opens a socket or starts a process has its own timeout.

import { type ChildProcess, spawn } from 'node:child_process';
import { chmodSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkSocketDir, readSecret } from '../../ledger/agent/secrets.ts';
import { listen, loadPeercred, peerOf, PEERCRED_PATH, type PeerProcess, type ReadPeer } from '../../ledger/agent/socket.ts';
import { ask as askAgent } from '../../ledger/write/client.ts';

const built = existsSync(PEERCRED_PATH);
const required = process.env.LEDGER_NATIVE_REQUIRED === '1';
const dirs: string[] = [];
const servers: net.Server[] = [];
const children: ChildProcess[] = [];
afterEach(() => {
  for (const c of children.splice(0)) if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
  for (const s of servers.splice(0)) s.close();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'la-'));
  dirs.push(d);
  return d;
};

/** A case that opens a socket or starts a process fails at this limit instead of waiting on. */
const LIMIT = { timeout: 20_000 };

const within = (p: Promise<unknown>, ms: number) => Promise.race([p.then(() => undefined), new Promise<void>(r => setTimeout(r, ms))]);
/**
 * How long a case waits for the agent to close a connection after its answer: well past its delay (socket.ts
 * ANSWER_CLOSE_MS, 1 s), with room for a loaded machine. A number here, so the cases run on the code before it.
 */
const CLOSED_WITHIN = 5000;
const connections = (server: net.Server) => new Promise<number>(r => server.getConnections((_e, n) => r(n)));

/** Send one request line on the socket, read the answer line; fail if none comes within 5 s. */
function ask(sock: string, request: unknown): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.setTimeout(5000, () => c.destroy(new Error(`no answer on ${sock} within 5 s`)));
    c.on('connect', () => c.write(`${JSON.stringify(request)}\n`));
    c.on('data', d => (data += d));
    c.on('end', () => {
      try {
        resolve(JSON.parse(data) as Record<string, unknown>);
      } catch {
        reject(new Error(`not one JSON answer: ${JSON.stringify(data)}`));
      }
    });
    c.on('error', reject);
  });
}

/** Run a command without holding the event loop; SIGTERM it after `ms` (sudo passes that on). */
function run(file: string, args: string[], ms = 10_000): Promise<{ status: number | null; pid: number | undefined; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    children.push(child);
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (x: string) => (stdout += x));
    child.stderr.setEncoding('utf8').on('data', (x: string) => (stderr += x));
    const timer = setTimeout(() => {
      stderr += `(killed after ${ms} ms)`;
      child.kill('SIGTERM');
    }, ms);
    child.on('error', e => (clearTimeout(timer), reject(e)));
    child.on('close', status => (clearTimeout(timer), resolve({ status, pid: child.pid, stdout, stderr })));
  });
}

/** A client script for another process: one request, the answer on stdout; exit 3 on a socket error, 4 after 8 s without an answer. */
function clientScript(dir: string) {
  const client = path.join(dir, 'client.mjs');
  writeFileSync(client, [
    "import net from 'node:net';",
    "setTimeout(() => { console.error('no answer within 8 s'); process.exit(4); }, 8000).unref();",
    'const c = net.createConnection(process.argv[2]);',
    "let d = ''; c.setEncoding('utf8');",
    "c.on('connect', () => c.write(JSON.stringify({ op: 'status' }) + '\\n'));",
    "c.on('data', x => (d += x)); c.on('end', () => process.stdout.write(d));",
    "c.on('error', e => { console.error(e.message); process.exit(3); });",
  ].join('\n'));
  chmodSync(client, 0o644);
  return client;
}

/**
 * The peer process as the helper would give it (koine/0.3/A05/T03 D3): the reading of the peer's working
 * directory is not what these cases are about; cwd-helper.test.ts has it for real.
 */
const PEER: PeerProcess = { started: () => 's', cwd: async () => '/w/worktrees/koine/0.3-x' };

async function serve(readPeer: ReadPeer, owner = process.getuid!(), mode?: number, peer: PeerProcess | null = PEER) {
  const dir = tmp();
  const sock = path.join(dir, 's');
  const seen: unknown[] = [];
  servers.push(await listen({ path: sock, owner, readPeer, ...(peer ? { peer } : {}), mode, handle: async r => (seen.push(r), { ok: true, echo: r }) }));
  return { dir, sock, seen };
}

describe('the native module (row 50)', () => {
  it('is built where CI requires it', () => {
    if (required) expect(built).toBe(true);
  });
  it.skipIf(!built)('reads the peer of a Unix socket connection: this process\'s own uid', LIMIT, async () => {
    const read = loadPeercred(PEERCRED_PATH);
    const got: number[] = [];
    const { sock, seen } = await serve(fd => {
      const c = read(fd);
      got.push(c.uid, c.pid);
      return c;
    });
    expect(await ask(sock, { op: 'status' })).toMatchObject({ ok: true });
    expect(seen).toEqual([{ op: 'status' }]);
    expect(got[0]).toBe(process.getuid!());
    expect(got[1]).toBe(process.platform === 'darwin' || process.platform === 'linux' ? process.pid : got[1]);
  });
  it.skipIf(!built)('throws on what is not a connected Unix socket', () => {
    const read = loadPeercred(PEERCRED_PATH);
    expect(() => read(-1)).toThrow(/not a file descriptor/);
    const d = tmp();
    const fd = openSync(path.join(d, 'f'), 'w');
    try {
      expect(() => read(fd)).toThrow(/PEERCRED/);
    } finally {
      closeSync(fd);
    }
  });
  it('the descriptor comes from the connection\'s private _handle.fd (pinned here); a fd that is not an integer is refused', LIMIT, async () => {
    const fds: unknown[] = [];
    const { sock } = await serve(fd => (fds.push(fd), { uid: process.getuid!(), gid: 0, pid: 0 }));
    await ask(sock, {});
    expect(typeof fds[0]).toBe('number');
    expect(() => peerOf(new net.Socket(), () => ({ uid: 0, gid: 0, pid: 0 }))).toThrow(/no file descriptor/);
    const fake = { _handle: { fd: Number.NaN } } as unknown as net.Socket;
    expect(() => peerOf(fake, () => ({ uid: 0, gid: 0, pid: 0 }))).toThrow(/no file descriptor/);
  });
  it.skipIf(!built)('reads the peer in another process: the client\'s uid and pid (no sudo; the path the nobody case takes)', LIMIT, async () => {
    const read = loadPeercred(PEERCRED_PATH);
    const got: number[] = [];
    const { dir, sock, seen } = await serve(fd => {
      const c = read(fd);
      got.push(c.uid, c.pid);
      return c;
    });
    const r = await run(process.execPath, [clientScript(dir), sock]);
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: true });
    expect(seen).toEqual([{ op: 'status' }]);
    expect(got[0]).toBe(process.getuid!());
    expect(got[1]).toBe(r.pid);
    expect(r.pid).not.toBe(process.pid);
  });
});

describe('the socket serves only the owner (row 50)', () => {
  it('another uid is refused for its uid, before any request is read', LIMIT, async () => {
    const { sock, seen } = await serve(() => ({ uid: 4242, gid: 20, pid: 1 }));
    expect(await ask(sock, { op: 'status' })).toMatchObject({ ok: false, code: 'peer-uid', uid: 4242 });
    expect(seen).toEqual([]);
  });
  it('a failure to read the peer refuses the connection', LIMIT, async () => {
    const { sock, seen } = await serve(() => {
      throw new Error('EVERSION');
    });
    expect(await ask(sock, { op: 'status' })).toMatchObject({ ok: false, code: 'peer-unknown' });
    expect(seen).toEqual([]);
  });
  it('replaces a socket an earlier run left, and nothing else', LIMIT, async () => {
    const { sock } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 0 }));
    servers.splice(0).forEach(s => s.close());
    servers.push(await listen({ path: sock, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 1 }), peer: PEER, handle: async () => ({ ok: true }) }));
    expect(await ask(sock, {})).toEqual({ ok: true });
    const file = path.join(tmp(), 'f');
    writeFileSync(file, 'x');
    await expect(listen({ path: file, owner: 0, readPeer: () => ({ uid: 0, gid: 0, pid: 0 }), peer: PEER, handle: async () => ({}) })).rejects.toThrow(/not a socket/);
    expect(readFileSync(file, 'utf8')).toBe('x');
  });
  it('a refused connection is closed once the peer ends: none is left open (koine/0.3/A05/T03)', LIMIT, async () => {
    const { sock } = await serve(() => ({ uid: 4242, gid: 20, pid: 1 }));
    for (let i = 0; i < 5; i++) expect(await ask(sock, { op: 'status' })).toMatchObject({ code: 'peer-uid' });
    let open = -1;
    for (let i = 0; i < 40 && open !== 0; i++) {
      await new Promise(r => setTimeout(r, 50));
      open = await new Promise<number>(r => servers[0].getConnections((_e, n) => r(n)));
    }
    expect(open).toBe(0);
  });
  it('the socket file has mode 0660', LIMIT, async () => {
    const { sock } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 0 }));
    expect((await import('node:fs')).statSync(sock).mode & 0o777).toBe(0o660);
  });
  it('the verifier\'s socket serves the agent\'s own user alone, and asks nothing of the process (koine/0.4/A02/T00, case 43)', LIMIT, async () => {
    const mine = await serve(() => ({ uid: process.getuid!(), gid: 20, pid: 0 }), process.getuid!(), 0o600, null);
    expect(await ask(mine.sock, { op: 'held' })).toMatchObject({ ok: true, echo: { op: 'held' } });
    const other = await serve(() => ({ uid: 4242, gid: 20, pid: process.pid }), process.getuid!(), 0o600, null);
    expect(await ask(other.sock, { op: 'held' })).toMatchObject({ ok: false, code: 'peer-uid' });
    expect([mine.seen.length, other.seen, (await import('node:fs')).statSync(mine.sock).mode & 0o777]).toEqual([1, [], 0o600]);
  });
  it.skipIf(!built || process.env.LEDGER_PEER_SUDO !== '1').each([['sessions', PEER], ['verifier', null]])('a client running as nobody is refused for its uid on the socket for the %s (CI, sudo)', LIMIT, async (_, peer) => {
    const { dir, sock, seen } = await serve(loadPeercred(PEERCRED_PATH), process.getuid!(), 0o666, peer);
    // nobody must reach the socket: the directory is opened to others, its parents are tmpdir()'s
    // (/tmp on CI). A socket nobody cannot reach fails as exit 3 with the error, not as a hang.
    chmodSync(dir, 0o755);
    const client = clientScript(dir);
    const id = await run('id', ['-u', 'nobody']);
    expect(id.status, id.stderr).toBe(0);
    const nobody = Number(id.stdout.trim());
    expect(nobody).not.toBe(process.getuid!());
    const r = await run('sudo', ['-n', '-u', 'nobody', process.execPath, client, sock]);
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ ok: false, code: 'peer-uid', uid: nobody });
    expect(seen).toEqual([]);
  });
});

describe('a request over the limit (DD-334)', () => {
  // The agent's limit, 4 MiB (socket.ts MAX_REQUEST), in characters; the request is ASCII here.
  const MAX = 4 << 20;
  /**
   * The agent's side of each connection, watched: the chunks emitted to the agent's reading after the request
   * passed the limit (each one the agent would append to its buffer), the errors, and when it closed.
   */
  function watch(server: net.Server) {
    const sides: { socket: net.Socket; after: number; errors: string[]; closed: Promise<void> }[] = [];
    server.on('connection', (socket: net.Socket) => {
      let total = 0;
      const side = { socket, after: 0, errors: [] as string[], closed: new Promise<void>(r => socket.on('close', () => r())) };
      socket.on('error', e => side.errors.push((e as NodeJS.ErrnoException).code ?? e.message));
      // registered before the agent's own reading (which starts once the peer's directory is read), so it
      // sees each chunk before the agent does
      socket.on('data', (x: string | Buffer) => {
        if (total > MAX) side.after += 1;
        total += x.length;
      });
      sides.push(side);
    });
    return sides;
  }
  /** A peer that sends the request over the limit and reads the answer; half-open, so its own end never closes the connection. */
  function overLimit(sock: string, then: (c: net.Socket) => void) {
    const c = net.createConnection({ path: sock, allowHalfOpen: true });
    let data = '';
    let answered = false;
    // EPIPE or ECONNRESET once the agent closed: expected, the answer has been read by then.
    c.on('error', () => undefined);
    c.setEncoding('utf8');
    c.on('connect', () => c.write('x'.repeat(MAX + 1)));
    c.on('data', (x: string) => {
      data += x;
      if (!answered && data.includes('\n')) {
        answered = true;
        then(c);
      }
    });
    return { c, answer: () => data };
  }

  it('a peer that writes on after the answer: nothing more reaches the agent\'s reading, and the connection is closed', LIMIT, async () => {
    const { sock, seen } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 1 }));
    const sides = watch(servers[0]);
    const peer = overLimit(sock, c => c.write('y'.repeat(8 << 20)));
    try {
      // the agent closes a second after the answer: wait well past that
      await within(new Promise<void>(r => peer.c.on('close', () => r())), CLOSED_WITHIN);
      expect(peer.answer().endsWith('\n')).toBe(true);
      expect(JSON.parse(peer.answer())).toMatchObject({ ok: false, code: 'too-large' });
      expect(seen).toEqual([]);
      expect(sides).toHaveLength(1);
      // No chunk after the limit was handed to the agent's reading, so none was appended to its buffer; the
      // connection is closed by the agent itself, not by an error.
      expect(sides[0].after, `errors on the agent's side: ${sides[0].errors.join(', ') || 'none'}`).toBe(0);
      expect(sides[0].errors).toEqual([]);
      // the 8 MiB written after the answer were not read off the connection
      expect(sides[0].socket.bytesRead).toBeLessThan(MAX + (1 << 20));
      expect(sides[0].socket.destroyed).toBe(true);
    } finally {
      peer.c.destroy();
    }
  });

  it('a peer that goes quiet after the answer, without ending: the agent closes the connection and drops what it read', LIMIT, async () => {
    const { sock } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 1 }));
    const sides = watch(servers[0]);
    let answered!: () => void;
    const got = new Promise<void>(r => (answered = r));
    const peer = overLimit(sock, () => answered());
    try {
      await within(got, 5000);
      expect(JSON.parse(peer.answer())).toMatchObject({ ok: false, code: 'too-large' });
      await within(sides[0].closed, CLOSED_WITHIN);
      expect(sides[0].socket.destroyed).toBe(true);
      expect(await connections(servers[0])).toBe(0);
    } finally {
      peer.c.destroy();
    }
  });

  it('a peer that writes the whole request over the limit at once reads the answer, the writing tool\'s client too (review 1 of koine#1207)', LIMIT, async () => {
    const { sock, seen } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 1 }));
    const sides = watch(servers[0]);
    // A raw peer: one write of the limit and 1 MiB more, no newline, reading while it writes. Closed at once
    // after the answer, it got EPIPE on its pending write and read nothing.
    const raw = await new Promise<string>(resolve => {
      const c = net.createConnection(sock);
      let data = '';
      c.setEncoding('utf8');
      c.on('error', () => undefined);
      c.on('connect', () => c.write('x'.repeat(MAX + (1 << 20))));
      c.on('data', (x: string) => {
        data += x;
        if (data.includes('\n')) c.destroy();
      });
      c.on('close', () => resolve(data));
    });
    expect(raw.endsWith('\n'), `the peer read ${JSON.stringify(raw)}`).toBe(true);
    expect(JSON.parse(raw)).toMatchObject({ ok: false, code: 'too-large' });
    // The writing tool's client (ledger/write/client.ts) sends its request in one write too: it reads the
    // answer, where it reported the agent unreachable (EPIPE) and fell back to the local preview.
    const uid = process.getuid!();
    const request = { op: 'preview', pad: 'x'.repeat(MAX + (1 << 20)) };
    await expect(askAgent({ socket: sock, agentUid: uid, readPeer: () => ({ uid, gid: 0, pid: 1 }), timeoutMs: 10_000 }, request))
      .resolves.toMatchObject({ ok: false, code: 'too-large' });
    expect(seen).toEqual([]);
    expect(sides).toHaveLength(2);
    // and the agent closes both connections
    await within(Promise.all(sides.map(x => x.closed)), CLOSED_WITHIN);
    expect(sides.map(x => x.socket.destroyed)).toEqual([true, true]);
  });
});

describe('after the answer (DD-336)', () => {
  /** A peer that sends `line` and reads the answer; half-open, so its own end never closes the connection. */
  function halfOpen(sock: string, line: string) {
    const c = net.createConnection({ path: sock, allowHalfOpen: true });
    let data = '';
    c.on('error', () => undefined);
    c.setEncoding('utf8');
    const answered = new Promise<void>(resolve => c.on('data', (x: string) => {
      data += x;
      if (data.includes('\n')) resolve();
    }));
    c.on('connect', () => c.write(line));
    return { c, answered, answer: () => data };
  }

  it('a peer that reads its answer and does not end: the agent drops what it read and closes the connection a second later', LIMIT, async () => {
    const { sock, seen } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 1 }));
    const sides: { socket: net.Socket; closed: Promise<void> }[] = [];
    servers[0].on('connection', (socket: net.Socket) => sides.push({ socket, closed: new Promise<void>(r => socket.on('close', () => r())) }));
    // a request of 1 MiB, under the limit, answered by the agent; and a line that is not JSON
    const pad = 'x'.repeat(1 << 20);
    const peers = [halfOpen(sock, `${JSON.stringify({ op: 'status', pad })}\n`), halfOpen(sock, 'not JSON\n')];
    try {
      await within(Promise.all(peers.map(p => p.answered)), 5000);
      // each peer reads its whole answer line
      expect(JSON.parse(peers[0].answer())).toMatchObject({ ok: true, echo: { op: 'status' } });
      expect(peers[1].answer().endsWith('\n')).toBe(true);
      expect(JSON.parse(peers[1].answer())).toMatchObject({ ok: false, code: 'bad-request' });
      expect(seen).toHaveLength(1);
      expect(sides).toHaveLength(2);
      // The connection goes, and the request read with it: the agent's reading was taken off it after the line.
      await within(Promise.all(sides.map(x => x.closed)), CLOSED_WITHIN);
      expect(sides.map(x => x.socket.destroyed)).toEqual([true, true]);
      expect(await connections(servers[0])).toBe(0);
      expect(sides.map(x => x.socket.listenerCount('data'))).toEqual([0, 0]);
    } finally {
      for (const p of peers) p.c.destroy();
    }
  });
});

describe('after a refusal (DD-341)', () => {
  it('a refused peer that does not end, or writes on: the agent closes the connection a second after the refusal', LIMIT, async () => {
    const { sock, seen } = await serve(() => ({ uid: 4242, gid: 20, pid: 1 }));
    const sides: { socket: net.Socket; closed: Promise<void> }[] = [];
    servers[0].on('connection', (socket: net.Socket) => sides.push({ socket, closed: new Promise<void>(r => socket.on('close', () => r())) }));
    /** A peer that sends a request and reads the refusal; half-open, so its own end never closes the connection. */
    const refused = () => {
      const c = net.createConnection({ path: sock, allowHalfOpen: true });
      let data = '';
      c.on('error', () => undefined);
      c.setEncoding('utf8');
      const answered = new Promise<void>(resolve => c.on('data', (x: string) => {
        data += x;
        if (data.includes('\n')) resolve();
      }));
      c.on('connect', () => c.write(`${JSON.stringify({ op: 'status' })}\n`));
      return { c, answered, answer: () => data };
    };
    // one goes quiet after the refusal; the other writes on, 64 KiB every 5 ms, until its connection goes
    const peers = [refused(), refused()];
    const chunk = 'z'.repeat(64 << 10);
    const writing = setInterval(() => peers[1].c.writable && peers[1].c.write(chunk), 5);
    peers[1].c.on('close', () => clearInterval(writing));
    try {
      await within(Promise.all(peers.map(p => p.answered)), 5000);
      for (const p of peers) expect(JSON.parse(p.answer())).toMatchObject({ ok: false, code: 'peer-uid', uid: 4242 });
      expect(seen).toEqual([]);
      expect(sides).toHaveLength(2);
      await within(Promise.all(sides.map(x => x.closed)), CLOSED_WITHIN);
      expect(sides.map(x => x.socket.destroyed)).toEqual([true, true]);
      expect(await connections(servers[0])).toBe(0);
    } finally {
      clearInterval(writing);
      for (const p of peers) p.c.destroy();
    }
  });
});

describe('an answer the peer never reads (DD-341, its second kind)', () => {
  it('a peer that never reads an answer larger than the socket\'s buffers: the agent closes the connection at the flush limit, unflushed', LIMIT, async () => {
    const sock = path.join(tmp(), 's');
    // an answer of 2 MiB, far past what the socket's buffers hold; the limit shortened to half a second (ANSWER_FLUSH_MS is 30 s)
    const big = { ok: true, pad: 'x'.repeat(2 << 20) };
    const seen: unknown[] = [];
    servers.push(await listen({
      path: sock, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 1 }), peer: PEER, flushLimitMs: 500,
      handle: async r => (seen.push(r), big),
    }));
    const side = new Promise<{ socket: net.Socket; closed: Promise<void> }>(resolve => servers[0].once('connection', (socket: net.Socket) => resolve({ socket, closed: new Promise<void>(r => socket.on('close', () => r())) })));
    // half-open and never reading: nothing takes the answer off its socket, so the agent's `end` is never flushed
    const c = net.createConnection({ path: sock, allowHalfOpen: true });
    c.on('error', () => undefined);
    c.pause();
    c.on('connect', () => c.write(`${JSON.stringify({ op: 'status' })}\n`));
    try {
      const s = await side;
      for (let i = 0; i < 100 && seen.length === 0; i++) await new Promise(r => setTimeout(r, 50));
      expect(seen).toEqual([{ op: 'status' }]);
      // Before DD-341's second kind was fixed the connection stayed with the unwritten answer until the peer closed it.
      await within(s.closed, CLOSED_WITHIN);
      expect(s.socket.destroyed).toBe(true);
      expect(await connections(servers[0])).toBe(0);
    } finally {
      c.destroy();
    }
  });
});

describe('secrets and the socket directory (row 48)', () => {
  const fake = (o: { file?: boolean; dir?: boolean; uid?: number; mode: number }) => () => ({
    isFile: () => o.file ?? true, isDirectory: () => o.dir ?? false, uid: o.uid ?? process.getuid!(), mode: o.mode,
  });
  it('a secret is a regular file of the agent\'s user, 0600 or narrower', () => {
    const d = tmp();
    const f = path.join(d, 'token');
    writeFileSync(f, 'secret\n', { mode: 0o600 });
    expect(readSecret(f)).toBe('secret');
    chmodSync(f, 0o400);
    expect(readSecret(f)).toBe('secret');
    chmodSync(f, 0o640);
    expect(() => readSecret(f)).toThrow(/wider than 600/);
    chmodSync(f, 0o600);
    const link = path.join(d, 'link');
    symlinkSync(f, link);
    expect(() => readSecret(link)).toThrow(/not a regular file \(a symbolic link\)/);
    expect(() => readSecret(f, process.getuid!(), fake({ uid: process.getuid!() + 1, mode: 0o100600 }))).toThrow(/belongs to uid/);
  });
  it('the socket directory is the agent\'s, writable by neither group nor others', () => {
    const d = tmp();
    const sockDir = path.join(d, 'sock');
    mkdirSync(sockDir, { mode: 0o750 });
    chmodSync(sockDir, 0o750);
    expect(() => checkSocketDir(sockDir)).not.toThrow();
    chmodSync(sockDir, 0o770);
    expect(() => checkSocketDir(sockDir)).toThrow(/group or others may write/);
    expect(() => checkSocketDir(sockDir, process.getuid!(), fake({ dir: true, file: false, uid: process.getuid!() + 1, mode: 0o40750 }))).toThrow(/belongs to uid/);
  });
});

describe('the launchd template (row 49)', () => {
  it('runs the agent as its own user, kept alive; deploy/README.md says how to install it', () => {
    const plist = readFileSync(new URL('../../deploy/launchd/ledger-agent.plist', import.meta.url), 'utf8');
    expect(plist).toMatch(/<key>UserName<\/key><string>@USER@<\/string>/);
    expect(plist).toMatch(/<key>KeepAlive<\/key><true\/>/);
    expect(plist).toMatch(/<string>@NODE@<\/string>\s*<string>@AGENT@<\/string>/);
    // not throttled by launchd (DD-469): any other value, or none, limits the job's CPU and I/O
    expect(plist).toMatch(/<key>ProcessType<\/key><string>Interactive<\/string>/);
    const readme = readFileSync(new URL('../../deploy/README.md', import.meta.url), 'utf8');
    expect(readme).toContain('launchd/ledger-agent.plist');
    expect(readme).toContain('launchctl bootstrap system');
  });
});
