// kyto's code catalogue (plans/kyto-target-scope.md ## 代码目录) read as code entries, and the
// `codes` of the target research matched to them in both directions (sources/plans-scope.ts parseKytoScope;
// sources/front-matter.ts; the krepi and kosmo groups are in tests/records/docs-front-matter.test.ts). Fixtures (tests/fixtures/plans/), copied from koine at 0523d760:
// - kyto-target-scope-codes-excerpt.md: plans/kyto-target-scope.md lines 1 and 90 (the title and
//   ## 条目), 94–95, 110, 112 and 124 (the 条目 table header and the rows HIL 首版, HIL 的 CM5 板型
//   and HIL 工具的验证与维护), 126, 128, 130, 132 and 134–138 (## 代码目录, its lead, the S domain
//   and the rows S01–S03), 147 (S12), 150, 152 and 154–156 (the K domain and K01), 691, 693 and
//   695–699 (## 拆分的代码 and the rows S01–S03), 709 (K01), 821 and 823 (## 覆盖核对 and ### 代码清单),
//   then the first sentence of line 825 with its total reduced to the 5 codes of the excerpt;
// - kyto-research-s-display-excerpt.md: docs/research/kyto-target/s-display.md lines 1–8 (the front
//   matter, its codes reduced to S01–S03, and the title), 76, 78, 171 and 266 (## 子功能 and the
//   headings of S01–S03).
// kyto-target-scope-excerpt.md (lines 1–38 at c7bdb98, before ADR-0041) has no 代码目录.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Diagnostic } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { ResearchGroup } from '../../extractor/lib/metadata.ts';
import { parseCodeScope, parseKytoScope, scopeRelations } from '../../extractor/sources/plans-scope.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';
import { parseTableSpec, tableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { check } from '../records/front-matter-harness.ts';

const SHA = '0523d76030d9318b69f775311dbe602d131a3954';
const ctx = parseCtx(SHA);
const SCOPE = 'plans/kyto-target-scope.md';
const RESEARCH = 'docs/research/kyto-target/s-display.md';
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const catalogue = fixture('kyto-target-scope-codes-excerpt.md');
const research = fixture('kyto-research-s-display-excerpt.md');
/** `text` with each [from, to] replaced once; fails when `from` is not in it. */
const edit = (text: string, ...pairs: [string, string][]) => pairs.reduce((t, [from, to]) => {
  expect(t).toContain(from);
  return t.replace(from, to);
}, text);
/** kyto's version ids in its version table's order, which the landings are read against. */
const ORDER = [...['0.1', '0.2', '0.3', '0.4', '0.5', '1.0', '1.1'].map(v => `kyto@${v}`), 'kyto@1.0+'];
const codesOf = (es: readonly { code?: string }[]) => es.filter(e => e.code).map(e => e.code);
/** The warnings of the excerpt's three entries, whose 代码 cells name codes it left out of the catalogue. */
const UNKNOWN = [7, 8, 9].map(n => `warning scope-code-unknown ${n}`);
const brief = (ds: readonly Diagnostic[]) => ds.map(d => `${d.level} ${d.code} ${d.src?.line ?? '-'}`);

describe('kyto code catalogue (## 代码目录)', () => {
  it('reads each row as a code entry, its versions those of its split parts, else of its landing (0.1\'s DD-112)', () => {
    const r = parseKytoScope(catalogue, SCOPE, ctx, ORDER);
    expect(codesOf(r.items)).toEqual(['S01', 'S02', 'S03', 'S12', 'K01']);
    expect(r.items.find(i => i.code === 'S01')).toEqual({
      id: 'scope:kyto:S01', kind: 'scope-item', title: 'S01 屏的类型与技术取舍', project: 'kyto', name: 'S01', code: 'S01',
      summary: '屏的类型与技术取舍', domain: 'S 显示',
      research: { path: RESEARCH, anchor: 's01-屏的类型与技术取舍' },
      // The 拆分的代码 cell is the text; 落点 is kept as written.
      text: '横握 0.1：选型（`kyto/0.1/E00/T00`）；翻盖 0.1：选型（`kyto/0.1/E00/T03`）',
      landing: '0.1', version: 'kyto@0.1', versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T00', 'kyto/0.1/E00/T03'], prerequisites: [], src: ctx.src(SCOPE, 21),
      // 三格 read into `cells` (koine/0.3/A02/T00 inventory no 68).
      cells: {
        landing: [{ items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], versions: ['kyto@0.1'] }],
        split: [
          { line: '横握', items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], name: '选型', versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T00'] },
          { line: '翻盖', items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], name: '选型', versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T03'] },
        ],
        versions: ['kyto@0.1'],
      },
    });
    // Without a 拆分的代码 row the text is the name.
    expect(r.items.find(i => i.code === 'S12')).toMatchObject({ text: '户外可读显示变体', landing: '1.0 之后', versions: ['kyto@1.0+'] });
    expect(r.items.find(i => i.code === 'K01')).toMatchObject({
      title: 'K01 键位与布局', domain: 'K 键盘与按键机构', research: { path: 'docs/research/kyto-target/k-keyboard.md', anchor: 'k01-键位与布局' },
    });
    expect(r.items.filter(i => i.code).every(i => !('level' in i))).toBe(true);
    // The entries name codes the excerpt left out: one warning each, nothing else.
    expect(brief(r.diagnostics)).toEqual(UNKNOWN);
  });

  it('reads the 「name」 items and their edges the same without the codes, and their 代码 cells as the catalogue\'s codes (0.1\'s DD-112)', () => {
    const r = parseKytoScope(catalogue, SCOPE, ctx);
    const withoutCatalogue = parseKytoScope(catalogue.replace(/## 代码目录[\s\S]*?(?=## 拆分的代码)/, ''), SCOPE, ctx);
    expect(codesOf(withoutCatalogue.items)).toEqual([]);
    const named = r.items.filter(i => !i.code);
    expect(r.items).toHaveLength(named.length + 5);
    const without = (items: typeof named) => items.map(i => ({ ...i, codes: undefined }));
    expect(without(named)).toEqual(without(withoutCatalogue.items));
    expect(named.map(i => i.name)).toEqual(['HIL 首版', 'HIL 的 CM5 板型', 'HIL 工具的验证与维护']);
    // None of them names a code of the excerpt; one that does links it.
    expect(named.map(i => i.codes)).toEqual([[], [], []]);
    const cell = catalogue.split('\n')[6].split(' | ')[2];
    const one = parseKytoScope(edit(catalogue, [` | ${cell} | `, ' | S01、K01、S99 | ']), SCOPE, ctx, ORDER);
    expect(one.items[0]).toMatchObject({ name: 'HIL 首版', codes: ['scope:kyto:S01', 'scope:kyto:K01'] });
    const edges = (items: typeof r.items) => scopeRelations(items, id => items.some(i => i.id === id)).map(e => `${e.kind} ${e.from} → ${e.to}`);
    // The excerpt's 前提 cells are of before the migration (「HIL 首版」 without its project): nothing is read of them.
    expect(edges(r.items)).toEqual([]);
    const migrated = edit(catalogue, ['| 「HIL 首版」 | 横握', '| 前提：kyto「HIL 首版」 | 横握']);
    for (const text of [migrated, migrated.replace(/## 代码目录[\s\S]*?(?=## 拆分的代码)/, '')]) {
      expect(edges(parseKytoScope(text, SCOPE, ctx, ORDER).items)).toEqual(['version-prereq scope:kyto:HIL 工具的验证与维护 → scope:kyto:HIL 首版']);
    }
  });

  it('reads codes only where ## 代码目录 is: none and nothing reported at c7bdb98', () => {
    const before = fixture('kyto-target-scope-excerpt.md');
    // c7bdb98 is a version in history: its 条目 table has the old header (lib/legacy.ts).
    const old = parseKytoScope(before, SCOPE, ctx, ORDER, true);
    expect(old.items).toHaveLength(16);
    expect(codesOf(old.items)).toEqual([]);
    expect(old.diagnostics).toEqual([]);
    // The same commit with the catalogue sections after it has the codes.
    const added = parseKytoScope(`${before}\n${catalogue.slice(catalogue.indexOf('## 代码目录'))}`, SCOPE, ctx, ORDER, true);
    expect(added.items).toHaveLength(16 + 5);
    expect(codesOf(added.items)).toEqual(['S01', 'S02', 'S03', 'S12', 'K01']);
  });

  it('reports each row it cannot read, or not fully, once', () => {
    const s01 = catalogue.split('\n')[20];
    const r = parseKytoScope(edit(catalogue,
      // K's table has another header: none of its rows (K01 and an added K02, lines 33 and 34) is read.
      ['| 代码 | 名称 | 归属 | 落点 |\n| --- | --- | --- | --- |\n| [K01]', '| 代码 | 名称 | 归属 | 版本 |\n| --- | --- | --- | --- |\n| [K01]'],
      ['| 0.1、0.2、0.3、0.4、0.5、1.0、1.1 |', '| 0.1、0.2、0.3、0.4、0.5、1.0、1.1 |\n| [K02](../docs/research/kyto-target/k-keyboard.md#k02-按键开关类型寿命与手感) | 按键开关：类型、寿命与手感 | 两线各一份 | 0.1、0.2、0.4、0.5、1.0、1.1 |'],
      // Not a code (line 24): two letters, which scripts/check_metadata.py would take.
      ['| [S12](', '| [SS12]('],
      // S01 again (line 25): the first row is kept.
      ['户外可读显示变体 | 两线共用（条件内容） | 1.0 之后 |', `户外可读显示变体 | 两线共用（条件内容） | 1.0 之后 |\n${s01}`],
      // No link (line 22), a link outside docs/research/ (line 23): read without research.
      ['| [S02](../docs/research/kyto-target/s-display.md#s02-显示接口与驱动路径) |', '| S02 |'],
      ['| [S03](../docs/research/kyto-target/s-display.md#s03-分辨率像素格式与刷新局部更新) |', '| [S03](../docs/governance/metadata.md#代码) |'],
      ['清单共 5 个代码', '清单共 3 个代码'],
    ), SCOPE, ctx);
    expect(codesOf(r.items)).toEqual(['S01', 'S02', 'S03']);
    expect(r.items.find(i => i.code === 'S01')!.src).toEqual(ctx.src(SCOPE, 21));
    expect(r.items.filter(i => i.code && i.code !== 'S01').map(i => i.research)).toEqual([undefined, undefined]);
    expect(brief(r.diagnostics)).toEqual([...UNKNOWN,
      'warning scope-code-research 22', 'warning scope-code-research 23', 'warning scope-code 24', 'warning scope-duplicate 25',
      'warning table-header-drift 33', 'warning table-header-drift 34',
    ]);
    const drift = `${SCOPE}: a row of a | 代码 | 名称 | 归属 | 版本 | table under ## 代码目录, expected | 代码 | 名称 | 归属 | 落点 |; not read`;
    expect(r.diagnostics.slice(UNKNOWN.length).map(d => d.message)).toEqual([
      `${SCOPE}: S02 links no file under docs/research/; read without a research section`,
      `${SCOPE}: S03 links no file under docs/research/; read without a research section`,
      `${SCOPE}: "SS12" is not a code`,
      `${SCOPE}: scope:kyto:S01 appears twice`,
      drift, drift,
    ]);
  });

  it('reports a section without code tables and a stated total that differs, once per page', () => {
    const noTable = parseKytoScope(edit(catalogue,
      ['| 代码 | 名称 | 归属 | 落点 |', '| 编号 | 名称 | 归属 | 落点 |'], ['| 代码 | 名称 | 归属 | 落点 |', '| 名称 | 代码 | 归属 | 落点 |'],
      ['清单共 5 个代码。', ''],
    ), SCOPE, ctx);
    // Tables whose first header is not 代码 (even with a 代码 column) are not code tables: not read, their rows not reported.
    expect(codesOf(noTable.items)).toEqual([]);
    expect(brief(noTable.diagnostics)).toEqual(['warning table-header-drift 11']);
    expect(noTable.diagnostics[0].message).toBe(`${SCOPE}: no | 代码 | 名称 | 归属 | 落点 | tables under ## 代码目录`);
    const total = parseKytoScope(edit(catalogue, ['清单共 5 个代码', '清单共 6 个代码']), SCOPE, ctx);
    expect(codesOf(total.items)).toHaveLength(5);
    expect(total.diagnostics.slice(UNKNOWN.length).map(d => [d.level, d.code, d.message])).toEqual([['warning', 'scope-count-mismatch', `${SCOPE}: states 6 codes, found 5`]]);
  });
});

describe('kyto target research codes against the code table', () => {
  // The checks moved to sources/front-matter.ts (koine/0.3/A01/T00 batch 2): the code table is the section the
  // group's 代码表 cell links (DD-158), a code what kyto's code shapes match (DD-149).
  const groups: ResearchGroup[] = [
    { dir: 'docs/research/kosmo-target/', project: 'kosmo', codeTable: { path: 'plans/kosmo-target-scope.md', anchor: '代码目录' } },
    { dir: 'docs/research/kyto-target/', project: 'kyto', codeTable: { path: SCOPE, anchor: '代码目录' } },
  ];
  const all = (text: string, table = catalogue, gs = groups) => check({ [RESEARCH]: text, [SCOPE]: table }, { rules: { researchGroups: gs } })
    .filter(d => d.code === 'research-code-unmatched').map(d => d.message.replace(`${RESEARCH}:`, ''));
  const S12 = /^1: the code table of kyto \(plans\/kyto-target-scope\.md:\d+\) links S12 to this document, but codes does not list it$/;

  it('maps each code of the file to the row that links its section', () => {
    expect(all(research)).toEqual([expect.stringMatching(S12)]);
    // A level-2 heading is a code section too.
    expect(all(edit(research, ['### S01 ', '## S01 ']))).toEqual([expect.stringMatching(S12)]);
  });

  it('reports a code without a row', () => {
    const text = edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S02, S03, S04]'], ['### S03 分辨率、像素格式与刷新、局部更新', '### S03 分辨率、像素格式与刷新、局部更新\n\n### S04 背光与亮度控制']);
    expect(all(text)).toContain('1: codes: S04 is missing from the code table of kyto (plans/kyto-target-scope.md#代码目录)');
  });

  it('reports a row that links another file or another anchor, and a code row without a link', () => {
    const table = edit(catalogue,
      ['| [S01](../docs/research/kyto-target/s-display.md#s01-', '| [S01](../docs/research/kyto-target/k-keyboard.md#s01-'],
      ['s-display.md#s02-显示接口与驱动路径)', 's-display.md#s02-显示接口)'],
      ['| [S03](../docs/research/kyto-target/s-display.md#s03-分辨率像素格式与刷新局部更新) |', '| S03 |']);
    const found = all(research, table);
    expect(found).toContainEqual(expect.stringMatching(/^1: codes: the code table entry of S01 \(plans\/kyto-target-scope\.md:\d+\) links docs\/research\/kyto-target\/k-keyboard\.md#s01-屏的类型与技术取舍, not the section S01 of this document$/));
    expect(found).toContainEqual(expect.stringMatching(/^1: codes: the code table entry of S02 .* links docs\/research\/kyto-target\/s-display\.md#s02-显示接口, not the section S02/));
    expect(found).toContain('1: codes: S03 is missing from the code table of kyto (plans/kyto-target-scope.md#代码目录)');
  });

  it('reports a code the file has no section for', () => {
    // Listing S12 ends the other direction; its row then links a section the file lacks.
    const s12 = all(edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S02, S03, S12]']));
    expect(s12).toContain('1: codes lists S12, but the body has no code section S12');
    expect(s12.filter(m => S12.test(m))).toEqual([]);
    // A level-4 heading is no code section, nor is a heading whose first word only begins with the code.
    const deeper = edit(research, ['### S02 显示接口与驱动路径', '#### S02 显示接口与驱动路径'], ['### S03 分辨率', '### S03x 分辨率']);
    expect(all(deeper).filter(m => m.includes('body has no'))).toEqual(['S02', 'S03'].map(c => `1: codes lists ${c}, but the body has no code section ${c}`));
  });

  it('checks a group only when the group table gives it a code table', () => {
    const off = edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S99]']);
    expect(all(off).filter(m => m.includes('S99 is missing'))).toHaveLength(1);
    const noTable = groups.map(g => (g.project === 'kyto' ? { dir: g.dir, project: g.project } : g));
    expect(all(off, catalogue, noTable).filter(m => m.includes('code table'))).toEqual([]);
  });
});

// DD-149: a code of a code catalogue is what the code shapes of its project's row in the project key table match
// (lib/vocab.ts codeShape), not a pattern of the extractor's own; a shape changed in the page alone is read.
describe('code shapes from the project key table', () => {
  const kosmo = ['# kosmo 目标全集', '', '## 代码目录', '', '### C 控件', '', '| 代码 | 名称 | 落点 |', '| --- | --- | --- |',
    '| [C1](../docs/research/kosmo-target/c-controls.md#c1-基础控件集) | 基础控件集 | 0.1 |', ''].join('\n');
  const codes = (spec?: TableSpec) => withTableSpec(spec ?? tableSpec(), () => parseCodeScope('kosmo', kosmo, 'plans/kosmo-target-scope.md', ctx));
  it('reads a kosmo code by the shape the page gives it', () => {
    // [A-Z]{1}[0-9]{2}: C1 is no code.
    expect(codesOf(codes().items)).toEqual([]);
    expect(codes().diagnostics.map(d => d.code)).toContain('scope-code');
    const page = SPEC_PAGE_TEXT.replace('| `kosmo` | kosmo | `UD` | `U` | `F`、`P`、`V` | `[A-Z]{1}[0-9]{2}` |', '| `kosmo` | kosmo | `UD` | `U` | `F`、`P`、`V` | `[A-Z]{1}[0-9]{1,2}` |');
    expect(page).not.toBe(SPEC_PAGE_TEXT);
    expect(codesOf(codes(parseTableSpec(page, ctx).spec).items)).toEqual(['C1']);
  });
});

// DD-158: the krepi code catalogue is read whether or not plans/krepi-target-scope.md is there.
describe('the krepi code catalogue without the scope page', () => {
  it('reads the codes and still reports the missing page', () => {
    const codes = ['# krepi 目标全集：代码目录', '', '## 代码目录', '', '### KO 内核对象', '', '| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |', '| --- | --- | --- | --- | --- |',
      '| [KO01](../docs/research/krepi-target/ko-objects.md#ko01-对象接入) | 对象接入 | — | — | 0.2 |', ''].join('\n');
    const part = parsePlans({ 'plans/krepi-target-codes.md': codes }, ctx);
    expect(part.entities.filter(e => e.kind === 'scope-item' && e.project === 'krepi').map(e => e.id)).toEqual(['scope:krepi:KO01']);
    expect(part.diagnostics.filter(d => d.code === 'plan-missing').map(d => d.message)).toContain('plans/krepi-target-scope.md is missing');
  });
});
