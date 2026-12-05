// The criteria line of TS-09 and the lines after the block (sources/front-matter.ts; docs/governance/metadata.md#批次记录):
// the tests of scripts/test_check_metadata.py that koine/0.3/A01/T00 batch 3 moved here, one `it` each under the
// port map's name. The grammar is the page's, with its two legacy shapes for records dated before REQUIRED_FROM
// (2026-11-13; the Python harness set 2026-11-15), and a line outside it is the error record-criteria-line (D4; 0.2's
// DD-169): the extractor read it with spaces allowed and warned (record-criteria-unparsed) before.

import { describe, expect, it } from 'vitest';
import { BATCH, check, messages, RECORD, record } from './front-matter-harness.ts';

const accepted = (files: Record<string, string>) => expect(messages(files)).toEqual([]);
const rejected = (files: Record<string, string>, fragment: string) => {
  const found = messages(files);
  expect(found.some(m => m.includes(fragment)), `${fragment}\n${found.join('\n')}`).toBe(true);
};

describe('the criteria line', () => {
  it('layout after the block', () => {
    // A record of a kind with a criteria line: an empty line, the line, an empty line and the title.
    rejected({ [RECORD]: record(BATCH, null) }, `record-criteria-line ${RECORD}:8: the front matter is followed by an empty line, the criteria line, an empty line and the title`);
    rejected({ [RECORD]: record(BATCH).replace('本批勾选：D1\n\n', '本批勾选：D1\n另见。\n') }, `record-criteria-line ${RECORD}:10: the criteria line is followed by an empty line`);
  });

  it('criteria line', () => {
    for (const [text, fragment] of [
      [record(BATCH, '本批勾选：D2'), "the criteria line ticks D2 but criteria_checked is ['D1']"],
      [record(BATCH, null), 'an empty line, the criteria line, an empty line and the title'],
      [record(BATCH, '本批完成 D1'), 'the first line after the front matter is the criteria line'],
      [record(BATCH, '本批勾选：D3–D1'), 'invalid criteria range D3–D1'],
      [record(`${BATCH}criteria_unchecked: 1\n`), 'exactly one of criteria_checked and criteria_unchecked'],
      [record(BATCH.replace('criteria_checked: [D1]\n', 'criteria_unchecked: 3\n'), '本批未勾选（第 2 次）'), 'criteria_unchecked is 3'],
      [record(BATCH.replace('criteria_checked: [D1]\n', '')), 'exactly one of criteria_checked'],
    ]) rejected({ [RECORD]: text }, fragment);
    accepted({ [RECORD]: record(BATCH.replace('criteria_checked: [D1]\n', 'criteria_unchecked: 2\n'), '本批未勾选（第 2 次）') });
  });

  it('criteria line in the grammar of metadata.md#批次记录 only', () => {
    // koine/0.3/A01/T00 D4: a space before a key, 、 or – ends the keys (the rest is prose), a comma is not the grammar;
    // the extractor read each of these lines as D1 and D2 before.
    for (const line of ['本批勾选： D1', '本批勾选：D1 、D2', '本批勾选：D1 – D2', '本批勾选：D1,D2', '本批未勾选（第2次）']) {
      const front = line.startsWith('本批未') ? BATCH.replace('criteria_checked: [D1]\n', 'criteria_unchecked: 2\n') : BATCH.replace('[D1]', '[D1, D2]');
      expect(check({ [RECORD]: record(front, line) }).map(d => [d.level, d.code, d.src?.line])).toEqual([['error', 'record-criteria-line', 9]]);
    }
    // The grammar: keys joined by 、 or –, then the end of the line or one of 。，；（ and a space.
    for (const line of ['本批勾选：D1–D2', '本批勾选：D1、D2。另见下文', '本批勾选：D1、D2（计数）', '本批勾选：D1–D2 另见下文']) {
      accepted({ [RECORD]: record(BATCH.replace('[D1]', '[D1, D2]'), line) });
    }
  });

  it('legacy unchecked line only in backfilled records', () => {
    const front = 'kind: batch\ndate: 2026-11-10\ntask: krepi/0.1/F00/T01\nbatch: 2\ncriteria_unchecked: 1\n';
    accepted({ 'progress/history/krepi/2026-11-10-f00-t01-batch2.md': record(front, '本批未勾选判据。') });
    rejected({ [RECORD]: record(front.replace('2026-11-10', '2026-11-20'), '本批未勾选判据。') }, 'the first line after the front matter is the criteria line');
  });

  it('legacy stop record may say none in its header bullet', () => {
    const front = 'kind: stop\ndate: 2026-11-10\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_unchecked: 1\n';
    const title = '# 停止记录：krepi/0.1/F00/T01 批 1\n\n- 日期：2026-11-10。\n';
    const path = 'progress/history/krepi/2026-11-10-f00-t01-stop.md';
    accepted({ [path]: `---\n${front}---\n\n${title}- 已勾选判据：无。批 1 的实现没有提交。\n- 剩余判据：D1。\n` });
    rejected({ [path]: `---\n${front.replace('criteria_unchecked: 1', 'criteria_checked: [D1]')}---\n\n${title}- 已勾选判据：无。\n` },
      'the 已勾选判据：无 bullet stands for the criteria line only with criteria_unchecked');
    for (const [at, block, bullet] of [
      // Written under ADR-0042 (dated REQUIRED_FROM or later): the criteria line is required.
      ['progress/history/krepi/2026-11-20-f00-t01-stop.md', front.replace('2026-11-10', '2026-11-20'), '- 已勾选判据：无。'],
      // The bullet must say 无.
      [path, front, '- 已勾选判据：D1。'],
      [path, front, '- 已勾选判据：无关'],
      // Only stop records.
      ['progress/history/krepi/2026-11-10-f00-t01-batch1.md', front.replace('kind: stop', 'kind: batch'), '- 已勾选判据：无。'],
    ]) rejected({ [at]: `---\n${block}---\n\n${title}${bullet}\n` }, 'an empty line, the criteria line, an empty line and the title');
    accepted({ [path]: record(front, '本批未勾选（第 1 次）', `${title}- 已勾选判据：无。`) });
  });
});
