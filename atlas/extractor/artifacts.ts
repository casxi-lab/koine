// Artifacts checked against git.
//
// sources/records.ts reads the files a record's front matter lists (`artifacts`); the old reading takes those a
// record without front matter names in its text, and confirms some of them (old-reading/artifacts.ts). This module
// checks them against the repositories (lib/git.ts):
// - `checkRecordArtifacts`, the safety net: every artifact of a record must exist at its commit. Those the front
//   matter lists stay, as written: one that is not at its commit, or nowhere the rules below look, is an info
//   (`artifact-unconfirmed`), and one written without a commit takes the commit found. Of a record without front matter, a
//   pin to a commit that the head read for its repository does not reach is dropped, whether or
//   not the clone still holds the object (`gitArtifacts`); an unpinned file is pinned to the
//   record's latest merge in its repository that has it (records.ts `reconcileMerges`: the merges
//   of its own PRs), or checked at the head when the record merged nothing there (a deleted file is
//   pinned to the last commit that has it). A casxi-build file at none of the record's merges is still the
//   record's when the PR that added the record changed it (docs/governance/metadata.md: "或本记录所
//   在的 PR"): pinned to that PR's merge commit, or, with a working tree whose branch still holds the
//   record, kept unpinned when the branch changed it. Any other artifact that is at none of the
//   record's merges, or was never in the repository, is dropped. Each change is an info diagnostic.
// - `checkTaskArtifacts` (after the join): an unpinned artifact of a task is linked at the task's
//   last merge in its repository; it is pinned to the latest merge of the task that has it, or
//   dropped from the task when none has it.

import type { Artifact, Diagnostic, Entity, EntityId, HistoryRecord, Task } from '../shared/model.ts';
import { BUILD, diag, type ExtractCtx, type ParseCtx } from './lib/context.ts';
import type { GitRepo } from './lib/git.ts';

/** What the checks ask git (an interface so tests can answer without repositories). */
export interface ArtifactGit {
  /**
   * Paths `sha` changed against its first parent (every path of a root commit); undefined when
   * unknown, as for `exists`.
   */
  changed(repo: string, sha: string): Promise<ReadonlySet<string> | undefined>;
  /**
   * Whether `path` exists at `rev` (a path with a trailing `/` must be a directory); undefined
   * when the repository cannot be read or `rev` is not one of its commits: a commit counts only
   * when it is reachable from the head that was read (`head`).
   */
  exists(repo: string, rev: string, path: string): Promise<boolean | undefined>;
  /** Whether `path` was ever in the repository (any ref). */
  ever(repo: string, path: string): Promise<boolean>;
  /** The latest commit of the head's history whose tree has `path` (full SHA), if any. */
  lastAt(repo: string, path: string): Promise<string | undefined>;
  /** The head commit that was read (full SHA). */
  head(repo: string): string | undefined;
  /**
   * Full SHA of `rev` when it is a commit of the repository, reachable from the head that was read
   * (as for `exists`); undefined otherwise, and when the repository cannot be read.
   */
  commit?(repo: string, rev: string): Promise<string | undefined>;
  /**
   * casxi-build read from a working tree (`--worktree`) whose branch still holds the record at
   * `recordPath` (it is not at K, lib/history.ts): whether `path` differs between K and the working
   * tree. False (or absent) in every other case.
   */
  branchChanged?(repo: string, recordPath: string, path: string): Promise<boolean>;
}

/** Whether `paths` has `path` (one with a trailing `/`, or a directory: a path under it). */
const listed = (paths: ReadonlySet<string>, path: string) =>
  path.endsWith('/') ? [...paths].some(p => p.startsWith(path)) : paths.has(path) || [...paths].some(p => p.startsWith(`${path}/`));

/**
 * ArtifactGit over the repositories of an ExtractCtx (casxi-build at `buildHead`), with caches.
 * - A revision is a commit of the repository only when it is reachable from the head read for it:
 *   `origin/main` by default, the revision of `--ref`, the working tree's HEAD with `--worktree`.
 *   A commit the clone holds but that head does not contain (history rewritten since, an unmerged
 *   branch) is treated like one the clone does not have, so the answers do not depend on which
 *   objects a clone happens to keep. One `git rev-list` of the head per repository.
 * - A name of seven digits or more is looked for among those commits first (`GitRepo.commitNamed`), and git is asked when none
 *   or several have it. Git asked at once would differ for a short name only, in two cases: one that also begins the SHA of
 *   a commit the head does not reach, or of a tag object, is ambiguous to git, and so no commit; and a tag or a branch
 *   called just that goes before the commit. Both hang on what else the clone holds.
 * - A repository read at a named revision (`pinned`) answers `ever` from the refs it would have
 *   with that revision as origin/main: every ref except origin/main and origin/HEAD, plus the head.
 * - casxi-build read from a working tree (`snap.worktree`) also counts the working tree's tracked
 *   files: a path among them exists at the head and was in the repository.
 */
export function gitArtifacts(ctx: Pick<ExtractCtx, 'build' | 'buildHead' | 'repos' | 'infos'> & Partial<Pick<ExtractCtx, 'snap' | 'pinned' | 'branch'>>): ArtifactGit {
  const repoOf = (key: string): GitRepo | undefined => (key === BUILD ? ctx.build : ctx.repos[key]);
  const heads = new Map<string, string>(ctx.infos.map(i => [i.key, i.head]));
  heads.set(BUILD, ctx.buildHead);
  let tracked: Promise<ReadonlySet<string>> | undefined;
  const worktreeFiles = (key: string) => {
    if (key !== BUILD || !ctx.snap?.worktree) return undefined;
    tracked ??= ctx.snap.list().then(ps => new Set(ps));
    return tracked;
  };
  /** Whether `commit` (a full SHA) is reachable from the head read. */
  const fromHead = async (repo: GitRepo, key: string, commit: string) => {
    const head = heads.get(key);
    return !!head && (commit === head || (await repo.ancestors(head)).has(commit));
  };
  /** `resolve` in a repository: from the commits the head reaches, or else from git. */
  const named = async (repo: GitRepo, key: string, rev: string) => {
    const head = heads.get(key), known = head && await repo.commitNamed(head, rev);
    if (known) return known;
    const c = await repo.lookup(`${rev}^{commit}`);
    return c && (await fromHead(repo, key, c.sha)) ? c.sha : undefined;
  };
  const full = new Map<string, Promise<string | undefined>>();
  /** Full SHA of `rev` when it is a commit reachable from the head read, else undefined. */
  const resolve = (key: string, rev: string) => {
    const k = `${key}\u0000${rev}`;
    let p = full.get(k);
    if (!p) {
      const repo = repoOf(key);
      p = repo ? named(repo, key, rev) : Promise.resolve(undefined);
      full.set(k, p);
    }
    return p;
  };
  const changedCache = new Map<string, Promise<ReadonlySet<string> | undefined>>();
  const everCache = new Map<string, Promise<boolean>>();
  const lastCache = new Map<string, Promise<string | undefined>>();
  let baseTree: Promise<Map<string, string>> | undefined, worktreeTree: Promise<Map<string, string>> | undefined;
  return {
    head: key => heads.get(key),
    commit: (key, rev) => resolve(key, rev),
    async branchChanged(key, recordPath, path) {
      const base = ctx.branch?.base, snap = ctx.snap;
      if (key !== BUILD || !base || !snap?.worktree) return false;
      if ((await ctx.build.readObject(`${base}:${recordPath}`))?.type === 'blob') return false;
      baseTree ??= ctx.build.lsTree(base).then(es => new Map(es.map(e => [e.path, e.blob])));
      worktreeTree ??= snap.entries().then(es => new Map(es.map(e => [e.path, e.blob])));
      const [k, w] = await Promise.all([baseTree, worktreeTree]);
      const under = (p: string) => (path.endsWith('/') ? p.startsWith(path) : p === path || p.startsWith(`${path}/`));
      const paths = new Set([...k.keys(), ...w.keys()].filter(under));
      return [...paths].some(p => k.get(p) !== w.get(p));
    },
    changed(key, sha) {
      const k = `${key}\u0000${sha}`;
      let p = changedCache.get(k);
      if (!p) {
        p = (async () => {
          const repo = repoOf(key);
          const commit = await resolve(key, sha);
          if (!repo || !commit) return undefined;
          const meta = await repo.commit(commit);
          const args = meta?.parents.length
            ? ['diff-tree', '-r', '--no-commit-id', '--name-only', '-z', meta.parents[0], commit]
            : ['diff-tree', '-r', '--root', '--no-commit-id', '--name-only', '-z', commit];
          const out = await repo.fixed(args);
          return out === undefined ? undefined : new Set(out.split('\0').filter(x => x !== ''));
        })();
        changedCache.set(k, p);
      }
      return p;
    },
    async exists(key, rev, path) {
      const repo = repoOf(key);
      const commit = await resolve(key, rev);
      if (!repo || !commit) return undefined;
      const at = path.replace(/\/$/, '');
      // What is at an old commit stays so and is kept; the head is another one soon, and its files are listed.
      const type = await (commit === heads.get(key) ? repo.typeAtHead(commit, at) : repo.typeAt(commit, at));
      const inCommit = path.endsWith('/') ? type === 'tree' : type === 'blob' || type === 'tree';
      const files = commit === heads.get(key) ? worktreeFiles(key) : undefined;
      return inCommit || (files ? listed(await files, path) : false);
    },
    lastAt(key, path) {
      const k = `${key}\u0000${path}`;
      let p = lastCache.get(k);
      if (!p) {
        p = (async () => {
          const repo = repoOf(key);
          const head = heads.get(key);
          if (!repo || !head) return undefined;
          const [c, parent] = await repo.lastChange(head, path.replace(/\/$/, ''));
          for (const rev of [c, parent]) if (rev && (await this.exists(key, rev, path))) return rev;
          return undefined;
        })();
        lastCache.set(k, p);
      }
      return p;
    },
    ever(key, path) {
      const k = `${key}\u0000${path}`;
      let p = everCache.get(k);
      if (!p) {
        const repo = repoOf(key);
        const head = heads.get(key);
        const refs = ctx.pinned?.has(key) && head ? ['--exclude=refs/remotes/origin/main', '--exclude=refs/remotes/origin/HEAD', '--all', head] : ['--all'];
        const inGit = repo ? repo.tryRun(['log', ...refs, '-1', '--format=%H', '--', path.replace(/\/$/, '')]).then(o => !!o?.trim()) : Promise.resolve(false);
        const files = worktreeFiles(key);
        p = files ? Promise.all([files, inGit]).then(([f, g]) => listed(f, path) || g) : inGit;
        everCache.set(k, p);
      }
      return p;
    },
  };
}

/** The record's merges by repository, in the record's order (`krepi@dc973a0` → krepi: [dc973a0]). */
export function mergesByRepo(merges: readonly EntityId[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const id of merges) {
    const at = id.indexOf('@');
    if (at < 0) continue;
    const repo = id.slice(0, at);
    out.set(repo, [...(out.get(repo) ?? []), id.slice(at + 1)]);
  }
  return out;
}

/** Whether a changed-path set covers `path` (a directory: any path under it). */
export const covers = (changed: ReadonlySet<string>, path: string) => (path.endsWith('/') ? [...changed].some(p => p.startsWith(path)) : changed.has(path));

/** The one changed path that ends with `/<path>` (a path written relative to some directory). */
export function bySuffix(changed: ReadonlySet<string>, path: string): string | undefined {
  if (!path.includes('/') || path.endsWith('/')) return undefined;
  const hits = [...changed].filter(p => p.endsWith(`/${path}`));
  return hits.length === 1 ? hits[0] : undefined;
}

export function roleOf(path: string): { role?: string } {
  const base = path.slice(path.lastIndexOf('/') + 1);
  if (base === 'contract.md') return { role: 'contract' };
  if (base === 'requirements.md') return { role: 'requirements' };
  return {};
}

/** Pinned to `sha`, or with the pin removed. */
const withSha = (a: Artifact, sha: string | undefined): Artifact => {
  const { sha: _drop, ...rest } = a;
  return sha ? { ...rest, sha } : rest;
};

/** Checks every artifact of the records against git (see the header). Returns info diagnostics. */
export async function checkRecordArtifacts(records: readonly HistoryRecord[], git: ArtifactGit, ctx?: ParseCtx): Promise<Diagnostic[]> {
  const perRecord = new Map<EntityId, Diagnostic[]>();
  const say = (r: HistoryRecord, code: string, msg: string) => {
    const list = perRecord.get(r.id) ?? perRecord.set(r.id, []).get(r.id)!;
    list.push(diag('info', code, `${r.id}: ${msg}`, ctx?.src(r.src?.path ?? r.id, r.src?.line)));
  };
  await Promise.all(records.map(async r => {
    if (r.artifacts.length === 0) return;
    const merges = mergesByRepo(r.merges);
    const kept: Artifact[] = [];
    // What the front matter lists is the record's, whatever git says of it (ADR-0081): nothing is dropped, renamed or merged.
    const written = r.fieldConfidence?.artifacts === 'front-matter';
    for (const a0 of r.artifacts) {
      let a = a0;
      const label = () => `${a.repo}:${a.path}`;
      const head = git.head(a.repo);
      if (!head) { kept.push(a); continue; }
      if (a.sha) {
        const at = await git.exists(a.repo, a.sha, a.path);
        if (written) {
          if (!at) say(r, 'artifact-unconfirmed', `${label()}${at === undefined ? `: ${a.sha} is not a commit reachable from the ${a.repo} head` : ` is not at ${a.sha}`}; kept as the front matter writes it`);
          kept.push(a);
          continue;
        }
        if (at === undefined) {
          say(r, 'artifact-pin-dropped', `${label()}: ${a.sha} is not a commit reachable from the ${a.repo} head; the pin is dropped`);
          a = withSha(a, undefined);
        } else if (!at) {
          const changed = await git.changed(a.repo, a.sha);
          const full = changed ? bySuffix(changed, a.path) : undefined;
          if (full) {
            say(r, 'artifact-path-resolved', `${label()}@${a.sha} read as ${full} (the file ${a.sha} changed that ends with it)`);
            kept.push({ ...a, path: full, ...roleOf(full) });
            continue;
          }
          say(r, 'artifact-pin-dropped', `${label()} is not at ${a.sha}; the pin is dropped`);
          a = withSha(a, undefined);
        } else {
          kept.push(a);
          continue;
        }
      }
      // Unpinned. The record merged nothing here: the head (or the last commit with a deleted file).
      const shas = merges.get(a.repo) ?? [];
      if (shas.length === 0) {
        if ((await git.exists(a.repo, head, a.path)) !== false) { kept.push(a); continue; }
        const last = await git.lastAt(a.repo, a.path);
        if (last) {
          say(r, 'artifact-pinned-last', `${label()} is not at the ${a.repo} head; pinned to ${last.slice(0, 7)}, the last commit that has it`);
          kept.push(withSha(a, last.slice(0, 7)));
          continue;
        }
        if (await git.ever(a.repo, a.path)) {
          say(r, 'artifact-not-at-head', `${label()} is not at the ${a.repo} head; kept without a commit`);
          kept.push(a);
          continue;
        }
        if (written) { say(r, 'artifact-unconfirmed', `${label()} was never in ${a.repo}; kept as the front matter writes it`); kept.push(a); continue; }
        say(r, 'artifact-dropped', `${label()} was never in ${a.repo}; dropped`);
        continue;
      }
      // The record merged here: pinned to its latest merge that has the file, so the link never
      // depends on which commit a reader would infer.
      let placed = false;
      for (const [i, sha] of [...shas].reverse().entries()) {
        const at = await git.exists(a.repo, sha, a.path);
        if (at === undefined && i === 0) { kept.push(a); placed = true; break; }
        if (at) {
          if (i > 0) say(r, 'artifact-repinned', `${label()} is not at the record's last merge ${shas[shas.length - 1]}; pinned to ${sha}`);
          kept.push(withSha(a, sha));
          placed = true;
          break;
        }
      }
      if (placed) continue;
      for (const sha of written ? [] : [...shas].reverse()) {
        const changed = await git.changed(a.repo, sha);
        const full = changed ? bySuffix(changed, a.path) : undefined;
        if (full) {
          say(r, 'artifact-path-resolved', `${label()} read as ${full}@${sha} (the file the record's merge changed that ends with it)`);
          if (!kept.some(k => k.repo === a.repo && k.path === full)) kept.push({ ...withSha(a, sha), path: full, ...roleOf(full) });
          placed = true;
          break;
        }
      }
      if (placed) continue;
      // A casxi-build file the PR that added the record changed (see the header).
      if (a.repo === BUILD) {
        const added = (r as { extra?: { addedCommit?: string } }).extra?.addedCommit ?? r.addedCommit;
        const changed = r.addedBy && added ? await git.changed(BUILD, added) : undefined;
        if (added && changed && covers(changed, a.path)) { kept.push(withSha(a, added.slice(0, 8))); continue; }
        if (await git.branchChanged?.(BUILD, r.src?.path ?? r.id, a.path)) { kept.push(a); continue; }
      }
      if (written) { say(r, 'artifact-unconfirmed', `${label()} is at none of the record's merges in ${a.repo} (${shas.join(', ')}); kept as the front matter writes it`); kept.push(a); continue; }
      const ever = await git.ever(a.repo, a.path);
      say(r, 'artifact-dropped', `${label()} is at none of the record's merges in ${a.repo} (${shas.join(', ')})${ever ? '' : ' and was never in the repository'}; dropped`);
    }
    if (written) { r.artifacts = kept; return; }
    // A path resolved to one the record already lists, pinned and unpinned: one entry.
    const seen = new Map<string, Artifact>();
    for (const a of kept) {
      const k = `${a.repo}\u0000${a.path}`;
      const prev = seen.get(k);
      if (!prev || (!prev.sha && a.sha)) seen.set(k, a);
    }
    r.artifacts = [...seen.values()];
  }));
  // In record order, whatever order the checks finished in.
  return records.flatMap(r => perRecord.get(r.id) ?? []);
}

/**
 * Unpinned artifacts of each task against the task's last merge in their repository (the batches
 * in batch order, as the site links them): pinned to the latest merge of the task that has the
 * file, or dropped from the task when none has it. Returns info diagnostics.
 */
export async function checkTaskArtifacts(entities: readonly Entity[], git: ArtifactGit): Promise<Diagnostic[]> {
  const out: Diagnostic[] = [];
  for (const e of entities) {
    if (e.kind !== 'task') continue;
    const t = e as Task;
    if (t.artifacts.length === 0) continue;
    const merges = mergesByRepo([...t.batches].sort((a, b) => a.n - b.n).flatMap(b => b.merges));
    const kept: Artifact[] = [];
    for (const a of t.artifacts) {
      const shas = merges.get(a.repo) ?? [];
      if (a.sha || shas.length === 0 || !git.head(a.repo)) { kept.push(a); continue; }
      const last = shas[shas.length - 1];
      if ((await git.exists(a.repo, last, a.path)) !== false) { kept.push(a); continue; }
      let pin: string | undefined;
      for (const sha of [...shas].reverse().slice(1)) {
        if (await git.exists(a.repo, sha, a.path)) { pin = sha; break; }
      }
      if (pin) {
        out.push(diag('info', 'task-artifact-repinned', `${t.id}: ${a.repo}:${a.path} is not at the task's last merge ${last}; pinned to ${pin}`, t.src));
        kept.push({ ...a, sha: pin });
      } else {
        out.push(diag('info', 'task-artifact-dropped', `${t.id}: ${a.repo}:${a.path} is at none of the task's merges in ${a.repo}; dropped from the task`, t.src));
      }
    }
    t.artifacts = kept.filter((a, i) => !kept.some((b, j) => j !== i && b.repo === a.repo && b.path === a.path && !!b.sha && !a.sha));
  }
  return out;
}
