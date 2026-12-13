// The writing tool's side of the ledger agent's socket (ledger/agent/socket.ts): one request, one
// JSON line each way. Right after connecting, before a byte is sent, the peer's credentials are read
// with atlas/native/peercred, as the agent reads the writer's; a peer that is not the agent's user
// is disconnected and nothing is sent (DD-203; OD-D289 question 3; inventory no 37). A socket that
// does not answer is `AgentUnreachable`: the tool reports why and writes nothing (OD-D290 question 3;
// inventory no 81). The rollback's second step (ledger/rollback/main.ts) asks the agent through this
// client too, with the same agent's user (DD-335). Both take the agent's user and the native module
// here (DD-337): a name is looked up as a name, and a module that cannot be loaded is reported as such.

import { execFileSync } from 'node:child_process';
import net from 'node:net';
import type { Answer } from '../agent/agent.ts';
import { loadPeercred, PEERCRED_PATH, peerOf, type ReadPeer } from '../agent/socket.ts';

export class AgentUnreachable extends Error {}
export class PeerMismatch extends Error {}
/** `--agent-user` names no user, or id gives no uid for it. */
export class NoSuchUser extends Error {}
/** atlas/native/peercred cannot be loaded: not built in this checkout, or built for another Node (DD-337). */
export class NativeUnavailable extends Error {}

/**
 * A user name's uid: `id -u -- <user>`, so that a name starting with `-` is a name and not an option of id
 * (DD-337). What id answers must be a whole number, and what it writes on its standard error is not passed on.
 */
export function uidOf(user: string): number {
  let out: string;
  try {
    out = execFileSync('id', ['-u', '--', user], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    throw new NoSuchUser(`no user ${user}`);
  }
  if (!/^[0-9]+$/.test(out)) throw new NoSuchUser(`no uid for user ${user}: id answered ${JSON.stringify(out)}`);
  return Number(out);
}

/**
 * The reading of a connection's peer, from `load` (atlas/native/peercred at PEERCRED_PATH by default). A module
 * that cannot be loaded is `NativeUnavailable`, whose message says how to build it; the writing tool and the
 * rollback exit with a usage error then, and send nothing (DD-337).
 */
export function peerReading(load: () => ReadPeer = () => loadPeercred(PEERCRED_PATH)): ReadPeer {
  try {
    return load();
  } catch (e) {
    const why = (e instanceof Error ? e.message : String(e)).split('\n')[0];
    throw new NativeUnavailable(`the native module atlas/native/peercred cannot be loaded (${why}): build it with \`npm run -s native:build\` in atlas/; nothing was sent`);
  }
}

/** The ledger agent's uid from `--agent-user` (`ATLAS_LEDGER_AGENT_USER`): a uid as it is, else a user name's. */
export function agentUidOf(user: string, lookup: (user: string) => number = uidOf): number {
  return /^[0-9]+$/.test(user) ? Number(user) : lookup(user);
}

export interface ClientOptions {
  socket: string;
  /** The uid the ledger agent runs as: the only peer a request goes to. */
  agentUid: number;
  readPeer: ReadPeer;
  timeoutMs?: number;
}

export function ask(o: ClientOptions, request: Record<string, unknown>): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(o.socket);
    let data = '';
    let connected = false;
    let done = false;
    const finish = (f: () => void) => {
      if (done) return;
      done = true;
      f();
    };
    c.setEncoding('utf8');
    c.setTimeout(o.timeoutMs ?? 60_000, () => {
      c.destroy();
      finish(() => reject(new AgentUnreachable(`the ledger agent on ${o.socket} did not answer within ${(o.timeoutMs ?? 60_000) / 1000} s`)));
    });
    c.on('connect', () => {
      connected = true;
      let uid: number;
      try {
        uid = peerOf(c, o.readPeer).uid;
      } catch (e) {
        c.destroy();
        return finish(() => reject(new PeerMismatch(`the peer of ${o.socket} cannot be read: ${(e as Error).message}; nothing was sent`)));
      }
      if (uid !== o.agentUid) {
        c.destroy();
        return finish(() => reject(new PeerMismatch(`the process on ${o.socket} runs as uid ${uid}, not the ledger agent's ${o.agentUid}; disconnected, nothing was sent`)));
      }
      c.write(`${JSON.stringify(request)}\n`);
    });
    c.on('data', x => (data += x));
    c.on('end', () => finish(() => {
      try {
        resolve(JSON.parse(data) as Answer);
      } catch {
        reject(new AgentUnreachable(`the ledger agent on ${o.socket} gave no answer`));
      }
    }));
    c.on('error', e => finish(() => reject(new AgentUnreachable(`the ledger agent's socket ${o.socket} ${connected ? 'failed' : 'does not answer'}: ${(e as NodeJS.ErrnoException).code ?? e.message}`))));
  });
}
