// The ledger agent's process (launchd keeps it running as its own user; deploy/launchd/ledger-agent.plist
// and atlas/deploy/README.md, Ledger agent). It is installed as one file: `npm run -s ledger:agent
// -- <out.mjs>` bundles this entry with the locked esbuild (ledger/agent/bundle.mjs), so at run time
// only Node, that file and the native module are needed, each with its SHA-256 recorded; no
// node_modules and no transpiler cache:
//   node <ledger-agent.mjs> --config <file>
// The config is JSON: socket (its directory must be the agent's, not writable by group or others),
// owner (the owner's uid), worktrees (their root's real path), server (the upload port's URL, https
// or http on the loopback), tokenFile and keyFile (the ledger token; the Ed25519 signing key,
// PKCS #8 PEM; both 0600, the agent's), state (its own 0700 directory), koine (the agent's own koine clone,
// fetched every fetchMinutes, default 5), peercred (the installed native module, an absolute path;
// no default). TMPDIR must be the agent's own 0700 directory; the config and peercred.node must be
// regular files of root or the agent that no one else may write. Until koine/0.3/A03/T01 wires the plan view and the active slots, the
// guards that need them refuse with `plan-unknown`.

import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { PlanView } from '../../shared/ledger/guards.ts';
import { Agent } from './agent.ts';
import { followMain, KoineMain } from './koine-main.ts';
import { checkInstalledFile, checkPrivateDir, checkSocketDir, checkTmpDir, readSecret } from './secrets.ts';
import { httpServer } from './server.ts';
import { privateKey } from './sign.ts';
import { listen, loadPeercred } from './socket.ts';
import { Store } from './store.ts';

const log = (m: string) => console.error(`${new Date().toISOString().slice(0, 19)}Z ${m}`);

const UNWIRED: PlanView = { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined };

async function main(): Promise<void> {
  const i = process.argv.indexOf('--config');
  if (i === -1 || !process.argv[i + 1]) throw new Error('usage: node <ledger-agent.mjs> --config <file>');
  const configFile = process.argv[i + 1];
  checkInstalledFile(configFile);
  const c = JSON.parse(readFileSync(configFile, 'utf8')) as Record<string, string | number>;
  checkTmpDir(process.env.TMPDIR);
  checkSocketDir(path.dirname(String(c.socket)));
  const key = privateKey(readSecret(String(c.keyFile)));
  const token = readSecret(String(c.tokenFile));
  const server = httpServer(String(c.server), token);
  if (typeof c.peercred !== 'string' || !path.isAbsolute(c.peercred)) throw new Error('the config names no absolute path for peercred');
  checkInstalledFile(c.peercred);
  const readPeer = loadPeercred(c.peercred);
  const koine = new KoineMain(String(c.koine));
  try {
    await koine.fetch();
  } catch (e) {
    log(`ledger agent: fetching koine failed, reading the clone as it is: ${JSON.stringify((e as Error).message)}`);
  }
  let main = await koine.read();
  // The state directory: the agent's own, 0700 (made so when new), before anything in it is read.
  mkdirSync(String(c.state), { recursive: true, mode: 0o700 });
  checkPrivateDir(String(c.state), 'state');
  const agent = new Agent({
    spec: main.spec, store: new Store(String(c.state)), server, key, worktrees: String(c.worktrees), plan: UNWIRED,
    effectivity: p => main.effectivity.get(p), now: () => `${new Date().toISOString().slice(0, 19)}Z`, log,
  });
  followMain(koine, main.commit, m => {
    main = m;
    agent.setSpec(m.spec);
  }, Number(c.fetchMinutes ?? 5) * 60_000, log);
  await agent.refresh().catch(e => log(`ledger agent: refresh failed: ${(e as Error).message}`));
  setInterval(() => void agent.refresh().catch(e => log(`ledger agent: refresh failed: ${(e as Error).message}`)), 60_000);
  await listen({ path: String(c.socket), owner: Number(c.owner), readPeer, handle: r => agent.handle(r), log });
  log(`ledger agent: listening on ${String(c.socket)} (koine main ${main.commit.slice(0, 8)})`);
}

main().catch(e => {
  log(`ledger agent: ${(e as Error).message}`);
  process.exit(1);
});
