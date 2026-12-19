// ci-extract's step 8 (ci/main.ts singleDraftGate; ADR-0083 decision 8, koine/0.3/A03/T00 inventory no 34): in the merge
// queue and on main a single record merges complete. A record the commit adds or changes against its first parent whose
// head is still in the draft stage (shared/single.ts draftStage) is an error there; a pull request's run and a local
// one do not judge it (the draft pull request holds it so). git failing is no pass (review 1 R1-2): a record git cannot
// read is an error, a revision that does not resolve throws. The repositories are invented; the event is given.

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { singleDraftGate } from '../../ci/main.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const tmp = tempDir('single-draft');
const repo = join(tmp.dir, 'koine');
const DRAFT = 'progress/history/koine/2026-12-20-a03-t09-single.md';
const OTHER = 'progress/history/koine/2026-12-20-a03-t08-single.md';
const head = (lines: string[]) => ['---', ...lines, '---', '', '# 单份记录：koine/0.3/A03/T09', '', '## 冻结', '', 'x', ''].join('\n');
const draft = head(['kind: single', 'date: 2026-12-20', 'task: koine/0.3/A03/T09', 'baseline: [koine@abcdef12]']);
const complete = head(['kind: single', 'date: 2026-12-20', 'task: koine/0.3/A03/T09', 'baseline: [koine@abcdef12]', 'frozen: koine@abcdef12', 'batch: 1', 'criteria_checked: [D1]', 'closes: true', 'result: PASS']);
const c: Record<string, string> = {};
beforeAll(() => {
  initRepo(repo, 'https://github.com/casxi-lab/koine.git');
  c.root = commitFiles(repo, { 'README.md': 'koine\n' }, 'root');
  // A pull request merged with a merge commit: a draft single record, a complete one, a start record, a data file.
  git(repo, 'checkout', '-q', '-b', 'pr');
  commitFiles(repo, {
    [DRAFT]: draft, [OTHER]: complete, 'progress/history/koine/2026-12-20-a03-t07-start.md': draft.replace('kind: single', 'kind: start'),
    'progress/data/koine-0.3/x.tsv': 'id\n1\n',
  }, 'records');
  git(repo, 'checkout', '-q', 'main');
  git(repo, 'merge', '-q', '--no-ff', '-m', 'merge', 'pr');
  c.merged = git(repo, 'rev-parse', 'HEAD').trim();
  // Completed later on main; then a commit that changes no record.
  c.completed = commitFiles(repo, { [DRAFT]: complete }, 'completed');
  c.other = commitFiles(repo, { 'README.md': 'koine, again\n' }, 'other');
});
afterAll(() => tmp.remove());

const gate = (rev: string, event?: string) => singleDraftGate(repo, rev, { ...GIT_ENV, ...(event ? { GITHUB_EVENT_NAME: event } : {}) });

describe('ci-extract step 8: single records merge complete', () => {
  it('in the merge queue and on main, a single record still in the draft stage is an error; a complete one is not', () => {
    for (const event of ['merge_group', 'push']) {
      expect(gate(c.merged, event), event).toEqual({
        lines: [
          `single records at the merge (${event}): 3 record(s) added or changed, 1 in the draft stage`,
          `error: single-record-draft: ${DRAFT}: a single record merges complete, its head with frozen, batch, criteria_checked, closes (ADR-0083 decision 8: the draft stage, the start side only, is a draft pull request's; complete it with record new single --complete --frozen <commit>)`,
        ],
        failed: true,
      });
    }
    expect(gate(c.completed, 'merge_group')).toEqual({ lines: ['single records at the merge (merge_group): 1 record(s) added or changed, 0 in the draft stage'], failed: false });
    expect(gate(c.other, 'push')).toEqual({ lines: ['single records at the merge (push): 0 record(s) added or changed, 0 in the draft stage'], failed: false });
  });

  it('a pull request\'s run and a local one do not judge it; a commit without a parent is not judged', () => {
    expect(gate(c.merged, 'pull_request')).toEqual({ lines: ['single records: their draft stage is judged at the merge (merge_group, push); this run\'s event is pull_request'], failed: false });
    expect(gate(c.merged)).toEqual({ lines: ['single records: their draft stage is judged at the merge (merge_group, push); this run\'s event is none'], failed: false });
    expect(gate(c.root, 'push')).toEqual({ lines: [`single records: ${c.root} has no first parent to compare with; not judged`], failed: false });
  });

  it('git failing is no pass: a record it cannot read is an error; a revision that does not resolve, or no repository, throws', () => {
    // A record whose blob is gone from the object store: the commit's trees list it, git show cannot read it.
    const broken = join(tmp.dir, 'broken');
    initRepo(broken, 'https://github.com/casxi-lab/koine.git');
    commitFiles(broken, { 'README.md': 'koine\n' }, 'root');
    const rev = commitFiles(broken, { [DRAFT]: draft }, 'records');
    const blob = git(broken, 'rev-parse', `${rev}:${DRAFT}`).trim();
    rmSync(join(broken, '.git', 'objects', blob.slice(0, 2), blob.slice(2)));
    const r = singleDraftGate(broken, rev, { ...GIT_ENV, GITHUB_EVENT_NAME: 'merge_group' });
    expect(r.failed).toBe(true);
    expect(r.lines[0]).toBe('single records at the merge (merge_group): 1 record(s) added or changed, 0 in the draft stage');
    expect(r.lines.slice(1)).toEqual([expect.stringMatching(new RegExp(`^error: single-record-unread: ${DRAFT}: its head cannot be read at ${rev}, so whether it is a single record in its draft stage cannot be told: git show cannot read it`))]);
    expect(() => gate('0'.repeat(40), 'push')).toThrow();
    expect(() => singleDraftGate(join(tmp.dir, 'none'), c.merged, { ...GIT_ENV, GITHUB_EVENT_NAME: 'push' })).toThrow();
  });
});
