// The sample registers (T15, `## 样件登记`) of two stage status pages of one project (koine/0.3/A04/T06 D1, D3; 0.3's
// DD-438): the closed stage's page and the current stage's, both in git (shape g of D1; the pointer pages, shape p, are
// tests/ledger/read-export.test.ts's). The extractor numbers a project's samples by their row on the page
// (`sample:<project>:<n>`, extractor/sources/status.ts parseSamples). Before the fix it read the registers of every
// stage page that is not archived, so a second page with rows repeated the first page's numbers: `sample-duplicate`
// (warning), the first page's sample kept. The owner's reading (D2, OD-D633): the instantiation of a stage copies the
// rows still in use to the new page in their order, the closed stage's page is not changed after, and only the
// current stage page's register is read (the first link of the overview's row); a closed stage's page with rows is
// the info `sample-closed-stage`.
//
// The pages are SYNTHETIC (tests/status/samples-fixture.ts, 护栏 8), read from an in-memory snapshot as split.test.ts
// reads its pages: kyto 0.1 closed with five samples, kyto 0.2 current (the overview's kyto row links it first), whose
// register (i) copies the five rows (the shape of the cutover rehearsal's r10) or (ii) lists one new sample only. kyto is
// not switched: there is no tracking.md, which reads as a table row 影子 does (lib/ledger-view.ts).
//
// The cases of D1 state the reading: on the base commit of the fix they fail (both shapes report sample-duplicate and
// keep the closed page's samples, (ii) loses its new sample). The cases of D3 (a) and (b) hold before and after the fix;
// (c), the current page's register with no row yet (the shape of r10's second run), is the reading's too.

import { describe, expect, it } from 'vitest';
import type { Sample } from '../../shared/model.ts';
import { sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { extractStatus, type StatusPart } from '../../extractor/sources/status.ts';
import { NEW_ROW, ROWS_01, SAMPLES_01, sampleSection } from './samples-fixture.ts';

const SHA = 'a'.repeat(40);
const P01 = 'progress/projects/kyto-0.1.md';
const P02 = 'progress/projects/kyto-0.2.md';

/** The overview, its kyto row linking the status page of `stage` first (the current stage). */
const readme = (stage: string) => '# 进度总览\n\n## 已启动项目\n\n| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n'
  + `| casξ · kyto | IN PROGRESS | [kyto ${stage} 状态](projects/kyto-${stage}.md)；[${stage} 阶段计划](../plans/kyto-${stage}.md) |\n`;

/** A kyto status page in git: the head, `## 样件登记` with `rows` (none: no such section), then `rest`. */
const page = (stage: string, rows?: readonly string[], rest: readonly string[] = []) => [
  `# kyto ${stage} 阶段：当前状态`, '', '- 更新时间：2026-12-21（America/Los_Angeles）。', '',
  ...(rows ? sampleSection(rows) : []), ...rest,
].join('\n');

/** extractStatus on `files` (path → text; listed in path order, as a commit lists them). */
async function extract(files: Record<string, string>): Promise<StatusPart> {
  const md = Object.keys(files).sort();
  const snap = {
    worktree: false,
    listMarkdown: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    listMarkdownByOriginalPath: async (prefix = '') => md.filter(p => p.startsWith(prefix)),
    readText: async (path: string) => files[path],
  };
  const ctx = { buildHead: SHA, snap, src: (p: string, l?: number, e?: number, a?: string) => sourceRef('casxi-build', SHA, p, l, e, a) };
  return extractStatus(ctx as unknown as ExtractCtx);
}

const samples = (r: StatusPart) => r.entities.filter((e): e is Sample => e.kind === 'sample');
/** The diagnostics but info on the status pages (the overview has no stage table), as [level, code, message, path, line]. */
const said = (r: StatusPart) => r.diagnostics.filter(d => d.level !== 'info' && d.src?.path.startsWith('progress/projects/'))
  .map(d => [d.level, d.code, d.message, d.src?.path, d.src?.line]);
/** The line of `row` on `text` (1-based). */
const lineOf = (text: string, row: string) => text.split('\n').indexOf(row) + 1;
/** The diagnostics sample-closed-stage, as [level, message, path, line]. */
const closed = (r: StatusPart) => r.diagnostics.filter(d => d.code === 'sample-closed-stage').map(d => [d.level, d.message, d.src?.path, d.src?.line]);
/** The info sample-closed-stage on the closed page `text` of P01 with the five rows of ROWS_01. */
const closedP01 = (text: string) => [['info', `5 rows of the sample register are not samples: the page is not the project's current stage page (the first link of its overview row; T15)`, P01, lineOf(text, ROWS_01[0])]];

describe('two stage pages in git with sample registers (koine/0.3/A04/T06 D1, shape g; DD-438)', () => {
  it('g-i: the current page copies the closed page\'s five rows: its five samples, no sample-duplicate', async () => {
    const p01 = page('0.1', ROWS_01), p02 = page('0.2', ROWS_01);
    const r = await extract({ 'progress/README.md': readme('0.2'), [P01]: p01, [P02]: p02 });
    expect(said(r)).toEqual([]);
    expect(closed(r)).toEqual(closedP01(p01));
    expect(samples(r).map(({ id: _id, src: _src, ...rest }) => rest)).toEqual(SAMPLES_01);
    expect(samples(r).map(s => [s.id, s.src?.path, s.src?.line])).toEqual(ROWS_01.map((row, i) => [`sample:kyto:${i + 1}`, P02, lineOf(p02, row)]));
  });

  it('g-ii: the current page lists one new sample only: that sample, sample:kyto:1, no sample-duplicate', async () => {
    const p01 = page('0.1', ROWS_01), p02 = page('0.2', [NEW_ROW]);
    const r = await extract({ 'progress/README.md': readme('0.2'), [P01]: p01, [P02]: p02 });
    expect(said(r)).toEqual([]);
    expect(closed(r)).toEqual(closedP01(p01));
    expect(samples(r).map(s => [s.id, s.title, s.state, s.src?.path, s.src?.line])).toEqual([['sample:kyto:1', '试验板己（样例）', '已授权未下单', P02, lineOf(p02, NEW_ROW)]]);
  });
});

describe('what the fix keeps (koine/0.3/A04/T06 D3 (a), (b)) and the current page with no row (c)', () => {
  it('(a) one stage page with a sample register, in git: the samples and their records', async () => {
    // The sample's id is its row on the page; a fix that changes the id changes only that (D3 (a)).
    const p01 = page('0.1', ROWS_01);
    const r = await extract({ 'progress/README.md': readme('0.1'), [P01]: p01 });
    expect(said(r)).toEqual([]);
    expect(closed(r)).toEqual([]);
    expect(samples(r).map(({ id: _id, src: _src, ...rest }) => rest)).toEqual(SAMPLES_01);
    expect(samples(r).map(s => [s.id, s.src?.path, s.src?.line])).toEqual(ROWS_01.map((row, i) => [`sample:kyto:${i + 1}`, P01, lineOf(p01, row)]));
  });

  it('(b) the same finding on two stage pages is still finding-duplicate; the same decided decision is still one entity', async () => {
    const decision = '| OD-M02 | 2026-11-20 | 甲（样例） | [决定记录](../history/kyto/2026-11-20-e00-t00-decision.md) |';
    const finding = '| MD-01 | 2026-11-20 | OPEN | 样例 | （中）甲（样例） | 乙 | — |';
    const registers = [
      '## 待负责人决定', '', '暂无。', '', '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', decision, '',
      '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |', finding, '',
    ];
    const p02 = page('0.2', undefined, registers);
    const r = await extract({ 'progress/README.md': readme('0.2'), [P01]: page('0.1', undefined, registers), [P02]: p02 });
    expect(said(r)).toEqual([['warning', 'finding-duplicate', 'MD-01 appears on more than one status page; the first is kept', P02, lineOf(p02, finding)]]);
    expect(closed(r)).toEqual([]);
    expect(r.entities.filter(e => e.id === 'MD-01').map(e => e.src?.path)).toEqual([P01]);
    // a decision named on two pages of a project is merged (kalyx 0.1 and 0.2), not od-duplicate
    expect(r.entities.filter(e => e.id === 'OD-M02').map(e => e.src?.path)).toEqual([P01]);
  });

  it('(c) the current page\'s register has no row yet, the closed page\'s has five: the project has no sample, no warning or error', async () => {
    const p01 = page('0.1', ROWS_01);
    const r = await extract({ 'progress/README.md': readme('0.2'), [P01]: p01, [P02]: page('0.2', []) });
    expect(said(r)).toEqual([]);
    expect(closed(r)).toEqual(closedP01(p01));
    expect(samples(r)).toEqual([]);
  });
});
