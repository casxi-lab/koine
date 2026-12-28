// The ledger as the verifier has it (koine/0.4/A02/T00): the ledger agent's second socket (ledger/agent/agent.ts, `owner`;
// one JSON line each way), in a 0700 directory of the user that both run as, so that nobody else can be at either end.
//
// Every question has its time, and no answer is no answer: `Unavailable`, and the command waits. What it asked for may have
// been done all the same, or be done by an agent that was slow: so the agent is told until when it may begin, which is well
// before the verifier stops listening, and the next time it is asked first what the ledger holds of the command (verifier.ts).

import net from 'node:net';
import path from 'node:path';
import type { HeldCommand, OwnerAnswer } from '../ledger/agent/agent.ts';
import { machineMs } from '../ledger/agent/clock.ts';
import { checkPrivateDir } from '../ledger/agent/secrets.ts';
import { commandText } from '../shared/command/command.ts';
import { Refused } from './assertion.ts';
import { type AskedQuestion, type Ledger, Unavailable } from './verifier.ts';

/** How long after a question the agent may still begin on it, and how long its answer is waited for. */
const BEGIN_MS = 10_000, ANSWER_MS = 20_000;
/** What says nothing of the command: the agent or homelab cannot tell now, or gave back an event that is not as it was signed. */
const NO_ANSWER = new Set(['busy', 'altered', 'internal', 'bad-request', 'peer-uid', 'peer-unknown']);

export interface AgentLedgerOptions {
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

  async held(number?: string): Promise<HeldCommand[]> {
    return this.taken(await this.ask({ op: 'held', number })).held!;
  }

  async question(decision: string): Promise<AskedQuestion | { project: string; answeredBy: string } | undefined> {
    const a = await this.ask({ op: 'question', decision });
    if (!a.ok && a.code === 'question-altered') throw new Refused('question-altered', a.reason);
    return this.taken(a).question ?? undefined;
  }

  async write({ command, key }: Parameters<Ledger['write']>[0]): Promise<string | undefined> {
    const a = await this.ask({ op: 'write', command: commandText(command), key });
    return a.ok ? undefined : a.code;
  }

  async void({ number, digest, key }: Parameters<Ledger['void']>[0]): Promise<HeldCommand | undefined> {
    return this.taken(await this.ask({ op: 'void', number, digest, key })).held![0];
  }

  /** An answer to what cannot be refused: a refusal is then none. */
  private taken(a: OwnerAnswer): OwnerAnswer & { ok: true } {
    return a.ok ? a : this.none(`${a.code}: ${a.reason}`);
  }

  private none(why: string): never {
    if (why !== this.said) this.o.log?.(`no answer from the ledger agent: ${why}`);
    this.said = why;
    throw new Unavailable(why);
  }

  private async ask(request: Record<string, unknown>): Promise<OwnerAnswer> {
    let a: OwnerAnswer;
    try {
      checkPrivateDir(path.dirname(this.socket), 'the directory of the ledger agent\'s socket');
      a = await this.line({ ...request, until: machineMs() + (this.o.beginMs ?? BEGIN_MS) });
    } catch (e) {
      this.none((e as Error).message);
    }
    if (!a.ok && NO_ANSWER.has(a.code)) this.none(`${a.code}: ${a.reason}`);
    this.said = '';
    return a;
  }

  private line(request: Record<string, unknown>): Promise<OwnerAnswer> {
    return new Promise((resolve, reject) => {
      const ms = this.o.answerMs ?? ANSWER_MS, c = net.createConnection(this.socket);
      let data = '';
      const timer = setTimeout(() => c.destroy(new Error(`nothing within ${ms / 1000} s`)), ms);
      c.setEncoding('utf8').on('data', x => (data += x));
      c.on('error', reject);
      c.on('close', () => {
        clearTimeout(timer);
        try {
          const a = JSON.parse(data) as OwnerAnswer;
          if (typeof a.ok !== 'boolean') throw new Error();
          resolve(a);
        } catch {
          reject(new Error('the connection closed without an answer'));
        }
      });
      c.write(`${JSON.stringify(request)}\n`);
    });
  }
}
