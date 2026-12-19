// Invented git repositories for the tests that read repositories through git (revisions and
// working trees). Commands run with fixed identities and dates and without the user's or the
// system's git configuration, so the commits are the same on every machine and day.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const DATE = '2026-11-01T12:00:00Z';

export const GIT_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.org', GIT_AUTHOR_DATE: DATE,
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.org', GIT_COMMITTER_DATE: DATE,
  GIT_TERMINAL_PROMPT: '0',
  LC_ALL: 'C',
  // Not the job's event: ci-extract's step 8 reads it (ci/main.ts singleDraftGate), and a test passes it on only when it sets it.
  GITHUB_EVENT_NAME: undefined,
};

/** Run git in `dir` and return its stdout as UTF-8 text. */
export function git(dir: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd: dir, env: GIT_ENV, encoding: 'utf8' });
}

/** A new empty directory under the system's temporary directory, and its removal. */
export function tempDir(prefix: string): { dir: string; remove(): void } {
  const dir = mkdtempSync(join(tmpdir(), `atlas-${prefix}-`));
  return { dir, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

/** `git init` on `main` in `dir`, with `origin` set to `url` (never fetched). */
export function initRepo(dir: string, url: string): void {
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '--quiet', '--initial-branch=main');
  git(dir, 'remote', 'add', 'origin', url);
}

/** Write `files` (path → text) under `dir`. */
export function writeFiles(dir: string, files: Record<string, string>): void {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

/**
 * Write `files`, stage everything and commit; returns the commit's full SHA. `date` (ISO 8601)
 * replaces the fixed author and committer date.
 */
export function commitFiles(dir: string, files: Record<string, string>, message: string, date?: string): string {
  writeFiles(dir, files);
  git(dir, 'add', '--all');
  const env = date === undefined ? GIT_ENV : { ...GIT_ENV, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
  execFileSync('git', ['commit', '--quiet', '--no-verify', '-m', message], { cwd: dir, env, encoding: 'utf8' });
  return git(dir, 'rev-parse', 'HEAD').trim();
}
