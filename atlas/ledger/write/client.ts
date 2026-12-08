// The writing tool's side of the ledger agent's socket (ledger/agent/socket.ts): one request, one
// JSON line each way. Right after connecting, before a byte is sent, the peer's credentials are read
// with atlas/native/peercred, as the agent reads the writer's; a peer that is not the agent's user
// is disconnected and nothing is sent (DD-203; OD-D289 question 3; inventory no 37). A socket that
// does not answer is `AgentUnreachable`: the tool reports why and writes nothing (OD-D290 question 3;
// inventory no 81).

import net from 'node:net';
import type { Answer } from '../agent/agent.ts';
import { peerOf, type ReadPeer } from '../agent/socket.ts';

export class AgentUnreachable extends Error {}
export class PeerMismatch extends Error {}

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
