// The verifier's program: the entry of its bundle (ledger/agent/bundle.mjs --verifier). `start` is what launchd runs
// (deploy/launchd/verifier.plist): it fetches the owner's commands from the site and judges them (loop.ts) until it is
// told to stop. The others are the local commands (commands.ts).

import { run, usage } from './commands.ts';
import { type Config, readConfig } from './config.ts';
import { fetchCommands, serverOf } from './loop.ts';
import { openTerminal } from './terminal.ts';
import { type Ledger, Unavailable, Verifier } from './verifier.ts';

/** The ledger's side comes with the second half of koine/0.4/A02/T00 batch 3: until then what is signed waits. */
const none = async (): Promise<never> => {
  throw new Unavailable();
};
const NO_LEDGER: Ledger = { question: none, write: none };

async function start(config: Config): Promise<number> {
  const log = (line: string) => void process.stdout.write(`${new Date().toISOString()} ${line}\n`);
  const site = serverOf(config);
  const verifier = new Verifier({ config, ledger: NO_LEDGER });
  const stop = new AbortController();
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, () => stop.abort());
  // deploy/verifier/common.sh waits for this line.
  log(`started${verifier.halt ? `, and takes no command: ${verifier.halt.message}` : ''}`);
  await fetchCommands({ verifier, ...site, log }, stop.signal);
  verifier.close();
  return 0;
}

async function main(): Promise<number> {
  const [flag, file, ...argv] = process.argv.slice(2);
  if (flag === '--config' && file && argv.length === 1 && argv[0] === 'start') return start(readConfig(file));
  const t = openTerminal();
  try {
    return flag === '--config' && file ? await run(argv, readConfig(file), t) : usage(t);
  } finally {
    await t.close();
  }
}

main().then(code => (process.exitCode = code), e => {
  process.stderr.write(`verifier: ${(e as Error).message}\n`);
  process.exitCode = 1;
});
