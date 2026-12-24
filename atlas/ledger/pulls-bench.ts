// How long one of GitHub's events takes to reach the open page of pull requests (koine/0.4/A01/T01 D5), on this machine:
//
//   npm run build
//   npm run -s pulls:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>]
//
// 1. The test service (ledger/test-service.ts) with GitHub's events (--reconcile --inbound), --site (default dist/) on the
//    pages port and the fixture bundle on it. Its stand-in for GitHub has one open pull request of koine's and a check of it.
// 2. Headless Chromium opens /prs behind the login header, waits for that row and opens its list of checks.
// 3. From then on the stand-in refuses every request as GitHub's rate limit does, for a day. The backfill can so neither take
//    back what a delivery changed nor bring the change itself: what the page shows new came with the delivery. The agent's
//    `status` says when the backfill has met the limit, and at the end that it has not asked again.
// 4. --count events (default 40) go to the hooks port one after the other, signed, as GitHub sends them: half of them
//    `pull_request`, half `check_run` (`steps`). The pauses between them are those of ledger/live-bench.ts, from --seed.
// 5. For each: from just before the request until the page shows what this event alone makes of it, or what a later one does,
//    for the page gets the state as it is and may pass one over. An observer in the page notes the time; both times are of
//    this machine's clock.
//
// Writes <dir>/pulls-bench.json (each event's start, end and difference in milliseconds; p50, p95 and max, by nearest rank, of
// all and of each kind) and prints it without the events; exits 1 when an event did not arrive. --dir, what it needs and how to
// run it are as of live-bench.ts. The first close wakes the reconciler, whose first round imports the seed's project: that
// falls into the reading, as rounds do on homelab.

import { execFileSync } from 'node:child_process';
import { createHmac, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { BackfillStatus } from './inbound/backfill.ts';
import { arrivals, ATLAS, LIMIT, pauses, percentile, service, sleep, stop, TSX, upload, type Shown, type Written } from './live-bench.ts';
import { PULLS_REPO, type PullsFile } from './test-service.ts';
import { ask, peerReading } from './write/client.ts';

const DAY = 86_400;
/** The pull request whose row is open on the page, with its checks one by one. */
const MAIN = 100;

export type Kind = 'pull_request' | 'check_run';
/** What of the page an event alone brings about: an element, with `text` in it. */
export interface Look { at: string; text?: string }
/** `body`: the delivery's, but for its repository, with GitHub's times at `now`. */
export interface Step { seq: number; kind: Kind; look: Look; body(now: string): Record<string, unknown> }

const row = (number: number) => `li[data-pull="koine#${number}"]`;
const sha = (n: number) => String(n).padStart(40, '0');

const pull = (number: number, head: number, now: string, { draft = false, closed = false } = {}) => ({
  number, state: closed ? 'closed' : 'open', draft, merged_at: null, merge_commit_sha: null, updated_at: now, closed_at: closed ? now : null,
  head: { sha: sha(head), ref: `bench-${number}`, repo: { full_name: PULLS_REPO } }, base: { repo: { full_name: PULLS_REPO } },
});
const check = (id: number, name: string, head: number, now: string, conclusion: string | null) => ({
  id, name, head_sha: sha(head), status: conclusion === null ? 'in_progress' : 'completed', conclusion, started_at: now, completed_at: conclusion === null ? null : now,
});

/**
 * The events, in rounds of eight. Each round has a pull request and checks of its own (`a…`, `b…`), so that what an event is
 * looked for by was not on the page before. The two kinds alternate, but for two checks in the middle and two pull requests
 * where the rounds meet: every tenth pause is a long one, and would else always fall to the same kind.
 */
export function steps(count: number): Step[] {
  return Array.from({ length: count }, (_, i) => {
    const round = Math.floor(i / 8) + 1;
    const other = MAIN + round;
    const [a, b] = [`a${round}`, `b${round}`];
    const pr = (action: string, look: Look, of: (now: string) => object) => ({ kind: 'pull_request' as const, look, body: (now: string) => ({ action, pull_request: of(now) }) });
    const run = (action: string, name: string, state: string, of: (now: string) => object) => ({
      kind: 'check_run' as const, look: { at: `${row(MAIN)} [data-run="${name}"][data-state="${state}"]` }, body: (now: string) => ({ action, check_run: of(now) }),
    });
    const all = [
      pr('opened', { at: row(other) }, now => pull(other, 1000 + round, now, { draft: true })),
      run('created', a, 'running', now => check(10 * round, a, round - 1, now, null)),
      pr('ready_for_review', { at: `${row(other)} [data-cell="merge"]`, text: '检查还没开始' }, now => pull(other, 1000 + round, now)),
      run('completed', a, 'failed', now => check(10 * round, a, round - 1, now, 'failure')),
      run('completed', a, 'passed', now => check(10 * round + 1, a, round - 1, now, 'success')), // run again: a larger id
      pr('synchronize', { at: `${row(MAIN)}[data-ci="unknown"]` }, now => pull(MAIN, round, now)), // no check of the new head yet
      run('created', b, 'running', now => check(10 * round + 2, b, round, now, null)),
      pr('closed', { at: `ul:not(:has(${row(other)})) > ${row(MAIN)}` }, now => pull(other, 1000 + round, now, { closed: true })),
    ];
    return { seq: i + 1, ...all[i % 8] };
  });
}

const reading = (events: readonly { ms: number | null }[]) => {
  const ms = events.flatMap(e => (e.ms === null ? [] : [e.ms]));
  return { count: events.length, missing: events.length - ms.length, p50: percentile(ms, 0.5), p95: percentile(ms, 0.95), max: percentile(ms, 1) };
};

/** The reading of all events, and of each kind. */
export function summary(events: readonly { kind: Kind; ms: number | null }[]) {
  const of = (kind: Kind) => reading(events.filter(e => e.kind === kind));
  return { ...reading(events), pull_request: of('pull_request'), check_run: of('check_run') };
}

// A string: this program has no DOM types. `arm` is false when the page shows already what is looked for.
const OBSERVE = `(() => {
  const bench = (window.pullsBench = { looks: [], shown: [] });
  const there = look => [...document.querySelectorAll(look.at)].some(e => e.textContent.includes(look.text ?? ''));
  bench.arm = look => !there(look) && bench.looks.push(look) > 0;
  new MutationObserver(() => {
    const at = Date.now();
    const look = bench.looks.findLast(there);
    if (!look) return;
    bench.shown.push({ seq: look.seq, at });
    bench.looks = bench.looks.filter(l => l.seq > look.seq);
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
})()`;

const timeNow = () => `${new Date().toISOString().slice(0, 19)}Z`;

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s pulls:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>]`);
  process.exit(2);
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' } } });
  if (!values.dir) usage('--dir is required');
  const given = path.resolve(values.dir);
  if (existsSync(given) && readdirSync(given).length > 0) usage(`${given} is not empty`);
  const site = path.resolve(values.site ?? path.join(ATLAS, 'dist'));
  if (!existsSync(path.join(site, 'index.html'))) usage(`${site} holds no index.html: build the site first (npm run build)`);
  const count = Number(values.count ?? 40);
  const seed = Number(values.seed ?? 20261224);
  if (!Number.isSafeInteger(count) || count < 1) usage('--count is a positive integer');
  if (!Number.isSafeInteger(seed) || seed < 0) usage('--seed is an integer of at least 0');
  mkdirSync(given, { recursive: true, mode: 0o700 });
  const dir = realpathSync(given);
  if (Buffer.byteLength(dir) > 90) usage(`${dir} is too long for the service's sockets`);
  const data = path.join(dir, 'data');
  execFileSync(TSX, ['scripts/write-fixture-bundle.ts', data], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
  // The agent answers a process whose working directory is a koine worktree under --worktrees.
  const worktree = path.join(dir, 'w', 'koine', '0.4-pulls-bench');
  mkdirSync(worktree, { recursive: true });
  const readPeer = peerReading();
  const file = path.join(dir, 'pulls.json');
  const github = (value: PullsFile) => {
    writeFileSync(`${file}.new`, JSON.stringify(value));
    renameSync(`${file}.new`, file); // the stand-in reads it at each request
  };
  github({ repos: { [PULLS_REPO]: { pulls: [pull(MAIN, 0, timeNow())], checks: { [sha(0)]: [check(1, 'build', 0, timeNow(), 'success')] } } } });

  const { child, ready } = service([
    '--dir', path.join(dir, 's'), '--state', 'koine:0.3:影子', '--worktrees', path.join(dir, 'w'), '--every', '30', '--site', site,
    '--reconcile', '--poll', '3600', '--pulls', file, '--inbound', '--seed', path.join(ATLAS, 'tests', 'fixtures', 'test-service', 'seed'),
  ], path.join(dir, 'service.log'));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void stop(child).then(() => process.exit(1)));
  try {
    const at = (await ready) as Awaited<typeof ready> & { hooks: string; hooksSecret: string };
    const secret = readFileSync(at.hooksSecret, 'utf8');
    await upload(at.server, readFileSync(path.join(dir, 's', 'upload-token'), 'utf8'), data, dir);
    /** What keeps the backfill from GitHub, as the agent says it. */
    const limited = async () => {
      const answer = await ask({ socket: at.socket, agentUid: process.getuid!(), readPeer, timeoutMs: LIMIT }, { op: 'status', actor: { session: 'project', label: 'bench' } });
      return (answer.inbound as { backfill?: BackfillStatus } | undefined)?.backfill?.github;
    };
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } });
      await page.goto(new URL('/prs', at.pages).href, { timeout: LIMIT });
      await page.locator(`${row(MAIN)} button[aria-expanded]`).click({ timeout: LIMIT });
      await page.locator(`${row(MAIN)} [data-run="build"]`).waitFor({ timeout: LIMIT });

      process.chdir(worktree);
      github({ fail: { status: 403, headers: { 'retry-after': String(DAY) } } });
      let limit = await limited();
      for (const end = Date.now() + LIMIT; !limit; limit = await limited()) {
        if (Date.now() > end) throw new Error('the backfill did not meet the rate limit');
        await sleep(500);
      }
      await page.evaluate(OBSERVE);

      const all = steps(count);
      const waits = pauses(seed, count);
      const sent: Written[] = [];
      for (const [i, step] of all.entries()) {
        await sleep(waits[i]);
        if (!(await page.evaluate(`pullsBench.arm(${JSON.stringify({ seq: step.seq, ...step.look })})`))) throw new Error(`event ${step.seq}: the page shows it before it is sent`);
        const body = JSON.stringify({ ...step.body(timeNow()), repository: { full_name: PULLS_REPO } });
        const headers = {
          'content-type': 'application/json', 'x-github-event': step.kind, 'x-github-delivery': randomUUID(),
          'x-hub-signature-256': `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`,
        };
        const start = Date.now();
        const res = await fetch(`${at.hooks}/github`, { method: 'POST', body, headers, signal: AbortSignal.timeout(LIMIT) });
        const answer = await res.text();
        if (res.status !== 202 || (JSON.parse(answer) as { changed?: number }).changed !== 1) throw new Error(`event ${step.seq} was not taken: ${res.status} ${answer}`);
        sent.push({ seq: step.seq, start });
      }
      const shown = async () => (await page.evaluate('pullsBench.shown')) as Shown[];
      for (const end = Date.now() + LIMIT; Date.now() < end && ((await shown()).at(-1)?.seq ?? 0) < count; ) await sleep(200);
      const last = await limited();
      if (last?.tries !== limit.tries || last.since !== limit.since) throw new Error(`the backfill asked GitHub again: ${JSON.stringify([limit, last])}`);

      const events = arrivals(sent, await shown()).map((e, i) => ({ ...e, kind: all[i].kind }));
      const report = { seed, ...summary(events), node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length, platform: `${os.platform()} ${os.release()}` };
      writeFileSync(path.join(dir, 'pulls-bench.json'), `${JSON.stringify({ ...report, events }, null, 2)}\n`);
      console.log(JSON.stringify(report));
      if (report.missing > 0) process.exitCode = 1;
    } finally {
      await browser.close();
    }
  } finally {
    await stop(child);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch(e => {
    console.error(`pulls bench: ${(e as Error).stack ?? (e as Error).message}`);
    process.exit(1);
  });
}
