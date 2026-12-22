// The gate on new bare references (extractor/gate.ts). The rule on the sample
// tests/fixtures/gate/rules.md; the patch reader on tests/fixtures/gate/patch.diff (a real
// `git diff` of the options lineDiff passes); the mechanism on invented repositories built from the
// trees tests/fixtures/gate/before/ and after/ with injected commit dates: the lines a commit adds
// against its first parent, renamed and moved lines, records and the effective day, `--worktree`
// against K, a commit without a parent, a first parent that is not in the repository, and a page
// without repository keys; and `npm run sync` failing on a reported line.

import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Core, Diagnostic } from '../../shared/model.ts';
import { BARE_REFS_FROM, bareRefGate, bareRefs, gateReads, recordDay, unpairedLines } from '../../extractor/gate.ts';
import { createContext } from '../../extractor/lib/context.ts';
import { parseLineDiff } from '../../extractor/lib/git.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { parseMd } from '../../parse/md.ts';
import { sync } from '../../extractor/main.ts';
import { nextDay } from '../../extractor/timeline.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const FIX = fileURLToPath(new URL('../fixtures/gate/', import.meta.url));
const FROM = '2026-12-10';
/** 00:00 of FROM in Los Angeles (PST), and the second before it. */
const ON = '2026-12-10T08:00:00Z', BEFORE = '2026-12-10T07:59:59Z';
const KEYS = new Set(['casxi-build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);

/** The files under `dir`, by path relative to it. */
function tree(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (e.isFile()) out[relative(dir, join(e.parentPath, e.name)).split('\\').join('/')] = readFileSync(join(e.parentPath, e.name), 'utf8');
  }
  return out;
}

/** Make the repository's files exactly `files` and commit at `date`. */
function commitTree(dir: string, files: Record<string, string>, message: string, date: string): string {
  git(dir, 'rm', '-rq', '--ignore-unmatch', '.');
  return commitFiles(dir, files, message, date);
}

const lines = (ds: Diagnostic[]) => ds.map(d => `${d.src?.path}:${d.src?.line} ${d.code}`);

describe('the rule', () => {
  const doc = parseMd(readFileSync(join(FIX, 'rules.md'), 'utf8'));

  it('reports bare PR numbers, PR references not written key#number and main@, outside the exceptions', () => {
    expect(bareRefs(doc, KEYS).map(r => `${r.line} ${r.code} ${r.text} -> ${r.want}`)).toEqual([
      '10 gate-bare-pr #12 -> <repository>#12',
      '10 gate-bare-pr PR #13 -> <repository>#13',
      '11 gate-bare-pr kalyx PR #59 -> kalyx#59',
      '11 gate-bare-pr kalyx #60 -> kalyx#60',
      '11 gate-bare-pr kalyx PR#61 -> kalyx#61',
      '12 gate-bare-pr build#12 -> <repository>#12',
      '12 gate-bare-pr system#7 -> <repository>#7',
      '12 gate-bare-pr build#145 -> <repository>#145',
      '13 gate-bare-pr PR #14 -> <repository>#14',
      '13 gate-bare-pr kalyx PR#62 -> kalyx#62',
      '14 gate-bare-main main@c7bdb98 -> <repository>@c7bdb98',
      '14 gate-bare-main main@`c7bdb98` -> <repository>@c7bdb98',
      '14 gate-bare-main koine main@c7bdb98 -> koine@c7bdb98',
      '14 gate-bare-main kyto origin/main@abcdef0 -> kyto@abcdef0',
      '14 gate-bare-main main@1234abc -> <repository>@1234abc',
      '15 gate-bare-pr PR #15 -> <repository>#15',
      '16 gate-bare-pr kalyx PR#63 -> kalyx#63',
      '16 gate-bare-pr build#16 -> <repository>#16',
      '17 gate-bare-pr #32 -> <repository>#32',
      '21 gate-bare-pr #17 -> <repository>#17',
    ]);
  });

  it('reads only the lines it is given, and reports a reference by its place in the line', () => {
    const refs = bareRefs(doc, KEYS, new Set([3, 14, 28, 36, 43]));
    expect(refs.map(r => r.line)).toEqual([14, 14, 14, 14, 14]);
    const line = doc.lines[13];
    expect(refs.map(r => line.slice(r.start, r.end))).toEqual(refs.map(r => r.text));
  });

  it('takes the repository keys it is given', () => {
    const r = bareRefs(parseMd('kalyx#59 and kyto#3\n'), new Set(['kyto']));
    expect(r.map(x => `${x.text} -> ${x.want}`)).toEqual(['kalyx#59 -> <repository>#59']);
  });

  it('reads Markdown documents outside atlas/, not records from before the day', () => {
    expect(recordDay('progress/history/koine/2026-12-09-x.md')).toBe('2026-12-09');
    expect(recordDay('archive/progress/history/cas/2026-11-01-x.md')).toBe('2026-11-01');
    expect(recordDay('progress/history/README.md')).toBeUndefined();
    expect(recordDay('plans/2026-12-01-x.md')).toBeUndefined();
    const reads = (p: string, mode = '100644') => gateReads(p, mode, FROM);
    expect([reads('plans/a.md'), reads('README.md'), reads('progress/history/koine/2026-12-10-x.md'), reads('progress/history/koine/2026-12-09-x.md')]).toEqual([true, true, true, false]);
    expect([reads('atlas/README.md'), reads('notes.txt'), reads('artifacts/x.md'), reads('plans/a.md', '120000'), reads('plans/a.md', '100755')]).toEqual([false, false, false, false, true]);
  });

  it('pairs a moved line with one deleted line of the same text, in path and line order', () => {
    const diff = {
      deleted: ['moved #1', 'moved #1', 'other #2'],
      files: [
        { path: 'z.md', mode: '100644', added: [{ line: 1, text: 'moved #1' }] },
        { path: 'a.md', mode: '100644', added: [{ line: 4, text: 'moved #1' }, { line: 2, text: 'moved #1' }, { line: 5, text: 'other #2 edited' }] },
        { path: 'atlas/x.md', mode: '100644', added: [{ line: 1, text: 'other #2' }] },
      ],
    };
    // a.md's lines take the two deletions in their order; z.md's is left; atlas/x.md is not read and takes none.
    expect(unpairedLines(diff, p => !p.startsWith('atlas/'))).toEqual(new Map([['a.md', new Set([5])], ['z.md', new Set([1])]]));
  });

  it('has an effective day', () => {
    expect(BARE_REFS_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('the patch reader', () => {
  it('reads the added and deleted lines of a git diff by the counts of its hunks', () => {
    const diff = parseLineDiff(readFileSync(join(FIX, 'patch.diff'), 'utf8'));
    expect(diff.files).toEqual([
      { path: 'd.md', mode: '100644', added: [{ line: 1, text: '--- dash' }, { line: 2, text: '+++ plus' }, { line: 3, text: '@@ -1 +1 @@' }] },
      { path: 'link.md', mode: '120000', added: [{ line: 1, text: 'd.md' }] },
      { path: 'noeol.md', mode: '100644', added: [{ line: 1, text: 'end' }, { line: 2, text: 'more' }] },
      { path: 'q"t.md', mode: '100644', added: [{ line: 1, text: 'y' }] },
    ]);
    expect(diff.deleted).toEqual(['-- dash', '++ plus', '@ at', 'gone', 'end', 'x']);
  });

  it('reads a name with a space, which git ends with a tab', () => {
    const patch = 'diff --git a/sp ace.md b/sp ace.md\nindex 422c2b7..7be73ce 100644\n--- a/sp ace.md\t\n+++ b/sp ace.md\t\n@@ -2 +2,2 @@ a\n-b\n+B\n+c\n';
    expect(parseLineDiff(patch)).toEqual({ files: [{ path: 'sp ace.md', mode: '100644', added: [{ line: 2, text: 'B' }, { line: 3, text: 'c' }] }], deleted: ['b'] });
  });

  it('names the old path of a file the diff renames and changes', () => {
    const patch = 'diff --git a/old.tsv b/new.tsv\nsimilarity index 80%\nrename from old.tsv\nrename to new.tsv\nindex 1111111..2222222 100644\n--- a/old.tsv\n+++ b/new.tsv\n@@ -5,0 +6 @@\n+5\n';
    expect(parseLineDiff(patch)).toEqual({ files: [{ path: 'new.tsv', from: 'old.tsv', mode: '100644', added: [{ line: 6, text: '5' }] }], deleted: [] });
  });

  it('rejects a patch that ends inside a hunk', () => {
    expect(() => parseLineDiff('diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1,2 @@\n-a\n+b\n')).toThrow(/ends inside a hunk/);
  });
});

describe('the gate on invented repositories', () => {
  const tmp = tempDir('gate');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const wt = join(tmp.dir, 'wt'), orphan = join(tmp.dir, 'orphan');
  let first = '', after = '', early = '', noKeys = '';
  const cacheBefore = process.env.ATLAS_CACHE;

  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    const before = tree(join(FIX, 'before'));
    first = commitFiles(build, before, 'before', ON);
    after = commitTree(build, tree(join(FIX, 'after')), 'after', ON);
    // The same change committed the second before the day, and one that drops the keys.
    git(build, 'checkout', '--quiet', '-b', 'early', first);
    early = commitTree(build, tree(join(FIX, 'after')), 'after, early', BEFORE);
    git(build, 'checkout', '--quiet', '-b', 'no-keys', first);
    const dropped: Record<string, string> = { ...before, 'plans/a.md': `${before['plans/a.md']}a new line: kalyx PR #1, krepi#2, #3\n` };
    delete dropped['docs/governance/metadata.md'];
    noKeys = commitTree(build, dropped, 'no keys', ON);
    git(build, 'checkout', '--quiet', 'main');
    // A working tree on a branch from `after` (K): a commit on the branch (its date does not
    // matter), a change and a staged new file in the working tree, an untracked file; main then
    // moves on, and K stays `after`.
    git(build, 'worktree', 'add', '--quiet', '-b', 'work', wt, after);
    commitFiles(wt, { 'plans/c.md': '# c\n\ncommitted on the branch #40\n' }, 'branch', '2026-11-01T12:00:00Z');
    writeFiles(wt, { 'plans/c.md': '# c\n\ncommitted on the branch #40\nin the working tree #41\n', 'docs/staged.md': 'staged #42\n' });
    git(wt, 'add', 'docs/staged.md');
    writeFiles(wt, { 'untracked.md': 'untracked #43\n' });
    commitFiles(build, { 'plans/d.md': 'main later #44\n' }, 'main later', ON);
    // A working tree whose HEAD shares no commit with main.
    git(build, 'worktree', 'add', '--quiet', '--detach', orphan, after);
    git(orphan, 'checkout', '--quiet', '--orphan', 'orphan');
    commitFiles(orphan, { 'docs/governance/metadata.md': before['docs/governance/metadata.md'], 'x.md': 'x #50\n' }, 'orphan', ON);
  });

  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });

  async function gate(read: { rev?: string; worktree?: string; repos?: string }): Promise<Diagnostic[]> {
    const opened = await createContext({
      keys: ['casxi-build'], env: { CASXI_REPOS: read.repos ?? root },
      ...(read.rev ? { revs: { 'casxi-build': read.rev } } : {}),
      ...(read.worktree ? { worktree: read.worktree } : {}),
    });
    try {
      return await bareRefGate(opened.ctx!, { from: FROM });
    } finally {
      opened.close();
    }
  }

  it('reports the lines a commit adds or changes against its first parent, but not lines moved as they are', async () => {
    const ds = await gate({ rev: after });
    expect(lines(ds)).toEqual([
      // renamed with one line changed; renamed.md, renamed as it is, has none
      'docs/renamed-edit.md:4 gate-bare-pr',
      // one deleted line, added in two files: a-copy.md takes it
      'docs/z-copy.md:1 gate-bare-pr',
      // changed lines (also one whose reference the parent had) and a new one; the line moved
      // within the file (9) is not reported, nor the unchanged ones
      'plans/a.md:6 gate-bare-pr',
      'plans/a.md:7 gate-bare-pr',
      'plans/a.md:8 gate-bare-pr',
      'plans/a.md:10 gate-bare-pr',
      // lines moved in from plans/a.md, atlas/notes.md and notes.txt (3–5) are not reported
      'plans/b.md:6 gate-bare-pr',
      'plans/b.md:7 gate-bare-main',
      // records from the day on (not their front matter); not the ones from before, archived or not
      'progress/history/koine/2026-12-10-first.md:3 gate-bare-pr',
      'progress/history/koine/2026-12-20-new.md:8 gate-bare-pr',
    ]);
    expect(ds.every(d => d.level === 'error' && d.src?.sha === after && d.src.repo === 'casxi-build')).toBe(true);
    expect(ds.find(d => d.src?.path === 'plans/b.md' && d.src.line === 6)?.message).toBe('"#19" names no repository: write <repository>#19, the repository key before the number (as krepi#34); a number that is not a PR goes in inline code or is reworded');
    expect(ds.find(d => d.code === 'gate-bare-main')?.message).toBe('"main@c7bdb98" names no repository: write <repository>@c7bdb98, the repository key before the commit (as krepi@dc973a0)');
  });

  it('does not judge a commit committed before the day, nor one without a parent', async () => {
    expect(await gate({ rev: early })).toEqual([]);
    expect(await gate({ rev: first })).toEqual([]);
  });

  it('reads the working tree against K, whatever the dates', async () => {
    expect(lines(await gate({ worktree: wt }))).toEqual([
      'docs/staged.md:1 gate-bare-pr',
      'plans/c.md:3 gate-bare-pr',
      'plans/c.md:4 gate-bare-pr',
    ]);
  });

  it('fails when it cannot read the parent or K, and on PR references it cannot judge without repository keys', async () => {
    const shallow = join(tmp.dir, 'shallow');
    git(tmp.dir, 'clone', '--quiet', '--depth', '1', '--branch', 'main', `file://${build}`, join(shallow, 'casxi-build'));
    for (const ds of [await gate({ repos: shallow }), await gate({ worktree: orphan })]) {
      expect(ds).toEqual([expect.objectContaining({ level: 'error', code: 'gate-base-missing' })]);
    }
    // Without keys a PR reference RE_PR_REPO reads cannot be judged; a bare number still can.
    const ds = await gate({ rev: noKeys });
    expect(ds.map(d => `${d.src?.path}:${d.src?.line} ${d.code}: ${d.message}`)).toEqual([
      'plans/a.md:11 gate-keys-missing: "kalyx PR #1" cannot be judged: docs/governance/metadata.md gives no repository keys here',
      'plans/a.md:11 gate-keys-missing: "krepi#2" cannot be judged: docs/governance/metadata.md gives no repository keys here',
      'plans/a.md:11 gate-bare-pr: "#3" names no repository: write <repository>#3, the repository key before the number (as krepi#34); a number that is not a PR goes in inline code or is reworded',
    ]);
    rmSync(shallow, { recursive: true, force: true });
  });
});

// koine/0.3/A04/T07 D3 (0.3's DD-467): the rollback's commit writes a project's pages back from the ledger.
describe('the gate on the commit that rolls a project back', () => {
  const tmp = tempDir('gate-rollback');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const BARE = '# x\n\n登记于 PR #12，见 main@c7bdb98\n';
  const table = (rows: [string, string, string][]) => ['# 计划与进度跟踪', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...rows.map(r => `| ${r.join(' | ')} |`), ''].join('\n');
  const at = (state: string) => table([['krepi', '0.1', state], ['kyto', '0.1', '台账'], ['kosmo', '0.2', '已回退']]);
  const TRACKING = 'docs/governance/tracking.md';
  const [INDEX, MILESTONE] = ['progress/projects/krepi-0.1.md', 'progress/projects/krepi-0.1-f00.md'];
  /** A page of another stage, a page beside the stage's that is no milestone page, one still in 台账, one rolled back before, a document. */
  const OTHERS = ['docs/z.md', 'progress/projects/kosmo-0.2.md', 'progress/projects/krepi-0.1-notes.md', 'progress/projects/krepi-0.10.md', 'progress/projects/krepi-0.2.md', 'progress/projects/kyto-0.1.md'];
  /** The table spec with T55 (koine's metadata.md pinned at koine@a5d29ea6), as a run has the one of the commit it reads. */
  const spec = tableSpecOf(readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8'), '0'.repeat(40));
  const errors = (paths: string[]) => paths.flatMap(p => [`${p}:3 gate-bare-pr`, `${p}:3 gate-bare-main`]);
  const write = (paths: string[], text = BARE) => Object.fromEntries(paths.map(p => [p, text]));
  let before = '';
  const cacheBefore = process.env.ATLAS_CACHE;

  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    before = commitFiles(build, { 'docs/governance/metadata.md': tree(join(FIX, 'before'))['docs/governance/metadata.md'], [TRACKING]: at('台账'), ...write([INDEX, MILESTONE, ...OTHERS], '# x\n') }, 'before', ON);
  });
  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });

  async function gate(read: { rev?: string; worktree?: string }): Promise<string[]> {
    const opened = await createContext({
      keys: ['casxi-build'], env: { CASXI_REPOS: root }, ...(read.rev ? { revs: { 'casxi-build': read.rev } } : {}), ...(read.worktree ? { worktree: read.worktree } : {}),
    });
    try {
      return lines(await withTableSpec(spec, () => bareRefGate(opened.ctx!, { from: FROM })));
    } finally {
      opened.close();
    }
  }

  it('does not judge the stage page and the milestone pages of the project whose row goes from 台账 to 已回退, in the commit and in a working tree; it judges every other page', async () => {
    const back = commitFiles(build, { [TRACKING]: at('已回退'), ...write([INDEX, MILESTONE, ...OTHERS]) }, 'rollback', ON);
    expect(await gate({ rev: back })).toEqual(errors(OTHERS));
    const wt = join(tmp.dir, 'wt');
    git(build, 'worktree', 'add', '--quiet', '--detach', wt, before);
    writeFiles(wt, { [TRACKING]: at('已回退'), ...write([INDEX, MILESTONE, ...OTHERS]) });
    expect(await gate({ worktree: wt })).toEqual(errors(OTHERS));
    // the pull request after it: the row reads 已回退 at the first parent already
    const after = commitFiles(build, write([INDEX], `${BARE}又见 PR #13\n`), 'after', ON);
    expect(await gate({ rev: after })).toEqual([`${INDEX}:4 gate-bare-pr`]);
  });

  it('judges them where the row does not go from 台账 to 已回退', async () => {
    for (const [i, state] of ['台账', '影子'].entries()) {
      git(build, 'checkout', '--quiet', '-b', `other-${i}`, before);
      const other = commitFiles(build, { [TRACKING]: at(state), ...write([INDEX, MILESTONE]) }, 'other', ON);
      expect(await gate({ rev: other })).toEqual(errors([MILESTONE, INDEX]));
    }
  });
});

describe('npm run sync and the gate', () => {
  const tmp = tempDir('gate-sync');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const env = { CASXI_REPOS: root };
  let before = '', on = '';
  const cacheBefore = process.env.ATLAS_CACHE;

  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    const base = commitFiles(build, { 'README.md': '# koine\n', 'docs/governance/metadata.md': tree(join(FIX, 'before'))['docs/governance/metadata.md'] }, 'first');
    // BARE_REFS_FROM itself, whatever day it is: 12:00 UTC is that day in Los Angeles.
    const day = (d: string) => `${d}T12:00:00Z`;
    const dayBefore = new Date(Date.parse(day(BARE_REFS_FROM)) - 86_400_000).toISOString().slice(0, 10);
    expect(nextDay(dayBefore)).toBe(BARE_REFS_FROM);
    git(build, 'checkout', '--quiet', '-b', 'before');
    before = commitFiles(build, { 'plans/a.md': '# a\n\nPR #12\n' }, 'the day before', day(dayBefore));
    git(build, 'checkout', '--quiet', '-b', 'on', base);
    on = commitFiles(build, { 'plans/a.md': '# a\n\nPR #12\n' }, 'the day', day(BARE_REFS_FROM));
  });

  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });

  async function run(rev: string): Promise<{ code: number; core: Core; errors: string[] }> {
    const out = join(tmp.dir, rev, 'data');
    const errors: string[] = [];
    const spies = [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation((s: string) => { errors.push(s); })];
    try {
      const code = await sync(['--ref', `casxi-build=${rev}`, '--out', out], env);
      return { code, core: JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core, errors };
    } finally {
      for (const s of spies) s.mockRestore();
    }
  }

  it('exits 1 on a reported line from BARE_REFS_FROM on, and 0 the day before', async () => {
    const b = await run(before);
    expect(b.code).toBe(0);
    expect(b.core.diagnostics.filter(d => d.code.startsWith('gate-'))).toEqual([]);
    const o = await run(on);
    expect(o.code).toBe(1);
    expect(o.core.diagnostics.filter(d => d.code.startsWith('gate-'))).toEqual([
      { level: 'error', code: 'gate-bare-pr', message: '"PR #12" names no repository: write <repository>#12, the repository key before the number (as krepi#34)', src: { repo: 'casxi-build', path: 'plans/a.md', sha: on, line: 3 } },
    ]);
    expect(o.errors).toContain('error: gate-bare-pr: "PR #12" names no repository: write <repository>#12, the repository key before the number (as krepi#34) (plans/a.md:3)');
  });
});
