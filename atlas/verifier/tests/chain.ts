// The verifier and the launcher of batch 1 on one Mac (koine/0.4/A02/T01, cases 15 to 41): the launcher is the real one, its Mac and the
// Claude Codes on it are objects (launcher/tests/world.ts), and one clock, the test's, is that of both programs. Between the two is
// what the case says, which can be cut before a request is there and after it was answered. The ledger is `FakeLedger` or a real one,
// as the case gives it to `v`.

import { Launcher as Program } from '../../launcher/launcher.ts';
import type { FakeApp } from '../../launcher/tests/fake-app.ts';
import { Rig as Mac, START, Stopped, TASK } from '../../launcher/tests/world.ts';
import type { AnswersAnswer, Became, DoAnswer, Given, Refusal, SyncAnswer } from '../../launcher/protocol.ts';
import type { TaskNow } from '../../ledger/agent/agent.ts';
import type { Command } from '../../shared/command/command.ts';
import { briefDigest, identify } from '../../shared/command/digest.ts';
import type { Handed, Launcher } from '../launcher.ts';
import type { Entry, State } from '../state.ts';
import { type Report, Unavailable } from '../verifier.ts';
import { carriesLong, Rig } from './rig.ts';

export { TASK };
export const START_BRIEF = `${TASK}：开工\n\n1. 任务\n- 样例\n`;
export const BASIS = { seq: 7, commit: 'a'.repeat(40) };

/** What becomes of a request on its way: nothing, or it does not get there, or its answer does not come back. */
type Cut = 'before' | 'after' | undefined;

/** The launcher as the verifier has it, without a socket. */
export class Wire implements Launcher {
  /** The program that answers; undefined: none runs. */
  program?: Program;
  /** Of each request, in the order they come. */
  cut: (op: 'sync' | 'do' | 'answers') => Cut = () => undefined;
  /** Whether it is a launcher from before it was given any answers. */
  isOld = false;
  /** What was handed over and got there, as it was sent. */
  readonly given: Handed[] = [];
  /** Keep what is handed over on its way until the test hands it on itself (`late`). */
  holds = false;
  late?: () => Promise<unknown>;

  async sync(r: Parameters<Launcher['sync']>[0]): Promise<SyncAnswer> {
    return (await this.send('sync', r)) as SyncAnswer;
  }
  async do(r: Handed): Promise<DoAnswer | Refusal> {
    return (await this.send('do', r)) as DoAnswer | Refusal;
  }
  async answers(answers: Given[]): Promise<Record<string, Became> | undefined> {
    const a = this.isOld ? { ok: false as const } : ((await this.send('answers', { answers })) as AnswersAnswer | Refusal);
    return a.ok ? a.answers : undefined;
  }
  private async send(op: 'sync' | 'do' | 'answers', r: object): Promise<unknown> {
    const cut = this.cut(op);
    if (!this.program || cut === 'before') throw new Unavailable('cut');
    const text = JSON.stringify({ op, ...r }), arrive = () => this.program!.handle(JSON.parse(text));
    if (op === 'do' && this.holds) {
      this.late = arrive;
      throw new Unavailable('no answer');
    }
    if (op === 'do') this.given.push(r as Handed);
    const answer = await arrive().catch(e => this.stopped(e));
    if (!answer || cut === 'after') throw new Unavailable('cut');
    return JSON.parse(JSON.stringify(answer));
  }
  /** The launcher was stopped by the test in the middle of something: there is none until it is started again. */
  stopped(e: unknown): undefined {
    if (!(e instanceof Stopped)) throw e;
    this.program = undefined;
  }
}

export class Chain {
  readonly mac: Mac;
  readonly wire = new Wire();
  readonly v: Rig;

  /** `long`: there has long been a launcher; `app`: and the Antigravity App is there. */
  constructor(o: { long?: boolean; v?: Rig; app?: FakeApp } = {}) {
    this.mac = new Mac({}, o.app);
    this.v = o.v ?? new Rig();
    const { v, mac, wire } = this;
    if (o.long !== false) {
      v.verifier.close();
      carriesLong(v.dir);
    }
    Object.defineProperty(v, 'now', { get: () => mac.world.now + mac.world.ahead });
    Object.assign(v, { launcher: wire, machine: () => mac.world.now });
    mac.world.now += 60_000;
    this.restart('launcher');
    this.restart('verifier');
  }

  /** Start one of the two (again), as a new process: from its files alone. */
  restart(which: 'verifier' | 'launcher'): void {
    if (which === 'verifier') this.v.start();
    else this.wire.program = this.mac.start();
  }

  /** What the ledger says of the task, where it is the test's. */
  says(now: Partial<TaskNow>, task = TASK): void {
    this.v.ledger.now.set(task, { state: 'open', halted: false, ...now });
  }

  /** The number of seconds since the start, to sign at. */
  get seconds(): number {
    return Math.floor((this.mac.world.now - START) / 1000);
  }

  /** A command signed now, or so many seconds later, and its brief. */
  async command(kind: string, more: Partial<Command> & { later?: number; brief?: string } = {}): Promise<{ command: Command; brief?: string }> {
    const { later = 0, brief = kind === 'dispatch' ? START_BRIEF : `${TASK}：样例\n`, ...over } = more, spoken = kind === 'advance' || kind === 'dispatch';
    const at = new Date(START + (this.seconds + later) * 1000).toISOString().replace('.000', '');
    const target = ['stop', 'restart', 'message'].includes(kind) ? { session: this.mac.launcher.antigravity.sessions.at(-1)?.id.slice(0, 8) ?? this.mac.world.last.name } : { task: TASK };
    const body = kind === 'message' ? { text: '你停在哪里？' } : kind === 'dispatch' ? { workspace: 'shared' } : kind === 'advance' ? { action: 'close', basis: BASIS } : {};
    const command = await this.v.command({ kind, at, target, body, ...(spoken ? { object: await briefDigest(brief) } : { object: undefined }), ...(kind === 'dispatch' ? { account: 1 } : {}), ...over });
    if (command.object === undefined) delete command.object;
    return { command, ...(spoken ? { brief } : {}) };
  }

  /** Sign it and give it to the verifier; what that says of it. */
  async sign(kind: string, more: Parameters<Chain['command']>[1] = {}): Promise<Report & { number: string; command: Command }> {
    const { command, brief } = await this.command(kind, more);
    const { brief: _, ...d } = await this.v.delivery(command);
    return { ...(await this.v.receive({ ...d, ...(brief === undefined ? {} : { brief }) })), number: (await identify(command)).number, command };
  }
  async withdraw(c: Command): Promise<Report> {
    return this.v.send(await this.v.withdrawal(c, { at: new Date(START + this.seconds * 1000).toISOString().replace('.000', '') }));
  }

  async carry(): Promise<void> {
    const r = await this.v.verifier.carry();
    if ('halt' in r) throw r.halt;
  }
  /** Let so many seconds go by, with a round every second. */
  async wait(seconds: number): Promise<void> {
    for (let i = 0; i < seconds; i++) {
      const { world } = this.mac, then = world.now + 1000;
      try {
        if (this.wire.program) await this.mac.pass(1);
      } catch (e) {
        this.wire.stopped(e);
      }
      world.now = Math.max(world.now, then);
      await this.carry();
    }
  }

  /** What the site is told of a command. */
  report({ digest }: { digest: string }): Report {
    const v = this.v.verifier as unknown as { state: State; reportOf(e: Entry): Report };
    return v.reportOf(v.state.entries.get(digest)!);
  }
  /** The same in short: its status and its stage, or its stage alone once it is accepted. */
  async of(c: { digest: string }): Promise<string> {
    const r = this.report(c);
    return [r.status === 'accepted' && r.stage ? undefined : r.status, r.reason, r.stage?.at, r.stage?.reason, r.stage?.detail, r.stage?.over && 'over'].filter(Boolean).join(' ');
  }
  /** How often the sessions got a command. */
  got = ({ number }: { number: string }): number => this.mac.world.claudes.flatMap(c => c.got).filter(m => m.number === number).length;

  /** The task has a session that is at rest, opened by a dispatch that is over; and an advance that closes it can be signed. */
  async opened(): Promise<this> {
    this.says({ step: { kind: 'start' } });
    await this.sign('dispatch');
    await this.wait(2);
    this.mac.world.last.finish('做了');
    await this.wait(2);
    this.says({ step: { kind: 'close' } });
    return this;
  }
}
