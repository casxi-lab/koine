// Read-only git access. This module, with the child of a session (git-child.ts), and main.ts are the only places that start processes.
//
// - `GitRepo.firstParentLog` runs ONE `git log --first-parent -m --raw --no-abbrev -M` per call and
//   returns commits oldest first, each with the files it changed against its first parent (blob
//   SHAs included), so callers can read exactly the blobs that changed.
// - `readBlob` / `readFile` go through one persistent `git cat-file --batch` child per repository
//   with a FIFO request queue; thousands of reads cost a fraction of a second. The child holds the
//   event loop only while requests are pending, so a forgotten `close()` never hangs the process.
//   `lookup` asks a second such child (`--batch-check`) which object a name is, and `ancestors` reads
//   the history of a head once: what a run asks of a thousand commits starts no process for each.
//   What the lists of a head hold, its commits and the paths of its tree, is looked up there instead of
//   asked (`commitNamed`, `typeAtHead`). They are made for each head and kept for no other.
// - A process that reads the repositories again and again (extractor/session.ts) has a reader `keep` what cannot change:
//   the texts, trees and answers a full SHA determines, what is at a path of a commit (`typeAt`), and what was read along
//   a head's history, of which a newer head on the same first-parent chain adds only its own part (`along`). `turn` ends a
//   reading: what it did not use is dropped, and its two children end. They have looked at the repository once: to one that
//   stays, every object is missing when the repository was removed and cloned again at its path, and a short SHA is what it
//   was before new objects.
//   Its commands are started by a small process of their own (git-child.ts), as the session's is slow to start any.
// - Committed objects are read through these; the one exception is a working tree read on request
//   (`worktreeEntries`, `readWorktreeText`): its tracked files are read from disk, with history
//   still from its HEAD. Files given with `useOverlay` are read from memory in their place, or
//   beside them (the writing tool's readback of a record it has not written, ledger/write/readback.ts).
// - Nothing here writes, fetches or changes a working tree, its index or the object database:
//   every command is read-only (`ls-files`, `hash-object` without `-w`) and runs with
//   `GIT_OPTIONAL_LOCKS=0`, so none refreshes the index either. Text the extractor makes itself (a
//   status page or a data file merged line by line, lib/history.ts) is held in memory under the
//   blob SHA git would give it (`remember`), and read back like any blob.

import { spawn, type ChildProcess } from 'node:child_process';
import { lstat, readFile, readlink } from 'node:fs/promises';
import { basename, join, posix, resolve } from 'node:path';
import type { Readable, Writable } from 'node:stream';
import { GitChild, holdLoop } from './git-child.ts';
import { Kept, sizeOf, type Store } from './kept.ts';

export { cached } from './cache.ts';

export const ZERO_SHA = '0000000000000000000000000000000000000000';

/** One file changed by a commit against its first parent (`git log --raw`). */
export interface GitChange {
  /** A added, M modified, D deleted, R renamed, C copied, T type change, U unmerged, X unknown. */
  status: 'A' | 'M' | 'D' | 'R' | 'C' | 'T' | 'U' | 'X';
  /** Similarity score of R/C (0–100). */
  score?: number;
  /** Path after the change (the new path of a rename). */
  path: string;
  /** Path before a rename or copy. */
  oldPath?: string;
  /** Blob after the change (ZERO_SHA for D). */
  blob: string;
  /** Blob before the change (ZERO_SHA for A). */
  oldBlob: string;
  mode: string;
  oldMode: string;
}

export interface GitPr {
  number: number;
  /** Head branch from `Merge pull request #N from <owner>/<branch>` (absent for `(#N)` subjects). */
  branch?: string;
  /** Head owner from the merge subject. */
  owner?: string;
  /** PR title: first body line of a merge commit, or the subject without the `(#N)` suffix. */
  title?: string;
}

export interface GitCommit {
  sha: string;
  parents: string[];
  /** Committer time, ISO 8601 with the committer's offset (display only: offsets are unreliable). */
  t: string;
  /** Committer time in seconds since the epoch (monotonic on first-parent history; sort by this). */
  ct: number;
  author: string;
  authorEmail: string;
  subject: string;
  /** Message body after the subject, trailing whitespace trimmed. */
  body: string;
  pr?: GitPr;
  /** Changes against the first parent (empty when `changes: false`). */
  changes: GitChange[];
}

export interface GitTreeEntry {
  path: string;
  blob: string;
  mode: string;
}

export interface GitTag {
  name: string;
  /** Peeled commit SHA. */
  sha: string;
  /** Tag object SHA for annotated tags (equals `sha` for lightweight tags). */
  object: string;
  annotated: boolean;
  /** Tagger date of annotated tags, else the commit's committer date (ISO 8601). */
  t?: string;
  /** First line of the tag message (annotated) or of the commit (lightweight). */
  subject?: string;
}

export class GitError extends Error {
  constructor(readonly args: string[], readonly code: number | null, readonly stderr: string, readonly dir: string) {
    super(`git ${args.join(' ')} failed in ${dir} (exit ${code}): ${stderr.trim().split('\n')[0] ?? ''}`);
  }
}

const ENV = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
const BASE = ['-c', 'core.quotePath=false', '--no-pager'];
/** The one process that starts the commands of the readers that `keep`. */
const starter = new GitChild(ENV);

const MERGE_PR = /^Merge pull request #(\d+) from ([^/\s]+)\/(\S+)$/;
const SUFFIX_PR = /\s*\(#(\d+)\)$/;

/**
 * PR of a merge or squash commit: `Merge pull request #N from <owner>/<branch>` (title = first
 * non-empty body line) or a subject ending in `(#N)`. Undefined for other commits.
 */
export function parsePr(subject: string, body = ''): GitPr | undefined {
  const m = MERGE_PR.exec(subject);
  if (m) {
    const title = body.split('\n').find(l => l.trim() !== '')?.trim();
    return { number: Number(m[1]), owner: m[2], branch: m[3], ...(title ? { title } : {}) };
  }
  const s = SUFFIX_PR.exec(subject);
  if (s) return { number: Number(s[1]), title: subject.slice(0, s.index).trim() };
  return undefined;
}

/** Undo git's C-style path quoting (`"a\tb"`, octal UTF-8 bytes). */
export function unquotePath(p: string): string {
  if (!(p.startsWith('"') && p.endsWith('"'))) return p;
  const bytes: number[] = [];
  const s = p.slice(1, -1);
  const esc: Record<string, number> = { a: 7, b: 8, f: 12, n: 10, r: 13, t: 9, v: 11, '"': 34, '\\': 92 };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') {
      bytes.push(...Buffer.from(c, 'utf8'));
      continue;
    }
    const n = s[i + 1];
    if (/[0-7]/.test(n)) {
      bytes.push(parseInt(s.slice(i + 1, i + 4), 8));
      i += 3;
    } else {
      bytes.push(esc[n] ?? n.charCodeAt(0));
      i += 1;
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

/**
 * A path as one input line of `git hash-object --stdin-paths`: as it is, unless git would misread
 * it (a line break, a carriage return, which git strips at the end of a line, or a leading `"`,
 * which starts a C-style quoted line); then C-style quoted.
 */
export function stdinPathLine(p: string): string {
  if (!/[\n\r]/.test(p) && !p.startsWith('"')) return p;
  const esc: Record<string, string> = { '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r' };
  return `"${p.replace(/[\\"\n\r]/g, c => esc[c])}"`;
}

const RAW_LINE = /^:(\d{6}) (\d{6}) ([0-9a-f]{40,64}) ([0-9a-f]{40,64}) ([ACDMRTUX])(\d*)$/;

function parseRawLine(line: string): GitChange | undefined {
  const [head, ...paths] = line.split('\t');
  const m = RAW_LINE.exec(head);
  if (!m || paths.length === 0) return undefined;
  const status = m[5] as GitChange['status'];
  const two = (status === 'R' || status === 'C') && paths.length >= 2;
  return {
    status,
    ...(m[6] ? { score: Number(m[6]) } : {}),
    path: unquotePath(two ? paths[1] : paths[0]),
    ...(two ? { oldPath: unquotePath(paths[0]) } : {}),
    blob: m[4],
    oldBlob: m[3],
    mode: m[2],
    oldMode: m[1],
  };
}

const LOG_FORMAT = '%x1e%H%x1f%P%x1f%ct%x1f%cI%x1f%an%x1f%ae%x1f%s%x1f%b%x1d';

/** Parse the output of `git log --format=LOG_FORMAT [--raw]`. */
export function parseLog(out: string): GitCommit[] {
  const commits: GitCommit[] = [];
  for (const chunk of out.split('\x1e')) {
    if (chunk === '') continue;
    const end = chunk.indexOf('\x1d');
    if (end === -1) continue;
    const [sha, parents, ct, t, author, authorEmail, subject, ...rest] = chunk.slice(0, end).split('\x1f');
    const body = rest.join('\x1f').replace(/\s+$/, '');
    const changes: GitChange[] = [];
    for (const line of chunk.slice(end + 1).split('\n')) {
      if (!line.startsWith(':')) continue;
      const c = parseRawLine(line);
      if (c) changes.push(c);
    }
    const pr = parsePr(subject, body);
    commits.push({
      sha,
      parents: parents ? parents.split(' ') : [],
      t,
      ct: Number(ct),
      author,
      authorEmail,
      subject,
      body,
      ...(pr ? { pr } : {}),
      changes,
    });
  }
  return commits;
}

/** One file of a diff on its new side, with the lines the diff adds to it (`parseLineDiff`). */
export interface DiffFile {
  /** Path on the new side. */
  path: string;
  /** Path on the old side, when the diff renames or copies the file (`git diff -M`); absent otherwise. */
  from?: string;
  /** Mode on the new side (`100644`, `100755`, `120000`, …). */
  mode: string;
  /** The added lines in order: 1-based line number on the new side, and text without the line break. */
  added: { line: number; text: string }[];
}

/** The lines a diff adds and deletes (`GitRepo.lineDiff`). */
export interface LineDiff {
  /** The files the diff adds lines to, in the diff's order. */
  files: DiffFile[];
  /** The text of every line the diff deletes, of every file, in the diff's order. */
  deleted: string[];
}

/** A path of a `---` or `+++` line of a patch (after the four characters), without its prefix; undefined for /dev/null. */
function patchPath(field: string, prefix: string): string | undefined {
  // git ends a name that has a space with a tab, and C-quotes one with a special character.
  const raw = unquotePath(field.endsWith('\t') ? field.slice(0, -1) : field);
  if (raw === '/dev/null') return undefined;
  return raw.startsWith(prefix) ? raw.slice(prefix.length) : raw;
}

const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

/**
 * Parse the patch of `git diff --unified=0 --src-prefix=a/ --dst-prefix=b/`: each hunk's lines are
 * read by the counts of its header, so a deleted or added line that looks like a header is still
 * a line. A file whose new side is /dev/null (deleted) adds nothing; a binary file and one only
 * renamed or changed in mode have no hunks.
 */
export function parseLineDiff(out: string): LineDiff {
  const files: DiffFile[] = [];
  const deleted: string[] = [];
  let path: string | undefined, old: string | undefined, mode = '', file: DiffFile | undefined;
  let del = 0, add = 0, next = 0;
  const lines = out.split('\n');
  if (lines.at(-1) === '') lines.pop();
  for (const l of lines) {
    if (del > 0 || add > 0) {
      if (l.startsWith('\\')) continue;   // \ No newline at end of file
      if (l.startsWith('-') && del > 0) {
        deleted.push(l.slice(1));
        del--;
      } else if (l.startsWith('+') && add > 0) {
        file!.added.push({ line: next++, text: l.slice(1) });
        add--;
      } else {
        throw new Error(`git diff: a hunk ends early at ${JSON.stringify(l)}`);
      }
      continue;
    }
    if (l.startsWith('diff --git ')) {
      path = undefined;
      old = undefined;
      mode = '';
      file = undefined;
      continue;
    }
    const m = /^(?:new file mode|new mode) (\d{6})$/.exec(l) ?? /^index [0-9a-f]+\.\.[0-9a-f]+ (\d{6})$/.exec(l);
    if (m) mode = m[1];
    else if (l.startsWith('--- ')) old = patchPath(l.slice(4), 'a/');
    else if (l.startsWith('+++ ')) path = patchPath(l.slice(4), 'b/');
    const h = HUNK.exec(l);
    if (!h) continue;
    del = h[1] === undefined ? 1 : Number(h[1]);
    add = h[3] === undefined ? 1 : Number(h[3]);
    next = Number(h[2]);
    if (add > 0 && file === undefined) {
      if (path === undefined) throw new Error(`git diff: a hunk adds lines to no file at ${JSON.stringify(l)}`);
      file = { path, ...(old !== undefined && old !== path ? { from: old } : {}), mode, added: [] };
      files.push(file);
    }
  }
  if (del > 0 || add > 0) throw new Error('git diff: the output ends inside a hunk');
  return { files, deleted };
}

/** What the child answers for an object name: the object's full SHA, its type and, of `--batch`, its bytes. */
interface BatchObject {
  sha: string;
  type: string;
  data: Buffer;
}

interface Pending {
  spec: string;
  resolve: (v: BatchObject | undefined) => void;
  reject: (e: Error) => void;
}

const NO_DATA = Buffer.alloc(0);

/** One persistent `git cat-file --batch` child (or `--batch-check`: no bytes) with a FIFO queue. */
class CatFileBatch {
  private child?: ChildProcess;
  private queue: Pending[] = [];
  private pending: Buffer = Buffer.alloc(0);
  private header?: { sha: string; type: string; size: number };
  private stderr = '';

  constructor(private readonly dir: string, private readonly mode: '--batch' | '--batch-check' = '--batch') {}

  request(spec: string): Promise<BatchObject | undefined> {
    if (spec.includes('\n')) return Promise.reject(new Error(`object name contains a newline: ${JSON.stringify(spec)}`));
    const child = this.child ?? this.start();
    return new Promise((resolve, reject) => {
      if (this.queue.length === 0) this.setActive(true);
      this.queue.push({ spec, resolve, reject });
      (child.stdin as Writable).write(`${spec}\n`);
    });
  }

  /** End the child's input; requests already queued are still answered. */
  close(): void {
    const child = this.child;
    if (!child) return;
    if (this.queue.length === 0) this.setActive(false);
    (child.stdin as Writable).end();
    this.child = undefined;
  }

  private start(): ChildProcess {
    const child = spawn('git', [...BASE, 'cat-file', this.mode], { cwd: this.dir, env: ENV, stdio: ['pipe', 'pipe', 'pipe'] });
    this.child = child;
    this.pending = Buffer.alloc(0);
    this.header = undefined;
    this.stderr = '';
    (child.stdout as Readable).on('data', (chunk: Buffer) => this.onData(chunk));
    (child.stderr as Readable).on('data', (chunk: Buffer) => { this.stderr += chunk.toString('utf8'); });
    const fail = (why: string) => {
      if (this.child === child) this.child = undefined;
      const queued = this.queue.splice(0);
      for (const p of queued) p.reject(new Error(`git cat-file ${this.mode} in ${this.dir} ${why} with ${p.spec} pending: ${this.stderr.trim()}`));
    };
    (child.stdin as Writable).on('error', () => { /* reported through 'exit' */ });
    child.on('error', e => fail(`failed (${e.message})`));
    child.on('exit', code => {
      if (this.queue.length > 0) fail(`exited (${code})`);
      else if (this.child === child) this.child = undefined;
    });
    this.setActive(false);
    return child;
  }

  /** Keep the event loop alive only while requests are pending. */
  private setActive(active: boolean): void {
    if (this.child) holdLoop(this.child, active);
  }

  private onData(chunk: Buffer): void {
    this.pending = this.pending.length === 0 ? chunk : Buffer.concat([this.pending, chunk]);
    for (;;) {
      if (!this.header) {
        const nl = this.pending.indexOf(10);
        if (nl === -1) return;
        const line = this.pending.subarray(0, nl).toString('utf8');
        this.pending = this.pending.subarray(nl + 1);
        const m = /^([0-9a-f]{40,64}) (\S+) (\d+)$/.exec(line);
        if (!m) {
          // "<spec> missing", "<spec> ambiguous", …
          this.next()?.resolve(undefined);
          continue;
        }
        if (this.mode === '--batch-check') {
          this.next()?.resolve({ sha: m[1], type: m[2], data: NO_DATA });
          continue;
        }
        this.header = { sha: m[1], type: m[2], size: Number(m[3]) };
      }
      const { sha, type, size } = this.header;
      if (this.pending.length < size + 1) return;
      const data = Buffer.from(this.pending.subarray(0, size));
      this.pending = this.pending.subarray(size + 1);
      this.header = undefined;
      this.next()?.resolve({ sha, type, data });
    }
  }

  private next(): Pending | undefined {
    const p = this.queue.shift();
    if (this.queue.length === 0) this.setActive(false);
    return p;
  }
}

/** The cat-file children of a reader, each started when it is first asked, again after `close`. It holds nothing else of the reader. */
class CatFiles {
  private batch?: CatFileBatch;
  private check?: CatFileBatch;

  constructor(private readonly dir: string) {}

  /** The object `spec` names, with its bytes. */
  read(spec: string): Promise<BatchObject | undefined> {
    this.batch ??= new CatFileBatch(this.dir);
    return this.batch.request(spec);
  }

  /** The object `spec` names, without them. */
  name(spec: string): Promise<BatchObject | undefined> {
    this.check ??= new CatFileBatch(this.dir, '--batch-check');
    return this.check.request(spec);
  }

  close(): void {
    this.batch?.close();
    this.batch = undefined;
    this.check?.close();
    this.check = undefined;
  }
}

export interface LogOptions {
  /** Limit to commits touching these paths (changes then list only those paths unless `fullDiff`). */
  paths?: string[];
  /** List every changed file of the selected commits, not only those under `paths`. */
  fullDiff?: boolean;
  /** Read the changed files (default true). */
  changes?: boolean;
  /** Only the last `maxCount` commits (still returned oldest first). */
  maxCount?: number;
}

/** The first digits of a SHA by which `commitNamed` looks for a commit. */
const START = 7;
/** The names it looks for: a SHA as git writes it, or the beginning of one, of START digits or more. */
const SHA_START = /^[0-9a-f]{7,64}$/;
/** A full SHA: the name of one commit for good. */
const FULL_SHA = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
/** An object name that names the same object for good: a full SHA, or a path in the tree of one. */
const FIXED_NAME = /^(?:[0-9a-f]{40}|[0-9a-f]{64})(?::|$)/;

/**
 * A path that `<commit>:<path>` names as the tree of the commit lists it. Not one with an empty part, `.` or `..` (the root,
 * `docs/`, `./a.md`, which git reads from the working directory); with a control character, at some of which `cat-file` ends the
 * name, or one that stands for bytes that are no text; or with the end of a name of `git describe` (`x-g1a2b3c4`), which older
 * versions of git may take for the commit.
 */
const isPlain = (path: string) => !/(?:^|\/)\.{0,2}(?:\/|$)|[\p{Cc}\p{Cs}\ufffd]|-g[0-9a-f]+$/iu.test(path);

/** What `typeAt` found: a file (a symbolic link too), a folder, or neither. */
type Place = 'blob' | 'tree' | 'none';

/** The files of a tree, which `lsTree` gives, and the paths of its folders. */
interface Tree { files: GitTreeEntry[]; folders: string[] }

/**
 * How many answers of `typeAt` a reader keeps of one reading, those past it being asked of git each time. On 2026-12-25 koine's
 * records named 5,146 paths of old commits, at most 1,645 in one repository, and each merge adds a few: this is twelve times
 * that. An answer takes about 150 bytes, so between two readings a repository's take 3 MB at most, and all of them 0.8 MB now.
 */
const MOST_PLACES = 20_000;

/** What a reader keeps between two readings (`GitRepo.keep`), all of it of its one repository. */
interface KeptGit {
  /** Texts by the fixed names of their blobs. */
  texts: Kept<string>;
  /** Trees by commit and prefix (`lsTree`). */
  trees: Kept<Tree>;
  /** The output of commands whose answer the full SHAs they name determine (`fixed`). */
  answers: Kept<string>;
  /** What is at a path of a commit, by `<full SHA>:<path>` (`typeAt`). */
  places: Kept<Place>;
  /** What was read along the history of a head, by question (`along`). */
  along: Kept<{ head: string; answer: Promise<unknown> }>;
}

export class GitRepo {
  /** Its cat-file children: a session ends those of a reader it has given up by them, without holding the reader. */
  readonly children: CatFiles;
  /** What git was asked in this reading: names (`lookup`), and commands. */
  readonly asked = { names: 0, commands: 0 };
  private kept?: KeptGit;
  /** The commands of `fixed` that run now, by their arguments. */
  private readonly running = new Map<string, Promise<string | undefined>>();
  /** The commits reachable from a head, by the head (`ancestors`). */
  private readonly reached = new Map<string, Promise<ReadonlySet<string>>>();
  /** Those commits by the first digits of their SHAs, by the head (`commitNamed`). */
  private readonly starts = new Map<string, Promise<ReadonlyMap<string, readonly string[]>>>();
  /** What is at each path of the tree of a head, by the head (`typeAtHead`). */
  private readonly listed = new Map<string, Promise<ReadonlyMap<string, 'blob' | 'tree'>>>();
  /** Blobs held in memory by `remember`, by SHA. */
  private readonly memory = new Map<string, Buffer>();
  /** Working-tree files read from memory (`useOverlay`): path → text. */
  private overlay?: ReadonlyMap<string, string>;

  /** `key` is the repository key (casxi-build, krepi, …); defaults to the directory name. */
  constructor(readonly dir: string, readonly key: string = basename(dir)) {
    this.children = new CatFiles(dir);
  }

  /**
   * Read `files` (path → text) as files of the working tree whose top level is `dir`: `worktreeEntries`
   * lists each (a regular file, in place of the disk's or beside the tracked ones), `readWorktreeText`
   * gives its text and `lineDiff` against the working tree adds its lines as the working tree's. Nothing is
   * written: the text is held in memory as `remember` holds it (koine/0.3/A03/T00 D2, the writing tool's
   * readback of a record before it is written).
   */
  useOverlay(files: ReadonlyMap<string, string>): void {
    this.overlay = files.size > 0 ? new Map(files) : undefined;
  }

  /**
   * Run a read-only git command and return its stdout; `input`, when given, is written to its
   * stdin. Rejects with GitError on a non-zero exit.
   */
  async run(args: string[], input?: string): Promise<string> {
    this.asked.commands++;
    const ran = this.kept && await starter.run(resolve(this.dir), [...BASE, ...args], input);
    if (!ran) return this.runHere(args, input);
    if (ran.code !== 0) throw new GitError(args, ran.code, ran.err.toString('utf8'), this.dir);
    return ran.out.toString('utf8');
  }

  /** `run` in a child of this process. */
  private runHere(args: string[], input?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn('git', [...BASE, ...args], { cwd: this.dir, env: ENV, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
      const out: Buffer[] = [], err: Buffer[] = [];
      // Both are pipes (stdio above); only stdin's type depends on `input`.
      child.stdout!.on('data', (b: Buffer) => out.push(b));
      child.stderr!.on('data', (b: Buffer) => err.push(b));
      child.on('error', e => reject(new GitError(args, null, e.message, this.dir)));
      child.on('close', code => {
        if (code === 0) resolve(Buffer.concat(out).toString('utf8'));
        else reject(new GitError(args, code, Buffer.concat(err).toString('utf8'), this.dir));
      });
      if (child.stdin) {
        child.stdin.on('error', () => { /* a child that exits early is reported through 'close' */ });
        child.stdin.end(input);
      }
    });
  }

  /** Like `run`, but undefined instead of an error. */
  async tryRun(args: string[]): Promise<string | undefined> {
    try {
      return await this.run(args);
    } catch {
      return undefined;
    }
  }

  /** Keep what is read from now on for the next reading (see the header); returns this reader. `places`: MOST_PLACES, fewer in a test. */
  keep(places = MOST_PLACES): this {
    this.kept ??= { texts: new Kept(), trees: new Kept(), answers: new Kept(), places: new Kept(places), along: new Kept() };
    return this;
  }

  /** End a reading: what `keep` holds and the reading did not use is dropped, and the children end (see the header). */
  turn(): void {
    this.close();
    Object.assign(this.asked, { names: 0, commands: 0 });
    for (const lists of [this.reached, this.starts, this.listed]) lists.clear();
    if (this.kept) for (const k of Object.values(this.kept) as Kept<unknown>[]) k.turn();
  }

  /** What `keep` holds, by kind (`sizeOf`'s `seen`). */
  async stores(seen: Set<unknown>): Promise<Record<string, Store>> {
    if (!this.kept) return {};
    const { texts, trees, answers, places, along } = this.kept, named = places.entries();
    const of = (values: unknown[]): Store => ({ count: values.length, bytes: sizeOf(values, seen) });
    const histories = await Promise.all(along.values().map(h => h.answer));
    return {
      texts: of(texts.values()), trees: of(trees.values()), answers: of(answers.values()), histories: of(histories),
      // Most of a place is its name.
      places: { count: named.size, bytes: sizeOf(named, seen) },
    };
  }

  /** Another reader of the repository, with its own children, that holds what this one has kept. */
  fork(): GitRepo {
    const out = new GitRepo(this.dir, this.key);
    const k = this.kept;
    if (k) out.kept = { texts: k.texts.copy(), trees: k.trees.copy(), answers: k.answers.copy(), places: k.places.copy(), along: k.along.copy() };
    return out;
  }

  /**
   * `tryRun` of a command whose answer the full SHAs it names determine: kept, it is asked once (a failure is not kept), and
   * while it runs, all who ask wait for the one.
   */
  async fixed(args: string[]): Promise<string | undefined> {
    const key = args.join('\0');
    const held = this.kept?.answers.get(key);
    if (held !== undefined) return held;
    let p = this.running.get(key);
    if (!p) {
      p = this.tryRun(args).then(out => {
        this.running.delete(key);
        if (out !== undefined) this.kept?.answers.set(key, out);
        return out;
      });
      this.running.set(key, p);
    }
    return p;
  }

  /** Whether the commit `from` is on the first-parent chain of the commit `to` (full SHAs). */
  async onChain(from: string, to: string): Promise<boolean> {
    if (from === to) return true;
    // The chain down to what `from` reaches: it ends at a child of `from`, or at another commit `from` reaches.
    const out = await this.fixed(['rev-list', '--first-parent', '--parents', '--end-of-options', to, `^${from}`]);
    return out?.trim().split('\n').at(-1)?.split(' ')[1] === from;
  }

  /**
   * What `read` answers for the history of the commit `head` (full SHA), kept by `key`: again for the same head as it was;
   * for a head whose first-parent chain has the one it was read for, `extend` of it with what came since; else read.
   */
  private along<T>(key: string, head: string, read: () => Promise<T>, extend: (was: T, from: string) => Promise<T>): Promise<T> {
    const kept = this.kept?.along;
    if (!kept) return read();
    const held = kept.get(key) as { head: string; answer: Promise<T> } | undefined;
    const answer = held === undefined ? read()
      : held.head === head ? held.answer
        : this.onChain(held.head, head).then(on => (on ? held.answer.then(was => extend(was, held.head)) : read()));
    kept.set(key, { head, answer });
    answer.catch(() => kept.delete(key));   // the caller gets the failure; the next reading asks again
    return answer;
  }

  /** Full commit SHA of `ref`, or undefined when it does not resolve to a commit. */
  async resolveRef(ref: string): Promise<string | undefined> {
    const out = await this.tryRun(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`]);
    const sha = out?.trim();
    return sha && /^[0-9a-f]{40,64}$/.test(sha) ? sha : undefined;
  }

  /** The first of `refs` that resolves (default `origin/main`, then `main`). */
  async resolveHead(refs: string[] = ['origin/main', 'main']): Promise<{ ref: string; sha: string } | undefined> {
    for (const ref of refs) {
      const sha = await this.resolveRef(ref);
      if (sha) return { ref, sha };
    }
    return undefined;
  }

  /** Metadata of one commit (no changes). */
  async commit(ref: string): Promise<GitCommit | undefined> {
    const args = ['log', '-1', '--no-walk', `--format=${LOG_FORMAT}`, '--end-of-options', ref];
    const out = await (FULL_SHA.test(ref) ? this.fixed(args) : this.tryRun(args));
    return out ? parseLog(out)[0] : undefined;
  }

  /**
   * First-parent history of `ref`, oldest first, in one `git log` call. Each merge lists its
   * changes against the first parent; renames are detected (`-M`) unless `paths` limits the log.
   * Kept, only the commits a newer head adds are read.
   */
  async firstParentLog(ref: string, opts: LogOptions = {}): Promise<GitCommit[]> {
    if (!this.kept || !FULL_SHA.test(ref) || opts.maxCount !== undefined) return this.readLog(ref, opts);
    const key = JSON.stringify(['log', opts.paths ?? [], opts.fullDiff ?? false, opts.changes ?? true]);
    const log = await this.along(key, ref, () => this.readLog(ref, opts), async (was, from) => [...was, ...await this.readLog(`${from}..${ref}`, opts)]);
    return log.map(c => ({ ...c, changes: [...c.changes] }));
  }

  private async readLog(ref: string, opts: LogOptions): Promise<GitCommit[]> {
    const args = ['log', '--first-parent', '--reverse', `--format=${LOG_FORMAT}`];
    if (opts.changes !== false) args.push('-m', '--raw', '--no-abbrev', '-M');
    if (opts.fullDiff) args.push('--full-diff');
    if (opts.maxCount !== undefined) args.push(`--max-count=${opts.maxCount}`);
    args.push('--end-of-options', ref);
    if (opts.paths && opts.paths.length > 0) args.push('--', ...opts.paths);
    return parseLog(await this.run(args));
  }

  /**
   * Hold `text` in memory as a blob and return the SHA git would give it (`git hash-object
   * --stdin`, which stores nothing); `readObject` and `readBlob` then answer that SHA from memory.
   */
  async remember(text: string): Promise<string> {
    const sha = (await this.run(['hash-object', '--stdin'], text)).trim();
    this.memory.set(sha, Buffer.from(text, 'utf8'));
    return sha;
  }

  /** Raw object bytes and type (`blob`, `tree`, `commit`, `tag`), or undefined when missing. */
  async readObject(spec: string): Promise<{ type: string; data: Buffer } | undefined> {
    const held = this.memory.get(spec);
    if (held) return { type: 'blob', data: held };
    return this.children.read(spec);
  }

  /**
   * Full SHA and type of the object `spec` names (`<rev>^{commit}`, `<rev>:<path>`), or undefined when
   * it names none: git resolves the name as in `resolveRef` and `readObject`, but in one persistent
   * child and without the contents.
   */
  async lookup(spec: string): Promise<{ sha: string; type: string } | undefined> {
    if (this.memory.has(spec)) return { sha: spec, type: 'blob' };
    this.asked.names++;
    const o = await this.children.name(spec);
    return o && { sha: o.sha, type: o.type };
  }

  /**
   * What is at `path` in the tree of the commit `commit` (full SHA): a file, a folder, or undefined for neither (nothing, or a
   * submodule). Kept, it is asked once, as the two name one thing for good.
   *
   * So does a path that is not there, but only when the commit is: git says `missing` of both, and a commit that is not here
   * may be fetched later. No question tells the two apart: a commit in the history of a head read in this reading
   * (`ancestors`) is here, as a clone has all that its head reaches. Of any other, a path that is not found is not kept.
   */
  async typeAt(commit: string, path: string): Promise<'blob' | 'tree' | undefined> {
    const name = `${commit}:${path}`, places = FULL_SHA.test(commit) && isPlain(path) ? this.kept?.places : undefined;
    const held = places?.get(name);
    if (held !== undefined) return held === 'none' ? undefined : held;
    const type = (await this.lookup(name))?.type;
    const found = type === 'blob' || type === 'tree' ? type : undefined;
    if (places && (found !== undefined || await this.inHistory(commit))) places.set(name, found ?? 'none');
    return found;
  }

  /**
   * `typeAt` for the commit `head` whose whole tree a run reads, from that list (`lsTree`). It has every path of the tree but
   * those of submodules, which are neither for `typeAt` too, so a plain path that is not in it is not there. Another is asked.
   */
  async typeAtHead(head: string, path: string): Promise<'blob' | 'tree' | undefined> {
    if (!isPlain(path)) return this.typeAt(head, path);
    let p = this.listed.get(head);
    if (!p) {
      p = this.readTree(head, '').then(({ files, folders }) => new Map<string, 'blob' | 'tree'>([...folders.map(f => [f, 'tree'] as const), ...files.map(f => [f.path, 'blob'] as const)]));
      this.listed.set(head, p);
    }
    return (await p).get(path);
  }

  /** Whether the commit is in the history of a head that was read in this reading. */
  private async inHistory(commit: string): Promise<boolean> {
    for (const commits of this.reached.values()) if ((await commits).has(commit)) return true;
    return false;
  }

  /** Every commit reachable from the commit `head` (full SHA), itself included: one `git rev-list` per head. */
  ancestors(head: string): Promise<ReadonlySet<string>> {
    let p = this.reached.get(head);
    if (!p) {
      const list = async (...revs: string[]) => (await this.run(['rev-list', '--end-of-options', ...revs])).split('\n').filter(l => l !== '');
      p = this.along<ReadonlySet<string>>('ancestors', head, async () => new Set(await list(head)), async (was, from) => new Set([...was, ...await list(head, `^${from}`)]));
      this.reached.set(head, p);
    }
    return p;
  }

  /**
   * The one commit reachable from the commit `head` (full SHA) whose SHA is `name` or begins with it; undefined when none or
   * more than one is, and for a name that is no such beginning (SHA_START).
   */
  async commitNamed(head: string, name: string): Promise<string | undefined> {
    if (!SHA_START.test(name)) return undefined;
    let p = this.starts.get(head);
    if (!p) {
      p = this.ancestors(head).then(commits => {
        const by = new Map<string, string[]>();
        for (const sha of commits) {
          const start = sha.slice(0, START), same = by.get(start);
          if (same) same.push(sha);
          else by.set(start, [sha]);
        }
        return by;
      });
      this.starts.set(head, p);
    }
    const found = (await p).get(name.slice(0, START))?.filter(sha => sha.startsWith(name)) ?? [];
    return found.length === 1 ? found[0] : undefined;
  }

  /**
   * Every commit reachable from the commit `head` (full SHA), one line each: SHA, parents and subject, separated by
   * \x1f. In no order to rely on: kept, the commits a newer head adds are put before the others.
   */
  commitLines(head: string): Promise<string> {
    const list = (...revs: string[]) => this.run(['log', '--format=%H%x1f%P%x1f%s', '--end-of-options', ...revs]);
    return this.along('commit lines', head, () => list(head), async (was, from) => await list(head, `^${from}`) + was);
  }

  /**
   * The commit of the history of the commit `head` (full SHA) that last changed `path` (no trailing `/`), then its
   * parents (`git log -1`); [] when none did. Kept, it holds for a newer head as long as no commit since on the
   * first-parent chain changes the path: git goes back through the first parent that has the same file there.
   */
  lastChange(head: string, path: string): Promise<string[]> {
    const key = `last ${path}`;
    const read = async () => {
      const out = await this.tryRun(['log', '-1', '--format=%H %P', head, '--', path]);
      if (out === undefined) this.kept?.along.delete(key);   // a failure: the next reading asks again
      return out?.trim().split(/\s+/).filter(x => x !== '') ?? [];
    };
    return this.along(key, head, read, async (was, from) => {
      const since = (await this.changedOnChain(from, head)).some(p => p === path || p.startsWith(`${path}/`) || path.startsWith(`${p}/`));
      return since ? read() : was;
    });
  }

  /** The paths the commits after `from` on the first-parent chain of `to` change, each against its first parent. */
  private async changedOnChain(from: string, to: string): Promise<string[]> {
    const out = await this.fixed(['log', '--first-parent', '-m', '--name-only', '--no-renames', '--format=', '-z', '--end-of-options', `${from}..${to}`]);
    if (out === undefined) throw new Error(`the commits ${from}..${to} of ${this.dir} cannot be read`);
    return out.split('\0').filter(p => p !== '');
  }

  /**
   * Blob content as UTF-8 text, or undefined when the object is missing or not a blob. `once`: for a result that is itself
   * kept (lib/cache.ts `cached`, lib/memory.ts `ofBlob`), so that the text, one of thousands of old pages, is not.
   */
  async readBlob(sha: string, once = false): Promise<string | undefined> {
    const texts = !once && FIXED_NAME.test(sha) ? this.kept?.texts : undefined;
    const held = texts?.get(sha);
    if (held !== undefined) return held;
    const o = await this.readObject(sha);
    const text = o && o.type === 'blob' ? o.data.toString('utf8') : undefined;
    if (text !== undefined) texts?.set(sha, text);
    return text;
  }

  /** File content at `commitish` (`<sha>:<path>`), or undefined when the path does not exist there. */
  async readFile(commitish: string, path: string): Promise<string | undefined> {
    return this.readBlob(`${commitish}:${path}`);
  }

  /**
   * Blobs (recursive, files only) of `commit` whose path starts with `prefix` (a plain string
   * prefix: "plans/", "progress/history/krepi/", "docs/decisions/00").
   */
  async lsTree(commit: string, prefix = ''): Promise<GitTreeEntry[]> {
    return (await this.readTree(commit, prefix)).files;
  }

  /** What `lsTree` gives, with the folders (`-t`): one that has only submodules, or nothing, is in no path of a file. */
  private async readTree(commit: string, prefix: string): Promise<Tree> {
    const trees = FULL_SHA.test(commit) ? this.kept?.trees : undefined;
    const held = trees?.get(`${commit}:${prefix}`);
    if (held !== undefined) return held;
    const dir = prefix.includes('/') ? prefix.slice(0, prefix.lastIndexOf('/')) : '';
    const args = ['ls-tree', '-r', '-t', '-z', '--full-tree', '--end-of-options', commit];
    if (dir) args.push('--', dir);
    const out = await this.run(args);
    const tree: Tree = { files: [], folders: [] };
    for (const rec of out.split('\0')) {
      if (rec === '') continue;
      const tab = rec.indexOf('\t');
      const [mode, type, blob] = rec.slice(0, tab).split(' ');
      const path = rec.slice(tab + 1);
      if (!path.startsWith(prefix)) continue;
      if (type === 'blob') tree.files.push({ path, blob, mode });
      else if (type === 'tree') tree.folders.push(path);
    }
    trees?.set(`${commit}:${prefix}`, tree);
    return tree;
  }

  /**
   * Tracked files of the working tree whose top level is `dir`: the paths in its index (`git
   * ls-files -s -z`, so staged new files are included) that are still regular files or symbolic
   * links in the working tree, each with the blob SHA of its working-tree content (`git hash-object
   * --no-filters --stdin-paths`, which hashes the bytes as they are and stores nothing). Untracked,
   * ignored and deleted files are not listed; gitlinks are skipped, as in `lsTree`. As for git, a
   * path whose leading directory is a symbolic link is not in the working tree (it would be read
   * from wherever the link points). One entry per path (a conflicted path has several index
   * stages), in index order.
   */
  async worktreeEntries(): Promise<GitTreeEntry[]> {
    const present = await this.worktreePaths();
    const files = present.filter(e => e.mode !== '120000');
    const hashed = files.length === 0 ? [] : (await this.run(['hash-object', '--no-filters', '--stdin-paths'], files.map(e => `${stdinPathLine(e.path)}\n`).join(''))).split('\n').filter(x => x !== '');
    if (hashed.length !== files.length) throw new Error(`git hash-object in ${this.dir} returned ${hashed.length} hashes for ${files.length} files`);
    const blobs = new Map(files.map((e, i) => [e.path, hashed[i]]));
    // A symbolic link's blob is its target text, as git stores it (hash-object would follow the link).
    for (const e of present) {
      if (e.mode === '120000') blobs.set(e.path, (await this.run(['hash-object', '--stdin'], await readlink(join(this.dir, e.path)))).trim());
    }
    const out = present.map(e => ({ path: e.path, blob: blobs.get(e.path)!, mode: e.mode }));
    if (!this.overlay) return out;
    // The overlay's files: a regular file each, in place of a listed one or after the listed ones.
    const over = new Map<string, GitTreeEntry>();
    for (const [path, text] of this.overlay) over.set(path, { path, blob: await this.remember(text), mode: '100644' });
    return [...out.map(e => over.get(e.path) ?? e), ...[...over.values()].filter(o => !out.some(e => e.path === o.path))];
  }

  /**
   * The paths `worktreeEntries` lists, with their working-tree modes (`100644`, `100755` or
   * `120000`), without hashing them.
   */
  async worktreePaths(): Promise<{ path: string; mode: string }[]> {
    const modes = new Map<string, string>();
    // With a file system monitor configured, reading the index would start its daemon (a socket in
    // the repository and a background process) or run its hook.
    for (const rec of (await this.run(['-c', 'core.fsmonitor=false', 'ls-files', '-s', '-z'])).split('\0')) {
      if (rec === '') continue;
      const tab = rec.indexOf('\t');
      const mode = rec.slice(0, rec.indexOf(' '));
      const path = rec.slice(tab + 1);
      if (!modes.has(path) && (mode === '100644' || mode === '100755' || mode === '120000')) modes.set(path, mode);
    }
    return this.presentInWorktree([...modes]);
  }

  /** Of `entries` (path, index mode), those that are regular files or symbolic links in the working tree. */
  private async presentInWorktree(entries: [string, string][]): Promise<{ path: string; mode: string }[]> {
    // Whether the relative directory `d` is a directory reached through directories only (memoised).
    const dirs = new Map<string, Promise<boolean>>();
    const realDir = (d: string): Promise<boolean> => {
      if (d === '.') return Promise.resolve(true);
      let p = dirs.get(d);
      if (!p) {
        p = realDir(posix.dirname(d)).then(async up => up && !!(await lstat(join(this.dir, d)).catch(() => undefined))?.isDirectory());
        dirs.set(d, p);
      }
      return p;
    };
    return (await Promise.all(entries.map(async ([path, mode]) => {
      if (!(await realDir(posix.dirname(path)))) return undefined;
      const st = await lstat(join(this.dir, path)).catch(() => undefined);
      if (st?.isSymbolicLink()) return { path, mode: '120000' };
      if (st?.isFile()) return { path, mode: mode === '120000' ? '100644' : mode };
      return undefined;
    }))).filter((e): e is { path: string; mode: string } => e !== undefined);
  }

  /**
   * Paths whose content differs between two commits (`git diff --name-status -z --no-renames`): a
   * rename is a deletion and an addition, a type change a modification. Sorted by path.
   */
  async changedPaths(from: string, to: string): Promise<{ path: string; status: 'A' | 'M' | 'D' }[]> {
    const fields = (await this.run(['diff', '--name-status', '-z', '--no-renames', '--no-ext-diff', from, to, '--'])).split('\0');
    const out: { path: string; status: 'A' | 'M' | 'D' }[] = [];
    for (let i = 0; i + 1 < fields.length; i += 2) {
      const s = fields[i];
      if (s === '') break;
      out.push({ path: fields[i + 1], status: s === 'A' ? 'A' : s === 'D' ? 'D' : 'M' });
    }
    return out;
  }

  /**
   * The lines `git diff -M` adds and deletes from commit `from` to commit `to`, or without `to` to
   * the working tree whose top level is `dir` (the files in its index at their working-tree
   * versions, read without the file system monitor; untracked files are not in it; the files of
   * `useOverlay` in place of the disk's, each line of them added). It runs the
   * plumbing `git diff-tree -r -p` or `git diff-index -p`, which give the patch `git diff` gives
   * but never refresh or write the index (`git diff` against the working tree does). The patch is
   * read with zero context lines and fixed options (myers with the indent heuristic, prefixes `a/`
   * and `b/`, no external diff or text conversion), so the user's configuration does not change it.
   */
  async lineDiff(from: string, to?: string): Promise<LineDiff> {
    const options = ['-p', '-M', '--unified=0', '--inter-hunk-context=0', '--no-color', '--no-ext-diff', '--no-textconv', '--no-relative',
      '--diff-algorithm=myers', '--indent-heuristic', '--src-prefix=a/', '--dst-prefix=b/', '--end-of-options'];
    const over = to === undefined ? this.overlay : undefined;
    const args = to === undefined
      ? ['-c', 'core.fsmonitor=false', 'diff-index', ...options, from, '--', ...[...over?.keys() ?? []].map(p => `:(exclude,literal)${p}`)]
      : ['diff-tree', '-r', ...options, from, to, '--'];
    const diff = parseLineDiff(await this.run(args));
    // The overlay's files (`useOverlay`): every line added. The writing tool reads back only records that
    // `from` (where the branch leaves main) does not hold: it refuses a record merged into main.
    for (const [path, text] of over ?? []) {
      const lines = text.split('\n');
      if (lines.at(-1) === '') lines.pop();
      diff.files.push({ path, mode: '100644', added: lines.map((t, i) => ({ line: i + 1, text: t })) });
    }
    return diff;
  }

  /**
   * Working-tree text of `path` under `dir` (a symbolic link: its target, as git stores it), or
   * undefined when it is neither a file nor a link.
   */
  async readWorktreeText(path: string): Promise<string | undefined> {
    const held = this.overlay?.get(path);
    if (held !== undefined) return held;
    const full = join(this.dir, path);
    const st = await lstat(full).catch(() => undefined);
    if (st?.isSymbolicLink()) return readlink(full);
    if (st?.isFile()) return (await readFile(full)).toString('utf8');
    return undefined;
  }

  /** Local tags (`refs/tags/*`), peeled to commits. Local tags may differ from the remote's. */
  async tags(): Promise<GitTag[]> {
    const fields = ['%(refname:strip=2)', '%(objecttype)', '%(objectname)', '%(*objectname)', '%(*objecttype)',
      '%(taggerdate:iso-strict)', '%(committerdate:iso-strict)', '%(*committerdate:iso-strict)', '%(contents:subject)'];
    const out = await this.run(['for-each-ref', `--format=${fields.join('%00')}`, 'refs/tags']);
    const tags: GitTag[] = [];
    for (const line of out.split('\n')) {
      if (line === '') continue;
      const [name, type, object, peeled, peeledType, taggerDate, commitDate, peeledDate, subject] = line.split('\0');
      const annotated = type === 'tag';
      if (annotated && peeledType !== 'commit') continue;     // tags of trees/blobs or nested tags
      if (!annotated && type !== 'commit') continue;
      const t = (annotated ? taggerDate : commitDate) || peeledDate || undefined;
      tags.push({ name, sha: annotated ? peeled : object, object, annotated, ...(t ? { t } : {}), ...(subject ? { subject } : {}) });
    }
    return tags;
  }

  /** Stop the cat-file children (they restart on the next read). */
  close(): void {
    this.children.close();
  }
}
