// The writing tool's side of the ledger agent's socket (ledger/agent/socket.ts): one request, one
// JSON line each way. Right after connecting, before a byte is sent, the peer's credentials are read
// with atlas/native/peercred, as the agent reads the writer's; a peer that is not the agent's user
// is disconnected and nothing is sent (DD-203; OD-D289 question 3; inventory no 37). A socket that
// cannot be reached is `AgentUnreachable`: the tool reports why and writes nothing (OD-D290 question 3;
// inventory no 81). Once a request other than a preview is written, no answer (the time limit, the
// connection closed or failed) is `NoAnswer`: the agent may have taken it, so it is not said that
// nothing was written (DD-427; `noAnswer` below). The writing tool reads an `internal` answer to a `submit`
// the same way (`AgentFailed`, thrown by write/main.ts; koine/0.3/A05/T10 D2). The rollback's second step
// (ledger/rollback/main.ts) asks the agent through this client too, with the same agent's user (DD-335).
// Both take the agent's user and the native module here (DD-337): a name is looked up as a name, and a
// module that cannot be loaded is reported as such. Both ask again here (`askAgain`) while the agent
// answers that the working-directory helper did not answer it in time (DD-528).

import { execFileSync } from 'node:child_process';
import net from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import type { Answer } from '../agent/agent.ts';
import { loadPeercred, PEERCRED_PATH, peerOf, type ReadPeer } from '../agent/socket.ts';

/** No answer, and nothing was handed over: the request was not sent, or it was a preview's. */
export class AgentUnreachable extends Error {}
/** The request, not a preview's, was written and no answer came (DD-427): the agent may have taken it, or may take it yet. */
export class NoAnswer extends AgentUnreachable {
  constructor(message: string, readonly request: Record<string, unknown>) {
    super(message);
  }
}
/**
 * The agent answered `internal` to a `submit` (DD-460): it failed on the request at a point it does not tell, before or after
 * an event was stored or queued. As with no answer, it is not said that nothing was written.
 */
export class AgentFailed extends NoAnswer {}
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

/**
 * What is said of a request that got no answer (DD-427), the same for the writing tool, `record new` and the rollback, and
 * of a submit the agent answered `internal` (`AgentFailed`, DD-460; the writing tool and `record new`): why, that it was
 * sent, its events with their ids, how to look for them, what is left to do of one that is stored (`found`), and how to
 * send the others with the ids they have (`again`). The server refuses an id it holds (409), so an event sent again so is
 * stored once at most. Of a request with no events (`take`, `flush`), `again` alone. `outside`: the projects of drafts
 * sent from no worktree, which wait unsigned until the tool runs in one of theirs, where `flush` also is run.
 */
export function noAnswer(e: NoAnswer, again: string, { found = 'nothing to do', outside }: { found?: string; outside?: string } = {}): string {
  const events = (e.request.events ?? []) as readonly { type?: unknown; subject?: unknown; id?: unknown }[];
  if (events.length === 0) return `no answer: ${e.message}. The request was sent, and the agent may have done it: ${again}`;
  return [
    e instanceof AgentFailed ? `${e.message}: it failed on the request and does not say how far it went. These may be stored, or wait in its queue:`
      : `no answer: ${e.message}. The request was sent, and the agent may have taken it: these may be stored, or wait in its queue:`,
    ...events.map(ev => `  ${String(ev.type)} ${String(ev.subject)}, id ${String(ev.id)}`),
    `Do not write them again under new ids: what is stored would be in the ledger twice. ${outside === undefined
      ? 'Once the agent answers `ledger:write flush` (it says what waits, and what was refused when posted later),'
      : `In a worktree of ${outside}, run \`ledger:write flush\` until it answers (it signs and sends the drafts that wait, and says what still waits and what was refused; outside a worktree it is refused); then`} look for each id in the export, which holds a stored event within half a minute:`,
    '  git fetch origin ledger && git grep -F <id> origin/ledger -- :/events',
    `Found: it is written, ${found}. Not found, and nothing waiting: ${again}; an id the ledger holds is refused, not stored again.`,
  ].join('\n');
}

export function ask(o: ClientOptions, request: Record<string, unknown>): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(o.socket);
    let data = '';
    let sent = false;
    const lost = (why: string) => reject(!sent ? new AgentUnreachable(`${why}; nothing was sent`) : request.op === 'preview' ? new AgentUnreachable(why) : new NoAnswer(why, request));
    let done = false;
    const finish = (f: () => void) => {
      if (done) return;
      done = true;
      f();
    };
    c.setEncoding('utf8');
    c.setTimeout(o.timeoutMs ?? 60_000, () => {
      c.destroy();
      finish(() => lost(`the ledger agent on ${o.socket} did not answer within ${(o.timeoutMs ?? 60_000) / 1000} s`));
    });
    c.on('connect', () => {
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
      sent = true;
      c.write(`${JSON.stringify(request)}\n`);
    });
    c.on('data', x => (data += x));
    c.on('end', () => finish(() => {
      try {
        resolve(JSON.parse(data) as Answer);
      } catch {
        lost(`the ledger agent on ${o.socket} gave no answer`);
      }
    }));
    c.on('error', e => finish(() => lost(`the ledger agent's socket ${o.socket} ${sent ? 'failed' : 'does not answer'}: ${(e as NodeJS.ErrnoException).code ?? e.message}`)));
  });
}

/** Whether the agent refused a request that it may take a moment later (ledger/agent/socket.ts). */
const unread = (a: Answer): boolean => !a.ok && a.code === 'peer-cwd-timeout';

/** How long it is waited before each time the request is sent again, in seconds: 30 in all. */
export const RETRY_WAITS: readonly number[] = [2, 4, 6, 8, 10];
/** A refusal takes the agent this long, the time it gives the helper (ledger/agent/cwd.ts). */
const REFUSAL_S = 5;
/** From the first refusal to the last, the agent's time for each included: the request is not sent again when its answer would come later. */
const RETRY_WITHIN_S = 60;

export interface Again {
  /** One line on the standard error. */
  err(line: string): void;
  ask?: typeof ask;
  /** Resolves after `ms` (tests: at once). */
  sleep?(ms: number): Promise<unknown>;
  /** A clock in ms that never goes back. */
  clock?(): number;
}

/**
 * `ask`, the request sent again after each of RETRY_WAITS, within RETRY_WITHIN_S, while the agent refuses it with
 * `peer-cwd-timeout`; the last refusal says that nothing was written. A `submit` or a `take` sent again so is not done twice: the agent refuses before
 * it reads a byte of the request (its socket is accepted paused, and only the working directory once told has it read:
 * ledger/agent/socket.ts, `listen`), so nothing it could have done precedes this answer. What gets no answer (`NoAnswer`)
 * is not sent again here: there the agent may have read it.
 */
export async function askAgain(o: ClientOptions, request: Record<string, unknown>, d: Again): Promise<Answer> {
  const send = d.ask ?? ask;
  const sleep = d.sleep ?? ((ms: number) => delay(ms));
  const clock = d.clock ?? (() => performance.now());
  let a = await send(o, request);
  let sent = 1;
  const first = clock();
  for (const [i, s] of RETRY_WAITS.entries()) {
    if (!unread(a)) return a;
    if ((clock() - first) / 1000 + s + REFUSAL_S > RETRY_WITHIN_S) break;
    // Without the code: a script that looks for it in the text is to find it only where it is the answer.
    d.err(`the ledger agent did not read the ${String(request.op)} yet: ${a.reason}; sent again in ${s} s (${i + 1} of ${RETRY_WAITS.length})`);
    await sleep(s * 1000);
    a = await send(o, request);
    sent++;
  }
  if (!unread(a)) return a;
  return { ...a, reason: `${a.reason}; sent ${sent} times and never read by the agent: this ${String(request.op)} wrote nothing` };
}
