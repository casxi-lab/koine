// The reconciler's reading of koine's main (koine/0.3/A05/T01 D1, the inventory's rows 1–3): its
// first-parent history, the records and ADRs each commit adds or changes against its first parent,
// and their text at a commit. It reads the agent's own clone of koine (deploy/README.md, Ledger
// agent, step 6: a read-only credential); `git ls-remote` tells whether main moved before anything is
// fetched. git runs asynchronously, with a time limit and no terminal prompt (as koine-main.ts).

import { execFile } from 'node:child_process';

/** A path a commit adds (`A`) or changes (`M`) against its first parent. */
export interface Change {
  path: string;
  status: 'A' | 'M';
}

export interface ReconcileGit {
  /** The commit `main` points to on the remote (`git ls-remote`), without fetching. */
  remoteMain(): Promise<string>;
  /** `git fetch origin` (only when main moved). */
  fetch(): Promise<void>;
  /** The commit `origin/main` points to in the clone. */
  head(): Promise<string>;
  /** The first-parent commits after `since` up to `head`, oldest first (`since` excluded). */
  firstParents(since: string, head: string): Promise<string[]>;
  /** The records (`progress/history/`) and ADRs (`docs/decisions/`) the commit adds or changes against its first parent. */
  changes(commit: string): Promise<Change[]>;
  /** A file's text at a commit; undefined when it is not there. */
  show(commit: string, path: string): Promise<string | undefined>;
  /** The commit's first parent; undefined for a root commit. */
  parent(commit: string): Promise<string | undefined>;
}

export const WATCHED = ['progress/history/', 'docs/decisions/'];

export class CliGit implements ReconcileGit {
  constructor(private readonly repo: string, private readonly git = 'git', private readonly timeoutMs = 60_000) {}

  private run(args: string[], ok: number[] = [0]): Promise<{ code: number; out: string }> {
    return new Promise((resolve, reject) => {
      execFile(this.git, ['-C', this.repo, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30', ...args], {
        encoding: 'utf8', maxBuffer: 256 << 20, timeout: this.timeoutMs, killSignal: 'SIGKILL',
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
      }, (e, out) => {
        const code = e ? (typeof (e as { code?: unknown }).code === 'number' ? (e as { code: number }).code : -1) : 0;
        if (ok.includes(code)) resolve({ code, out });
        else reject(new Error(`git ${args[0]}: ${(e as Error).message}`));
      });
    });
  }

  async remoteMain(): Promise<string> {
    const out = (await this.run(['ls-remote', 'origin', 'refs/heads/main'])).out.trim();
    const sha = out.split(/\s+/)[0] ?? '';
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('git ls-remote: origin has no main');
    return sha;
  }

  async fetch(): Promise<void> {
    await this.run(['fetch', '--quiet', 'origin']);
  }

  async head(): Promise<string> {
    return (await this.run(['rev-parse', 'origin/main'])).out.trim();
  }

  async firstParents(since: string, head: string): Promise<string[]> {
    const out = (await this.run(['rev-list', '--first-parent', '--reverse', `${since}..${head}`])).out;
    return out.split('\n').filter(Boolean);
  }

  async parent(commit: string): Promise<string | undefined> {
    const r = await this.run(['rev-parse', '--verify', '--quiet', `${commit}^1`], [0, 1]);
    return r.code === 0 ? r.out.trim() : undefined;
  }

  async changes(commit: string): Promise<Change[]> {
    const parent = await this.parent(commit);
    const args = parent
      ? ['diff-tree', '-r', '--no-commit-id', '--no-renames', '--name-status', '-z', parent, commit, '--', ...WATCHED]
      : ['diff-tree', '-r', '--no-commit-id', '--root', '--no-renames', '--name-status', '-z', commit, '--', ...WATCHED];
    const parts = (await this.run(args)).out.split('\0');
    const out: Change[] = [];
    // With `-z`: status, path, status, path, …
    for (let i = 0; i + 1 < parts.length; i += 2) {
      const status = parts[i];
      const path = parts[i + 1];
      if ((status === 'A' || status === 'M') && path.endsWith('.md')) out.push({ path, status });
    }
    return out;
  }

  async show(commit: string, path: string): Promise<string | undefined> {
    const r = await this.run(['show', `${commit}:${path}`], [0, 128]);
    return r.code === 0 ? r.out : undefined;
  }
}
