// How long a ledger event takes to reach an open page (koine/0.4/A00/T01 D3), on this machine:
//
//   npm run build
//   npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>] [--pages | --stage <sessions> | --ask <sessions>]
//
// 1. The test service (ledger/test-service.ts: the atlas server with a new ledger, the agent, its helper and
//    the export) with --site (default dist/) on the pages port and a bundle on it: --data (a directory as
//    `npm run sync` writes it), else the fixture bundle. The page follows the ledger only once it has a bundle.
// 2. Headless Chromium opens the site behind the login header. An observer in the page notes the time of each
//    change of the seq in the top bar (src/shell/LiveStrip.tsx).
// 3. --count events (default 60) are written one after the other through the agent's socket, as the writing tool
//    writes. The pauses between them come from --seed: up to 4 seconds, and every 10th longer than the 25 seconds the
//    server holds a request for, so that some events follow a wait that ended empty: more of them than p95 leaves out.
// 4. For each event: from just before the client connects to the socket until the bar shows its seq or a later
//    one. Both are read from this machine's clock (Date.now() here and in the page).
// 5. A second page loads from the top; its bar must read as the first one's.
//
// With --pages (koine/0.4/A01/T00 D4) what is timed is the change an event makes on three pages open at the same time:
// the overview and the pages of a project and of its version. The task is one of the bundle without a record, in a stage
// switched to the ledger. It begins with a single record, so that its batch opens while its start is pending
// (ADR-0083 decision 4) and nothing has to be merged but a plan with that task, which the agent's guards read in the
// temporary koine. Each event then is `batch.phase` with the next round of review; an observer in each page notes when
// the task's row says that round or a later one. There is no step 5.
//
// Writes <dir>/live-bench.json (each event's start, end and difference in milliseconds; p50, p95 and max, by nearest
// rank; with --pages for each page) and prints it without the events; exits 1 when an event did not arrive, on any of the
// pages, or the two pages of step 5 differ. --dir must be
// new or empty, and short (it holds the service's sockets: at most 90 bytes). Needs what the test service needs
// (README, Local PostgreSQL; `npm run -s native:build`) and Playwright's Chromium (`npx playwright install chromium`).
//
// With --stage (koine/0.4/A02/T02 D5) what is timed is a session's report of how far its batch is: from just before its `stage` is called until
// the card of its task on an open board says that phase; where a report changes no word there, for the agents of a round are back, until the page's
// bar has the seq of its event. Each of the sessions, three at most (the slots that a stage begins with), has a
// task of its own and a channel server of its own, which are the real ones, with the program that writes each event; what stands for Claude Code and
// for the launcher is this program (`Reporter`). All of them report in the same time, each with pauses of its own: --count reports each, at most what a
// session may have written in an hour, the first of which opens the batch. It exits 1 where a report did not arrive, or p95 is over 10 seconds. `Reporter`, `watch`, `said` and `timesOf` do with
// any ledger agent and any page that has the board: so sessions that are real can be read beside these (the start of each
// of their calls is then the time of its line in the session's own record).
//
// With --ask it is a question of a session's to the owner, until the page 待你决定 has it: ask-bench.ts.
//
// It is a reading of one machine at one time: run it through the heavy-jobs lock, alone. The ledger begins empty, so
// what a page spends on copying a large projection for each answer (cloneProjection in src/data/live.ts) is not in it;
// nor is, with --stage, the reading of koine's own plans, which are many: these have one small page.

import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Browser, Page } from '@playwright/test';
import { ofKoine, putBundle } from '../e2e/koine.ts';
import { writeFixed } from '../launcher/files.ts';
import { AN_HOUR } from '../launcher/ledger.ts';
import { Link } from '../launcher/link.ts';
import type { LedgerOf } from '../launcher/wire.ts';
import type { Core, Task } from '../shared/model.ts';
import { phaseText } from '../src/board/board.ts';
import { PEERCRED_PATH } from './agent/socket.ts';
import { ask, peerReading } from './write/client.ts';

export const ATLAS = fileURLToPath(new URL('..', import.meta.url));
export const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
const SHORT = 4000;
const LONG = 27_000;
/** Milliseconds a page may take to load, the last event to arrive, and the agent to see the plan. */
export const LIMIT = 60_000;

export const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** The pause in milliseconds before each of `n` events, from `seed` (mulberry32). */
export function pauses(seed: number, n: number): number[] {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  return Array.from({ length: n }, (_, i) => (i % 10 === 9 ? LONG : Math.round(random() * SHORT)));
}

export interface Written { seq: number; start: number }
export interface Shown { seq: number; at: number }

/** Each event with the time the page first showed its seq or a later one (null: never), and the difference. */
export function arrivals(written: readonly Written[], shown: readonly Shown[]): (Written & { end: number | null; ms: number | null })[] {
  return written.map(w => {
    const end = shown.find(s => s.seq >= w.seq)?.at ?? null;
    return { ...w, end, ms: end === null ? null : end - w.start };
  });
}

/** The value at rank ⌈p·n⌉ of `ms` in order (nearest rank). */
export function percentile(ms: readonly number[], p: number): number {
  return [...ms].sort((a, b) => a - b)[Math.max(0, Math.ceil(p * ms.length) - 1)];
}

/** What is said of a reading: how many events did not arrive, and the times of the others. */
export function summary(events: readonly { ms: number | null }[]): { missing: number; p50: number; p95: number; max: number } {
  const ms = events.flatMap(e => (e.ms === null ? [] : [e.ms]));
  return { missing: events.length - ms.length, p50: percentile(ms, 0.5), p95: percentile(ms, 0.95), max: percentile(ms, 1) };
}

/** The task --pages writes about: of the first stage switched to the ledger that has one, the first in the queue without a record. */
export function benchTask(core: Pick<Core, 'entities' | 'ledger'>): (Pick<Task, 'id' | 'project'> & { stage: string }) | undefined {
  const tasks = core.entities.filter((e): e is Task => e.kind === 'task');
  for (const { project, stage } of core.ledger?.switched ?? []) {
    const free = tasks.filter(t => t.version === `${project}@${stage}` && t.work !== 'CANCELLED' && t.records.length === 0);
    const [first] = free.sort((a, b) => (a.queue ?? Infinity) - (b.queue ?? Infinity) || a.id.localeCompare(b.id));
    if (first) return { id: first.id, project, stage };
  }
  return undefined;
}

/** A stage plan with these tasks of one milestone, as the agent reads plans (docs/governance/metadata.md). */
const planOf = (tasks: readonly string[], project: string, stage: string) => `# ${project} ${stage} 阶段里程碑

## 里程碑

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| ${path.posix.dirname(tasks[0])} | 时延读数 | ${tasks.length} 个任务 COMPLETE |

## 任务

### ${path.posix.dirname(tasks[0])} 时延读数

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
${tasks.map(t => `| ${t} | 时延读数 | — | D1：读数。 | — | S，≤1 PR |`).join('\n')}

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
${tasks.map((t, i) => `| ${i + 1} | \`${t}\` | 时延读数 |`).join('\n')}

## 取消的任务

无。
`;

export const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=live bench', '-c', 'user.email=live-bench@koine.invalid', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
/** Merge that plan into the temporary koine's main; its commit. */
function mergePlan(origin: string, clone: string, tasks: readonly string[], project: string, stage: string): string {
  git('clone', '-q', origin, clone);
  const file = path.join('plans', `${project}-${stage}.md`);
  mkdirSync(path.join(clone, 'plans'), { recursive: true });
  writeFileSync(path.join(clone, file), planOf(tasks, project, stage));
  git('-C', clone, 'add', file);
  git('-C', clone, 'commit', '-q', '-m', 'live bench: a plan');
  git('-C', clone, 'push', '-q', 'origin', 'HEAD:main');
  return git('-C', clone, 'rev-parse', 'HEAD');
}

/** Upload the bundle in `source` as the pusher does. */
export async function upload(server: string, token: string, source: string, dir: string): Promise<void> {
  const manifest = JSON.parse(readFileSync(path.join(source, 'manifest.json'), 'utf8')) as { fixture?: boolean; files: { file: string }[] };
  // The server refuses a bundle marked as a fixture; this one goes to a server of this run only.
  delete manifest.fixture;
  writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
  const tar = path.join(dir, 'bundle.tgz');
  execFileSync('tar', ['--format=ustar', '-czf', tar, '-C', dir, 'manifest.json', '-C', source, ...manifest.files.map(f => f.file)], {
    env: { ...process.env, COPYFILE_DISABLE: '1' }, // macOS's tar would add a ._ file beside each
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const res = await fetch(`${server}/api/bundle`, { method: 'PUT', headers: { authorization: `Bearer ${token}` }, body: readFileSync(tar), signal: AbortSignal.timeout(LIMIT) });
  if (res.status !== 201) throw new Error(`the server did not take the bundle: ${res.status} ${await res.text()}`);
}

interface Ready { socket: string; server: string; pages: string; origin: string }

/** Start the test service; its line on stdout. */
export function service(args: string[], log: string): { child: ChildProcess; ready: Promise<Ready> } {
  // A process group of its own, so that all of it can be stopped.
  const child = spawn(TSX, ['ledger/test-service.ts', ...args], { cwd: ATLAS, detached: true, stdio: ['ignore', 'pipe', openSync(log, 'a')] });
  const ready = new Promise<Ready>((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`the test service was not ready within 120 s, see ${log}`)), 120_000);
    child.stdout!.setEncoding('utf8').on('data', (x: string) => {
      out += x;
      if (!out.includes('\n')) return;
      clearTimeout(timer);
      resolve(JSON.parse(out.slice(0, out.indexOf('\n'))) as Ready);
    });
    child.on('error', reject);
    child.on('exit', code => {
      clearTimeout(timer);
      reject(new Error(`the test service exited ${code}, see ${log}`));
    });
  });
  ready.catch(() => {}); // also after it was ready
  return { child, ready };
}

export function stop(child: ChildProcess): Promise<void> {
  return new Promise(resolve => {
    if (child.exitCode !== null || child.signalCode !== null) return resolve();
    const kill = (signal: NodeJS.Signals) => {
      try {
        process.kill(-child.pid!, signal);
      } catch {
        // already gone
      }
    };
    const timer = setTimeout(() => kill('SIGKILL'), 5000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    kill('SIGTERM');
  });
}

const strip = (page: Page) => page.getByTestId('live-strip').filter({ visible: true });
/** What the bar says, to the eye and by name. */
const reading = async (page: Page) => ({ text: await strip(page).innerText(), name: await strip(page).getAttribute('title') });

/** Open the site and wait until its bar shows `seq` as read live. */
export async function open(page: Page, url: string, seq: number): Promise<void> {
  await page.goto(url, { timeout: LIMIT });
  const live = page.locator('[data-testid="live-strip"][data-phase="live"]').filter({ visible: true });
  await live.getByTestId('live-strip-seq').filter({ hasText: new RegExp(`^${seq}$`) }).waitFor({ timeout: LIMIT });
}

// A string: this program has no DOM types.
const OBSERVE = `(() => {
  const bar = [...document.querySelectorAll('[data-testid="live-strip"]')].find(e => e.getClientRects().length > 0);
  const shown = (window.liveBench = []);
  new MutationObserver(() => {
    const at = Date.now();
    const seq = Number(bar.querySelector('[data-testid="live-strip-seq"]')?.textContent);
    if (seq > (shown.at(-1)?.seq ?? 0)) shown.push({ seq, at });
  }).observe(bar, { subtree: true, childList: true, characterData: true });
})()`;

/** Notes each round of review the row of `task` shows, as `seq`. */
const observeRow = (task: string) => `(() => {
  const shown = (window.liveBench = []);
  new MutationObserver(() => {
    const at = Date.now();
    const phase = document.querySelector('[data-row="${task}"] [data-cell="phase"]')?.textContent ?? '';
    const seq = Number(/^第 (\\d+) 轮审查/.exec(phase)?.[1] ?? 0);
    if (seq > (shown.at(-1)?.seq ?? 0)) shown.push({ seq, at });
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
})()`;

const shownOn = async (page: Page) => (await page.evaluate('window.liveBench')) as Shown[];
/** Wait until a page has shown `last` or a later one, at most LIMIT. */
async function settled(page: Page, last: number): Promise<Shown[]> {
  for (const end = Date.now() + LIMIT; Date.now() < end && ((await shownOn(page)).at(-1)?.seq ?? 0) < last; ) await sleep(200);
  return shownOn(page);
}

/** A report of a session's, as `stage` takes it; whether its event was written or waits to be, and the seq that it was told. */
export interface Report { start: number; args: { batch: number; phase: string; round?: number; edge?: string }; isWritten: boolean; seq?: number }
/** `seq`: what the bar of the page says at that time. */
export interface Cell { text: string; seq: number; at: number }
/** The seq in what a session is told of its report. */
export function seqIn(said: string): number | undefined {
  const seq = /记进了（seq (\d+)）/.exec(said)?.[1];
  return seq === undefined ? undefined : Number(seq);
}
/** Note each change of what the card of each of these tasks says of its phase, and of the seq in the bar, on a page that has the board. */
export const watch = (page: Page, tasks: readonly string[]): Promise<void> => page.evaluate(`(() => {
  const cells = (window.liveBench = ${JSON.stringify(Object.fromEntries(tasks.map(t => [t, []])))});
  const look = () => {
    const at = Date.now();
    const bar = [...document.querySelectorAll('[data-testid="live-strip"]')].find(e => e.getClientRects().length > 0);
    const seq = Number(bar?.querySelector('[data-testid="live-strip-seq"]')?.textContent ?? 0);
    for (const [task, all] of Object.entries(cells)) {
      const text = document.querySelector('[data-card="' + task + '"] [data-cell="phase"]')?.textContent ?? '';
      if (text !== '' && (text !== all.at(-1)?.text || seq !== all.at(-1).seq)) all.push({ text, seq, at });
    }
  };
  look();
  new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
})()`);
/** What they have said since. */
export const said = async (page: Page): Promise<Record<string, Cell[]>> => (await page.evaluate('window.liveBench')) as Record<string, Cell[]>;

/**
 * Of each report of one session, in order, when the card said it or a later one; never, where the event was not written. One that reads on the card as
 * the one before it, for a round's agents are sent out and are back in the same words, was there once the bar had its seq.
 */
export function timesOf(reports: readonly Report[], cells: readonly Cell[]): (Report & { end: number | null; ms: number | null })[] {
  const shown: Shown[] = [], is = reports.map(({ args: { phase, round = null } }) => phaseText({ phase, round }));
  const isSame = is.map((x, i) => x === is[reports.findLastIndex((r, k) => k < i && r.isWritten)]);
  for (const { text, at } of cells.filter((c, i) => c.text !== cells[i - 1]?.text)) {
    const next = is.findIndex((x, i) => i >= (shown.at(-1)?.seq ?? 0) && reports[i].isWritten && !isSame[i] && reports[i].start <= at && text.endsWith(x));
    if (next !== -1) shown.push({ seq: next + 1, at });
  }
  const times = arrivals(reports.map(({ start }, i) => ({ seq: i + 1, start })), shown);
  return reports.map((r, i) => {
    const bySeq = isSame[i] && r.seq !== undefined ? cells.find(c => c.seq >= r.seq!)?.at : undefined, ends = [times[i].end, bySeq].flatMap(x => x ?? []);
    const end = r.isWritten && ends.length > 0 ? Math.min(...ends) : null;
    return { ...r, end, ms: end === null ? null : end - r.start };
  });
}
/** The reports of all these sessions from when the last of them has begun until the first has ended. */
export function together<T extends { start: number }>(sessions: readonly (readonly T[])[]): T[] {
  const from = Math.max(...sessions.map(s => s[0].start)), until = Math.min(...sessions.map(s => s.at(-1)!.start));
  return sessions.flat().filter(r => r.start >= from && r.start <= until);
}

/** The channel server and the program that writes an event, as the launcher installs them, in the new directory `lib`; the launcher is this process. */
export function install(lib: string): string {
  mkdirSync(lib);
  const launchctl = path.join(lib, 'launchctl'), bundled = (which: string) => {
    const out = path.join(lib, 'out.mjs');
    execFileSync(process.execPath, [path.join(ATLAS, 'ledger/agent/bundle.mjs'), which, out], { stdio: ['ignore', 'ignore', 'inherit'] });
    return readFileSync(out, 'utf8');
  };
  writeFileSync(launchctl, `#!/bin/sh\nprintf 'gui/x = {\\n\\tpid = ${process.pid}\\n}\\n'\n`);
  chmodSync(launchctl, 0o755);
  copyFileSync(PEERCRED_PATH, path.join(lib, 'peercred.node'));
  writeFixed({ lib, node: process.execPath, label: 'live-bench', channel: bundled('--launcher-channel'), writer: bundled('--launcher-writer'), launchctl });
  return lib;
}

/** A session with a channel server of its own, from `lib`: this process is its Claude Code, and the launcher. `socket`: where the server is to listen. */
export class Reporter {
  readonly reports: (Report & { said: string; told: number })[] = [];
  private readonly child: ChildProcess;
  private readonly waits = new Map<number, (result: { content: { text: string }[]; isError?: boolean }) => void>();
  private calls = 0;
  link?: Link;

  constructor(lib: string, socket: string) {
    const { command, args } = (JSON.parse(readFileSync(path.join(lib, 'mcp.json'), 'utf8')) as { mcpServers: { atlas: { command: string; args: string[] } } }).mcpServers.atlas;
    this.child = spawn(command, args, { env: { ATLAS_CHANNEL: socket }, stdio: ['pipe', 'pipe', 'inherit'] });
    createInterface({ input: this.child.stdout! }).on('line', line => {
      const m = JSON.parse(line) as { id?: number; result: { content: { text: string }[] } };
      if (m.id !== undefined) this.waits.get(m.id)?.(m.result);
    });
  }
  async start(socket: string, task: string, ledger: LedgerOf, readPeer: ReturnType<typeof peerReading>): Promise<this> {
    await this.ask('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'live-bench', version: '1' } });
    this.say({ method: 'notifications/initialized' });
    for (const end = Date.now() + LIMIT; !this.link?.state; await sleep(50)) {
      if (Date.now() > end) throw new Error('the channel server does not answer');
      if (!this.link || this.link.closed) this.link = new Link({ socket, claude: process.pid, readPeer, parent: pid => (pid === this.child.pid ? process.pid : undefined) });
    }
    this.link.tell({ op: 'task', task, ledger });
    return this;
  }
  /** Report it, as the session's own call of the tool. */
  async stage(args: Report['args'] & Record<string, unknown>): Promise<void> {
    const { start, told, said, isError } = await this.call('stage', args);
    this.reports.push({ start, args, isWritten: !isError, seq: seqIn(said), said, told });
  }
  /** Call one of its tools: when, and what it was told, and how long that took. */
  async call(name: string, args: object): Promise<{ start: number; told: number; said: string; isError: boolean }> {
    const start = Date.now(), { content, isError } = await this.ask('tools/call', { name, arguments: args });
    return { start, told: Date.now() - start, said: content[0].text, isError: isError === true };
  }
  stop(): void {
    this.link?.close();
    this.child.kill();
  }
  private say(m: object): void {
    this.child.stdin!.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
  }
  private ask(method: string, params: object): Promise<{ content: { text: string }[]; isError?: boolean }> {
    const id = this.calls++;
    return new Promise(resolve => {
      this.waits.set(id, resolve);
      this.say({ id, method, params });
    });
  }
}

const STEPS = [['implementing'], ['review', 'out'], ['review', 'back'], ['fixing'], ['verifying', 'out'], ['verifying', 'back'], ['awaiting-owner'], ['ready'], ['recording']];
/** What a session of --stage reports, the n-th time: it opens a batch, and goes through the other phases over and over, each time by another round. */
function reportOf(n: number): Report['args'] & Record<string, unknown> {
  if (n === 0) return { batch: 1, phase: 'opened', criteria: ['D1'], agents: { writers: 1, reviewers: 1, verifiers: 1 }, basis: 'OD-D727' };
  const [phase, edge] = STEPS[(n - 1) % STEPS.length];
  return { batch: 1, phase, ...(edge && { round: 1 + Math.floor((n - 1) / STEPS.length), edge }) };
}
/** What may pass until a card shows a report (D5). */
const LATEST = 10_000;

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>] [--pages | --stage <sessions> | --ask <sessions>]`);
  process.exit(2);
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, data: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' }, pages: { type: 'boolean' }, stage: { type: 'string' }, ask: { type: 'string' } } });
  if (!values.dir) usage('--dir is required');
  const given = path.resolve(values.dir);
  if (existsSync(given) && readdirSync(given).length > 0) usage(`${given} is not empty`);
  const site = path.resolve(values.site ?? path.join(ATLAS, 'dist'));
  if (!existsSync(path.join(site, 'index.html'))) usage(`${site} holds no index.html: build the site first (npm run build)`);
  const count = Number(values.count ?? 60);
  const seed = Number(values.seed ?? 20261224);
  if (!Number.isSafeInteger(count) || count < 1) usage('--count is a positive integer');
  if (!Number.isSafeInteger(seed) || seed < 0) usage('--seed is an integer of at least 0');
  const sessions = Number(values.stage ?? values.ask ?? 0);
  if (values.stage !== undefined && (!Number.isSafeInteger(sessions) || sessions < 1 || sessions > 3 || count > AN_HOUR || count < 2)) usage(`--stage is 1, 2 or 3 sessions, each with 2 to ${AN_HOUR} reports`);
  if (values.ask !== undefined && (!Number.isSafeInteger(sessions) || sessions < 1 || sessions > 9 || count > 80)) usage('--ask is 1 to 9 sessions, each with at most 80 questions');
  if (sessions > 0 && (values.pages || values.data !== undefined || (values.stage !== undefined && values.ask !== undefined))) usage('--stage and --ask have a bundle of their own, and go without one another and --pages');
  mkdirSync(given, { recursive: true, mode: 0o700 });
  const dir = realpathSync(given);
  if (Buffer.byteLength(dir) > 90) usage(`${dir} is too long for the service's sockets`);
  let source = values.data === undefined ? path.join(dir, 'data') : path.resolve(values.data);
  if (values.data === undefined) execFileSync(TSX, ['scripts/write-fixture-bundle.ts', source], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
  source = realpathSync(source);
  const task = values.pages ? benchTask(JSON.parse(readFileSync(path.join(source, 'core.json'), 'utf8')) as Core) : undefined;
  if (values.pages && !task) usage('--pages: the bundle has no task without a record in a stage switched to the ledger');
  // The agent reads the project from the writer's working directory: a koine worktree under --worktrees.
  const worktree = path.join(dir, 'w', 'koine', `${task && task.project !== 'koine' ? `${task.project}-${task.stage}` : '0.4'}-live-bench`);
  mkdirSync(worktree, { recursive: true });
  const readPeer = peerReading();

  // With --pages the agent has to see the plan merged into the temporary koine: it fetches every second.
  const state = task ? [`${task.project}:${task.stage}:台账`, '--fetch', '1'] : ['koine:0.4:台账', ...(sessions > 0 ? ['--fetch', '1'] : [])];
  const { child, ready } = service(['--dir', path.join(dir, 's'), '--state', ...state, '--worktrees', path.join(dir, 'w'), '--every', '30', '--site', site], path.join(dir, 'service.log'));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void stop(child).then(() => process.exit(1)));
  try {
    const at = await ready;
    const { asks, tasksFor } = await import('./ask-bench.ts'); // which has this one imported
    const tasks = task ? [task.id] : values.ask !== undefined ? tasksFor(sessions, count) : Array.from({ length: sessions }, (_, i) => `koine/0.4/A09/T0${i + 1}`);
    if (sessions > 0) await putBundle({ upload: at.server }, path.join(dir, 's'), core => ofKoine(core, ...tasks));
    else await upload(at.server, readFileSync(path.join(dir, 's', 'upload-token'), 'utf8'), source, dir);
    process.chdir(worktree);
    const agent = { socket: at.socket, agentUid: process.getuid!(), readPeer, timeoutMs: LIMIT };
    const actor = { session: 'project', label: 'bench' };
    /** Store one event; when it began and its seq. */
    const store: Store = async (type, subject, payload) => {
      const start = Date.now();
      const answer = await ask(agent, { op: 'submit', actor, events: [{ type, subject, payload }] });
      const outcome = answer.outcomes?.[0];
      if (!answer.ok || outcome?.status !== 'stored' || outcome.seq === undefined) throw new Error(`${type} was not stored: ${JSON.stringify(answer)}`);
      return { seq: outcome.seq, start };
    };
    let head = 0;
    if (tasks.length > 0) {
      const { project, stage } = task ?? { project: 'koine', stage: '0.4' }, commit = mergePlan(at.origin, path.join(dir, 'plan'), tasks, project, stage);
      for (const end = Date.now() + LIMIT; (await ask(agent, { op: 'status', actor })).koine !== commit; await sleep(500)) {
        if (Date.now() > end) throw new Error('the agent does not see the plan');
      }
      // A session may ask before its task is started, and there are more tasks with --ask than can be started at once.
      for (const id of values.ask === undefined ? tasks : tasks.slice(0, 1)) {
        const record = `progress/history/${project}/2026-12-24-${id.split('/').slice(2).join('-').toLowerCase()}-single.md`;
        head = (await store('claim.propose', id, { claim: 'start', record, values: {} })).seq;
      }
    }
    if (task) {
      await store('batch.open', task.id, { batch: 1, criteria: [] });
      head = (await store('batch.phase', task.id, { batch: 1, phase: 'review', round: 1 })).seq;
    }
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const read = { count, seed, ...(values.ask !== undefined ? await asks(browser, at.pages, head, tasks, { dir, count, seed, socket: at.socket, sessions }) : sessions > 0 ? await cards(browser, at.pages, head, tasks, { dir, count, seed, socket: at.socket }) : task ? await threePages(browser, at.pages, head, task, pauses(seed, count), store) : await bar(browser, at.pages, pauses(seed, count), store)) };
      const { events, failed, ...report } = { ...read, node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length, platform: `${os.platform()} ${os.release()}` };
      writeFileSync(path.join(dir, 'live-bench.json'), `${JSON.stringify({ ...report, events }, null, 2)}\n`);
      console.log(JSON.stringify(report));
      if (failed) process.exitCode = 1;
    } finally {
      await browser.close();
    }
  } finally {
    await stop(child);
  }
}

type Store = (type: string, subject: string, payload: Record<string, unknown>) => Promise<Written>;

export const CONTEXT = { viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } };

/** The bar of one page, whose seq each event changes; then a second page beside it. */
async function bar(browser: Browser, url: string, waits: number[], store: Store) {
  const context = await browser.newContext(CONTEXT);
  const page = await context.newPage();
  await open(page, url, 0);
  await page.evaluate(OBSERVE);
  const written: Written[] = [];
  for (const [i, pause] of waits.entries()) {
    await sleep(pause);
    written.push(await store('notice.send', 'koine', { to: ['kalyx'], about: `koine#${i + 1}`, kind: 'consult' }));
  }
  const last = written[written.length - 1].seq;
  const events = arrivals(written, await settled(page, last));
  const second = await context.newPage();
  await open(second, url, last);
  const pages = [await reading(page), await reading(second)];
  const same = JSON.stringify(pages[0]) === JSON.stringify(pages[1]);
  const said = summary(events);
  return { ...said, pages, same, events, failed: said.missing > 0 || !same };
}

/** The row of `task` on the overview and on the pages of its project and version, each in a window of its own. */
async function threePages(browser: Browser, url: string, head: number, task: { id: string; project: string; stage: string }, waits: number[], store: Store) {
  const paths = ['/', `/e/${task.project}`, `/e/${task.project}@${task.stage}`];
  const pages = await Promise.all(paths.map(async p => {
    const page = await (await browser.newContext(CONTEXT)).newPage();
    await open(page, new URL(p, url).href, head);
    await page.locator(`[data-row="${task.id}"] [data-cell="phase"]`).waitFor({ timeout: LIMIT });
    await page.evaluate(observeRow(task.id));
    return page;
  }));
  // Counted by round, which the row shows, and not by seq, which it does not.
  const written: Written[] = [];
  for (const [i, pause] of waits.entries()) {
    await sleep(pause);
    const { start } = await store('batch.phase', task.id, { batch: 1, phase: 'review', round: i + 2 });
    written.push({ seq: i + 2, start });
  }
  const events = Object.fromEntries(await Promise.all(pages.map(async (page, i) => [paths[i], arrivals(written, await settled(page, waits.length + 1))] as const)));
  const read = Object.fromEntries(paths.map(p => [p, summary(events[p])]));
  return { task: task.id, pages: read, events, failed: paths.some(p => read[p].missing > 0) };
}

/** The cards of these tasks on an open board, while the session of each reports. */
async function cards(browser: Browser, url: string, head: number, tasks: string[], { dir, count, seed, socket }: { dir: string; count: number; seed: number; socket: string }) {
  const page = await (await browser.newContext(CONTEXT)).newPage(), lib = install(path.join(dir, 'lib')), plan = path.join(dir, 'plan'), worktrees = path.join(dir, 'w');
  await open(page, new URL('/board', url).href, head);
  await watch(page, tasks);
  for (const t of tasks) git('-C', plan, 'worktree', 'add', '-q', '--detach', path.join(worktrees, 'koine', t.split('/').slice(1).join('-').toLowerCase()));
  const ledger = { socket, agent: process.getuid!(), worktrees, projects: ['koine'], koine: plan }, all: Reporter[] = [];
  try {
    for (const [i, t] of tasks.entries()) all.push(await new Reporter(lib, path.join(dir, `c${i}`)).start(path.join(dir, `c${i}`), t, ledger, peerReading()));
    await Promise.all(all.map(async (r, k) => {
      for (const [i, pause] of pauses(seed + k, count).entries()) {
        await sleep(pause);
        await r.stage(reportOf(i));
      }
    }));
    const read = async () => {
      const cells = await said(page);
      return tasks.map((t, k) => timesOf(all[k].reports, cells[t]));
    };
    for (const end = Date.now() + LIMIT; Date.now() < end && (await read()).some(r => r.at(-1)!.ms === null); ) await sleep(200);
    const events = await read(), whole = summary(events.flat()), both = together(events);
    return {
      sessions: tasks.length, ...whole, ...(tasks.length > 1 && { together: { count: both.length, ...summary(both) }, each: Object.fromEntries(tasks.map((t, k) => [t, summary(events[k])])) }),
      events: Object.fromEntries(tasks.map((t, k) => [t, events[k]])), failed: whole.missing > 0 || whole.p95 > LATEST,
    };
  } finally {
    all.forEach(r => r.stop());
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => {
    console.error(`live bench: ${(e as Error).stack ?? (e as Error).message}`);
    process.exit(1);
  });
}
