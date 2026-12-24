// The time limit of the git commands that tests/lib/ledger-branch.ts, gitIn in tests/ledger/review.test.ts and
// hashOf in tests/lib/worktree.test.ts feed through stdin (gitSync; DD-297, OD-D441): a command that does not
// finish is killed within its time and reported by its arguments, instead of blocking the vitest worker until
// someone ends it. The command that does not finish is the helpers' own `git hash-object -w --stdin` with
// GIT_TRACE naming a FIFO that no one reads: git blocks opening it for writing, without CPU, as the stuck
// child of DD-297 did. No network; the case takes about a second.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { gitSync, GitTimeoutError } from './ledger-branch.ts';
import { GIT_ENV } from './temp-repo.ts';

const dir = mkdtempSync(path.join(tmpdir(), 'atlas-git-timeout-'));
const repo = path.join(dir, 'repo');
execFileSync('git', ['init', '-q', repo], { env: GIT_ENV });
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('gitSync, the git of the helpers that feed it through stdin (DD-297)', () => {
  it('kills a command that does not finish within its time and names it', { timeout: 10_000 }, () => {
    const fifo = path.join(dir, 'trace');
    execFileSync('mkfifo', [fifo]);
    const start = Date.now();
    let error: unknown;
    try {
      gitSync(['hash-object', '-w', '--stdin'], { cwd: repo, env: { ...GIT_ENV, GIT_TRACE: fifo }, input: 'blob\n', timeout: 1_000 });
    } catch (e) {
      error = e;
    }
    const took = Date.now() - start;
    expect(error).toBeInstanceOf(GitTimeoutError);
    expect((error as Error).message).toBe(`git hash-object -w --stdin (in ${repo}, 5 bytes on stdin) did not finish within 1000 ms and was killed (DD-297)`);
    expect(((error as Error).cause as NodeJS.ErrnoException).code).toBe('ETIMEDOUT');
    expect(took).toBeGreaterThanOrEqual(1_000);
    expect(took).toBeLessThan(5_000);
  });

  it('gives a command that finishes its output, and a command that fails its own error', () => {
    expect(gitSync(['hash-object', '-w', '--stdin'], { cwd: repo, env: GIT_ENV, input: 'blob\n' })).toBe('63499e4ea8e096b831515ceb1d5a7593e4d87ae5\n');
    let error: unknown;
    try {
      gitSync(['rev-parse', '--verify', '--quiet', 'refs/heads/none'], { cwd: repo, env: GIT_ENV });
    } catch (e) {
      error = e;
    }
    expect(error).not.toBeInstanceOf(GitTimeoutError);
    expect((error as { status?: number }).status).toBe(1);
  });
});
