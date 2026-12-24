// How the ledger agent learns the working directory of the peer on its socket (koine/0.3/A05/T03 D3;
// OD-D388): it asks the working-directory helper (ledger/cwd-helper/), which runs as the owner's user,
// on the helper's socket (`cwdHelper` in the config). Right after connecting, before a byte is sent, the
// helper's own uid is read with the native module and must be the owner's (the helper answers only for
// the owner's processes, as their own user); then one request, `{ pid }`, and one answer of at most
// 4 KiB (a path is at most 1,024 bytes on macOS). A helper that is not there (stopped, its socket
// gone), one that is not the owner's, an answer over 4 KiB (the connection is closed then) or that is not
// JSON, or its refusal is `CwdUnread` with the reason, and the agent refuses the write with it
// (`peer-cwd`). One that is there and does not answer is `CwdTimeout`, which the agent refuses with
// `peer-cwd-timeout`, and the writing tool asks again (DD-528): 5 s without an answer, as on a machine
// under load, or the connection ended without a word, as the helper does after its own 5 s.

import net from 'node:net';
import { startOf, type Proc } from './proc.ts';
import { CwdTimeout, peerOf, type PeerProcess, type ReadPeer } from './socket.ts';

export class CwdUnread extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

const MAX_ANSWER = 4096;

export interface HelperClient {
  /** The helper's socket. */
  socket: string;
  /** The owner's uid: the helper must run as it. */
  owner: number;
  readPeer: ReadPeer;
  timeoutMs?: number;
}

/** The working directory of the owner's process `pid`, through the helper. */
export function askCwd(o: HelperClient, pid: number): Promise<string> {
  const ms = o.timeoutMs ?? 5000;
  return new Promise((resolve, reject) => {
    const c = net.createConnection(o.socket);
    const chunks: Buffer[] = [];
    let size = 0;
    let connected = false;
    /** How far it came: 0 before the connection, more with each byte. */
    const came = () => (connected ? 1 + size : 0);
    let done = false;
    const finish = (f: () => void) => {
      if (done) return;
      done = true;
      f();
    };
    c.setTimeout(ms);
    c.on('timeout', () => {
      // One more look (setImmediate): with the agent's only thread held meanwhile, the answer is there and not read yet
      // (as exec.ts's limit). Something that came in it starts the time again. Not connected yet is no answer either: a
      // helper that is not there is refused at once, so it is this process or the machine that did not get to it.
      const before = came();
      setImmediate(() => {
        if (done || came() !== before) return;
        c.destroy();
        finish(() => reject(new CwdTimeout(`the working-directory helper on ${o.socket} did not answer within ${ms / 1000} s`)));
      });
    });
    /** The connection is over without a word: the helper had taken it, and gave up or was stopped. */
    const wordless = () => new CwdTimeout(`the working-directory helper on ${o.socket} gave no answer: it closed the connection`);
    c.on('connect', () => {
      connected = true;
      let uid: number;
      try {
        uid = peerOf(c, o.readPeer).uid;
      } catch (e) {
        c.destroy();
        return finish(() => reject(new CwdUnread('cwd-helper-uid', `the peer of ${o.socket} cannot be read: ${(e as Error).message}`)));
      }
      if (uid !== o.owner) {
        c.destroy();
        return finish(() => reject(new CwdUnread('cwd-helper-uid', `the process on ${o.socket} runs as uid ${uid}, not the owner's ${o.owner}`)));
      }
      c.write(`${JSON.stringify({ pid })}\n`);
    });
    c.on('data', (x: Buffer) => {
      size += x.length;
      if (size > MAX_ANSWER) {
        c.destroy();
        return finish(() => reject(new CwdUnread('cwd-helper-answer', `the working-directory helper on ${o.socket} answered more than ${MAX_ANSWER / 1024} KiB`)));
      }
      chunks.push(x);
    });
    c.on('end', () => finish(() => {
      if (size === 0) return reject(wordless());
      let a: { ok?: unknown; cwd?: unknown; code?: unknown; reason?: unknown };
      try {
        a = JSON.parse(Buffer.concat(chunks).toString('utf8')) as typeof a;
      } catch {
        return reject(new CwdUnread('cwd-helper-answer', `the working-directory helper on ${o.socket} gave an answer that is not JSON`));
      }
      if (a.ok === true && typeof a.cwd === 'string') return resolve(a.cwd);
      reject(new CwdUnread(typeof a.code === 'string' ? a.code : 'cwd-helper-answer', `the working-directory helper refused: ${String(a.code)}: ${String(a.reason)}`));
    }));
    c.on('error', e => finish(() => reject(connected && size === 0 ? wordless()
      : new CwdUnread('cwd-helper-unreachable', `the working-directory helper on ${o.socket} does not answer: ${(e as NodeJS.ErrnoException).code ?? e.message}`))));
  });
}

/** The agent's reading of its peer: the start time from the process table (`proc`), the working directory through the helper. */
export function peerProcess(proc: Proc, helper: HelperClient): PeerProcess {
  return { started: pid => startOf(proc, pid), cwd: pid => askCwd(helper, pid) };
}
