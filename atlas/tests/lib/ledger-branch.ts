// An invented `ledger` branch for the tests that read the export (koine/0.3/A05/T02 D3): the events as the
// export writes them (events/<UTC day>.jsonl, one JCS line per event, a chain of seq, prev and hash) with
// HEAD.json and the snapshot files given, committed without a checkout (as ledger/export/repo.ts does) at a
// given time, so a test can lay several commits of the branch beside main's.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eventHash, ZERO_HASH } from '../../ledger/hash.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { GIT_ENV } from './temp-repo.ts';

/** An event as a test writes it: the export adds seq, prev and hash; the rest has defaults. */
export type EventDraft = { type: string; project: string; subject: string; payload: Record<string, unknown> } & Partial<Pick<LedgerEvent, 'mode'>> & { at?: string; source?: string };

/** The drafts as stored events: seq from `from`, each `prev` the hash of the one before (`prev` of the first). */
export function chain(drafts: readonly EventDraft[], from = 1, prev = ZERO_HASH): LedgerEvent[] {
  const out: LedgerEvent[] = [];
  let last = prev;
  drafts.forEach((d, i) => {
    const seq = from + i;
    const ev: Record<string, unknown> = {
      id: `test-${seq}-${d.type.replace(/[^a-z.]/g, '')}`, type: d.type, project: d.project, subject: d.subject, expect: 0,
      mode: d.mode ?? 'ledger', source: d.source ?? 'session', actor: { session: 'project', label: 'test' },
      at: d.at ?? '2026-12-07T08:00:00Z', payload: d.payload, sig: `${'A'.repeat(85)}A==`, seq, prev: last,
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

const run = (repo: string, args: string[], o: { input?: string; env?: NodeJS.ProcessEnv } = {}) =>
  execFileSync('git', args, { cwd: repo, env: { ...GIT_ENV, ...o.env }, encoding: 'utf8', input: o.input }).trim();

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
      } catch {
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
