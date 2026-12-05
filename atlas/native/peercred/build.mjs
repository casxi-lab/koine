// `npm run -s native:build`: build the peercred module (atlas/native/peercred, the ledger agent's
// check of the socket's peer) with the node-gyp npm carries (npm sets npm_config_node_gyp for its
// scripts) against the headers of the running Node (--nodedir: its own include/node, so nothing is
// downloaded). It needs a C compiler (on macOS the Xcode command line tools) and Python 3. Install
// scripts stay off for every package (npm ci --ignore-scripts); this module is built only by this
// explicit step, and it is not in package-lock.json.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gyp = process.env.npm_config_node_gyp;
if (!gyp) {
  console.error('native:build: run it as `npm run -s native:build` (npm names its node-gyp in npm_config_node_gyp)');
  process.exit(2);
}
const dir = path.dirname(fileURLToPath(import.meta.url));
const nodedir = path.resolve(path.dirname(process.execPath), '..');
execFileSync(process.execPath, [gyp, 'rebuild', `--nodedir=${nodedir}`, '--directory', dir], { stdio: 'inherit' });
console.log(`native:build: ${path.join(dir, 'build', 'Release', 'peercred.node')}`);
