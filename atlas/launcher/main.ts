// The launcher's program: the entry of its bundle (ledger/agent/bundle.mjs --launcher). launchd keeps `start` running as the
// owner's user (deploy/launchd/launcher.plist, deploy/launcher/install.sh). `files` writes the fixed files of the sessions
// (files.ts) beside the bundle, which the installer has it do as root.
// `check` only reads the config, for the installer, before it stops the one that runs.
//   node <lib>/launcher.mjs --config <file> start | files | check
// Beside it lies the native module, peercred.node. Whatever it cannot go on from ends it, and the next one goes by what is on the disk.

import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { machineMs } from '../ledger/agent/clock.ts';
import { procOf } from '../ledger/agent/proc.ts';
import { checkInstalledFile, checkPrivateDir } from '../ledger/agent/secrets.ts';
import { listen, loadNative } from '../ledger/agent/socket.ts';
import { checkHelperSocketDir, primaryGroupOf } from '../ledger/cwd-helper/helper.ts';
import { App, appHome } from './app.ts';
import { type Config, LABEL, readConfig } from './config.ts';
import { type Installed, writeFixed } from './files.ts';
import { Mac } from './host.ts';
import { Launcher } from './launcher.ts';
import { Link } from './link.ts';

/** The bundles of the channel server and of what writes into the ledger for it, which the bundler puts here. */
declare const CHANNEL_BUNDLE: string, WRITER_BUNDLE: string;

const TICK_MS = 500;
/** How long a connection of the verifier's may take, from its first moment to its last. */
const CONNECTION_MS = 20_000;

const log = (line: string) => void process.stdout.write(`${new Date().toISOString()} ${line}\n`);

function fail(e: unknown): never {
  process.stderr.write(`${new Date().toISOString()} launcher: ${(e as Error).message}\n`);
  process.exit(1);
}

/** Hold `file` until the process ends: two launchers with one state would do everything twice. */
function hold(file: string): DatabaseSync {
  const db = new DatabaseSync(file);
  db.exec('BEGIN EXCLUSIVE');
  return db;
}

async function start(config: Config, installed: Installed): Promise<void> {
  const owner = process.getuid!();
  if (owner === 0) throw new Error('the launcher runs as the owner\'s user, not as root');
  if (config.verifier === owner && config.label === LABEL) throw new Error('verifier is the owner\'s own uid: every program of his, a session too, could hand over commands that nobody signed');
  checkPrivateDir(config.state, 'the launcher\'s state directory');
  checkHelperSocketDir(path.dirname(config.socket), owner, primaryGroupOf(config.verifier));
  const module = path.join(installed.lib, 'peercred.node');
  checkInstalledFile(module, owner, undefined, 'the launcher\'s');
  const native = loadNative(module), lock = hold(path.join(config.state, 'lock')), host = new Mac(config, procOf(native), native);
  const app = config.antigravity && new App({ ...config.antigravity, home: appHome(), clock: machineMs, log });
  const launcher = new Launcher({ config, installed, host, log, app, connect: (socket, claude) => new Link({ socket, claude, readPeer: native.peercred, parent: host.parent }) });
  const server = await listen({
    path: config.socket, owner: config.verifier, readPeer: native.peercred, handle: request => launcher.handle(request).catch(fail),
    log: line => log(line.replace(/^ledger agent: /, '')),
  });
  server.on('connection', c => {
    const limit = setTimeout(() => c.destroy(), CONNECTION_MS);
    c.once('close', () => clearTimeout(limit));
  });
  const tick = setInterval(() => {
    try {
      launcher.tick();
    } catch (e) {
      fail(e);
    }
  }, TICK_MS);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => {
      clearInterval(tick);
      launcher.close();
      lock.close();
      process.exit(0);
    });
  }
  log(`started, with ${launcher.roster.sessions.length} sessions`);
}

async function main(): Promise<void> {
  const [flag, file, what, ...rest] = process.argv.slice(2);
  if (flag !== '--config' || !file || !['start', 'files', 'check'].includes(what) || rest.length > 0) throw new Error('usage: node launcher.mjs --config <file> start | files | check');
  const config = readConfig(file);
  const installed = { lib: path.dirname(fileURLToPath(import.meta.url)), node: process.execPath, label: config.label, channel: CHANNEL_BUNDLE, writer: WRITER_BUNDLE };
  if (what === 'files') writeFixed(installed);
  else if (what === 'start') await start(config, installed);
}

main().catch(fail);
