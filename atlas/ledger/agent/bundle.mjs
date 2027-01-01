// `npm run -s ledger:agent -- [<out.mjs>]`: bundle the ledger agent (ledger/agent/main.ts) into one
// ES module with esbuild (a direct devDependency, locked exactly), for installing
// (atlas/deploy/README.md, Ledger agent). At run time the agent then needs only Node, this file and
// the native module, no node_modules and no transpiler: nothing a cache or another user could swap.
// Prints the file and its SHA-256, which the installation records; the same commit gives the same
// bundle from any working directory, so a second person can rebuild and compare. Default output:
// .cache/ledger-agent/ledger-agent.mjs (ignored by git).
// `npm run -s ledger:rebuild:bundle -- [<out.mjs>]` (`--rebuild`) bundles the rebuild
// (ledger/rebuild.ts) the same way, installed beside the agent's bundle and run as the agent's user
// with the same Node (atlas/deploy/README.md, Rebuilding the ledger); default output
// .cache/ledger-rebuild/ledger-rebuild.mjs.
// `npm run -s ledger:cwd-helper:bundle -- [<out.mjs>]` (`--cwd-helper`) bundles the working-directory
// helper (ledger/cwd-helper/main.ts; koine/0.3/A05/T03 D3, OD-D388) the same way, installed beside the
// agent's bundle and run as the owner's user with the same Node (atlas/deploy/README.md, Ledger agent);
// default output .cache/ledger-cwd-helper/ledger-cwd-helper.mjs.
// `npm run -s verifier:bundle -- [<out.mjs>]` (`--verifier`) bundles the verifier of the owner's commands
// (verifier/main.ts; koine/0.4/A02/T00) the same way, with the package it checks signatures with, which its own
// lock file holds (`npm ci --ignore-scripts` in verifier/ first); default output .cache/verifier/verifier.mjs.
// `npm run -s verifier:isolation:bundle -- [<out.mjs>]` (`--verifier-isolation`) bundles the other side of the isolation
// test (verifier/isolation.ts), which is no part of an installation; default output
// .cache/verifier-isolation/verifier-isolation.mjs.
// `npm run -s launcher:bundle -- [<out.mjs>]` (`--launcher`) bundles the launcher of the sessions (launcher/main.ts;
// koine/0.4/A02/T01) the same way, with the channel server of a session (launcher/channel.ts), a bundle of its own with the
// package that speaks MCP (`npm ci --ignore-scripts` in launcher/ first), and the program that writes an event into the ledger for it
// (launcher/writer-main.ts; koine/0.4/A02/T02), each as a text inside it; default output
// .cache/launcher/launcher.mjs. `--launcher-channel` and `--launcher-writer` write one of these alone, for the launcher's tests.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const atlas = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const OTHERS = {
  '--rebuild': ['ledger-rebuild', 'ledger/rebuild.ts'],
  '--cwd-helper': ['ledger-cwd-helper', 'ledger/cwd-helper/main.ts'],
  '--verifier': ['verifier', 'verifier/main.ts'],
  '--verifier-isolation': ['verifier-isolation', 'verifier/isolation.ts'],
  '--launcher': ['launcher', 'launcher/main.ts'],
  '--launcher-channel': ['launcher-channel', 'launcher/channel.ts'],
  '--launcher-writer': ['launcher-writer', 'launcher/writer-main.ts'],
};
const [name, source] = Object.hasOwn(OTHERS, args[0]) ? OTHERS[args.shift()] : ['ledger-agent', 'ledger/agent/main.ts'];
const out = path.resolve(args[0] ?? path.join(atlas, '.cache', name, `${name}.mjs`));
const options = source => ({
  // atlas/ as the working directory, so the bundle (whose comments name the sources by path) is the
  // same from wherever it is built.
  absWorkingDir: atlas,
  entryPoints: [path.join(atlas, source)],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  legalComments: 'none',
  logLevel: 'warning',
  // CommonJS packages inside an ES module bundle require Node's built-ins through this.
  banner: { js: "import { createRequire as __agentRequire } from 'node:module'; const require = __agentRequire(import.meta.url);" },
});
const define = {};
if (name === 'launcher') {
  for (const [name, which] of [['CHANNEL_BUNDLE', '--launcher-channel'], ['WRITER_BUNDLE', '--launcher-writer']]) {
    const { outputFiles: [text] } = await build({ ...options(OTHERS[which][1]), write: false });
    define[name] = JSON.stringify(text.text);
  }
}
await build({ ...options(source), define, outfile: out });
console.log(`${out} ${createHash('sha256').update(readFileSync(out)).digest('hex')}`);
