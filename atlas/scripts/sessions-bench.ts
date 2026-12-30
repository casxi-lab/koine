// How long a change of a session's state takes to reach the page 会话与用量 (koine/0.4/A03/T00 D1), on this machine:
//
//   npm run build
//   npm run -s sessions:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>] [--antigravity]
//
// 1. The atlas server without a ledger, with --site (default dist/) and the fixture bundle; the collector
//    (deploy/atlas_sessions), uploading to it; four invented accounts of five sessions each, whose `claude` is a stand-in: as
//    the real one it takes 0.8 seconds, 0.2 of them of the processor, and prints what the account's file holds. The slots, the
//    memory and the usage are not read: the machine's own would be in the reading.
// 2. Headless Chromium opens /sessions behind the login header. An observer in the page notes when a session's status changes.
// 3. --count times (default 60), after pauses of up to 4 seconds from --seed, one session's state changes: the account's
//    file is rewritten, then the session's own, as Claude Code does.
// 4. For each change: from just before the first of the two is written until the page shows the session's new status. Both
//    are read from this machine's clock.
//
// With --antigravity it is the sessions of Antigravity that change (koine/0.4/A03/T05 D2): 20 that do a task, among a thousand
// others, of a stand-in for the App, which as the real one keeps a file with its port and its token, answers a question for
// all of them within 0.2 seconds, with a megabyte, and touches its index a second after a change. A session is at work, waits
// for a permission, and has ended.
//
// Writes <dir>/sessions-bench.json (each change's start and difference in milliseconds; p50, p95 and max, by nearest rank)
// and prints it without the changes; exits 1 when one did not arrive. It is a reading of one machine at one time: run it
// through the heavy-jobs lock, alone. Needs Playwright's Chromium.

import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { pauses, percentile, stop, upload } from '../ledger/live-bench.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));
const DEPLOY = path.join(ATLAS, 'deploy');
const TSX = path.join(ATLAS, 'node_modules', '.bin', 'tsx');
const SHORT = 4000;
/** Milliseconds a program may take to begin, and the last change to arrive. */
const LIMIT = 60_000;
const ACCOUNTS = 4, EACH = 5;
const WORDS = { busy: '忙', idle: '空闲', waiting: '等输入' } as const;
const OTHERS = 1000, NEXT = { busy: 'waiting', waiting: 'idle', idle: 'busy' } as const;

const CLAUDE = `#!/usr/bin/env python3
import os, sys, time
end = time.monotonic() + 0.8
while time.process_time() < 0.2:
    pass
with open(os.path.join(os.environ["CLAUDE_CONFIG_DIR"], "agents.json")) as f:
    listed = f.read()
time.sleep(max(0, end - time.monotonic()))
sys.stdout.write(listed)
`;

interface Session { account: number; id: string; pid: number; name: string; status: keyof typeof WORDS; at: number }

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Write a file as one step, so that no reader finds half of it. */
function put(file: string, value: unknown): void {
  writeFileSync(`${file}.new`, JSON.stringify(value));
  renameSync(`${file}.new`, file);
}

function program(module: string, args: string[], log: string, env: NodeJS.ProcessEnv = {}): ChildProcess {
  return spawn('python3', ['-m', module, ...args], {
    cwd: DEPLOY, detached: true, stdio: ['ignore', openSync(log, 'a'), openSync(log, 'a')], env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', ...env },
  });
}

/** The ports the server's first line names. */
async function ports(log: string): Promise<{ pages: string; server: string }> {
  for (const end = Date.now() + LIMIT; Date.now() < end; await sleep(100)) {
    const m = /pages on 127\.0\.0\.1:(\d+), upload on 127\.0\.0\.1:(\d+)/.exec(readFileSync(log, 'utf8'));
    if (m) return { pages: `http://127.0.0.1:${m[1]}`, server: `http://127.0.0.1:${m[2]}` };
  }
  throw new Error(`the server did not begin, see ${log}`);
}

/** What the collector asks of the App: whether somebody is signed in, who, and for all conversations. */
async function app(home: string, sessions: Session[]): Promise<{ server: Server; address: string; touch: () => void }> {
  const token = randomBytes(16).toString('hex'), address = 'bench@mail.example.net', folder = path.join(home, '.gemini', 'antigravity');
  const time = (at: number) => new Date(at).toISOString(), filler = 'x'.repeat(1000);
  const others = Object.fromEntries(Array.from({ length: OTHERS }, (_, i) => [`other-${i}`, {
    status: 'CASCADE_RUN_STATUS_IDLE', summary: filler, lastModifiedTime: time(0), annotations: { title: `a conversation ${i}` },
  }]));
  const all = () => ({ trajectorySummaries: { ...others, ...Object.fromEntries(sessions.map(s => [s.id, {
    status: s.status === 'idle' ? 'CASCADE_RUN_STATUS_IDLE' : 'CASCADE_RUN_STATUS_RUNNING', lastModifiedTime: time(s.at), annotations: { title: s.name },
    ...(s.status === 'waiting' ? { waitingSteps: [{ step: { requestedInteraction: { permission: {} }, metadata: { createdAt: time(s.at) } } }] } : {}),
  }])) } });
  const server = createServer((request, response) => {
    const method = request.url!.split('/').at(-1);
    request.resume();
    if (request.headers['x-antigravity-csrf-token'] !== token) return void response.writeHead(401).end();
    if (method === 'GetAuthStatus') return void response.end(JSON.stringify({ authResult: { hasValidAuth: true } }));
    if (method === 'GetUserStatus') return void response.end(JSON.stringify({ userStatus: { email: address } }));
    const said = JSON.stringify(all()); // as it is when it is asked
    setTimeout(() => response.end(said), 200);
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  mkdirSync(path.join(folder, 'daemon'), { recursive: true });
  put(path.join(folder, 'daemon', 'hub_1.json'), { pid: process.pid, httpPort: (server.address() as AddressInfo).port, csrfToken: token });
  let n = 0;
  const touch = () => put(path.join(folder, 'conversation_summaries.db'), ++n);
  touch();
  return { server, address, touch };
}

// Strings: this program has no DOM types.
const OBSERVE = `(() => {
  const shown = (window.sessionsBench = []);
  const last = new Map();
  const look = () => {
    const at = Date.now();
    for (const e of document.querySelectorAll('[data-session]')) {
      const key = e.getAttribute('data-session'), status = e.querySelector('[data-cell="status"]')?.textContent.trim().split(' ')[0]; // 忙 12 分钟
      if (last.get(key) !== status) { last.set(key, status); shown.push({ key, status, at }); }
    }
  };
  look();
  new MutationObserver(look).observe(document.body, { subtree: true, childList: true, characterData: true });
})()`;

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s sessions:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>] [--antigravity]`);
  process.exit(2);
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' }, antigravity: { type: 'boolean' } } });
  if (!values.dir) usage('--dir is required');
  if (existsSync(values.dir) && readdirSync(values.dir).length > 0) usage(`${values.dir} is not empty`);
  const site = path.resolve(values.site ?? path.join(ATLAS, 'dist'));
  if (!existsSync(path.join(site, 'index.html'))) usage(`${site} holds no index.html: build the site first (npm run build)`);
  const count = Number(values.count ?? 60), seed = Number(values.seed ?? 20261224);
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(seed) || seed < 0) usage('--count is a positive integer, --seed an integer of at least 0');
  mkdirSync(values.dir, { recursive: true, mode: 0o700 });
  const dir = realpathSync(values.dir);

  // The accounts.
  const claude = path.join(dir, 'claude');
  writeFileSync(claude, CLAUDE);
  chmodSync(claude, 0o755);
  const home = (account: number) => path.join(dir, `account-${account + 1}`);
  const sessions: Session[] = Array.from({ length: ACCOUNTS * EACH }, (_, i) => ({
    account: i % ACCOUNTS, id: (i + 1).toString(16).padStart(8, '0'), pid: 1000 + i, name: `会话 ${i + 1}`, status: 'busy', at: Date.now(),
  }));
  const uuid = (s: Session) => `${s.id}-0000-4000-8000-000000000000`;
  const write = (s: Session) => {
    const listed = sessions.filter(x => x.account === s.account)
      .map(x => ({ pid: x.pid, cwd: dir, kind: 'interactive', startedAt: 0, sessionId: uuid(x), name: x.name, status: x.status }));
    put(path.join(home(s.account), 'agents.json'), listed);
    put(path.join(home(s.account), 'sessions', `${s.pid}.json`), { pid: s.pid, sessionId: uuid(s), bridgeSessionId: `session_01${s.id}`, status: s.status, statusUpdatedAt: s.at });
  };
  for (let a = 0; a < ACCOUNTS; a++) mkdirSync(path.join(home(a), 'sessions'), { recursive: true });
  sessions.forEach(write);
  const tasks: Session[] = sessions.map((s, i) => ({ ...s, id: `task-${i}`, name: `Koine 0.4 A01/T${String(i).padStart(2, '0')}` }));
  const theirs = values.antigravity ? await app(dir, tasks) : undefined;
  const changing = theirs ? tasks : sessions;
  const keyOf = (s: Session) => (theirs ? `Antigravity ${s.name} 1` : `账号 ${s.account + 1} ${s.id}`);

  const token = path.join(dir, 'upload-token');
  writeFileSync(token, 'bench-'.repeat(8), { mode: 0o600 });
  const source = path.join(dir, 'data');
  execFileSync(TSX, ['scripts/write-fixture-bundle.ts', source], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });

  const running: ChildProcess[] = [];
  const end = () => (theirs?.server.close(), Promise.all(running.map(stop)));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void end().then(() => process.exit(1)));
  try {
    const log = path.join(dir, 'server.log');
    running.push(program('atlas_server', ['serve', '--site', site, '--data', path.join(dir, 'volume'), '--port', '0', '--upload-port', '0', '--token-file', token], log));
    const at = await ports(log);
    await upload(at.server, readFileSync(token, 'utf8'), source, dir);
    const config = path.join(dir, 'config.json');
    writeFileSync(config, JSON.stringify({
      server: at.server, state: path.join(dir, 'state'), claude, heavy: null, usage: null,
      accounts: Array.from({ length: ACCOUNTS }, (_, a) => ({ name: `账号 ${a + 1}`, dir: home(a) })),
      ...(theirs ? { antigravity: [{ account: `antigravity/${theirs.address}` }] } : {}),
    }), { mode: 0o600 });
    running.push(program('atlas_sessions', ['--config', config], path.join(dir, 'collector.log'), { ATLAS_TOKEN_FILE: token, ...(theirs ? { HOME: dir } : {}) }));

    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } });
      const page = await context.newPage();
      await page.goto(`${at.pages}/sessions`, { timeout: LIMIT });
      await page.locator('[data-session]').nth(sessions.length + (theirs ? tasks.length : 0) - 1).waitFor({ timeout: LIMIT });
      await page.evaluate(OBSERVE);

      type Shown = { key: string; status: string; at: number };
      const shown = async () => (await page.evaluate('window.sessionsBench')) as Shown[];
      const changes: { key: string; status: string; start: number }[] = [];
      for (const [i, pause] of pauses(seed, count).entries()) {
        await sleep(Math.min(pause, SHORT));
        // Every session in turn, and with them the accounts: 7 has no factor in common with 20.
        const s = changing[(i * 7) % changing.length];
        s.status = theirs ? NEXT[s.status] : s.status === 'busy' ? 'idle' : 'busy';
        s.at = Date.now();
        changes.push({ key: keyOf(s), status: WORDS[s.status], start: s.at });
        if (theirs) setTimeout(theirs.touch, 1000);
        else write(s);
      }
      const arrived = (all: Shown[]) => changes.map(c => ({ ...c, ms: (all.find(x => x.key === c.key && x.status === c.status && x.at >= c.start)?.at ?? NaN) - c.start }));
      for (const until = Date.now() + LIMIT; Date.now() < until && arrived(await shown()).some(c => Number.isNaN(c.ms)); ) await sleep(200);
      const all = arrived(await shown());
      const ms = all.map(c => c.ms).filter(x => !Number.isNaN(x));
      const report = {
        count, seed, of: theirs ? 'Antigravity' : 'Claude Code', missing: all.length - ms.length, p50: percentile(ms, 0.5), p95: percentile(ms, 0.95), max: percentile(ms, 1),
        node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length, load: os.loadavg().map(x => Math.round(x)), platform: `${os.platform()} ${os.release()}`,
      };
      writeFileSync(path.join(dir, 'sessions-bench.json'), `${JSON.stringify({ ...report, changes: all }, null, 2)}\n`);
      console.log(JSON.stringify(report));
      if (report.missing > 0) process.exitCode = 1;
    } finally {
      await browser.close();
    }
  } finally {
    await end();
  }
}

main().catch(e => {
  console.error(`sessions bench: ${(e as Error).stack ?? (e as Error).message}`);
  process.exit(1);
});
