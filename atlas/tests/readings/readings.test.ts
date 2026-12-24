// The shape of the TS reading table moved from scripts/check_readings.py (extractor/sources/readings.ts; koine/0.3/A01/T01
// batch 1): the cases of scripts/test_check_readings.py (Shape, Repository; progress/data/koine-0.3/a01-t01-port-map.tsv).
// The header is the column list of T30 in the spec (the fixture page tests/fixtures/lib/metadata.md), its project columns
// the founded projects of the spec's project key table (koine/0.3/A02/T02 D2, no 133); Repository reads this checkout's
// rules page and spec page.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, type ExtractCtx } from '../../extractor/lib/context.ts';
import { foundedProjects } from '../../extractor/lib/projects.ts';
import { parseTableSpec, SPEC_PAGE, withTableSpec } from '../../extractor/lib/spec.ts';
import {
  checkReadingTable, checkReadings, extractReadings, readingColumnsDiagnostics, readingColumnsProblem, readingHeader, ROWS, RULES_PAGE,
} from '../../extractor/sources/readings.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';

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
  it('reads the header from the spec: the rule column, then the founded projects of the project key table', () => {
    expect(HEADER).toEqual(['规则', ...foundedProjects()]);
    expect(HEADER.length).toBeGreaterThan(1);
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
    const n = HEADER.length;
    rejects(page({ header: HEADER.slice(0, -1), rows: ROWS.map(l => row(l, Array(n - 2).fill('照原文'))) }), 'header must be');
    const rows = ROWS.map(l => row(l));
    rows[2] = row(ROWS[2], Array(n - 2).fill('照原文'));
    rejects(page({ rows }), `has ${n - 1} cells, expected ${n}`);
    // A delimiter row narrower than the header: GitHub then shows no table at all.
    const separator = `|${' --- |'.repeat(n)}`;
    rejects(page().replace(separator, `|${' --- |'.repeat(n - 1)}`), `separator row has ${n - 1} cells, expected ${n}`);
  });

  it('rejects columns out of order', () => {
    rejects(page({ header: [HEADER[0], HEADER[2], HEADER[1], ...HEADER.slice(3)] }), 'header must be');
  });

  it('rejects an empty cell', () => {
    const rows = ROWS.map(l => row(l));
    const cells = Array(HEADER.length - 1).fill('照原文');
    cells[HEADER.length - 2] = ' ';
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

// T30's project columns follow the project key table (koine/0.3/A02/T02 D2): a data bundle error otherwise.
describe('the project columns of T30', () => {
  /** The fixture spec page with the T30 rows of `projects` (its 规则 row kept) and, when given, the key table edited. */
  const specWith = (projects: readonly string[], edit: (t: string) => string = t => t) => {
    const t30 = /(### T30 [^\n]*\n(?:[^\n]*\n)*?\| 规则 \| 文字 \| 是 \| 行标签 \|\n)((?:\| [a-z]+ \| 文字 \| 是 \| 不空 \|\n)+)/;
    expect(t30.test(SPEC_PAGE_TEXT)).toBe(true);
    const text = edit(SPEC_PAGE_TEXT).replace(t30, (_, head: string) => `${head}${projects.map(p => `| ${p} | 文字 | 是 | 不空 |\n`).join('')}`);
    return parseTableSpec(text, ctx).spec!;
  };

  it('are the founded projects of the key table, in its order', () => {
    expect(readingColumnsProblem()).toBeUndefined();
    expect(readingColumnsProblem(specWith(foundedProjects()))).toBeUndefined();
  });

  it('a column missing, one too many or out of order is an error at T30', () => {
    const founded = foundedProjects();
    for (const projects of [founded.slice(1), [...founded, 'kamp'], [founded[1], founded[0], ...founded.slice(2)]]) {
      const spec = specWith(projects);
      expect(readingColumnsProblem(spec), projects.join(' ')).toMatch(/^docs\/governance\/metadata\.md: the project columns of T30 \(/);
      const [d] = readingColumnsDiagnostics(ctx, spec);
      expect([d.level, d.code, d.src?.path, d.src?.line]).toEqual(['error', 'reading-columns', SPEC_PAGE, spec.type('T30')!.line]);
    }
  });

  it('a project founded in the key table adds its column, in the table\'s order', () => {
    // kamp founded: its 主线字母 filled in; it comes after kyto in the key table.
    const found = (t: string) => t.replace('| `kamp` | kamp | — | — | — | — | — |', '| `kamp` | kamp | `QD` | `Q` | `N`、`W` | `[A-Z]{1}[0-9]{2}` | 否 |');
    const before = foundedProjects();
    const at = before.indexOf('kyto') + 1;
    const after = [...before.slice(0, at), 'kamp', ...before.slice(at)];
    expect(foundedProjects(specWith(after, found))).toEqual(after);
    expect(readingColumnsProblem(specWith(after, found))).toBeUndefined();
    expect(readingColumnsProblem(specWith(before, found))).toMatch(/must be the founded projects/);
  });

  it('is run by the extractor, not on a head read as history nor without T30', async () => {
    const spec = specWith(foundedProjects().slice(1));
    const run = { ...ctx, snap: { readText: async () => undefined } } as unknown as ExtractCtx;
    expect((await withTableSpec(spec, () => extractReadings(run))).diagnostics.map(d => d.code)).toEqual(['reading-columns']);
    expect((await withTableSpec(spec, () => extractReadings(run), true)).diagnostics).toEqual([]);
    const without = parseTableSpec(SPEC_PAGE_TEXT.replace('### T30 ', '### T30x '), ctx).spec;
    expect(without?.names('T30')).toEqual([]);
    expect(readingColumnsProblem(without)).toBeUndefined();
  });
});

describe('Repository', () => {
  const real = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

  it('the rules page has the table', () => {
    const text = real(RULES_PAGE);
    // With this checkout's spec, not the fixture page's: T30's header (the rule column and the founded projects of its
    // key table), the table; a project founded later adds its column to both (D2: no project column written here).
    const spec = parseTableSpec(real(SPEC_PAGE), ctx).spec!;
    expect(spec.names('T30')).toEqual([spec.names('T30')[0], ...foundedProjects(spec)]);
    expect(readingColumnsProblem(spec)).toBeUndefined();
    expect(checkReadingTable(text, spec.names('T30'))).toEqual([]);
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
