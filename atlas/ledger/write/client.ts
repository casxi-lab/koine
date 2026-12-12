// The writing tool's side of the ledger agent's socket (ledger/agent/socket.ts): one request, one
// JSON line each way. Right after connecting, before a byte is sent, the peer's credentials are read
// with atlas/native/peercred, as the agent reads the writer's; a peer that is not the agent's user
// is disconnected and nothing is sent (DD-203; OD-D289 question 3; inventory no 37). A socket that
// does not answer is `AgentUnreachable`: the tool reports why and writes nothing (OD-D290 question 3;
// inventory no 81). The rollback's second step (ledger/rollback/main.ts) asks the agent through this
// client too, with the same agent's user (DD-335).

import { execFileSync } from 'node:child_process';
import net from 'node:net';
import type { Answer } from '../agent/agent.ts';
import { peerOf, type ReadPeer } from '../agent/socket.ts';

export class AgentUnreachable extends Error {}
export class PeerMismatch extends Error {}
/** `--agent-user` names no user. */
export class NoSuchUser extends Error {}

/** A user name's uid (`id -u`). */
export function uidOf(user: string): number {
  try {
    return Number(execFileSync('id', ['-u', user], { encoding: 'utf8' }).trim());
  } catch {
    throw new NoSuchUser(`no user ${user}`);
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
