// The ledger agent's socket, secrets and launchd template (koine/0.3/A05/T00 batch 2, D3; inventory
// rows 48–50). The peer check uses the in-repo N-API module atlas/native/peercred, built by
// `npm run -s native:build`: LOCAL_PEERCRED on macOS (run on the owner's Mac through heavy.sh), the
// SO_PEERCRED branch on Linux (CI builds it before the unit tests and sets LEDGER_NATIVE_REQUIRED=1,
// so a missing module fails there instead of skipping). With LEDGER_PEER_SUDO=1 (CI) a client run as
// `nobody` through `sudo -n` must be refused for its uid.

import { spawnSync } from 'node:child_process';
import { chmodSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { checkSocketDir, readSecret } from '../../ledger/agent/secrets.ts';
import { listen, loadPeercred, peerOf, PEERCRED_PATH, type ReadPeer } from '../../ledger/agent/socket.ts';

const built = existsSync(PEERCRED_PATH);
const required = process.env.LEDGER_NATIVE_REQUIRED === '1';
const dirs: string[] = [];
const servers: net.Server[] = [];
afterEach(() => {
  for (const s of servers.splice(0)) s.close();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'la-'));
  dirs.push(d);
  return d;
};

/** Send one request line on the socket, read the answer line. */
function ask(sock: string, request: unknown): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(sock);
    let data = '';
    c.setEncoding('utf8');
    c.on('connect', () => c.write(`${JSON.stringify(request)}\n`));
    c.on('data', d => (data += d));
    c.on('end', () => resolve(JSON.parse(data) as Record<string, unknown>));
    c.on('error', reject);
  });
}

async function serve(readPeer: ReadPeer, owner = process.getuid!(), mode?: number) {
  const dir = tmp();
  const sock = path.join(dir, 's');
  const seen: unknown[] = [];
  servers.push(await listen({ path: sock, owner, readPeer, mode, handle: async r => (seen.push(r), { ok: true, echo: r }) }));
  return { dir, sock, seen };
}

describe('the native module (row 50)', () => {
  it('is built where CI requires it', () => {
    if (required) expect(built).toBe(true);
  });
  it.skipIf(!built)('reads the peer of a Unix socket connection: this process\'s own uid', async () => {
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
  it('the descriptor comes from the connection\'s private _handle.fd (pinned here); a fd that is not an integer is refused', async () => {
    const fds: unknown[] = [];
    const { sock } = await serve(fd => (fds.push(fd), { uid: process.getuid!(), gid: 0, pid: 0 }));
    await ask(sock, {});
    expect(typeof fds[0]).toBe('number');
    expect(() => peerOf(new net.Socket(), () => ({ uid: 0, gid: 0, pid: 0 }))).toThrow(/no file descriptor/);
    const fake = { _handle: { fd: Number.NaN } } as unknown as net.Socket;
    expect(() => peerOf(fake, () => ({ uid: 0, gid: 0, pid: 0 }))).toThrow(/no file descriptor/);
  });
});

describe('the socket serves only the owner (row 50)', () => {
  it('another uid is refused for its uid, before any request is read', async () => {
    const { sock, seen } = await serve(() => ({ uid: 4242, gid: 20, pid: 1 }));
    expect(await ask(sock, { op: 'status' })).toMatchObject({ ok: false, code: 'peer-uid', uid: 4242 });
    expect(seen).toEqual([]);
  });
  it('a failure to read the peer refuses the connection', async () => {
    const { sock, seen } = await serve(() => {
      throw new Error('EVERSION');
    });
    expect(await ask(sock, { op: 'status' })).toMatchObject({ ok: false, code: 'peer-unknown' });
    expect(seen).toEqual([]);
  });
  it('replaces a socket an earlier run left, and nothing else', async () => {
    const { sock } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 0 }));
    servers.splice(0).forEach(s => s.close());
    servers.push(await listen({ path: sock, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 0 }), handle: async () => ({ ok: true }) }));
    expect(await ask(sock, {})).toEqual({ ok: true });
    const file = path.join(tmp(), 'f');
    writeFileSync(file, 'x');
    await expect(listen({ path: file, owner: 0, readPeer: () => ({ uid: 0, gid: 0, pid: 0 }), handle: async () => ({}) })).rejects.toThrow(/not a socket/);
    expect(readFileSync(file, 'utf8')).toBe('x');
  });
  it('the socket file has mode 0660', async () => {
    const { sock } = await serve(() => ({ uid: process.getuid!(), gid: 0, pid: 0 }));
    expect((await import('node:fs')).statSync(sock).mode & 0o777).toBe(0o660);
  });
  it.skipIf(!built || process.env.LEDGER_PEER_SUDO !== '1')('a client running as nobody is refused for its uid (CI, sudo)', async () => {
    const { dir, sock, seen } = await serve(loadPeercred(PEERCRED_PATH), process.getuid!(), 0o666);
    chmodSync(dir, 0o755);
    const client = path.join(dir, 'client.mjs');
    writeFileSync(client, [
      "import net from 'node:net';",
      'const c = net.createConnection(process.argv[2]);',
      "let d = ''; c.setEncoding('utf8');",
      "c.on('connect', () => c.write(JSON.stringify({ op: 'status' }) + '\\n'));",
      "c.on('data', x => (d += x)); c.on('end', () => process.stdout.write(d));",
      "c.on('error', e => { console.error(e.message); process.exit(3); });",
    ].join('\n'));
    chmodSync(client, 0o644);
    const r = spawnSync('sudo', ['-n', '-u', 'nobody', process.execPath, client, sock], { encoding: 'utf8' });
    expect(r.status, r.stderr).toBe(0);
    const answer = JSON.parse(r.stdout) as Record<string, unknown>;
    const nobody = Number(spawnSync('id', ['-u', 'nobody'], { encoding: 'utf8' }).stdout.trim());
    expect(answer).toMatchObject({ ok: false, code: 'peer-uid', uid: nobody });
    expect(nobody).not.toBe(process.getuid!());
    expect(seen).toEqual([]);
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
    const readme = readFileSync(new URL('../../deploy/README.md', import.meta.url), 'utf8');
    expect(readme).toContain('launchd/ledger-agent.plist');
    expect(readme).toContain('launchctl bootstrap system');
  });
});
