// The gate on a single record (extractor/record-gate.ts, spec-gate.ts; ADR-0083; koine/0.3/A03/T00 batch 2): in its draft
// stage (shared/single.ts draftStage) the start side only, past it the close side's required keys and the comparison
// with the commit `frozen` names (inventory no 34), whose section 冻结, start-side keys and frozen data files it holds
// (no 33, `spec-record-frozen`, one case of each class, and a `frozen` outside the history or naming no commit). The
// rules are koine's own docs/governance/metadata.md (its kind table has single); the mechanism runs on an invented
// repository whose draft branch merges into main with a merge commit, as decision 7 has it.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { recordProblems, singleEarlyProblems, type FrozenCommit } from '../../extractor/record-gate.ts';
import { SINGLE_FROM } from '../../shared/single.ts';
import { rulesFromTexts, specGate, type GateRules } from '../../extractor/spec-gate.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const FIX = fileURLToPath(new URL('../fixtures/spec-gate/', import.meta.url));
const PAGE = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
const DOCS = readFileSync(join(FIX, 'documents.md'), 'utf8');
const README = ['# 进度总览', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |',
  '| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |', ''].join('\n');
const T = 'koine/0.3/A03/T09';
const ENTITIES = [{ kind: 'task', id: T, work: 'IN PROGRESS', project: 'koine', src: { repo: 'casxi-build', path: 'plans/koine-0.3.md', sha: '0'.repeat(40), line: 1 }, budget: { raw: 'S，1 PR' } }] as unknown as Entity[];
const FROM = '2026-12-07';
const PATH = 'progress/history/koine/2026-12-20-a03-t09-single.md';
const DATA = 'progress/data/koine-0.3/a03-t09-items.tsv';
/** The frozen data file and its SHA-256, as artifact_sha256 declares it. */
const ITEMS = 'id\nx\n';
const SUM = createHash('sha256').update(ITEMS).digest('hex');
const REVIEWS = `reviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'b'.repeat(64)}}]`;
const rules = (): GateRules => rulesFromTexts({ spec: PAGE, documents: DOCS, readme: README }, ENTITIES, parseCtx('0'.repeat(40)))!;
const show = (ps: { code: string; line: number; message: string }[]) => ps.map(p => `${p.line} ${p.code} ${p.message}`);
const WHY = '(ADR-0083 decision 3: from frozen on, the section 冻结, the start side\'s keys and the frozen data files are not changed; a value to correct is written in the second section)';

const START = ['kind: single', 'date: 2026-12-20', `task: ${T}`, 'baseline: [koine@abcdef12]', 'denominators: {D2: 4}', `artifacts: [${DATA}]`, `artifact_sha256: {${DATA}: ${SUM}}`];
const FROZEN = ['## 冻结', '', '- Task ID / 日期与时区：koine/0.3/A03/T09，2026-12-20', '', '### 冻结判据', '', 'D1：甲。', ''];
/** The record in its draft stage: the start side and 冻结. */
const draft = (start = START, frozen = FROZEN) => ['---', ...start, '---', '', `# 单份记录：${T}`, '', ...frozen].join('\n');
/** The record completed against `ref`: the close side added, the criteria line and the second section. */
const complete = (ref: string, start = START, frozen = FROZEN) => ['---', ...start, `frozen: ${ref}`, 'batch: 1', 'criteria_checked: [D1, D2]', 'closes: true', 'result: PASS', 'budget_used: 1', REVIEWS, '---', '',
  '本批勾选：D1、D2', '', `# 单份记录：${T}`, '', ...frozen, '## 本批的改动', '', '- 日期：2026-12-22。', ''].join('\n');

describe('the two stages (inventory no 34)', () => {
  const r = rules();
  const judge = (text: string, frozenAt?: RecordInputFrozen) => recordProblems({ path: PATH, text, read: async p => (p === DATA ? ITEMS : undefined), ...(frozenAt ? { frozenAt } : {}) }, FROM, r).then(show);

  it('the draft stage: the start side only, no close-side key, review or comparison judged', async () => {
    expect(r.records!.requiredFrom.get('single')).toEqual(['budget_used', 'result']);
    expect(await judge(draft(), async () => { throw new Error('not compared in the draft stage'); })).toEqual([]);
  });

  it('the reviewable stage: the keys required from the effective day and reviews; frozen compared', async () => {
    const bare = draft().replace('---\n\n# 单份记录', 'frozen: koine@abcdef12\nbatch: 1\ncriteria_checked: [D1]\ncloses: true\n---\n\n# 单份记录');
    expect(await judge(bare)).toEqual([
      '1 spec-record-required a single record from 2026-12-07 on has no budget_used (ADR-0081, required from the effective day)',
      '1 spec-record-required a single record from 2026-12-07 on has no result (ADR-0081, required from the effective day)',
      '1 spec-record-required a single record from 2026-12-07 on has no reviews (OD-D257 question 3, ADR-0083: batch, close and single records always)',
    ]);
    let asked = '';
    expect(await judge(complete('koine@abcdef12'), async ref => { asked = ref; return undefined; })).toEqual([`9 spec-record-frozen frozen koine@abcdef12 names no commit of the repository read`]);
    expect(asked).toBe('abcdef12');
  });
});

type RecordInputFrozen = (ref: string) => Promise<FrozenCommit | undefined>;

describe('the comparison with frozen (inventory no 33)', () => {
  const r = rules();
  const REF = 'koine@0123abcd';
  /** The commit `frozen` names: the draft record and the data file as given, in the history unless said. */
  const at = (files: Record<string, string>, inHistory = true): RecordInputFrozen => async () => ({ commit: '0123abcd'.padEnd(40, '0'), inHistory, read: async p => files[p] });
  const judge = (text: string, frozenAt: RecordInputFrozen, now: Record<string, string> = { [DATA]: ITEMS }) =>
    recordProblems({ path: PATH, text, read: async p => now[p], frozenAt }, FROM, r).then(show);
  const frozen = at({ [PATH]: draft(), [DATA]: ITEMS });

  it('passes a record whose section 冻结, start-side keys and frozen data files are as at frozen', async () => {
    expect(await judge(complete(REF), frozen)).toEqual([]);
  });

  it('the section 冻结 changed', async () => {
    const changed = FROZEN.map(l => l.replace('D1：甲。', 'D1：乙。'));
    expect(await judge(complete(REF, START, changed), frozen)).toEqual([`22 spec-record-frozen the section 冻结 differs from frozen ${REF}'s ${WHY}`]);
  });

  it('a start-side key changed, added or dropped', async () => {
    const baseline = START.map(l => l.replace('koine@abcdef12', 'koine@fedcba98'));
    expect(await judge(complete(REF, baseline), frozen)).toEqual([`5 spec-record-frozen baseline differs from frozen ${REF}'s ${WHY}`]);
    expect(await judge(complete(REF, [...START, 'context: [plans/koine.md]']), frozen)).toEqual([`9 spec-record-frozen context differs from frozen ${REF}'s ${WHY}`]);
    expect(await judge(complete(REF, START.filter(l => !l.startsWith('denominators'))), frozen)).toEqual([`8 spec-record-frozen denominators differs from frozen ${REF}'s ${WHY}`]);
  });

  it('a frozen data file changed, or its SHA-256 declared otherwise', async () => {
    // The file changed: the declaration (D3) no longer holds either.
    const y = createHash('sha256').update('id\ny\n').digest('hex');
    expect(await judge(complete(REF), frozen, { [DATA]: 'id\ny\n' })).toEqual([
      `8 spec-record-frozen ${DATA}, a data file frozen at ${REF}, differs there from the commit read ${WHY}`,
      `8 spec-record-declaration artifact_sha256: ${DATA}: declares SHA-256 ${SUM.slice(0, 12)}…, the file's is ${y.slice(0, 12)}…`,
    ]);
    // Declared again with the new file's SHA-256: the declaration holds, the frozen one does not.
    const redeclared = START.map(l => l.replace(`${DATA}: ${SUM}`, `${DATA}: ${y}`));
    expect(await judge(complete(REF, redeclared), frozen, { [DATA]: 'id\ny\n' })).toEqual([
      `8 spec-record-frozen artifact_sha256: ${DATA} is a data file frozen with ${SUM.slice(0, 12)}… at ${REF}; the head gives ${y.slice(0, 12)}… ${WHY}`,
      `8 spec-record-frozen ${DATA}, a data file frozen at ${REF}, differs there from the commit read ${WHY}`,
    ]);
  });

  it('frozen outside the history of the commit read, naming no commit, or a commit without the record', async () => {
    expect(await judge(complete(REF), at({ [PATH]: draft(), [DATA]: ITEMS }, false))).toEqual([
      `9 spec-record-frozen frozen ${REF} is not in the history of the commit read: the draft pull request is merged with a merge commit, not squashed, so that frozen is on main (ADR-0083 decision 7)`,
    ]);
    expect(await judge(complete(REF), async () => undefined)).toEqual([`9 spec-record-frozen frozen ${REF} names no commit of the repository read`]);
    expect(await judge(complete(REF), at({}))).toEqual([`9 spec-record-frozen ${PATH} is not at frozen ${REF}: frozen names the commit of the draft pull request that holds the section 冻结`]);
  });
});

describe('the mechanism, on an invented repository', () => {
  const tmp = tempDir('single-gate');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const cacheBefore = process.env.ATLAS_CACHE;
  const commits: Record<string, string> = {};
  /** Merge `branch` into the branch checked out with a merge commit dated after FROM, so that the gate judges it. */
  const merge = (branch: string, message: string) => {
    const at = '2026-12-22T10:00:00Z';
    execFileSync('git', ['merge', '-q', '--no-ff', '-m', message, branch], { cwd: build, env: { ...GIT_ENV, GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at }, encoding: 'utf8' });
    return git(build, 'rev-parse', 'HEAD').trim();
  };
  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    const dataReadme = ['# 数据', '', '| 文件 | 内容 | 列 | 维护 |', '| --- | --- | --- | --- |', '| [a03-t09-items.tsv](a03-t09-items.tsv) | x | `id` | y |', ''].join('\n');
    commitFiles(build, { 'docs/governance/metadata.md': PAGE, 'docs/governance/documents.md': DOCS, 'progress/README.md': README, 'progress/data/koine-0.3/README.md': dataReadme }, 'root', '2026-12-20T08:00:00Z');
    // The draft pull request: its frozen commit, then its completion on the same branch, merged with a merge commit.
    git(build, 'checkout', '-q', '-b', 'draft');
    commits.frozen = commitFiles(build, { [PATH]: draft(), [DATA]: ITEMS }, 'single: frozen', '2026-12-20T09:00:00Z');
    const ref = `koine@${commits.frozen.slice(0, 12)}`;
    commitFiles(build, { [PATH]: complete(ref) }, 'single: completed', '2026-12-22T09:00:00Z');
    git(build, 'checkout', '-q', 'main');
    commits.merged = merge('draft', 'merge the single record');
    // A later commit on main that changes 冻结.
    commits.changed = commitFiles(build, { [PATH]: complete(ref, START, FROZEN.map(l => l.replace('D1：甲。', 'D1：乙。'))) }, 'single: 冻结 changed', '2026-12-23T09:00:00Z');
    // A squash of the draft pull request onto the root: the frozen commit is not in its history.
    git(build, 'checkout', '-q', '-b', 'squashed', 'main~2');
    commits.squashed = commitFiles(build, { [PATH]: complete(ref), [DATA]: ITEMS }, 'single: squashed', '2026-12-22T09:00:00Z');
    // The control: the same merge, its branch having changed 冻结 after frozen.
    git(build, 'checkout', '-q', '-b', 'draft-changed', 'draft');
    commitFiles(build, { [PATH]: complete(ref, START, FROZEN.map(l => l.replace('D1：甲。', 'D1：乙。'))) }, 'single: 冻结 changed on the branch', '2026-12-22T09:30:00Z');
    git(build, 'checkout', '-q', '-b', 'merged-changed', 'main~2');
    commits.mergedChanged = merge('draft-changed', 'merge the changed single record');
    git(build, 'checkout', '-q', 'main');
  });
  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });
  const gate = async (rev: string, code = 'spec-record-frozen', singleFrom?: string) => {
    const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root }, revs: { 'casxi-build': rev } });
    try {
      return (await specGate(opened.ctx!, ENTITIES, { from: FROM, ...(singleFrom ? { singleFrom } : {}) })).filter(d => d.code === code).map(d => `${d.src?.line} ${d.message.replace(`${PATH}: `, '')}`);
    } finally {
      opened.close();
    }
  };

  it('S05\'s effective day (inventory no 37): the record dated 2026-12-20 is judged against it, in either stage', async () => {
    // The frozen commit (the draft stage) and the later commit that changes 冻结 (completed), both committed after FROM.
    const early = '1 a single record is written from S05\'s effective day on, 2026-12-21 (ADR-0083 decision 20; SINGLE_FROM): this one is dated 2026-12-20; a task started before that day writes a start and a close record (metadata.md 单份记录)';
    expect(await gate(commits.frozen, 'spec-record-single-early', '2026-12-21')).toEqual([early]);
    expect(await gate(commits.changed, 'spec-record-single-early', '2026-12-21')).toEqual([early]);
    expect(await gate(commits.changed, 'spec-record-single-early', '2026-12-20')).toEqual([]);
  });

  it('reads frozen in the repository: merged with a merge commit it passes; 冻结 changed (on the branch or after the merge) or the pull request squashed, it fails', async () => {
    const ref = `koine@${commits.frozen.slice(0, 12)}`;
    expect(await gate(commits.merged)).toEqual([]);
    expect(await gate(commits.mergedChanged)).toEqual([`22 the section 冻结 differs from frozen ${ref}'s ${WHY}`]);
    expect(await gate(commits.changed)).toEqual([`22 the section 冻结 differs from frozen ${ref}'s ${WHY}`]);
    expect(await gate(commits.squashed)).toEqual([`9 frozen ${ref} is not in the history of the commit read: the draft pull request is merged with a merge commit, not squashed, so that frozen is on main (ADR-0083 decision 7)`]);
  });
});

describe('S05\'s effective day (koine/0.3/A03/T00 inventory no 37, spec-record-single-early)', () => {
  it('a single record dated before it, by its kind or its path, in either stage; from the day on none; another kind on another path none; SINGLE_FROM is a day after batch 2\'s merge', () => {
    const message = (from: string) => `a single record is written from S05's effective day on, ${from} (ADR-0083 decision 20; SINGLE_FROM): this one is dated 2026-12-20; a task started before that day writes a start and a close record (metadata.md 单份记录)`;
    const asStart = draft([...START.map(l => l.replace('kind: single', 'kind: start'))]);
    expect(singleEarlyProblems(PATH, draft(), '2026-12-21')).toEqual([{ code: 'spec-record-single-early', line: 1, message: message('2026-12-21') }]);
    expect(singleEarlyProblems(PATH, complete('koine@abcdef12'), '2026-12-21')).toEqual([{ code: 'spec-record-single-early', line: 1, message: message('2026-12-21') }]);
    // Another kind on a single record's path: the path is what the guards and the reconciler read (koine#1411 review 1 R1-2).
    expect(singleEarlyProblems(PATH, asStart, '2026-12-21')).toEqual([{ code: 'spec-record-single-early', line: 1, message: message('2026-12-21') }]);
    expect(singleEarlyProblems(PATH, draft(), '2026-12-20')).toEqual([]);
    expect(singleEarlyProblems(PATH, asStart, '2026-12-20')).toEqual([]);
    expect(singleEarlyProblems(PATH.replace('-single.md', '-start.md'), asStart, '2026-12-21')).toEqual([]);
    // SINGLE_FROM (inventory no 37): a real day after batch 2's merge day, 2026-12-19.
    const day = new Date(`${SINGLE_FROM}T12:00:00Z`);
    expect([Number.isNaN(day.getTime()) ? 'not a day' : day.toISOString().slice(0, 10), SINGLE_FROM > '2026-12-19']).toEqual([SINGLE_FROM, true]);
  });
});
