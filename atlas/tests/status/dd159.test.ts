// 0.2's DD-159, the one reading of the two owner-decision tables (ADR-0078 decision 20; T12 and T13 of
// docs/governance/metadata.md; koine/0.3/A01/T01 batch 3, D2): the reader of a status page (sources/status.ts) reads
// the open table (T12) only in `## 待负责人决定` outside its `### 已决定`, and the decided table (T13) only in that
// subsection, as the comparison's Python side read them (scripts/parser_facts.py owner_decisions); a table of either
// header elsewhere is not read and is the error od-table-place on a current page, and a row whose 编号 is no decision
// number of the spec's project key table is the error od-bad-id there. Before, the reader read both tables anywhere on
// the page and took `OD-` with any letter or none, with a warning for the rest: the cases marked so failed on it. A
// page read as not current (history, a closed stage) is not judged by the rule: info and the older numbers. Every page
// is invented.

import { describe, expect, it } from 'vitest';
import { sourceRef } from '../../extractor/lib/context.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const PATH = 'progress/projects/koine-0.3.md';
const read = (text: string, legacy = false) => parseStatusPage(text, sourceRef('casxi-build', SHA, PATH), { legacy });
const OPEN = '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |\n| --- | --- | --- | --- |\n';
const DECIDED = '| 编号 | 决定日期 | 结论 | 记入 |\n| --- | --- | --- | --- |\n';
const open = (id: string) => `| ${id} | 甲还是乙 | — | 推荐甲 |\n`;
const decided = (id: string) => `| ${id} | 2026-12-06 | 甲 | — |\n`;
/** A page whose 待负责人决定 section holds `inside` and its 已决定 `done`, with `before` in a section ahead of it. */
const page = (opts: { before?: string; inside?: string; done?: string }) => ['# koine 0.3 阶段：当前状态', '',
  '## 说明', '', opts.before ?? '无。', '', '## 待负责人决定', '', opts.inside ?? '无。', '', '### 已决定', '', opts.done ?? '无。', ''].join('\n');
const decisions = (p: ReturnType<typeof read>) => p.ownerDecisions.map(o => [o.id, o.state]);
const judged = (p: ReturnType<typeof read>) => p.diagnostics.filter(d => d.code.startsWith('od-')).map(d => [d.level, d.code, d.src?.line]);

describe('the owner-decision tables (DD-159)', () => {
  it('are read in their places', () => {
    const p = read(page({ inside: OPEN + open('OD-D300'), done: DECIDED + decided('OD-D299') }));
    expect(decisions(p)).toEqual([['OD-D300', 'open'], ['OD-D299', 'decided']]);
    expect(judged(p)).toEqual([]);
  });

  it('an open table outside the section is not read, an error (failed before)', () => {
    const p = read(page({ before: OPEN + open('OD-D301'), inside: OPEN + open('OD-D300') }));
    expect(decisions(p)).toEqual([['OD-D300', 'open']]);
    expect(judged(p)).toEqual([['error', 'od-table-place', 5]]);
    expect(p.diagnostics.find(d => d.code === 'od-table-place')?.message).toBe('a table of T12 (| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |) '
      + 'stands outside ## 待负责人决定, outside its ### 已决定, where owner decisions are read; it is not read (DD-159, '
      + 'docs/governance/metadata.md#t12-状态页待负责人决定未决)');
  });

  it('a decided table outside ### 已决定 and an open one in it are not read, errors (failed before)', () => {
    const p = read(page({ inside: DECIDED + decided('OD-D298'), done: OPEN + open('OD-D302') }));
    expect(decisions(p)).toEqual([]);
    expect(judged(p)).toEqual([['error', 'od-table-place', 16], ['error', 'od-table-place', 9]]);
  });

  it('a row whose 编号 is no decision number of the key table is an error (failed before)', () => {
    // OD-12 has no letter and OD-Q12 a letter no project has; X-12 is no OD number at all.
    const p = read(page({ inside: OPEN + open('OD-D300') + open('OD-12') + open('OD-Q12'), done: DECIDED + decided('X-12') }));
    expect(decisions(p)).toEqual([['OD-D300', 'open']]);
    expect(judged(p)).toEqual([['error', 'od-bad-id', 12], ['error', 'od-bad-id', 13], ['error', 'od-bad-id', 20]]);
  });

  it('a page read as not current is not judged by the rule, and reads the tables in their places only (failed before)', () => {
    const p = read(page({ before: OPEN + open('OD-D301'), inside: OPEN + open('OD-12') + open('X-12') }), true);
    expect(decisions(p)).toEqual([['OD-12', 'open']]);
    expect(judged(p)).toEqual([['info', 'od-table-place', 5], ['warning', 'od-bad-id', 15]]);
  });
});
