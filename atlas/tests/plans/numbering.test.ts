// The numbering of the capabilities and interfaces (extractor/sources/plans-catalog.ts, error `catalog-ids`) that
// koine/0.3/A01/T02 batch 3 moved from scripts/check-docs.py's validate, which no Python test covered beyond the
// fixture of PlanningChecks (23 list items, 22 table rows): the checker's messages, then the readings the port map
// (progress/data/koine-0.3/a01-t02-port-map.tsv rows 6 and 8) lists as differences.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { parseCapabilities, parseInterfaces } from '../../extractor/sources/plans-catalog.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';

const ctx = parseCtx('0'.repeat(40));
const CAPS = 'docs/product/capabilities.md';
const IFS = 'docs/architecture/interfaces.md';
const nn = (n: number) => String(n).padStart(2, '0');
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const CAP_ERROR = 'capability definitions must be unique/contiguous and retain CAP-01 through CAP-23';
const IF_ERROR = 'interface definitions must be unique/contiguous and retain IF-01 through IF-22';

/** The Python fixture's capabilities page: list items `- **CAP-nn Requirement**` for `ns`. */
const items = (ns: number[], marker = '- ') => `# Capabilities\n\n${ns.map(n => `${marker}**CAP-${nn(n)} Requirement**`).join('\n')}\n`;
/** A T34 table of `ns`, as many cells as `cells`. */
const capTable = (ns: number[], header = '| ID / 能力 | casxi 最终目标 | 验收落点与归属 |') =>
  `# Capabilities\n\n## 组\n\n${header}\n| --- | --- | --- |\n${ns.map(n => `| CAP-${nn(n)} 能力 | 目标 | 落点 |`).join('\n')}\n`;
/** The interfaces page: a T35 table of `ns`. */
const ifTable = (ns: number[], header = '| ID | 参与项目 | 需要明确的约定 | 最迟确定阶段 |') =>
  `# Interfaces\n\n## 初始接口清单\n\n${header}\n| --- | --- | --- | --- |\n${ns.map(n => `| IF-${nn(n)} 接口 | krepi | 约定 | R01 |`).join('\n')}\n`;
const caps = (text: string) => parseCapabilities(text, CAPS, ctx).diagnostics.map(d => `${d.code} ${d.src?.path} ${d.message}`);
const ifs = (text: string) => parseInterfaces(text, IFS, ctx).diagnostics.map(d => `${d.code} ${d.src?.path} ${d.message}`);

describe('the capabilities', () => {
  it('CAP-01 through CAP-23, unique and contiguous, as list items or T34 rows', () => {
    expect(caps(items(range(1, 23)))).toEqual([]);
    expect(caps(capTable(range(1, 24)))).toEqual([]);
    expect(caps(`${capTable(range(1, 12))}\n${items(range(13, 23)).replace('# Capabilities\n', '')}`)).toEqual([]);
  });

  it('fewer, a gap or a repeat is the error, with the checker\'s message', () => {
    for (const ns of [range(1, 22), [...range(1, 11), ...range(13, 24)], [...range(1, 23), 23]]) {
      expect(caps(items(ns)), ns.join(',')).toEqual([`catalog-ids ${CAPS} ${CAP_ERROR}`]);
    }
  });

  it('a T34 row counts with three cells as written; the header variant 依赖与验收落点 is T34 too', () => {
    expect(caps(capTable(range(1, 23)).replace('| CAP-23 能力 | 目标 | 落点 |', '| CAP-23 能力 | 目标 |'))).toEqual([`catalog-ids ${CAPS} ${CAP_ERROR}`]);
    expect(caps(capTable(range(1, 23), '| ID / 能力 | casxi 最终目标 | 依赖与验收落点 |'))).toEqual([]);
  });

  it('reads the tables of T34 and the list items as the parse layer does (port map row 8)', () => {
    // A table of another header is not read; the checker read every three-cell row of the page.
    expect(caps(capTable(range(1, 23), '| 能力 | 目标 | 落点 |'))).toEqual([`catalog-ids ${CAPS} ${CAP_ERROR}`]);
    // A nested item and the other markers count; the checker read the lines that start with "- **".
    expect(caps(items(range(1, 23), '* '))).toEqual([]);
    expect(caps(`${items(range(1, 22))}  - **CAP-23 Nested**\n`)).toEqual([]);
    // An item in fenced code is not read.
    expect(caps(`${items(range(1, 22))}\n\`\`\`\n- **CAP-23 Code**\n\`\`\`\n`)).toEqual([`catalog-ids ${CAPS} ${CAP_ERROR}`]);
  });
});

describe('the interfaces', () => {
  it('IF-01 through IF-22, unique and contiguous, the rows of T35', () => {
    expect(ifs(ifTable(range(1, 22)))).toEqual([]);
    expect(ifs(ifTable(range(1, 21)))).toEqual([`catalog-ids ${IFS} ${IF_ERROR}`]);
    expect(ifs(ifTable([...range(1, 22), 5]))).toEqual([`catalog-ids ${IFS} ${IF_ERROR}`]);
  });

  it('a page without a T35 table holds none (port map row 8: the checker read any row that starts "| IF-nn")', () => {
    expect(ifs(ifTable(range(1, 22), '| ID | Name | X | Y |'))).toEqual([
      `table-header-drift ${IFS} ${IFS}: no | ID | 参与项目 | 需要明确的约定 | 最迟确定阶段 | table`, `catalog-ids ${IFS} ${IF_ERROR}`,
    ]);
  });
});

describe('a missing page', () => {
  const judged = (history: boolean, known: string[] | null = [], withSpec = true) =>
    withTableSpec(withSpec ? tableSpec() : undefined, () => parsePlans({ 'plans/roadmap.md': '# Roadmap\n' }, ctx, known === null ? {} : { known }), history)
    .diagnostics.filter(d => d.code === 'catalog-ids' || (d.code === 'plan-missing' && d.src?.path !== 'plans/roadmap.md'))
    .map(d => `${d.level} ${d.code} ${d.src?.path}`);

  it('holds no ID: the error catalog-ids besides the warning plan-missing (the checker read it as empty)', () => {
    expect(judged(false)).toEqual([
      `warning plan-missing ${CAPS}`, `error catalog-ids ${CAPS}`, `warning plan-missing ${IFS}`, `error catalog-ids ${IFS}`,
    ]);
  });

  it('on a head read as history, without the commit\'s file list or without a table spec, only the warning', () => {
    // History: checked by the checker of its time. The file list: parsePlans's existence checks run with it. The spec:
    // the checks batch 3 moved run with it.
    const warnings = [`warning plan-missing ${CAPS}`, `warning plan-missing ${IFS}`];
    expect(judged(true)).toEqual(warnings);
    expect(judged(false, null)).toEqual(warnings);
    expect(judged(false, [], false)).toEqual(warnings);
  });
});
