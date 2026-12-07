// What the importer reads (koine/0.3/A05/T02 D1, inventory no 1): one pinned commit of a koine
// clone, never a working tree, so the same commit gives the same events byte for byte. git runs
// asynchronously, with a time limit and no terminal prompt, as the reconciler's (reconcile/git.ts);
// files are read through one `git cat-file --batch` per tree and kept by blob id, so the
// continuous mirror, which imports again at every commit of main, reads a record whose blob did not
// change only once (the cache is the caller's, shared between trees).

import { execFile, spawn } from 'node:child_process';

export interface TreeEntry { path: string; blob: string }
export interface GrepLine { path: string; line: number; text: string }

export interface Tree {
  /** The commit read (40 hex digits). */
  readonly commit: string;
  /** A file's text at the commit; undefined when it is not there. */
  read(path: string): Promise<string | undefined>;
  /** The files under a directory (recursive), in path order, with their blob ids. */
  list(dir: string): Promise<TreeEntry[]>;
  /** The lines under the directories that match an extended regular expression (git grep -E). */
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

function run(repo: string, args: string[], ok: number[] = [0], timeoutMs = 120_000): Promise<{ code: number; out: string }> {
  return new Promise((resolve, reject) => {
    execFile('git', ['-C', repo, ...args], {
      encoding: 'utf8', maxBuffer: 512 << 20, timeout: timeoutMs, killSignal: 'SIGKILL', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }, (e, out) => {
      const code = e ? (typeof (e as { code?: unknown }).code === 'number' ? (e as { code: number }).code : -1) : 0;
      if (ok.includes(code)) resolve({ code, out });
      else reject(new Error(`git ${args[0]}: ${(e as Error).message}`));
    });
  });
}

/**
 * Blobs by id through one `git cat-file --batch` (texts as UTF-8), with the same time limit as `run`:
 * past it the process is killed and the read fails, so a stuck git does not hold the mirror busy for
 * good (review 1 L4).
 */
export function catFile(repo: string, blobs: readonly string[], timeoutMs = 120_000): Promise<Map<string, string>> {
  return new Promise((resolve, reject) => {
    const out = new Map<string, string>();
    if (blobs.length === 0) return resolve(out);
    const p = spawn('git', ['-C', repo, 'cat-file', '--batch'], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      p.kill('SIGKILL');
    }, timeoutMs);
    const chunks: Buffer[] = [];
    p.stdout.on('data', (b: Buffer) => chunks.push(b));
    p.stdin.on('error', () => undefined); // a killed process closes its stdin: the close below reports it
    p.on('error', e => {
      clearTimeout(timer);
      reject(e);
    });
    p.on('close', code => {
      clearTimeout(timer);
      if (timedOut) return reject(new Error(`git cat-file: no answer in ${timeoutMs} ms; killed`));
      if (code !== 0) return reject(new Error(`git cat-file: exit ${code}`));
      const all = Buffer.concat(chunks);
      let i = 0;
      for (const blob of blobs) {
        const nl = all.indexOf(0x0a, i);
        const header = all.subarray(i, nl).toString('utf8').split(' ');
        if (header[1] === 'missing') {
          i = nl + 1;
          continue;
        }
        const size = Number(header[2]);
        out.set(blob, all.subarray(nl + 1, nl + 1 + size).toString('utf8'));
        i = nl + 1 + size + 1;
      }
      resolve(out);
    });
    p.stdin.end(`${blobs.join('\n')}\n`);
  });
}

/** A commit of a git clone. */
export class GitTree implements Tree {
  private entries?: Map<string, string>;

  constructor(private readonly repo: string, readonly commit: string, private readonly cache = new BlobCache()) {}

  /** Every file of the commit: path → blob id (read once). */
  private async all(): Promise<Map<string, string>> {
    if (!this.entries) {
      const out = (await run(this.repo, ['ls-tree', '-r', '-z', '--full-tree', this.commit])).out;
      const m = new Map<string, string>();
      for (const rec of out.split('\0')) {
        const tab = rec.indexOf('\t');
        if (tab === -1) continue;
        const [, type, blob] = rec.slice(0, tab).split(' ');
        if (type === 'blob') m.set(rec.slice(tab + 1), blob);
      }
      this.entries = m;
    }
    return this.entries;
  }

  async list(dir: string): Promise<TreeEntry[]> {
    const prefix = dir.endsWith('/') ? dir : `${dir}/`;
    return [...(await this.all())].filter(([p]) => p.startsWith(prefix)).map(([path, blob]) => ({ path, blob })).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  }

  /** Several files at once (one cat-file), by path; absent paths are left out. */
  async readMany(paths: readonly string[]): Promise<Map<string, string>> {
    const all = await this.all();
    const out = new Map<string, string>();
    const want: string[] = [];
    for (const p of paths) {
      const blob = all.get(p);
      if (blob === undefined) continue;
      const hit = this.cache.get(blob);
      if (hit !== undefined) out.set(p, hit);
      else want.push(blob);
    }
    if (want.length > 0) {
      const got = await catFile(this.repo, [...new Set(want)]);
      for (const [blob, text] of got) this.cache.set(blob, text);
      for (const p of paths) {
        const blob = all.get(p);
        if (blob !== undefined && !out.has(p) && got.has(blob)) out.set(p, got.get(blob)!);
      }
    }
    return out;
  }

  async read(path: string): Promise<string | undefined> {
    return (await this.readMany([path])).get(path);
  }

  async grep(pattern: string, dirs: readonly string[]): Promise<GrepLine[]> {
    const r = await run(this.repo, ['grep', '-n', '-I', '-E', '-e', pattern, this.commit, '--', ...dirs], [0, 1]);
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
  const out = (await run(repo, ['rev-parse', '--verify', `${rev}^{commit}`])).out.trim();
  if (!/^[0-9a-f]{40}$/.test(out)) throw new Error(`git rev-parse: ${rev} is not a commit`);
  return out;
}
