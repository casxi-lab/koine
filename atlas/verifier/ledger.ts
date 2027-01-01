// The ledger as the verifier has it (koine/0.4/A02/T00): the ledger agent's second socket (ledger/agent/agent.ts, `owner`;
// one JSON line each way), in a 0700 directory of the user that both run as, so that nobody else can be at either end.
//
// Every question has its time, and no answer is no answer: `Unavailable`, and the command waits. What it asked for may have
// been done all the same, or be done by an agent that was slow: so the agent is told until when it may begin, which is well
// before the verifier stops listening, and the next time it is asked first what the ledger holds (verifier.ts). Homelab's
// refusal of an event is no answer either, for it may have kept it; it says so of one command, though: `Unsettled`.

import { lstatSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { HeldCommand, OwnerAnswer, TakenCommand, TaskNow } from '../ledger/agent/agent.ts';
import { machineMs } from '../ledger/agent/clock.ts';
import { checkPrivateDir, checkSocketDir } from '../ledger/agent/secrets.ts';
import { peerOf, type ReadPeer } from '../ledger/agent/socket.ts';
import { sha256 } from '../ledger/hash.ts';
import { commandText } from '../shared/command/command.ts';
import { Refused } from './assertion.ts';
import { type AskedQuestion, type Ledger, type Reads, Unavailable, Unsettled } from './verifier.ts';

/** The most that is read of any answer, of the site's too: ten commands at their largest, as JSON may write them. */
export const MAX_ANSWER = 4 << 20;
/** How long after a question the agent may still begin on it, and how long its answer is waited for. */
const BEGIN_MS = 10_000, ANSWER_MS = 20_000;
/** What says nothing of any command: the agent or homelab cannot tell now, or gave back an event that is not as it was signed. */
const NO_ANSWER = new Set(['busy', 'altered', 'internal', 'bad-request', 'peer-uid', 'peer-unknown']);

/** One request and its answer, a JSON line each way, or an error within `ms`. `admit` looks at the connection before a byte is sent, and throws to send none. */
export function askSocket<T extends { ok: boolean }>(socket: string, request: Record<string, unknown>, ms: number, admit: (c: net.Socket) => void = () => undefined): Promise<T> {
  return new Promise((resolve, reject) => {
    const c = net.createConnection(socket);
    let data = '';
    const timer = setTimeout(() => c.destroy(new Error(`nothing within ${ms / 1000} s`)), ms);
    c.setEncoding('utf8').on('data', x => {
      if ((data += x).length > MAX_ANSWER) c.destroy(new Error('its answer is too long'));
    });
    c.on('error', reject);
    c.on('close', () => {
      clearTimeout(timer);
      try {
        const a = JSON.parse(data) as T;
        if (typeof a.ok !== 'boolean') throw new Error();
        resolve(a);
      } catch {
        reject(new Error('the connection closed without an answer'));
      }
    });
    c.on('connect', () => {
      try {
        admit(c);
        c.write(`${JSON.stringify(request)}\n`);
      } catch (e) {
        c.destroy(e as Error);
      }
    });
  });
}

/** The same of another user's program: the one whose directory the socket is in, where nobody else may put one, nor others than its group get to it. */
export async function askOwner<T extends { ok: boolean }>(socket: string, request: Record<string, unknown>, ms: number, readPeer: ReadPeer, whose: string): Promise<T> {
  const dir = path.dirname(socket), { uid, mode } = lstatSync(dir);
  checkSocketDir(dir, uid, undefined, whose);
  if ((mode & 0o007) !== 0) throw new Error(`${dir} has mode ${(mode & 0o777).toString(8)}: others may read or search it`);
  return askSocket<T>(socket, request, ms, c => {
    const peer = peerOf(c, readPeer).uid;
    if (peer !== uid) throw new Error(`uid ${peer} is at the socket, and its directory is uid ${uid}'s`);
  });
}

export interface AgentLedgerOptions {
  /** For tests: the two times. */
  beginMs?: number;
  answerMs?: number;
  log?: (line: string) => void;
}

export class AgentLedger implements Ledger {
  private readonly socket: string;
  private readonly o: AgentLedgerOptions;
  private said = '';

  constructor(socket: string, o: AgentLedgerOptions = {}) {
    this.socket = socket;
    this.o = o;
  }

  async held(): Promise<HeldCommand[]> {
    const a = await this.ask({ op: 'held' });
    return a.ok ? a.held! : this.none(a);
  }

  /**
   * All that the ledger holds, each with its text and its passkey's name, for `recover` (recover.ts): the whole of it as it was at one
   * moment, or `Unavailable`. An agent from before this question says so of the operation.
   */
  async commands(): Promise<TakenCommand[] | 'agent-old'> {
    const all: TakenCommand[] = [];
    for (;;) {
      const a = await this.ask({ op: 'commands', from: all.length }, ['bad-request']);
      if (!a.ok) return a.code === 'bad-request' ? 'agent-old' : this.none(a);
      const { page, of } = a.commands!;
      all.push(...page);
      if (sha256(JSON.stringify(all)) === of) return all;
      if (page.length === 0) this.none({ code: 'changed', reason: 'the commands are not those that the ledger held when they were begun on' });
    }
  }

  async question(decision: string): Promise<AskedQuestion | { project: string; answeredBy: string } | undefined> {
    const a = await this.ask({ op: 'question', decision }, ['question-altered', 'altered']);
    if (a.ok) return a.question ?? undefined;
    if (a.code === 'altered') throw new Unsettled(`the answer that the ledger gives to its question is none: ${a.reason}`);
    if (a.code === 'question-altered') throw new Refused('question-altered', a.reason);
    return this.none(a);
  }

  async tasks(names: string[], o: Reads = {}): Promise<Record<string, TaskNow> | 'agent-old' | 'main-old'> {
    const a = await this.ask({ op: 'tasks', tasks: names, ...o }, ['bad-request']);
    if (a.ok) return a.tasks!;
    // One from before this question was there: it says so of the operation.
    return a.code === 'bad-request' ? 'agent-old' : a.code === 'main-old' ? a.code : this.none(a);
  }

  async write({ command, key, digest }: Parameters<Ledger['write']>[0]): Promise<string | undefined> {
    const a = await this.ask({ op: 'write', command: commandText(command), key });
    // Of a kind that this one takes, only an older agent says so.
    if (!a.ok && a.code === 'not-signable') throw new Unsettled(`the ledger agent is an older one and takes no ${command.kind}`);
    if (a.ok && a.held?.[0]?.digest !== digest) this.none({ code: 'not-held', reason: 'it wrote the command and does not hold it' });
    return a.ok ? undefined : a.code;
  }

  async void({ number, digest, key }: Parameters<Ledger['void']>[0]): Promise<HeldCommand | string | undefined> {
    const a = await this.ask({ op: 'void', number, digest, key });
    return a.ok ? a.held![0] : a.code;
  }

  private none({ code, reason }: { code?: string; reason: string }): never {
    const why = code === undefined ? reason : `${code}: ${reason}`;
    if (why !== this.said) this.o.log?.(`no answer from the ledger agent: ${why}`);
    this.said = why;
    throw new Unavailable(why);
  }

  /** `answers`: the codes that are an answer to this request, though to another they are none. */
  private async ask(request: Record<string, unknown>, answers: readonly string[] = []): Promise<OwnerAnswer> {
    let a: OwnerAnswer;
    try {
      checkPrivateDir(path.dirname(this.socket), 'the directory of the ledger agent\'s socket');
      a = await askSocket<OwnerAnswer>(this.socket, { ...request, until: machineMs() + (this.o.beginMs ?? BEGIN_MS) }, this.o.answerMs ?? ANSWER_MS);
    } catch (e) {
      this.none({ reason: (e as Error).message });
    }
    if (!a.ok && NO_ANSWER.has(a.code) && !answers.includes(a.code)) this.none(a);
    this.said = '';
    // Homelab's own words are not passed on: they could be others each time, and fill the log.
    if (!a.ok && a.code.startsWith('server-')) throw new Unsettled(`homelab refuses its event (${a.code}); it is asked again`);
    return a;
  }
}
