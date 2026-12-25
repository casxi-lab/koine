// How long a ledger event takes to reach an open page (koine/0.4/A00/T01 D3), on this machine:
//
//   npm run build
//   npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>] [--pages]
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
// It is a reading of one machine at one time: run it through the heavy-jobs lock, alone. The ledger begins empty, so
// what a page spends on copying a large projection for each answer (cloneProjection in src/data/live.ts) is not in it.

import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Browser, Page } from '@playwright/test';
import type { Core, Task } from '../shared/model.ts';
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

/** A stage plan with one task, as the agent reads plans (docs/governance/metadata.md). */
const planOf = (task: string, project: string, stage: string) => `# ${project} ${stage} 阶段里程碑

## 里程碑

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| ${path.posix.dirname(task)} | 时延读数 | 1 个任务 COMPLETE |

## 任务

### ${path.posix.dirname(task)} 时延读数

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| ${task} | 时延读数 | — | D1：读数。 | — | S，≤1 PR |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | \`${task}\` | 时延读数 |

## 取消的任务

无。
`;

/** Merge that plan into the temporary koine's main; its commit. */
function mergePlan(origin: string, clone: string, { id, project, stage }: { id: string; project: string; stage: string }): string {
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=live bench', '-c', 'user.email=live-bench@koine.invalid', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
  git('clone', '-q', origin, clone);
  const file = path.join('plans', `${project}-${stage}.md`);
  mkdirSync(path.join(clone, 'plans'), { recursive: true });
  writeFileSync(path.join(clone, file), planOf(id, project, stage));
  git('-C', clone, 'add', file);
  git('-C', clone, 'commit', '-q', '-m', 'live bench: a plan with one task');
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
async function open(page: Page, url: string, seq: number): Promise<void> {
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

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>] [--pages]`);
  process.exit(2);
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, data: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' }, pages: { type: 'boolean' } } });
  if (!values.dir) usage('--dir is required');
  const given = path.resolve(values.dir);
  if (existsSync(given) && readdirSync(given).length > 0) usage(`${given} is not empty`);
  const site = path.resolve(values.site ?? path.join(ATLAS, 'dist'));
  if (!existsSync(path.join(site, 'index.html'))) usage(`${site} holds no index.html: build the site first (npm run build)`);
  const count = Number(values.count ?? 60);
  const seed = Number(values.seed ?? 20261224);
  if (!Number.isSafeInteger(count) || count < 1) usage('--count is a positive integer');
  if (!Number.isSafeInteger(seed) || seed < 0) usage('--seed is an integer of at least 0');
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
  const state = task ? [`${task.project}:${task.stage}:台账`, '--fetch', '1'] : ['koine:0.4:台账'];
  const { child, ready } = service(['--dir', path.join(dir, 's'), '--state', ...state, '--worktrees', path.join(dir, 'w'), '--every', '30', '--site', site], path.join(dir, 'service.log'));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void stop(child).then(() => process.exit(1)));
  try {
    const at = await ready;
    await upload(at.server, readFileSync(path.join(dir, 's', 'upload-token'), 'utf8'), source, dir);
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
    if (task) {
      const commit = mergePlan(at.origin, path.join(dir, 'plan'), task);
      for (const end = Date.now() + LIMIT; (await ask(agent, { op: 'status', actor })).koine !== commit; await sleep(500)) {
        if (Date.now() > end) throw new Error('the agent does not see the plan');
      }
      const record = `progress/history/${task.project}/2026-12-24-${task.id.split('/').slice(2).join('-').toLowerCase()}-single.md`;
      await store('claim.propose', task.id, { claim: 'start', record, values: {} });
      await store('batch.open', task.id, { batch: 1, criteria: [] });
      head = (await store('batch.phase', task.id, { batch: 1, phase: 'review', round: 1 })).seq;
    }
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const read = { count, seed, ...(task ? await threePages(browser, at.pages, head, task, pauses(seed, count), store) : await bar(browser, at.pages, pauses(seed, count), store)) };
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

const CONTEXT = { viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } };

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

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => {
    console.error(`live bench: ${(e as Error).stack ?? (e as Error).message}`);
    process.exit(1);
  });
}
