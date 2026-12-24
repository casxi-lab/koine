// casxi-build's first-parent history as the extractor replays it (timeline, records, documents, ADRs).
//
// Read at a commit (origin/main or `--ref`), it is `git log --first-parent` of that commit, as
// before. A working tree (`--worktree`) whose branch merged main in, that is whose HEAD is not on
// origin/main's first-parent chain and whose own first-parent commits include a merge with its
// second parent on that chain, is replayed as main and then the branch:
// - origin/main's first-parent chain up to K, the newest commit of that chain HEAD contains, exactly
//   as `--ref casxi-build=<K>` reads it: the pull requests merged there are pull requests, and the
//   changes they made are theirs;
// - then HEAD's first-parent commits after K (`K..HEAD`), oldest first, which stay commits. One that
//   is not a merge replays its changes against its first parent. A merge of main into the branch
//   replays only the paths that differ from both its parents (it resolved them); a path equal to its
//   second parent's came from main and is already replayed. Other merges are replayed as before.
// - A status page (`isTrackedPage`) or a data file (`isDataFile`: progress/data/<dir>/*.tsv and the
//   two root TSVs) such a commit changes, when main changed it between the commit's merge base with
//   K and K, is the three-way line merge (`mergeLines`) of the commit's file and K's: the base is the
//   file at their merge base (`git merge-base <commit> K`), one side the commit's file, the other
//   K's, and lines both sides changed take the commit's; lines both sides added at one place are
//   all kept, but a row both added is there once: a table body row of a status page, a line of a
//   data file (`isRow`); blank lines, headings, a table's header and delimiter rows and other text
//   are kept on both sides. Each commit is merged with K on its own, as git merges the two, not
//   onto the file replayed before it, so differences of the earlier merges do not carry over: a
//   merge of main whose second parent is K, and every commit after it, keeps its own file (git's
//   merge: rows both sides added are there once, in its order). No line main changed is changed
//   back, however many times the branch merged main in, outside the runs left to the commit's lines
//   below. A run both sides changed that does not pair up line by line (other than lines both only
//   added) is merged by row (`keyedRun`, 0.3's DD-263): a table body row by its first cell, a line
//   of a data file as a whole; a row either side removed is removed, a row one side changed takes
//   that side's, a row only K added is kept and rows both added are kept as `bothAdded` keeps them;
//   its other lines are the commit's. A side that has two rows of one key in the run leaves the
//   whole run to the commit's lines, as does a side that changed a table's header or delimiter row
//   in the run, or a data file's first line (its header) when the run starts there: rows of two
//   layouts are not put in one table. K's rows in such a run are lost on those commits, as before
//   DD-263 (README, `--worktree`).
// A merged file that is no commit's blob is held in memory under the blob SHA git would give it
// (GitRepo.remember). Every command is read-only; nothing is written to the object database.

import { originalPath } from './archive.ts';
import { ZERO_SHA, type GitChange, type GitCommit, type GitRepo, type LogOptions } from './git.ts';
import { isDataFile } from './tsv.ts';

/** Status pages: the pages whose rows the timeline replays (any path whose original path is one). */
export function isTrackedPage(path: string): boolean {
  const p = originalPath(path);
  return /^progress\/(?:projects|archive|milestones)\/[^/]+\.md$/.test(p) || p === 'progress/README.md';
}

/** The files a branch commit's change is merged with K's (see the header): status pages and data files. */
const isMergedFile = (path: string): boolean => isTrackedPage(path) || isDataFile(path);

/** Where the branch of a working tree's HEAD leaves origin/main. */
export interface BranchBase {
  /** K: the newest commit of origin/main's first-parent chain that HEAD contains (HEAD itself when on it). */
  base: string;
  /** Whether HEAD's first-parent commits after K include a merge of main (second parent on the chain). */
  mergesMain: boolean;
  /** origin/main's first-parent chain. */
  main: ReadonlySet<string>;
}

/**
 * The BranchBase of `head` against origin/main (else local main), or undefined when neither
 * resolves or `head` contains no commit of that chain.
 */
export async function branchBase(repo: GitRepo, head: string): Promise<BranchBase | undefined> {
  const tip = await repo.resolveHead();
  if (!tip) return undefined;
  const lines = (out: string) => out.split('\n').filter(l => l !== '');
  const [chain, ancestors] = await Promise.all([
    repo.run(['rev-list', '--first-parent', '--end-of-options', tip.sha]).then(lines),
    repo.run(['rev-list', '--end-of-options', head]).then(o => new Set(lines(o))),
  ]);
  const base = chain.find(sha => ancestors.has(sha));
  if (!base) return undefined;
  const main = new Set(chain);
  const own = base === head ? [] : lines(await repo.run(['rev-list', '--first-parent', '--parents', '--end-of-options', head, `^${base}`]));
  return { base, mergesMain: own.some(l => { const second = l.split(' ')[2]; return second !== undefined && main.has(second); }), main };
}

/** Lines of `text`, each with its line break. */
const linesOf = (text: string): string[] => text.match(/[^\n]*\n|[^\n]+$/g) ?? [];

/**
 * Index pairs of a longest common subsequence of `a` and `b`, as a map from `a`'s index to `b`'s.
 * Myers' difference algorithm (1986) in its linear-space form, as in git's diff (xdiff):
 * lines only one side has are left out first (they pair with nothing), the common first and last
 * lines are paired, the rest split where a path of half the edits from the start meets one from
 * the end (`split`), and each part done alike. Time grows with the lines times D, the number of
 * lines added and removed among those both sides have, and memory with the lines only: two data
 * files of 16,000 lines that differ in a few lines take milliseconds, where a table of the two
 * lengths' product (the dynamic programme this replaces) took seconds and 1 GiB.
 */
export function commonLines(a: readonly string[], b: readonly string[]): Map<number, number> {
  // Lines as numbers, so a comparison is one step however long the line.
  const ids = new Map<string, number>();
  const id = (l: string) => {
    let v = ids.get(l);
    if (v === undefined) ids.set(l, (v = ids.size));
    return v;
  };
  const xs = a.map(id), ys = b.map(id);
  const inA = new Uint8Array(ids.size), inB = new Uint8Array(ids.size);
  for (const v of xs) inA[v] = 1;
  for (const v of ys) inB[v] = 1;
  // The lines both sides have, by their indices in `a` and `b`.
  const ia = xs.flatMap((v, i) => (inB[v] ? [i] : [])), ib = ys.flatMap((v, j) => (inA[v] ? [j] : []));
  const x = Int32Array.from(ia, i => xs[i]), y = Int32Array.from(ib, j => ys[j]);
  const out = new Map<number, number>();
  // Parts [a0, a1) of x and [b0, b1) of y still to pair, done last first.
  const todo: [number, number, number, number][] = [[0, x.length, 0, y.length]];
  for (let part = todo.pop(); part; part = todo.pop()) {
    let [a0, a1, b0, b1] = part;
    while (a0 < a1 && b0 < b1 && x[a0] === y[b0]) out.set(ia[a0++], ib[b0++]);
    while (a0 < a1 && b0 < b1 && x[a1 - 1] === y[b1 - 1]) out.set(ia[--a1], ib[--b1]);
    if (a0 === a1 || b0 === b1) continue;
    const [i, j] = split(x, y, a0, a1, b0, b1);
    // Both parts are smaller: each holds fewer than the part's D edits (at least 2 here).
    if ((i === 0 && j === 0) || (i === a1 - a0 && j === b1 - b0)) throw new Error('commonLines: a split that leaves a part whole');
    todo.push([a0, a0 + i, b0, b0 + j], [a0 + i, a1, b0 + j, b1]);
  }
  return out;
}

/**
 * Where to split x[a0, a1) and y[b0, b1) (neither empty, first lines and last lines differing):
 * the point, relative to (a0, b0), where the furthest path of ⌈D/2⌉ edits from the start meets
 * the furthest path of ⌊D/2⌋ edits from the end (Myers' middle snake). `fwd[k]` and `bwd[k]` hold
 * the furthest x reached on diagonal k = x − y (counted from the end for `bwd`), −1 when not yet
 * reached; diagonals that leave the grid are not followed again (as in diff-match-patch).
 */
function split(x: Int32Array, y: Int32Array, a0: number, a1: number, b0: number, b1: number): [number, number] {
  const n = a1 - a0, m = b1 - b0;
  const max = Math.ceil((n + m) / 2), off = max + 1;
  const fwd = new Int32Array(2 * max + 3).fill(-1), bwd = new Int32Array(2 * max + 3).fill(-1);
  fwd[off + 1] = 0;
  bwd[off + 1] = 0;
  const delta = n - m, front = (delta & 1) !== 0;
  let f0 = 0, f1 = 0, r0 = 0, r1 = 0;
  for (let d = 0; d <= max; d++) {
    for (let k = -d + f0; k <= d - f1; k += 2) {
      let i = k === -d || (k !== d && fwd[off + k - 1] < fwd[off + k + 1]) ? fwd[off + k + 1] : fwd[off + k - 1] + 1;
      let j = i - k;
      while (i < n && j < m && x[a0 + i] === y[b0 + j]) i++, j++;
      fwd[off + k] = i;
      if (i > n) f1 += 2;
      else if (j > m) f0 += 2;
      else if (front) {
        const r = off + delta - k;
        if (r >= 0 && r < bwd.length && bwd[r] !== -1 && i >= n - bwd[r]) return [i, j];
      }
    }
    for (let k = -d + r0; k <= d - r1; k += 2) {
      let i = k === -d || (k !== d && bwd[off + k - 1] < bwd[off + k + 1]) ? bwd[off + k + 1] : bwd[off + k - 1] + 1;
      let j = i - k;
      while (i < n && j < m && x[a1 - 1 - i] === y[b1 - 1 - j]) i++, j++;
      bwd[off + k] = i;
      if (i > n) r1 += 2;
      else if (j > m) r0 += 2;
      else if (!front) {
        const f = off + delta - k;
        if (f >= 0 && f < fwd.length && fwd[f] !== -1 && fwd[f] >= n - i) return [fwd[f], fwd[f] - (delta - k)];
      }
    }
  }
  // Not reached: the two paths meet by d = ⌈(n + m) / 2⌉.
  throw new Error('commonLines: the paths from the two ends did not meet');
}

const sameLines = (x: readonly string[], y: readonly string[]) => x.length === y.length && x.every((l, k) => l === y[k]);

/**
 * The lines of a file that are rows, those `bothAdded` keeps once when both sides added them: every
 * line of a data file (`tsv`: the dialect has no comment or blank lines, and its header is line 1,
 * which no added run holds), or a table body row of a Markdown page (`table`).
 */
export type RowKind = 'table' | 'tsv';

/** A table's delimiter row (`| --- | :-: |`): only `|`, `-`, `:` and spaces, with a `|` and a `-`. */
const isDelimiterRow = (l: string) => /^[\s|:-]*$/.test(l) && l.includes('|') && l.includes('-');

/**
 * Whether line `k` of `ls` (the lines one side added at one place) is a row of `kind`. In a
 * Markdown page a row is a line that starts with `|` and is neither a delimiter row nor the header
 * row above one; blank lines, headings, list items and other text are not rows, nor are a table's
 * header and delimiter rows (two sections each with a new table of the same columns keep both).
 */
function isRow(kind: RowKind, ls: readonly string[], k: number): boolean {
  const l = ls[k];
  if (l.trim() === '') return false;
  if (kind === 'tsv') return true;
  return /^\s*\|/.test(l) && !isDelimiterRow(l) && !(k + 1 < ls.length && isDelimiterRow(ls[k + 1]));
}

/**
 * Lines both sides only added at one place: `ours`, then those of `theirs` but the rows (`isRow`)
 * `ours` also added (counted, so a row one side added twice stays twice), so a row both added is
 * there once. Every other line is kept on both sides.
 */
function bothAdded(ours: readonly string[], theirs: readonly string[], kind: RowKind): string[] {
  const left = new Map<string, number>();
  ours.forEach((l, k) => {
    if (isRow(kind, ours, k)) left.set(l, (left.get(l) ?? 0) + 1);
  });
  const out = [...ours];
  theirs.forEach((l, k) => {
    const n = isRow(kind, theirs, k) ? (left.get(l) ?? 0) : 0;
    if (n > 0) left.set(l, n - 1);
    else out.push(l);
  });
  return out;
}

/**
 * The key of row `k` of `ls` (`isRow`): a table body row's first cell (trimmed, as written), a data
 * file's whole line; undefined for a line that is no row.
 */
function rowKey(kind: RowKind, ls: readonly string[], k: number): string | undefined {
  if (!isRow(kind, ls, k)) return undefined;
  if (kind === 'tsv') return ls[k];
  return /^\s*\|((?:\\.|[^|\\])*)/.exec(ls[k])?.[1].trim();
}

/** The rows of `ls` by key, or undefined when two rows have one key. */
function rowsByKey(kind: RowKind, ls: readonly string[]): Map<string, string> | undefined {
  const out = new Map<string, string>();
  for (let k = 0; k < ls.length; k++) {
    const key = rowKey(kind, ls, k);
    if (key === undefined) continue;
    if (out.has(key)) return undefined;
    out.set(key, ls[k]);
  }
  return out;
}

/**
 * A run both sides changed that pairs up neither line by line nor as lines both only added (0.3's
 * DD-263), merged by row (`rowKey`) against the base run `bb`: `ours`'s lines in its order, where a
 * row of the base that `theirs` removed is removed and one only `theirs` changed takes `theirs`'s
 * (a row both changed keeps `ours`'s); then each row only `theirs` added, after the row `theirs`
 * has before it (else before `ours`'s first row, else at the end); a row both added under one key
 * is kept once when the two lines are the same, else on both sides (`bothAdded`). Other lines of
 * `theirs` are not kept. Undefined (the caller takes `ours`) when a side has two rows of one key in
 * the run, or changed the layout there (review 1 M2 of koine/0.3/A02/T00 batch 2): its lines that
 * start with `|` but are no rows (a table's header and delimiter rows) are not the base's, or, for a
 * data file whose run starts at its first line (`atStart`), its first line (the header) is not the
 * base's; rows of the old and the new layout would otherwise be put in one table. For a data file a
 * changed line is a removal and an addition.
 */
function keyedRun(bb: readonly string[], ob: readonly string[], tb: readonly string[], kind: RowKind, atStart = false): string[] | undefined {
  const layout = (ls: readonly string[]) => ls.filter((l, k) => /^\s*\|/.test(l) && !isRow(kind, ls, k));
  if (!sameLines(layout(ob), layout(bb)) || !sameLines(layout(tb), layout(bb))) return undefined;
  if (kind === 'tsv' && atStart && (ob[0] !== bb[0] || tb[0] !== bb[0])) return undefined;
  const B = rowsByKey(kind, bb), O = rowsByKey(kind, ob), T = rowsByKey(kind, tb);
  if (!B || !O || !T) return undefined;
  const out: string[] = [];
  /** The key of each line of `out`, undefined for a line that is no row. */
  const keys: (string | undefined)[] = [];
  ob.forEach((l, k) => {
    const key = rowKey(kind, ob, k);
    if (key !== undefined && B.has(key)) {
      if (!T.has(key)) return;
      out.push(l === B.get(key) && T.get(key) !== B.get(key) ? T.get(key)! : l);
    } else out.push(l);
    keys.push(key);
  });
  let at = keys.findIndex(k => k !== undefined);
  if (at === -1) at = out.length;
  tb.forEach((l, k) => {
    const key = rowKey(kind, tb, k);
    if (key === undefined) return;
    const placed = keys.indexOf(key);
    if (B.has(key) || (O.has(key) && O.get(key) === l)) {
      if (placed !== -1) at = placed + 1;
      return;
    }
    if (O.has(key) && placed !== -1) at = placed + 1;
    out.splice(at, 0, l);
    keys.splice(at, 0, key);
    at++;
  });
  return out;
}

/**
 * Line-based three-way merge of `ours` and `theirs` against `base`, files of `kind` (the rows of
 * `bothAdded`). A run of lines only one side changed takes that side's lines. In a run both sides
 * changed, line by line when neither side added or removed lines there (a line `ours` changed takes
 * `ours`, any other `theirs`); lines both sides only added are kept, `ours` first, a row both added
 * once (`bothAdded`); any other such run is merged by row (`keyedRun`), else takes `ours`.
 */
export function mergeLines(base: string, ours: string, theirs: string, kind: RowKind = 'table'): string {
  const b = linesOf(base), o = linesOf(ours), t = linesOf(theirs);
  const mo = commonLines(b, o), mt = commonLines(b, t);
  const out: string[] = [];
  let i = 0, io = 0, it = 0;
  for (;;) {
    // Lines that are unchanged on both sides.
    while (i < b.length && mo.get(i) === io && mt.get(i) === it) {
      out.push(b[i]);
      i++; io++; it++;
    }
    // The next base line both sides kept (or the end) closes a changed run.
    let j = i;
    while (j < b.length && !(mo.has(j) && mt.has(j))) j++;
    const eo = j < b.length ? mo.get(j)! : o.length, et = j < b.length ? mt.get(j)! : t.length;
    const bb = b.slice(i, j), ob = o.slice(io, eo), tb = t.slice(it, et);
    if (sameLines(ob, bb)) out.push(...tb);
    else if (sameLines(tb, bb) || sameLines(ob, tb)) out.push(...ob);
    else if (bb.length === 0) out.push(...bothAdded(ob, tb, kind));
    else if (ob.length === bb.length && tb.length === bb.length) out.push(...bb.map((l, k) => (ob[k] !== l ? ob[k] : tb[k])));
    else out.push(...(keyedRun(bb, ob, tb, kind, i === 0) ?? ob));
    if (j >= b.length) break;
    i = j; io = eo; it = et;
  }
  return out.join('');
}

/** Some files of a repository, asked for one path at a time. */
export interface PathSet {
  has(path: string): boolean;
}

/**
 * The files of the tree of each commit of `log`, as `GitRepo.lsTree` lists them (gitlinks not), from the
 * changes alone: `log` is a first-parent history from its root on, oldest first, each commit with all it
 * changed against the one before it. The commit is given by its index in `log`. The files of a thousand
 * commits so take no git process each, and the memory of the paths that came and went.
 */
export function filesAlong(log: readonly GitCommit[]): (index: number) => PathSet {
  /** By path, the indices at which it came, went, came back, … */
  const turns = new Map<string, number[]>();
  const turn = (path: string, index: number, there: boolean) => {
    const t = turns.get(path) ?? [];
    if ((t.length % 2 === 1) === there) return;
    if (t.at(-1) === index) t.pop();
    else t.push(index);
    turns.set(path, t);
  };
  log.forEach((c, index) => {
    for (const ch of c.changes) {
      if (ch.status === 'D') turn(ch.path, index, false);
      else if (ch.status === 'R' && ch.oldPath !== undefined) turn(ch.oldPath, index, false);
    }
    for (const ch of c.changes) if (ch.status !== 'D') turn(ch.path, index, ch.mode !== '160000');
  });
  return index => ({ has: path => (turns.get(path)?.filter(i => i <= index).length ?? 0) % 2 === 1 });
}

/** A file's blob at a path of a tree map, ZERO_SHA when absent. */
const at = (tree: ReadonlyMap<string, string>, path: string) => tree.get(path) ?? ZERO_SHA;

/**
 * casxi-build's first-parent history at `head`, replayed as main and then the branch when `branch`
 * says HEAD's branch merged main in (see the header); else `git log --first-parent` of `head`.
 * Options as for GitRepo.firstParentLog; each log is read once. With `paths`, a merge of main that
 * changes none of them once its main-side paths are left out is left out too.
 */
export class History {
  private readonly logs = new Map<string, Promise<GitCommit[]>>();
  private readonly trees = new Map<string, Promise<Map<string, string>>>();
  private readonly bases = new Map<string, Promise<string | undefined>>();

  constructor(readonly repo: GitRepo, readonly head: string, readonly branch?: BranchBase) {}

  log(opts: LogOptions = {}): Promise<GitCommit[]> {
    const key = JSON.stringify(opts);
    let p = this.logs.get(key);
    if (!p) {
      p = this.branch?.mergesMain ? this.replay(this.branch, opts) : this.repo.firstParentLog(this.head, opts);
      this.logs.set(key, p);
    }
    return p.then(log => log.map(c => ({ ...c, changes: [...c.changes] })));
  }

  /** Blobs of the tree of `commit` by path (memoised). */
  private tree(commit: string): Promise<Map<string, string>> {
    let p = this.trees.get(commit);
    if (!p) {
      p = this.repo.lsTree(commit).then(es => new Map(es.map(e => [e.path, e.blob])));
      this.trees.set(commit, p);
    }
    return p;
  }

  /** The merge base of `commit` and K (`git merge-base`, the first when there are several; memoised). */
  private mergeBase(commit: string, base: string): Promise<string | undefined> {
    let p = this.bases.get(commit);
    if (!p) {
      p = this.repo.tryRun(['merge-base', '--end-of-options', commit, base]).then(o => o?.split('\n')[0].trim() || undefined);
      this.bases.set(commit, p);
    }
    return p;
  }

  private async replay(branch: BranchBase, opts: LogOptions): Promise<GitCommit[]> {
    const [main, own, k] = await Promise.all([
      this.repo.firstParentLog(branch.base, opts),
      this.repo.firstParentLog(`${branch.base}..${this.head}`, opts),
      this.tree(branch.base),
    ]);
    const out = [...main];
    // Status pages and data files whose replayed blob is no longer K's (ZERO_SHA: deleted).
    const pages = new Map<string, string>();
    const pageNow = (path: string) => pages.get(path) ?? at(k, path);
    for (const c of own) {
      const ofMain = c.parents.length > 1 && branch.main.has(c.parents[1]);
      const second = ofMain && c.changes.length > 0 ? await this.tree(c.parents[1]) : undefined;
      const changes: GitChange[] = [];
      for (const ch0 of c.changes) {
        let ch = ch0;
        if (second && at(second, ch.path) === ch.blob && (ch.oldPath === undefined || ch.oldPath === ch.path || !second.has(ch.oldPath))) continue;
        if ((c.parents.length === 1 || second) && ch.status === 'M' && isMergedFile(ch.path)) {
          // The commit's file merged with K's against their merge base, when main changed the file
          // between the two (else the commit's file is that merge).
          const theirs = at(k, ch.path);
          const mb = theirs !== ZERO_SHA && theirs !== ch.blob ? await this.mergeBase(c.sha, branch.base) : undefined;
          const base = mb ? at(await this.tree(mb), ch.path) : ZERO_SHA;
          if (base !== ZERO_SHA && base !== theirs) {
            const [b, o, t] = await Promise.all([this.repo.readBlob(base), this.repo.readBlob(ch.blob), this.repo.readBlob(theirs)]);
            if (b !== undefined && o !== undefined && t !== undefined) {
              const text = mergeLines(b, o, t, isDataFile(ch.path) ? 'tsv' : 'table');
              ch = { ...ch, oldBlob: pageNow(ch.path), blob: text === o ? ch.blob : await this.repo.remember(text) };
            }
          }
        }
        if (ch.oldPath !== undefined && ch.oldPath !== ch.path && isMergedFile(ch.oldPath)) pages.set(ch.oldPath, ZERO_SHA);
        if (isMergedFile(ch.path)) pages.set(ch.path, ch.status === 'D' ? ZERO_SHA : ch.blob);
        changes.push(ch);
      }
      if (ofMain && changes.length === 0 && opts.paths && opts.paths.length > 0) continue;
      out.push({ ...c, changes });
    }
    return out;
  }
}
