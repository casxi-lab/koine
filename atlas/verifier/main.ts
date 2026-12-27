// The verifier's program: the entry of its bundle (ledger/agent/bundle.mjs --verifier). For now its local commands
// (commands.ts); the loop that fetches commands from the site comes with the server's side (koine/0.4/A02/T00 batch 2).

import { run, usage } from './commands.ts';
import { readConfig } from './config.ts';
import { openTerminal } from './terminal.ts';

async function main(): Promise<number> {
  const [flag, file, ...argv] = process.argv.slice(2);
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
