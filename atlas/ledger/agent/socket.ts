// The ledger agent's local socket (inventory row 50; OD-D232 question 1, OD-D233): only the owner's
// macOS user may write. In the `connection` callback, before any await, the agent reads the peer's
// credentials with the in-repo N-API module atlas/native/peercred (`LOCAL_PEERCRED` and
// `LOCAL_PEERPID` on macOS, `SO_PEERCRED` on Linux for CI) from the connection's file descriptor; an
// exception, a missing descriptor, an unexpected `xucred` or a uid other than the owner's closes the
// connection with the reason, and no request is read. The descriptor comes from Node's private
// `_handle.fd` (tests/ledger/agent-socket.test.ts pins it).
//
// The project is recognised from the peer process's working directory (写入者, 认项目; ADR-0076
// decision 5; koine/0.3/A05/T03 D3, DD-278), never from the request: in the same callback, with the
// uid and the pid, the agent reads the process's start time (`PeerProcess.started`: sysctl
// KERN_PROC_PID on macOS, /proc/<pid>/stat field 22 on Linux; no right over the process needed).
// Once the uid passed, and before the request is read, it asks for the process's working directory
// (`PeerProcess.cwd`: through the working-directory helper, ledger/agent/cwd.ts, OD-D388), then reads
// the start time again: only the same start counts. A process that is gone, or another one now under
// that pid, is refused (`peer-gone`), also when its directory could not be read because it left (the
// start is read again then too); a working directory that cannot be read otherwise is refused with the
// reason: `peer-cwd` (the helper stopped among them), or `peer-cwd-timeout` when the helper is there and
// did not answer (`CwdTimeout`, DD-528): the same request may pass a moment later, and nothing of it was
// read, so the writing tool sends it again by itself (ledger/write/client.ts). The connection is accepted paused
// (`pauseOnConnect`): not a byte is read off it until the directory is known or the peer refused, and
// the request is read only then and handed over with that directory; a `cwd` in the request is not
// read. Whether the connection has ended is never read off the stream. What this does not hold against
// is in atlas/README.md (Guards and the ledger agent). Then one request, one JSON line each way. A
// request over 4 MiB is answered `too-large`, and nothing more is handed to the agent's reading or kept
// (DD-334): the stream is paused, and what Node still buffers goes with the connection. Once a request
// line is read, the agent's reading is taken off the connection and what it read is dropped before
// the request is handled (DD-336). Every answer of a request, `too-large` and `bad-request` too, and
// every refusal, is followed by the close of its connection a second after it is flushed
// (ANSWER_CLOSE_MS), not at once, so that a peer still writing its request (the writing tool sends it
// in one write) reads the answer first; a peer that writes on, or reads its answer and goes quiet
// without ending (half-open), is closed all the same (DD-334, DD-336, DD-341). An answer or a refusal
// that is not flushed within ANSWER_FLUSH_MS of being handed over, as when the peer never reads an
// answer larger than the socket's buffers, has its connection closed then, the unwritten rest with it
// (DD-341). A peer that ends first closes the connection earlier.
//
// The verifier has a socket of its own (koine/0.4/A02/T00), in a 0700 directory of the agent's: the peer is the agent's own
// user, and no working directory is read, for none is asked about (`peer` is left out).

import { chmodSync, lstatSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ProcGone, type NativeProc } from './proc.ts';

export interface PeerCred { uid: number; gid: number; pid: number }
export type ReadPeer = (fd: number) => PeerCred;

/** The working directory was not told in time (cwd.ts): asked again it may be. */
export class CwdTimeout extends Error {}

/** What the agent reads of the peer process (koine/0.3/A05/T03 D3; ledger/agent/cwd.ts peerProcess). */
export interface PeerProcess {
  /** Its start time, synchronously (an opaque value; `ProcGone` when it is not there or has exited). */
  started(pid: number): string;
  /** Its working directory (through the working-directory helper); `CwdTimeout` when that does not answer. */
  cwd(pid: number): Promise<string>;
}

/** Where `npm run -s native:build` puts the module in a checkout (tests; the installed agent's config names it). */
export const PEERCRED_PATH = fileURLToPath(new URL('../../native/peercred/build/Release/peercred.node', import.meta.url));

/** The module, from an absolute path (a bare name would be looked up in node_modules): `peercred`, and on macOS `procinfo` and `pidcwd` (ledger/agent/proc.ts). */
export function loadNative(file: string): NativeProc & { peercred: ReadPeer } {
  if (!path.isAbsolute(file)) throw new Error(`peercred ${JSON.stringify(file)} is not an absolute path`);
  return createRequire(import.meta.url)(file) as NativeProc & { peercred: ReadPeer };
}

/** The module's `peercred`, from an absolute path. */
export function loadPeercred(file: string): ReadPeer {
  return loadNative(file).peercred;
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
  /** The peer process's start time and working directory; without it neither is read. */
  peer?: PeerProcess;
  /** One request, with the working directory of the process that sent it (empty where it is not read). */
  handle(request: unknown, cwd: string): Promise<unknown>;
  log?(message: string): void;
  /** Mode of the socket file (0660: the agent's user and the group that holds the owner's user). */
  mode?: number;
  /** How long an answer or a refusal may take to be flushed before its connection is closed all the same (ANSWER_FLUSH_MS; tests give less). */
  flushLimitMs?: number;
}

const MAX_REQUEST = 4 << 20;

/**
 * How long after an answer or a refusal is flushed its connection is closed, unless the peer closed it
 * first (DD-334, DD-336, DD-341). The answer already sits in the peer's socket buffer then; a peer that
 * reads, even one still writing its request, takes it in milliseconds (tens on a loaded machine). Until
 * the close, nothing is read past the paused stream's own buffer, and the request's buffer is already
 * dropped; after a refusal, what is read is discarded.
 */
export const ANSWER_CLOSE_MS = 1000;

/**
 * How long after an answer or a refusal is handed to its connection the connection is closed, flushed or not
 * (DD-341, its second kind): `end`'s callback comes once the line is flushed, and a peer that never reads an
 * answer larger than the socket's buffers keeps it from coming, so ANSWER_CLOSE_MS would never start. The
 * writing tool waits 60 s for an answer (ledger/write/client.ts), and an answer is at most about its request's
 * size (a preview echoes its drafts as events), which a reading peer takes in well under a second.
 */
export const ANSWER_FLUSH_MS = 30_000;

/**
 * Write the one line and end, then close the connection ANSWER_CLOSE_MS after it is flushed, not at once:
 * destroyed right away, a peer still writing its request got EPIPE and never read the answer (review 1 of
 * koine#1207); left open, a peer that reads it and does not end held the connection for good (DD-336,
 * DD-341). A line not flushed within `flushLimitMs` of this call closes the connection then, what is not
 * written with it (DD-341). The timers go when the connection closes first.
 */
function endThenClose(socket: net.Socket, line: string, flushLimitMs: number): void {
  const unflushed = setTimeout(() => socket.destroy(), flushLimitMs);
  socket.once('close', () => clearTimeout(unflushed));
  socket.end(line, () => {
    clearTimeout(unflushed);
    if (socket.destroyed) return;
    const close = setTimeout(() => socket.destroy(), ANSWER_CLOSE_MS);
    socket.once('close', () => clearTimeout(close));
  });
}

/** A socket left by an earlier run is replaced; anything else at the path is a mistake in the config. */
export function prepareSocketPath(file: string): void {
  let old;
  try {
    old = lstatSync(file);
  } catch {
    old = undefined;
  }
  if (old && !old.isSocket()) throw new Error(`${file} exists and is not a socket`);
  if (old) unlinkSync(file);
}

export async function listen(o: SocketOptions): Promise<net.Server> {
  prepareSocketPath(o.path);
  const flushLimitMs = o.flushLimitMs ?? ANSWER_FLUSH_MS;
  // Accepted paused: nothing is read off the connection until the peer's working directory is known
  // (`serve`) or the peer refused (`refuse`).
  const server = net.createServer({ pauseOnConnect: true }, socket => {
    const refuse = (code: string, reason: string, extra: Record<string, unknown> = {}) => {
      o.log?.(`ledger agent: refused ${code}: ${reason}`);
      endThenClose(socket, `${JSON.stringify({ ok: false, code, reason, ...extra })}\n`, flushLimitMs);
      // Read on, discarding, so the peer's end closes the connection earlier (a socket never read stays
      // open); a peer that does not end, or writes on, is closed after the refusal all the same (DD-341).
      socket.resume();
    };
    socket.on('error', () => undefined);
    let peer: PeerCred;
    try {
      peer = peerOf(socket, o.readPeer);
    } catch (e) {
      return refuse('peer-unknown', (e as Error).message);
    }
    if (peer.uid !== o.owner) return refuse('peer-uid', `uid ${peer.uid} is not the owner's`, { uid: peer.uid });
    const of = o.peer;
    if (!of) return serve(socket, '');
    const pid = peer.pid;
    if (!Number.isInteger(pid) || pid <= 0) return refuse('peer-unknown', 'the peer\'s pid cannot be read');
    let start: string;
    try {
      start = of.started(pid);
    } catch (e) {
      return refuse(e instanceof ProcGone ? 'peer-gone' : 'peer-unknown', `pid ${pid}: ${(e as Error).message}`);
    }
    /** The start time read again: the same process, gone (`ProcGone`) or another one; any other failure is thrown. */
    const again = (): 'same' | 'gone' | 'another' => {
      let now: string;
      try {
        now = of.started(pid);
      } catch (e) {
        if (e instanceof ProcGone) return 'gone';
        throw e;
      }
      return now === start ? 'same' : 'another';
    };
    const left = (now: 'gone' | 'another') => `pid ${pid} ${now === 'gone' ? 'is gone' : 'is another process now'}`;
    void (async () => {
      let cwd: string;
      try {
        cwd = await of.cwd(pid);
      } catch (e) {
        // A peer that left while its directory was read (the helper's `no-process`) is gone, not unread.
        let now: 'same' | 'gone' | 'another' = 'same';
        try {
          now = again();
        } catch {
          // the start cannot be read either: the directory's reason stands
        }
        if (now !== 'same') return refuse('peer-gone', `${left(now)}: its working directory was not read (${(e as Error).message})`);
        return refuse(e instanceof CwdTimeout ? 'peer-cwd-timeout' : 'peer-cwd', `the working directory of pid ${pid} cannot be read: ${(e as Error).message}`);
      }
      let now: 'same' | 'gone' | 'another';
      try {
        now = again();
      } catch (e) {
        return refuse('peer-unknown', `pid ${pid}: ${(e as Error).message}`);
      }
      if (now !== 'same') return refuse('peer-gone', `${left(now)}: its working directory was not read from the process that connected`);
      serve(socket, cwd);
    })();
  });
  const serve = (socket: net.Socket, cwd: string) => {
    let buf = '';
    socket.setEncoding('utf8');
    /** The one answer, then the connection closed a moment after it is flushed (endThenClose). */
    const answer = (a: unknown) => endThenClose(socket, `${JSON.stringify(a)}\n`, flushLimitMs);
    const read = (chunk: string) => {
      if (buf.length + chunk.length > MAX_REQUEST) {
        // Over the limit: nothing more is handed to this reading or kept (DD-334).
        socket.off('data', read);
        socket.pause();
        buf = '';
        answer({ ok: false, code: 'too-large', reason: 'the request is too large' });
        return;
      }
      buf += chunk;
      const nl = buf.indexOf('\n');
      if (nl === -1) return;
      // One request per connection: nothing more is read, and the buffer goes before the request is
      // handled (DD-336), so that the connection keeps none of it while it waits for its close.
      socket.off('data', read);
      socket.pause();
      const line = buf.slice(0, nl);
      buf = '';
      let request: unknown;
      try {
        request = JSON.parse(line);
      } catch {
        answer({ ok: false, code: 'bad-request', reason: 'the request is not JSON' });
        return;
      }
      o.handle(request, cwd).then(
        a => answer(a),
        e => {
          o.log?.(`ledger agent: error ${(e as Error).name}`);
          answer({ ok: false, code: 'internal', reason: 'internal error' });
        },
      );
    };
    socket.on('data', read);
    socket.resume();
  };
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(o.path, () => {
      chmodSync(o.path, o.mode ?? 0o660);
      resolve(server);
    });
  });
}
