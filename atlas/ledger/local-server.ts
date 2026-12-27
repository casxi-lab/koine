// Processes of the ledger's tools on this machine (the test service, the rebuild's tests and the
// bench): start a process and wait for a line on its stderr, and start the atlas server with a new
// ledger on the loopback (temporary ports, a new schema in the temporary PostgreSQL 17 that
// ATLAS_LEDGER_TEST_PG and ATLAS_LEDGER_TEST_PG_PASSWORD name, deploy/pgtemp.py; its own tokens).
// Without that PostgreSQL, or without the driver in deploy/.pydeps, starting a server is a usage error
// that says what to do; nothing is skipped. Nothing here waits on a process synchronously; every wait
// has a time limit.

import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

/** A file only its owner may read. */
export function secretFile(file: string, text: string): string {
  writeFileSync(file, text, { mode: 0o600 });
  chmodSync(file, 0o600);
  return file;
}

/** Start `cmd`; resolve with the first match of `ready` in its stderr, reject if it exits first or after `ms`. */
export function startProcess(name: string, cmd: string, args: string[], o: { cwd: string; env: NodeJS.ProcessEnv; quiet?: boolean }, ready: RegExp, ms = 60_000): Promise<{ child: ChildProcess; match: RegExpMatchArray }> {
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
      if (!o.quiet) for (const line of x.split('\n').filter(Boolean)) process.stderr.write(`${name}: ${line}\n`);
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

/** The variables that name the temporary PostgreSQL's connection string and password files (deploy/pgtemp.py). */
export const TEST_PG = 'ATLAS_LEDGER_TEST_PG';
export const TEST_PG_PASSWORD = 'ATLAS_LEDGER_TEST_PG_PASSWORD';
const DEPLOY = path.join(ATLAS, 'deploy');
const PYDEPS = path.join(DEPLOY, '.pydeps');
const HOW = 'start one with `python3 deploy/pgtemp.py start --dir <new directory>` in atlas/ and export the two lines it prints '
  + '(atlas/README.md, Local PostgreSQL)';

/** A local server cannot start: no PostgreSQL 17 or no driver, and what to do. */
export class UsageError extends Error {}

const checked = new Map<string, Promise<void>>();

/**
 * The temporary PostgreSQL that `env` names, checked once per process (deploy/pgtemp.py check: it answers,
 * is PostgreSQL 17 and in UTF8), with the driver in deploy/.pydeps; rejects with a UsageError otherwise.
 */
export function ledgerTestPg(env: NodeJS.ProcessEnv = process.env): Promise<{ conninfo: string; password: string }> {
  const conninfo = env[TEST_PG];
  const password = env[TEST_PG_PASSWORD];
  if (!conninfo || !password) return Promise.reject(new UsageError(`${!conninfo ? TEST_PG : TEST_PG_PASSWORD} is not set: the ledger's local server needs a temporary PostgreSQL 17; ${HOW}`));
  if (!existsSync(PYDEPS)) {
    return Promise.reject(new UsageError(`${PYDEPS} does not exist: install the driver with \`python3 -m pip install --require-hashes `
      + '--only-binary=:all: --no-deps --no-cache-dir --target deploy/.pydeps -r deploy/requirements.txt` in atlas/'));
  }
  const key = `${conninfo}\0${password}`;
  if (!checked.has(key)) {
    checked.set(key, new Promise<void>((resolve, reject) => {
      execFile('python3', [path.join(DEPLOY, 'pgtemp.py'), 'check'], { cwd: DEPLOY, env: serverEnv(env), timeout: 30_000, encoding: 'utf8' }, (e, _out, err) => {
        if (!e) return resolve();
        checked.delete(key);
        reject(new UsageError(err.trim().replace(/^pgtemp\.py: /, '') || `deploy/pgtemp.py check failed: ${e.message}`));
      });
    }));
  }
  return checked.get(key)!.then(() => ({ conninfo, password }));
}

/** The server's environment: the driver from deploy/.pydeps, its binary implementation. */
function serverEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return { ...env, PYTHONDONTWRITEBYTECODE: '1', PYTHONPATH: PYDEPS, PSYCOPG_IMPL: 'binary' };
}

export interface LocalServer {
  child: ChildProcess;
  /** The upload port's URL (the ledger's write paths). */
  upload: string;
  /** The pages port's URL. */
  pages: string;
  ledgerTokenFile: string;
  ledgerToken: string;
  /** The ledger's schema in the temporary PostgreSQL (`t_` and a random string; the instance is thrown away whole). */
  schema: string;
  /** With `hooks`: the hooks port's URL and the file with the webhook's secret (deploy/README.md, GitHub's events). */
  hooks?: { url: string; secretFile: string };
  /** With `commands`: the origin a command may be sent from, and the verifier's token. */
  commands?: { origin: string; token: string };
}

/** A port nobody listens on now. */
const freePort = () => new Promise<number>((resolve, reject) => {
  const s = createServer().once('error', reject);
  s.listen(0, '127.0.0.1', () => {
    const { port } = s.address() as AddressInfo;
    s.close(() => resolve(port));
  });
});

/**
 * The atlas server with a new ledger (a new schema of the temporary PostgreSQL, made with --ledger-init) under the
 * ledger spec `spec`; `env` (default this process's) names the PostgreSQL. `hooks`: the repositories, `owner/name`, whose
 * events it takes, on a hooks port of its own and from a backfill. `again`: a server of the same `dir` that
 * was stopped, started once more as it was: its ledger, its ports and its ledger token. `site`: a built site
 * (`npm run build`) to serve; without it the pages port has one empty page. `commands`: it takes the owner's commands from
 * its pages as opened at http://localhost, the one name without https on which a browser has passkeys. `python`: what
 * python3 is given in place of `-m atlas_server`, for a server that is changed.
 */
export async function startLedgerServer(o: { dir: string; spec: string; quiet?: boolean; env?: NodeJS.ProcessEnv; hooks?: readonly string[]; again?: LocalServer; site?: string; commands?: boolean; python?: readonly string[] }): Promise<LocalServer> {
  const env = o.env ?? process.env;
  const pg = await ledgerTestPg(env);
  for (const d of ['site', 'data']) mkdirSync(path.join(o.dir, d), { recursive: true, mode: 0o700 });
  writeFileSync(path.join(o.dir, 'site', 'index.html'), '<!doctype html><title>ledger</title>\n');
  const uploadToken = secretFile(path.join(o.dir, 'upload-token'), randomBytes(24).toString('hex'));
  const ledgerToken = o.again?.ledgerToken ?? randomBytes(24).toString('hex');
  const ledgerTokenFile = secretFile(path.join(o.dir, 'ledger-token'), ledgerToken);
  const schema = o.again?.schema ?? `t_${randomBytes(6).toString('hex')}`;
  const hooksSecret = o.hooks && secretFile(path.join(o.dir, 'hooks-secret'), randomBytes(24).toString('hex'));
  const port = (url: string | undefined) => (url === undefined ? '0' : new URL(url).port);
  // The origin has the port in it, so that is chosen before the start.
  const pagesPort = o.commands && !o.again ? String(await freePort()) : port(o.again?.pages);
  const commands = o.commands ? { origin: `http://localhost:${pagesPort}`, token: o.again?.commands?.token ?? randomBytes(24).toString('hex') } : undefined;
  const { child, match } = await startProcess('server', 'python3', [
    ...(o.python ?? ['-m', 'atlas_server']), 'serve', '--site', o.site ?? path.join(o.dir, 'site'), '--data', path.join(o.dir, 'data'), '--bind', '127.0.0.1',
    '--port', pagesPort, '--upload-port', port(o.again?.upload),
    '--token-file', uploadToken, '--ledger-pg', pg.conninfo, '--ledger-pg-password', pg.password, '--ledger-schema', schema,
    // Not for a ledger that is there already: a wrong schema is then an error, not a new ledger.
    ...(o.again ? [] : ['--ledger-init']),
    '--ledger-token-file', ledgerTokenFile, '--ledger-spec', o.spec,
    ...(hooksSecret ? ['--hooks-secret-file', hooksSecret, '--hooks-port', port(o.again?.hooks?.url), '--hooks-repos', o.hooks!.join(',')] : []),
    ...(commands ? ['--commands-token-file', secretFile(path.join(o.dir, 'commands-token'), commands.token), '--site-origins', commands.origin] : []),
  ], { cwd: DEPLOY, env: serverEnv(env), quiet: o.quiet }, /pages on 127\.0\.0\.1:([0-9]+), upload on 127\.0\.0\.1:([0-9]+), .*, hooks (?:off|on 127\.0\.0\.1:([0-9]+)), .*, ledger (.*)\n/);
  if (!match[4].startsWith(`${schema} seq `)) {
    await stopProcess(child);
    throw new UsageError(`the server started without its ledger (${match[4]}): is the PostgreSQL of ${TEST_PG} still running?`);
  }
  return { child, pages: `http://127.0.0.1:${match[1]}`, upload: `http://127.0.0.1:${match[2]}`, ledgerTokenFile, ledgerToken, schema, ...(hooksSecret ? { hooks: { url: `http://127.0.0.1:${match[3]}`, secretFile: hooksSecret } } : {}), ...(commands ? { commands } : {}) };
}

/** Stop a child: SIGTERM, then SIGKILL after `ms`; resolves when it has exited. */
export function stopProcess(c: ChildProcess, ms = 5000): Promise<void> {
  return new Promise(resolve => {
    if (c.exitCode !== null || c.signalCode !== null) return resolve();
    const timer = setTimeout(() => c.kill('SIGKILL'), ms);
    c.once('exit', () => (clearTimeout(timer), resolve()));
    c.kill('SIGTERM');
  });
}
