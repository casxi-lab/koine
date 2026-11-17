// Repository locations and heads.
//
// Repositories live under `$REPOSITORY_ROOT/projects/calculator/repos/<key>` (default
// `REPOSITORY_ROOT=$HOME/Documents/Repository`), or under `$CASXI_REPOS/<key>` when that is set.
// The head that is read is `origin/main`, falling back to local `main` (with a warning: local main
// can be stale). Owner and name come from the `origin` URL. A missing repository is a diagnostic,
// never an exception.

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

/**
 * Open one repository and read its RepoInfo. casxi-build missing is an `error`; any other
 * repository missing is a `warning`.
 */
export async function readRepoInfo(key: string, env: NodeJS.ProcessEnv = process.env): Promise<OpenedRepo> {
  const dir = repoDir(key, env);
  const diagnostics: Diagnostic[] = [];
  const level = key === 'casxi-build' ? 'error' : 'warning';
  if (!isRepo(dir)) {
    diagnostics.push({ level, code: 'repo-missing', message: `repository ${key} not found at ${dir}` });
    return { key, dir, diagnostics };
  }
  const repo = new GitRepo(dir, key);
  const head = await repo.resolveHead();
  if (!head) {
    diagnostics.push({ level, code: 'repo-no-head', message: `${key}: neither origin/main nor main resolves in ${dir}` });
    return { key, dir, repo, diagnostics };
  }
  if (head.ref !== 'origin/main') {
    diagnostics.push({ level: 'warning', code: 'repo-local-main', message: `${key}: origin/main is missing; reading local ${head.ref} (may be stale)` });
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

/** Open all `keys` (in parallel). Repositories without a head are left out of `infos`. */
export async function openRepos(keys: readonly string[] = REPO_KEYS, env: NodeJS.ProcessEnv = process.env): Promise<{
  repos: Record<string, GitRepo | undefined>;
  infos: RepoInfo[];
  diagnostics: Diagnostic[];
}> {
  const opened = await Promise.all(keys.map(k => readRepoInfo(k, env)));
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
