// The working-directory helper (koine/0.3/A05/T03 D3; OD-D388): a small process that runs as the
// owner's user (launchd, deploy/launchd/ledger-cwd-helper.plist) and does one thing: it tells the
// ledger agent the working directory of one of the owner's processes, by its pid. The agent runs as
// its own system user, and macOS lets only a process's own user (or root) read its working directory
// (proc_pidinfo answers EPERM), so the agent asks this helper and never reads it itself.
//
// One request per connection, one JSON line each way:
//   → { "pid": <a positive integer> }
//   ← { "ok": true, "cwd": "<absolute path>" }
//   ← { "ok": false, "code": …, "reason": … }
// - The peer is read in the `connection` callback, before any await, with the native module
//   (atlas/native/peercred, as the agent's socket does): only the ledger agent's uid is served
//   (`peer-uid`; `peer-unknown` when it cannot be read), and no request is read from anyone else.
// - Only the owner's processes are answered for: the process's real and effective uid must both be
//   the helper's own (`not-owner`), checked before its directory is read; no such process is
//   `no-process`, a directory that cannot be read `cwd-unreadable`, a request that is not one pid
//   `bad-request`; a request over 256 bytes is `bad-request` too.
// - Each connection is closed 5 seconds after it was accepted, answered or not.
// The socket's directory belongs to the owner's user, its group the agent's primary group (the group
// of deploy/README.md, Ledger agent, step 1), mode 0750; at the start the helper refuses one that is
// not its own, whose group is not the agent's primary group, that group or others may write, or on
// which others have any right (`checkHelperSocketDir`). The socket is made 0660. The owner's own
// processes can stop or replace the helper (as they can `cd` elsewhere): that is deliberate, and the
// agent then refuses every write with the reason (`peer-cwd`).

import { execFileSync } from 'node:child_process';
import { chmodSync, lstatSync, type Stats } from 'node:fs';
import net from 'node:net';
import { checkSocketDir, SecretError } from '../agent/secrets.ts';
import { peerOf, prepareSocketPath, type ReadPeer } from '../agent/socket.ts';
import { ProcGone, type Proc } from '../agent/proc.ts';

export interface HelperOptions {
  path: string;
  /** The ledger agent's uid: the only peer served. */
  agent: number;
  /** The owner's uid, the helper's own: the only processes answered for. */
  owner: number;
  readPeer: ReadPeer;
  proc: Proc;
  log?(message: string): void;
  /** Mode of the socket file (0660: the owner's user and the agent's group). */
  mode?: number;
  /** How long a connection may stay open, answered or not (5 s). */
  timeoutMs?: number;
}

export type HelperAnswer = { ok: true; cwd: string } | { ok: false; code: string; reason: string; uid?: number };

const MAX_REQUEST = 256;

type DirStat = Pick<Stats, 'isFile' | 'isDirectory' | 'uid' | 'gid' | 'mode'>;

/**
 * The helper's socket directory, at the start: the owner's, written by no one else (secrets.ts
 * checkSocketDir), no right for others, and its group the agent's primary group `agentGid`, so that
 * of the other users only the agent's, in that group, can search it and reach the socket.
 */
export function checkHelperSocketDir(dir: string, owner: number, agentGid: number, stat: (p: string) => DirStat = lstatSync): void {
  checkSocketDir(dir, owner, stat, 'the helper\'s');
  const s = stat(dir);
  if ((s.mode & 0o007) !== 0) throw new SecretError(`${dir} has mode ${(s.mode & 0o777).toString(8)}: others may read or search it`);
  if (s.gid !== agentGid) throw new SecretError(`${dir} has group ${s.gid}, not the agent's primary group ${agentGid}`);
}

/** The primary group of `uid`, from the system's `/usr/bin/id -g` (Node reads no user database); throws when there is none. */
export function primaryGroupOf(uid: number, run: (file: string, args: string[]) => string = (file, args) => execFileSync(file, args, { encoding: 'utf8', env: {}, stdio: ['ignore', 'pipe', 'pipe'], timeout: 5000 })): number {
  let out: string;
  try {
    out = run('/usr/bin/id', ['-g', String(uid)]);
  } catch (e) {
    const err = String((e as { stderr?: unknown }).stderr ?? '').trim() || (e as Error).message;
    throw new Error(`the agent's uid ${uid} has no primary group (/usr/bin/id -g: ${err})`);
  }
  const gid = out.trim();
  if (!/^[0-9]+$/.test(gid)) throw new Error(`/usr/bin/id -g ${uid} printed ${JSON.stringify(gid)}, not a group id`);
  return Number(gid);
}

/** The answer to one request of a served peer (exported for the tests). */
export function answerFor(o: Pick<HelperOptions, 'owner' | 'proc'>, line: string): HelperAnswer {
  let req: unknown;
  try {
    req = JSON.parse(line);
  } catch {
    return { ok: false, code: 'bad-request', reason: 'the request is not JSON' };
  }
  const pid = (req as { pid?: unknown } | null)?.pid;
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0 || pid > 0x7fffffff) return { ok: false, code: 'bad-request', reason: 'the request names no pid' };
  try {
    const i = o.proc.info(pid);
    if (i.uid !== o.owner || i.ruid !== o.owner) return { ok: false, code: 'not-owner', reason: `process ${pid} does not run as the owner's uid` };
    if (i.zombie) return { ok: false, code: 'no-process', reason: `process ${pid} has exited` };
    return { ok: true, cwd: o.proc.cwd(pid) };
  } catch (e) {
    if (e instanceof ProcGone) return { ok: false, code: 'no-process', reason: e.message };
    return { ok: false, code: 'cwd-unreadable', reason: (e as Error).message };
  }
}

export async function serveHelper(o: HelperOptions): Promise<net.Server> {
  prepareSocketPath(o.path);
  const ms = o.timeoutMs ?? 5000;
  const server = net.createServer(socket => {
    // A connection held open (no request, no end) is closed at the time limit, answered or not.
    const limit = setTimeout(() => {
      o.log?.(`cwd helper: closed a connection after ${ms / 1000} s`);
      socket.destroy();
    }, ms);
    socket.once('close', () => clearTimeout(limit));
    // After the answer, read on, discarding, so the peer's end closes the connection.
    const end = (a: HelperAnswer) => (socket.end(`${JSON.stringify(a)}\n`), socket.resume());
    let uid: number;
    let pid: number;
    try {
      ({ uid, pid } = peerOf(socket, o.readPeer));
    } catch (e) {
      o.log?.(`cwd helper: refused a connection: ${(e as Error).message}`);
      return end({ ok: false, code: 'peer-unknown', reason: (e as Error).message });
    }
    if (uid !== o.agent) {
      o.log?.(`cwd helper: refused uid ${uid} (pid ${pid})`);
      return end({ ok: false, code: 'peer-uid', reason: `uid ${uid} is not the ledger agent's`, uid });
    }
    let buf = '';
    socket.setEncoding('utf8');
    socket.on('data', chunk => {
      buf += chunk;
      const nl = buf.indexOf('\n');
      if (nl === -1 && buf.length <= MAX_REQUEST) return;
      socket.pause();
      socket.removeAllListeners('data');
      if (nl === -1 || nl > MAX_REQUEST) return end({ ok: false, code: 'bad-request', reason: 'the request is too large' });
      const a = answerFor(o, buf.slice(0, nl));
      if (!a.ok) o.log?.(`cwd helper: ${a.code}: ${a.reason}`);
      end(a);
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
