// The ledger for the launcher's tests: the ledger agent itself on a socket of its own, which reads the working directory of
// whoever asks it as the installed one does, over a server that is in memory; and a root with real worktrees. Nothing here
// knows of the agent that is installed.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, realpathSync } from 'node:fs';
import type net from 'node:net';
import path from 'node:path';
import { Agent, type Answer } from '../../ledger/agent/agent.ts';
import { procOf } from '../../ledger/agent/proc.ts';
import { listen, loadNative, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { Store } from '../../ledger/agent/store.ts';
import { FakeServer, sampleEffectivity, samplePlan, spec } from '../../tests/ledger/agent-fixture.ts';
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

  async start(): Promise<this> {
    const { cwd, info } = procOf(this.native);
    this.agent = new Agent({
      spec, store: new Store(tempDir()), server: this.server, key: generateKeyPairSync('ed25519').privateKey, worktrees: realpathSync(this.root), plan: samplePlan(),
      effectivity: sampleEffectivity(Object.fromEntries(PROJECTS.map(p => [p, '台账']))), now: () => new Date().toISOString().replace(/\.\d+Z$/, 'Z'), log: l => void this.log.push(l),
    });
    this.listening = await listen({
      path: this.socket, owner: process.getuid!(), readPeer: this.native.peercred, peer: { started: pid => info(pid).start, cwd: async pid => (this.looks(), cwd(pid)) }, mode: 0o600, log: l => void this.log.push(l),
      handle: (r, dir) => this.answers(() => this.agent.handle(r, dir), (r as { op: string }).op),
    });
    return this;
  }
  close(): void {
    this.listening?.close();
  }
  get of(): LedgerOf {
    return { socket: this.socket, agent: process.getuid!(), worktrees: this.root, projects: PROJECTS };
  }
  /** What the ledger has, of a type. */
  has = (type: string) => this.server.events.filter(e => e.type === type);
}
