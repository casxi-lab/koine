// The ledger agent's local socket (inventory row 50; OD-D232 question 1, OD-D233): only the owner's
// macOS user may write. In the `connection` callback, before any await, the agent reads the peer's
// credentials with the in-repo N-API module atlas/native/peercred (`LOCAL_PEERCRED` on macOS,
// `SO_PEERCRED` on Linux for CI) from the connection's file descriptor; an exception, a missing
// descriptor, an unexpected `xucred` or a uid other than the owner's closes the connection with the
// reason, and no request is read. The descriptor comes from Node's private `_handle.fd`
// (tests/ledger/agent-socket.test.ts pins it). Then one request, one JSON line each way.

import { chmodSync, lstatSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface PeerCred { uid: number; gid: number; pid: number }
export type ReadPeer = (fd: number) => PeerCred;

/** Where `npm run -s native:build` puts the module in a checkout (tests; the installed agent's config names it). */
export const PEERCRED_PATH = fileURLToPath(new URL('../../native/peercred/build/Release/peercred.node', import.meta.url));

/** The module's `peercred`, from an absolute path (a bare name would be looked up in node_modules). */
export function loadPeercred(file: string): ReadPeer {
  if (!path.isAbsolute(file)) throw new Error(`peercred ${JSON.stringify(file)} is not an absolute path`);
  const mod = createRequire(import.meta.url)(file) as { peercred: ReadPeer };
  return mod.peercred;
}

/** The peer of a connection, read now, synchronously; throws when the connection has no descriptor. */
export function peerOf(socket: net.Socket, read: ReadPeer): PeerCred {
  const fd = (socket as unknown as { _handle?: { fd?: unknown } })._handle?.fd;
  if (typeof fd !== 'number' || !Number.isInteger(fd) || fd < 0) throw new Error('the connection has no file descriptor');
  return read(fd);
}

export interface SocketOptions {
  path: string;
  /** The owner's uid: the only peer served. */
  owner: number;
  readPeer: ReadPeer;
  handle(request: unknown): Promise<unknown>;
  log?(message: string): void;
  /** Mode of the socket file (0660: the agent's user and the group that holds the owner's user). */
  mode?: number;
}

const MAX_REQUEST = 4 << 20;

export async function listen(o: SocketOptions): Promise<net.Server> {
  // A socket left by an earlier run is replaced; anything else at the path is a mistake in the config.
  let old;
  try {
    old = lstatSync(o.path);
  } catch {
    old = undefined;
  }
  if (old && !old.isSocket()) throw new Error(`${o.path} exists and is not a socket`);
  if (old) unlinkSync(o.path);
  const server = net.createServer(socket => {
    let peer: PeerCred;
    try {
      peer = peerOf(socket, o.readPeer);
    } catch (e) {
      o.log?.(`ledger agent: refused a connection: ${(e as Error).message}`);
      socket.end(`${JSON.stringify({ ok: false, code: 'peer-unknown', reason: (e as Error).message })}\n`);
      return;
    }
    if (peer.uid !== o.owner) {
      o.log?.(`ledger agent: refused uid ${peer.uid} (pid ${peer.pid})`);
      socket.end(`${JSON.stringify({ ok: false, code: 'peer-uid', reason: `uid ${peer.uid} is not the owner's`, uid: peer.uid })}\n`);
      return;
    }
    let buf = '';
    socket.setEncoding('utf8');
    socket.on('data', chunk => {
      buf += chunk;
      if (buf.length > MAX_REQUEST) {
        socket.end(`${JSON.stringify({ ok: false, code: 'too-large', reason: 'the request is too large' })}\n`);
        return;
      }
      const nl = buf.indexOf('\n');
      if (nl === -1) return;
      socket.pause();
      let request: unknown;
      try {
        request = JSON.parse(buf.slice(0, nl));
      } catch {
        socket.end(`${JSON.stringify({ ok: false, code: 'bad-request', reason: 'the request is not JSON' })}\n`);
        return;
      }
      o.handle(request).then(
        answer => socket.end(`${JSON.stringify(answer)}\n`),
        e => {
          o.log?.(`ledger agent: error ${(e as Error).name}`);
          socket.end(`${JSON.stringify({ ok: false, code: 'internal', reason: 'internal error' })}\n`);
        },
      );
    });
    socket.on('error', () => undefined);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(o.path, () => {
      chmodSync(o.path, o.mode ?? 0o660);
      resolve(server);
    });
  });
}
