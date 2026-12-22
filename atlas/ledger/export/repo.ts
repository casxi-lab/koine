// The export's clone of koine and its `ledger` branch (koine's docs/governance/metadata.md, 导出、对账与
// 重建; inventory rows 74 and 77). The branch holds only what the export writes (events/, snapshot/,
// HEAD.json): its first commit has no parent, so it carries no `.github/` and a push of it starts no
// workflow; main's workflows run on pushes to main only (tests/ledger/export.test.ts checks both).
//
// A batch is one commit built without a checkout: the blobs are written with `git hash-object`, the
// tree with a private index file, the commit with `git commit-tree` (author and date from the
// export's identity and the injected clock). It is pushed as `<commit>:refs/heads/ledger` and nothing
// else: no `+`, no --force, no tags, no other ref, so a push that is not a fast-forward is refused.
// That form alone keeps the branch to fast-forwards: the `ledger` ruleset on GitHub lets deploy keys as
// a class bypass it, always (koine's metadata.md, 导出、对账与重建), so its rules against pushes that are
// not fast-forwards and against deletion do not hold for the export's key (DD-321).
//
// git runs as a child process with a time limit, no terminal prompt and a low-speed limit for HTTP,
// off the event loop. A git command that fails is a RepoGitError, which says whether it is one that
// connects to the remote (`ls-remote`, `fetch`, `push`; by the command, however it ended) or one of the
// clone, whose failure is an alarm of the export (exporter.ts). A file the commit's tree lists and git
// does not read is such a failure, never a file that is not there (koine/0.3/A05/T09 D2; DD-456).

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import path from 'node:path';

export const LEDGER_REF = 'refs/heads/ledger';

export interface Identity { name: string; email: string }

export interface RepoOptions {
  git?: string;
  remote?: string;
  timeoutMs?: number;
  identity: Identity;
}

/** The commands that connect to the remote; every other one reads or writes the clone only. */
const REMOTE: ReadonlySet<string> = new Set(['ls-remote', 'fetch', 'push']);

/** A git command of the export that failed; `remote`: one that connects to the remote. */
export class RepoGitError extends Error {
  constructor(message: string, readonly remote: boolean) {
    super(message);
    this.name = 'RepoGitError';
  }
}

/** The SHA-1 of a git blob with this content (what `git hash-object` gives). */
export const blobId = (text: string): string => {
  const body = Buffer.from(text, 'utf8');
  return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
};

export class LedgerRepo {
  readonly dir: string;
  private readonly git: string;
  private readonly remote: string;
  private readonly timeoutMs: number;
  private readonly identity: Identity;

  constructor(dir: string, o: RepoOptions) {
    this.dir = dir;
    this.git = o.git ?? 'git';
    this.remote = o.remote ?? 'origin';
    this.timeoutMs = o.timeoutMs ?? 60_000;
    this.identity = o.identity;
  }

  /** Run git in the clone; rejects with a RepoGitError on a non-zero exit (with git's message), and kills it at the time limit. */
  run(args: string[], o: { input?: string; env?: Record<string, string>; ok?: number[] } = {}): Promise<{ code: number; out: string }> {
    const failed = (message: string) => new RepoGitError(message, REMOTE.has(args[0]));
    return new Promise((resolve, reject) => {
      const child = spawn(this.git, ['-C', this.dir, '-c', 'http.lowSpeedLimit=1000', '-c', 'http.lowSpeedTime=30', ...args], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...o.env },
      });
      let out = '';
      let err = '';
      child.stdout.setEncoding('utf8').on('data', (x: string) => (out += x));
      child.stderr.setEncoding('utf8').on('data', (x: string) => (err += x));
      const timer = setTimeout(() => child.kill('SIGKILL'), this.timeoutMs);
      child.on('error', e => (clearTimeout(timer), reject(failed(`git ${args[0]}: ${e.message}`))));
      child.on('close', (code, signal) => {
        clearTimeout(timer);
        if (signal) return reject(failed(`git ${args[0]}: killed (${signal}) after ${this.timeoutMs} ms`));
        if (code === 0 || (o.ok ?? []).includes(code ?? -1)) return resolve({ code: code ?? 0, out });
        reject(failed(`git ${args[0]} exited ${code}: ${err.trim()}`));
      });
      child.stdin.on('error', () => undefined);
      child.stdin.end(o.input ?? '');
    });
  }

  /** The remote's `ledger` commit (fetched into the clone), or null while the branch does not exist. */
  async fetchTip(): Promise<string | null> {
    const { out } = await this.run(['ls-remote', this.remote, LEDGER_REF]);
    const sha = out.split('\t')[0].trim();
    if (!sha) return null;
    // Fetched only when the remote moved past what the clone already has.
    const local = (await this.run(['rev-parse', '--verify', '-q', `refs/remotes/${this.remote}/ledger`], { ok: [1] })).out.trim();
    if (local !== sha) await this.run(['fetch', '--quiet', '--no-tags', this.remote, `+${LEDGER_REF}:refs/remotes/${this.remote}/ledger`]);
    return sha;
  }

  /**
   * A file's text at a commit, or undefined when the commit's tree does not list it (`ls-tree`: a file or a
   * directory that is not there is an empty answer, exit 0). One listed that does not read, or a tree that
   * does not, throws with the path (koine/0.3/A05/T09 D2; `cat-file -e` answers 1 for both).
   */
  async read(commit: string, file: string): Promise<string | undefined> {
    try {
      const id = /^[0-7]+ blob ([0-9a-f]+)\t/.exec((await this.run(['ls-tree', '-z', '--full-tree', commit, '--', file])).out)?.[1];
      return id === undefined ? undefined : (await this.run(['cat-file', 'blob', id])).out;
    } catch (e) {
      throw e instanceof RepoGitError ? new RepoGitError(`${file} at ${commit.slice(0, 8)} does not read: ${e.message}`, e.remote) : e;
    }
  }

  /** Every entry of a commit's tree, recursively: path → mode, type and object id (none without a commit). */
  async entries(commit: string | null): Promise<Map<string, { mode: string; type: string; id: string }>> {
    const m = new Map<string, { mode: string; type: string; id: string }>();
    if (!commit) return m;
    const { out } = await this.run(['ls-tree', '-r', '-z', '--full-tree', commit]);
    for (const entry of out.split('\0')) {
      const tab = entry.indexOf('\t');
      if (tab === -1) continue;
      const [mode, type, id] = entry.slice(0, tab).split(' ');
      m.set(entry.slice(tab + 1), { mode, type, id });
    }
    return m;
  }

  /** One commit: `parent`'s tree (empty without one) with `changes` written in and `removals` taken out; its id. */
  async commit(parent: string | null, changes: ReadonlyMap<string, string>, message: string, at: string, removals: readonly string[] = []): Promise<string> {
    const gitDir = path.resolve(this.dir, (await this.run(['rev-parse', '--git-dir'])).out.trim());
    const index = path.join(gitDir, 'ledger-export.index');
    rmSync(index, { force: true });
    const env = { GIT_INDEX_FILE: index };
    try {
      await this.run(parent ? ['read-tree', parent] : ['read-tree', '--empty'], { env });
      const lines: string[] = [];
      for (const [file, text] of [...changes].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
        const id = (await this.run(['hash-object', '-w', '--stdin'], { input: text })).out.trim();
        lines.push(`100644 ${id}\t${file}`);
      }
      // Mode 0 takes an entry out of the index (git update-index --index-info).
      for (const file of removals) lines.push(`0 ${'0'.repeat(40)}\t${file}`);
      await this.run(['update-index', '--index-info'], { env, input: `${lines.join('\n')}\n` });
      const tree = (await this.run(['write-tree'], { env })).out.trim();
      const date = `@${Math.floor(Date.parse(at) / 1000)} +0000`;
      const who = {
        GIT_AUTHOR_NAME: this.identity.name, GIT_AUTHOR_EMAIL: this.identity.email, GIT_AUTHOR_DATE: date,
        GIT_COMMITTER_NAME: this.identity.name, GIT_COMMITTER_EMAIL: this.identity.email, GIT_COMMITTER_DATE: date,
      };
      return (await this.run(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-F', '-'], { env: who, input: `${message}\n` })).out.trim();
    } finally {
      rmSync(index, { force: true });
    }
  }

  /** Push `commit` as the remote's `ledger` (a fast-forward of `parent`, or its creation); 'rejected' when the remote refuses it. */
  async push(commit: string): Promise<'pushed' | 'rejected'> {
    const { code, out } = await this.run(['push', '--porcelain', this.remote, `${commit}:${LEDGER_REF}`], { ok: [1] });
    if (code === 0) {
      // The remote has the batch, whatever becomes of the clone's own ref: failing here would make the export
      // write the batch again. A ref left behind is fetched at the next `fetchTip`, where a cause that stands
      // is told (koine/0.3/A05/T09 D3).
      await this.run(['update-ref', `refs/remotes/${this.remote}/ledger`, commit]).catch(() => undefined);
      return 'pushed';
    }
    if (out.split('\n').some(l => l.startsWith('!\t'))) return 'rejected';
    throw new RepoGitError(`git push failed: ${out.trim()}`, true);
  }
}
