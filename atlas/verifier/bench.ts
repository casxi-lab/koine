// How long a command takes from the owner's click to its result on the page (koine/0.4/A02/T00 D3), on this machine:
//
//   npm run build
//   npm run -s commands:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>] [--sessions <n>]
//
// 1. The atlas server with --site (default dist/), a new ledger and the fixture bundle; the ledger has a batch that can be
//    opened and questions that wait for an answer. Beside it, as on the Mac, a ledger agent with its files and its second
//    socket, and a verifier with a registered passkey, which fetches from the server (loop.ts) and writes through the agent.
// 2. Headless Chromium opens /commands behind the login header, with that passkey on a virtual authenticator: what it takes
//    a person to confirm with a face or a finger is not in the reading.
// 3. --count commands (default 40), after the pauses of ledger/live-bench.ts from --seed: up to 4 seconds, and every 10th
//    longer than the 25 seconds the server holds the verifier's request for. In turn a batch is opened, taken back, and two
//    questions are answered. With --sessions <n> a session writes n events a minute through the same agent meanwhile.
// 4. For each: from the click on 签名并发送 until the page shows its result, both noted by the page itself.
//
// At the end the ledger holds one signed event for each command, or it exits 1.
//
// Writes <dir>/commands-bench.json (each command's number, kind, result, start and difference in milliseconds; p50, p95 and
// max, by nearest rank) and prints it without the commands; exits 1 when one has no result, another than it should have, or
// p95 is over 10 seconds. --dir must be new or empty. Needs the temporary PostgreSQL (README, Local PostgreSQL),
// `npm ci` in verifier/ and Playwright's Chromium. It is a reading of one machine at one time: run it through the heavy-jobs
// lock, alone.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { httpServer } from '../ledger/agent/server.ts';
import { ATLAS, LIMIT, pauses, sleep, summary, TSX, upload } from '../ledger/live-bench.ts';
import { secretFile, startLedgerServer, stopProcess } from '../ledger/local-server.ts';
import { type Key, saveKeys } from './keys.ts';
import { fetchCommands, serverOf } from './loop.ts';
import { createLogs } from './state.ts';
import { AgentRig } from './tests/agent.ts';
import { writesLong } from './tests/rig.ts';
import { Verifier } from './verifier.ts';

const SPEC = fileURLToPath(new URL('../tests/fixtures/ledger/spec.json', import.meta.url));
const MOST = 10_000;
/** A task of the fixture bundle whose first batch is done, and the one before it. */
const TASK = 'kalyx/0.2/F03/T01', BEFORE = 'kalyx/0.2/F03/T00';

/** The events of a new ledger: that task between two batches, and `n` questions; the verifier takes only a question that its agent has signed. */
function events(n: number, sign: AgentRig['sign']): Record<string, unknown>[] {
  const at = new Date().toISOString().replace(/\.\d+Z$/, 'Z'), last = new Map<string, number>();
  const ev = (type: string, subject: string, payload: Record<string, unknown>) => ({ type, subject, payload });
  const confirm = (task: string, claim: string, values: Record<string, unknown> = {}) => ev('claim.confirm', task, { claim, record: `progress/history/kalyx/2026-11-12-${task.slice(-7).replace('/', '-').toLowerCase()}-${claim}.md`, values, commit: 'c'.repeat(40) });
  return [
    confirm(BEFORE, 'start'), confirm(BEFORE, 'checked', { criteria_checked: ['D1', 'D2'] }), confirm(BEFORE, 'close', { result: 'PASS' }), confirm(TASK, 'start'),
    ...Array.from({ length: n }, (_, i) => ev('decision.open', `OD-D${600 + i}`, { question: `第 ${i + 1} 个问题？`, options: ['甲', '乙'], tasks: [], criteria: [], asked_by: 'bench' })),
  ].map((e, i) => {
    const expect = last.get(e.subject) ?? 0;
    last.set(e.subject, i + 1);
    return sign({ ...e, id: `bench-${String(i + 1).padStart(6, '0')}-${e.type}`, project: e.type === 'decision.open' ? 'koine' : 'kalyx', expect, mode: 'ledger', source: 'session', actor: { session: 'project', label: 'bench' }, at });
  });
}

/** A passkey that the browser signs with and the verifier has registered. */
function passkey() {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y } = publicKey.export({ format: 'jwk' });
  const id = randomBytes(16);
  const cose = Buffer.concat([Buffer.from('a5010203262001215820', 'hex'), Buffer.from(x!, 'base64url'), Buffer.from('225820', 'hex'), Buffer.from(y!, 'base64url')]);
  const key: Key = { name: 'k1', id: id.toString('base64url'), publicKey: cose.toString('base64url'), backupEligible: false, label: 'bench', added: new Date().toISOString() };
  return { key, credential: { credentialId: id.toString('base64'), isResidentCredential: true, rpId: 'localhost', userHandle: randomBytes(16).toString('base64'), signCount: 0, privateKey: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64') } };
}

// A string: this program has no DOM types. The commands in the order they came to the page, each with the click before it.
const OBSERVE = `(() => {
  const bench = (window.commandsBench = []);
  let start;
  addEventListener('click', e => { if (e.target.closest('button')?.textContent === '签名并发送') start = Date.now(); }, true);
  const look = () => {
    const at = Date.now();
    for (const e of document.querySelectorAll('[data-command]')) {
      const number = e.getAttribute('data-command'), status = e.getAttribute('data-status');
      let one = bench.find(b => b.number === number);
      if (!one) bench.push((one = { number, start }));
      if (!one.end && ['accepted', 'refused', 'voided', 'withdrawn'].includes(status)) Object.assign(one, { end: at, status, said: e.querySelector('[data-cell="said"]').textContent });
    }
  };
  new MutationObserver(look).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-status'] });
})()`;
interface Seen { number: string; start: number; end?: number; status?: string; said?: string }

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s commands:bench -- --dir <new directory> [--site <built site>] [--count <n>] [--seed <n>] [--sessions <n>]`);
  process.exit(2);
}

async function send(page: Page, count: number, seed: number): Promise<{ kind: string; seen?: Seen }[]> {
  const all: { kind: string; seen?: Seen }[] = [];
  const seen = async (n: number) => ((await page.evaluate('window.commandsBench')) as Seen[])[n];
  let batch = '', asked = 0;
  for (const [i, pause] of pauses(seed, count).entries()) {
    await sleep(pause);
    const kind = ['advance', 'withdraw', 'answer', 'answer'][i % 4];
    if (kind === 'advance') await page.locator(`[data-advance="${TASK}"]`).getByRole('button', { name: /^开第/ }).click({ timeout: LIMIT });
    else if (kind === 'withdraw') await page.locator(`[data-command="${batch}"]`).getByRole('button', { name: '撤销' }).click({ timeout: LIMIT });
    else {
      const card = page.locator(`[data-question="OD-D${600 + asked++}"]`);
      await card.getByRole('button', { name: '回答' }).click({ timeout: LIMIT });
      await card.getByRole('checkbox').first().check();
      await card.getByRole('button', { name: '看一遍再签' }).click();
    }
    await page.getByTestId('confirm').getByRole('button', { name: '签名并发送' }).click({ timeout: LIMIT });
    for (const until = Date.now() + LIMIT; Date.now() < until && !(await seen(i))?.end; ) await sleep(50);
    all.push({ kind, seen: await seen(i) });
    if (kind === 'advance') batch = all[i].seen?.number ?? '';
    if (!all[i].seen?.end) break; // those that follow would be measured behind this one
  }
  return all;
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, site: { type: 'string' }, count: { type: 'string' }, seed: { type: 'string' }, sessions: { type: 'string', default: '0' } } });
  if (!values.dir) usage('--dir is required');
  if (existsSync(values.dir) && readdirSync(values.dir).length > 0) usage(`${values.dir} is not empty`);
  const site = path.resolve(values.site ?? path.join(ATLAS, 'dist'));
  if (!existsSync(path.join(site, 'index.html'))) usage(`${site} holds no index.html: build the site first (npm run build)`);
  const count = Number(values.count ?? 40), seed = Number(values.seed ?? 20270115), sessions = Number(values.sessions);
  if (!(sessions >= 0)) usage('--sessions is a number of at least 0');
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(seed) || seed < 0) usage('--count is a positive integer, --seed an integer of at least 0');
  mkdirSync(values.dir, { recursive: true, mode: 0o700 });
  const dir = realpathSync(values.dir), state = path.join(dir, 'verifier');
  mkdirSync(state, { mode: 0o700 });

  const source = path.join(dir, 'data-bundle');
  execFileSync(TSX, ['scripts/write-fixture-bundle.ts', source], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
  const server = await startLedgerServer({ dir, spec: SPEC, site, commands: true, quiet: true });
  const ends: (() => unknown)[] = [() => stopProcess(server.child)];
  const end = async () => {
    for (const f of ends.splice(0).reverse()) await f();
  };
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => void end().then(() => process.exit(1)));
  try {
    await upload(server.upload, readFileSync(path.join(dir, 'upload-token'), 'utf8'), source, dir);
    const homelab = httpServer(server.upload, server.ledgerToken, { timeoutMs: LIMIT });
    mkdirSync(path.join(dir, 'agent'), { mode: 0o700 });
    const agent = await new AgentRig(homelab, path.join(dir, 'agent')).start();
    ends.push(() => agent.close());
    const stored = await homelab.post(events(Math.ceil(count / 2), e => agent.sign(e)));
    if (stored.status !== 200 || stored.results.some(r => r.status !== 201)) throw new Error(`the ledger did not take the events: ${JSON.stringify(stored).slice(0, 500)}`);

    const { origin, token } = server.commands!;
    const { key, credential } = passkey();
    createLogs(state);
    saveKeys(state, [key]);
    writesLong(state);
    const config = { state, rpId: 'localhost', origins: [origin], enrolOrigin: origin, server: server.upload, tokenFile: secretFile(path.join(dir, 'verifier-token'), token) };
    const verifier = new Verifier({ config, ledger: agent.ledger({ log: line => console.error(`verifier: ${line}`) }) });
    const stop = new AbortController();
    const fetching = fetchCommands({ verifier, ...serverOf(config), log: line => console.error(`verifier: ${line}`) }, stop.signal);
    ends.push(async () => {
      stop.abort();
      await fetching;
      verifier.close();
    });

    const browser = await chromium.launch();
    ends.push(() => browser.close());
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'zh-CN', extraHTTPHeaders: { 'X-authentik-username': 'bench' } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('WebAuthn.enable');
    const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
      options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
    });
    await cdp.send('WebAuthn.addCredential', { authenticatorId, credential });
    await page.goto(`${origin}/commands`, { timeout: LIMIT });
    await page.locator('[data-question]').first().waitFor({ timeout: LIMIT });
    await page.evaluate(OBSERVE);

    let written = 0, session = Promise.resolve();
    const writing = sessions > 0 ? setInterval(() => {
      session = session.then(() => agent.session('task.resume', 'koine/0.4/A02/T00', { basis: 'bench' })).then(a => void (a.ok && written++));
    }, 60_000 / sessions) : undefined;
    const all = await send(page, count, seed);
    clearInterval(writing);
    await session;
    await agent.agent.refresh();
    const held = new Set(agent.signed().map(e => e.id)), absent = all.filter(({ seen }) => !held.has(seen?.number)).length;
    const commands = all.map(({ kind, seen }) => ({ kind, number: seen?.number, status: seen?.status, said: seen?.said, start: seen?.start, ms: seen?.end ? seen.end - seen.start : null }));
    const wrong = commands.filter(c => c.ms !== null && c.status !== 'accepted').length;
    const read = summary(commands);
    const report = {
      count, seed, sent: commands.length, wrong, absent, sessions: written, ...read, node: process.version, cpu: os.cpus()[0]?.model, cpus: os.cpus().length, load: os.loadavg().map(x => Math.round(x)), platform: `${os.platform()} ${os.release()}`,
    };
    writeFileSync(path.join(dir, 'commands-bench.json'), `${JSON.stringify({ ...report, commands }, null, 2)}\n`);
    console.log(JSON.stringify(report));
    if (commands.length < count || read.missing > 0 || wrong > 0 || absent > 0 || read.p95 > MOST) process.exitCode = 1;
  } finally {
    await end();
  }
}

main().catch(e => {
  console.error(`commands bench: ${(e as Error).stack ?? (e as Error).message}`);
  process.exit(1);
});
