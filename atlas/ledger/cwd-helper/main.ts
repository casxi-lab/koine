// The working-directory helper's process (koine/0.3/A05/T03 D3; OD-D388; helper.ts says what it
// does). launchd keeps it running as the owner's user (deploy/launchd/ledger-cwd-helper.plist and
// atlas/deploy/README.md, Ledger agent). It is installed as one file beside the agent's bundle:
// `npm run -s ledger:cwd-helper:bundle -- <out.mjs>` bundles this entry with the locked esbuild
// (ledger/agent/bundle.mjs --cwd-helper), so at run time it needs only Node, that file and the native
// module:
//   node <ledger-cwd-helper.mjs> --socket <path> --agent-uid <uid> --peercred <peercred.node>
// It refuses to start as root, with a socket directory that is not its own user's, whose group is not
// the agent's primary group (read with `/usr/bin/id -g <agent's uid>`), that group or others may write
// or on which others have any right (helper.ts checkHelperSocketDir: mode 0750), or with a
// peercred.node that is not an absolute path to a regular file of root or its own user that no one
// else may write. Its log goes to the standard error.

import path from 'node:path';
import { parseArgs } from 'node:util';
import { procOf } from '../agent/proc.ts';
import { checkInstalledFile } from '../agent/secrets.ts';
import { loadNative } from '../agent/socket.ts';
import { checkHelperSocketDir, primaryGroupOf, serveHelper } from './helper.ts';

const log = (m: string) => console.error(`${new Date().toISOString().slice(0, 19)}Z ${m}`);
const USAGE = 'usage: node <ledger-cwd-helper.mjs> --socket <path> --agent-uid <uid> --peercred <peercred.node>';

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { socket: { type: 'string' }, 'agent-uid': { type: 'string' }, peercred: { type: 'string' } }, strict: true });
  const { socket, peercred } = values;
  const agent = values['agent-uid'];
  if (!socket || !path.isAbsolute(socket) || !agent || !/^[0-9]+$/.test(agent) || !peercred || !path.isAbsolute(peercred)) throw new Error(USAGE);
  const owner = process.getuid!();
  if (owner === 0) throw new Error('the helper runs as the owner\'s user, not as root');
  checkHelperSocketDir(path.dirname(socket), owner, primaryGroupOf(Number(agent)));
  checkInstalledFile(peercred, owner, undefined, 'the helper\'s');
  const native = loadNative(peercred);
  await serveHelper({ path: socket, agent: Number(agent), owner, readPeer: native.peercred, proc: procOf(native), log });
  log(`cwd helper: listening on ${socket} (the agent's uid ${agent}; answering for uid ${owner})`);
}

main().catch(e => {
  log(`cwd helper: ${(e as Error).message}`);
  process.exit(1);
});
