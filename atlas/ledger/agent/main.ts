// The ledger agent's process (launchd keeps it running as its own user; deploy/launchd/ledger-agent.plist
// and atlas/deploy/README.md, Ledger agent). Node runs it with the locked tsx loader (the extractor's
// table spec reader, which it shares, is not plain type-stripped TypeScript), from atlas/ with its
// node_modules and the built native module:
//   node --import tsx ledger/agent/main.ts --config <file>
// The config is JSON: socket (its directory must be the agent's, not writable by group or others),
// owner (the owner's uid), worktrees (their root's real path), server (the upload port's URL),
// tokenFile and keyFile (the ledger token; the Ed25519 signing key, PKCS #8 PEM; both 0600, the
// agent's), state (its directory), koine (a koine checkout whose origin/main gives the ledger spec,
// from metadata.md, and the effectivity table). Until koine/0.3/A03/T01 wires the plan view and the
// active slots, guards that need them refuse with `plan-unknown`.

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState, PlanView } from '../../shared/ledger/guards.ts';
import { ledgerSpec } from '../spec-json.ts';
import { Agent } from './agent.ts';
import { mainEffectivity } from './effectivity.ts';
import { checkSocketDir, readSecret } from './secrets.ts';
import { httpServer } from './server.ts';
import { privateKey } from './sign.ts';
import { listen, loadPeercred } from './socket.ts';
import { Store } from './store.ts';

const log = (m: string) => console.error(`${new Date().toISOString().slice(0, 19)}Z ${m}`);

const UNWIRED: PlanView = { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined };

async function main(): Promise<void> {
  const i = process.argv.indexOf('--config');
  if (i === -1 || !process.argv[i + 1]) throw new Error('usage: node --import tsx ledger/agent/main.ts --config <file>');
  const c = JSON.parse(readFileSync(process.argv[i + 1], 'utf8')) as Record<string, string | number>;
  const repo = String(c.koine);
  const metadata = execFileSync('git', ['-c', `safe.directory=${repo}`, '-C', repo, 'show', 'origin/main:docs/governance/metadata.md'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const { spec: table } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
  if (!table) throw new Error('main\'s metadata.md gives no table spec');
  const spec = ledgerSpec(table);
  checkSocketDir(path.dirname(String(c.socket)));
  const key = privateKey(readSecret(String(c.keyFile)));
  const token = readSecret(String(c.tokenFile));
  let cached: { at: number; table: Map<string, LedgerState> } | undefined;
  const effectivity = (project: string) => {
    if (!cached || Date.now() - cached.at > 60_000) cached = { at: Date.now(), table: mainEffectivity(repo) };
    return cached.table.get(project);
  };
  const agent = new Agent({
    spec, store: new Store(String(c.state)), server: httpServer(String(c.server), token), key,
    worktrees: String(c.worktrees), plan: UNWIRED, effectivity, now: () => `${new Date().toISOString().slice(0, 19)}Z`, log,
  });
  await agent.refresh();
  setInterval(() => void agent.refresh().catch(e => log(`ledger agent: refresh failed: ${(e as Error).message}`)), 60_000);
  await listen({ path: String(c.socket), owner: Number(c.owner), readPeer: loadPeercred(), handle: r => agent.handle(r), log });
  log(`ledger agent: listening on ${String(c.socket)}`);
}

main().catch(e => {
  log(`ledger agent: ${(e as Error).message}`);
  process.exit(1);
});
