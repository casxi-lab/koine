// The three cells and the entry references of the target scopes read by the spec's 三格的文法 (docs/governance/
// metadata.md; ADR-0078, OD-D185 questions 6–10) into `cells` of each entry (shared/model.ts ScopeCells) and the T36
// edges' `entries`: koine/0.3/A02/T00 batch 3, inventory no 34–69 of progress/data/koine-0.3/a02-t00-inventory.tsv,
// one case each, named by it (no 71 in tests/plans/plan-columns.test.ts and tests/stages). A cell written as the grammar says, as a whole, is read; one that is not leaves its field
// out (OD-D319 question 4), and so are the versions, prerequisites and instantiation ids of the entry, which are the
// cells' alone (koine/0.3/A02/T01 item 25): each table case has a row of each writing. The pages are invented, written as the target scopes write them; the words of
// the grammar are those of the spec fixture (tests/lib/spec-setup.ts).

import { describe, expect, it } from 'vitest';
import type { EntityId, ProjectId, ScopeItem } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import { entryCodeProblems, landingProblems } from '../../extractor/lib/three-cells.ts';
import {
  krepiCrossProject, parseCodeScope, parseKalyxScope, parseKrepiScope, parseKytoScope,
} from '../../extractor/sources/plans-scope.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';

const SHA = 'f'.repeat(40);
const ctx = parseCtx(SHA);
const ids = (p: string, vs: string[]) => vs.map(v => `${p}@${v}`);
const KREPI = ids('krepi', ['0.1', '0.2', '0.3', '0.4', '0.5', '1.0']);
const KYTO = [...ids('kyto', ['0.1', '0.2', '0.3', '0.4', '0.5', '1.0', '1.1']), 'kyto@1.0+'];
const KALYX = [...ids('kalyx', ['0.1', '0.2', '0.3', '1.0']), 'kalyx@1.0+'];
const KOSMO = ids('kosmo', ['0.1', '0.2', '0.3', '0.4']);
const KOINE = ids('koine', ['0.1', '0.2', '0.3', '0.4']);

/** A Markdown table of `header` and `rows`. */
const table = (header: string[], rows: string[][]) => [`| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`), ''];
const L07 = ['代码', '名称', '各部分的落点'];

/** The entry of `id` among `items`; fails when there is none. */
function entry(items: readonly ScopeItem[], id: EntityId): ScopeItem {
  const e = items.find(i => i.id === id);
  expect(e, id).toBeDefined();
  return e!;
}

/** krepi's code catalogue (L01 under ## 代码目录, L07 under ## 拆分的代码). */
function krepiCodes(rows: string[][], split: string[][] = []): string {
  return ['# krepi 目标全集：代码目录', '', '## 代码目录', '', '### KO 对象与能力', '',
    ...table(['代码', '名称', '所挂条目', '验证等级', '落点'], rows), '## 拆分的代码', '', ...table(L07, split)].join('\n');
}
/** The krepi entries of a per-version page (L10) of version `v`, with the catalogue `codes`. */
function krepiItems(v: string, rows: string[][], codes = krepiCodes([['KO01', '对象表', '—', 'A2', '0.2'], ['KO02', '能力', '—', 'A2', '0.2'], ['KO03', '撤销', '—', 'A2', '0.3']])) {
  const page = [`# krepi 目标全集：${v}`, '', ...table(['条目', '内容', '代码', '覆盖需求', '承接的旧任务', '前提与待决定', '状态'], rows)].join('\n');
  return parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, { [`plans/krepi-target-v${v}.md`]: page }, codes, false, KREPI);
}
/** kyto's target scope: the 条目 table (L11), the code catalogue (L04) and the split codes (L07). */
function kyto(items: string[][], codes: string[][] = [], split: string[][] = []) {
  const text = ['# kyto 目标全集', '', '## 条目', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'], items),
    '## 代码目录', '', '### S 显示', '', ...table(['代码', '名称', '归属', '落点'], codes), '## 拆分的代码', '', ...table(L07, split)].join('\n');
  return parseKytoScope(text, 'plans/kyto-target-scope.md', ctx, KYTO);
}
/** kalyx's target scope: 地基组件 (L06), 旧项 (L05), 整体落点 (L09) and 拆分的代码 (L08). */
function kalyx(opts: { components?: string[][]; old?: string[][]; whole?: string[][]; split?: string[][] }) {
  const text = ['# kalyx 目标全集', '', '## 地基组件', '', ...table(['代码', '组件', '落点', '计划的首个生产调用者'], opts.components ?? []),
    '## 旧项', '', ...table(['代码', '冻结树中的能力', '落点'], opts.old ?? []),
    '## 整体落点', '', ...table(['版本', '代码', '个数'], opts.whole ?? []), '## 拆分的代码', '', ...table(['代码', '各部分的落点'], opts.split ?? [])].join('\n');
  return parseKalyxScope(text, 'plans/kalyx-target-scope.md', ctx, undefined, KALYX);
}
/** kosmo's (L02) and koine's (L03) code catalogues, with the split codes (L07). */
function codeScope(project: 'kosmo' | 'koine', rows: string[][], split: string[][] = []) {
  const header = project === 'kosmo' ? ['代码', '名称', '落点'] : ['代码', '名称', '内容', '落点'];
  const text = [`# ${project} 目标全集`, '', '## 代码目录', '', '### S 显示', '', ...table(header, rows), '## 拆分的代码', '', ...table(L07, split)].join('\n');
  return parseCodeScope(project, text, `plans/${project}-target-scope.md`, ctx, project === 'kosmo' ? KOSMO : KOINE);
}
/** How cells are read for `project` (plans-scope.ts cellReading), from the spec fixture. */
const reading = (project: ProjectId, versions: readonly EntityId[]) => ({ words: tableSpec()!.threeCells!, keys: tableSpec()!, project, versions });

describe('三格的表头：每种一例，新旧写法各一行 (no 34–45); an entry\'s versions are the ones its cells give (item 25, 0.3\'s DD-273)', () => {
  it('no 34: L01 krepi 的代码目录 — the landing (versions only) and 所挂条目 as entry references', () => {
    const r = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([
      ['KO01', '对象表', 'krepi「对象与能力」', 'A2', '0.2、0.3'],
      ['KO02', '能力', '「对象与能力」', 'A2', '0.2（余部见拆分的代码）'],
    ]), false, KREPI);
    const n = entry(r.items, 'scope:krepi:KO01'), o = entry(r.items, 'scope:krepi:KO02');
    expect(n.cells?.versions).toEqual(['krepi@0.2', 'krepi@0.3']);
    expect(n.cells?.attached).toEqual([{ project: 'krepi', names: ['对象与能力'], ids: ['scope:krepi:对象与能力'] }]);
    expect(o.cells).toBeUndefined();
    expect([n.versions, o.versions]).toEqual([['krepi@0.2', 'krepi@0.3'], []]);
  });

  it('no 35: L02 kosmo 的代码目录 — the landing read', () => {
    const r = codeScope('kosmo', [['S01', '协议', '0.1–0.3'], ['S02', '服务器', '0.2（暂定）']]);
    expect(entry(r.items, 'scope:kosmo:S01').cells?.versions).toEqual(['kosmo@0.1', 'kosmo@0.2', 'kosmo@0.3']);
    expect(entry(r.items, 'scope:kosmo:S02').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['kosmo@0.1', 'kosmo@0.2', 'kosmo@0.3'], []]);
  });

  it('no 36: L03 koine 的代码目录 — the landing with its instantiation ids in brackets', () => {
    const r = codeScope('koine', [
      ['M01', '文档模型', '类别', '0.1（`koine/0.1/G00/T00`）'],
      ['D05', '拆页', '复核', '0.2：复核 `koine/0.2/G00/T00`（ADR-0066 定拆）；实施 `koine/0.2/C00/T00`'],
    ]);
    expect(entry(r.items, 'scope:koine:M01').cells?.landing).toEqual([
      { items: [{ kind: 'version', text: '0.1', versions: ['koine@0.1'] }], versions: ['koine@0.1'], instantiatedAs: ['koine/0.1/G00/T00'] },
    ]);
    expect(entry(r.items, 'scope:koine:D05').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['koine@0.1'], []]);
  });

  it('reads no landing whose part name holds an instantiation id, and one whose part name only mentions an id in a bracket (DD-322)', () => {
    const r = codeScope('koine', [
      ['S01', '规则', '台账', '0.1：规则 `koine/0.1/G00/T00`'],
      ['S02', '格式', '台账', '0.1：格式（`koine/0.1/G00/T00`）'],
      ['S03', '看板', '台账', '0.2：看板（DD-01：`koine/0.1/G00/T00` 选定时提前）'],
    ]);
    expect(entry(r.items, 'scope:koine:S01').cells).toBeUndefined();
    const parts = (id: string) => entry(r.items, id).cells?.landing?.map(p => [p.name, p.versions, p.instantiatedAs ?? null]);
    expect(parts('scope:koine:S02')).toEqual([['格式', ['koine@0.1'], ['koine/0.1/G00/T00']]]);
    expect(parts('scope:koine:S03')).toEqual([['看板（DD-01：koine/0.1/G00/T00 选定时提前）', ['koine@0.2'], null]]);
    expect(r.items.map(i => i.versions)).toEqual([[], ['koine@0.1'], ['koine@0.2']]);
  });

  it('no 37: L04 kyto 的代码目录 — the landing read', () => {
    const r = kyto([], [['S01', '屏', '自研', '0.1'], ['S02', '背光', '自研', '0.1（选型之后）']]);
    expect(entry(r.items, 'scope:kyto:S01').cells).toEqual({ landing: [{ items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], versions: ['kyto@0.1'] }], versions: ['kyto@0.1'] });
    expect(entry(r.items, 'scope:kyto:S02').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['kyto@0.1'], []]);
  });

  it('no 38: L05 kalyx 的旧项 — the catalogue landing is the code\'s (OD-D185 question 10)', () => {
    const r = kalyx({ old: [['A0', '函数表达式', '0.2'], ['A1', '多项式', '0.2；`approx` 在 0.3']], whole: [['0.2', 'A0、A1', '2']] });
    expect(entry(r.items, 'scope:kalyx:A0').cells?.landing).toEqual([{ items: [{ kind: 'version', text: '0.2', versions: ['kalyx@0.2'] }], versions: ['kalyx@0.2'] }]);
    // A1's catalogue cell is not written so: nothing is read, not 整体落点's row in its place.
    expect(entry(r.items, 'scope:kalyx:A1').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['kalyx@0.2'], []]);
  });

  it('no 39: L06 kalyx 的地基组件 — a migrated code only in the catalogue is an entry (no scope-unplaced); an old one is still reported', () => {
    const r = kalyx({ components: [['ENG-VEC', '工程基座', '0.1：R02 向量；0.2 队首：全量导出', '测试设施'], ['ENG-DOC', '文档', '0.2（说明）', '文档']] });
    const n = entry(r.items, 'scope:kalyx:ENG-VEC');
    expect(n.cells?.versions).toEqual(['kalyx@0.1', 'kalyx@0.2']);
    expect(n.versions).toEqual(['kalyx@0.1', 'kalyx@0.2']);
    expect(r.items.some(i => i.id === 'scope:kalyx:ENG-DOC')).toBe(false);
    expect(r.diagnostics.map(d => d.code)).toEqual(['scope-unplaced']);
  });

  it('no 40: L07 拆分的代码 — each part read, krepi\'s with its attached entries', () => {
    const r = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes(
      [['KO01', '对象表', '—', 'A2', '0.2、0.3'], ['KO02', '能力', '—', 'A2', '0.2、0.3']],
      [['KO01', '对象表', '0.2：格式（krepi「对象与能力」本版）；0.3：撤销（krepi「对象与能力」余部）'], ['KO02', '能力', '格式 0.2；撤销 0.3']],
    ), false, KREPI);
    expect(entry(r.items, 'scope:krepi:KO01').cells?.split?.map(p => [p.name, p.versions, p.entries?.map(e => `${e.ids.join()} ${e.position}`)])).toEqual([
      ['格式', ['krepi@0.2'], ['scope:krepi:对象与能力 本版']], ['撤销', ['krepi@0.3'], ['scope:krepi:对象与能力 余部']],
    ]);
    expect(entry(r.items, 'scope:krepi:KO02').cells?.split).toBeUndefined();
  });

  it('no 41: L08 kalyx 的拆分的代码 — the parts read', () => {
    const r = kalyx({ split: [['X1', '0.1：切片；0.2：其余部分（`kalyx/0.2/F03`）'], ['X2', '0.1 切片；0.2 其余']] });
    expect(entry(r.items, 'scope:kalyx:X1').cells?.split?.map(p => [p.name, p.versions, p.instantiatedAs ?? null])).toEqual([
      ['切片', ['kalyx@0.1'], null], ['其余部分', ['kalyx@0.2'], ['kalyx/0.2/F03']],
    ]);
    expect(entry(r.items, 'scope:kalyx:X2').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['kalyx@0.1', 'kalyx@0.2'], []]);
  });

  it('no 42: L09 kalyx 的整体落点 — the version and each code\'s instantiation ids', () => {
    const r = kalyx({ whole: [['0.2', 'X2（`kalyx/0.2/F01`、`kalyx/0.2/F02`）、F0', '2'], ['0.3', 'X3（见 0.3 计划）', '1']] });
    expect(entry(r.items, 'scope:kalyx:X2').cells?.landing).toEqual([
      { items: [{ kind: 'version', text: '0.2', versions: ['kalyx@0.2'] }], versions: ['kalyx@0.2'], instantiatedAs: ['kalyx/0.2/F01', 'kalyx/0.2/F02'] },
    ]);
    expect(entry(r.items, 'scope:kalyx:F0').cells?.versions).toEqual(['kalyx@0.2']);
    expect(entry(r.items, 'scope:kalyx:X3').cells).toBeUndefined();
    expect(r.items.map(i => i.versions)).toEqual([['kalyx@0.2'], ['kalyx@0.2'], []]);
  });

  it('no 43: L10 krepi 的条目表 — the code cell, 前提与待决定 and 状态', () => {
    const r = krepiItems('0.2', [
      ['对象与能力', '对象表', '本版：KO01、KO02（格式）。余部：0.3（KO03）', '—', '—', '前提：krepi「存储栈」', '未实例化'],
      ['存储栈', '块设备', '本版：KO01 等', '—', '—', '前提：「对象与能力」', '已实例化：`krepi/0.2/F01`'],
    ]);
    const n = entry(r.items, 'scope:krepi:对象与能力'), o = entry(r.items, 'scope:krepi:存储栈');
    expect(Object.keys(n.cells ?? {})).toEqual(['segments', 'versions', 'prerequisites', 'state']);
    expect(o.cells).toBeUndefined();
    // A row not written so belongs to its page's version all the same (DD-340), and has no ids (状态 names none now).
    expect([n.versions, n.codes, o.versions, o.instantiatedAs]).toEqual([['krepi@0.2', 'krepi@0.3'], ['scope:krepi:KO01', 'scope:krepi:KO02', 'scope:krepi:KO03'], ['krepi@0.2'], undefined]);
  });

  it('no 44: L11 kyto 的条目表 — 代码, 前提, the landing by line and 状态', () => {
    const r = kyto([
      ['外壳首版', '外壳', 'S01、S02', 'N01', '前提：kyto「CM5 载板首版」', '横握 0.3；翻盖 0.4–0.5；共用 —', '未实例化'],
      ['样件验收', '验收', '见下', 'N02', '前提：「CM5 载板首版」之后', '横握 0.2；翻盖 0.2（可移 0.3）；共用 —', '已实例化：`kyto/0.1/E00`'],
    ], [['S01', '屏', '自研', '0.3'], ['S02', '背光', '自研', '0.4']]);
    const n = entry(r.items, 'scope:kyto:外壳首版'), o = entry(r.items, 'scope:kyto:样件验收');
    expect(Object.keys(n.cells ?? {})).toEqual(['codes', 'prerequisites', 'lines', 'versions', 'state']);
    expect(o.cells).toBeUndefined();
    expect([n.versions, n.codes, o.versions, o.instantiatedAs]).toEqual([['kyto@0.3', 'kyto@0.4', 'kyto@0.5'], ['scope:kyto:S01', 'scope:kyto:S02'], [], undefined]);
  });

  it('no 45: T36 krepi 的跨项目条目 — the krepi 落点 cell\'s entry references, the project named; a row whose 落点 names the entry without it gives no edge', () => {
    const text = ['# krepi 目标全集', '', '## 跨项目条目', '',
      ...table(['项目', '条目', 'krepi 需要的内容', 'krepi 落点', '时间与决定'], [
        ['kyto', 'HIL 首版', '实验台', 'krepi 0.2「对象与能力」', '—'],
        ['kyto', '外壳首版', '外壳', '0.2「存储栈」', '—'],
      ])].join('\n');
    const has = (id: EntityId) => ['scope:krepi:对象与能力', 'scope:krepi:存储栈', 'scope:kyto:HIL 首版', 'scope:kyto:外壳首版'].includes(id);
    const r = krepiCrossProject(text, 'plans/krepi-target-scope.md', ctx, has, reading('krepi', KREPI));
    expect(r.edges.map(e => [e.from, e.to, e.entries ?? null])).toEqual([
      ['scope:krepi:对象与能力', 'scope:kyto:HIL 首版', [{ project: 'krepi', version: '0.2', names: ['对象与能力'], ids: ['scope:krepi:对象与能力'] }]],
    ]);
    expect(r.diagnostics.map(d => d.code)).toEqual(['scope-cross-project-unresolved']);
  });
});

/** The landing cell of one kyto code (L04) read. */
const kytoLanding = (cell: string) => entry(kyto([], [['S01', '屏', '自研', cell]]).items, 'scope:kyto:S01').cells?.landing;
/** The split row of one kyto code (L07) read. */
const kytoSplit = (cell: string) => entry(kyto([], [['S01', '屏', '自研', '0.1']], [['S01', '屏', cell]]).items, 'scope:kyto:S01').cells?.split;
/** The landing cell of one kosmo code (L02) read. */
const kosmoLanding = (cell: string) => entry(codeScope('kosmo', [['S01', '协议', cell], ['S03', '合成', '0.2'], ['S04', '窗口', '0.2']]).items, 'scope:kosmo:S01').cells?.landing;
/** The items of the first part of a landing read. */
const itemsOf = (parts: ReturnType<typeof kytoLanding>) => parts?.[0].items;

describe('三格的文法：每项一例，修复前读不出 (no 46–67)', () => {
  it('no 46: 版本 — a version row; one the table does not have lands nowhere', () => {
    expect(itemsOf(kosmoLanding('0.2'))).toEqual([{ kind: 'version', text: '0.2', versions: ['kosmo@0.2'] }]);
    expect(itemsOf(kosmoLanding('0.9'))).toEqual([{ kind: 'version', text: '0.9', versions: [] }]);
  });

  it('no 47: 版本范围 (EN DASH, spaces allowed) — expanded in the version table\'s order, “之后” rows left out', () => {
    expect(itemsOf(kosmoLanding('0.2–0.4'))).toEqual([{ kind: 'range', text: '0.2–0.4', versions: ['kosmo@0.2', 'kosmo@0.3', 'kosmo@0.4'] }]);
    expect(itemsOf(kytoLanding('0.5 – 1.1'))?.[0].versions).toEqual(['kyto@0.5', 'kyto@1.0', 'kyto@1.1']);
  });

  it('no 48: 之后 — the row of that name where the table has one, else registered without a version', () => {
    expect(itemsOf(kytoLanding('1.0 之后'))).toEqual([{ kind: 'after', text: '1.0 之后', versions: ['kyto@1.0+'] }]);
    expect(itemsOf(kosmoLanding('0.4 之后'))).toEqual([{ kind: 'after', text: '0.4 之后', versions: [] }]);
  });

  it('no 49: 起 — the version and every later one', () => {
    expect(itemsOf(kytoLanding('0.4 起'))).toEqual([{ kind: 'from', text: '0.4 起', versions: ['kyto@0.4', 'kyto@0.5', 'kyto@1.0', 'kyto@1.1'] }]);
  });

  it('no 50: 落点词 — a word of the landing word table, no version', () => {
    expect(itemsOf(kytoLanding('规则'))).toEqual([{ kind: 'word', text: '规则', word: '规则', versions: [] }]);
    expect(itemsOf(kytoLanding('每版门、0.2'))?.map(i => i.kind)).toEqual(['word', 'version']);
  });

  it('no 51: 位置词 — the version, with the position in it', () => {
    expect(itemsOf(kytoLanding('0.2 队首'))).toEqual([{ kind: 'position', text: '0.2 队首', word: '队首', versions: ['kyto@0.2'] }]);
  });

  it('no 52: 并入 — the codes merged into (a relation)', () => {
    expect(itemsOf(kosmoLanding('并入 S03、S04'))).toEqual([{ kind: 'merged', text: '并入 S03、S04', versions: [], merged: ['scope:kosmo:S03', 'scope:kosmo:S04'] }]);
  });

  it('no 53: 无 — “—” lands nowhere', () => {
    expect(itemsOf(kosmoLanding('—'))).toEqual([{ kind: 'none', text: '—', versions: [] }]);
  });

  it('no 54: 部分 — line, head, part name (its own brackets kept) and the notes: ids and 前提：', () => {
    expect(kytoSplit('横握 0.1：选型（`kyto/0.1/E00/T00`、前提：S02）；翻盖 0.2：显示（含背光）')).toEqual([
      { line: '横握', items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], name: '选型', versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T00'], prerequisites: [{ text: 'S02', ids: ['scope:kyto:S02'] }] },
      { line: '翻盖', items: [{ kind: 'version', text: '0.2', versions: ['kyto@0.2'] }], name: '显示（含背光）', versions: ['kyto@0.2'] },
    ]);
  });

  it('no 55: krepi 的〔表外〕 — the part marked outside', () => {
    const r = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([['KO01', '对象表', '—', 'A2', '0.2']], [['KO01', '对象表', '0.2：格式；0.5：证明〔表外〕']]), false, KREPI);
    expect(entry(r.items, 'scope:krepi:KO01').cells?.split?.map(p => [p.name, p.outside ?? false])).toEqual([['格式', false], ['证明', true]]);
  });

  it('no 56: krepi 拆分的代码中所挂条目与相对位置 — ；-separated entry references, each with 本版, 先行 or 余部', () => {
    const r = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([['KO01', '对象表', '—', 'A2', '0.2']], [['KO01', '对象表', '0.2：格式（krepi「对象与能力」先行；krepi「存储栈」本版）']]), false, KREPI);
    expect(entry(r.items, 'scope:krepi:KO01').cells?.split?.[0].entries).toEqual([
      { project: 'krepi', names: ['对象与能力'], ids: ['scope:krepi:对象与能力'], position: '先行' },
      { project: 'krepi', names: ['存储栈'], ids: ['scope:krepi:存储栈'], position: '本版' },
    ]);
  });

  it('no 57: 代码的版本是各部分版本的并集 — the split parts\' (〔表外〕 too), not the catalogue\'s subset', () => {
    const r = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([['KO01', '对象表', '—', 'A2', '0.2']], [['KO01', '对象表', '0.3：撤销；0.2：格式；0.5：证明〔表外〕']]), false, KREPI);
    const e = entry(r.items, 'scope:krepi:KO01');
    expect([e.cells?.versions, e.versions]).toEqual([['krepi@0.2', 'krepi@0.3', 'krepi@0.5'], ['krepi@0.2', 'krepi@0.3', 'krepi@0.5']]);
    // A split row not written so gives no versions, not the catalogue's subset (no reading in part, OD-D319 question 4).
    const unread = parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([['KO01', '对象表', '—', 'A2', '0.2']], [['KO01', '对象表', '0.2：格式；撤销 0.3']]), false, KREPI);
    const u = entry(unread.items, 'scope:krepi:KO01');
    expect([Object.keys(u.cells ?? {}), u.cells?.versions, u.versions]).toEqual([['landing'], undefined, []]);
  });

  it('no 58: krepi 条目表代码格的段 — 本版 (the page\'s version), 先行部分, 余部 and a landing word, codes with their part names', () => {
    const r = krepiItems('0.2', [['对象与能力', '对象表', '本版：KO01、KO02（格式）〔表外〕。先行部分：0.1（KO03）。余部：0.3（KO03（撤销））；0.5（KO01）。浮动：KO02', '—', '—', '—', '未实例化']]);
    expect(entry(r.items, 'scope:krepi:对象与能力').cells?.segments).toEqual([
      { head: '本版', parts: [{ versions: ['krepi@0.2'], codes: [{ code: 'scope:krepi:KO01' }, { code: 'scope:krepi:KO02', part: '格式', outside: true }] }] },
      { head: '先行部分', parts: [{ item: { kind: 'version', text: '0.1', versions: ['krepi@0.1'] }, versions: ['krepi@0.1'], codes: [{ code: 'scope:krepi:KO03' }] }] },
      { head: '余部', parts: [
        { item: { kind: 'version', text: '0.3', versions: ['krepi@0.3'] }, versions: ['krepi@0.3'], codes: [{ code: 'scope:krepi:KO03', part: '撤销' }] },
        { item: { kind: 'version', text: '0.5', versions: ['krepi@0.5'] }, versions: ['krepi@0.5'], codes: [{ code: 'scope:krepi:KO01' }] },
      ] },
      { head: '浮动', parts: [{ versions: [], codes: [{ code: 'scope:krepi:KO02' }] }] },
    ]);
  });

  it('no 59: kyto 条目表落点格的三段 — each from a part that starts with a line name up to the next', () => {
    const r = kyto([['外壳首版', '外壳', 'S01', 'N01', '—', '横握 0.2–0.3；0.4：定版；翻盖 0.3；共用 —', '未实例化']], [['S01', '屏', '自研', '0.2']]);
    expect(entry(r.items, 'scope:kyto:外壳首版').cells?.lines?.map(l => [l.line, l.parts.map(p => [p.name ?? null, p.versions])])).toEqual([
      ['横握', [[null, ['kyto@0.2', 'kyto@0.3']], ['定版', ['kyto@0.4']]]], ['翻盖', [[null, ['kyto@0.3']]]], ['共用', [[null, []]]],
    ]);
  });

  it('no 60: 实例化编号 — in the brackets after a version, part or code; a range of tasks expanded', () => {
    expect(kytoLanding('0.1（`kyto/0.1/E00/T01–T03`、`kyto/0.1/M00`）')?.[0].instantiatedAs).toEqual(['kyto/0.1/E00/T01', 'kyto/0.1/E00/T02', 'kyto/0.1/E00/T03', 'kyto/0.1/M00']);
  });

  it('no 61: 状态格只写实例化状态 — the state; a state followed by ids is the old writing', () => {
    const r = kyto([['甲', '内容', 'S01', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '部分实例化'], ['乙', '内容', 'S01', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '已实例化：`kyto/0.1/E00`']], [['S01', '屏', '自研', '0.1']]);
    expect([entry(r.items, 'scope:kyto:甲').cells?.state, entry(r.items, 'scope:kyto:乙').cells?.state]).toEqual(['部分实例化', undefined]);
  });

  it('no 62: 前提格 — after 前提： a prerequisite, after 见 a reference, 以本条目为前提 reversed, no relation word a mention', () => {
    const cell = '前提：kyto「CM5 载板首版」、`krepi/0.1/F01/T04#D4`；见 ADR-0041 决策 3、docs/research/kyto.md；第二段：kyto「外壳首版」以本条目为前提；与 kyto「HIL 首版」同期';
    const r = kyto([['甲', '内容', 'S01', 'N01', cell, '横握 0.1；翻盖 0.1；共用 —', '未实例化']], [['S01', '屏', '自研', '0.1']]);
    expect(entry(r.items, 'scope:kyto:甲').cells?.prerequisites?.map(c => [c.label ?? null, c.refs.map(x => `${x.relation} ${x.ids.join('、') || x.text}`)])).toEqual([
      [null, ['前提 scope:kyto:CM5 载板首版', '前提 krepi/0.1/F01/T04#D4']],
      [null, ['见 ADR-0041#3', '见 docs/research/kyto.md']],
      ['第二段', ['反向 scope:kyto:外壳首版']],
      [null, ['提及 scope:kyto:HIL 首版']],
    ]);
  });

  it('no 63: krepi 前提与待决定格中的待决定分句 — pending, its references mentions', () => {
    const r = krepiItems('0.2', [['对象与能力', '对象表', '本版：KO01', '—', '—', '前提：krepi「存储栈」；0.2 实例化时问：krepi「文件系统」拆不拆', '未实例化']]);
    expect(entry(r.items, 'scope:krepi:对象与能力').cells?.prerequisites?.map(c => [c.pending ?? false, c.refs.map(x => `${x.relation} ${x.ids.join()}`)])).toEqual([
      [false, ['前提 scope:krepi:存储栈']], [true, ['提及 scope:krepi:文件系统']],
    ]);
  });

  it('DD-366: a pending clause that writes 前提： is not read (the cell is not written as the grammar says), its prerequisite not lost as a mention', () => {
    const r = krepiItems('0.2', [['对象与能力', '对象表', '本版：KO01', '—', '—', '前提：krepi「存储栈」。0.2 实例化时问：krepi「文件系统」拆不拆', '未实例化']]);
    expect(entry(r.items, 'scope:krepi:对象与能力').cells?.prerequisites).toBeUndefined();
  });

  /** The 所挂条目 of one krepi catalogue code (L01) read. */
  const attached = (cell: string) => entry(parseKrepiScope('', 'plans/krepi-target-scope.md', ctx, {}, krepiCodes([['KO01', '对象表', cell, 'A2', '0.2']]), false, KREPI).items, 'scope:krepi:KO01').cells?.attached;

  it('no 64: 条目引用 — 项目（ 目标全集）（ 版本）「名称」, the project named', () => {
    expect(attached('kyto 目标全集 0.4「CM5 载板首版」')).toEqual([{ project: 'kyto', scope: true, version: '0.4', names: ['CM5 载板首版'], ids: ['scope:kyto:CM5 载板首版'] }]);
    expect(attached('0.4「CM5 载板首版」')).toBeUndefined();
  });

  it('no 65: 条目引用 — names written together share the prefix', () => {
    expect(attached('kyto「外壳首版」「装配与散热」')).toEqual([{ project: 'kyto', names: ['外壳首版', '装配与散热'], ids: ['scope:kyto:外壳首版', 'scope:kyto:装配与散热'] }]);
  });

  it('no 66: 条目引用 — the part and the relative position after it', () => {
    expect(attached('kyto「装配与散热」的翻盖部分；krepi「存储栈」余部')).toEqual([
      { project: 'kyto', names: ['装配与散热'], ids: ['scope:kyto:装配与散热'], part: '翻盖' },
      { project: 'krepi', names: ['存储栈'], ids: ['scope:krepi:存储栈'], position: '余部' },
    ]);
  });

  it('no 67: 条目引用 — “（原名「X」）” in the entry cell registers the alias', () => {
    const r = krepiItems('0.2', [['文档服务与应用平台（原名「文档与 GUI 桥接」）', '文档', '本版：KO01', '—', '—', '—', '未实例化']]);
    const e = entry(r.items, 'scope:krepi:文档服务与应用平台');
    expect([e.cells?.aliases, e.text]).toEqual([['文档与 GUI 桥接'], '原名「文档与 GUI 桥接」。文档']);
  });
});

describe('the version a krepi entry belongs to (0.3\'s DD-340; ADR-0052 decision 10)', () => {
  // The two rows of the diff list the migration left (no 1551, 1552): an entry whose codes all land in later versions,
  // and one none of whose codes land in a numbered version. Both belong to the version of the page they are on.
  it('is the version of its page, the versions of its codes beside it in `cells`; the list of versions loses none', () => {
    const r = krepiItems('0.2', [
      ['差分随机测试推广决定', '内容', '余部：0.4（KO01）', '—', '—', '—', '未实例化'],
      ['定版前余项', '内容', '不排：KO02', '—', '—', '—', '未实例化'],
      ['存储栈', '块设备', '本版：KO01。余部：0.3（KO03）', '—', '—', '—', '未实例化'],
    ]);
    expect(['差分随机测试推广决定', '定版前余项', '存储栈'].map(n => entry(r.items, `scope:krepi:${n}`)).map(e => [e.version, e.versions, e.cells?.versions])).toEqual([
      ['krepi@0.2', ['krepi@0.2', 'krepi@0.4'], ['krepi@0.2', 'krepi@0.4']],
      ['krepi@0.2', ['krepi@0.2'], ['krepi@0.2']],
      ['krepi@0.2', ['krepi@0.2', 'krepi@0.3'], ['krepi@0.2', 'krepi@0.3']],
    ]);
  });

  it('stays the page\'s where a version of the codes is no row of the version table', () => {
    const page = ['# krepi 目标全集：0.2', '', ...table(['条目', '内容', '代码', '覆盖需求', '承接的旧任务', '前提与待决定', '状态'],
      [['存储栈', '块设备', '本版：KO01。余部：0.3（KO03）；0.4（KO03）', '—', '—', '—', '未实例化']])].join('\n');
    const versions = ['# krepi 交付计划', '', '## 阶段路线', '', ...table(['阶段', '主题', '对应跨项目阶段', '阶段门', '配对与外部前提', '计划与状态'],
      ['0.1', '0.2', '0.3'].map(v => [v, '主题', '—', '—', '—', '—']))].join('\n');
    const part = parsePlans({ 'plans/krepi.md': versions, 'plans/krepi-target-scope.md': '# krepi 目标全集\n', 'plans/krepi-target-v0.2.md': page }, ctx);
    const e = part.entities.find(x => x.id === 'scope:krepi:存储栈') as ScopeItem;
    expect([e.version, e.versions]).toEqual(['krepi@0.2', ['krepi@0.2', 'krepi@0.3']]);
  });
});

describe('what an entry of the bundle has is what its cells give (koine/0.3/A02/T01 item 25 and x1), through parsePlans', () => {
  const versions = (p: string, header: string[], vs: string[]) => [`# ${p} 交付计划`, '', '## 阶段路线', '', ...table(header, vs.map(v => [v, ...header.slice(1).map(() => '—')]))].join('\n');
  const T18 = ['阶段', '主题', '对应跨项目阶段', '阶段门', '配对与外部前提', '计划与状态'], T19 = ['版本', '主题', '内容', '配对与外部前提', '计划与状态'];
  const items = (files: Record<string, string>) => parsePlans(files, ctx).entities.filter((e): e is ScopeItem => e.kind === 'scope-item');
  const L10 = ['条目', '内容', '代码', '覆盖需求', '承接的旧任务', '前提与待决定', '状态'];

  it('0.1\'s DD-112: kyto\'s codes have the versions of their landings, and its entries the codes of their 代码 cells', () => {
    const scope = ['# kyto 目标全集', '', '## 条目', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'],
      [['外壳首版', '外壳', 'S01、S02', 'N01', '—', '横握 0.2；翻盖 0.3；共用 —', '未实例化']]),
    '## 代码目录', '', '### S 显示', '', ...table(['代码', '名称', '归属', '落点'], [['S01', '屏', '自研', '0.2–0.3'], ['S02', '背光', '自研', '0.1']]),
    '## 拆分的代码', '', ...table(L07, [['S01', '屏', '横握 0.2：选型；翻盖 0.3：选型（`kyto/0.3/E00`）']])].join('\n');
    const all = items({ 'plans/kyto.md': versions('kyto', T18, ['0.1', '0.2', '0.3']), 'plans/kyto-target-scope.md': scope });
    expect(['S01', 'S02', '外壳首版'].map(n => entry(all, `scope:kyto:${n}`)).map(e => [e.versions, e.version ?? null, e.codes ?? null, e.instantiatedAs ?? null])).toEqual([
      [['kyto@0.2', 'kyto@0.3'], null, null, ['kyto/0.3/E00']], [['kyto@0.1'], 'kyto@0.1', null, null],
      [['kyto@0.2', 'kyto@0.3'], null, ['scope:kyto:S01', 'scope:kyto:S02'], null],
    ]);
  });

  it('0.3\'s DD-273: a kalyx code that only the catalogue lists has the versions of its landing', () => {
    const scope = ['# kalyx 目标全集', '', '## 地基组件', '', ...table(['代码', '组件', '落点', '计划的首个生产调用者'], [['ENG-VEC', '向量', '0.1：R02；0.2 队首：全量导出', '测试设施'], ['BC-CONV', '接口约定', '0.1', '全部']]),
      '## 整体落点', '', ...table(['版本', '代码', '个数'], [['0.1', 'BC-CONV', '1']]), '## 拆分的代码', '', ...table(['代码', '各部分的落点'], [])].join('\n');
    const all = items({ 'plans/kalyx.md': versions('kalyx', T19, ['0.1', '0.2']), 'plans/kalyx-target-scope.md': scope });
    expect(['ENG-VEC', 'BC-CONV'].map(c => entry(all, `scope:kalyx:${c}`).versions)).toEqual([['kalyx@0.1', 'kalyx@0.2'], ['kalyx@0.1']]);
  });

  it('0.3\'s DD-186: the prerequisites of an entry are its clauses as 三格的文法 reads them; nothing of a cell not written so', () => {
    const page = ['# krepi 目标全集：0.2', '', ...table(L10, [
      ['存储栈', '块设备', '—', '—', '—', '前提：krepi「对象与能力」；见 ADR-0041 决策 3', '未实例化'],
      ['对象与能力', '对象表', '—', '—', '—', '前提：「存储栈」', '未实例化'],
    ])].join('\n');
    const all = items({ 'plans/krepi.md': versions('krepi', T18, ['0.1', '0.2']), 'plans/krepi-target-scope.md': '# krepi 目标全集\n', 'plans/krepi-target-v0.2.md': page });
    expect(['存储栈', '对象与能力'].map(n => entry(all, `scope:krepi:${n}`).prerequisites)).toEqual([['前提：krepi「对象与能力」', '见 ADR-0041 决策 3'], []]);
  });
});

describe('kyto 的代码 (no 68–69, 0.1\'s DD-112)', () => {
  it('no 68: 代码目录按落点取版本 — the split parts\' union where the code is split', () => {
    const r = kyto([], [['S01', '屏', '自研', '0.2–0.4'], ['S02', '背光', '自研', '0.2']], [['S02', '背光', '横握 0.2：选型；翻盖 0.3：选型']]);
    expect(r.items.map(i => [i.id, i.cells?.versions, i.versions])).toEqual([
      ['scope:kyto:S01', ['kyto@0.2', 'kyto@0.3', 'kyto@0.4'], ['kyto@0.2', 'kyto@0.3', 'kyto@0.4']], ['scope:kyto:S02', ['kyto@0.2', 'kyto@0.3'], ['kyto@0.2', 'kyto@0.3']],
    ]);
  });

  it('no 69: 条目表“代码”列读出代码 — the entry → code relation; a cell with a bracket after a code or of other text none', () => {
    // A bracket after a code is the gate's error since koine/0.3/A04/T01 (0.3's DD-283; the spec writes none in this
    // column): the cell is not read as a whole (OD-D319 question 4), where it was read with the bracket left out.
    const r = kyto([
      ['甲', '内容', 'S01、S02', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '未实例化'],
      ['乙', '内容', 'S01 等', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '未实例化'],
      ['丙', '内容', 'S01、S02（背光部分）', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '未实例化'],
    ], [['S01', '屏', '自研', '0.1'], ['S02', '背光', '自研', '0.1']]);
    for (const read of [(e: ScopeItem) => e.cells?.codes, (e: ScopeItem) => e.codes]) {
      expect(['甲', '乙', '丙'].map(x => read(entry(r.items, `scope:kyto:${x}`)))).toEqual([['scope:kyto:S01', 'scope:kyto:S02'], undefined, undefined]);
    }
  });

  it('a code the catalogue does not list is reported and left out of the entry\'s codes, as krepi\'s are', () => {
    const r = kyto([['甲', '内容', 'S01、S09', 'N01', '—', '横握 0.1；翻盖 0.1；共用 —', '未实例化']], [['S01', '屏', '自研', '0.1']]);
    expect(entry(r.items, 'scope:kyto:甲').codes).toEqual(['scope:kyto:S01']);
    expect(r.diagnostics.map(d => [d.level, d.code])).toEqual([['warning', 'scope-code-unknown'], ['warning', 'scope-code-research']]);
  });
});

describe('the instantiation ids (no 71)', () => {
  // The ids stand in the cell the landing is in (OD-D185 question 7) and are read there only (koine/0.3/A02/T01 item 25):
  // the ones a 状态 cell names, the writing before the migration, are not.

  it('krepi\'s entries: the ids after the codes of the 代码 cell', () => {
    const r = krepiItems('0.2', [
      ['存储栈', '块设备', '本版：KO01。余部：0.3（KO03）', '—', '—', '—', '部分实例化：`krepi/0.2/F01`、`krepi/0.3/F02`'],
      ['对象与能力', '对象表', '本版：KO01（`krepi/0.2/F01`）、KO02（格式）。余部：0.3（KO03（`krepi/0.3/F02`））', '—', '—', '—', '部分实例化'],
      ['文件系统', '文件', '本版：KO02（`krepi/0.2/F03`）', '—', '—', '—', '已实例化：`krepi/0.2/F04`'],
    ]);
    expect(['存储栈', '对象与能力', '文件系统'].map(n => entry(r.items, `scope:krepi:${n}`).instantiatedAs)).toEqual([
      undefined, ['krepi/0.2/F01', 'krepi/0.3/F02'], ['krepi/0.2/F03'],
    ]);
    // The bracket after a code is its ids where each piece is one, else its part name.
    expect(entry(r.items, 'scope:krepi:对象与能力').cells?.segments?.[0].parts[0].codes).toEqual([
      { code: 'scope:krepi:KO01', instantiatedAs: ['krepi/0.2/F01'] }, { code: 'scope:krepi:KO02', part: '格式' },
    ]);
  });

  it('kyto\'s entries: the ids of the 落点 cell, and the versions of their stages', () => {
    const r = kyto([
      ['电源首版', '电源', 'S01', 'N01', '—', '横握 0.3；翻盖 0.3；共用 规则：电源一份', '部分实例化：`kyto/0.1/E00/T02`'],
      ['电源二版', '电源', 'S01', 'N01', '—', '横握 0.3；翻盖 0.3；共用 规则：电源一份（`kyto/0.1/E00/T02`）', '部分实例化'],
      ['外壳首版', '外壳', 'S01', 'N01', '—', '横握 0.3；翻盖 0.3；共用 —', '未实例化'],
    ], [['S01', '屏', '自研', '0.1']]);
    expect(['电源首版', '电源二版', '外壳首版'].map(n => [entry(r.items, `scope:kyto:${n}`).instantiatedAs ?? null, entry(r.items, `scope:kyto:${n}`).versions])).toEqual([
      [null, ['kyto@0.3']], [['kyto/0.1/E00/T02'], ['kyto@0.1', 'kyto@0.3']], [null, ['kyto@0.3']],
    ]);
  });

  it('kalyx\'s catalogue codes: the ids and versions of the catalogue\'s landing, whatever 整体落点 lists beside', () => {
    const r = kalyx({
      components: [['ENG-VEC', '向量', '0.1', '测试设施'], ['ENG-DOC', '文档', '0.1（`kalyx/0.1/F02`）', '文档'], ['ENG-RUN', '运行', '0.1（`kalyx/0.1/F03`）', '运行']],
      whole: [['0.1', 'ENG-VEC（`kalyx/0.1/F01`）、ENG-RUN', '2']],
    });
    expect(['ENG-VEC', 'ENG-RUN', 'ENG-DOC'].map(c => [entry(r.items, `scope:kalyx:${c}`).instantiatedAs ?? null, entry(r.items, `scope:kalyx:${c}`).versions])).toEqual([
      [null, ['kalyx@0.1']], [['kalyx/0.1/F03'], ['kalyx@0.1']], [['kalyx/0.1/F02'], ['kalyx@0.1']],
    ]);
    expect(r.diagnostics.map(d => d.code)).toEqual([]);
  });
});

describe('the bracket after a code of krepi\'s entry table (0.3\'s DD-274): one that starts as an id holds ids only, as the gate judges', () => {
  // 三格的文法: the bracket after a code is its part name in the segment, or its instantiation ids (实例化编号). One that
  // starts as an id (as a landing note does) is ids, each 、-separated piece judged as a note's id is: a misspelt id or
  // text beside the ids is reported by the gate and leaves the cell unread, not read as a part name with no ids.
  const w = () => tableSpec()!.threeCells!;
  const krepiCode = (s: string) => /^[A-Z]{2}\d{2}$/.test(s);
  const rows: [string, string][] = [
    ['ids', '本版：KO01（`krepi/0.2/F01/T01–T03`、`krepi/0.3/F02`）、KO02（格式）〔表外〕。余部：0.3（KO03（`krepi/0.3/F02`）〔表外〕）'],
    ['named', '本版：KO02（含 `krepi/0.2/F01` 的说明）'],
    ['mixed', '本版：KO01（`krepi/0.2/F01`、格式）'],
    ['misspelt', '本版：KO01（`krepi/0.2/F1`）'],
    ['project', '余部：0.3（KO03（`krepl/0.3/F02`））'],
  ];
  const r = () => krepiItems('0.2', rows.map(([n, c]) => [n, 'x', c, '—', '—', '—', '部分实例化']));

  it('reads the ids and the part names as before', () => {
    const items = r().items;
    expect(entry(items, 'scope:krepi:ids').cells?.segments?.flatMap(s => s.parts.flatMap(p => p.codes))).toEqual([
      { code: 'scope:krepi:KO01', instantiatedAs: ['krepi/0.2/F01/T01', 'krepi/0.2/F01/T02', 'krepi/0.2/F01/T03', 'krepi/0.3/F02'] },
      { code: 'scope:krepi:KO02', part: '格式', outside: true },
      { code: 'scope:krepi:KO03', instantiatedAs: ['krepi/0.3/F02'], outside: true },
    ]);
    expect(entry(items, 'scope:krepi:ids').instantiatedAs).toEqual(['krepi/0.2/F01/T01', 'krepi/0.2/F01/T02', 'krepi/0.2/F01/T03', 'krepi/0.3/F02']);
    // A part name that names an id after its first word is a part name.
    expect(entry(items, 'scope:krepi:named').cells?.segments?.[0].parts[0].codes).toEqual([{ code: 'scope:krepi:KO02', part: '含 krepi/0.2/F01 的说明' }]);
    expect(entry(items, 'scope:krepi:named').instantiatedAs).toBeUndefined();
    for (const n of ['ids', 'named']) expect(entryCodeProblems(rows.find(x => x[0] === n)![1], w(), krepiCode), n).toEqual([]);
  });

  it('reports a bracket that starts as an id but is not ids, text beside the ids or a misspelt id, and reads no part of that cell', () => {
    const items = r().items;
    const note = (x: string) => `"${x}" in a code's parenthetical is no instantiation id (a bracket after a code that starts as an id holds instantiation ids only, separated by 、)`;
    expect(rows.slice(2).map(([, c]) => entryCodeProblems(c, w(), krepiCode))).toEqual([[note('格式')], [note('krepi/0.2/F1')], [note('krepl/0.3/F02')]]);
    for (const [n] of rows.slice(2)) {
      expect(entry(items, `scope:krepi:${n}`).cells?.segments, n).toBeUndefined();
      expect(entry(items, `scope:krepi:${n}`).instantiatedAs, n).toBeUndefined();
    }
    // The gate and the reading agree on every row: the cell is read where the gate finds nothing.
    for (const [n, c] of rows) expect(entry(items, `scope:krepi:${n}`).cells?.segments === undefined, n).toBe(entryCodeProblems(c, w(), krepiCode).length > 0);
  });
});

describe('ranges of instantiation ids (OD-D362) and a code\'s part name with its ids (OD-D363)', () => {
  // OD-D362: a range is written `<first id>–<last segment>`, of tasks of one milestone or of milestones of one stage and
  // letter, in a landing cell's notes and after a code alike; one with both ends in full, of two letters or in reverse is
  // none: the gate reports it and the cell is not read. OD-D363: a code with a part name and ids writes two brackets,
  // the part name first, 〔表外〕 last; a 、-separated piece of the part name that starts as an id is reported.
  const w = () => tableSpec()!.threeCells!;
  const krepiCode = (s: string) => /^[A-Z]{2}\d{2}$/.test(s);
  const kytoCode = (s: string) => /^S\d{2}$/.test(s);
  const landingNote = (x: string) => `"${x}" in a part's parenthetical is neither an instantiation id nor 前提： with a code or entry reference`;
  const codeNote = (x: string) => `"${x}" in a code's parenthetical is no instantiation id (a bracket after a code that starts as an id holds instantiation ids only, separated by 、)`;
  const partId = (x: string) => `"${x}" in a code's part name starts as an instantiation id (a code's ids go in a bracket of their own after its part name: 代码（部分名）（编号）)`;
  const rows: [string, string][] = [
    ['milestones', '本版：KO01（`krepi/0.2/F01–F03`）、KO02（`krepi/0.2/F01/T01–T03`、`krepi/0.3/V00–V01`）'],
    ['both', '本版：KO01（转授两种情形的复核）（`krepi/0.2/F01/T02`）〔表外〕、KO02（格式）。余部：0.3（KO03（撤销、复核）（`krepi/0.3/F02`））'],
    ['full-milestones', '本版：KO01（`krepi/0.2/F01`–`krepi/0.2/F03`）'],
    ['full-tasks', '本版：KO01（`krepi/0.2/F01/T01`–`krepi/0.2/F01/T03`）'],
    ['letters', '本版：KO01（`krepi/0.2/F01–V03`）'],
    ['reverse', '本版：KO01（`krepi/0.2/F03–F01`）'],
    ['in-part', '本版：KO01（格式、`krepi/0.2/F01`）'],
    ['two-ids', '本版：KO01（`krepi/0.2/F01`）（`krepi/0.2/F02`）'],
    ['ids-first', '本版：KO01（`krepi/0.2/F01`）（格式）'],
  ];
  const r = () => krepiItems('0.2', rows.map(([n, c]) => [n, 'x', c, '—', '—', '—', '部分实例化']));
  const codes = (n: string) => entry(r().items, `scope:krepi:${n}`).cells?.segments?.flatMap(s => s.parts.flatMap(p => p.codes));

  it('reads a range of milestones of one stage and letter, in a landing cell and after a code, as a range of tasks is', () => {
    expect(kytoLanding('0.1（`kyto/0.1/E00–E02`）；0.2：显示（`kyto/0.1/M00–M01`、`kyto/0.1/H00`）')?.map(p => p.instantiatedAs)).toEqual([
      ['kyto/0.1/E00', 'kyto/0.1/E01', 'kyto/0.1/E02'], ['kyto/0.1/M00', 'kyto/0.1/M01', 'kyto/0.1/H00'],
    ]);
    // The writing kalyx's split code ENG-FORMAL takes when it is migrated (koine@2ceafd6e:plans/kalyx-target-scope.md:341).
    const k = kalyx({ split: [['X1', '0.2：照抄的门、A2 登记与 A3 的 OPEN 登记（`kalyx/0.2/V00–V03`）；0.3：A3 承接部分']] });
    expect(entry(k.items, 'scope:kalyx:X1').cells?.split?.map(p => [p.name, p.versions, p.instantiatedAs ?? null])).toEqual([
      ['照抄的门、A2 登记与 A3 的 OPEN 登记', ['kalyx@0.2'], ['kalyx/0.2/V00', 'kalyx/0.2/V01', 'kalyx/0.2/V02', 'kalyx/0.2/V03']], ['A3 承接部分', ['kalyx@0.3'], null],
    ]);
    expect(codes('milestones')).toEqual([
      { code: 'scope:krepi:KO01', instantiatedAs: ['krepi/0.2/F01', 'krepi/0.2/F02', 'krepi/0.2/F03'] },
      { code: 'scope:krepi:KO02', instantiatedAs: ['krepi/0.2/F01/T01', 'krepi/0.2/F01/T02', 'krepi/0.2/F01/T03', 'krepi/0.3/V00', 'krepi/0.3/V01'] },
    ]);
    expect(entryCodeProblems(rows[0][1], w(), krepiCode)).toEqual([]);
  });

  it('reports a range with both ends in full, of two letters or in reverse, in a landing cell and after a code, and reads no part of that cell', () => {
    const bad = ['kyto/0.1/E00–kyto/0.1/E02', 'kyto/0.1/E00/T01–kyto/0.1/E00/T03', 'kyto/0.1/E00–M01', 'kyto/0.1/E02–E00', 'kyto/0.1/E00/T03–T01'];
    for (const x of bad) {
      expect(landingProblems(`0.1：选型（${x}）`, w(), kytoCode), x).toEqual([landingNote(x)]);
      expect(kytoLanding(`0.1：选型（\`${x}\`）`), x).toBeUndefined();
    }
    // kalyx's split code ENG-FORMAL as it is written now (koine@2ceafd6e:plans/kalyx-target-scope.md:341): not read.
    expect(entry(kalyx({ split: [['X1', '0.2：照抄的门（`kalyx/0.2/V00`–`kalyx/0.2/V03`）']] }).items, 'scope:kalyx:X1').cells).toBeUndefined();
    expect(rows.slice(2, 6).map(([, c]) => entryCodeProblems(c, w(), krepiCode))).toEqual([
      [codeNote('krepi/0.2/F01–krepi/0.2/F03')], [codeNote('krepi/0.2/F01/T01–krepi/0.2/F01/T03')], [codeNote('krepi/0.2/F01–V03')], [codeNote('krepi/0.2/F03–F01')],
    ]);
    for (const [n] of rows.slice(2, 6)) {
      expect(codes(n), n).toBeUndefined();
      expect(entry(r().items, `scope:krepi:${n}`).instantiatedAs, n).toBeUndefined();
    }
  });

  it('reads a code\'s part name and its ids in two brackets, the part name first and 〔表外〕 last', () => {
    expect(entry(r().items, 'scope:krepi:both').cells?.segments?.map(s => [s.head, s.parts.flatMap(p => p.codes)])).toEqual([
      ['本版', [{ code: 'scope:krepi:KO01', part: '转授两种情形的复核', instantiatedAs: ['krepi/0.2/F01/T02'], outside: true }, { code: 'scope:krepi:KO02', part: '格式' }]],
      ['余部', [{ code: 'scope:krepi:KO03', part: '撤销、复核', instantiatedAs: ['krepi/0.3/F02'] }]],
    ]);
    expect(entry(r().items, 'scope:krepi:both').instantiatedAs).toEqual(['krepi/0.2/F01/T02', 'krepi/0.3/F02']);
    expect(entryCodeProblems(rows[1][1], w(), krepiCode)).toEqual([]);
  });

  it('reports a piece of a code\'s part name that starts as an id, and ids before the part name, and reads no part of that cell', () => {
    expect(rows.slice(6).map(([, c]) => entryCodeProblems(c, w(), krepiCode))).toEqual([
      [partId('krepi/0.2/F01')], [partId('krepi/0.2/F01')], ['"KO01（krepi/0.2/F01）（格式）" is not a code (maybe followed by its part name in brackets and 〔表外〕)'],
    ]);
    for (const [n] of rows.slice(6)) {
      expect(codes(n), n).toBeUndefined();
      expect(entry(r().items, `scope:krepi:${n}`).instantiatedAs, n).toBeUndefined();
    }
    // The gate and the reading agree on every row: the cell is read where the gate finds nothing.
    for (const [n, c] of rows) expect(codes(n) === undefined, n).toBe(entryCodeProblems(c, w(), krepiCode).length > 0);
  });

  it('reads single ids, ranges of tasks and part names as before', () => {
    expect(kytoLanding('0.1：选型（`kyto/0.1/E00/T01–T03`、`kyto/0.1/M00`）')?.[0].instantiatedAs).toEqual(['kyto/0.1/E00/T01', 'kyto/0.1/E00/T02', 'kyto/0.1/E00/T03', 'kyto/0.1/M00']);
    expect(landingProblems('0.1：选型（kyto/0.1/E00/T01–T03、kyto/0.1/M00）', w(), kytoCode)).toEqual([]);
    const ok = '本版：KO01（`krepi/0.2/F01`）、KO02（格式、复核）〔表外〕、KO03（含 `krepi/0.2/F01` 的说明）';
    expect(entryCodeProblems(ok, w(), krepiCode)).toEqual([]);
    expect(entry(krepiItems('0.2', [['甲', 'x', ok, '—', '—', '—', '部分实例化']]).items, 'scope:krepi:甲').cells?.segments?.[0].parts[0].codes).toEqual([
      { code: 'scope:krepi:KO01', instantiatedAs: ['krepi/0.2/F01'] }, { code: 'scope:krepi:KO02', part: '格式、复核', outside: true },
      { code: 'scope:krepi:KO03', part: '含 krepi/0.2/F01 的说明' },
    ]);
  });
});
