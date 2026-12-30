// The ledger agent for the verifier's tests (koine/0.4/A02/T00 D4): the agent itself, with its files and its second socket,
// over whatever ledger server the case gives it, and the verifier's side of that socket (../ledger.ts).

import { generateKeyPairSync } from 'node:crypto';
import { chmodSync } from 'node:fs';
import type net from 'node:net';
import path from 'node:path';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import type { LedgerServer } from '../../ledger/agent/server.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { listen } from '../../ledger/agent/socket.ts';
import { Store } from '../../ledger/agent/store.ts';
import { type KeyDirectory, parseKeyDirectory, publicPem } from '../../ledger/export/keys.ts';
import type { Command } from '../../shared/command/command.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { Question } from '../../shared/command/digest.ts';
import { questionOf } from '../../shared/ledger/owner.ts';
import { lastSeq, replay, type LedgerEvent, type OwnerCommand } from '../../shared/ledger/projection.ts';
import { type FakeServer, sampleEffectivity, samplePlan, spec } from '../../tests/ledger/agent-fixture.ts';
import { AgentLedger, type AgentLedgerOptions } from '../ledger.ts';
import { tempDir } from './rig.ts';

const KOINE = '/w/worktrees/koine/0.4-x';
const ACTOR = { session: 'project', label: 'test' };

export class AgentRig {
  readonly dir: string;
  readonly socket: string;
  readonly log: string[] = [];
  /** The events of sessions that they were told were refused later. */
  readonly rejected = new Set<string>();
  /** Whether it looks where each event is signed for. */
  follows = true;
  /** What it reads of koine's main, where a case wants the plan. */
  main: Partial<AgentDeps> = {};
  /** The effectivity table. */
  readonly projects: Record<string, LedgerState> = { koine: '台账', kalyx: '台账' };
  private readonly key = generateKeyPairSync('ed25519').privateKey;
  private readonly server: LedgerServer;
  private listening?: net.Server;
  private store!: Store;
  agent!: Agent;

  constructor(server: LedgerServer, dir = tempDir()) {
    this.server = server;
    this.dir = dir;
    // The system takes no longer path of a socket than about 100 bytes.
    this.socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0];
    chmodSync(dir, 0o700);
  }

  /** The event with the signature of this agent, as a session's event has it. */
  sign<T extends Record<string, unknown>>(ev: T): T & { sig: string } {
    return { ...ev, sig: signEvent(this.key, ev) };
  }
  /** An event that the agent has signed for another writer, in the ledger already: past its guards, for it has no plan here. */
  stored(server: FakeServer, type: string, subject: string, payload: Record<string, unknown>, source = 'session'): LedgerEvent {
    const ev = { id: `stored-${server.events.length + 1}`.padEnd(12, '0'), type, project: 'koine', subject, mode: 'ledger', source, actor: ACTOR, at: '2027-01-15T08:00:00Z', payload };
    return server.inject(this.sign({ ...ev, expect: server.expects(ev) }));
  }

  /** The same on a server that is not in this process. */
  async stores(type: string, subject: string, payload: Record<string, unknown>, source = 'session'): Promise<LedgerEvent> {
    await this.agent.refresh();
    const ev = { id: `stores-${this.mirror().length + 1}`.padEnd(12, '0'), type, project: 'koine', subject, mode: 'ledger', source, actor: ACTOR, at: '2027-01-15T08:00:00Z', payload };
    const { results } = await this.server.post([this.sign({ ...ev, expect: lastSeq(spec, replay(spec, this.mirror() as LedgerEvent[]), ev as unknown as LedgerEvent) })]);
    if (results[0]?.status !== 201) throw new Error(JSON.stringify(results));
    await this.agent.refresh();
    return this.mirror().at(-1)!;
  }

  /** The key directory that names its key. */
  get keys(): KeyDirectory {
    return parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\t-\n'], ['test.pem', publicPem(this.key)]]));
  }

  /** Start it (again, from its files alone, while what the one before was at may still go on). */
  async start(): Promise<this> {
    this.close();
    this.store = new Store(this.dir);
    this.agent = new Agent({
      spec, store: this.store, server: this.server, key: this.key, worktrees: '/w/worktrees', plan: samplePlan(), effectivity: p => sampleEffectivity(this.projects)(p),
      now: () => new Date().toISOString().replace(/\.\d+Z$/, 'Z'), log: l => void this.log.push(l), ...this.main,
    });
    const { agent, store } = this;
    // Broken for a case: it takes what homelab gives in any order.
    if (!this.follows) Object.assign(agent, { append: (events: LedgerEvent[]) => store.append(events) });
    this.listening = await listen({ path: this.socket, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 0 }), handle: r => agent.owner(r), mode: 0o600 });
    return this;
  }
  close(): void {
    this.listening?.close();
  }

  ledger(o?: AgentLedgerOptions): AgentLedger {
    return new AgentLedger(this.socket, { log: l => void this.log.push(l), ...o });
  }

  /** The events that the ledger is known to hold here, read back from it; and the owner's among them. */
  mirror(): readonly LedgerEvent[] {
    return this.store.mirror();
  }
  signed(): LedgerEvent[] {
    return this.mirror().filter(e => e.source === 'signed');
  }

  /** What a session of koine writes. */
  async session(type: string, subject: string, payload: Record<string, unknown>, more: Record<string, unknown> = {}): Promise<Answer> {
    const answer = await this.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type, subject, payload, ...more }] }, KOINE);
    answer.rejected.forEach(x => this.rejected.add(x.id));
    return answer;
  }
  /** Ask a question, as a session does; `corrects`: the seq of the one it corrects. The first time it goes past the agent, which would want its number leased. */
  async asks(q: Partial<Question> & { decision: string }, corrects?: number): Promise<Question> {
    const asked = { question: '先做哪一半？', options: ['服务端', '页面'], tasks: [], criteria: [], asked_by: 'test', ...(q.question ? { question: q.question } : {}), ...(q.options ? { options: q.options } : {}), ...(q.earlier?.length ? { earlier: q.earlier } : {}) };
    if (corrects === undefined) {
      const ev = { id: `asks-${q.decision}`, type: 'decision.open', project: 'koine', subject: q.decision, expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2027-01-15T08:00:00Z', payload: asked };
      const { results } = await this.server.post([this.sign(ev)]);
      if (results[0]?.status !== 201) throw new Error(JSON.stringify(results));
    } else {
      await this.agent.refresh();
      const a = await this.session('decision.open', q.decision, asked, { corrects });
      if (!a.ok) throw new Error(JSON.stringify(a));
    }
    return questionOf({ type: 'decision.open', subject: q.decision, payload: asked })!;
  }
}

/** What a ledger's events say became of the owner's commands, by the digest of each; one that only a withdrawal names is not there. */
export function commandsIn(events: readonly LedgerEvent[]): Map<string, OwnerCommand & { number: string }> {
  const commands = replay(spec, events as LedgerEvent[]).groups.main.commands ?? {};
  return new Map(Object.entries(commands).filter(([, c]) => c.seq !== null).map(([number, c]) => [c.digest, { ...c, number }]));
}
/** The commands themselves, in the order they were stored. */
export const signedIn = (events: readonly LedgerEvent[]): Command[] => events.filter(e => e.source === 'signed' && e.payload.command !== undefined).map(e => e.payload.command as Command);
