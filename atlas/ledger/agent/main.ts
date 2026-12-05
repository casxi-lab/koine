// The ledger agent's process (launchd keeps it running as its own user; deploy/launchd/ledger-agent.plist
// and atlas/deploy/README.md, Ledger agent). It is installed as one file: `npm run -s ledger:agent
// -- <out.mjs>` bundles this entry with the locked esbuild (ledger/agent/bundle.mjs), so at run time
// only Node, that file and the native module are needed, each with its SHA-256 recorded; no
// node_modules and no transpiler cache:
//   node <ledger-agent.mjs> --config <file>
// The config is JSON: socket (its directory must be the agent's, not writable by group or others),
// owner (the owner's uid), worktrees (their root's real path), server (the upload port's URL, https
// or http on the loopback), tokenFile and keyFile (the ledger token; the Ed25519 signing key,
// PKCS #8 PEM; both 0600, the agent's), state (its directory), koine (the agent's own koine clone,
// fetched every fetchMinutes, default 5), peercred (the built native module). TMPDIR must be the
// agent's own 0700 directory. Until koine/0.3/A03/T01 wires the plan view and the active slots, the
// guards that need them refuse with `plan-unknown`.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { PlanView } from '../../shared/ledger/guards.ts';
import { Agent } from './agent.ts';
import { followMain, KoineMain } from './koine-main.ts';
import { checkSocketDir, checkTmpDir, readSecret } from './secrets.ts';
import { httpServer } from './server.ts';
import { privateKey } from './sign.ts';
import { listen, loadPeercred, PEERCRED_PATH } from './socket.ts';
import { Store } from './store.ts';

const log = (m: string) => console.error(`${new Date().toISOString().slice(0, 19)}Z ${m}`);

const UNWIRED: PlanView = { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined };

async function main(): Promise<void> {
  const i = process.argv.indexOf('--config');
  if (i === -1 || !process.argv[i + 1]) throw new Error('usage: node <ledger-agent.mjs> --config <file>');
  const c = JSON.parse(readFileSync(process.argv[i + 1], 'utf8')) as Record<string, string | number>;
  checkTmpDir(process.env.TMPDIR);
  checkSocketDir(path.dirname(String(c.socket)));
  const key = privateKey(readSecret(String(c.keyFile)));
  const token = readSecret(String(c.tokenFile));
  const server = httpServer(String(c.server), token);
  const readPeer = loadPeercred(c.peercred === undefined ? PEERCRED_PATH : String(c.peercred));
  const koine = new KoineMain(String(c.koine));
  try {
    koine.fetch();
  } catch (e) {
    log(`ledger agent: fetching koine failed, reading the clone as it is: ${(e as Error).message}`);
  }
  let main = koine.read();
  const agent = new Agent({
    spec: main.spec, store: new Store(String(c.state)), server, key, worktrees: String(c.worktrees), plan: UNWIRED,
    effectivity: p => main.effectivity.get(p), now: () => `${new Date().toISOString().slice(0, 19)}Z`, log,
  });
  followMain(koine, m => {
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
