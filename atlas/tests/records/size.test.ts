// The size of a dated record (TS-19, ADR-0073; sources/front-matter.ts): the tests of scripts/test_check_metadata.py
// that koine/0.3/A01/T00 batch 3 moved here. From SIZE_FROM on the whole file counts (UTF-8, front matter
// included): more than 16 KiB is the error record-size; more than 8 KiB was the checker's warning, which does not
// block a merge (TS-19), and is info here (a difference the port map lists); earlier records are not measured.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { recordSizeLines, SIZE_FROM } from '../../extractor/sources/front-matter.ts';
import { ADR_FRONT, adr, BATCH, check, record } from './front-matter-harness.ts';

const REMEDY = 'write one line of evidence per criterion, move long tables and frozen lists to a data file under progress/data/ '
  + 'and leave run details to the PR (TS-19, ADR-0073; docs/governance/metadata.md#历史记录)';

/** A batch record dated `day` of exactly `size` bytes. */
function sized(day: string, size: number): { path: string; text: string } {
  const path = `progress/history/krepi/${day}-f00-t01-batch1.md`;
  const text = record(BATCH.replace('2026-11-20', day));
  const pad = size - Buffer.byteLength(text);
  return { path, text: text + '甲'.repeat(Math.floor(pad / 3)) + 'x'.repeat(pad % 3) };
}

describe('the size of a record', () => {
  it('record size from its date', () => {
    for (const [size, level] of [[8192, undefined], [8193, 'info'], [16384, 'info'], [16385, 'error']] as const) {
      const { path, text } = sized(SIZE_FROM, size);
      expect(Buffer.byteLength(text)).toBe(size);
      const found = check({ [path]: text }).filter(d => d.code === 'record-size');
      const limit = level === 'error' ? '16384 (16 KiB)' : '8192 (8 KiB)';
      expect(found.map(d => [d.level, d.message])).toEqual(level ? [[level, `${path}:1: the record has ${size} bytes, more than ${limit}; ${REMEDY}`]] : []);
    }
    // A record dated the day before is not measured.
    const before = new Date(Date.parse(`${SIZE_FROM}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const { path, text } = sized(before, 40000);
    expect(check({ [path]: text }).filter(d => d.code === 'record-size')).toEqual([]);
    // Templates and ADRs are not records and are not measured.
    expect(check({
      'templates/batch-record.md': `---\nkind: batch\ndate: "待填写"\ntask: "待填写"\nbatch: "待填写"\ncriteria_checked: ["待填写"]\n---\n\n本批勾选：待填写\n\n# 批次记录\n\n${'甲'.repeat(6000)}\n`,
      'docs/decisions/0002-second.md': `${adr(ADR_FRONT)}${'乙'.repeat(6000)}\n`,
    }).filter(d => d.code === 'record-size')).toEqual([]);
  });

  it('names each record over 8 KiB in the log, with its size', () => {
    // M1 of the batch-3 review: the info is counted in the summary; these lines say which records (sync and ci-extract).
    const a = sized(SIZE_FROM, 8193);
    const b = sized(SIZE_FROM, 16385);
    const big = { ...b, path: b.path.replace('batch1', 'batch2') };
    const found = check({ [a.path]: a.text, [big.path]: big.text.replace('batch: 1', 'batch: 2') });
    expect(recordSizeLines(found)).toEqual([`${a.path}: 8193 bytes`, `${big.path}: 16385 bytes (error, more than 16 KiB)`]);
    expect(recordSizeLines([])).toEqual([]);
  });

  it('size and severity take effect on the same day', () => {
    // ADR-0073 decision 2: SIZE_FROM and SEVERITY_FROM of scripts/check_krepi_stages.py are the day after the merge
    // and change together.
    const source = readFileSync(new URL('../../../scripts/check_krepi_stages.py', import.meta.url), 'utf8');
    const m = /^SEVERITY_FROM = datetime\.date\((\d{4}), (\d{1,2}), (\d{1,2})\)$/m.exec(source)!;
    expect(`${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`).toBe(SIZE_FROM);
  });
});
