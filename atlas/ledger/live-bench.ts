// How long a ledger event takes to reach an open page (koine/0.4/A00/T01 D3), on this machine:
//
//   npm run build
//   npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>]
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
// Writes <dir>/live-bench.json (each event's start, end and difference in milliseconds; p50, p95 and max, by nearest
// rank) and prints it without the events; exits 1 when an event did not arrive or the two pages differ. --dir must be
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
import type { Page } from '@playwright/test';
import { ask, peerReading } from './write/client.ts';

export const ATLAS = fileURLToPath(new URL('..', import.meta.url));
export const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
const SHORT = 4000;
const LONG = 27_000;
/** Milliseconds the page may take to load, and the last event to arrive. */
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

/** Each event with the time the bar first showed its seq or a later one (null: never), and the difference. */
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

/** Start the test service; its line on stdout. */
export function service(args: string[], log: string): { child: ChildProcess; ready: Promise<{ socket: string; server: string; pages: string }> } {
  // A process group of its own, so that all of it can be stopped.
  const child = spawn(TSX, ['ledger/test-service.ts', ...args], { cwd: ATLAS, detached: true, stdio: ['ignore', 'pipe', openSync(log, 'a')] });
  const ready = new Promise<{ socket: string; server: string; pages: string }>((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`the test service was not ready within 120 s, see ${log}`)), 120_000);
    child.stdout!.setEncoding('utf8').on('data', (x: string) => {
      out += x;
      if (!out.includes('\n')) return;
      clearTimeout(timer);
      resolve(JSON.parse(out.slice(0, out.indexOf('\n'))) as { socket: string; server: string; pages: string });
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

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s live:bench -- --dir <new directory> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>]`);
  process.exit(2);
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, data: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' } } });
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
  // The agent reads the project from the writer's working directory: a koine worktree under --worktrees.
  const worktree = path.join(dir, 'w', 'koine', '0.4-live-bench');
  mkdirSync(worktree, { recursive: true });
  const readPeer = peerReading();

  const { child, ready } = service(['--dir', path.join(dir, 's'), '--state', 'koine:0.4:台账', '--worktrees', path.join(dir, 'w'), '--every', '30', '--site', site], path.join(dir, 'service.log'));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void stop(child).then(() => process.exit(1)));
  try {
    const at = await ready;
    await upload(at.server, readFileSync(path.join(dir, 's', 'upload-token'), 'utf8'), source, dir);
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } });
      const page = await context.newPage();
      await open(page, at.pages, 0);
      await page.evaluate(OBSERVE);

      process.chdir(worktree);
      const written: Written[] = [];
      for (const [i, pause] of pauses(seed, count).entries()) {
        await sleep(pause);
        const start = Date.now();
        const answer = await ask({ socket: at.socket, agentUid: process.getuid!(), readPeer, timeoutMs: LIMIT }, {
          op: 'submit', actor: { session: 'project', label: 'bench' },
          events: [{ type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about: `koine#${i + 1}`, kind: 'consult' } }],
        });
        const outcome = answer.outcomes?.[0];
        if (!answer.ok || outcome?.status !== 'stored' || outcome.seq === undefined) throw new Error(`event ${i + 1} was not stored: ${JSON.stringify(answer)}`);
        written.push({ seq: outcome.seq, start });
      }
      const last = written[written.length - 1].seq;
      const shown = async () => (await page.evaluate('window.liveBench')) as Shown[];
      for (const end = Date.now() + LIMIT; Date.now() < end && ((await shown()).at(-1)?.seq ?? 0) < last; ) await sleep(200);

      const events = arrivals(written, await shown());
      const ms = events.flatMap(e => (e.ms === null ? [] : [e.ms]));
      const second = await context.newPage();
      await open(second, at.pages, last);
      const pages = [await reading(page), await reading(second)];
      const same = JSON.stringify(pages[0]) === JSON.stringify(pages[1]);
      const report = {
        count, seed, missing: events.length - ms.length, p50: percentile(ms, 0.5), p95: percentile(ms, 0.95), max: percentile(ms, 1), pages, same,
        node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length, platform: `${os.platform()} ${os.release()}`,
      };
      writeFileSync(path.join(dir, 'live-bench.json'), `${JSON.stringify({ ...report, events }, null, 2)}\n`);
      console.log(JSON.stringify(report));
      if (report.missing > 0 || !same) process.exitCode = 1;
    } finally {
      await browser.close();
    }
  } finally {
    await stop(child);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => {
    console.error(`live bench: ${(e as Error).stack ?? (e as Error).message}`);
    process.exit(1);
  });
}
