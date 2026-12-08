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
//   back, however many times the branch merged main in, except in a run both sides changed that
//   does not pair up line by line (other than lines both only added): such a run takes the
//   commit's lines.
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

/** Index pairs of a longest common subsequence of `a` and `b`, as a map from `a`'s index to `b`'s. */
function commonLines(a: readonly string[], b: readonly string[]): Map<number, number> {
  const out = new Map<number, number>();
  let pre = 0;
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) out.set(pre, pre++);
  let suf = 0;
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  const n = a.length - pre - suf, m = b.length - pre - suf, w = m + 1;
  // len[i * w + j]: length of the longest common subsequence of a[pre + i ..] and b[pre + j ..] (middle only).
  const len = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      len[i * w + j] = a[pre + i] === b[pre + j] ? len[(i + 1) * w + j + 1] + 1 : Math.max(len[(i + 1) * w + j], len[i * w + j + 1]);
    }
  }
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[pre + i] === b[pre + j]) out.set(pre + i++, pre + j++);
    else if (len[(i + 1) * w + j] >= len[i * w + j + 1]) i++;
    else j++;
  }
  for (let k = 0; k < suf; k++) out.set(a.length - suf + k, b.length - suf + k);
  return out;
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
 * Line-based three-way merge of `ours` and `theirs` against `base`, files of `kind` (the rows of
 * `bothAdded`). A run of lines only one side changed takes that side's lines. In a run both sides
 * changed, line by line when neither side added or removed lines there (a line `ours` changed takes
 * `ours`, any other `theirs`); lines both sides only added are kept, `ours` first, a row both added
 * once (`bothAdded`); any other such run takes `ours`.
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
    else out.push(...ob);
    if (j >= b.length) break;
    i = j; io = eo; it = et;
  }
  return out.join('');
}

/** A file's blob at a path of a tree map, ZERO_SHA when absent. */
const at = (tree: ReadonlyMap<string, string>, path: string) => tree.get(path) ?? ZERO_SHA;

/**
 * casxi-build's first-parent history at `head`, replayed as main and then the branch when `branch`
 * says HEAD's branch merged main in (see the header); else `git log --first-parent` of `head`.
 * Options as for GitRepo.firstParentLog. With `paths`, a merge of main that changes none of them
 * once its main-side paths are left out is left out too.
 */
export class History {
  private readonly logs = new Map<string, Promise<GitCommit[]>>();
  private readonly trees = new Map<string, Promise<Map<string, string>>>();
  private readonly bases = new Map<string, Promise<string | undefined>>();

  constructor(readonly repo: GitRepo, readonly head: string, readonly branch?: BranchBase) {}

  log(opts: LogOptions = {}): Promise<GitCommit[]> {
    if (!this.branch?.mergesMain) return this.repo.firstParentLog(this.head, opts);
    const key = JSON.stringify(opts);
    let p = this.logs.get(key);
    if (!p) {
      p = this.replay(this.branch, opts);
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
