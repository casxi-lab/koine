// The programs that a command of the owner's goes through (koine/0.4/A02/T01), each started as it is: the atlas server with its ledger (a
// temporary PostgreSQL), the ledger agent with its guards and the plan's functions, the verifier with its loop and its files, the
// launcher, and between them the HTTP requests and the two sockets, each with its check of who is at the other end. Not real are the
// Mac and the Claude Codes on it (launcher/tests/world.ts) and koine's main (a plan that the case writes). whole.test.ts has them
// without a page, ../../e2e/whole.spec.ts with the built site in a browser. Nothing here is of a test runner, for these are two.

import { chmodSync, readFileSync } from 'node:fs';
import type net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FakeApp } from '../../launcher/tests/fake-app.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { httpServer } from '../../ledger/agent/server.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { type LocalServer, startLedgerServer, stopProcess } from '../../ledger/local-server.ts';
import { type PlanAt, tasksNow, viewOn } from '../../ledger/plan.ts';
import { spec } from '../../tests/ledger/agent-fixture.ts';
import type { Key } from '../keys.ts';
import { LauncherSocket } from '../launcher.ts';
import { fetchCommands } from '../loop.ts';
import { AgentRig } from './agent.ts';
import { BASIS, Chain, TASK } from './chain.ts';
import { removeDirs, Rig, tempDir } from './rig.ts';

const SPEC = fileURLToPath(new URL('../../tests/fixtures/ledger/spec.json', import.meta.url));
const TABLE = tableSpecOf(readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8'), 'm'.repeat(40));
const readPeer = loadPeercred(PEERCRED_PATH);
export const RECORD = { record: 'progress/history/koine/2027-01-15-x.md', values: {} };

/** With a browser: the passkey it signs with, the built site that the server gives it, and the commit of koine that its bundle is of. */
export interface Browser { key: Key; site: string; commit: string }

export class Programs {
  readonly c: Chain;
  /** Of the server: its tokens and its volume. */
  readonly dir = tempDir();
  /** Koine's main, as the agent has read it. */
  readonly main: PlanAt;
  server!: LocalServer;
  agent!: AgentRig;
  readonly log: string[] = [];
  /** Whether the time of the Mac stands still, whatever the verifier waits for. */
  stands = (): boolean => false;
  private listening?: net.Server;
  private beat?: NodeJS.Timeout;
  private stop?: () => Promise<void>;
  private readonly socket: string;
  private readonly browser?: Browser;

  constructor(browser?: Browser, app?: FakeApp) {
    this.browser = browser;
    this.c = new Chain({ app, ...(browser && { v: new Rig(() => [browser.key]) }) });
    this.main = {
      commit: browser?.commit ?? BASIS.commit, current: new Map([['koine', '0.4']]),
      stages: [{ project: 'koine', stage: '0.4', tasks: [{ id: TASK, queue: 1, deps: [], criteria: ['D1', 'D2'] }], records: [] }],
    };
    const dir = tempDir();
    chmodSync(dir, 0o750);
    this.socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0];
  }

  async start(): Promise<this> {
    const { c, main, browser } = this;
    this.server = await startLedgerServer({ dir: this.dir, spec: SPEC, quiet: true, commands: true, site: browser?.site });
    if (browser) this.real();
    this.agent = new AgentRig(httpServer(this.server.upload, this.server.ledgerToken));
    this.agent.main = {
      plan: (state, events) => viewOn(spec, main, state, events), reread: async () => undefined, mainHas: async x => x === main.commit,
      tasksNow: (state, events, tasks) => tasksNow(spec, TABLE, main, state, events, tasks),
    };
    await this.agent.start();
    c.v.real = this.agent.ledger();
    c.v.launcher = new LauncherSocket(this.socket, { readPeer, log: l => void this.log.push(l) });
    await this.launcher();
    await this.verifier();
    return this;
  }
  /** Stop all of it, as far as it was started, and take its files away. */
  async end(): Promise<void> {
    clearInterval(this.beat);
    await this.stop?.();
    this.listening?.close();
    this.agent?.close();
    if (this.server) await stopProcess(this.server.child);
    removeDirs();
    removeMac();
  }

  /** What a browser signs has its own time and the name of the page: the time of the Mac goes with it, and the verifier takes that page's. */
  private real(): void {
    const { mac, v } = this.c, { origin } = this.server.commands!;
    Object.assign(v.config, { rpId: 'localhost', origins: [origin], enrolOrigin: origin });
    mac.world.now = Date.now();
    this.beat = setInterval(() => {
      while (mac.world.now + 500 <= Date.now()) mac.wait(0.5);
    }, 100);
  }

  /** Start the launcher (again); or leave it stopped. */
  async launcher(runs = true): Promise<void> {
    this.listening?.close();
    this.c.wire.program = undefined;
    if (!runs) return;
    this.c.restart('launcher');
    this.listening = await listen({ path: this.socket, owner: process.getuid!(), readPeer, handle: r => this.c.wire.program!.handle(r) });
  }
  /** Start the verifier (again). Without a browser the time goes by only while it has nothing to do, a hundred times as fast. */
  async verifier(): Promise<void> {
    await this.stop?.();
    const { c } = this, end = new AbortController();
    c.restart('verifier');
    const done = fetchCommands({
      verifier: c.v.verifier, server: this.server.upload, token: this.server.commands!.token, log: l => void this.log.push(l),
      pause: this.browser ? undefined : async ms => {
        await new Promise(resolve => setTimeout(resolve, ms / 100));
        if (this.stands()) return;
        if (c.wire.program) await c.mac.pass(ms / 1000);
        else c.mac.world.now += ms;
      },
    }, end.signal);
    this.stop = () => (end.abort(), done);
  }

  /** The start record of the task is merged. */
  async merged(): Promise<void> {
    this.main.stages[0].records = [{ path: RECORD.record, kind: 'start', task: TASK }];
    await this.agent.stores('claim.confirm', TASK, { claim: 'start', ...RECORD, commit: this.main.commit }, 'reconciler');
  }
}
