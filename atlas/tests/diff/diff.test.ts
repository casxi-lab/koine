// The entity difference command (diff/main.ts, `npm run -s diff`) and its comparison (diff/compare.ts):
// - the comparison on small invented bundles: keys, the three passes (unchanged, moved, changed),
//   the head's commit in source references, pinned commits, edges and diagnostics with one key;
//   moved items between other input and on the same input (the review's counterexamples cx1, cx2);
// - the command on an invented repository (tests/lib/temp-repo.ts), its two sides extracted by the
//   extractor in child processes as the command runs it: two commits, and a commit and a working
//   tree with an uncommitted change; then the bundles it left read again as data= sides, one of
//   them against a copy whose entity moved one line (as another extractor might read it);
// - the ledger export the two sides read (diff/ledger.ts; 0.3's DD-412): the last one not later than the
//   base of the two commits, the one a data= side was read with, the one ATLAS_LEDGER_REF names, or none;
// - usage errors and a side that gives no bundle (exit code 2).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Core, Diagnostic, Edge, Entity, SourceRef } from '../../shared/model.ts';
import { diffBundles, differs, formatDiff, maskNumbers, naturalCompare, type BundleDiff } from '../../diff/compare.ts';
import { ledgerPin } from '../../diff/ledger.ts';
import { diff, parseDiffArgs, parseSide, UsageError } from '../../diff/main.ts';
import { METADATA, pointerPage, tracking } from '../ledger/fixture-read.ts';
import { branchFiles, chain, commitBranch } from '../lib/ledger-branch.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const A = 'a'.repeat(40), B = 'b'.repeat(40), PIN = 'c'.repeat(40);
const src = (sha: string, path: string, line?: number): SourceRef => ({ repo: 'casxi-build', path, sha, ...(line !== undefined ? { line } : {}) });
const doc = (id: string, sha: string, line: number, extra: Record<string, unknown> = {}) =>
  ({ id, kind: 'doc', title: id, src: src(sha, id, line), ...extra }) as unknown as Entity;
const core = (head: string, entities: Entity[], edges: Edge[] = [], diagnostics: Diagnostic[] = []): Core => ({
  schema: 1, generatedAt: '2026-12-08T00:00:00-08:00',
  repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head, ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }],
  entities, edges, diagnostics,
});

describe('the comparison of two bundles', () => {
  const from = core(A, [
    doc('docs/same.md', A, 1),
    doc('docs/moved.md', A, 3, { headings: [{ depth: 1, text: 'x', anchor: 'x', line: 3 }] }),
    doc('docs/changed.md', A, 1, { title: 'old', tags: ['a', 'b'] }),
    doc('docs/pinned.md', A, 1, { artifact: src(PIN, 'docs/x.md', 2) }),
    doc('docs/gone.md', A, 1),
  ], [
    { from: 'T1', to: 'T2', kind: 'depends', structured: true, src: src(A, 'plans/p.md', 10) },
    { from: 'T1', to: 'T3', kind: 'depends', structured: true, label: 'one', src: src(A, 'plans/p.md', 10) },
  ], [
    { level: 'warning', code: 'w-count', message: 'the record has 9000 bytes', src: src(A, 'r.md', 1) },
    { level: 'warning', code: 'w-text', message: 'first wording', src: src(A, 'r.md', 1) },
    { level: 'info', code: 'i-moved', message: 'same', src: src(A, 'r.md', 4) },
  ]);
  const to = core(B, [
    doc('docs/same.md', B, 1),
    doc('docs/moved.md', B, 5, { headings: [{ depth: 1, text: 'x', anchor: 'x', line: 5 }] }),
    doc('docs/changed.md', B, 1, { title: 'new', tags: ['b', 'c'] }),
    doc('docs/pinned.md', B, 1, { artifact: src(B, 'docs/x.md', 2) }),
    doc('docs/new.md', B, 1),
  ], [
    { from: 'T1', to: 'T2', kind: 'depends', structured: true, src: src(B, 'plans/p.md', 12) },
    { from: 'T1', to: 'T3', kind: 'depends', structured: true, label: 'two', src: src(B, 'plans/p.md', 12) },
    { from: 'T1', to: 'T3', kind: 'depends', structured: false, src: src(B, 'plans/p.md', 30) },
  ], [
    { level: 'warning', code: 'w-count', message: 'the record has 9100 bytes', src: src(B, 'r.md', 1) },
    { level: 'warning', code: 'w-text', message: 'second wording', src: src(B, 'r.md', 1) },
    { level: 'info', code: 'i-moved', message: 'same', src: src(B, 'r.md', 6) },
  ]);
  const d: BundleDiff = diffBundles({ label: 'rev=a', core: from }, { label: 'rev=b', core: to });

  it('keys entities by id; the head commit of each side is no change, a pinned commit is; positions only move an item', () => {
    expect(d.entities.added.map(x => x.key)).toEqual(['docs/new.md']);
    expect(d.entities.removed.map(x => x.key)).toEqual(['docs/gone.md']);
    expect(d.entities.changed.map(c => [c.key, c.fields])).toEqual([['docs/changed.md', ['tags', 'title']], ['docs/pinned.md', ['artifact']]]);
    expect(d.entities.moved.map(c => [c.key, c.from.src?.line, c.to.src?.line])).toEqual([['docs/moved.md', 3, 5]]);
    expect([d.entities.from, d.entities.to]).toEqual([5, 5]);
  });

  it('pairs edges of one kind and ends: equal content moves, other content changes, the rest is added', () => {
    expect(d.edges.moved.map(c => c.key)).toEqual(['depends T1 → T2']);
    expect(d.edges.changed.map(c => [c.key, c.fields])).toEqual([['depends T1 → T3', ['label']]]);
    expect(d.edges.added.map(x => [x.key, x.src?.line])).toEqual([['depends T1 → T3', 30]]);
    expect(d.edges.removed).toEqual([]);
  });

  it('keys diagnostics by their message with numbers masked: other numbers change one, other words add and remove', () => {
    expect(d.diagnostics.changed.map(c => [c.key, c.fields])).toEqual([['warning w-count casxi-build:r.md the record has # bytes', ['message']]]);
    expect(d.diagnostics.added.map(x => (x.value as Diagnostic).message)).toEqual(['second wording']);
    expect(d.diagnostics.removed.map(x => (x.value as Diagnostic).message)).toEqual(['first wording']);
    expect(d.diagnostics.moved.map(c => c.key)).toEqual(['info i-moved casxi-build:r.md same']);
    expect(maskNumbers('changed by 1a2b3c4 at line 12 of deadbeef')).toBe('changed by # at line # of deadbeef');
  });

  it('writes each item with its source (repository, path, line and commit) and the changed fields', () => {
    const t = formatDiff(d);
    expect(t).toContain('  + doc docs/new.md  casxi-build docs/new.md:1 @bbbbbbb');
    expect(t).toContain('  - doc docs/gone.md  casxi-build docs/gone.md:1 @aaaaaaa');
    expect(t).toContain('  ~ doc docs/changed.md  casxi-build docs/changed.md:1 @aaaaaaa → casxi-build docs/changed.md:1 @bbbbbbb\n      tags: + "c"\n      tags: - "a"\n      title: "old" → "new"');
    expect(t).toContain('      artifact: only positions or commits differ');
    expect(t).toContain('  + warning w-text  casxi-build r.md:1 @bbbbbbb\n      second wording');
    // A moved diagnostic is listed; moved entities and edges, read from other heads, only with --moved.
    expect(t).toContain('moved diagnostics (1)\n  > info i-moved  casxi-build r.md:4 @aaaaaaa → casxi-build r.md:6 @bbbbbbb\n      same');
    expect(t).not.toContain('\nmoved entities');
    expect(t).toContain('2 items only moved (lines); --moved lists them');
    expect(formatDiff(d, { moved: true })).toContain('  > doc docs/moved.md  casxi-build docs/moved.md:3 @aaaaaaa → casxi-build docs/moved.md:5 @bbbbbbb');
    expect(differs(d)).toBe(true);
    const same = diffBundles({ label: 'x', core: from }, { label: 'y', core: from });
    expect(differs(same)).toBe(false);
    expect(formatDiff(same)).toMatch(/\nno differences\n$/);
    expect([d.sameInput, same.sameInput]).toEqual([false, true]);
  });

  // The review's counterexample cx1: a problem fixed at one line and new at another of one file.
  it('lists a diagnostic fixed at one line and found at another, between two commits', () => {
    const ws = (sha: string, line: number) => ({ level: 'error', code: 'doc-trailing-whitespace', message: 'trailing whitespace', src: src(sha, 'docs/ws.md', line) }) as Diagnostic;
    const x = diffBundles({ label: 'rev=a', core: core(A, [], [], [ws(A, 3)]) }, { label: 'rev=b', core: core(B, [], [], [ws(B, 5)]) });
    expect(x.diagnostics.moved.map(c => [c.from.src?.line, c.to.src?.line])).toEqual([[3, 5]]);
    expect(differs(x)).toBe(false);
    expect(formatDiff(x)).toContain('moved diagnostics (1)\n  > error doc-trailing-whitespace  casxi-build docs/ws.md:3 @aaaaaaa → casxi-build docs/ws.md:5 @bbbbbbb\n      trailing whitespace\n\nno differences but positions (1 moved)\n');
    expect(x.sameInput).toBe(false);
  });

  // The review's counterexample cx2: one koine read by two extractors, the second reading another line.
  it('counts an item that moved as a difference when both bundles read the same input, and lists it', () => {
    const one = core(A, [doc('docs/a.md', A, 1)], [], [{ level: 'error', code: 'doc-trailing-whitespace', message: 'trailing whitespace', src: src(A, 'docs/ws.md', 5) }]);
    const other = core(A, [doc('docs/a.md', A, 2)], [], [{ level: 'error', code: 'doc-trailing-whitespace', message: 'trailing whitespace', src: src(A, 'docs/ws.md', 6) }]);
    const x = diffBundles({ label: 'rev=a', core: one }, { label: 'rev=a (extractor of x)', core: other });
    expect(differs(x)).toBe(true);
    const t = formatDiff(x);
    expect(t).toContain('moved entities (1)\n  > doc docs/a.md  casxi-build docs/a.md:1 @aaaaaaa → casxi-build docs/a.md:2 @aaaaaaa');
    expect(t).toContain('moved diagnostics (1)\n  > error doc-trailing-whitespace  casxi-build docs/ws.md:5 @aaaaaaa → casxi-build docs/ws.md:6 @aaaaaaa');
    expect(t).toMatch(/\nthe same input on both sides: the 2 moved items are differences\n$/);
    // Read from a working tree on one side only, the input is not the same: the moved entity is no difference.
    const tree = { ...other, repos: other.repos.map(r => ({ ...r, ref: 'worktree' })) };
    const y = diffBundles({ label: 'rev=a', core: one }, { label: 'worktree=x', core: tree });
    expect(differs(y)).toBe(false);
    expect([x.sameInput, y.sameInput]).toEqual([true, false]);
  });

  it('orders keys with their numbers as numbers', () => {
    expect(['ADR-0066#10', 'ADR-0066#2', 'ADR-0066', 'ADR-0066#1'].sort(naturalCompare)).toEqual(['ADR-0066', 'ADR-0066#1', 'ADR-0066#2', 'ADR-0066#10']);
  });
});

describe('the command line', () => {
  it('needs --from and --to once each, a known side, and --work for a side it extracts', () => {
    const bad = (argv: string[], why: RegExp) => expect(() => parseDiffArgs(argv)).toThrow(why);
    bad(['--to', 'data=x'], /--from is missing/);
    bad(['--from', 'data=x', '--from', 'data=y', '--to', 'data=x'], /--from is given more than once/);
    bad(['--from', 'tree=x', '--to', 'data=x'], /unknown side tree/);
    bad(['--from', 'rev=', '--to', 'data=x'], /expected data=<dir>/);
    bad(['--from', 'rev=main', '--to', 'data=x'], /--work is missing/);
    expect(() => parseDiffArgs(['--from', 'data=x', '--to', 'data=y', '--x'])).toThrow(UsageError);
    bad(['--from', 'data=x', '--from-atlas', 'a', '--to', 'data=x'], /--from-atlas: the side data= is not extracted/);
    expect(parseDiffArgs(['--from', 'data=x', '--to', 'worktree=..', '--work', 'w', '--json']).to).toMatchObject({ kind: 'worktree', label: 'worktree=..' });
  });
});

describe('the command on an invented repository', () => {
  const tmp = tempDir('diff');
  const root = join(tmp.dir, 'repos'), build = join(root, 'casxi-build'), wt = join(tmp.dir, 'wt');
  const env = { ...process.env, CASXI_REPOS: root, ATLAS_CACHE: 'off' };
  const PAGE = 'progress/projects/koine-0.1.md';
  /** A koine status page: an optional line before the tables, the task row and the 已决定 table of OD-D<n> for `ods`. */
  const page = (state: string, ods: number[], intro = '') => [
    '# koine 0.1 阶段状态', '', ...(intro ? [intro, ''] : []), '## 任务', '',
    '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', `| koine/0.1/A00/T00 | ${state} | NOT RUN | — |`, '',
    '## 待负责人决定', '', '### 已决定', '',
    '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', ...ods.map(n => `| OD-D${n} | 2026-11-01 | decision ${n} | — |`), '',
  ].join('\n');
  let first = '', second = '';
  beforeAll(() => {
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    first = commitFiles(build, {
      'README.md': '# koine\n', 'docs/governance/metadata.md': SPEC_PAGE_TEXT, [PAGE]: page('PLANNED', [10, 11]),
      'docs/two.md': '# two\n',
    }, 'first');
    git(build, 'rm', '--quiet', 'docs/two.md');
    second = commitFiles(build, { [PAGE]: page('IN PROGRESS', [10, 12], 'A line that moves the tables down.'), 'docs/three.md': '# three\n' }, 'second');
    git(build, 'worktree', 'add', '--quiet', '--detach', wt, second);
    // Uncommitted: OD-D13 added in the working tree.
    writeFileSync(join(wt, PAGE), page('IN PROGRESS', [10, 12, 13], 'A line that moves the tables down.'));
  });
  afterAll(() => tmp.remove());

  it('compares two commits it extracts: entities, edges and diagnostics with their sources, exit code 1', async () => {
    const work = join(tmp.dir, 'two-commits');
    const r = await diff(['--from', `rev=${first}`, '--to', `rev=${second}`, '--work', work], env);
    expect(r.stderr).toContain(`from: rev=${first} extracted into ${join(work, 'from', 'data')} (exit `);
    expect(r.code).toBe(1);
    const s7 = second.slice(0, 7), f7 = first.slice(0, 7);
    expect(r.stdout).toContain(`from  rev=${first}  (casxi-build ${first} ${f7})`);
    expect(r.stdout).toContain(`  + doc docs/three.md  casxi-build docs/three.md @${s7}`);
    expect(r.stdout).toContain(`  - doc docs/two.md  casxi-build docs/two.md @${f7}`);
    expect(r.stdout).toContain(`  + owner-decision OD-D12  casxi-build ${PAGE}:18 @${s7}`);
    expect(r.stdout).toContain(`  - owner-decision OD-D11  casxi-build ${PAGE}:16 @${f7}`);
    expect(r.stdout).toContain(`  + commit casxi-build@${s7}  (no source)`);
    expect(r.stdout).toContain(`  ~ doc ${PAGE}  casxi-build ${PAGE} @${f7} → casxi-build ${PAGE} @${s7}\n      bytes: 354 → 394\n`);
    // The task row changed state: no task entity without a plan, a diagnostic of the timeline's event.
    expect(r.stdout).toContain('  + warning join-dangling-ref  (no source)\n      event.task-status: 1 ids of archived namespaces');
    // OD-D10 is the same row two lines lower: moved, not changed.
    const json = await diff(['--from', `data=${join(work, 'from', 'data')}`, '--to', `data=${join(work, 'to', 'data')}`, '--json'], env);
    expect(json.code).toBe(1);
    const d = JSON.parse(json.stdout) as BundleDiff;
    expect(d.entities.moved.map(c => [c.key, c.from.src?.line, c.to.src?.line])).toEqual([['OD-D10', 15, 17]]);
    expect(d.entities.changed.map(c => c.key)).toEqual([PAGE]);
    expect(existsSync(join(work, 'from.log')) && existsSync(join(work, 'to.log'))).toBe(true);
    // The review's counterexample cx2 on this bundle: the second commit read again by an extractor
    // that puts OD-D10 one line lower (its core.json so changed) is the same input: exit code 1.
    const shifted = join(tmp.dir, 'shifted');
    mkdirSync(shifted, { recursive: true });
    const read = JSON.parse(readFileSync(join(work, 'to', 'data', 'core.json'), 'utf8')) as Core;
    const lower = read.entities.map(e => (e.id === 'OD-D10' ? { ...e, src: { ...e.src!, line: e.src!.line! + 1 } } : e));
    writeFileSync(join(shifted, 'core.json'), JSON.stringify({ ...read, entities: lower }));
    const again = await diff(['--from', `data=${join(work, 'to', 'data')}`, '--to', `data=${shifted}`], env);
    expect(again.code).toBe(1);
    expect(again.stdout).toContain(`moved entities (1)\n  > owner-decision OD-D10  casxi-build ${PAGE}:17 @${s7} → casxi-build ${PAGE}:18 @${s7}`);
    expect(again.stdout.trimEnd().split('\n').at(-1)).toBe('the same input on both sides: the 1 moved items are differences');
    expect(d.sameInput).toBe(false);
  });

  it('compares a commit with a working tree: only the uncommitted change differs', async () => {
    const work = join(tmp.dir, 'worktree');
    const r = await diff(['--from', `rev=${second}`, '--to', `worktree=${wt}`, '--work', work, '--json'], env);
    expect(r.code).toBe(1);
    const d = JSON.parse(r.stdout) as BundleDiff;
    expect(d.to.repos.find(x => x.key === 'casxi-build')).toMatchObject({ ref: 'worktree', head: second });
    expect(d.entities.added.map(x => [x.key, x.src?.path, x.src?.sha])).toEqual([['OD-D13', PAGE, second]]);
    expect(d.entities.removed).toEqual([]);
    // Read again from the bundles the run left: the same, and a bundle against itself has no difference.
    const again = await diff(['--from', `data=${join(work, 'from', 'data')}`, '--to', `data=${join(work, 'to', 'data')}`, '--json'], env);
    expect(JSON.parse(again.stdout)).toEqual({ ...d, from: { ...d.from, label: `data=${join(work, 'from', 'data')}` }, to: { ...d.to, label: `data=${join(work, 'to', 'data')}` } });
    const self = await diff(['--from', `data=${join(work, 'to', 'data')}`, '--to', `data=${join(work, 'to', 'data')}`], env);
    expect([self.code, self.stdout.trimEnd().split('\n').at(-1)]).toEqual([0, 'no differences']);
  });

  it('extracts a side with the extractor of the atlas/ directory --from-atlas names; one commit read twice has no difference', async () => {
    const work = join(tmp.dir, 'same');
    const r = await diff(['--from', `rev=${second}`, '--from-atlas', ATLAS, '--to', `rev=${second}`, '--work', work], env);
    // Exit 1: the invented repository has error diagnostics; the bundle is written and compared all the same.
    expect(r.stderr.split('\n')[0]).toBe(`ledger: not pinned, each side extracted reads the tip of the branch: ${build} has no ledger branch`);
    expect(r.stderr.split('\n')[1]).toBe(`from: rev=${second} extracted by the extractor of ${ATLAS.replace(/\/$/, '')} into ${join(work, 'from', 'data')} (exit 1; log ${join(work, 'from.log')})`);
    expect(r.stdout.split('\n')[0]).toBe(`from  rev=${second} (extractor of ${ATLAS.replace(/\/$/, '')})  (casxi-build ${second} ${second.slice(0, 7)})`);
    expect([r.code, r.stdout.trimEnd().split('\n').at(-1)]).toEqual([0, 'no differences']);
  });

  it('ends with exit code 2 on a usage error, a work directory in use, or a side without a bundle', async () => {
    expect((await diff(['--from', `rev=${first}`], env)).code).toBe(2);
    const used = join(tmp.dir, 'used');
    mkdirSync(used, { recursive: true });
    writeFileSync(join(used, 'x'), '');
    const inUse = await diff(['--from', `rev=${first}`, '--to', `rev=${second}`, '--work', used], env);
    expect([inUse.code, inUse.stderr.split('\n')[0]]).toEqual([2, `--work ${used}: not a new or empty directory`]);
    const empty = join(tmp.dir, 'no-bundle');
    mkdirSync(empty, { recursive: true });
    const none = await diff(['--from', `data=${empty}`, '--to', `data=${empty}`], env);
    expect([none.code, none.stderr]).toEqual([2, `no bundle in ${empty}: core.json is missing; run npm run sync\n`]);
    const work = join(tmp.dir, 'bad-rev');
    const bad = await diff(['--from', 'rev=no-such-revision', '--to', `rev=${second}`, '--work', work], env);
    expect(bad.code).toBe(2);
    expect(bad.stderr).toContain(`from: rev=no-such-revision gave no bundle; see ${join(work, 'from.log')}`);
    expect(readFileSync(join(work, 'from.log'), 'utf8')).toContain('repo-ref-missing');
  });
});

describe('the ledger export the two sides read (0.3\'s DD-412)', () => {
  const tmp = tempDir('diff-ledger');
  const root = join(tmp.dir, 'repos'), build = join(root, 'casxi-build'), wt = join(tmp.dir, 'wt');
  const { ATLAS_LEDGER_REF: _given, ...outer } = process.env;
  const env: NodeJS.ProcessEnv = { ...outer, CASXI_REPOS: root, ATLAS_CACHE: 'off' };
  const LIMIT = { timeout: 300_000 };
  const T = 'kosmo/0.1/F00/T00';
  const text = (lines: string[]) => `${lines.join('\n')}\n`;
  const ROWS = ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |'];
  /** An export at `date` whose rendered page of kosmo 0.1 has the task in `state`. */
  const exportAt = (state: string, date: string) => commitBranch(build, branchFiles(chain([]), {
    'snapshot/kosmo-0.1/status.md': text(['# kosmo 0.1 阶段：当前状态（由台账生成，非权威）', '', '## 里程碑', '', ...ROWS, '| kosmo/0.1/F00 | IN PROGRESS | NOT RUN | — |', '',
      '## 任务', '', ...ROWS, `| ${T} | ${state} | NOT RUN | — |`]),
  }), date);
  let root0 = '', base = '', early = '', late = '';
  beforeAll(() => {
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    root0 = commitFiles(build, { 'README.md': '# koine\n' }, 'root', '2026-12-07T07:00:00Z');
    early = exportAt('PLANNED', '2026-12-07T07:30:00Z');
    // main, with kosmo in 台账 ...
    base = commitFiles(build, {
      'docs/governance/metadata.md': METADATA, 'docs/governance/tracking.md': tracking({ kosmo: ['0.1', '台账'] }),
      'progress/projects/kosmo-0.1.md': pointerPage('kosmo', '0.1'),
      'plans/kosmo.md': text(['# kosmo 交付计划', '', '## 版本', '', '| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
        '| 0.1 | 一 | 二 | — | [0.1 阶段计划](kosmo-0.1.md)、[0.1 阶段状态](../progress/projects/kosmo-0.1.md) |']),
      'plans/kosmo-0.1.md': text(['# kosmo 0.1 阶段里程碑', '', '## 功能里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| kosmo/0.1/F00 | 基座 | 全部 COMPLETE |', '',
        '## 功能任务', '', '### kosmo/0.1/F00 基座', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', `| ${T} | 基座 | — | D1：写。 | — | S；1 PR |`, '',
        '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', `| 1 | \`${T}\` | 一 |`]),
    }, 'base', '2026-12-07T08:00:00Z');
    // ... then the export records that the task began, and after it the branch adds a document.
    late = exportAt('IN PROGRESS', '2026-12-07T08:30:00Z');
    git(build, 'worktree', 'add', '--quiet', '--detach', wt, base);
    commitFiles(wt, { 'docs/new.md': '# new\n' }, 'the branch', '2026-12-07T09:00:00Z');
  });
  afterAll(() => tmp.remove());
  const coreOf = (work: string, side: 'from' | 'to') => JSON.parse(readFileSync(join(work, side, 'data', 'core.json'), 'utf8')) as Core;
  const first = (stderr: string) => stderr.split('\n')[0];
  const at = (commit: string) => `${commit.slice(0, 8)} (${git(build, 'show', '-s', '--format=%cI', commit).trim()})`;
  /** The task's status history in the bundle of a side. */
  const history = (work: string, side: 'from' | 'to') => {
    const task = coreOf(work, side).entities.find(e => e.id === T);
    return task?.kind === 'task' ? task.statusHistory : undefined;
  };

  it('compares a branch with its base on the last export before the base: what the ledger changed since is no difference', LIMIT, async () => {
    const work = join(tmp.dir, 'branch');
    const r = await diff(['--from', `rev=${base}`, '--to', `worktree=${wt}`, '--work', work, '--json'], env);
    const d = JSON.parse(r.stdout) as BundleDiff;
    expect(first(r.stderr)).toBe(`ledger: ${early} on both sides, the last export of ledger not later than the base ${at(base)}`);
    expect([coreOf(work, 'from').ledger?.sha, coreOf(work, 'to').ledger?.sha]).toEqual([early, early]);
    expect(d.entities.added.map(x => x.key)).toContain('docs/new.md');
    expect(d.entities.changed.map(x => x.key)).not.toContain(T);
    expect(history(work, 'from')).toBeDefined();
    expect(history(work, 'to')).toEqual(history(work, 'from'));
  });

  it('keeps the export ATLAS_LEDGER_REF names; a data= side gives the one it was read with, or else its other side\'s base', LIMIT, async () => {
    const given = join(tmp.dir, 'given');
    const r = await diff(['--from', `rev=${base}`, '--to', `worktree=${wt}`, '--work', given], { ...env, ATLAS_LEDGER_REF: late });
    expect(first(r.stderr)).toBe(`ledger: ${late} on each side extracted, as ATLAS_LEDGER_REF gives it`);
    expect([coreOf(given, 'from').ledger?.sha, coreOf(given, 'to').ledger?.sha]).toEqual([late, late]);
    // Read at the tip, as both sides were before, the branch's commit carries the task's IN PROGRESS.
    expect(history(given, 'to')).not.toEqual(history(given, 'from'));
    // The bundle read at the later export, against the worktree: the worktree is read there too.
    const data = join(given, 'from', 'data'), work = join(tmp.dir, 'data-side');
    const s = await diff(['--from', `data=${data}`, '--to', `worktree=${wt}`, '--work', work], env);
    expect(first(s.stderr)).toBe(`ledger: ${late} on the side extracted, the export data=${data} was read with`);
    expect(coreOf(work, 'to').ledger?.sha).toBe(late);
    // Two bundles: nothing is read, nothing is said.
    expect((await diff(['--from', `data=${data}`, '--to', `data=${data}`], env)).stderr).toBe('');
    // A bundle that names no export: the base of the other side's commit and main.
    const bare = join(tmp.dir, 'bare');
    mkdirSync(bare);
    writeFileSync(join(bare, 'core.json'), JSON.stringify({ ...coreOf(given, 'from'), ledger: undefined }));
    expect(await ledgerPin(parseSide('from', `data=${bare}`), parseSide('to', `worktree=${wt}`), env)).toMatchObject({ sha: early });
  });

  it('gives nothing, and says why, without an export not later than the base or without a base', async () => {
    const pin = (from: string, to: string) => ledgerPin(parseSide('from', from), parseSide('to', to), env);
    expect(await pin(`rev=${root0}`, `worktree=${wt}`)).toEqual({ line: `ledger: not pinned, each side extracted reads the tip of the branch: every export of ledger is later than the base ${at(root0)}` });
    expect(await pin(`rev=${early}`, `rev=${base}`)).toEqual({ line: `ledger: not pinned, each side extracted reads the tip of the branch: ${early.slice(0, 8)} and ${base.slice(0, 8)} have no merge base` });
    expect((await pin('rev=no-such-revision', `rev=${base}`))?.sha).toBeUndefined();
    // On main after the later export the later one is read.
    expect(await pin(`worktree=${wt}`, `worktree=${wt}`)).toMatchObject({ sha: late });
  });
});
