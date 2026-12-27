// The verifier's program: the entry of its bundle (ledger/agent/bundle.mjs --verifier). For now its local commands
// (commands.ts); the loop that fetches commands from the site (loop.ts) starts here once there is the ledger's side of it
// (koine/0.4/A02/T00 batch 3).

import { createInterface } from 'node:readline';
import { run, type Terminal, usage } from './commands.ts';
import { readConfig } from './config.ts';

async function main(): Promise<number> {
  const [flag, file, ...argv] = process.argv.slice(2);
  // By lines, not `question()`, which drops a line that comes before it is asked for.
  const lines = createInterface({ input: process.stdin, output: process.stdout });
  const next = lines[Symbol.asyncIterator]();
  const t: Terminal = {
    say: line => void process.stdout.write(`${line}\n`),
    ask: async question => {
      process.stdout.write(question);
      const l = await next.next();
      return l.done ? '' : l.value.trim();
    },
  };
  try {
    return flag === '--config' && file ? await run(argv, readConfig(file), t) : usage(t);
  } finally {
    lines.close();
  }
}

main().then(code => (process.exitCode = code), e => {
  process.stderr.write(`verifier: ${(e as Error).message}\n`);
  process.exitCode = 1;
});
