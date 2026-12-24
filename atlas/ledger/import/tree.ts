// What the importer reads (koine/0.3/A05/T02 D1, inventory no 1): one pinned commit of a koine
// clone, never a working tree, so the same commit gives the same events byte for byte. git runs
// asynchronously, with a time limit and no terminal prompt, as the reconciler's (reconcile/git.ts);
// files are read through one `git cat-file --batch` per tree and kept by blob id, so the
// continuous mirror, which imports again at every commit of main, reads a record whose blob did not
// change only once (the cache is the caller's, shared between trees).
// A path `git ls-tree` does not list is not there; one it lists and git does not read (its object gone,
// empty, damaged or not readable) is a read that failed, a GitReadError with the path and the blob, as
// git.ts gives for its own reads (koine/0.3/A05/T09 D2; DD-453, DD-457). Neither is kept in the cache.

import { execWithin } from '../exec.ts';
import { GitReadError } from '../reconcile/git.ts';

export interface TreeEntry { path: string; blob: string }
export interface GrepLine { path: string; line: number; text: string }

export interface Tree {
  /** The commit read (40 hex digits). */
  readonly commit: string;
  /** A file's text at the commit; undefined when it is not there; one listed that does not read throws. */
  read(path: string): Promise<string | undefined>;
  /** The files under a directory (recursive), in path order, with their blob ids. */
  list(dir: string): Promise<TreeEntry[]>;
  /** The lines under the directories that match an extended regular expression (git grep -E); a file there that does not read throws. */
  grep(pattern: string, dirs: readonly string[]): Promise<GrepLine[]>;
}

/** Texts by blob id, shared by the trees of one importer (the mirror reads many commits). */
export class BlobCache {
  private readonly m = new Map<string, string>();
  constructor(private readonly max = 20_000) {}
  get(blob: string): string | undefined {
    return this.m.get(blob);
  }
  set(blob: string, text: string): void {
    if (this.m.size >= this.max) this.m.clear();
    this.m.set(blob, text);
  }
}

/** The first lines of what git wrote on stderr, for an error's text. */
const brief = (stderr: string): string => {
  const lines = stderr.split('\n').filter(l => l.trim() !== '');
  return lines.slice(0, 3).join('\n') + (lines.length > 3 ? `\n(${lines.length - 3} more lines)` : '');
};

/**
 * git in a clone, asynchronously, with a time limit and no terminal prompt; `ok`: the exit codes that are
 * answers, any other end a GitReadError. Its messages untranslated: `grep` looks for one of them (UNREAD).
 */
export function readGit(repo: string, args: readonly string[], ok: readonly number[] = [0], timeoutMs = 120_000): Promise<{ code: number; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    execWithin(timeoutMs, 'git', ['-C', repo, ...args], {
      maxBuffer: 512 << 20, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', LANGUAGE: 'en' },
    }, (e, out, err) => {
      const x = e as (Error & { code?: unknown; signal?: string | null }) | null;
      const code = x ? (typeof x.code === 'number' ? x.code : -1) : 0;
      if (ok.includes(code)) resolve({ code, out, err });
      else reject(new GitReadError(args, code !== -1 ? code : x!.signal ? `killed (${x!.signal})` : x!.message, brief(err)));
    });
  });
}

const BATCH = ['cat-file', '--batch'];

/**
 * `git cat-file --batch` on the names: the texts of those it gives, and its stderr. Fewer answers than names, or one
 * cut short, is a read that failed whatever the exit code, never a text (DD-511).
 */
function batch(repo: string, names: readonly string[], timeoutMs: number): Promise<{ texts: Map<string, string>; err: string }> {
  return new Promise((resolve, reject) => {
    const texts = new Map<string, string>();
    if (names.length === 0) return resolve({ texts, err: '' });
    execWithin(timeoutMs, 'git', ['-C', repo, ...BATCH], {
      input: `${names.join('\n')}\n`, encoding: 'buffer', maxBuffer: Infinity, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }, (e, all, err) => {
      if (e) return reject(new GitReadError(BATCH, typeof e.code === 'number' ? e.code : e.signal ? `killed (${e.signal})` : e.message, brief(err)));
      let i = 0;
      for (const name of names) {
        const nl = all.indexOf(0x0a, i);
        const header = all.subarray(i, nl === -1 ? all.length : nl).toString('utf8');
        if (nl !== -1 && header.endsWith(' missing')) {
          i = nl + 1;
          continue;
        }
        const size = / ([0-9]+)$/.exec(header)?.[1];
        const end = nl + 1 + Number(size);
        // The text is there whole when the newline git writes after it is.
        if (nl === -1 || size === undefined || all[end] !== 0x0a) {
          return reject(new GitReadError(BATCH, 0, `no whole answer for ${name}: ${JSON.stringify(header.slice(0, 200))}\n${brief(err)}`));
        }
        texts.set(name, all.subarray(nl + 1, end).toString('utf8'));
        i = end + 1;
      }
      resolve({ texts, err });
    });
  });
}

/**
 * Objects by name (`<commit>:<path>`, or an id) through one `git cat-file --batch` (texts as UTF-8), with
 * the same time limit as `readGit`: past it the process is killed and the read fails, so a stuck git does
 * not hold the mirror busy for good (review 1 L4). A name git answers `missing` for is left out: a path
 * the commit does not hold, or an object git does not read; for blobs `ls-tree` lists, `listedBlobs`.
 */
export async function catFile(repo: string, names: readonly string[], timeoutMs = 120_000): Promise<Map<string, string>> {
  return (await batch(repo, names, timeoutMs)).texts;
}

/**
 * The texts of files `git ls-tree` lists at a commit (`at`), by blob id, through one `git cat-file
 * --batch`. git answers `missing`, exit 0, for a blob it does not read (its object gone, empty or not
 * readable, only its stderr saying which): the file is there, so that throws, with the path, the blob and
 * what git said, and is never left out as one that is not there (koine/0.3/A05/T09 D2, DD-453).
 */
export async function listedBlobs(repo: string, at: string, files: readonly TreeEntry[], timeoutMs = 120_000): Promise<Map<string, string>> {
  const { texts, err } = await batch(repo, [...new Set(files.map(f => f.blob))], timeoutMs);
  const unread = files.filter(f => !texts.has(f.blob));
  if (unread.length === 0) return texts;
  const more = unread.length > 1 ? ` (and ${unread.length - 1} more)` : '';
  throw new GitReadError(BATCH, 0, `${unread[0].path} at ${at.slice(0, 8)}: ls-tree lists its blob ${unread[0].blob}, and cat-file does not read it${more}\n${brief(err)}`);
}

/** What `git grep` says on stderr of each file it leaves out because its blob does not read: `error: '<commit>:<path>': unable to read <blob>`. */
const UNREAD = /': unable to read (?:[0-9a-f]{40}|[0-9a-f]{64})$/;

/** A commit of a git clone. */
export class GitTree implements Tree {
  private entries?: Map<string, string>;

  constructor(private readonly repo: string, readonly commit: string, private readonly cache = new BlobCache()) {}

  /** Every file of the commit: path → blob id (read once). */
  private async all(): Promise<Map<string, string>> {
    if (!this.entries) {
      const out = (await readGit(this.repo, ['ls-tree', '-r', '-z', '--full-tree', this.commit])).out;
      const m = new Map<string, string>();
      for (const rec of out.split('\0')) {
        const tab = rec.indexOf('\t');
        if (tab === -1) continue;
        const [, type, blob] = rec.slice(0, tab).split(' ');
        // A copy: V8 keeps a string cut out of another as a view of it, and the caches hold these ids for good, so each
        // commit with a new record kept its whole listing, half a megabyte (koine/0.4/A00/T00 D6).
        if (type === 'blob') m.set(rec.slice(tab + 1), Buffer.from(blob, 'latin1').toString('latin1'));
      }
      this.entries = m;
    }
    return this.entries;
  }

  async list(dir: string): Promise<TreeEntry[]> {
    const prefix = dir.endsWith('/') ? dir : `${dir}/`;
    return [...(await this.all())].filter(([p]) => p.startsWith(prefix)).map(([path, blob]) => ({ path, blob })).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }

  /** Several files at once (one cat-file), by path; paths the commit does not list are left out, one listed that does not read throws (`listedBlobs`). */
  async readMany(paths: readonly string[]): Promise<Map<string, string>> {
    const all = await this.all();
    const out = new Map<string, string>();
    const want: TreeEntry[] = [];
    for (const p of paths) {
      const blob = all.get(p);
      if (blob === undefined) continue;
      const hit = this.cache.get(blob);
      if (hit !== undefined) out.set(p, hit);
      else want.push({ path: p, blob });
    }
    if (want.length > 0) {
      const got = await listedBlobs(this.repo, this.commit, want);
      for (const [blob, text] of got) this.cache.set(blob, text);
      for (const { path, blob } of want) out.set(path, got.get(blob)!);
    }
    return out;
  }

  async read(path: string): Promise<string | undefined> {
    return (await this.readMany([path])).get(path);
  }

  async grep(pattern: string, dirs: readonly string[]): Promise<GrepLine[]> {
    const args = ['grep', '-n', '-I', '-E', '-e', pattern, this.commit, '--', ...dirs];
    const r = await readGit(this.repo, args, [0, 1]);
    // git grep leaves out a file whose blob it does not read and exits 0 or 1 all the same: only the line UNREAD of
    // its stderr says so (DD-457). Its other complaints are of a clone it still reads whole: a `warning:` (a config
    // file not readable), an `error:` for an empty commit-graph, an alternate that is not there or a broken pack index
    // left behind. Damaged content and a tree that does not read end it with 128, above. The error has every `error:`
    // line once, sorted: the threads write them in any order, and an alarm with another text is another alarm.
    const said = r.err.split('\n');
    if (said.some(l => UNREAD.test(l))) throw new GitReadError(args, r.code, brief([...new Set(said.filter(l => /^(?:error|fatal): /.test(l)))].sort().join('\n')));
    const out: GrepLine[] = [];
    const head = `${this.commit}:`;
    for (const l of r.out.split('\n')) {
      if (!l.startsWith(head)) continue;
      const rest = l.slice(head.length);
      const m = /^([^:]+):([0-9]+):(.*)$/s.exec(rest);
      if (m) out.push({ path: m[1], line: Number(m[2]), text: m[3] });
    }
    return out;
  }
}

/** The commit a revision names in a clone. */
export async function resolveCommit(repo: string, rev: string): Promise<string> {
  const out = (await readGit(repo, ['rev-parse', '--verify', `${rev}^{commit}`])).out.trim();
  if (!/^[0-9a-f]{40}$/.test(out)) throw new Error(`git rev-parse: ${rev} is not a commit`);
  return out;
}
