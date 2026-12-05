// `npm run -s ledger:agent -- [<out.mjs>]`: bundle the ledger agent (ledger/agent/main.ts) into one
// ES module with the locked esbuild, for installing (atlas/deploy/README.md, Ledger agent). At run
// time the agent then needs only Node, this file and the native module, no node_modules and no
// transpiler: nothing a cache or another user could swap. Prints the file and its SHA-256, which the
// installation records. Default output: .cache/ledger-agent/ledger-agent.mjs (ignored by git).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const atlas = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = path.resolve(process.argv[2] ?? path.join(atlas, '.cache', 'ledger-agent', 'ledger-agent.mjs'));
await build({
  entryPoints: [path.join(atlas, 'ledger', 'agent', 'main.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  outfile: out,
  legalComments: 'none',
  logLevel: 'warning',
  // CommonJS packages inside an ES module bundle require Node's built-ins through this.
  banner: { js: "import { createRequire as __agentRequire } from 'node:module'; const require = __agentRequire(import.meta.url);" },
});
console.log(`${out} ${createHash('sha256').update(readFileSync(out)).digest('hex')}`);
