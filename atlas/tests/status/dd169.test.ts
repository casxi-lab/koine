// Three places of 0.2's DD-169 that the reader of a status page settles (sources/status.ts; koine/0.3/A01/T01 batch 2,
// D2): the findings tables are those of T14 in `## 发现登记` and its `### 已处置` only; AWAITING-OWNER is no 发现状态 of
// the spec, so every page reads it as no state (the stage checks report it on a current one against its table,
// tests/stages/bundle.test.ts), one read with the old headers (history, a closed stage) too, as no version of a page has
// it (0.3's DD-513); and `started` reads the 注 of a 下一步 item as T10 gives it, 已开工 and 未开工, not the old 进行中.
// Each case failed on the reader before the change. Every page is invented.

import { describe, expect, it } from 'vitest';
import { sourceRef } from '../../extractor/lib/context.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const PATH = 'progress/projects/koine-0.3.md';
const read = (text: string, legacy = false) => parseStatusPage(text, sourceRef('casxi-build', SHA, PATH), { legacy });
const REGISTER = '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const row = (id: string, state: string) => `| ${id} | 2026-11-20 | ${state} | 开工 | 发现 ${id} | 建议 | — |\n`;

describe('the findings tables (DD-169)', () => {
  it('are read in the 发现登记 section and its 已处置 only', () => {
    const page = `# koine 0.3 状态\n\n## 说明\n\n${REGISTER}${row('DD-03', 'OPEN')}\n## 发现登记\n\n${REGISTER}${row('DD-01', 'OPEN')}\n### 已处置\n\n${REGISTER}${row('DD-02', 'RESOLVED')}`;
    expect(read(page).findings.map(f => [f.id, f.state])).toEqual([['DD-01', 'open'], ['DD-02', 'resolved']]);
  });
});

describe('AWAITING-OWNER (DD-169)', () => {
  const page = `# koine 0.3 状态\n\n## 发现登记\n\n${REGISTER}${row('DD-01', 'AWAITING-OWNER')}${row('DD-04', 'AWAITING_OWNER')}`;

  it('is no state on a current page', () => {
    expect(read(page).findings.map(f => [f.id, f.state])).toEqual([['DD-01', 'unknown'], ['DD-04', 'unknown']]);
  });

  it('is no state on a page read with the old headers either, whose states are the spec\'s (DD-513)', () => {
    const old = `${page}${row('DD-05', 'AWAITING OWNER')}${row('DD-06', 'OPEN')}\n### 已处置\n\n${REGISTER}${row('DD-07', 'TRANSFERRED')}`;
    expect(read(old, true).findings.map(f => [f.id, f.state])).toEqual([
      ['DD-01', 'unknown'], ['DD-04', 'unknown'], ['DD-05', 'unknown'], ['DD-06', 'open'], ['DD-07', 'transferred'],
    ]);
  });
});

describe('started (DD-169)', () => {
  it('reads 已开工 and 未开工 of the 注, not 进行中', () => {
    const page = [
      '# koine 0.3 状态', '', '## 下一步', '', '按推进队列投影。', '',
      '1. `koine/0.3/A01/T01`（活动，已开工）：批 2，D3；剩余预算 M，≤3 个 `atlas/` 的 PR，用 1。',
      '2. `koine/0.3/A01/T02`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。',
      '3. `koine/0.3/A02/T00`（活动，进行中）：批 1，D1；剩余预算 L，≤5 个 `atlas/` 的 PR，用 0。',
      '4. `koine/0.3/A03/T00`（可执行，不在活动位）：本批判据待开工记录；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。', '',
    ].join('\n');
    expect(read(page).next.map(n => [n.task, n.started ?? null])).toEqual([
      ['koine/0.3/A01/T01', true], ['koine/0.3/A01/T02', false], ['koine/0.3/A02/T00', null], ['koine/0.3/A03/T00', null],
    ]);
  });
});
