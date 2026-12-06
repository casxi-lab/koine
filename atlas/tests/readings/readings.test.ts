// The shape of the TS reading table moved from scripts/check_readings.py (extractor/sources/readings.ts; koine/0.3/A01/T01
// batch 1): the cases of scripts/test_check_readings.py (Shape, Repository; progress/data/koine-0.3/a01-t01-port-map.tsv).
// The header is the column list of T30 in the spec (the fixture page tests/fixtures/lib/metadata.md); Repository reads
// this checkout's rules page.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, type ExtractCtx } from '../../extractor/lib/context.ts';
import { checkReadingTable, checkReadings, extractReadings, readingHeader, ROWS, RULES_PAGE } from '../../extractor/sources/readings.ts';

const ctx = parseCtx('0'.repeat(40));
const HEADER = readingHeader();

const row = (label: string, cells?: string[]) => `| ${[label, ...(cells ?? Array(HEADER.length - 1).fill('照原文（ADR-0000 决策 1）'))].join(' | ')} |`;

function page(opts: { rows?: string[]; header?: readonly string[]; before?: string; after?: string } = {}): string {
  const header = opts.header ?? HEADER;
  const rows = opts.rows ?? ROWS.map(l => row(l));
  const table = [`| ${header.join(' | ')} |`, `|${' --- |'.repeat(header.length)}`, ...rows];
  return `# 任务边界与防扩张规则\n\n## 排序与记录\n\n- **TS-19 记录长度。** 文字。\n\n${opts.before ?? ''}## 读法表\n\n导言。\n\n${table.join('\n')}\n${opts.after ?? ''}`;
}

const rejects = (text: string, message: string) => {
  const errors = checkReadingTable(text);
  expect(errors.some(e => e.includes(message)), `${message} in\n${errors.join('\n')}`).toBe(true);
};

describe('Shape', () => {
  it('reads the header from the spec', () => {
    expect(HEADER).toEqual(['规则', 'krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);
  });

  it('accepts the exact table', () => {
    expect(checkReadingTable(page())).toEqual([]);
  });

  it('accepts text after the table and a later section', () => {
    expect(checkReadingTable(page({ after: '\n表后的说明。\n\n## 另一节\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n' }))).toEqual([]);
  });

  it('rejects a missing row', () => {
    rejects(page({ rows: ROWS.filter(l => l !== 'TS-07 第 7 项').map(l => row(l)) }), 'missing row TS-07 第 7 项');
  });

  it('rejects an extra or duplicate row', () => {
    const rows = ROWS.map(l => row(l));
    rejects(page({ rows: [...rows.slice(0, 5), row('TS-05'), ...rows.slice(5)] }), 'duplicate row TS-05');
    rejects(page({ rows: [...rows, row('TS-20')] }), 'unknown row label TS-20');
  });

  it('rejects rows out of order', () => {
    const rows = ROWS.map(l => row(l));
    [rows[3], rows[4]] = [rows[4], rows[3]];
    rejects(page({ rows }), 'rows out of order');
  });

  it('rejects a missing column', () => {
    rejects(page({ header: HEADER.slice(0, -1), rows: ROWS.map(l => row(l, Array(4).fill('照原文'))) }), 'header must be');
    const rows = ROWS.map(l => row(l));
    rows[2] = row(ROWS[2], Array(4).fill('照原文'));
    rejects(page({ rows }), 'has 5 cells, expected 6');
    // A delimiter row narrower than the header: GitHub then shows no table at all.
    const separator = `|${' --- |'.repeat(HEADER.length)}`;
    rejects(page().replace(separator, `|${' --- |'.repeat(HEADER.length - 1)}`), 'separator row has 5 cells, expected 6');
  });

  it('rejects columns out of order', () => {
    rejects(page({ header: ['规则', 'kalyx', 'krepi', 'kosmo', 'kyto', 'koine'] }), 'header must be');
  });

  it('rejects an empty cell', () => {
    const rows = ROWS.map(l => row(l));
    const cells = Array(5).fill('照原文');
    cells[4] = ' ';
    rows[10] = row(ROWS[10], cells);
    rejects(page({ rows }), 'empty cell');
    rejects(page({ rows }), 'TS-07 第 8 项');
  });

  for (const wrong of ['TS-7', 'TS-07第8项', 'TS-07 第 9 项', '**TS-01**']) {
    it(`rejects a wrong label: ${wrong}`, () => {
      const rows = ROWS.map(l => row(l));
      let index = wrong.includes('第') ? ROWS.indexOf('TS-07 第 8 项') : 0;
      if (wrong === 'TS-7') index = ROWS.indexOf('TS-07');
      rows[index] = row(wrong);
      rejects(page({ rows }), `unknown row label ${wrong}`);
    });
  }

  it('rejects a missing section or table', () => {
    rejects('# 任务边界与防扩张规则\n\n正文。\n', 'missing section');
    rejects('# 任务边界与防扩张规则\n\n## 读法表\n\n导言，没有表。\n', 'no table');
    rejects(page({ after: `\n${page().split('## 读法表\n\n导言。\n\n')[1]}` }), 'more than one table');
    rejects(page({ before: '## 读法表\n\n旧的一节。\n\n' }), 'more than one section');
  });

  it('error lines point into the page', () => {
    const rows = ROWS.map(l => row(l));
    rows[0] = row('TS-00');
    const text = page({ rows });
    const line = text.split('\n').findIndex(l => l.startsWith('| TS-00 |')) + 1;
    expect(checkReadingTable(text).some(e => e.startsWith(`${RULES_PAGE}:${line}:`))).toBe(true);
    const found = checkReadings(new Map([[RULES_PAGE, text]]), ctx).find(d => d.message.includes('TS-00'))!;
    expect([found.level, found.code, found.src?.path, found.src?.line]).toEqual(['error', 'reading-table', RULES_PAGE, line]);
  });
});

describe('Repository', () => {
  it('the rules page has the table', () => {
    const text = readFileSync(new URL(`../../../${RULES_PAGE}`, import.meta.url), 'utf8');
    expect(checkReadingTable(text)).toEqual([]);
  });

  it('without the rules page nothing is checked', () => {
    expect(checkReadings(new Map(), ctx)).toEqual([]);
  });

  it('the extractor runs the check', async () => {
    const text = page({ rows: ROWS.filter(l => l !== 'TS-12').map(l => row(l)) });
    const run = { ...ctx, snap: { readText: async (path: string) => (path === RULES_PAGE ? text : undefined) } } as unknown as ExtractCtx;
    const part = await extractReadings(run);
    expect(part.diagnostics.map(d => [d.level, d.code, d.message])).toEqual([['error', 'reading-table', `${RULES_PAGE}: reading table is missing row TS-12`]]);
  });
});
