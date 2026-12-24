// Repository locations and heads.
//
// Repositories live under `$REPOSITORY_ROOT/projects/calculator/repos/<key>` (default
// `REPOSITORY_ROOT=$HOME/Documents/Repository`), or under `$CASXI_REPOS/<key>` when that is set.
// The head that is read is `origin/main`, falling back to local `main` (with a warning: local main
// can be stale). ReadOptions change that per repository: a named revision instead of origin/main,
// or, for casxi-build, a working tree at its HEAD. Owner and name come from the `origin` URL. A
// missing repository or revision is a diagnostic, never an exception.

import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Diagnostic, RepoInfo } from '../../shared/model.ts';
import { GitRepo } from './git.ts';

/** Repository keys the extractor knows, in display order. */
export const REPO_KEYS = [
  'casxi-build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'casxi-cas', 'casxi-system',
] as const;
export type RepoKey = (typeof REPO_KEYS)[number];

/**
 * The implementation repositories that are public, in display order: those CI clones, without credentials (ci/main.ts,
 * the workflow incremental), those whose contract-type documents are read (sources/contracts.ts) and those a citation
 * may name (component-refs.ts, slice/main.ts, replay/main.ts). A repository made public, or founded public, is added
 * here and nowhere else; its `repo-missing` row then goes from koine's extractor-warnings.tsv.
 */
export const PUBLIC_REPOS = ['krepi', 'kalyx', 'kosmo', 'kyto', 'krino'] as const satisfies readonly RepoKey[];
/** PUBLIC_REPOS as the alternatives of a regular expression, to stand in a group. */
export const PUBLIC_REPO = PUBLIC_REPOS.join('|');

/**
 * Repositories deleted on GitHub, so no longer read, with the highest PR they had merged: records
 * still name them, and the number keeps casxi-build PRs mentioned beside their name from being read
 * as theirs. kyma: merged into kyto and archived on 2026-11-10 (ADR-0036), deleted on 2026-11-17
 * at main 3dd6dd9 after PR #1.
 */
export const DELETED_REPOS: Readonly<Record<string, { maxMerged: number }>> = { kyma: { maxMerged: 1 } };

/** Directory that holds the repositories. */
export function reposRoot(env: NodeJS.ProcessEnv = process.env): string {
  if (env.CASXI_REPOS) return env.CASXI_REPOS;
  const root = env.REPOSITORY_ROOT || join(env.HOME || homedir(), 'Documents', 'Repository');
  return join(root, 'projects', 'calculator', 'repos');
}

export function repoDir(key: string, env: NodeJS.ProcessEnv = process.env): string {
  return join(reposRoot(env), key);
}

/** Whether `<dir>/.git` exists (a clone or a worktree). */
export function isRepo(dir: string): boolean {
  return existsSync(join(dir, '.git'));
}

/**
 * Owner and name of a GitHub remote: `https://github.com/<o>/<n>(.git)`, `git@github.com:<o>/<n>.git`,
 * `ssh://git@github.com/<o>/<n>.git`. Undefined for anything else.
 */
export function parseRemoteUrl(url: string): { owner: string; name: string } | undefined {
  const m = /^(?:https?:\/\/(?:[^@/]+@)?|ssh:\/\/git@|git@)github\.com[/:]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(url.trim());
  return m ? { owner: m[1], name: m[2] } : undefined;
}

export const githubUrl = (owner: string, name: string) => `https://github.com/${owner}/${name}`;

/** `https://github.com/<o>/<n>/blob/<sha>/<path>`, with `?plain=1#L<a>-L<b>` for Markdown lines. */
export function blobUrl(info: Pick<RepoInfo, 'url'>, sha: string, path: string, line?: number, endLine?: number): string {
  const base = `${info.url}/blob/${sha}/${path}`;
  if (line === undefined) return base;
  const plain = path.endsWith('.md') ? '?plain=1' : '';
  return `${base}${plain}#L${line}${endLine !== undefined && endLine !== line ? `-L${endLine}` : ''}`;
}

export const commitUrl = (info: Pick<RepoInfo, 'url'>, sha: string) => `${info.url}/commit/${sha}`;
export const prUrl = (info: Pick<RepoInfo, 'url'>, n: number) => `${info.url}/pull/${n}`;

export interface OpenedRepo {
  key: string;
  dir: string;
  /** Present when the directory is a git repository. */
  repo?: GitRepo;
  /** Present when a head resolved. */
  info?: RepoInfo;
  diagnostics: Diagnostic[];
}

/** How repositories are read instead of at their default heads (the extractor's options). */
export interface ReadOptions {
  /**
   * Revisions by repository key: any name of a commit (full or abbreviated SHA, branch, tag,
   * `origin/main~3`), read as `<rev>^{commit}` instead of origin/main. RepoInfo.ref is the name.
   */
  revs?: Readonly<Record<string, string>>;
  /**
   * The top level of a working tree of casxi-build: its tracked files are read at their
   * working-tree versions (WorktreeSnapshot), its history from its HEAD. RepoInfo.ref is `worktree`.
   */
  worktree?: string;
  /** The reader of the repository `key` at `dir` (default: a new one): a session (extractor/session.ts) gives the one it keeps. */
  reader?: (dir: string, key: string) => GitRepo;
}

/** RepoInfo.ref of a repository read from a working tree. */
const WORKTREE_REF = 'worktree';

/**
 * Open one repository and read its RepoInfo: at `read.rev` when given, the working tree
 * `read.worktree` when given, else origin/main (fallback main). A repository missing or without a
 * head is an `error` for casxi-build and for a repository named by an option, else a `warning`; a
 * revision that does not resolve to a commit is an `error` (`repo-ref-missing`), and the
 * repository is then not read.
 */
export async function readRepoInfo(key: string, env: NodeJS.ProcessEnv = process.env, read: { rev?: string; worktree?: string; reader?: ReadOptions['reader'] } = {}): Promise<OpenedRepo> {
  const dir = read.worktree ?? repoDir(key, env);
  const diagnostics: Diagnostic[] = [];
  const level = key === 'casxi-build' || read.rev !== undefined || read.worktree !== undefined ? 'error' : 'warning';
  if (!isRepo(dir)) {
    diagnostics.push({ level, code: 'repo-missing', message: `repository ${key} not found at ${dir}` });
    return { key, dir, diagnostics };
  }
  const repo = read.reader ? read.reader(dir, key) : new GitRepo(dir, key);
  let head: { ref: string; sha: string } | undefined;
  if (read.worktree !== undefined) {
    const sha = await repo.resolveRef('HEAD');
    if (!sha) {
      diagnostics.push({ level, code: 'repo-no-head', message: `${key}: HEAD of the working tree ${dir} does not resolve` });
      return { key, dir, repo, diagnostics };
    }
    head = { ref: WORKTREE_REF, sha };
  } else if (read.rev !== undefined) {
    const sha = await repo.resolveRef(read.rev);
    if (!sha) {
      diagnostics.push({ level: 'error', code: 'repo-ref-missing', message: `${key}: ${JSON.stringify(read.rev)} does not resolve to a commit in ${dir}; not read` });
      return { key, dir, repo, diagnostics };
    }
    head = { ref: read.rev, sha };
  } else {
    head = await repo.resolveHead();
    if (!head) {
      diagnostics.push({ level, code: 'repo-no-head', message: `${key}: neither origin/main nor main resolves in ${dir}` });
      return { key, dir, repo, diagnostics };
    }
    if (head.ref !== 'origin/main') {
      diagnostics.push({ level: 'warning', code: 'repo-local-main', message: `${key}: origin/main is missing; reading local ${head.ref} (may be stale)` });
    }
  }
  const url = (await repo.tryRun(['config', '--get', 'remote.origin.url']))?.trim() ?? '';
  let remote = parseRemoteUrl(url);
  if (!remote) {
    diagnostics.push({ level: 'warning', code: 'repo-no-origin', message: `${key}: origin URL ${JSON.stringify(url)} is not a GitHub repository` });
    remote = { owner: '', name: key };
  }
  const commit = await repo.commit(head.sha);
  const info: RepoInfo = {
    key,
    owner: remote.owner,
    name: remote.name,
    head: head.sha,
    ...(commit ? { headTime: commit.t } : {}),
    ref: head.ref,
    url: remote.owner ? githubUrl(remote.owner, remote.name) : '',
  };
  return { key, dir, repo, info, diagnostics };
}

/**
 * Open all `keys` (in parallel), as `read` says. Repositories without a head are left out of
 * `infos`.
 */
export async function openRepos(keys: readonly string[] = REPO_KEYS, env: NodeJS.ProcessEnv = process.env, read: ReadOptions = {}): Promise<{
  repos: Record<string, GitRepo | undefined>;
  infos: RepoInfo[];
  diagnostics: Diagnostic[];
}> {
  const opened = await Promise.all(keys.map(k => readRepoInfo(k, env, {
    ...(read.revs && Object.hasOwn(read.revs, k) ? { rev: read.revs[k] } : {}),
    ...(k === 'casxi-build' && read.worktree !== undefined ? { worktree: read.worktree } : {}),
    ...(read.reader ? { reader: read.reader } : {}),
  })));
  const repos: Record<string, GitRepo | undefined> = {};
  const infos: RepoInfo[] = [];
  const diagnostics: Diagnostic[] = [];
  for (const o of opened) {
    repos[o.key] = o.info ? o.repo : undefined;
    if (o.info) infos.push(o.info);
    diagnostics.push(...o.diagnostics);
  }
  return { repos, infos, diagnostics };
}
