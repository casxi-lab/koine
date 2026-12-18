// What the ledger agent reads from koine's main (inventory row 58 and the ledger spec): the table
// spec of docs/governance/metadata.md, from which the ledger spec is built, the effectivity table
// of docs/governance/tracking.md, the public key directory atlas/ledger/keys/ the export verifies
// signatures with and the agent signs only with the key in use of (batch 3, inventory row 78; batch
// 4, verification R3-L4 of batch 3), the columns of the snapshot tables T56–T61, the plan
// entities the active-slot and next-step functions read (koine/0.3/A03/T01, ledger/plan.ts: the
// stage plans and the tasks' records of the current stages and of the effectivity table's), and the
// list of main's files the preview checks cell texts against (ledger/cells.ts; koine/0.3/A05/T06 D4). They
// come from the agent's own clone of koine, which its user owns
// and the owner's user cannot write (so a session cannot move `origin/main`). The agent fetches it on
// a timer with the system's git and reads both pages again when `origin/main` moved (`followMain`).
//
// git runs asynchronously, off the event loop, with a time limit, no terminal prompt and a low-speed
// limit for HTTP, so a stalled fetch never holds the socket.

import { execFile } from 'node:child_process';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { ledgerSpec } from '../spec-json.ts';
import { KEYS_DIR, parseKeyDirectory, type KeyDirectory } from '../export/keys.ts';
import { KNOWN, type SnapshotType } from '../export/snapshot.ts';
import { effectivityRows } from './effectivity.ts';
import { AddOrder, PlanCache, readPlan, type PlanAt } from '../plan.ts';
import { GitTree } from '../import/tree.ts';

export interface MainPages {
  spec: LedgerSpec;
  effectivity: Map<string, LedgerState>;
  /** Project → its current stage, from the same table. */
  stages: Map<string, string>;
  /** The key directory, or why it does not load. */
  keys: KeyDirectory | Error;
  /** The columns of the snapshot tables T56–T61 in metadata.md, in order. */
  columns: Record<SnapshotType, string[]>;
  /** The table spec of metadata.md (the rendered status page's headers, koine/0.3/A05/T02). */
  table: TableSpec;
  /** The plan entities (koine/0.3/A03/T01, ledger/plan.ts): the current stages and those of the effectivity table. */
  plan: PlanAt;
  /** The paths of the commit's files (`git ls-tree -r`): what the preview's check of the cell texts reads (ledger/cells.ts). */
  files: ReadonlySet<string>;
  commit: string;
}

export class KoineMain {
  private readonly repo: string;
  private readonly git: string;
  private readonly timeoutMs: number;
  private readonly plans = new PlanCache();
  private readonly order: AddOrder;

  constructor(repo: string, git = 'git', timeoutMs = 60_000) {
    this.repo = repo;
    this.order = new AddOrder(repo);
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

  /** The key directory at a commit (its files read with git), or why it does not load. */
  private async keys(at: string): Promise<KeyDirectory | Error> {
    try {
      const names = (await this.run(['ls-tree', '--name-only', '-z', at, `${KEYS_DIR}/`])).split('\0').filter(Boolean);
      const files = new Map<string, string>();
      for (const n of names) files.set(n.slice(KEYS_DIR.length + 1), await this.run(['show', `${at}:${n}`]));
      return parseKeyDirectory(files);
    } catch (e) {
      return e as Error;
    }
  }

  /** The ledger spec, the effectivity table, the key directory, the plan and the files of `origin/main` (or of `commit`), and its commit. */
  async read(commit?: string): Promise<MainPages> {
    const at = commit ?? (await this.head());
    const metadata = await this.run(['show', `${at}:docs/governance/metadata.md`]);
    const tracking = await this.run(['show', `${at}:docs/governance/tracking.md`]);
    const { spec: table } = parseTableSpec(metadata, parseCtx(at));
    if (!table) throw new Error(`metadata.md at ${at} gives no table spec`);
    const rows = effectivityRows(tracking, metadata);
    const stages = new Map(rows.map(r => [r.project, r.stage]));
    return {
      spec: ledgerSpec(table), effectivity: new Map(rows.map(r => [r.project, r.state])), stages,
      keys: await this.keys(at), commit: at, table, plan: await readPlan(new GitTree(this.repo, at, this.plans.blobs), this.plans, stages, table, this.order),
      files: new Set((await this.run(['ls-tree', '-r', '--name-only', '-z', at])).split('\0').filter(Boolean)),
      columns: Object.fromEntries(Object.keys(KNOWN).map(t => [t, table.names(t)])) as Record<SnapshotType, string[]>,
    };
  }
}

/**
 * Fetch every `everyMs` and, when `origin/main` moved past `since`, read main again and hand the
 * reading to `apply`. One round at a time; returns a function that stops it and resolves once the
 * round under way (a fetch writes into the clone) has ended.
 */
export function followMain(koine: Pick<KoineMain, 'fetch' | 'head' | 'read'>, since: string, apply: (m: MainPages) => void, everyMs: number, log?: (m: string) => void): () => Promise<void> {
  let last = since;
  let busy = false;
  let round: Promise<void> = Promise.resolve();
  const timer = setInterval(() => {
    if (busy) return;
    busy = true;
    round = (async () => {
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
  return () => {
    clearInterval(timer);
    return round;
  };
}
