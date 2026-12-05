// What the ledger agent reads from koine's main (inventory row 58 and the ledger spec): the table
// spec of docs/governance/metadata.md, from which the ledger spec is built, and the effectivity table
// of docs/governance/tracking.md. They come from the agent's own clone of koine, which its user owns
// and the owner's user cannot write (so a session cannot move `origin/main`). The agent fetches it on
// a timer with the system's git and reads both pages again when `origin/main` moved (`followMain`).
//
// git runs asynchronously, off the event loop, with a time limit, no terminal prompt and a low-speed
// limit for HTTP, so a stalled fetch never holds the socket.

import { execFile } from 'node:child_process';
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
  private readonly timeoutMs: number;

  constructor(repo: string, git = 'git', timeoutMs = 60_000) {
    this.repo = repo;
    this.git = git;
    this.timeoutMs = timeoutMs;
  }

  private run(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(this.git, ['-C', this.repo, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30', ...args], {
        encoding: 'utf8', maxBuffer: 64 << 20, timeout: this.timeoutMs, killSignal: 'SIGKILL',
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      }, (e, out) => (e ? reject(new Error(`git ${args[0]}: ${e.message}`)) : resolve(out)));
    });
  }

  /** `git fetch origin` in the agent's clone. */
  async fetch(): Promise<void> {
    await this.run(['fetch', '--quiet', 'origin']);
  }

  /** The commit of `origin/main`. */
  async head(): Promise<string> {
    return (await this.run(['rev-parse', 'origin/main'])).trim();
  }

  /** The ledger spec and the effectivity table of `origin/main` (or of `commit`), and its commit. */
  async read(commit?: string): Promise<MainPages> {
    const at = commit ?? (await this.head());
    const metadata = await this.run(['show', `${at}:docs/governance/metadata.md`]);
    const tracking = await this.run(['show', `${at}:docs/governance/tracking.md`]);
    const { spec: table } = parseTableSpec(metadata, parseCtx(at));
    if (!table) throw new Error(`metadata.md at ${at} gives no table spec`);
    return { spec: ledgerSpec(table), effectivity: parseEffectivity(tracking, metadata), commit: at };
  }
}

/**
 * Fetch every `everyMs` and, when `origin/main` moved past `since`, read main again and hand the
 * reading to `apply`. One round at a time; returns a function that stops it.
 */
export function followMain(koine: Pick<KoineMain, 'fetch' | 'head' | 'read'>, since: string, apply: (m: MainPages) => void, everyMs: number, log?: (m: string) => void): () => void {
  let last = since;
  let busy = false;
  const timer = setInterval(() => {
    if (busy) return;
    busy = true;
    void (async () => {
      try {
        await koine.fetch();
        const head = await koine.head();
        if (head !== last) {
          const m = await koine.read(head);
          last = head;
          apply(m);
        }
      } catch (e) {
        log?.(`ledger agent: reading koine's main failed: ${JSON.stringify((e as Error).message)}`);
      } finally {
        busy = false;
      }
    })();
  }, everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
