// The scope of a run of the workflow check, ci/changes.sh (koine/0.3/A04/T04 D2 (b); ADR-0101 decision 13, line of
// defence (2); design rows 8 and 10 of the task's start record), on an invented repository: GitHub's test merge commit
// of a pull request (first parent main, second parent the pull request's head, main moved on meanwhile) and the merge
// queue's commit, judged with bash as the job runs it. Only progress/ and plans/ changed is records; anything else,
// a rename into or out of the white list, an empty change, a change that cannot be read, a push and any other event is
// full, and so are a path with a space, a directory whose name only starts with progress and a top-level path made only
// of a newline; every run exits 0. A variant of the script with --find-renames in place of --no-renames takes the
// rename into the white list for records, so that case tells the two apart.

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commitFiles, git, GIT_ENV, tempDir } from '../lib/temp-repo.ts';

const SCRIPT = fileURLToPath(new URL('../../ci/changes.sh', import.meta.url));
const tmp = tempDir('changes');
const repo = join(tmp.dir, 'repo');
afterAll(() => tmp.remove());

/**
 * bash on PATH, and macOS's /bin/bash (3.2) when it is another binary: the same real path is one shell (on a runner with
 * a merged /usr, /bin/bash and /usr/bin/bash are one bash 5, so bash 3.2 is covered only on macOS).
 */
function shells(): string[] {
  const out: string[] = [];
  const real = new Set<string>();
  for (const s of ['bash', '/bin/bash']) {
    const r = spawnSync('/bin/sh', ['-c', `command -v ${s}`], { encoding: 'utf8' });
    if (r.status !== 0) continue;
    const p = r.stdout.trim();
    if (real.has(realpathSync(p))) continue;
    real.add(realpathSync(p));
    out.push(p);
  }
  return out;
}

let M0 = '';
let M1 = '';
const heads: Record<string, string> = {};

/** A branch from M0 with `change` applied (files written, `rm` removed, `mv` renamed); its head. */
function branch(name: string, change: { files?: Record<string, string>; rm?: string[]; mv?: [string, string][]; empty?: boolean }): string {
  git(repo, 'checkout', '-q', '--detach', M0);
  for (const p of change.rm ?? []) git(repo, 'rm', '-q', p);
  for (const [a, b] of change.mv ?? []) git(repo, 'mv', a, b);
  if (change.empty) {
    git(repo, 'commit', '-q', '--no-verify', '--allow-empty', '-m', name);
    return git(repo, 'rev-parse', 'HEAD').trim();
  }
  return commitFiles(repo, change.files ?? {}, name);
}

/** GitHub's commit for `head`: the test merge commit of a pull request, or the merge queue's, both with first parent M1. */
function mergeOf(head: string): string {
  git(repo, 'checkout', '-q', '--detach', M1);
  git(repo, 'merge', '-q', '--no-ff', '--no-edit', head);
  return git(repo, 'rev-parse', 'HEAD').trim();
}

/** The environment of a run: the test's own, without what a job of the workflow may have set (GITHUB_OUTPUT above all). */
function env(set: Record<string, string>): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = { ...GIT_ENV };
  for (const k of ['EVENT_NAME', 'PR_BASE', 'GITHUB_OUTPUT', 'CHANGES_REPORT']) delete out[k];
  return { ...out, ...set };
}

/**
 * Runs `script` with `shell` at `commit` for `event`; the scope it wrote to GITHUB_OUTPUT, its output and status. The
 * lines it appended to CHANGES_REPORT are the lines it printed.
 */
function scope(shell: string, commit: string, event: string, prBase = M1, script = SCRIPT): { scope: string; out: string; status: number | null } {
  git(repo, 'checkout', '-q', '--detach', commit);
  const output = join(tmp.dir, 'github-output');
  const report = join(tmp.dir, 'changes-report');
  writeFileSync(output, '');
  writeFileSync(report, '');
  const r = spawnSync(shell, [script], { cwd: repo, encoding: 'utf8', env: env({ EVENT_NAME: event, PR_BASE: prBase, GITHUB_OUTPUT: output, CHANGES_REPORT: report }) });
  expect(readFileSync(report, 'utf8')).toBe(r.stdout);
  const lines = readFileSync(output, 'utf8').split('\n').filter(Boolean);
  return { scope: lines.length === 1 ? lines[0] : lines.join('|'), out: r.stdout + r.stderr, status: r.status };
}

beforeAll(() => {
  git(tmp.dir, 'init', '-q', '--initial-branch=main', repo);
  M0 = commitFiles(repo, {
    'README.md': '# r\n', 'docs/a.md': 'a\n', 'docs/d.md': 'd\n', 'progress/b.md': 'b\n', 'progress/c.md': 'c\n', 'plans/x.md': 'x\n',
  }, 'main');
  // main moves on after the branches start: its change is not the pull request's
  M1 = commitFiles(repo, { 'README.md': '# r, later\n', 'docs/later.md': 'later\n' }, 'main later');
  heads.records = branch('records', { files: { 'progress/b.md': 'b2\n', 'plans/x.md': 'x2\n', 'progress/new.md': 'n\n' } });
  heads.docs = branch('docs', { files: { 'progress/b.md': 'b2\n', 'docs/a.md': 'a2\n' } });
  heads.intoWhiteList = branch('into', { mv: [['docs/a.md', 'progress/a.md']] });
  heads.outOfWhiteList = branch('out', { mv: [['progress/b.md', 'docs/b.md']] });
  heads.deleteRecord = branch('delete record', { rm: ['progress/c.md'] });
  heads.deleteDoc = branch('delete doc', { rm: ['docs/d.md'] });
  heads.empty = branch('empty', { empty: true });
  heads.space = branch('space', { files: { 'progress/b.md': 'b2\n', 'docs/a b.md': 'a b\n' } });
  heads.prefix = branch('prefix', { files: { 'progress/b.md': 'b2\n', 'progress-x/a.md': 'x\n' } });
  // a top-level path that is one newline, put in the index directly, beside a record
  git(repo, 'checkout', '-q', '--detach', M0);
  const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: repo, env: GIT_ENV, input: 'n\n', encoding: 'utf8' }).trim();
  git(repo, 'update-index', '--add', '--cacheinfo', `100644,${blob},\n`);
  writeFileSync(join(repo, 'progress/b.md'), 'b3\n');
  git(repo, 'add', 'progress/b.md');
  git(repo, 'commit', '-q', '--no-verify', '-m', 'newline');
  heads.newline = git(repo, 'rev-parse', 'HEAD').trim();
});

describe('the scope of a run (koine/0.3/A04/T04 D2 (b))', () => {
  for (const shell of shells()) {
    it(`pull requests with ${shell}: only progress/ and plans/ is records; another path, a rename either way, a deletion outside, an empty change are full`, () => {
      const cases: [string, string, RegExp | undefined][] = [
        [heads.records, 'scope=records', undefined],
        [heads.docs, 'scope=full', /why full: a path outside progress\/ and plans\/: docs\/a\.md/],
        [heads.intoWhiteList, 'scope=full', /why full: a path outside progress\/ and plans\/: docs\/a\.md/],
        [heads.outOfWhiteList, 'scope=full', /why full: a path outside progress\/ and plans\/: docs\/b\.md/],
        [heads.deleteRecord, 'scope=records', undefined],
        [heads.deleteDoc, 'scope=full', /docs\/d\.md/],
        [heads.empty, 'scope=full', /why full: the change is empty/],
      ];
      for (const [head, want, why] of cases) {
        const r = scope(shell, mergeOf(head), 'pull_request');
        expect(r.status, r.out).toBe(0);
        expect(r.scope, r.out).toBe(want);
        expect(r.out).toContain('changes: event pull_request');
        expect(r.out).toContain(`changes: range ${M0}..${head}`);
        if (why) expect(r.out).toMatch(why);
      }
    });

    it(`paths with ${shell}: a space in a path, a directory named progress-x and a top-level path of one newline are full`, () => {
      const cases: [string, RegExp][] = [
        [heads.space, /why full: a path outside progress\/ and plans\/: docs\/a b\.md\n/],
        [heads.prefix, /why full: a path outside progress\/ and plans\/: progress-x\/a\.md\n/],
        [heads.newline, /why full: a path outside progress\/ and plans\/: \n\n/],
      ];
      for (const [head, why] of cases) {
        const r = scope(shell, mergeOf(head), 'pull_request');
        expect(r.status, r.out).toBe(0);
        expect(r.scope, r.out).toBe('scope=full');
        expect(r.out).toContain('changes: paths 2');
        expect(r.out).toMatch(why);
      }
    });

    it(`the merge queue with ${shell}: the change of this entry only (first parent to the commit)`, () => {
      expect(scope(shell, mergeOf(heads.records), 'merge_group').scope).toBe('scope=records');
      expect(scope(shell, mergeOf(heads.docs), 'merge_group').scope).toBe('scope=full');
      const r = scope(shell, mergeOf(heads.deleteRecord), 'merge_group');
      expect(r.scope).toBe('scope=records');
      expect(r.out).toContain(`changes: range ${M1}..`);
    });

    it(`what cannot be read, a push and other events are full with ${shell}, and the run exits 0`, () => {
      const notMerge = scope(shell, heads.records, 'pull_request');
      expect([notMerge.status, notMerge.scope]).toEqual([0, 'scope=full']);
      expect(notMerge.out).toContain('why full: HEAD is not a merge commit with a second parent');
      const noBase = scope(shell, mergeOf(heads.records), 'pull_request', '0'.repeat(40));
      expect([noBase.status, noBase.scope]).toEqual([0, 'scope=full']);
      expect(noBase.out).toContain(`why full: the pull request's base ${'0'.repeat(40)} is not in the repository`);
      for (const event of ['push', 'workflow_dispatch', '']) {
        const r = scope(shell, mergeOf(heads.records), event);
        expect([r.status, r.scope], event).toEqual([0, 'scope=full']);
        expect(r.out).toMatch(/why full: the event .* always runs in full/);
      }
    });

    it(`without GITHUB_OUTPUT the scope goes to standard output (${shell})`, () => {
      git(repo, 'checkout', '-q', '--detach', mergeOf(heads.records));
      const r = spawnSync(shell, [SCRIPT], { cwd: repo, encoding: 'utf8', env: env({ EVENT_NAME: 'pull_request', PR_BASE: M1 }) });
      expect(r.status).toBe(0);
      expect(r.stdout.trim().split('\n').at(-1)).toBe('scope=records');
      expect(r.stdout).toContain('changes: paths 3');
    });
  }

  it('the rename case tells the script from a variant with --find-renames, which takes a rename into the white list for records', () => {
    const text = readFileSync(SCRIPT, 'utf8');
    expect(text).toContain('git diff --name-only --no-renames -z "$base" "$head"');
    const variant = join(tmp.dir, 'changes-find-renames.sh');
    writeFileSync(variant, text.replaceAll('--no-renames', '--find-renames'));
    const merged = mergeOf(heads.intoWhiteList);
    expect(scope('bash', merged, 'pull_request', M1, variant).scope).toBe('scope=records');
    expect(scope('bash', merged, 'pull_request').scope).toBe('scope=full');
  });
});
