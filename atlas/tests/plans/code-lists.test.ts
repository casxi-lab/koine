// The code list cells (value type 代码列表) of the target scopes and kalyx's version cell beside them (koine/0.3/A04/T01;
// 0.3's DD-279, DD-283, DD-284): kalyx's 整体落点 (L09), each of whose codes may be followed by one bracket of
// instantiation ids, its version cell a version of the value type 版本; krepi's 代码清单 (T37) and kyto's 条目 (L11, the
// 代码 column), whose codes take no bracket. The gate (extractor/spec-gate.ts tableProblems) and the reading
// (extractor/sources/plans-scope.ts: parseKalyxScope, parseKrepiCodes, parseKytoScope) on the 34 rows of the start
// record's frozen table, progress/data/koine-0.3/a04-t01-d2-cases.tsv, read here with its SHA-256 pinned, so that each
// case is the row it names: a gate case and a reading case per row, each variant of a row (its cell's ` / `-separated
// writings) a row of a page. The gate's verdict is the table's `verdict` (`accept` is not reported; `error` and
// `unchanged` are, one problem per cell); the reading's is written per row below as the table's `reading` column says
// it, and is in the case's name. The gate's message is pinned where the table's `gate` column says which: a cell
// reported as no list of codes (不是代码列表, 一段不是代码) ends so, a cell whose code's bracket is reported (报 <代码> 的括注)
// names that code. Then one regression case per finding, the samples of the start record's reproduction (D1); the gate's
// 个数 on nested brackets; and the spec's code list columns, of which only L09's takes a bracket (the gate's
// CODE_LIST_NOTES_TYPE). The words and key tables are the spec fixture's (tests/lib/spec-setup.ts,
// tests/fixtures/spec-gate/).

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Entity, ScopeItem } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import { cellReading, parseKalyxScope, parseKrepiCodes, parseKytoScope } from '../../extractor/sources/plans-scope.ts';
import { CODE_LIST_NOTES_TYPE, rulesFromTexts, tableProblems, type GateRules } from '../../extractor/spec-gate.ts';
import { parseMd } from '../../parse/md.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const CASES = 'progress/data/koine-0.3/a04-t01-d2-cases.tsv';
const CASES_SHA256 = '753b23ad103b25cf14d4c1b9cc204cc0bd66071ea97620279f21182f8c47416f';
const FIX = fileURLToPath(new URL('../fixtures/spec-gate/', import.meta.url));
const SPEC = readFileSync(join(FIX, 'metadata.md'), 'utf8');
const DOCS = readFileSync(join(FIX, 'documents.md'), 'utf8');
const README = ['# 进度总览', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |',
  '| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |', ''].join('\n');
// kalyx's version table: the gate's (version entities) and the reading's (the ids in the table's order).
const VERSIONS = ['0.1', '0.2', '0.3', '1.0'].map(v => ({ id: `kalyx@${v}`, kind: 'version', project: 'kalyx', version: v })) as unknown as Entity[];
const KALYX = ['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3', 'kalyx@1.0', 'kalyx@1.0+'];
const KREPI = ['krepi@0.1', 'krepi@0.2', 'krepi@0.3', 'krepi@0.4'];
const KYTO = ['kyto@0.1', 'kyto@0.2'];
const ctx = parseCtx('f'.repeat(40));
const rules = (): GateRules => rulesFromTexts({ spec: SPEC, documents: DOCS, readme: README }, VERSIONS, parseCtx('0'.repeat(40)))!;

/** A Markdown table of `header` and `rows`. */
const table = (header: string[], rows: string[][]) => [`| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`), ''];
/** `s` without its brackets （…）, nested ones too. */
const unbracketed = (s: string): string => (s.replace(/（[^（）]*）/g, '') === s ? s : unbracketed(s.replace(/（[^（）]*）/g, '')));
/** The number of codes the gate's 个数 counts in a code list cell (brackets left out), so that only the cell is judged. */
const count = (cell: string) => String(unbracketed(cell.replace(/`/g, '')).split('、').filter(x => x.trim()).length);

interface Case { no: number; table: string; column: string; cell: string; verdict: string; gate: string; reading: string; failsBefore: string }
const text = readFileSync(join(ROOT, CASES), 'utf8');
const [head, ...lines] = text.trimEnd().split('\n').map(l => l.split('\t'));
const ROWS: Case[] = lines.map(([no, tbl, column, cell, verdict, gate, reading, , failsBefore]) => ({ no: Number(no), table: tbl, column, cell, verdict, gate, reading, failsBefore }));
/** The writings of a row's cell. */
const variants = (c: Case) => c.cell.split(' / ');
/** Whether the table's `gate` column has the cell reported as no list of codes, the message the gate wrote before. */
const notAList = (c: Case) => /不是代码列表|一段不是代码/.test(c.gate);
/** The code whose bracket the table's `gate` column has reported in variant `i` (“报 X1（A1）的括注”: X1, then A1), or undefined. */
const reportedCode = (c: Case, i: number) => {
  const m = /^报 ([A-Z]+\d+)(?:（([A-Z]+\d+)）)? ?的括注/.exec(c.gate);
  return m ? (i > 0 && m[2] ? m[2] : m[1]) : undefined;
};

// The code cells of the rows that vary the version cell (the table names their codes in its `reading` column).
const VERSION_CODES: Record<number, string> = { 22: 'G1、G2', 23: 'G3', 24: 'G4', 25: 'G5', 32: 'H5' };
// L09: the codes each row's cells are read for, with their instantiation ids, and the codes they are not read for.
const L09_READING: Record<number, { read?: Record<string, string[]>; unread?: string[] }> = {
  1: { read: { B1: ['kalyx/0.3/F01'] } },
  2: { read: { B2: ['kalyx/0.3/F01', 'kalyx/0.3/F02'] } },
  3: { read: { B3: ['kalyx/0.3/F01/T01', 'kalyx/0.3/F01/T02', 'kalyx/0.3/F01/T03'] } },
  4: { read: { B4: ['kalyx/0.3/V00', 'kalyx/0.3/V01'] } },
  5: { read: { C4: ['krepi/0.2/F01'], C5: ['kalyx/0.9/F01'] } },
  6: { read: { C7: ['kalyx/0.3/F01'], C8: [], C9: [] } },
  7: { read: { X2: ['kalyx/0.2/V00'], A2: ['kalyx/0.2/V00'] }, unread: ['X1', 'A1'] },
  8: { read: { D2: [], D3: [] }, unread: ['D1'] },
  9: { unread: ['B7'] }, 10: { unread: ['B8'] }, 11: { unread: ['B5'] }, 12: { unread: ['B6'] }, 13: { unread: ['C1'] },
  14: { unread: ['C3'] }, 15: { unread: ['C2'] }, 16: { unread: ['B9'] }, 17: { unread: ['C0'] }, 18: { unread: ['C6'] },
  19: { read: { E1: ['kalyx/0.3/F01'] } },
  20: { read: { E3: [] }, unread: ['E2'] },
  21: { unread: ['E4'] },
  22: { unread: ['G1', 'G2'] }, 23: { unread: ['G3'] }, 24: { unread: ['G4'] }, 25: { unread: ['G5'] },
  31: { unread: ['H1', 'H2', 'H3', 'H4'] },
  32: { unread: ['H5'] },
};
// L11: whether each row's 代码 cell is read (S01、S02), the other cells of the entry read either way.
const L11_CODES_READ: Record<number, boolean> = { 29: false, 30: true, 34: false };

// One kalyx page with every L09 writing (a row each), one kyto page with every L11 writing (an entry each), and one krepi
// page per T37 writing (its 代码清单 row for 0.2; the catalogue lands KO01 and KO02 in 0.2, KO03 in 0.3).
const l09 = ROWS.filter(c => c.table === 'L09').flatMap(c => variants(c).map(v => ({ c, row: c.column === '版本'
  ? [v, VERSION_CODES[c.no], count(VERSION_CODES[c.no])] : [c.no === 7 ? '0.2' : '0.3', v, count(v)] })));
const kalyxPage = ['# kalyx 目标全集', '', '## 代码目录', '', '### 地基组件', '', ...table(['代码', '组件', '落点', '计划的首个生产调用者'], []),
  '### 旧项', '', ...table(['代码', '冻结树中的能力', '落点'], []), '## 覆盖核对', '', '### 整体落点', '',
  ...table(['版本', '代码', '个数'], l09.map(x => x.row)), '### 拆分的代码', '', ...table(['代码', '各部分的落点'], [])].join('\n');
const kalyxLine = (row: string[]) => kalyxPage.split('\n').indexOf(`| ${row.join(' | ')} |`) + 1;

const l11 = ROWS.filter(c => c.table === 'L11').flatMap(c => variants(c).map(v => ({ c, v })));
const kytoPage = ['# kyto 目标全集', '', '## 条目', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'],
  l11.map(({ v }, i) => [`甲${i + 1}`, 'x', v, `N${i + 1}`, '—', '横握 0.1；翻盖 —；共用 —', '未实例化']))].join('\n');

function krepiPage(cell: string, n = count(cell)): string {
  return ['# krepi 目标全集', '', '## 代码目录', '', '### KO 内核对象', '',
    ...table(['代码', '名称', '所挂条目', '验证等级', '落点'], [['KO01', 'n', '每版例行（x）', 'A3', '0.2'], ['KO02', 'n', '每版例行（x）', 'A3', '0.2'], ['KO03', 'n', '每版例行（x）', 'A3', '0.3']]),
    '## 代码清单', '', ...table(['版本', '代码', '个数'], [['0.2', cell, n], ['0.3', 'KO03', '1']])].join('\n');
}
const krepiLine = (page: string, cell: string) => page.split('\n').indexOf(`| 0.2 | ${cell} | ${count(cell)} |`) + 1;
/** A kalyx page with only its 整体落点 table, of `rows`. */
const whole = (rows: string[][]) => ['# kalyx 目标全集', '', '## 覆盖核对', '', '### 整体落点', '', ...table(['版本', '代码', '个数'], rows)].join('\n');

/** The gate's problems on `line`, as `<code> <message>`. */
const at = (ps: readonly { code: string; line: number; message: string }[], line: number) => ps.filter(p => p.line === line).map(p => `${p.code} ${p.message}`);
const name = (c: Case) => `no ${c.no}: ${c.table} ${c.column} ${c.cell}`;
/** The line of `page` that starts with `prefix`. */
const lineOf = (page: string, prefix: string) => page.split('\n').findIndex(l => l.startsWith(prefix)) + 1;

describe('the frozen table', () => {
  it('is the start record\'s: 34 rows, its SHA-256 pinned', () => {
    expect(createHash('sha256').update(text).digest('hex')).toBe(CASES_SHA256);
    expect(head).toEqual(['no', 'table', 'column', 'cell', 'verdict', 'gate', 'reading', 'start', 'fails_before']);
    expect(ROWS.map(c => c.no)).toEqual(Array.from({ length: 34 }, (_, i) => i + 1));
    // Every row has a reading case below.
    const read = [...Object.keys(L09_READING), ...Object.keys(L11_CODES_READ)].map(Number);
    expect(ROWS.filter(c => c.table !== 'T37').map(c => c.no).sort((a, b) => a - b)).toEqual(read.sort((a, b) => a - b));
    // The rows whose gate message the cases below pin, as the `gate` column reads: no list of codes, a code's bracket.
    expect([ROWS.filter(notAList).map(c => c.no), ROWS.filter(c => reportedCode(c, 0)).map(c => c.no)]).toEqual([[18, 21, 31, 33, 34], [7, 8, 20]]);
  });
});

describe('the gate on the 34 rows: `accept` not reported, `error` and `unchanged` one problem per cell', () => {
  const r = rules();
  const kalyxGate = tableProblems('plans/kalyx-target-scope.md', parseMd(kalyxPage), r, false);
  const kytoGate = tableProblems('plans/kyto-target-scope.md', parseMd(kytoPage), r, false);
  for (const c of ROWS) {
    it(`${name(c)} → ${c.verdict}`, () => {
      const got: string[][] = [];
      const lines: number[] = [];
      const push = (ps: Parameters<typeof at>[0], line: number) => (lines.push(line), got.push(at(ps, line)));
      if (c.table === 'L09') for (const x of l09.filter(x => x.c === c)) push(kalyxGate, kalyxLine(x.row));
      if (c.table === 'L11') for (const x of l11.filter(x => x.c === c)) push(kytoGate, lineOf(kytoPage, `| 甲${l11.indexOf(x) + 1} |`));
      if (c.table === 'T37') {
        for (const v of variants(c)) {
          const page = krepiPage(v);
          push(tableProblems('plans/krepi-target-codes.md', parseMd(page), r, false), krepiLine(page, v));
        }
      }
      expect(got).toHaveLength(variants(c).length);
      for (const line of lines) expect(line).toBeGreaterThan(0);
      got.forEach((ps, i) => {
        if (c.verdict === 'accept') expect(ps).toEqual([]);
        else {
          expect(ps).toHaveLength(1);
          expect(ps[0]).toMatch(new RegExp(`^spec-cell-value ${c.table}: column ${c.column} \\(`));
          // The message as the `gate` column says it: the cell is no list of codes (the message as before), or the code
          // whose bracket is reported.
          if (notAList(c)) expect(ps[0]).toMatch(/ is not a list of codes$/);
          const code = reportedCode(c, i);
          if (code !== undefined) expect(ps[0]).toContain(code);
        }
      });
    });
  }
});

describe('the reading on the 34 rows', () => {
  const kalyx = parseKalyxScope(kalyxPage, 'plans/kalyx-target-scope.md', ctx, undefined, KALYX);
  const kyto = parseKytoScope(kytoPage, 'plans/kyto-target-scope.md', ctx, KYTO);
  const cellsOf = (items: readonly ScopeItem[], id: string) => items.find(i => i.id === id)?.cells;
  for (const c of ROWS) {
    it(`${name(c)} → ${c.reading}`, () => {
      if (c.table === 'L09') {
        const want = L09_READING[c.no];
        const version = c.column === '版本' ? c.cell : c.no === 7 ? '0.2' : '0.3';
        for (const [code, ids] of Object.entries(want.read ?? {})) {
          const cells = cellsOf(kalyx.items, `scope:kalyx:${code}`);
          expect(cells?.versions, code).toEqual([`kalyx@${version}`]);
          expect(cells?.landing?.map(p => p.instantiatedAs ?? []), code).toEqual([ids]);
        }
        for (const code of want.unread ?? []) expect(cellsOf(kalyx.items, `scope:kalyx:${code}`), code).toBeUndefined();
      }
      if (c.table === 'L11') {
        for (const x of l11.filter(x => x.c === c)) {
          const cells = cellsOf(kyto.items, `scope:kyto:甲${l11.indexOf(x) + 1}`);
          expect(cells?.codes, x.v).toEqual(L11_CODES_READ[c.no] ? ['scope:kyto:S01', 'scope:kyto:S02'] : undefined);
          expect(Object.keys(cells ?? {}).filter(k => k !== 'codes').sort(), x.v).toEqual(['lines', 'prerequisites', 'state', 'versions']);
        }
      }
      if (c.table === 'T37') {
        // Not read into fields: the check of 代码清单 against the landings counts the codes outside brackets only.
        for (const v of variants(c)) {
          const page = krepiPage(v);
          const read = parseKrepiCodes(page, 'plans/krepi-target-codes.md', ctx, cellReading('krepi', KREPI));
          expect(krepiLine(page, v)).toBeGreaterThan(0);
          expect(read.diagnostics.filter(d => d.src?.line === krepiLine(page, v)).map(d => `${d.code} ${d.message}`), v).toEqual([]);
        }
      }
    });
  }

  it('T37: the check reports a list that is not the codes landing in its version (the control of the cases above)', () => {
    const page = krepiPage('KO01');
    const read = parseKrepiCodes(page, 'plans/krepi-target-codes.md', ctx, cellReading('krepi', KREPI));
    expect(read.diagnostics.filter(d => d.src?.line === krepiLine(page, 'KO01')).map(d => d.code)).toEqual(['scope-count-mismatch']);
  });
});

describe('the findings, the samples of the start record\'s reproduction (D1)', () => {
  const r = rules();

  it('DD-279: L09 reports the bracket that is no instantiation id and reads the other codes of its row', () => {
    const page = whole([['0.2', 'X1（说明）、X2（`kalyx/0.2/V00`）', '2']]);
    expect(at(tableProblems('plans/kalyx-target-scope.md', parseMd(page), r, false), lineOf(page, '| 0.2 |'))).toEqual([
      'spec-cell-value L09: column 代码 (代码列表): "说明" in the bracket after X1 is no instantiation id (the bracket after a code holds instantiation ids only, separated by 、)',
    ]);
    const read = parseKalyxScope(page, 'plans/kalyx-target-scope.md', ctx, undefined, KALYX);
    const x1 = read.items.find(i => i.id === 'scope:kalyx:X1'), x2 = read.items.find(i => i.id === 'scope:kalyx:X2');
    expect(x1?.cells).toBeUndefined();
    expect(x2?.cells?.landing).toEqual([{ items: [{ kind: 'version', text: '0.2', versions: ['kalyx@0.2'] }], versions: ['kalyx@0.2'], instantiatedAs: ['kalyx/0.2/V00'] }]);
    // The entry's versions and ids are its cells' (koine/0.3/A02/T01 item 25): none for X1.
    expect([x1?.versions, x2?.versions, x2?.instantiatedAs]).toEqual([[], ['kalyx@0.2'], ['kalyx/0.2/V00']]);
  });

  it('DD-283: T37 and L11 report a bracket after a code; L11 does not read that 代码 cell, its other cells read', () => {
    const codes = ['# krepi 目标全集', '', '## 代码目录', '', '### KO 内核对象', '',
      ...table(['代码', '名称', '所挂条目', '验证等级', '落点'], [['KO01', 'n', '每版例行（x）', 'A3', '0.2'], ['KO02', 'n', '每版例行（x）', 'A3', '0.2']]),
      '## 代码清单', '', ...table(['版本', '代码', '个数'], [['0.2', 'KO01（说明）、KO02', '2'], ['0.3', 'KOX', '1']])].join('\n');
    const gateCodes = tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false);
    expect(at(gateCodes, lineOf(codes, '| 0.2 |'))).toEqual([
      'spec-cell-value T37: column 代码 (代码列表): KO01 is followed by a bracket (the codes of this column take none)',
    ]);
    // The control row is judged as before.
    expect(at(gateCodes, lineOf(codes, '| 0.3 |'))).toEqual(['spec-cell-value T37: column 代码 (代码列表): "KOX" is not a list of codes']);
    const items = ['# kyto 目标全集', '', '## 条目', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'], [
      ['甲', 'x', 'S01（说明）、S02', 'N01', '—', '横握 0.1；翻盖 —；共用 —', '未实例化'], ['乙', 'x', 'SX', 'N02', '—', '横握 0.1；翻盖 —；共用 —', '未实例化']])].join('\n');
    const gate = tableProblems('plans/kyto-target-scope.md', parseMd(items), r, false);
    expect(at(gate, lineOf(items, '| 甲 |'))).toEqual(['spec-cell-value L11: column 代码 (代码列表): S01 is followed by a bracket (the codes of this column take none)']);
    expect(at(gate, lineOf(items, '| 乙 |'))).toEqual(['spec-cell-value L11: column 代码 (代码列表): "SX" is not a list of codes']);
    const read = parseKytoScope(items, 'plans/kyto-target-scope.md', ctx, KYTO);
    const cells = read.items.find(i => i.id === 'scope:kyto:甲')?.cells;
    expect([cells?.codes, Object.keys(cells ?? {}).sort()]).toEqual([undefined, ['lines', 'prerequisites', 'state', 'versions']]);
  });

  it('DD-284: L09\'s version cell is a version of the value type 版本; one the gate reports leaves its row unread', () => {
    const page = whole([['0.3 之后', 'G1、G2', '2'], ['0.3', 'G3', '1']]);
    expect(at(tableProblems('plans/kalyx-target-scope.md', parseMd(page), r, false), lineOf(page, '| 0.3 之后 |'))).toEqual([
      'spec-cell-value L09: column 版本 (版本): "0.3 之后" is not a version',
    ]);
    const read = parseKalyxScope(page, 'plans/kalyx-target-scope.md', ctx, undefined, KALYX);
    const cells = (code: string) => read.items.find(i => i.id === `scope:kalyx:${code}`)?.cells;
    expect([cells('G1'), cells('G2'), cells('G3')?.versions]).toEqual([undefined, undefined, ['kalyx@0.3']]);
    expect(read.items.find(i => i.id === 'scope:kalyx:G1')?.versions).toEqual([]);
  });
});

describe('the gate\'s 个数 (T37, L09) counts the codes outside brackets, nested ones too, as the reading\'s check does', () => {
  const r = rules();

  it('T37 KO01（a（b）、c）、KO02 and L09 B1（a（b）、c）、B2 are two codes: the cell\'s one problem and no 个数 problem', () => {
    const cell = 'KO01（a（b）、c）、KO02';
    const codes = krepiPage(cell, '2');
    expect(at(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false), lineOf(codes, '| 0.2 |'))).toEqual([
      'spec-cell-value T37: column 代码 (代码列表): KO01 is followed by a bracket (the codes of this column take none)',
    ]);
    // The reading's check of 代码清单 lists the same two, the codes landing in 0.2.
    const read = parseKrepiCodes(codes, 'plans/krepi-target-codes.md', ctx, cellReading('krepi', KREPI));
    expect(read.diagnostics.filter(d => d.src?.line === lineOf(codes, '| 0.2 |')).map(d => d.code)).toEqual([]);
    const page = whole([['0.3', 'B1（a（b）、c）、B2', '2']]);
    expect(at(tableProblems('plans/kalyx-target-scope.md', parseMd(page), r, false), lineOf(page, '| 0.3 |'))).toEqual([
      'spec-cell-value L09: column 代码 (代码列表): "a（b）" in the bracket after B1 is no instantiation id (the bracket after a code holds instantiation ids only, separated by 、)',
    ]);
  });

  it('a 个数 other than the codes outside brackets is reported (the control of the case above)', () => {
    const codes = krepiPage('KO01（a（b）、c）、KO02', '3');
    expect(at(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false), lineOf(codes, '| 0.2 |')).filter(p => p.startsWith('spec-cell-constraint'))).toEqual([
      'spec-cell-constraint T37: 个数 3, 2 codes listed',
    ]);
    const page = whole([['0.3', 'B1（a（b）、c）、B2', '3']]);
    expect(at(tableProblems('plans/kalyx-target-scope.md', parseMd(page), r, false), lineOf(page, '| 0.3 |')).filter(p => p.startsWith('spec-cell-constraint'))).toEqual([
      'spec-cell-constraint L09: 个数 3, 2 codes listed',
    ]);
  });
});

describe('the spec\'s code list columns: only L09\'s takes a bracket after a code (the gate\'s CODE_LIST_NOTES_TYPE)', () => {
  const REAL_SPEC = readFileSync(join(ROOT, 'docs/governance/metadata.md'), 'utf8');
  /** The columns of value type 代码列表 on a spec page, as `<type> <column>`, and the types whose 说明 cell of one writes 实例化编号的括注. */
  const codeLists = (page: string) => {
    const cols = [...parseTableSpec(page, parseCtx('0'.repeat(40))).spec!.types.values()]
      .flatMap(t => t.columns.filter(c => c.valueType === '代码列表').map(c => ({ id: t.id, name: c.name, note: c.note })));
    return { columns: cols.map(c => `${c.id} ${c.name}`).sort(), notes: cols.filter(c => c.note.includes('实例化编号的括注')).map(c => c.id) };
  };

  for (const [label, page] of [['docs/governance/metadata.md', REAL_SPEC], ['the fixture', SPEC]]) {
    it(`${label}: 代码列表 is the 代码 column of T37, L09 and L11, and only L09's 说明 cell writes 实例化编号的括注`, () => {
      expect(codeLists(page)).toEqual({ columns: ['L09 代码', 'L11 代码', 'T37 代码'], notes: ['L09'] });
    });
  }

  it('the gate takes a bracket after a code in the type whose 说明 cell writes so', () => {
    expect([CODE_LIST_NOTES_TYPE]).toEqual(codeLists(REAL_SPEC).notes);
  });
});
