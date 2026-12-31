// The whole way of a command (koine/0.4/A02/T01): from the page's request at the atlas server to a session and back to the server's list.
// Real are: the server and its ledger (a temporary PostgreSQL), the ledger agent with its guards and the plan's functions, the verifier
// with its loop and its files, the launcher, and the HTTP requests and the two sockets between them, each with its check of who is
// at the other end. Not real are the Mac and the Claude Codes on it (launcher/tests/world.ts), koine's main (a plan that the case
// writes), the passkey, and the time: it goes by only while the verifier has nothing to do, a hundred times as fast.
// "Case n" is a row of progress/data/koine-0.4/a02-t01-cases.tsv.

import { appendFileSync, chmodSync, readFileSync, writeFileSync } from 'node:fs';
import type net from 'node:net';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FRESH_MS } from '../../launcher/protocol.ts';
import { removeDirs as removeMac } from '../../launcher/tests/world.ts';
import { httpServer } from '../../ledger/agent/server.ts';
import { listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { type LocalServer, startLedgerServer, stopProcess } from '../../ledger/local-server.ts';
import { type PlanAt, tasksNow, viewOn } from '../../ledger/plan.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify } from '../../shared/command/digest.ts';
import { spec } from '../../tests/ledger/agent-fixture.ts';
import { LauncherSocket } from '../launcher.ts';
import { fetchCommands } from '../loop.ts';
import type { Report } from '../verifier.ts';
import { AgentRig } from './agent.ts';
import { BASIS, Chain, TASK } from './chain.ts';
import { removeDirs, tempDir } from './rig.ts';

const LIMIT = { timeout: 20_000, interval: 10 };
const SPEC = fileURLToPath(new URL('../../tests/fixtures/ledger/spec.json', import.meta.url));
const TABLE = tableSpecOf(readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8'), 'm'.repeat(40));
const readPeer = loadPeercred(PEERCRED_PATH);
const RECORD = { record: 'progress/history/koine/2027-01-15-x.md', values: {} }, CREW = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
const OPEN = { action: 'open-batch', batch: 1, ...CREW, basis: BASIS };

const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0).reverse()) await end();
  removeDirs();
  removeMac();
});

class Whole {
  readonly c = new Chain();
  /** Koine's main, as the agent has read it. */
  readonly main: PlanAt = {
    commit: BASIS.commit, current: new Map([['koine', '0.4']]),
    stages: [{ project: 'koine', stage: '0.4', tasks: [{ id: TASK, queue: 1, deps: [], criteria: ['D1', 'D2'] }], records: [] }],
  };
  server!: LocalServer;
  agent!: AgentRig;
  readonly log: string[] = [];
  /** Whether the time of the Mac stands still, whatever the verifier waits for. */
  stands = (): boolean => false;
  private listening?: net.Server;
  private stop?: () => Promise<void>;
  private readonly socket: string;

  constructor() {
    const dir = tempDir();
    chmodSync(dir, 0o750);
    this.socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0];
  }

  async start(): Promise<this> {
    const { c, main } = this;
    this.server = await startLedgerServer({ dir: tempDir(), spec: SPEC, quiet: true, commands: true });
    ends.push(() => stopProcess(this.server.child));
    this.agent = new AgentRig(httpServer(this.server.upload, this.server.ledgerToken));
    this.agent.main = {
      plan: (state, events) => viewOn(spec, main, state, events), reread: async () => undefined, mainHas: async x => x === main.commit,
      tasksNow: (state, events, tasks) => tasksNow(spec, TABLE, main, state, events, tasks),
    };
    await this.agent.start();
    ends.push(() => this.agent.close());
    c.v.real = this.agent.ledger();
    c.v.launcher = new LauncherSocket(this.socket, { readPeer, log: l => void this.log.push(l) });
    await this.launcher();
    ends.push(() => this.listening?.close());
    await this.verifier();
    ends.push(() => this.stop?.());
    await vi.waitFor(async () => expect(await this.site()).toMatchObject({ open: true }), LIMIT);
    return this;
  }

  /** Start the launcher (again); or leave it stopped. */
  async launcher(runs = true): Promise<void> {
    this.listening?.close();
    this.c.wire.program = undefined;
    if (!runs) return;
    this.c.restart('launcher');
    this.listening = await listen({ path: this.socket, owner: process.getuid!(), readPeer, handle: r => this.c.wire.program!.handle(r) });
  }
  /**
   * The launcher reads the next command that it is given, and does not come to it until it wakes: the verifier waits 20 seconds of its own,
   * and asks again after that. `given`: how many it was given; `answer`: what it says of the first then.
   */
  hangs(): { given: number; wake: () => void; answer?: unknown } {
    const program = this.c.wire.program!, handle = program.handle.bind(program);
    let wake!: () => void;
    const awake = new Promise<void>(r => (wake = r)), hung: ReturnType<Whole['hangs']> = { given: 0, wake };
    program.handle = async r => {
      if ((r as { op: string }).op !== 'do' || hung.given++ > 0) return handle(r);
      await awake;
      return (hung.answer = await handle(r)) as never;
    };
    return hung;
  }
  /** Start the verifier (again). */
  async verifier(): Promise<void> {
    await this.stop?.();
    const { c } = this, end = new AbortController();
    c.restart('verifier');
    const done = fetchCommands({
      verifier: c.v.verifier, server: this.server.upload, token: this.server.commands!.token, log: l => void this.log.push(l),
      pause: async ms => {
        await new Promise(resolve => setTimeout(resolve, ms / 100));
        if (this.stands()) return;
        if (c.wire.program) c.mac.wait(ms / 1000);
        else c.mac.world.now += ms;
      },
    }, end.signal);
    this.stop = () => (end.abort(), done);
  }

  private async page(method: string, url: string, body?: unknown): Promise<any> {
    const res = await fetch(this.server.pages + url, { method, headers: { 'X-authentik-username': 'test', origin: this.server.commands!.origin, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    expect(res.status, url).toBeLessThan(300);
    return res.json();
  }
  site = (): Promise<{ open: boolean; commands: Report[] }> => this.page('GET', '/api/commands');
  live = async (): Promise<any> => ((await this.page('GET', '/api/live')) as { topics: Record<string, unknown> }).topics.launcher;

  /** Sign a command and send it as the page does. */
  async sign(kind: string, more: Parameters<Chain['command']>[1] = {}): Promise<{ command: Command; number: string; again(): Promise<unknown> }> {
    const { command, brief } = await this.c.command(kind, more), { brief: _, ...d } = await this.c.v.delivery(command);
    const again = () => this.page('POST', '/api/commands', { ...d, ...(brief === undefined ? {} : { brief }) });
    await again();
    return { command, number: (await identify(command)).number, again };
  }
  async withdraw(command: Command): Promise<string> {
    const w = await this.c.v.withdrawal(command, { at: new Date(this.c.mac.world.now).toISOString().replace(/\.\d+/, '') });
    await this.page('POST', '/api/commands', await this.c.v.delivery(w));
    return (await identify(w)).number;
  }

  /** What the site's list says of a command. */
  async says(number: string): Promise<string> {
    const r = (await this.site()).commands.find(x => x.number === number);
    return [r?.status === 'accepted' && r.stage ? undefined : r?.status, r?.reason, r?.stage?.at, r?.stage?.reason, r?.stage?.detail].filter(Boolean).join(' ');
  }
  until = (number: string, what: string) => vi.waitFor(async () => expect(await this.says(number)).toBe(what), LIMIT);
  /** Let the time of the Mac go on. */
  async pass(seconds: number): Promise<void> {
    const { world } = this.c.mac, then = world.now + seconds * 1000;
    await vi.waitFor(() => expect(world.now).toBeGreaterThanOrEqual(then), LIMIT);
  }

  /** The start record of the task is merged. */
  async merged(): Promise<void> {
    this.main.stages[0].records = [{ path: RECORD.record, kind: 'start', task: TASK }];
    await this.agent.stores('claim.confirm', TASK, { claim: 'start', ...RECORD, commit: BASIS.commit }, 'reconciler');
  }
  /** The task is started, in a session that is at rest. */
  async started(): Promise<this> {
    const d = await this.sign('dispatch');
    await this.until(d.number, 'delivered');
    await this.merged();
    this.c.mac.world.last.finish('做了');
    await this.until(d.number, 'done');
    return this;
  }
  got = (number: string): number => this.c.got({ number });
}
const whole = () => new Whole().start();

describe('from the page to a session and back', () => {
  it('a dispatch, then a batch: each is said once, the site shows how far it is, and both are done when the ledger says so (case 41)', async () => {
    const w = await whole(), d = await w.sign('dispatch');
    await w.until(d.number, 'delivered');
    const claude = w.c.mac.world.last;
    expect(claude.got[0].text).toContain(`${TASK}：开工`);
    expect(await w.live()).toMatchObject({ answers: true, sessions: [{ session: claude.name, task: TASK, account: 1, status: 'busy' }], paused: [] });
    // Before the session says a word the start is there, by a record that cites the dispatch.
    await w.merged();
    await w.until(d.number, 'done');
    claude.finish('做了');

    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'delivered');
    expect(await w.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], ...CREW, command: a.number })).toMatchObject({ ok: true });
    await w.until(a.number, 'handed done');
    claude.finish('做了');
    expect([w.got(d.number), w.got(a.number)]).toEqual([1, 1]);
    // Nothing of a brief, of a path or of an account's name is where it does not belong.
    const said = [...w.log, ...w.c.v.log, JSON.stringify(await w.live())].join('\n');
    for (const secret of ['开工', 'projects', w.c.mac.config.accounts['1'], w.c.mac.config.state]) expect(said).not.toContain(secret);
  });

  it('case 10: a fixed file that is not as packaged: the site has its name, and the launcher is heard all the same', async () => {
    const w = await whole(), { mac } = w.c;
    for (const file of ['channel.mjs', 'mcp.json', 'prompt.md', 'prompt-ultracode.md']) {
      const at = path.join(mac.lib, file), as = readFileSync(at, 'utf8');
      appendFileSync(at, ' ');
      const d = await w.sign('dispatch');
      await w.until(d.number, `not-done not-opened ${file}`);
      writeFileSync(at, as);
      expect([await w.live(), mac.world.running()]).toMatchObject([{ answers: true }, []]);
    }
    await w.started();
    const s = await w.sign('stop');
    await w.until(s.number, 'done');
    expect(w.log.filter(l => /launcher/.test(l))).toEqual([]);
  });

  it('more sessions than the site takes, and one that runs with what it does not take: it still has the launcher, and how far each command is', async () => {
    const w = await (await whole()).started(), { launcher, world } = w.c.mac, [open] = launcher.roster.sessions, { run: _, ...stopped } = open;
    launcher.roster.sessions.unshift(...Array.from({ length: 51 }, (_, i) => ({ ...stopped, id: `${String(i).padStart(8, '0')}-0000-4000-8000-000000000000`, task: 'koine/0.4/A01/T00' })));
    writeFileSync(world.last.env('ATLAS_STATUS')!, JSON.stringify({ model: { id: 'Sample 5.5' }, effort: { level: 'low' }, version: world.version }));
    // It is told with what else there is to tell, and else within 25 seconds: before that is said the launcher has read it.
    await w.pass(11);
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'delivered');
    await vi.waitFor(async () => expect((await w.live()).sessions[0]).toMatchObject({ session: open.id.slice(0, 8), actual: { model: null, effort: 'low' } }), LIMIT);
    expect((await w.live()).sessions).toHaveLength(50);
    expect(w.log.filter(l => /launcher/.test(l))).toEqual([]);
  });

  it('case 15: what was signed for has changed while it waited: a batch is open, the task is stopped, or a decision holds it up that names no task and is only named by the task\'s wait', async () => {
    const changes: Record<string, (w: Whole) => Promise<unknown>> = {
      'a batch': w => w.agent.stores('batch.open', TASK, { batch: 1, criteria: ['D1'] }),
      'a stop': w => w.agent.stores('task.stop', TASK, { rule: 1, record: RECORD.record, until: '样例' }),
      'a decision': async w => {
        await w.agent.asks({ decision: 'OD-D990' });
        await w.agent.stores('wait.set', TASK, { reason: 'owner-decision', criteria: [], on: 'OD-D990', until: '样例' });
      },
    };
    for (const [what, change] of Object.entries(changes)) {
      const w = await (await whole()).started(), claude = w.c.mac.world.last;
      claude.set('busy');
      const a = await w.sign('advance', { body: OPEN });
      await w.until(a.number, 'queued busy');
      await change(w);
      claude.finish();
      await w.until(a.number, 'not-done premise');
      if (what === 'a decision') {
        // It holds again, and that one is still over.
        await w.agent.stores('decision.answer', 'OD-D990', { answer: '页面', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) }, 'transcribed');
        await w.pass(40);
      }
      expect([await w.says(a.number), w.got(a.number)], what).toEqual(['not-done premise', 0]);
    }
  });

  it('case 17: sent twice, and again after the verifier and the launcher have started anew: once', async () => {
    const w = await (await whole()).started(), a = await w.sign('advance', { body: OPEN });
    await a.again();
    await w.until(a.number, 'delivered');
    await w.verifier();
    await a.again();
    await w.launcher();
    await a.again();
    await w.pass(20);
    expect([await w.says(a.number), w.got(a.number), w.c.mac.world.running().length]).toEqual(['delivered', 1, 1]);
  });

  it('case 20: the launcher hangs with a command, which is taken back meanwhile, and another is signed: only that is done', async () => {
    const w = await (await whole()).started(), hung = w.hangs(), { verifier } = w.c.v, { taken } = verifier;
    // The withdrawal gets to the verifier in real time, and here ten seconds are a tenth of one: on a slow machine the command would be handed
    // over anew before that (the next case). So no time goes by until both of them are there.
    w.stands = () => verifier.taken < taken + 2;
    const a = await w.sign('advance', { body: OPEN });
    await vi.waitFor(() => expect(hung.given).toBe(1), LIMIT);
    const back = await w.withdraw(a.command);
    await vi.waitFor(async () => expect(await w.says(a.number)).toBe('withdrawn'), { timeout: 40_000, interval: 50 });
    const b = await w.sign('advance', { body: OPEN });
    hung.wake();
    await w.until(b.number, 'delivered');
    expect([hung.given, hung.answer, await w.says(back), w.got(a.number), w.got(b.number)]).toEqual([2, { ok: false, code: 'late' }, 'accepted', 0, 1]);
  });

  it('case 20: the withdrawal gets to the verifier only after the command was handed over anew: that is done once, the withdrawal is refused as late, and another is taken once it is over', async () => {
    const w = await (await whole()).started(), hung = w.hangs(), ask = fetch;
    vi.stubGlobal('fetch', async (url: URL | string, o: RequestInit) => {
      const res = await ask(url, o);
      const isLate = String(url).endsWith('/next') && (await res.clone().text()).includes('withdraw');
      while (isLate && hung.given < 2) await sleep(5, undefined, { signal: o.signal! });
      return res;
    });
    ends.push(() => vi.unstubAllGlobals());
    const a = await w.sign('advance', { body: OPEN });
    await vi.waitFor(() => expect(hung.given).toBe(1), LIMIT);
    const back = await w.withdraw(a.command);
    await vi.waitFor(async () => expect(await w.says(a.number)).toBe('delivered'), { timeout: 40_000, interval: 50 });
    await w.until(back, 'refused already-started');
    // No other is taken while it is not over; and the launcher, awake, says of what it was given first that it has it.
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'refused in-hand');
    hung.wake();
    await vi.waitFor(() => expect(hung.answer).toEqual({ ok: true, state: 'delivered' }), LIMIT);
    await w.pass(20);
    w.c.mac.world.last.finish('做了');
    await w.until(a.number, 'done');
    const d = await w.sign('advance', { body: OPEN });
    await w.until(d.number, 'delivered');
    expect([w.got(a.number), w.got(b.number), w.got(d.number), w.c.mac.world.running().length]).toEqual([1, 0, 1, 1]);
  });

  it('case 21: the launcher is killed once it had received a command, and once it was about to send one: the first is done by the next launcher, of the second nobody knows; the task goes on', async () => {
    const w = await (await whole()).started(), { world } = w.c.mac;
    // The journal and the roster are written for `received`; then, to send it, the journal again.
    for (const [left, ends_, times] of [[2, 'delivered', 1], [4, 'unknown', 0]] as const) {
      world.last.set('idle');
      world.fuse = { left, when: 'before' };
      const a = await w.sign('advance', { body: OPEN });
      await vi.waitFor(() => expect(world.fuse!.left).toBeLessThan(0), LIMIT);
      world.fuse = undefined;
      await w.launcher();
      await w.until(a.number, ends_);
      expect(w.got(a.number)).toBe(times);
      if (times) world.last.finish('做了');
      if (times) await w.until(a.number, 'done');
    }
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'delivered');
  });

  it('cases 28 and 33: at work, an advance waits for its own turn, one taken back is not sent, and 先停一下 is said at once', async () => {
    const w = await (await whole()).started(), claude = w.c.mac.world.last;
    claude.set('busy');
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'queued busy');
    const back = await w.withdraw(a.command);
    await w.until(a.number, 'withdrawn');
    await w.until(back, 'accepted');
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'queued busy');
    const p = await w.sign('pause');
    await vi.waitFor(() => expect(w.got(p.number)).toBe(1), LIMIT);
    claude.absorb();
    await w.until(p.number, 'delivered');
    claude.finish('做了');
    await w.until(p.number, 'done');
    await w.until(b.number, 'queued paused');
    expect((await w.live()).paused).toEqual([TASK]);
    const r = await w.sign('resume');
    await w.until(r.number, 'done');
    claude.finish('做了');
    await w.until(b.number, 'delivered');
    expect([w.got(a.number), w.got(b.number), claude.queue]).toEqual([0, 1, []]);
  });

  it('cases 30 and 31: a stop and a restart are done at once, at work and without the ledger; what waited is over, and only what is signed after the stop goes on', async () => {
    const w = await (await whole()).started(), { world } = w.c.mac;
    world.last.set('busy');
    const r = await w.sign('restart');
    await w.until(r.number, 'done');
    world.last.set('busy');
    const a = await w.sign('advance', { body: OPEN });
    await w.until(a.number, 'queued busy');
    w.agent.close();
    const s = await w.sign('stop');
    await w.until(s.number, 'done');
    expect(world.running()).toEqual([]);
    await w.agent.start();
    await w.until(a.number, 'not-done session-stopped');
    await w.pass(1);
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'delivered');
    expect([world.running().length, w.got(a.number), w.got(b.number)]).toEqual([1, 0, 1]);
  });

  it('case 32: signed while the launcher is not there, and it comes after five minutes: none of the four is done, and the advance is', async () => {
    const w = await (await whole()).started();
    await w.launcher(false);
    const four = [await w.sign('stop'), await w.sign('restart'), await w.sign('pause'), await w.sign('resume')], a = await w.sign('advance', { body: OPEN });
    for (const x of [...four, a]) await w.until(x.number, 'queued launcher');
    expect(await w.live()).toMatchObject({ answers: false, since: expect.stringMatching(/Z$/) });
    w.c.mac.world.now += FRESH_MS;
    for (const x of four) await w.until(x.number, 'not-done no-launcher');
    await w.launcher();
    await w.until(a.number, 'delivered');
    expect([w.c.mac.world.terminated, four.map(x => w.got(x.number))]).toEqual([[], [0, 0, 0, 0]]);
  });

  it('case 40: one that came to nothing: taken back, the ledger no longer has it and what the site says stands; not taken back, a batch can still be opened on it; and another is taken', async () => {
    const w = await (await whole()).started();
    // Of a batch that is not the next one.
    const a = await w.sign('advance', { body: { ...OPEN, batch: 2 } });
    await w.until(a.number, 'not-done premise');
    await w.withdraw(a.command);
    await w.until(a.number, 'withdrawn not-done premise');
    // Another is not sent, for the task is stopped meanwhile; it goes on, and a session opens the batch on that one.
    w.c.mac.world.last.set('busy');
    const b = await w.sign('advance', { body: OPEN });
    await w.until(b.number, 'queued busy');
    await w.agent.stores('task.stop', TASK, { rule: 1, record: RECORD.record, until: '样例' });
    await w.until(b.number, 'not-done premise');
    await w.agent.stores('task.resume', TASK, { basis: '样例' });
    const d = await w.sign('advance', { body: OPEN });
    await w.until(d.number, 'queued busy');
    const opens = (command: string) => w.agent.session('batch.open', TASK, { batch: 1, criteria: ['D1'], ...CREW, command });
    expect(await opens(a.number)).toMatchObject({ ok: false, outcomes: [{ code: 'command-withdrawn' }] });
    expect(await opens(b.number)).toMatchObject({ ok: true });
    await w.until(b.number, 'handed not-done premise');
    expect([w.got(a.number), w.got(b.number)]).toEqual([0, 0]);
  });
});
