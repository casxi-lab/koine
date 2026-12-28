// What the writing tool reads itself, from the koine checkout it runs in (koine/0.3/A03/T01 D3): the
// pages of `origin/main` the ledger agent reads (ledger/agent/koine-main.ts: the ledger spec, the
// effectivity table, read only with ledger/agent/effectivity.ts, and the plan), and the events the
// export pushed to `origin/ledger` (ledger/export/branch.ts). With them, while the ledger agent does
// not answer, a preview is still judged (inventory no 81): by the agent's own code, in memory, on the
// exported events, against a server that is never reachable; nothing is kept (OD-D290 question 3). The cell
// texts are checked against the files of the same `origin/main`, named by its commit (ledger/cells.ts;
// koine/0.3/A05/T06 D4), in a worktree and outside one.

import { generateKeyPairSync } from 'node:crypto';
import { branchRepo, LEDGER_TIP } from '../../ci/ledger-refs.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { Agent } from '../agent/agent.ts';
import { KoineMain, type MainPages } from '../agent/koine-main.ts';
import { Unreachable, type LedgerServer } from '../agent/server.ts';
import { MemoryStore } from '../agent/store.ts';
import { loadBranch } from '../export/branch.ts';
import { viewOn } from '../plan.ts';

export interface Local {
  pages: MainPages;
  /** The exported events (none without `origin/ledger`). */
  events: LedgerEvent[];
  /** The branch's tip and HEAD.json's `exported_at`, when there is a branch. */
  ledger?: { tip: string; at?: string };
}

export async function readLocal(koine: string): Promise<Local> {
  const pages = await new KoineMain(koine).read();
  const git = new GitRepo(koine);
  const tip = (await git.tryRun(['rev-parse', '--verify', '--quiet', `${LEDGER_TIP}^{commit}`]))?.trim();
  if (!tip) return { pages, events: [] };
  const branch = await loadBranch(branchRepo(git), tip);
  let at: string | undefined;
  try {
    const h = JSON.parse((await git.tryRun(['show', `${tip}:HEAD.json`])) ?? '{}') as { exported_at?: unknown };
    at = typeof h.exported_at === 'string' ? h.exported_at : undefined;
  } catch {
    at = undefined;
  }
  return { pages, events: branch.events, ledger: { tip, ...(at ? { at } : {}) } };
}

const NEVER: LedgerServer = {
  post: async () => {
    throw new Unreachable('the local preview sends nothing');
  },
  quote: async () => {
    throw new Unreachable('the local preview leases nothing');
  },
  after: async () => {
    throw new Unreachable('the local preview reads only the exported events');
  },
};

/** The ledger agent's code on the exported events, in memory, for a preview (its key signs nothing: a preview is not signed). */
export function localAgent(l: Local, worktrees: string, now: () => string): Agent {
  const spec = l.pages.spec;
  return new Agent({
    spec, store: new MemoryStore(l.events), server: NEVER, key: generateKeyPairSync('ed25519').privateKey, worktrees,
    plan: (state, events) => viewOn(spec, l.pages.plan, state, events), effectivity: p => l.pages.effectivity.get(p), now,
    files: () => l.pages.files, koineMain: () => l.pages.commit, keys: () => l.pages.keys,
  });
}
