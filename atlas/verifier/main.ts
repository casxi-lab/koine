// The verifier's program: the entry of its bundle (ledger/agent/bundle.mjs --verifier). `start` is what launchd runs
// (deploy/launchd/verifier.plist): it fetches the owner's commands from the site and judges them (loop.ts) until it is
// told to stop. The others are the local commands (commands.ts).

import { userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkInstalledFile } from '../ledger/agent/secrets.ts';
import { loadPeercred } from '../ledger/agent/socket.ts';
import { run, usage } from './commands.ts';
import { type Config, readConfig } from './config.ts';
import { LauncherSocket } from './launcher.ts';
import { AgentLedger } from './ledger.ts';
import { fetchCommands, serverOf } from './loop.ts';
import { nextOf } from './next.ts';
import { openTerminal } from './terminal.ts';
import { Verifier } from './verifier.ts';

const BUNDLE = fileURLToPath(import.meta.url);

function launcherOf(socket: string, log: (line: string) => void): LauncherSocket {
  const module = path.join(path.dirname(BUNDLE), 'peercred.node');
  checkInstalledFile(module, undefined, undefined, 'the verifier\'s');
  return new LauncherSocket(socket, { readPeer: loadPeercred(module), log });
}

async function start(config: Config): Promise<number> {
  const log = (line: string) => void process.stdout.write(`${new Date().toISOString()} ${line}\n`);
  const site = serverOf(config);
  const verifier = new Verifier({
    config, log, ...(config.ledger === undefined ? {} : { ledger: new AgentLedger(config.ledger, { log }) }), ...(config.launcher === undefined ? {} : { launcher: launcherOf(config.launcher, log) }),
  });
  const stop = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => stop.abort());
  // deploy/verifier/common.sh waits for this line, and install.sh says by it how the verifier runs now.
  const nothing = config.ledger === undefined && verifier.trial !== undefined ? `, and writes nothing to the ledger: what is signed ${verifier.trial ? 'is only tried' : 'waits'}` : '';
  log(`started${nothing}${config.launcher === undefined ? '' : ', and has what is accepted carried out'}${verifier.halt ? `, and takes no command (${verifier.halt.code}): ${verifier.halt.message}` : ''}`);
  await fetchCommands({ verifier, ...site, log }, stop.signal);
  verifier.close();
  return 0;
}

async function main(): Promise<number> {
  const [flag, file, ...argv] = process.argv.slice(2);
  if (flag === '--config' && file && argv.length === 1 && argv[0] === 'start') return start(readConfig(file));
  const t = openTerminal();
  try {
    if (flag !== '--config' || !file) return usage(t);
    return await run(argv, readConfig(file), t, Date.now, nextOf({ node: process.execPath, bundle: BUNDLE, config: path.resolve(file), user: userInfo().username }));
  } finally {
    await t.close();
  }
}

main().then(code => (process.exitCode = code), e => {
  process.stderr.write(`verifier: ${(e as Error).message}\n`);
  process.exitCode = 1;
});
