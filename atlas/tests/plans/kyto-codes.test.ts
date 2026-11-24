// kyto's code catalogue (plans/kyto-target-scope.md ## 代码目录) read as code entries, and the
// `codes` of the kyto target research matched to them (sources/plans-scope.ts: parseKytoScope,
// kytoResearchCodes). Fixtures (tests/fixtures/plans/), copied from koine at 0523d760:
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
import type { Diagnostic, Entity } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { ResearchGroup } from '../../extractor/lib/metadata.ts';
import { parseDoc } from '../../extractor/sources/docs.ts';
import { kytoResearchCodes, parseKytoScope, scopeRelations } from '../../extractor/sources/plans-scope.ts';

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
const codesOf = (es: readonly { code?: string }[]) => es.filter(e => e.code).map(e => e.code);
const brief = (ds: readonly Diagnostic[]) => ds.map(d => `${d.level} ${d.code} ${d.src?.line ?? '-'}`);

describe('kyto code catalogue (## 代码目录)', () => {
  it('reads each row as a code entry without versions', () => {
    const r = parseKytoScope(catalogue, SCOPE, ctx);
    expect(codesOf(r.items)).toEqual(['S01', 'S02', 'S03', 'S12', 'K01']);
    expect(r.items.find(i => i.code === 'S01')).toEqual({
      id: 'scope:kyto:S01', kind: 'scope-item', title: 'S01 屏的类型与技术取舍', project: 'kyto', name: 'S01', code: 'S01',
      summary: '屏的类型与技术取舍', domain: 'S 显示',
      research: { path: RESEARCH, anchor: 's01-屏的类型与技术取舍' },
      // The 拆分的代码 cell is the text; 落点 is kept as written and read as no version.
      text: '横握 0.1：选型（`kyto/0.1/E00/T00`）；翻盖 0.1：选型（`kyto/0.1/E00/T03`）',
      landing: '0.1', versions: [], prerequisites: [], src: ctx.src(SCOPE, 21),
    });
    // Without a 拆分的代码 row the text is the name; "1.0 之后" is no version either.
    expect(r.items.find(i => i.code === 'S12')).toMatchObject({ text: '户外可读显示变体', landing: '1.0 之后', versions: [] });
    expect(r.items.find(i => i.code === 'K01')).toMatchObject({
      title: 'K01 键位与布局', domain: 'K 键盘与按键机构', research: { path: 'docs/research/kyto-target/k-keyboard.md', anchor: 'k01-键位与布局' },
    });
    expect(r.items.filter(i => i.code).every(i => !('version' in i) && !('level' in i))).toBe(true);
    expect(r.diagnostics).toEqual([]);
  });

  it('leaves the 「name」 items and their edges as they were read without the codes', () => {
    const r = parseKytoScope(catalogue, SCOPE, ctx);
    const withoutCatalogue = parseKytoScope(catalogue.replace(/## 代码目录[\s\S]*?(?=## 拆分的代码)/, ''), SCOPE, ctx);
    expect(codesOf(withoutCatalogue.items)).toEqual([]);
    const named = r.items.filter(i => !i.code);
    expect(r.items).toHaveLength(named.length + 5);
    expect(named).toEqual(withoutCatalogue.items);
    // The 代码 column of the 条目 table stays unread.
    expect(named.map(i => [i.name, i.codes, i.codeParts])).toEqual([
      ['HIL 首版', undefined, undefined], ['HIL 的 CM5 板型', undefined, undefined], ['HIL 工具的验证与维护', undefined, undefined],
    ]);
    const edges = (items: typeof r.items) => scopeRelations(items, id => items.some(i => i.id === id));
    expect(edges(r.items)).toEqual(edges(withoutCatalogue.items));
    expect(edges(r.items).map(e => `${e.kind} ${e.from} → ${e.to}`)).toEqual([
      'version-prereq scope:kyto:HIL 的 CM5 板型 → scope:kyto:HIL 首版', 'version-prereq scope:kyto:HIL 工具的验证与维护 → scope:kyto:HIL 首版',
    ]);
  });

  it('reads codes only where ## 代码目录 is: none and nothing reported at c7bdb98', () => {
    const before = fixture('kyto-target-scope-excerpt.md');
    const old = parseKytoScope(before, SCOPE, ctx, 'kyto@0.2+');
    expect(old.items).toHaveLength(16);
    expect(codesOf(old.items)).toEqual([]);
    expect(old.diagnostics).toEqual([]);
    // The same commit with the catalogue sections after it has the codes.
    const added = parseKytoScope(`${before}\n${catalogue.slice(catalogue.indexOf('## 代码目录'))}`, SCOPE, ctx, 'kyto@0.2+');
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
    expect(brief(r.diagnostics)).toEqual([
      'warning scope-code-research 22', 'warning scope-code-research 23', 'warning scope-code 24', 'warning scope-duplicate 25',
      'warning table-header-drift 33', 'warning table-header-drift 34',
    ]);
    const drift = `${SCOPE}: a row of a | 代码 | 名称 | 归属 | 版本 | table under ## 代码目录, expected | 代码 | 名称 | 归属 | 落点 |; not read`;
    expect(r.diagnostics.map(d => d.message)).toEqual([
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
    expect(total.diagnostics.map(d => [d.level, d.code, d.message])).toEqual([['warning', 'scope-count-mismatch', `${SCOPE}: states 6 codes, found 5`]]);
  });
});

describe('kyto target research codes against the code entries', () => {
  const groups: ResearchGroup[] = [
    { dir: 'docs/research/kosmo-target/', project: 'kosmo', codeTable: { path: 'plans/kosmo-target-scope.md', anchor: '代码目录' } },
    { dir: 'docs/research/kyto-target/', project: 'kyto', codeTable: { path: SCOPE, anchor: '代码目录' } },
  ];
  const doc = (text: string, path = RESEARCH): Entity => parseDoc(path, text, ctx, undefined, { researchGroups: groups }).doc;
  const entries = (text = catalogue) => parseKytoScope(text, SCOPE, ctx).items;
  const unmatched = (docs: Entity[], items: Entity[] = entries()) => kytoResearchCodes(docs, items, groups).map(d => {
    expect([d.level, d.code, d.src?.path]).toEqual(['warning', 'research-code-unmatched', RESEARCH]);
    return d.message;
  });

  it('maps each code of the file to the entry that links its section', () => {
    expect(unmatched([doc(research)])).toEqual([]);
    // A level-2 heading is a code section too.
    expect(unmatched([doc(edit(research, ['### S01 ', '## S01 ']))])).toEqual([]);
  });

  it('reports a code without an entry', () => {
    // S04 is listed twice: one warning per file and code.
    const text = edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S02, S03, S04, S04]'], ['### S03 分辨率、像素格式与刷新、局部更新', '### S03 分辨率、像素格式与刷新、局部更新\n\n### S04 背光与亮度控制']);
    expect(unmatched([doc(text)])).toEqual([`${RESEARCH}: codes lists S04, but there is no code entry scope:kyto:S04`]);
  });

  it('reports an entry that links another file, another anchor or no research section', () => {
    const items = entries(edit(catalogue,
      ['| [S01](../docs/research/kyto-target/s-display.md#s01-', '| [S01](../docs/research/kyto-target/k-keyboard.md#s01-'],
      ['s-display.md#s02-显示接口与驱动路径)', 's-display.md#s02-显示接口)'],
      ['| [S03](../docs/research/kyto-target/s-display.md#s03-分辨率像素格式与刷新局部更新) |', '| S03 |'],
    ));
    expect(unmatched([doc(research)], items)).toEqual([
      `${RESEARCH}: codes lists S01, but scope:kyto:S01 links another file (docs/research/kyto-target/k-keyboard.md#s01-屏的类型与技术取舍)`,
      `${RESEARCH}: codes lists S02, but scope:kyto:S02 links another anchor (${RESEARCH}#s02-显示接口, the section is #s02-显示接口与驱动路径)`,
      `${RESEARCH}: codes lists S03, but scope:kyto:S03 links no research section`,
    ]);
  });

  it('reports a code the file has no section for', () => {
    // S12's entry links s-display.md#s12-户外可读显示变体; the excerpt has no S12 heading.
    const text = edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S02, S03, S12]']);
    expect(unmatched([doc(text)])).toEqual([`${RESEARCH}: codes lists S12, but the file has no section for S12 (a level-2 or level-3 heading that starts with it)`]);
    // A level-4 heading is no code section, nor is a heading whose first word only begins with the code.
    const deeper = edit(research, ['### S02 显示接口与驱动路径', '#### S02 显示接口与驱动路径'], ['### S03 分辨率', '### S03x 分辨率']);
    expect(unmatched([doc(deeper)])).toEqual(['S02', 'S03'].map(c => `${RESEARCH}: codes lists ${c}, but the file has no section for ${c} (a level-2 or level-3 heading that starts with it)`));
  });

  it('checks only the kyto group, and only with the group table', () => {
    const kosmo = doc(research.replace('codes: [S01, S02, S03]', 'codes: [S01, S99]'), 'docs/research/kosmo-target/s-display-server.md');
    expect(kytoResearchCodes([kosmo], entries(), groups)).toEqual([]);
    const off = doc(edit(research, ['codes: [S01, S02, S03]', 'codes: [S01, S99]']));
    expect(unmatched([off])).toHaveLength(1);
    expect(kytoResearchCodes([off], entries(), undefined)).toEqual([]);
    expect(kytoResearchCodes([off], entries(), groups.filter(g => g.project !== 'kyto'))).toEqual([]);
  });
});
