// One defect of a status page or of the progress overview, one diagnostic (0.3's DD-220, its status side, DD-223 and
// DD-226; koine/0.3/A02/T01 batch 3). The stage checks (extractor/sources/stages.ts, stage-pages.ts) judge the page of a
// stage that has a plan, on the commit read as current; the reader (extractor/sources/status.ts) said the same again.
// Each row of the table: the code the reader no longer gives, the change that brings the defect about, the code of the
// checks. Where the checks do not judge, the reader still does: a commit read as history, an archived page, a row of
// another project. What is read does not change with what is said of it. Then the one function that tells which tables
// of `## 发现登记` are findings and which are under `### 已处置` (DD-267 (d)): the reader and the checks agreed on
// neither when the heading was not the last of depth 3, or not of depth 3.
//
// The pages are the stage checks' fixture (tests/stages/fixture.ts, koine 0.1) and an overview that links it; read from
// memory, with no ledger effectivity table (no project has switched).

import { describe, expect, it } from 'vitest';
import type { Diagnostic } from '../../shared/model.ts';
import { sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { checkStages } from '../../extractor/sources/stages.ts';
import { extractStatus, type FindingX, type StatusPart } from '../../extractor/sources/status.ts';
import { snapshotColumns } from '../../extractor/timeline.ts';
import { KOINE_FIXTURE_OVERVIEW, KOINE_FIXTURE_PLAN, KOINE_FIXTURE_STATE, KOINE_OVERVIEW, KOINE_PLAN, KOINE_STATE } from '../stages/fixture.ts';
import { ctx, LEDGER_DIGEST } from '../stages/tree.ts';

const README = 'progress/README.md';
const SHA = '0'.repeat(40);
/** The fixture page as a current one: the notes the checks give its milestones, a task row without its queue position, 下一步. */
const STATE = `${KOINE_FIXTURE_STATE.replace(/ (文档模型|CI|回填与归档) \|/g, ' $1；1 个任务 |').replace('队列第 1 位', '—')}
## 下一步

1. \`koine/0.1/A00/T00\`（活动，未开工）：批 1，D1；剩余预算 S，≤1 个 PR，用 0。
`;
const HEADER = '| Project | 工作状态 | 当前权威记录 |';
const ROW = '| casξ · koine | PLANNED | [koine 0.1 状态](projects/koine-0.1.md) |';
const OVERVIEW = `# 进度总览\n\n## 已启动项目\n\n${HEADER}\n| --- | --- | --- |\n${ROW}\n`
  + '\n## 跨项目阶段\n\n| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |\n| --- | --- | --- | --- |\n| R00 规划基线 | COMPLETE | PASS | — |\n';

type Files = Record<string, string>;
const FILES: Files = { [KOINE_PLAN]: KOINE_FIXTURE_PLAN, [KOINE_OVERVIEW]: KOINE_FIXTURE_OVERVIEW, [KOINE_STATE]: STATE, [README]: OVERVIEW };
/** FILES with the first `was` of `path` replaced. */
const edit = (path: string, was: string, now: string): Files => {
  expect(FILES[path], `${path} holds ${was}`).toContain(was);
  return { ...FILES, [path]: FILES[path].replace(was, () => now) };
};

/** The status reader on `files`, as a run reads a commit. */
function read(files: Files): Promise<StatusPart> {
  const list = async (prefix = '') => Object.keys(files).filter(p => p.startsWith(prefix)).sort();
  const snap = { worktree: false, listMarkdown: list, listMarkdownByOriginalPath: list, readText: async (p: string) => files[p] };
  return extractStatus({ buildHead: SHA, snap, src: (p: string, l?: number, e?: number, a?: string) => sourceRef('casxi-build', SHA, p, l, e, a) } as unknown as ExtractCtx);
}
const codes = (ds: readonly Diagnostic[]) => ds.map(d => d.code);
/** What the stage checks say of `files`. */
const judged = (files: Files) => checkStages({ files: new Map(Object.entries(files)), ledgerDigest: LEDGER_DIGEST }, ctx).diagnostics;
const checked = (files: Files) => codes(judged(files));

const STATUS_ROW = '| koine/0.1/A00/T00 | PLANNED | NOT RUN | — |';
const CASES: [name: string, was: string, files: () => Files, now: string][] = [
  ['the work state of a task row (DD-220)', 'status-vocabulary', () => edit(KOINE_STATE, STATUS_ROW, STATUS_ROW.replace('PLANNED', 'DOING')), 'stage-status-row'],
  ['an item of 下一步 that starts with no task (DD-223)', 'next-item-unparsed', () => edit(KOINE_STATE, '1. `koine/0.1/A00/T00`（活动，未开工）', '1. 先整理'), 'next-step-shape'],
  ['a work state of the overview (DD-226)', 'status-vocabulary', () => edit(README, '| PLANNED |', '| DOING |'), 'readme-state-value'],
  ['见台账 of a project that is not switched (DD-226)', 'status-vocabulary', () => edit(README, '| PLANNED |', '| 见台账 |'), 'readme-state-value'],
  ['an overview without the project table (DD-226)', 'readme-no-project-table', () => edit(README, HEADER, '| 项目 | 工作状态 | 当前权威记录 |'), 'readme-project-table'],
  ['a project row without the header\'s cells (DD-226)', 'table-row-width', () => edit(README, ROW, ROW.replace(/ \[koine.*$/, '')), 'readme-project-row'],
];

describe('a defect the stage checks judge is not said again by the status reader', () => {
  it('the pages as they are: neither says anything of them', async () => {
    expect((await read(FILES)).diagnostics).toEqual([]);
    expect(judged(FILES).filter(d => d.src?.path === KOINE_STATE || d.src?.path === README)).toEqual([]);
  });

  it.each(CASES)('%s: no %s', async (_name, was, files, now) => {
    const f = files();
    expect(checked(f)).toContain(now);
    expect(codes((await read(f)).diagnostics)).not.toContain(was);
    // a commit read as history: the stage checks do not run (sources/stages.ts), the reader says it
    expect(codes((await withTableSpec(tableSpec(), () => read(f), true)).diagnostics)).toContain(was);
  });

  it('a page of a stage without a plan, which the checks do not judge: the reader still says it', async () => {
    const { [KOINE_PLAN]: _plan, ...f } = CASES[0][2]();
    expect(codes((await read(f)).diagnostics)).toContain('status-vocabulary');
  });

  it('an archived page and a row of another project, which the checks do not judge: the reader still says it', async () => {
    const archived = await read({ ...FILES, 'progress/archive/kyma-0.1.md': '# kyma 0.1\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| kyma/0.1/A00 | DOING | NOT RUN | 甲 |\n' });
    expect(archived.diagnostics.map(d => [d.code, d.src?.path])).toContainEqual(['status-vocabulary', 'progress/archive/kyma-0.1.md']);
    const row = '| kosmo/0.1/F00/T00 | DOING | NOT RUN | 别的项目 |';
    const f = edit(KOINE_STATE, STATUS_ROW, `${STATUS_ROW}\n${row}`);
    const line = f[KOINE_STATE].split('\n').indexOf(row) + 1;
    expect((await read(f)).diagnostics.map(d => [d.code, d.src?.line])).toContainEqual(['status-vocabulary', line]);
  });

  it('what is read is the same whether or not it is said: the rows, the projects and their states', async () => {
    for (const [name, , files] of CASES) {
      const f = files();
      const [now, history] = [await read(f), await withTableSpec(tableSpec(), () => read(f), true)];
      expect([now.projects, now.status, now.nextItems], name).toEqual([history.projects, history.status, history.nextItems]);
    }
  });
});

describe('the findings tables of a page, and which are disposed of, by one function (0.3\'s DD-267 (d))', () => {
  const T14 = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
  const row = (id: string, state: string) => `| ${id} | 2026-11-20 | ${state} | 开工 | 发现 | 建议 | — |\n`;
  const FOUR = '| 编号 | 日期 | 发现 | 建议归属 |\n| --- | --- | --- | --- |\n';
  /** The state the timeline gives each finding of a version of the page, by a table without the 状态 column too. */
  const timeline = (section: string) => {
    const s = snapshotColumns(`# 页\n\n${section}`);
    return { findings: s.findings.map(f => [f.id, f.state, f.stateSource]), said: s.diagnostics.map(d => d.code) };
  };
  /** Whether the reader takes each finding as disposed of, and what the checks say of its state against its table. */
  async function both(section: string) {
    const f = { ...FILES, [KOINE_STATE]: `${FILES[KOINE_STATE]}\n## 发现登记\n\n${section}` };
    const reader = (await read(f)).entities.filter((e): e is FindingX => e.kind === 'finding').map(e => [e.id, e.resolvedTable === true]);
    return { reader, checks: judged(f).filter(d => d.code === 'finding-state-table').map(d => /\bDD-\d+\b/.exec(d.message)?.[0]) };
  }

  it('a table under a heading after ### 已处置 is not disposed of', async () => {
    // DD-03 is RESOLVED outside ### 已处置: the checks say so of it, as of any row there
    const got = await both(`${T14}${row('DD-01', 'OPEN')}\n### 已处置\n\n${T14}${row('DD-02', 'RESOLVED')}\n### 附\n\n${T14}${row('DD-03', 'RESOLVED')}`);
    expect(got).toEqual({ reader: [['DD-01', false], ['DD-02', true], ['DD-03', false]], checks: ['DD-03'] });
  });

  it('a heading 已处置 of another depth is not T14\'s: its table is not disposed of', async () => {
    const got = await both(`${T14}${row('DD-01', 'OPEN')}\n#### 已处置\n\n${T14}${row('DD-02', 'RESOLVED')}`);
    expect(got).toEqual({ reader: [['DD-01', false], ['DD-02', false]], checks: ['DD-02'] });
  });

  it('the timeline reads the same tables of every version: none outside the section, disposed of by the same heading (DD-267 (b))', () => {
    const table = (id: string) => `${FOUR}| ${id} | 2026-11-20 | 发现 | 建议 |\n`;
    expect(timeline(`${table('DD-01')}\n## 发现登记\n\n${table('DD-02')}\n### 已处置\n\n${table('DD-03')}\n### 附\n\n${table('DD-04')}\n## 附录\n\n### 已处置\n\n${table('DD-05')}`).findings)
      .toEqual([['DD-02', 'open', 'none'], ['DD-03', 'resolved', 'prose'], ['DD-04', 'open', 'none']]);
  });

  it('the timeline reads the states of the spec alone: AWAITING-OWNER, which no version has, is none (DD-267 (b))', () => {
    expect(timeline(`## 发现登记\n\n${T14}${row('DD-01', 'OPEN')}${row('DD-02', 'AWAITING-OWNER')}`))
      .toEqual({ findings: [['DD-01', 'open', 'column'], ['DD-02', 'unknown', 'column']], said: ['finding-state-vocabulary'] });
  });
});
