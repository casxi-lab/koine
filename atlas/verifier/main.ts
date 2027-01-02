// The verifier's program: the entry of its bundle (ledger/agent/bundle.mjs --verifier). `start` is what launchd runs
// (deploy/launchd/verifier.plist): it fetches the owner's commands from the site and judges them (loop.ts) until it is
// told to stop, tells the owner's phones of a question for him (pushes.ts), and says which answers are the owner's to whoever asks as him with `owner-answer` (answers.ts). The others are the
// local commands (commands.ts).

import { userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkInstalledFile } from '../ledger/agent/secrets.ts';
import { mergeTest } from '../launcher/merge-test.ts';
import { listen, loadPeercred, type ReadPeer } from '../ledger/agent/socket.ts';
import { ownerAnswer } from './answers.ts';
import { run, usage } from './commands.ts';
import { type Config, readConfig } from './config.ts';
import { LauncherSocket } from './launcher.ts';
import { AgentLedger } from './ledger.ts';
import { fetchCommands, serverOf } from './loop.ts';
import { nextOf } from './next.ts';
import { sendPushes } from './pushes.ts';
import { openTerminal } from './terminal.ts';
import { Verifier } from './verifier.ts';

const BUNDLE = fileURLToPath(import.meta.url);

/** How long one who asks about an answer may stay. */
const CONNECTION_MS = 10_000;

/** The module that says who is at the other end of a socket: it lies beside the bundle. */
function peercred(): ReadPeer {
  const module = path.join(path.dirname(BUNDLE), 'peercred.node');
  checkInstalledFile(module, undefined, undefined, 'the verifier\'s');
  return loadPeercred(module);
}

async function start(config: Config, file: string): Promise<number> {
  const log = (line: string) => void process.stdout.write(`${new Date().toISOString()} ${line}\n`);
  const site = serverOf(config);
  const verifier = new Verifier({
    config, log, ...(config.ledger === undefined ? {} : { ledger: new AgentLedger(config.ledger, { log }) }), ...(config.launcher === undefined ? {} : { launcher: new LauncherSocket(config.launcher, { readPeer: peercred(), log }) }),
  });
  const answers = config.answers === undefined ? undefined : await listen({
    path: config.answers, owner: config.owner!, readPeer: peercred(), handle: async request => verifier.answered(request), log: line => log(line.replace(/^ledger agent: /, 'owner-answer: ')),
  });
  answers?.on('connection', c => {
    const limit = setTimeout(() => c.destroy(), CONNECTION_MS);
    c.once('close', () => clearTimeout(limit));
  });
  const stop = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => stop.abort());
  // deploy/verifier/common.sh waits for this line, and install.sh says by it how the verifier runs now.
  const nothing = config.ledger === undefined && verifier.trial !== undefined ? `, and writes nothing to the ledger: what is signed ${verifier.trial ? 'is only tried' : 'waits'}` : '';
  log(`started${nothing}${config.launcher === undefined ? '' : ', and has what is accepted carried out'}${verifier.halt ? `, and takes no command (${verifier.halt.code}): ${verifier.halt.message}` : ''}`);
  const pushes = sendPushes({ config, file, ...site, log }, stop.signal);
  await fetchCommands({ verifier, ...site, log }, stop.signal);
  await pushes;
  answers?.close();
  verifier.close();
  return 0;
}

async function main(): Promise<number> {
  const [flag, file, ...argv] = process.argv.slice(2);
  if (flag === '--config' && file && argv.length === 1 && argv[0] === 'start') return start(readConfig(file), file);
  if (flag === '--config' && file && argv[0] === 'owner-answer') {
    return ownerAnswer(argv.slice(1), () => readConfig(file), peercred, (out, err) => {
      if (out) process.stdout.write(`${out}\n`);
      process.stderr.write(`${err}\n`);
    }, undefined, undefined, () => mergeTest(path.dirname(file)));
  }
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
