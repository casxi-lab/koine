// The ledger's test service (koine/0.3/A05/T00 D4, inventory row 79): one command starts, on this
// machine, the atlas server with a new ledger, the ledger agent with a test key, and the export to a
// temporary koine repository, for koine/0.3/A03/T01 D5 and koine/0.3/A05/T01 D5 to run against:
//
//   npm run -s ledger:test-service -- --dir <new directory> [--state <project>:<stage>:<state> …]
//                                     [--worktrees <dir>] [--every <seconds>]
//
// --dir must not exist or be empty, and short (the socket is <dir>/sock/s; macOS allows 104 bytes).
// Everything lives in it and stays after the service stops: the server's data and ledger file
// (ledger.db), the tokens, the test key (key.pem; its public half is the only row of the temporary
// koine's atlas/ledger/keys/), the temporary koine (origin.git: main holds this checkout's
// metadata.md, tracking.md with the --state rows in its effectivity table, default koine:0.3:影子,
// and the key directory), the agent's clone of it (koine/), the export's clone (export/), whose
// pushes land in origin.git's `ledger`, and the agent's state. --worktrees is where the writing tool
// must run (default: the worktrees root two levels above this checkout); --every is the export's
// interval (default 2 seconds).
//
// When everything listens it prints one JSON line on stdout: { ready, socket, server, pages, origin,
// export, owner, worktrees }. The logs of the server and the agent go to stderr. SIGINT or SIGTERM
// stops both; if one of them exits, the other is stopped and the service exits 1. Needs python3,
// git and the native module (`npm run -s native:build`).

import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { publicPem } from './export/keys.ts';
import { fixtureText } from './fixtures.ts';
import { PEERCRED_PATH } from './agent/socket.ts';
import { ledgerSpec } from './spec-json.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));
const ROOT = path.resolve(ATLAS, '..');
const STATE = /^([a-z][a-z0-9-]*):([0-9]+\.[0-9]+):(影子|台账|已回退)$/;

const log = (m: string) => process.stderr.write(`test-service: ${m}\n`);

function usage(message: string): never {
  console.error(`${message}\nusage: npm run -s ledger:test-service -- --dir <new directory> [--state <project>:<stage>:<state> …] [--worktrees <dir>] [--every <seconds>]`);
  process.exit(2);
}

/** tracking.md with `rows` in the effectivity table (T55). */
export function withEffectivity(tracking: string, rows: readonly string[]): string {
  const lines = tracking.split('\n');
  const at = lines.findIndex(l => l === '## 台账生效表');
  const sep = lines.findIndex((l, i) => i > at && l === '| --- | --- | --- |');
  if (at === -1 || sep === -1) throw new Error('tracking.md has no effectivity table');
  lines.splice(sep + 1, 0, ...rows);
  return lines.join('\n');
}

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, {
  cwd, encoding: 'utf8',
  env: { ...process.env, GIT_AUTHOR_NAME: 'test service', GIT_AUTHOR_EMAIL: 'test-service@koine.invalid', GIT_COMMITTER_NAME: 'test service', GIT_COMMITTER_EMAIL: 'test-service@koine.invalid' },
});

function secret(file: string, text: string): string {
  writeFileSync(file, text, { mode: 0o600 });
  chmodSync(file, 0o600);
  return file;
}

/** Start `cmd`; resolve with the first match of `ready` in its stderr, reject if it exits first or after `ms`. */
function start(name: string, cmd: string, args: string[], o: { cwd: string; env: NodeJS.ProcessEnv }, ready: RegExp, ms = 60_000): Promise<{ child: ChildProcess; match: RegExpMatchArray }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: o.cwd, env: o.env, stdio: ['ignore', 'ignore', 'pipe'] });
    let seen = '';
    let done = false;
    const timer = setTimeout(() => {
      done = true;
      child.kill('SIGKILL');
      reject(new Error(`${name} did not get ready within ${ms} ms:\n${seen}`));
    }, ms);
    child.stderr!.setEncoding('utf8').on('data', (x: string) => {
      for (const line of x.split('\n').filter(Boolean)) process.stderr.write(`${name}: ${line}\n`);
      if (done) return;
      seen += x;
      const m = seen.match(ready);
      if (m) {
        done = true;
        clearTimeout(timer);
        resolve({ child, match: m });
      }
    });
    child.on('exit', code => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(new Error(`${name} exited ${code} before it was ready:\n${seen}`));
    });
  });
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { dir: { type: 'string' }, state: { type: 'string', multiple: true }, worktrees: { type: 'string' }, every: { type: 'string' } } });
  if (!values.dir) usage('--dir is required');
  const dir = path.resolve(values.dir);
  if (existsSync(dir) && readdirSync(dir).length > 0) usage(`${dir} is not empty`);
  if (Buffer.byteLength(path.join(dir, 'sock', 's')) > 100) usage(`${dir} is too long for a socket path`);
  const states = values.state ?? ['koine:0.3:影子'];
  for (const s of states) if (!STATE.test(s)) usage(`--state ${s} is not <project>:<stage>:影子|台账|已回退`);
  const every = Number(values.every ?? 2);
  if (!Number.isInteger(every) || every < 1 || every > 30) usage('--every is 1 to 30 seconds');
  if (!existsSync(PEERCRED_PATH)) usage(`${PEERCRED_PATH} is not built: npm run -s native:build`);
  const worktrees = realpathSync(values.worktrees ?? path.resolve(ROOT, '..', '..'));

  mkdirSync(dir, { recursive: true, mode: 0o700 });
  chmodSync(dir, 0o700);
  for (const d of ['tmp', 'site', 'data']) mkdirSync(path.join(dir, d), { mode: 0o700 });
  chmodSync(path.join(dir, 'tmp'), 0o700);
  mkdirSync(path.join(dir, 'sock'));
  chmodSync(path.join(dir, 'sock'), 0o750);
  writeFileSync(path.join(dir, 'site', 'index.html'), '<!doctype html><title>ledger test service</title>\n');
  const uploadToken = secret(path.join(dir, 'upload-token'), randomBytes(24).toString('hex'));
  const ledgerToken = secret(path.join(dir, 'ledger-token'), randomBytes(24).toString('hex'));
  const { privateKey } = generateKeyPairSync('ed25519');
  const keyFile = secret(path.join(dir, 'key.pem'), privateKey.export({ type: 'pkcs8', format: 'pem' }) as string);

  // The temporary koine: main with this checkout's pages, the --state rows and the test key.
  const metadata = readFileSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), 'utf8');
  const tracking = readFileSync(path.join(ROOT, 'docs', 'governance', 'tracking.md'), 'utf8');
  const { spec: table } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
  if (!table) throw new Error('metadata.md gives no table spec');
  writeFileSync(path.join(dir, 'spec.json'), fixtureText(ledgerSpec(table)));
  const seed = path.join(dir, 'seed');
  mkdirSync(path.join(seed, 'docs', 'governance'), { recursive: true });
  mkdirSync(path.join(seed, 'atlas', 'ledger', 'keys'), { recursive: true });
  cpSync(path.join(ROOT, 'docs', 'governance', 'metadata.md'), path.join(seed, 'docs', 'governance', 'metadata.md'));
  writeFileSync(path.join(seed, 'docs', 'governance', 'tracking.md'), withEffectivity(tracking, states.map(s => {
    const [, project, stage, state] = STATE.exec(s)!;
    return `| ${project} | ${stage} | ${state} |`;
  })));
  writeFileSync(path.join(seed, 'atlas', 'ledger', 'keys', 'keys.tsv'), 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\tthe test service\'s key\n');
  writeFileSync(path.join(seed, 'atlas', 'ledger', 'keys', 'test.pem'), publicPem(privateKey));
  git(seed, 'init', '-q', '-b', 'main');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'test service: koine main');
  git(dir, 'clone', '-q', '--bare', seed, 'origin.git');
  git(dir, 'clone', '-q', 'origin.git', 'koine');
  git(dir, 'clone', '-q', '--bare', 'origin.git', 'export');
  chmodSync(path.join(dir, 'export'), 0o700);

  const children: ChildProcess[] = [];
  let stopping = false;
  const stop = (code: number) => {
    stopping = true;
    for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGTERM');
    setTimeout(() => {
      for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill('SIGKILL');
      process.exit(code);
    }, 3000).unref();
    if (children.every(c => c.exitCode !== null || c.signalCode !== null)) process.exit(code);
  };
  process.on('SIGINT', () => stop(0));
  process.on('SIGTERM', () => stop(0));
  const watch = (name: string, c: ChildProcess) => {
    children.push(c);
    c.on('exit', code => {
      if (stopping) {
        if (children.every(x => x.exitCode !== null || x.signalCode !== null)) process.exit(0);
        return;
      }
      log(`${name} exited ${code}; stopping`);
      stop(1);
    });
  };

  try {
    const server = await start('server', 'python3', [
      '-m', 'atlas_server', 'serve', '--site', path.join(dir, 'site'), '--data', path.join(dir, 'data'), '--bind', '127.0.0.1', '--port', '0', '--upload-port', '0',
      '--token-file', uploadToken, '--ledger-db', path.join(dir, 'ledger.db'), '--ledger-token-file', ledgerToken, '--ledger-spec', path.join(dir, 'spec.json'), '--ledger-init',
    ], { cwd: path.join(ATLAS, 'deploy'), env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' } }, /pages on 127\.0\.0\.1:([0-9]+), upload on 127\.0\.0\.1:([0-9]+)/);
    watch('server', server.child);
    const [, pages, upload] = server.match;
    const bundle = path.join(dir, 'agent.mjs');
    execFileSync(process.execPath, [path.join(ATLAS, 'ledger', 'agent', 'bundle.mjs'), bundle], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
    const socket = path.join(dir, 'sock', 's');
    const config = path.join(dir, 'config.json');
    writeFileSync(config, JSON.stringify({
      socket, owner: process.getuid!(), worktrees, server: `http://127.0.0.1:${upload}`, tokenFile: ledgerToken, keyFile,
      state: path.join(dir, 'state'), koine: path.join(dir, 'koine'), peercred: PEERCRED_PATH,
      export: { repo: path.join(dir, 'export'), everySeconds: every, name: 'test service export', email: 'test-service@koine.invalid' },
    }, null, 2));
    chmodSync(config, 0o644);
    const agent = await start('agent', process.execPath, [bundle, '--config', config], { cwd: dir, env: { PATH: process.env.PATH ?? '/usr/bin:/bin', TMPDIR: path.join(dir, 'tmp') } }, /listening on /);
    watch('agent', agent.child);
    process.stdout.write(`${JSON.stringify({
      ready: true, socket, server: `http://127.0.0.1:${upload}`, pages: `http://127.0.0.1:${pages}`, origin: path.join(dir, 'origin.git'), export: path.join(dir, 'export'),
      owner: process.getuid!(), worktrees,
    })}\n`);
  } catch (e) {
    log((e as Error).message);
    stop(1);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch(e => {
    log((e as Error).message);
    process.exit(1);
  });
}
