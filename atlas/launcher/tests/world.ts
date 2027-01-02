// A Mac for the launcher's tests, with no process and no terminal in it: each Claude Code is an object that writes the files that the
// real one writes, and the test says what it does next. Everything the launcher does to it is an effect, and it can be made to
// stop at any of them, before or after. The clock is the test's.

import { appendFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { writeWhole } from '../../ledger/agent/store.ts';
import type { Ask } from '../../shared/ask.ts';
import { type Command, COMMAND_FORMAT, commandText } from '../../shared/command/command.ts';
import { briefDigest, identify } from '../../shared/command/digest.ts';
import { App, type AppCalls } from '../app.ts';
import { DIALOGS_OF } from '../claude.ts';
import { type Config, LIMITS } from '../config.ts';
import { writeFixed, versionOf } from '../files.ts';
import type { Host } from '../host.ts';
import { Launcher } from '../launcher.ts';
import type { Channel } from '../link.ts';
import type { Became, DoAnswer, SyncAnswer, TaskFact, Written } from '../protocol.ts';
import type { Call, ChannelState, Draft, Heard, Message, Result, Told, Wrote } from '../wire.ts';
import type { FakeApp } from './fake-app.ts';

export const TASK = 'koine/0.4/A02/T01', BRIEF = '所签的任务：开工\n第二行\n';
export const START = Date.parse('2027-01-15T08:30:00Z');
/** `2027-01-15T08:30:12Z`, so many seconds after the start. */
export const at = (seconds: number): string => new Date(START + seconds * 1000).toISOString().replace('.000', '');

const dirs: string[] = [];
export function tempDir(): string {
  const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'l')));
  dirs.push(d);
  return d;
}
export const removeDirs = () => dirs.splice(0).forEach(d => rmSync(d, { recursive: true, force: true }));

const RULE = '─'.repeat(200);
/** The screens of 2.1.358, but for the names in them. */
export const SCREENS = {
  channels: `${RULE}\n  WARNING: Loading development channels\n  --dangerously-load-development-channels is for local channel development only. Do not use this option to run channels you have downloaded off the internet.\n  Please use --channels to run a list of approved channels.\n  Channels: server:atlas\n  ❯ 1. I am using this for local development\n    2. Exit\n  enter to confirm · esc to cancel\n\n\n`,
  autocompact: `▎ server:atlas · no MCP server configured with that name\n${RULE}\n  Autocompact now defaults to 400k tokens\n  Auto will now compact near 400k tokens instead of 1M.\n  ❯ Apply (all models)\n    Apply (Sample 5.5 only)\n    Keep 1M\n  enter to confirm · esc to close\n`,
  imports: `${RULE}\n  Allow external CLAUDE.md file imports?\n  External imports:\n    /sample/AGENTS.md\n  ❯ No, disable external imports\n    Yes, allow external imports\n  enter to confirm · esc to disable\n`,
  chrome: `${RULE}\n  Claude in Chrome extension detected\n  ❯ No, keep browser tools off\n    Yes, use my browser\n  enter to confirm · esc to keep browser tools off\n`,
  resume: `${RULE}\n  This session is long and has not been used for a while\n  ❯ 1. Resume from summary\n    2. Resume full session as-is\n  enter to confirm · esc to cancel\n`,
  prompt: (footer = '○ medium · /effort') => `▎ server:atlas · no MCP server configured with that name\n${' '.repeat(150)}${footer}\n${RULE.slice(20)} Koine 0.4 A02/T01 ─\n❯ \n${RULE}\n  ⏵⏵ auto mode on (shift+tab to cycle)\n`,
};

/** The launcher was stopped here. */
export class Stopped extends Error {}

/** One Claude Code. */
export class Claude {
  alive = true;
  status: 'idle' | 'shell' | 'busy' | 'waiting' | undefined;
  since = 0;
  screens: string[] = [];
  state?: ChannelState;
  /** What waits to come in, and since when. */
  readonly queue: { m: Message; at: number }[] = [];
  /** No turn is going on, and its file says busy for an agent in the background. */
  private isFree = false;
  /** Whether it writes down that a turn has ended, as 2.1.358 does. */
  marks = true;
  readonly got: Message[] = [];
  readonly keys: string[] = [];
  /** What it was told of each reply, in order: that it is taken (''), why not, or that nobody was there to take it. */
  readonly told: string[] = [];
  /** The same of each call, by its id; whose the session is, as it was told; and the events that it was given to write. */
  readonly heard: Record<string, Told[]> = {};
  task?: string;
  /** The stage that it leads, as it was told. */
  stage?: string;
  readonly drafts: (Draft & { waits?: true })[] = [];
  ignores: 'nothing' | 'term' | 'everything' = 'nothing';
  readonly id: string;
  constructor(readonly world: World, readonly pid: number, readonly start: string, readonly name: string, readonly argv: string[], readonly resumed: boolean) {
    this.id = argv[argv.indexOf(resumed ? '--resume' : '--session-id') + 1];
  }

  env = (name: string): string | undefined => this.argv.find(a => a.startsWith(`${name}=`))?.slice(name.length + 1);
  get account(): string {
    return this.env('CLAUDE_CONFIG_DIR')!;
  }
  after = (flag: string): string => this.argv[this.argv.indexOf(flag) + 1];

  /** Its file, as it changes its status. */
  set(status: Claude['status'], id = this.id): void {
    this.status = status;
    this.isFree = false;
    this.since = this.world.now;
    writeFileSync(path.join(this.account, 'sessions', `${this.pid}.json`), JSON.stringify({ pid: this.pid, sessionId: id, name: this.after('-n'), startedAt: Number(this.start) * 1000, status, statusUpdatedAt: this.since, version: this.world.version }));
  }
  /** It has come up: the prompt is there, its channel server too, it has read the tools, and its record has begun, as with Remote Control it does. */
  ready(): void {
    this.record({ type: 'mode', mode: 'normal', sessionId: this.id });
    this.screens = [SCREENS.prompt()];
    this.state = { version: versionOf(this.world.channel), listed: true, results: {}, replies: {}, calls: {}, wrote: {} };
    writeFileSync(this.env('ATLAS_CHANNEL')!, '');
    this.line();
    this.set('idle');
  }
  /** What it gives the command of its status line now, and `more`; or the `text` of it. */
  line(more: object = {}, text = JSON.stringify({ model: { id: this.after('--model') }, effort: { level: this.after('--effort') }, version: this.world.version, ...more })): void {
    const file = this.env('ATLAS_STATUS')!, now = this.world.now / 1000 + 0.001; // the process was started before that, at some moment of the same millisecond
    writeFileSync(file, text);
    utimesSync(file, now, now);
  }
  /** That so much of its context is used, in percent. */
  uses = (used_percentage: unknown): void => this.line({ context_window: { used_percentage } });
  record(line: object): void {
    appendFileSync(path.join(this.account, 'projects', '-sample', `${this.id}.jsonl`), `${JSON.stringify(line)}\n`);
  }
  private tag = (m: Message) => `<channel source="atlas" kind="${m.kind}" number="${m.number}" seq="${m.seq}"${m.from === undefined ? '' : ` from="${m.from}" session="${m.session}"`}>\n${m.text}\n</channel>`;

  take(m: Message): void {
    this.got.push(m);
    // Its channel server keeps of what was reported before only that it is done.
    const { [m.number]: was, ...results } = this.state?.results ?? {};
    if (was !== undefined && was !== '做了') this.state = { ...this.state!, results };
    if (this.status === 'idle' || this.status === 'shell' || this.isFree) this.turn(m);
    else this.queue.push({ m, at: this.world.now });
  }
  private turn(m: Message): void {
    this.world.now += 5;
    this.words(this.tag(m), { kind: 'channel', server: 'atlas' });
    this.answers();
    this.world.now += 5;
    this.set('busy');
  }
  /** What its record has of words that come to it, and of what it says to them: with both a turn has begun. */
  words(content: string, origin: object = { kind: 'human' }): void {
    this.record({ type: 'user', isSidechain: false, message: { role: 'user', content }, origin, timestamp: new Date(this.world.now).toISOString() });
  }
  answers(more: object = {}): void {
    this.record({ type: 'assistant', isSidechain: false, message: { role: 'assistant', content: [{ type: 'text', text: '样例' }] }, timestamp: new Date(this.world.now).toISOString(), ...more });
  }
  /** While it is at work, what waits comes into its turn. The time that Claude Code writes with it is that from which it has waited. */
  absorb(): void {
    for (const { m, at } of this.queue.splice(0)) {
      this.record({ type: 'attachment', attachment: { type: 'queued_command', prompt: this.tag(m), origin: { kind: 'channel', server: 'atlas' } }, timestamp: new Date(at).toISOString() });
    }
  }
  /** It reports what came of a command: the first time that it does so counts. */
  reports(result: Result, number = this.got.at(-1)!.number): void {
    this.state = { ...this.state!, results: { [number]: result, ...this.state!.results } };
  }
  /** Its turn is over, and it has reported before, or not; what waits is its next turn. */
  finish(result?: Result, number?: string): void {
    if (result) this.reports(result, number);
    this.world.now += 5;
    this.ends();
    this.set('idle');
    this.goOn();
  }
  /** The same, with an agent in the background, for which its file says that it is busy still. */
  yields(): void {
    this.world.now += 5;
    this.ends({ pendingBackgroundAgentCount: 1 });
    this.set('busy');
    this.isFree = true;
    this.goOn();
  }
  private ends(more: object = {}): void {
    if (this.marks) this.record({ type: 'system', subtype: 'turn_duration', isSidechain: false, durationMs: 5, messageCount: 2, ...more, isMeta: false, timestamp: new Date(this.world.now).toISOString() });
  }
  private goOn(): void {
    const next = this.queue.shift();
    if (next) this.turn(next.m);
  }
  /** It answers a message, and waits to be told what became of that. */
  reply(text: string, number = this.got.at(-1)?.number): void {
    this.state = { ...this.state!, replies: { ...this.state!.replies, [number!]: text } };
  }
  /** What its channel server tells it of a reply; of those that it waits for, when the launcher goes. */
  hears(number: string, why: Heard['why'] | 'nobody'): void {
    const { [number]: text, ...replies } = this.state?.replies ?? {};
    if (text === undefined) return;
    this.state = { ...this.state!, replies };
    this.told.push(why ?? '');
  }
  /** It sends a notice, says that it has read one, or an answer, or asks the owner, and waits to be told what came of that; the id of the call. */
  notify = (to: string, text: string, more: object = {}): string => this.call({ tool: 'notify', to, text, ...more });
  ack = (number: string): string => this.call({ tool: 'ack', number });
  ask = (...questions: Ask[]): string => this.call({ tool: 'ask', questions });
  /** All that it has asked. */
  readonly calls: Call[] = [];
  private call(c: Call): string {
    const id = `${this.pid} ${this.calls.push(c)}`;
    this.state = { ...this.state!, calls: { ...this.state!.calls, [id]: c } };
    return id;
  }
  /** What its channel server is told of a call, whose it is, or what to write into the ledger. */
  tell(m: Parameters<Channel['tell']>[0]): void {
    if (m.op === 'task') this.task = m.task;
    if (m.op === 'leads') this.stage = m.stage;
    if (m.op === 'anew') {
      const { [m.number]: _, ...results } = this.state?.results ?? {};
      this.state = { ...this.state!, results };
    }
    if (m.op === 'write' && this.task === undefined) throw new Error('an event before it was told whose it is');
    if (m.op === 'write') this.drafts.push({ ...m.draft, ...(m.waits && { waits: m.waits }) });
    if (m.op !== 'told' || !(m.call in (this.state?.calls ?? {}))) return;
    (this.heard[m.call] ??= []).push(m);
    if (m.is === 'taken') return;
    const { [m.call]: _, ...calls } = this.state!.calls!;
    this.state = { ...this.state!, calls };
  }
  /** What its channel server says of an event that it was given to write, the last one if none is named. */
  writes(written: Written, { id = this.drafts.at(-1)!.id, ...more }: Partial<Wrote> & { id?: string } = {}): void {
    this.state = { ...this.state!, wrote: { ...this.state!.wrote, [id]: { written, rejected: [], ...more } } };
  }
  /** What it says of an event that the session reported with `stage`, and since when. */
  reported(draft: Draft, written: Written, more: Partial<Wrote> = {}): void {
    this.writes(written, { id: draft.id, draft, at: this.state!.wrote?.[draft.id]?.at ?? this.world.now, ...more });
  }
  die(): void {
    this.alive = false;
  }
}

export class World implements Host {
  now = START;
  /** How far the launcher's clock on the wall has been put forward. */
  ahead = 0;
  version = DIALOGS_OF;
  channel = 'the channel server\n';
  readonly claudes: Claude[] = [];
  readonly terminated: number[] = [];
  /** Processes that are not the launcher's: their start by their pid. */
  readonly others = new Map<number, string>();
  /** Of the last of them: no two have the same, for the file of one that has ended may be there still. */
  pid = 899;
  /** What a new Claude Code does first. */
  boots: (c: Claude) => void = c => c.ready();
  tmux = true;
  /** What the system says of the memory, in MB; undefined: it cannot be read. */
  swap: number | undefined = 0;
  programs: Record<string, number> | undefined = { node: 700 };
  /** Stop the launcher at this effect: `before` it, or `after`. */
  fuse?: { left: number; when: 'before' | 'after' };

  effect<T>(what: () => T): T {
    const left = this.fuse ? this.fuse.left-- : 1;
    if (left < 0 || (left === 0 && this.fuse!.when === 'before')) throw new Stopped();
    const r = what();
    if (left === 0) throw new Stopped();
    return r;
  }

  private at = (name: string) => this.claudes.find(c => c.name === name && c.alive);
  running = (): Claude[] => this.claudes.filter(c => c.alive);
  get last(): Claude {
    return this.claudes.at(-1)!;
  }

  open(name: string, _cwd: string, argv: string[]): number {
    return this.effect(() => {
      if (!this.tmux || this.at(name)) throw new Error('duplicate session');
      const c = new Claude(this, 4000 + this.claudes.length, `${Math.floor(this.now / 1000)}.${String(this.claudes.length).padStart(6, '0')}`, name, argv, argv.includes('--resume'));
      this.claudes.push(c);
      this.boots(c);
      return c.pid;
    });
  }
  pane = (name: string) => this.at(name)?.pid;
  screen = (name: string) => this.at(name)?.screens[0] ?? '';
  press(name: string, key: 'Enter' | 'Escape'): void {
    this.effect(() => {
      const c = this.at(name)!;
      c.keys.push(key);
      if (c.screens.length > 1) c.screens.shift();
      if (c.screens.length === 1 && !c.state) c.ready();
    });
  }
  close(name: string): void {
    this.effect(() => {
      const c = this.at(name);
      if (c && c.ignores !== 'everything') c.die();
    });
  }
  start = (pid: number) => this.claudes.find(c => c.pid === pid && c.alive)?.start ?? this.others.get(pid);
  parent = () => undefined;
  swapped(): number {
    if (this.swap === undefined) throw new Error('not to be read');
    return this.swap * 2 ** 20;
  }
  footprints(): { name: string; bytes: number }[] {
    if (!this.programs) throw new Error('not to be read');
    return Object.entries(this.programs).map(([name, mb]) => ({ name, bytes: mb * 2 ** 20 }));
  }
  terminate(pid: number): void {
    this.effect(() => {
      this.terminated.push(pid);
      const c = this.claudes.find(x => x.pid === pid)!;
      if (c.ignores === 'nothing') c.die();
    });
  }
  connect(pid: number): Channel {
    const c = this.claudes.find(x => x.pid === pid)!, world = this;
    return {
      get state() {
        return c.alive ? c.state : undefined;
      },
      get closed() {
        return !c.alive;
      },
      send: m => world.effect(() => c.take(m)),
      heard: (number, why) => world.effect(() => c.hears(number, why)),
      tell: m => world.effect(() => c.tell(m)),
      close: () => Object.keys(c.state?.replies ?? {}).forEach(n => c.hears(n, 'nobody')),
    };
  }
}

/** Of all commands, so that no two are the same. */
let nonces = 0;

export class Rig {
  readonly world = new World();
  readonly config: Config;
  readonly lib = tempDir();
  readonly log: string[] = [];
  launcher!: Launcher;
  /** The Antigravity App, where there is one, and how this launcher asks it. */
  readonly app?: FakeApp;
  private asks?: App;

  constructor(over: Partial<Config> = {}, app?: FakeApp) {
    this.app = app;
    const home = tempDir(), accounts: Record<string, string> = {};
    for (const n of ['1', '2']) {
      accounts[n] = path.join(home, n);
      for (const d of ['sessions', 'projects/-sample']) mkdirSync(path.join(accounts[n], d), { recursive: true });
    }
    this.config = {
      label: 'sample.launcher', state: tempDir(), socket: '/sample/launcher.sock', verifier: 499, claude: '/sample/claude', tmux: '/sample/tmux', accounts, seats: { total: 6, account: 3, closed: [] }, workspaces: { shared: home },
      models: ['sample-5-5', 'sample-6'], efforts: ['low', 'medium'], defaults: { model: 'sample-5-5', effort: 'medium', ultracode: false }, notices: LIMITS, ...(app && { antigravity: app.config }), ...over,
    };
    writeFixed(this.installed);
    this.start();
  }

  get installed() {
    return { lib: this.lib, node: '/sample/node', label: this.config.label, channel: this.world.channel, writer: 'the writer\n' };
  }

  /** Start the launcher (again, as a new process would: from its files alone). */
  start(): Launcher {
    const { world } = this;
    this.launcher?.close();
    this.launcher = new Launcher({
      config: this.config, app: this.ask(), installed: this.installed, host: world, connect: (_, pid) => world.connect(pid), log: l => void this.log.push(l), now: () => world.now + world.ahead, clock: () => world.now,
      append: (fd, text) => world.effect(() => appendFileSync(fd, text)), write: (file, text) => world.effect(() => (this.app ? writeFileSync : writeWhole)(file, text)), // the App's cases are many, and none is about the disk
    });
    return this.launcher;
  }

  /** Each call to the App is an effect, as what is done to the Mac is. */
  private ask(): AppCalls | undefined {
    const { app, world, config } = this;
    // What the last launcher still waited for ended with it.
    for (const res of app?.hangs ?? []) res.destroy();
    app?.hangs.clear();
    if (!app || !config.antigravity) return (this.asks = undefined);
    this.asks = new App({ ...config.antigravity, home: app.home, clock: () => world.now, log: l => void this.log.push(l) });
    return new Proxy<AppCalls>(this.asks, { get: (its, name: keyof AppCalls) => (name === 'tick' || name === 'project' ? its[name].bind(its) : (...given: never[]) => world.effect(() => (its[name] as (...x: never[]) => unknown)(...given))) });
  }
  /** Until all is answered that the App does not keep waiting. */
  async settle(): Promise<void> {
    const open = (this.asks as unknown as { open: Set<unknown> } | undefined)?.open;
    for (let i = 0; open && open.size !== this.app!.hangs.size; i++) {
      if (i > 20_000) throw new Error('the App does not answer');
      await new Promise(resolve => setImmediate(resolve));
    }
  }
  /** As `wait`, with the App's answers in between. */
  async pass(seconds: number): Promise<void> {
    await this.settle();
    for (let i = 0; i < seconds * 2; i++) {
      this.wait(0.5);
      await this.settle();
    }
  }
  /** A session of this name that the launcher did not open, in an account; `over`, what its file has otherwise. Its pid. */
  foreign(account: number, name: string, over: object = {}): number {
    const { world } = this, pid = ++world.pid, started = Math.floor(world.now / 1000);
    world.others.set(pid, `${started}.000000`);
    writeFileSync(this.fileOf(account, pid), JSON.stringify({ pid, sessionId: `of ${pid}`, name, startedAt: started * 1000 + 700, status: 'idle', statusUpdatedAt: world.now, version: world.version, ...over }));
    return pid;
  }
  fileOf = (account: number, pid: number): string => path.join(this.config.accounts[account], 'sessions', `${pid}.json`);

  /** Let this many seconds go by, half a second at a time. */
  wait(seconds: number): void {
    for (let i = 0; i < seconds * 2; i++) {
      this.world.now += 500;
      this.launcher.tick();
    }
  }

  /** A command signed at this many seconds after the start. */
  async sign(kind: string, seconds: number, over: Partial<Command> & { brief?: string } = {}): Promise<{ text: string; brief?: string; digest: string; number: string }> {
    const nonce = Buffer.alloc(16);
    nonce.writeUInt32BE(++nonces);
    const { brief = BRIEF, ...more } = over, spoken = kind === 'advance' || kind === 'dispatch';
    const command: Command = {
      format: COMMAND_FORMAT, kind, at: at(seconds), nonce: nonce.toString('base64url'), target: { task: TASK },
      body: kind === 'message' ? { text: '你停在哪里？' } : kind === 'dispatch' ? { workspace: 'shared' } : kind === 'advance' ? { action: 'close', basis: { seq: 7, commit: 'a'.repeat(40) } } : {},
      ...(spoken ? { object: await briefDigest(brief) } : {}), ...(kind === 'dispatch' ? { account: 1 } : {}), ...more,
    };
    const { digest, number } = await identify(command);
    return { text: commandText(command), digest, number, ...(spoken ? { brief } : {}) };
  }
  /** Hand a signed command over. */
  give = (c: Awaited<ReturnType<Rig['sign']>>, until = this.world.now + 5000, process: string = this.launcher.process) =>
    this.launcher.handle({ op: 'do', command: c.text, ...(c.brief === undefined ? {} : { brief: c.brief }), until, process }) as Promise<DoAnswer>;
  /** Sign it now, or then, and hand it over. */
  async do(kind: string, over: Parameters<Rig['sign']>[2] & { signed?: number } = {}) {
    const { signed = Math.floor((this.world.now - START) / 1000), ...more } = over;
    const c = await this.sign(kind, signed, { ...(kind === 'message' && { target: { session: this.world.last.name } }), ...more });
    return { ...c, answer: await this.give(c) };
  }
  stop = (over: Parameters<Rig['do']>[1] = {}) => this.do('stop', { target: { session: this.world.last.name }, ...over });
  message = (text: string, over: Parameters<Rig['do']>[1] = {}) => this.do('message', { body: { text }, ...over });
  restart = (over: Parameters<Rig['do']>[1] = {}) => this.do('restart', { target: { session: this.world.last.name }, ...over });

  sync = async (commands: string[] = [], tasks: Record<string, TaskFact> = {}, line?: number, done: string[] = []) =>
    (await this.launcher.handle({ op: 'sync', tasks, done, commands, ...(line === undefined ? {} : { line }) })) as SyncAnswer;
  /** What the launcher has of the sessions' answers, once it is told that the site has these. */
  talk = async (taken: string[] = []) => ((await this.launcher.handle({ op: 'sync', tasks: {}, done: [], commands: [], talk: taken })) as SyncAnswer).talk!;
  /** What the launcher says of a command. */
  async of({ digest }: { digest: string }): Promise<Became | { state: 'none' }> {
    return (await this.sync([digest])).commands[digest];
  }
  /** The one session, as it is reported. */
  async session() {
    const { sessions } = await this.sync();
    if (sessions.length !== 1) throw new Error(`${sessions.length} sessions`);
    return sessions[0];
  }

  /** A session of the task that has done what it was opened for, and is at rest. */
  async opened(): Promise<Claude> {
    await this.do('dispatch');
    this.wait(1);
    this.world.last.finish('做了');
    this.wait(1);
    this.world.now = Math.ceil(this.world.now / 1000) * 1000 + 1000;
    return this.world.last;
  }
}
