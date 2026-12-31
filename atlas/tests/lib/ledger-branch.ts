// An invented `ledger` branch for the tests that read the export (koine/0.3/A05/T02 D3): the events as the
// export writes them (events/<UTC day>.jsonl, one JCS line per event, a chain of seq, prev and hash) with
// HEAD.json and the snapshot files given, committed without a checkout (as ledger/export/repo.ts does) at a
// given time, so a test can lay several commits of the branch beside main's. Its git commands, and those of
// gitIn in tests/ledger/review.test.ts and hashOf in tests/lib/worktree.test.ts, run through gitSync, which
// kills a command that does not finish in time (DD-297).

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eventHash, ZERO_HASH } from '../../ledger/hash.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { GIT_ENV } from './temp-repo.ts';

/** An event as a test writes it: the export adds seq, prev and hash; the rest has defaults. */
export type EventDraft = { type: string; project: string; subject: string; payload: Record<string, unknown> } & Partial<Pick<LedgerEvent, 'mode' | 'corrects'>> & { id?: string; at?: string; source?: string };

/** The drafts as stored events: seq from `from`, each `prev` the hash of the one before (`prev` of the first). */
export function chain(drafts: readonly EventDraft[], from = 1, prev = ZERO_HASH): LedgerEvent[] {
  const out: LedgerEvent[] = [];
  let last = prev;
  drafts.forEach((d, i) => {
    const seq = from + i;
    const ev: Record<string, unknown> = {
      id: d.id ?? `test-${seq}-${d.type.replace(/[^a-z.]/g, '')}`, type: d.type, project: d.project, subject: d.subject, expect: 0,
      mode: d.mode ?? 'ledger', source: d.source ?? 'session', actor: { session: 'project', label: 'test' },
      at: d.at ?? '2026-12-07T08:00:00Z', payload: d.payload, sig: `${'A'.repeat(85)}A==`, seq, prev: last,
      ...(d.corrects !== undefined ? { corrects: d.corrects } : {}),
    };
    ev.hash = eventHash(ev);
    last = ev.hash as string;
    out.push(ev as LedgerEvent);
  });
  return out;
}

/** The files of the branch for `events` (one day's file) and `files` (snapshots), with HEAD.json. */
export function branchFiles(events: readonly LedgerEvent[], files: Record<string, string>, head: { reconciledThrough?: string; exportedAt?: string } = {}, day = '2026-12-07'): Record<string, string> {
  const last = events.at(-1);
  return {
    ...(events.length > 0 ? { [`events/${day}.jsonl`]: events.map(e => `${jcs(e)}\n`).join('') } : {}),
    'HEAD.json': `${jcs({ seq: last?.seq ?? 0, hash: last?.hash ?? ZERO_HASH, reconciled_through: head.reconciledThrough ?? 0, exported_at: head.exportedAt ?? '2026-12-07T08:00:30Z' })}\n`,
    ...files,
  };
}

/**
 * How long one git command of these helpers may run before it is killed (DD-297, OD-D441). execFileSync
 * blocks the worker's event loop, and a case's time limit is a timer in that loop: a git child that never
 * ends stopped a whole full run for 25 minutes. 20 s is below the shortest limit of a case that reaches
 * these helpers, 60 s (vitest's testTimeout, and LIMIT in tests/ledger/review.test.ts; the cases of
 * tests/ledger/read-export.test.ts have 120 s, the other read-export, rollback and shadow cases 300 s,
 * hooks 120 s), leaving 40 s for what the case did before; these commands take some 20 ms, at most 0.13 s
 * when the eight test files that use them ran in parallel.
 */
export const GIT_TIMEOUT_MS = 20_000;

/** A git command that did not finish within its time and was killed; the message names the command. */
export class GitTimeoutError extends Error {
  override name = 'GitTimeoutError';
}

/**
 * Git with `args` (stdout as UTF-8 text), killed after `timeout` ms (GIT_TIMEOUT_MS by default) with
 * SIGKILL, which it cannot catch or ignore; a command so killed throws a GitTimeoutError naming the command
 * and its directory, where execFileSync's own error says only `spawnSync git ETIMEDOUT`.
 */
export function gitSync(args: readonly string[], o: { cwd?: string; env: NodeJS.ProcessEnv; input?: string; timeout?: number }): string {
  const timeout = o.timeout ?? GIT_TIMEOUT_MS;
  try {
    return execFileSync('git', args, { cwd: o.cwd, env: o.env, encoding: 'utf8', input: o.input, timeout, killSignal: 'SIGKILL' });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ETIMEDOUT') throw e;
    const stdin = o.input === undefined ? '' : `, ${Buffer.byteLength(o.input)} bytes on stdin`;
    throw new GitTimeoutError(`git ${args.join(' ')} (in ${o.cwd ?? process.cwd()}${stdin}) did not finish within ${timeout} ms and was killed (DD-297)`, { cause: e });
  }
}

const run = (repo: string, args: string[], o: { input?: string; env?: NodeJS.ProcessEnv } = {}) =>
  gitSync(args, { cwd: repo, env: { ...GIT_ENV, ...o.env }, input: o.input }).trim();

/**
 * Commit `files` (path → text; the whole tree of the commit) on the branch `ref` of `repo` (default `ledger`),
 * after its tip when it has one, at `date` (ISO 8601); returns the commit. Nothing is checked out.
 */
export function commitBranch(repo: string, files: Record<string, string>, date: string, ref = 'ledger'): string {
  const scratch = mkdtempSync(path.join(tmpdir(), 'atlas-ledger-index-'));
  try {
    const index = { GIT_INDEX_FILE: path.join(scratch, 'index') };
    for (const [p, text] of Object.entries(files)) {
      const blob = run(repo, ['hash-object', '-w', '--stdin'], { input: text });
      run(repo, ['update-index', '--add', '--cacheinfo', `100644,${blob},${p}`], { env: index });
    }
    const tree = run(repo, ['write-tree'], { env: index });
    const parent = (() => {
      try {
        return run(repo, ['rev-parse', '--verify', '--quiet', `refs/heads/${ref}`]);
      } catch (e) {
        // no such branch yet; a command killed for its time is not that
        if (e instanceof GitTimeoutError) throw e;
        return '';
      }
    })();
    const commit = run(repo, ['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', 'export'], { env: { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
    run(repo, ['update-ref', `refs/heads/${ref}`, commit]);
    return commit;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
