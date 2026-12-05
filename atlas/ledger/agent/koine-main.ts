// What the ledger agent reads from koine's main (inventory row 58 and the ledger spec): the table
// spec of docs/governance/metadata.md, from which the ledger spec is built, and the effectivity table
// of docs/governance/tracking.md. They come from the agent's own clone of koine, which its user owns
// and the owner's user cannot write (so a session cannot move `origin/main`). The agent fetches it on
// a timer with the system's git and reads both pages again after each fetch (`followMain`).

import { execFileSync } from 'node:child_process';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { ledgerSpec } from '../spec-json.ts';
import { parseEffectivity } from './effectivity.ts';

export interface MainPages { spec: LedgerSpec; effectivity: Map<string, LedgerState>; commit: string }

export class KoineMain {
  private readonly repo: string;
  private readonly git: string;

  constructor(repo: string, git = 'git') {
    this.repo = repo;
    this.git = git;
  }

  private run(args: string[]): string {
    return execFileSync(this.git, ['-C', this.repo, ...args], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
  }

  /** `git fetch origin` in the agent's clone. */
  fetch(): void {
    this.run(['fetch', '--quiet', 'origin']);
  }

  /** The ledger spec and the effectivity table of `origin/main`, and its commit. */
  read(): MainPages {
    const commit = this.run(['rev-parse', 'origin/main']).trim();
    const show = (p: string) => this.run(['show', `${commit}:${p}`]);
    const metadata = show('docs/governance/metadata.md');
    const { spec: table } = parseTableSpec(metadata, parseCtx(commit));
    if (!table) throw new Error(`metadata.md at ${commit} gives no table spec`);
    return { spec: ledgerSpec(table), effectivity: parseEffectivity(show('docs/governance/tracking.md'), metadata), commit };
  }
}

/** Fetch and read main every `everyMs`, handing each reading to `apply`; returns a function that stops it. */
export function followMain(koine: Pick<KoineMain, 'fetch' | 'read'>, apply: (m: MainPages) => void, everyMs: number, log?: (m: string) => void): () => void {
  const timer = setInterval(() => {
    try {
      koine.fetch();
      apply(koine.read());
    } catch (e) {
      log?.(`ledger agent: reading koine's main failed: ${(e as Error).message}`);
    }
  }, everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
