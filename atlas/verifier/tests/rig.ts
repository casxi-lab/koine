// A verifier with everything around it given by the test: its state in a directory of its own, a clock the case
// sets, a ledger that is an object, and commands signed by a software passkey.

import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { HeldCommand, TakenCommand, TaskNow } from '../../ledger/agent/agent.ts';
import { type Command, COMMAND_FORMAT, commandText } from '../../shared/command/command.ts';
import { briefDigest, identify, questionDigest } from '../../shared/command/digest.ts';
import type { Config } from '../config.ts';
import type { Launcher } from '../launcher.ts';
import { type Key, saveKeys } from '../keys.ts';
import { type Append, createLogs, type Halt } from '../state.ts';
import { type AskedQuestion, type Delivery, type Ledger, type Report, Unavailable, Verifier } from '../verifier.ts';
import { LAB, type Odd, Passkey, PUBLIC, RP } from './passkey.ts';

const dirs: string[] = [];
export function tempDir(): string {
  const d = mkdtempSync(path.join(tmpdir(), 'verifier-'));
  dirs.push(d);
  return d;
}
export const removeDirs = () => dirs.splice(0).forEach(d => rmSync(d, { recursive: true, force: true }));

export const AT = '2027-01-15T08:30:12Z';
export const BRIEF = '说明全文\n第二行\n';
export const TASK = 'koine/0.4/A02/T00';

/** The ledger as the test has it: `down` makes it answer nothing. */
export class FakeLedger implements Ledger {
  readonly questions = new Map<string, AskedQuestion>();
  readonly written: Parameters<Ledger['write']>[0][] = [];
  /** What became of a command after it was written, by its number. */
  readonly became = new Map<string, HeldCommand['state']>();
  down = false;
  /** What it says of a task, or that the agent cannot tell; and the numbers of the commands that it shows to be done. */
  readonly now = new Map<string, TaskNow>();
  cannot?: 'agent-old' | 'main-old';
  readonly done = new Set<string>();
  /** Why the guards refuse every event, and why they refuse that one is void. */
  refuses?: string;
  keepsAll?: string;

  async held(): Promise<HeldCommand[]> {
    if (this.down) throw new Unavailable();
    return this.written.map(e => ({ number: e.number, digest: e.digest, project: 'koine', state: this.became.get(e.number) ?? 'stands', ...(this.done.has(e.number) && { done: true }) }));
  }
  /** The same with the commands themselves, for `recover`. */
  async commands(): Promise<TakenCommand[]> {
    return (await this.held()).map((h, i) => ({ ...h, key: this.written[i].key, command: commandText(this.written[i].command), ...(this.written[i].answer && { answer: this.written[i].answer }) }));
  }
  async tasks(names: string[]): Promise<Record<string, TaskNow> | 'agent-old' | 'main-old'> {
    if (this.down) throw new Unavailable();
    return this.cannot ?? Object.fromEntries(names.map(n => [n, this.now.get(n) ?? { state: 'open', halted: false, step: { kind: 'none' } }]));
  }
  async question(decision: string): Promise<AskedQuestion | undefined> {
    if (this.down) throw new Unavailable();
    return this.questions.get(decision);
  }
  async void({ number }: Parameters<Ledger['void']>[0]): Promise<HeldCommand | string | undefined> {
    const one = async () => (await this.held()).find(h => h.number === number), h = await one();
    if (h?.state === 'stands' && this.keepsAll) return this.keepsAll;
    if (h?.state === 'stands' && ['advance', 'dispatch'].includes(this.written.find(e => e.number === number)!.command.kind)) this.became.set(number, 'voided');
    return one();
  }
  async write(e: Parameters<Ledger['write']>[0]): Promise<string | undefined> {
    if (this.down) throw new Unavailable();
    if (this.refuses) return this.refuses;
    this.written.push(e);
    if (e.command.kind === 'withdraw') this.became.set(e.command.target.command!, 'withdrawn');
    if (e.command.kind === 'answer') this.questions.get(e.command.target.decision!)!.answeredBy = e.number;
    return undefined;
  }
}

/** As if commands had long been written to the ledger, so that none is refused as a trial's. */
export const writesLong = (dir: string): void => appendFileSync(path.join(dir, 'nonces.jsonl'), '{"at":"2026-01-01T00:00:00.000Z","writes":true}\n');

/** As if there had long been a launcher, so that what is signed now is carried out. */
export const carriesLong = (dir: string): void => appendFileSync(path.join(dir, 'nonces.jsonl'), '{"at":"2026-01-01T00:00:01.000Z","launcher":true}\n');

/** Of all commands, so that those of two rigs that go to one server differ. */
let nonces = 0;

export class Rig {
  readonly dir = tempDir();
  readonly config: Config = { state: this.dir, rpId: RP, origins: [LAB, PUBLIC], enrolOrigin: LAB };
  readonly ledger = new FakeLedger();
  /** The ledger the verifier writes to, where it is not that one. */
  real?: Ledger;
  /** The launcher, where its config names one, and the machine's clock. */
  launcher?: Launcher;
  machine?: () => number;
  /** Whether the verifier's config names a ledger. */
  writes = true;
  readonly passkey = new Passkey();
  now = Date.parse(AT) + 2000;
  append?: Append;
  verifier!: Verifier;
  readonly log: string[] = [];

  constructor(keys: (p: Passkey) => Key[] = p => [p.key()], trial = false) {
    const k = keys(this.passkey);
    createLogs(this.dir);
    if (trial) this.writes = false;
    else if (k.length > 0) writesLong(this.dir);
    if (k.length > 0) saveKeys(this.dir, k);
    this.start();
  }

  /** Start the verifier (again, as a new process would: from its files alone). */
  start(): Verifier {
    this.verifier?.close();
    return (this.verifier = new Verifier({ config: this.config, ...(this.writes ? { ledger: this.real ?? this.ledger } : {}), ...(this.launcher && { launcher: this.launcher, machine: this.machine }), now: () => this.now, append: this.append && ((fd, text) => this.append!(fd, text)), log: l => void this.log.push(l) }));
  }

  async command(over: Partial<Command> = {}): Promise<Command> {
    const nonce = Buffer.alloc(16);
    nonce.writeUInt32BE(++nonces);
    return {
      format: COMMAND_FORMAT, kind: 'advance', at: AT, nonce: nonce.toString('base64url'), target: { task: TASK },
      body: { action: 'close', basis: { seq: 7, commit: 'a'.repeat(40) } }, ...(over.kind === undefined || over.kind === 'advance' ? { object: await briefDigest(BRIEF) } : {}), ...over,
    };
  }

  /** An answer to `q`, which the ledger then holds. */
  async answer(q: Partial<AskedQuestion> = {}, over: Partial<Command> = {}): Promise<Command> {
    const asked: AskedQuestion = { project: 'koine', decision: 'OD-D999', question: '先做哪一半？', options: ['服务端', '页面'], earlier: [], ...q };
    this.ledger.questions.set(asked.decision, asked);
    return this.command({ kind: 'answer', target: { decision: asked.decision }, body: { chosen: [asked.options[0]] }, object: await questionDigest(asked), ...over });
  }

  async withdrawal(of: Command, over: Partial<Command> = {}): Promise<Command> {
    const { digest, number } = await identify(of);
    return this.command({ kind: 'withdraw', target: { command: number }, body: {}, object: digest, ...over });
  }

  async delivery(command: Command, o: Odd = {}): Promise<Delivery> {
    return { command: commandText(command), assertion: await this.passkey.signsCommand(command, o), ...(command.kind === 'advance' ? { brief: BRIEF } : {}) };
  }

  /** Deliver, and give the report; a halt fails the case. */
  async receive(d: Delivery): Promise<Report> {
    const r = await this.verifier.receive(d);
    if ('halt' in r) throw r.halt;
    return r;
  }
  async send(command: Command, o: Odd = {}): Promise<Report> {
    return this.receive(await this.delivery(command, o));
  }
  async halted(d: Delivery): Promise<Halt> {
    const r = await this.verifier.receive(d);
    if (!('halt' in r)) throw new Error(`taken: ${JSON.stringify(r)}`);
    return r.halt;
  }

  lines(name: 'nonces' | 'audit'): Record<string, any>[] {
    return readFileSync(path.join(this.dir, `${name}.jsonl`), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  }
  /** The audit's last line. */
  get last(): Record<string, any> {
    return this.lines('audit').at(-1)!;
  }
}
