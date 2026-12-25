// The reconciler's reading of koine's main (koine/0.3/A05/T01 D1, the inventory's rows 1–3): its
// first-parent history, the records and ADRs each commit adds or changes against its first parent,
// and their text at a commit. It reads the agent's own clone of koine (deploy/README.md, Ledger
// agent, step 6: a read-only credential); `git ls-remote` tells whether main moved before anything is
// fetched. git runs asynchronously, with a time limit (../exec.ts) and no terminal prompt (as koine-main.ts).
// A renamed record is read as changed, against its old path (`--find-renames`, review 1 L2).
// A file or a parent that is not there is undefined; a read that fails throws a GitReadError, with
// git's exit code and stderr, and is never taken for one that is not there (koine/0.3/A05/T08 D2,
// DD-430): when `show` cannot read a path it asks `ls-tree` whether the path is there, and `parent`
// reads the commit's parents from `rev-list --parents`, where a root commit lists none.

import { execWithin } from '../exec.ts';
import { fetchOrigin } from '../fetch.ts';

/** A path a commit adds (`A`) or changes (`M`; a rename too, with the old path in `from`) against its first parent. */
export interface Change {
  path: string;
  status: 'A' | 'M';
  from?: string;
}

export interface ReconcileGit {
  /** The commit `main` points to on the remote (`git ls-remote`), without fetching. */
  remoteMain(): Promise<string>;
  /** `git fetch origin` (only when main moved), one at a time in the clone (../fetch.ts). */
  fetch(): Promise<void>;
  /** The commit `origin/main` points to in the clone. */
  head(): Promise<string>;
  /** The first-parent commits after `since` up to `head`, oldest first (`since` excluded); from the root when `since` is undefined. */
  firstParents(since: string | undefined, head: string): Promise<string[]>;
  /** Whether the clone holds the commit. */
  has(commit: string): Promise<boolean>;
  /** Whether `a` is `b` or an ancestor of it (`merge-base --is-ancestor`). */
  isAncestor(a: string, b: string): Promise<boolean>;
  /** The commit's committer time, `YYYY-MM-DDTHH:MM:SSZ`. */
  commitTime(commit: string): Promise<string>;
  /** The records (`progress/history/`) and ADRs (`docs/decisions/`) the commit adds or changes against its first parent. */
  changes(commit: string): Promise<Change[]>;
  /** A file's text at a commit; undefined when it is not there; a read that fails throws. */
  show(commit: string, path: string): Promise<string | undefined>;
  /** The commit's first parent; undefined for a root commit; a read that fails throws. */
  parent(commit: string): Promise<string | undefined>;
}

/**
 * A read of git that failed: the command's arguments, git's exit code (or what ended it) and its stderr. CliGit
 * throws it, and so do import/tree.ts, plan.ts (through tree.ts's `readGit`) and reconcile.ts's `readMerge`. Where
 * the command itself ended well and git did not give what it lists, `code` is its exit code or `not there`, and
 * `stderr` says what was not given; where the time limit ended it, `stderr` begins with that (exec.ts).
 */
export class GitReadError extends Error {
  constructor(readonly args: readonly string[], readonly code: number | string, readonly stderr: string) {
    super(`git ${args.join(' ')}: ${typeof code === 'number' ? `exit ${code}` : code}${stderr.trim() === '' ? '' : `: ${stderr.trim()}`}`);
    this.name = 'GitReadError';
  }
}

export const WATCHED = ['progress/history/', 'docs/decisions/'];

export class CliGit implements ReconcileGit {
  constructor(private readonly repo: string, private readonly git = 'git', private readonly timeoutMs = 60_000) {}

  private run(args: string[], ok: number[] = [0]): Promise<{ code: number; out: string }> {
    return new Promise((resolve, reject) => {
      execWithin(this.timeoutMs, this.git, ['-C', this.repo, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30', ...args], {
        maxBuffer: 256 << 20,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      }, (e, out, err) => {
        const code = e ? (typeof (e as { code?: unknown }).code === 'number' ? (e as { code: number }).code : -1) : 0;
        if (ok.includes(code)) return resolve({ code, out });
        // git's exit code; else what ended it: the time limit's kill, a spawn that failed or a buffer past its limit.
        const x = e as Error & { code?: unknown; signal?: string | null };
        reject(new GitReadError(args, code !== -1 ? code : x.signal ? `killed (${x.signal})` : x.message, String(err ?? '')));
      });
    });
  }

  async remoteMain(): Promise<string> {
    const out = (await this.run(['ls-remote', 'origin', 'refs/heads/main'])).out.trim();
    const sha = out.split(/\s+/)[0] ?? '';
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('git ls-remote: origin has no main');
    return sha;
  }

  fetch(): Promise<void> {
    return fetchOrigin(this.repo, args => this.run(args));
  }

  async head(): Promise<string> {
    return (await this.run(['rev-parse', 'origin/main'])).out.trim();
  }

  async firstParents(since: string | undefined, head: string): Promise<string[]> {
    const out = (await this.run(['rev-list', '--first-parent', '--reverse', since === undefined ? head : `${since}..${head}`])).out;
    return out.split('\n').filter(Boolean);
  }

  async has(commit: string): Promise<boolean> {
    return (await this.run(['cat-file', '-e', `${commit}^{commit}`], [0, 1, 128])).code === 0;
  }

  async isAncestor(a: string, b: string): Promise<boolean> {
    return (await this.run(['merge-base', '--is-ancestor', a, b], [0, 1])).code === 0;
  }

  async commitTime(commit: string): Promise<string> {
    const t = Number((await this.run(['show', '-s', '--format=%ct', commit])).out.trim());
    if (!Number.isInteger(t)) throw new Error(`git show: no committer time for ${commit}`);
    return `${new Date(t * 1000).toISOString().slice(0, 19)}Z`;
  }

  async parent(commit: string): Promise<string | undefined> {
    // The commit and its parents, on one line; a root commit lists none. Any other exit than 0 is a read that failed.
    const args = ['rev-list', '--parents', '-n', '1', commit];
    const line = (await this.run(args)).out.trim().split(' ');
    if (!/^[0-9a-f]{40,64}$/.test(line[0])) throw new GitReadError(args, 0, `no commit line for ${commit}`);
    return line[1];
  }

  async changes(commit: string): Promise<Change[]> {
    const parent = await this.parent(commit);
    const args = parent
      ? ['diff-tree', '-r', '--no-commit-id', '--find-renames', '--name-status', '-z', parent, commit, '--', ...WATCHED]
      : ['diff-tree', '-r', '--no-commit-id', '--root', '--find-renames', '--name-status', '-z', commit, '--', ...WATCHED];
    const parts = (await this.run(args)).out.split('\0');
    const out: Change[] = [];
    // With `-z`: status, path (a rename: `R<score>`, the old path, the new path), …
    for (let i = 0; i + 1 < parts.length;) {
      const status = parts[i];
      if (status.startsWith('R') && i + 2 < parts.length) {
        const [from, path] = [parts[i + 1], parts[i + 2]];
        if (path.endsWith('.md')) out.push({ path, status: 'M', from });
        i += 3;
        continue;
      }
      const path = parts[i + 1];
      if ((status === 'A' || status === 'M') && path.endsWith('.md')) out.push({ path, status });
      i += 2;
    }
    return out;
  }

  async show(commit: string, path: string): Promise<string | undefined> {
    try {
      return (await this.run(['show', `${commit}:${path}`])).out;
    } catch (e) {
      // git show exits 128 both for a path the commit does not hold and for a read that fails; ls-tree
      // tells them apart without git's message: it lists the path or lists nothing (a literal path, exit 0
      // either way), and fails itself when the commit does not read.
      if (!(e instanceof GitReadError)) throw e;
      if ((await this.run(['ls-tree', '-z', '--full-tree', commit, '--', path])).out === '') return undefined;
      throw e;
    }
  }
}
