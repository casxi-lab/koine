// What the ledger agent reads from koine's main (inventory row 58 and the ledger spec): the table
// spec of docs/governance/metadata.md, from which the ledger spec is built, the effectivity table
// of docs/governance/tracking.md, the public key directory atlas/ledger/keys/ the export verifies
// signatures with and the agent signs only with the key in use of (batch 3, inventory row 78; batch
// 4, verification R3-L4 of batch 3), the columns of the snapshot tables T56–T61, the plan
// entities the active-slot and next-step functions read (koine/0.3/A03/T01, ledger/plan.ts: the
// stage plans and the tasks' records of the current stages and of the effectivity table's), and the
// list of main's files the cell texts are checked against (ledger/cells.ts; koine/0.3/A05/T06 D4). They
// come from the agent's own clone of koine, which its user owns
// and the owner's user cannot write (so a session cannot move `origin/main`). The agent fetches it on
// a timer with the system's git, and at once when an event of GitHub's says that main moved (main.ts,
// ../inbound/wake.ts; DD-546), and reads both pages again when `origin/main` moved (`followMain`).
//
// git runs asynchronously, off the event loop, with a time limit, no terminal prompt and a low-speed
// limit for HTTP, so a stalled fetch never holds the socket.

import type { TableSpec } from '../../extractor/lib/spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { ledgerSpec } from '../spec-json.ts';
import { KEYS_DIR, parseKeyDirectory, type KeyDirectory } from '../export/keys.ts';
import { KNOWN, type SnapshotType } from '../export/snapshot.ts';
import { effectivityRows } from './effectivity.ts';
import { execWithin } from '../exec.ts';
import { fetchOrigin } from '../fetch.ts';
import { rounds } from '../inbound/wake.ts';
import { AddOrder, PlanCache, readPlan, type PlanAt } from '../plan.ts';
import { GitTree } from '../import/tree.ts';
import { tableSpecOf } from '../table-spec.ts';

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
  /** The paths of the commit's files (`git ls-tree -r`): what the check of the cell texts reads (ledger/cells.ts). */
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
      execWithin(this.timeoutMs, this.git, ['-C', this.repo, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30', ...args], {
        maxBuffer: 64 << 20,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      }, (e, out) => (e ? reject(new Error(`git ${args[0]}: ${e.message}`)) : resolve(out)));
    });
  }

  /** `git fetch origin` in the agent's clone, one at a time in it: the reconciler fetches it too (../fetch.ts). */
  fetch(): Promise<void> {
    return fetchOrigin(this.repo, args => this.run(args));
  }

  /** The commit of `origin/main`. */
  async head(): Promise<string> {
    return (await this.run(['rev-parse', 'origin/main'])).trim();
  }

  /** Whether `commit` is `main`, a commit read here, or behind it: one that the clone does not have is not. */
  async has(commit: string, main: string): Promise<boolean> {
    try {
      await this.run(['merge-base', '--is-ancestor', commit, main]);
      return true;
    } catch {
      return false;
    }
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
    const table = tableSpecOf(metadata, at);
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
 * Fetch every `everyMs`, and at once when `wake` is called, and, when `origin/main` moved past `since`, read main again and
 * hand the reading to `apply`. One round at a time; a `wake` that comes during one is followed by one more (`rounds`).
 * `reread` wakes it too, and answers once a round begun after it has ended, with why that failed, or undefined.
 * `stop` ends it, and resolves once the round under way (a fetch writes into the clone) has ended.
 */
export function followMain(koine: Pick<KoineMain, 'fetch' | 'head' | 'read'>, since: string, apply: (m: MainPages) => void, everyMs: number, log?: (m: string) => void): { wake(): void; reread(): Promise<string | undefined>; stop(): Promise<void> } {
  let last = since;
  let stopped = false;
  let round: Promise<void> = Promise.resolve();
  let asking: ((why: string | undefined) => void)[] = [];
  /** One round; why it failed, or undefined. */
  const read = async (): Promise<string | undefined> => {
    if (stopped) return 'the agent stops';
    try {
      await koine.fetch();
      const head = await koine.head();
      if (head !== last) {
        const m = await koine.read(head);
        last = head;
        apply(m);
      }
      return undefined;
    } catch (e) {
      log?.(`ledger agent: reading koine's main failed: ${JSON.stringify((e as Error).message)}`);
      return (e as Error).message;
    }
  };
  const { poll, wake } = rounds(() => (round = (async () => {
    const asked = asking;
    asking = [];
    const why = await read();
    for (const answer of asked) answer(why);
  })()));
  const timer = setInterval(poll, everyMs);
  timer.unref();
  return {
    wake,
    reread: () => new Promise(resolve => {
      asking.push(resolve);
      wake();
    }),
    stop: () => {
      stopped = true;
      clearInterval(timer);
      return round;
    },
  };
}
