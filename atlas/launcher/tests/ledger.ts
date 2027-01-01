// The ledger for the launcher's tests: the ledger agent itself on a socket of its own, which reads the working directory of
// whoever asks it as the installed one does, over a server that is in memory; and a root with real worktrees. Nothing here
// knows of the agent that is installed.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import type net from 'node:net';
import path from 'node:path';
import { Agent, type Answer } from '../../ledger/agent/agent.ts';
import { procOf } from '../../ledger/agent/proc.ts';
import { listen, loadNative, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { Store } from '../../ledger/agent/store.ts';
import { ACTOR, FakeServer, sampleEffectivity, samplePlan, spec } from '../../tests/ledger/agent-fixture.ts';
import { stagePlanText } from '../../tests/ledger/plan-fixture.ts';
import type { LedgerOf } from '../wire.ts';
import { tempDir } from './world.ts';

export const PROJECTS = ['koine', 'krepi', 'kalyx', 'kosmo', 'kyto'];

/** Of an id that it has it says what the server says (deploy/atlas_server/ledger.py), with the seq. */
class Server extends FakeServer {
  override async post(events: Parameters<FakeServer['post']>[0]) {
    const a = await super.post(events), of = (i: number) => this.events.find(e => e.id === events[i].id)?.seq;
    return { ...a, results: a.results.map(r => (r.error?.startsWith('id ') ? { ...r, error: `id ${String(events[r.index].id)} is already the id of seq ${of(r.index)} with other content` } : r)) };
  }
}

export class LedgerRig {
  readonly server = new Server();
  /** The root of the worktrees. */
  readonly root = path.join(tempDir(), 'worktrees');
  readonly log: string[] = [];
  /** What the agent is asked goes through here. */
  answers: (asked: () => Promise<Answer>, op: string) => Promise<unknown> = ask => ask();
  /** Right before it looks where a process is that asks it. */
  looks = (): void => undefined;
  private readonly socket = path.join(tempDir(), 's');
  private readonly native = loadNative(PEERCRED_PATH);
  private agent!: Agent;
  private listening?: net.Server;
  /** The tasks that may open a batch, as the agent reads koine's main; and the main checkout of koine that the sessions' criteria are looked up in. */
  private readonly slots: string[] = [];
  koine?: string;

  constructor() {
    mkdirSync(this.root);
  }
  /** A worktree that git knows, by its name below the root. */
  worktree(name: string): string {
    const [repository] = name.split('/'), main = path.join(path.dirname(this.root), 'repos', repository), dir = path.join(this.root, name);
    const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@example.com', ...args], { stdio: 'pipe' });
    try {
      git('-C', main, 'rev-parse', 'HEAD');
    } catch {
      git('init', '-q', main);
      git('-C', main, 'commit', '-q', '--allow-empty', '-m', 'x');
    }
    git('-C', main, 'worktree', 'add', '-q', '--detach', dir);
    return realpathSync(dir);
  }

  /** A checkout of koine whose `origin/main` has the plans of these tasks, each with D1 and D2; the commit. */
  planned(...tasks: string[]): string {
    this.koine ??= path.join(path.dirname(this.root), 'repos', 'koine-main');
    const git = (...args: string[]) => execFileSync('git', ['-C', this.koine!, '-c', 'user.name=x', '-c', 'user.email=x@example.com', ...args], { encoding: 'utf8' }).trim(), write = (file: string, text: string | Buffer) => {
      mkdirSync(path.dirname(path.join(this.koine!, file)), { recursive: true });
      writeFileSync(path.join(this.koine!, file), text);
    };
    write('docs/governance/metadata.md', readFileSync(new URL('../../tests/fixtures/ledger/metadata.md', import.meta.url)));
    for (const stage of new Set(tasks.map(t => t.split('/').slice(0, 2).join('/')))) {
      const [project, version] = stage.split('/');
      write(`plans/${project}-${version}.md`, stagePlanText(project, version, tasks.filter(t => t.startsWith(`${stage}/`)).map(id => ({ id }))));
    }
    execFileSync('git', ['init', '-q', this.koine]);
    git('add', '-A');
    git('commit', '-q', '-m', 'x');
    // What the checkout itself is at is another thing.
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    git('checkout', '-q', '--orphan', 'other');
    git('rm', '-rfq', '.');
    git('commit', '-q', '--allow-empty', '-m', 'y');
    return git('rev-parse', 'refs/remotes/origin/main');
  }
  /** The task has started, and its next batch may be opened, or is. */
  started(task: string, batch?: number): void {
    const ev = (type: string, payload: object) => this.server.inject({ id: `started-${this.server.events.length}`.padEnd(12, '0'), type, project: task.split('/')[0], subject: task, mode: 'ledger', source: 'session', actor: ACTOR, at: '2027-01-15T08:00:00Z', payload });
    this.slots.push(task);
    ev('claim.confirm', { claim: 'start', record: `progress/history/${task.split('/')[0]}/2027-01-15-x.md`, values: {}, commit: 'c'.repeat(40) });
    if (batch !== undefined) ev('batch.open', { batch, criteria: [] });
  }

  async start(): Promise<this> {
    const { cwd, info } = procOf(this.native);
    this.agent = new Agent({
      spec, store: new Store(tempDir()), server: this.server, key: generateKeyPairSync('ed25519').privateKey, worktrees: realpathSync(this.root), plan: samplePlan({ slots: this.slots, merged: this.slots }),
      effectivity: sampleEffectivity(Object.fromEntries(PROJECTS.map(p => [p, '台账']))), now: () => new Date().toISOString().replace(/\.\d+Z$/, 'Z'), log: l => void this.log.push(l),
    });
    await this.agent.refresh();
    this.listening = await listen({
      path: this.socket, owner: process.getuid!(), readPeer: this.native.peercred, peer: { started: pid => info(pid).start, cwd: async pid => (this.looks(), cwd(pid)) }, mode: 0o600, log: l => void this.log.push(l),
      handle: (r, dir) => this.ask(r, dir),
    });
    return this;
  }
  /** Ask the agent as one who works in `dir` does, without the socket. */
  ask = (r: unknown, dir: string): Promise<unknown> => this.answers(() => this.agent.handle(r, dir), (r as { op: string }).op);
  close(): void {
    this.listening?.close();
  }
  get of(): LedgerOf {
    return { socket: this.socket, agent: process.getuid!(), worktrees: this.root, projects: PROJECTS, ...(this.koine && { koine: this.koine }) };
  }
  /** What the ledger has, of a type. */
  has = (type: string) => this.server.events.filter(e => e.type === type);
}
