// Target scopes (plans/<p>-target-scope.md). Each project keys its scope differently (survey §10):
// - krepi: items keyed by 「name」, table 条目 | 内容 | (代码 |) 覆盖需求 | 承接的旧任务 | 前提与待决定 |
//   状态, one per version page (plans/krepi-target-v0.2.md …, since ADR-0052; earlier under ### 0.x
//   sections of the target scope); their codes (KO02 …) are items too (level 'code'), from the code
//   catalogue plans/krepi-target-codes.md;
// - kalyx: codes (地基组件, 旧项, and the archived CAS subfeature codes A1–Q7, X1–X8) placed by the
//   整体落点 table (one version) and the 拆分的代码 table (several versions);
// - kosmo: 197 codes in the 代码目录 tables (代码 | 名称 | 落点, L02), split codes in 拆分的代码 (L07); koine
//   (ADR-0054) the same, with a 内容 column between 名称 and 落点 (代码 | 名称 | 内容 | 落点, L03); every other
//   founded project without tables of its own the same as kosmo (parseCodeScope, koine/0.3/A02/T02 D3);
// - kyto: items keyed by 「name」 (条目 | 内容 | … | 前提 | 落点（横握；翻盖；共用） | 状态); older commits
//   had no 落点 column (前提与最早承接时点 instead of 前提): then 状态 says which are instantiated in 0.1
//   and the rest go to the open-ended version. The 代码 column of that table is not read. The
//   代码目录 tables (代码 | 名称 | 归属 | 落点, since ADR-0041) give one code entry per row, read as
//   kosmo's (name, domain, research section, the 拆分的代码 cell as text) but without versions: 落点 is
//   kept as written and 归属 is not read (parseKytoCodes).
//
// A code is what the project's code shapes in the project key table match (lib/vocab.ts codeShape,
// DD-149). The `codes` of the target research against the code tables are checked with the rest of
// front matter (sources/front-matter.ts).
//
// Relations (scopeRelations, krepiCrossProject): 「name」 references in 前提 cells and the krepi
// 跨项目条目 table become target-scope edges between scope items, tasks and milestones.
//
// 三格的文法 (koine/0.3/A02/T00 D1): each cell of L01–L11 and T36 that the spec's grammar reads, written so as
// a whole (lib/three-cells.ts, the gate's judgement), is read into `cells` of its entry (ScopeCells) and
// the T36 edges' `entries`; a cell not written so leaves its field out (OD-D319 question 4). kalyx's 整体落点
// (L09) is read by code (koine/0.3/A04/T01): a code whose bracket the gate reports is left out and the other codes of
// its row are read, and a row whose version cell is no version of the value type 版本 is not read (wholeRow); krepi's
// 代码清单 (T37), not read into fields, is checked against the landings by the codes outside its brackets. The
// readings above are not switched (D5): the fields beside `cells` read as before, whichever writing a page has. Only
// where the old reading cannot read a writing of the grammar at all is the new one taken (the migration
// window, no 71): a kalyx catalogue code that its catalogue's landing places (written so) and neither 整体落点
// nor 拆分的代码 lists is an entry (with no versions until the switch, koine/0.3/A02/T01), no
// `scope-unplaced`; and where the old reading of the instantiation ids reads none (krepi's and kyto's 状态,
// which a migrated row writes the state only in, and kalyx's 整体落点 and 拆分的代码, which a migrated page
// moves its catalogue codes out of), `instantiatedAs` is the ids `cells` reads (idsOr), kyto's entries taking
// their stage versions from them as before. The codes of krepi, kosmo, koine and kyto have no old reading
// of ids, and are given none.

import { posix } from 'node:path';
import type { Diagnostic, Edge, EntityId, EntryRef, LandingPart, Md, ProjectId, ScopeCells, ScopeCodePart, ScopeItem } from '../../shared/model.ts';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { alternation, projectNames } from '../lib/projects.ts';
import { parseMd, type MdDoc, type MdRow, type MdSection, type MdTable } from '../../parse/md.ts';
import { codeShape } from '../lib/vocab.ts';
import { bindTable, cellAt, headerText, plainAt, tableSpec, typedTables, type BoundTable } from '../lib/spec.ts';
import {
  codeList, codeProject, entryRefsIn, outsideBrackets, partVersions, readAliases, readCodeSegments, readEntryRef, readLanding, readLines,
  readPrerequisites, readState, splitOutside, type CellReading,
} from '../lib/three-cells.ts';
import { cell, KREPI_TARGET_CODES, KREPI_TARGET_PAGE, NONE, plain, splitTop, uniq } from './plans-util.ts';

/** A scope item with the fields the model does not have yet (see model_requests). */
export interface PlanScopeItem extends ScopeItem {
  /** Code (kalyx, kosmo, koine and kyto codes, krepi codes); 「name」 items have none. */
  code?: string;
  /** Every version the item lands in (split codes and partly instantiated items have several). */
  versions: EntityId[];
  /** Landing cell as written (落点, 各部分的落点). */
  landing?: Md;
  /** 状态 as written (krepi, kyto). */
  status?: Md;
  /** Requirements covered (覆盖需求, 需求编号). */
  covers?: Md;
  /** Code domain (kosmo, kyto: the ### heading of its code table, e.g. "S 显示协议与显示服务器"). */
  domain?: string;
  /**
   * Milestones or tasks that instantiate it (状态 "已实例化：`kyto/0.1/E00`", kalyx 整体落点 notes); where those name
   * none, the ids of `cells` (the migration window, idsOr).
   */
  instantiatedAs?: EntityId[];
}

export interface ScopeParse {
  items: PlanScopeItem[];
  diagnostics: Diagnostic[];
}

/** Version ids named in a landing list: "0.1、0.4", "0.2：…；0.3：…", "1.0 之后". */
export function landingVersions(project: string, text: string): EntityId[] {
  const out: EntityId[] = [];
  for (const m of text.matchAll(/(?<![0-9.])(\d+\.\d+)(\s*之后)?(?![0-9.])/g)) out.push(`${project}@${m[1]}${m[2] ? '+' : ''}`);
  return uniq(out);
}

const scopeId = (project: string, key: string) => `scope:${project}:${key}`;

/** `fields.version`: the version it belongs to (krepi's entries); without it, its only version. */
function item(project: ProjectId, key: string, title: string, fields: Partial<PlanScopeItem>, src: PlanScopeItem['src']): PlanScopeItem {
  const versions = fields.versions ?? [];
  const version = fields.version ?? (versions.length === 1 ? versions[0] : undefined);
  return {
    id: scopeId(project, key), kind: 'scope-item', title, project, name: key, text: '', prerequisites: [],
    ...fields, versions, ...(version !== undefined ? { version } : {}), ...(src ? { src } : {}),
  };
}

const prereqs = (raw: string | undefined): Md[] => (raw && !NONE.test(raw.trim()) ? splitTop(raw, '；') : []);

// ---- 三格的文法 (koine/0.3/A02/T00 D1) ----

/**
 * How `project`'s cells are read by 三格的文法: the words and key tables of the run's spec and the project's
 * version ids in the version table's order; undefined without the spec's section (nothing is read then).
 */
export function cellReading(project: ProjectId, versions: readonly EntityId[], spec = tableSpec()): CellReading | undefined {
  return spec?.threeCells ? { words: spec.threeCells, keys: spec, project, versions } : undefined;
}

/** `cells` without the fields not read (undefined; a cell read as none, “—”, keeps its empty list); undefined when none is left. */
function cellsOf(c: ScopeCells): { cells?: ScopeCells } {
  const out = Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) as ScopeCells;
  return Object.keys(out).length > 0 ? { cells: out } : {};
}

/** The plain text of column `i` of a bound row (as the gate reads it), or undefined. */
const plainCell = (b: BoundTable, row: MdRow, i: number) => plainAt(b, row, i)?.trim();

/** A landing cell read, or undefined (no reading, no column, or not written as the grammar says). */
const landingOf = (r: CellReading | undefined, text: string | undefined, entryNotes = false): LandingPart[] | undefined =>
  (r && text !== undefined ? readLanding(text, r, { entryNotes }) : undefined);

/** An entry reference list (；-separated, 条目引用) read, or undefined when any piece is none. */
function entryRefsOf(r: CellReading | undefined, text: string | undefined): EntryRef[] | undefined {
  if (!r || text === undefined || text.trim() === '') return undefined;
  const refs = splitOutside(text.replace(/`/g, ''), '；').map(x => readEntryRef(x, r.words.projects, r.words.relative));
  return refs.every(x => x !== undefined) ? refs as EntryRef[] : undefined;
}

/**
 * kyto's entry table 代码 cell (L11, the value type 代码列表) read as the project's codes, as a whole as the gate judges it
 * (`codeList`: codes separated by 、, none followed by a bracket; koine/0.3/A04/T01), or undefined: the cell is then not
 * read, the entry's other cells are (OD-D319 question 4).
 */
function codeListOf(r: CellReading | undefined, text: string | undefined): EntityId[] | undefined {
  if (!r || text === undefined) return undefined;
  const items = codeList(text, c => codeProject(c, r.project, r.keys) !== undefined, r.words.projects, false);
  return items && items.every(x => x.problem === undefined) ? items.map(x => scopeId(r.project, x.code)) : undefined;
}

/** The instantiation states of the spec (the value type 实例化状态). */
const states = () => tableSpec()?.enumeration('实例化状态') ?? [];

/**
 * A code's cells: its landing (the catalogue's cell, else `whole`, a kalyx 整体落点 row read), its split row and
 * the versions (the union of the split parts' where the code has a split row, else the landing's); `extra` the
 * other cells of the row. A split row not written so gives no versions: the landing lists a subset of them
 * (krepi's only the versions its scale counts), so taking it would read the cell in part (OD-D319 question 4).
 */
function codeCells(r: CellReading | undefined, landing: string | undefined, split: string | undefined, extra: ScopeCells = {}, whole?: LandingPart[]): { cells?: ScopeCells } {
  if (!r) return {};
  const l = landingOf(r, landing) ?? whole, sp = landingOf(r, split, r.project === 'krepi');
  const versions = split !== undefined ? (sp ? partVersions(sp, r) : undefined) : l ? partVersions(l, r) : undefined;
  return cellsOf({ ...extra, landing: l, split: sp, versions });
}

/** The instantiation ids `cells` reads (its landing's, split parts', krepi's code segments' and kyto's lines'), in that order. */
function cellIds(c: ScopeCells | undefined): EntityId[] {
  if (!c) return [];
  return uniq([
    ...[...(c.landing ?? []), ...(c.split ?? [])].flatMap(p => p.instantiatedAs ?? []),
    ...(c.segments ?? []).flatMap(s => s.parts.flatMap(p => p.codes.flatMap(x => x.instantiatedAs ?? []))),
    ...(c.lines ?? []).flatMap(l => l.parts).flatMap(p => p.instantiatedAs ?? []),
  ]);
}

/**
 * The migration window (koine/0.3/A02/T00 no 71) for the instantiation ids: `old`, the old reading's, where it
 * reads any; where it reads none and `cells` reads some, theirs (a migrated 状态 cell writes the state only, the
 * ids moving to the cell the landing is in, OD-D185 question 7). Only where the old reading reads ids at all:
 * krepi's and kyto's entries (状态) and kalyx's codes (整体落点, 拆分的代码).
 */
function idsOr(old: { instantiatedAs?: EntityId[] }, cells: { cells?: ScopeCells }): { instantiatedAs?: EntityId[] } {
  if (old.instantiatedAs?.length) return { instantiatedAs: old.instantiatedAs };
  const ids = cellIds(cells.cells);
  return ids.length > 0 ? { instantiatedAs: ids } : {};
}

/** Labels of the krepi 代码 cell whose codes land in no numbered version. */
const UNPLACED_PARTS = new Set(['浮动', '待定', '不排']);

/**
 * The krepi target scope. Items (「name」) come from a `| 条目 | 内容 | … |` table: on the
 * per-version pages (`pages`, plans/krepi-target-v<x.y>.md, since ADR-0052), under the ### 0.x
 * sections of `text` (earlier commits), or under another ### section of `text` (翻盖接入 HIL 之后的
 * 第一次实例化: no numbered version, the section title is the landing). Codes come from the code
 * catalogue (`codes`, plans/krepi-target-codes.md): one item per code (level 'code').
 */
/**
 * `legacy`: the text is a version in history, read with the old headers of lib/legacy.ts too. `order`:
 * krepi's version ids in the version table's order, for the cells 三格的文法 reads.
 */
export function parseKrepiScope(text: string, path: string, ctx: ParseCtx, pages: Readonly<Record<string, string>> = {}, codes?: string, legacy = false, order: readonly EntityId[] = []): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const reading = cellReading('krepi', order);
  const catalogue = codes !== undefined ? parseKrepiCodes(codes, KREPI_TARGET_CODES, ctx, reading) : undefined;
  const known = catalogue ? new Set(catalogue.items.map(c => c.code.code!)) : undefined;
  // L10: 条目, 内容, 代码, 覆盖需求, 承接的旧任务, 前提与待决定, 状态.
  const rows = (p: string, version: EntityId | undefined, { t, b }: { t: MdTable; b: BoundTable }, landing?: string) => {
    for (const row of t.rows) {
      // "文档服务与应用平台（原名「文档与 GUI 桥接」）": the item is referred to by its name alone.
      const cellName = plain(cellAt(b, row, 0) ?? '');
      const former = /\s*（(原名[^（）]*)）$/.exec(cellName);
      const name = former ? cellName.slice(0, former.index) : cellName;
      if (!name) continue;
      const status = cellAt(b, row, 6);
      const codeCell = cellAt(b, row, 2);
      const parts = codeCell !== undefined ? krepiCodeParts(codeCell, version) : [];
      const unknown = known ? uniq(parts.flatMap(x => x.codes).filter(c => !known.has(c))) : [];
      if (unknown.length > 0) out.diagnostics.push(diag('warning', 'scope-code-unknown', `${p}: 「${name}」 names ${unknown.join('、')}, which the code catalogue does not list`, ctx.src(p, row.line)));
      const codeParts: ScopeCodePart[] = parts.map(x => ({
        label: x.label, ...(x.version ? { version: x.version } : {}),
        codes: x.codes.filter(c => !known || known.has(c)).map(c => scopeId('krepi', c)),
      }));
      const versions = uniq([...(version ? [version] : []), ...parts.flatMap(x => (x.version ? [x.version] : []))]);
      const text = cellAt(b, row, 1) ?? '';
      const covers = cellAt(b, row, 3);
      // 三格的文法: the 代码 cell by segment, 前提与待决定 by clause (its pending decisions too), 状态 and the former names.
      const aliases = readAliases(cellName);
      const segments = reading && codeCell !== undefined ? readCodeSegments(plainCell(b, row, 2) ?? '', reading, version) : undefined;
      const cells = reading ? cellsOf({
        segments,
        // The version page it is on, then its codes' (ADR-0052 decision 10; 0.3's DD-340).
        versions: segments && uniq([...(version ? [version] : []), ...segments.flatMap(s => s.parts.flatMap(p => p.versions))]),
        prerequisites: b.col(5) !== -1 ? readPrerequisites(cellAt(b, row, 5) ?? '', reading, { pending: true }) : undefined,
        state: status !== undefined ? readState(plainCell(b, row, 6) ?? '', states()) : undefined,
        aliases: aliases.length > 0 ? aliases : undefined,
      }) : {};
      out.items.push(item('krepi', name, name, {
        text: former ? `${former[1]}。${text}` : text, versions, prerequisites: prereqs(cellAt(b, row, 5)),
        // An entry belongs to the version of its page, whatever versions its codes land in (ADR-0052 decision 10).
        ...(version ? { version } : {}),
        ...(status ? { status } : {}), ...(covers ? { covers } : {}),
        ...(landing ? { landing } : {}),
        ...(codeParts.length > 0 ? { codeParts, codes: uniq(codeParts.flatMap(x => x.codes)) } : {}),
        ...idsOr(instantiation(status), cells),
        summary: text,
        ...cells,
      }, ctx.src(p, row.line)));
    }
  };
  const itemTable = (d: MdDoc, sec?: MdSection) => typedTables(d.tables(sec), 'L10', legacy)[0];
  for (const sec of doc.allSections().filter(s => s.depth === 3)) {
    const t = itemTable(doc, sec);
    if (!t) continue;
    const vm = /^(\d+\.\d+)\s/.exec(sec.title);
    rows(path, vm ? `krepi@${vm[1]}` : undefined, t, vm ? undefined : sec.title);
  }
  for (const [p, page] of Object.entries(pages).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))) {
    const v = KREPI_TARGET_PAGE.exec(p)?.[1];
    if (!v) continue;
    const pd = parseMd(page);
    const t = itemTable(pd);
    if (!t) {
      out.diagnostics.push(diag('warning', 'table-header-drift', `${p}: no ${headerText('L10')} table`, ctx.src(p)));
      continue;
    }
    rows(p, `krepi@${v}`, t);
  }
  if (out.items.length === 0) out.diagnostics.push(diag('warning', 'scope-empty', `${path}: no 条目 tables under ### 0.x sections or on the per-version pages`, ctx.src(path)));
  dupes(out, path, ctx);
  if (catalogue) {
    const names = new Set(out.items.map(i => i.name));
    for (const { code: c, itemNames } of catalogue.items) {
      const missing = itemNames.filter(n => !names.has(n));
      if (missing.length > 0) out.diagnostics.push(diag('warning', 'scope-item-unknown', `${KREPI_TARGET_CODES}: ${c.code} hangs on ${missing.map(n => `「${n}」`).join('')}, which is no item`, c.src ?? ctx.src(KREPI_TARGET_CODES)));
      const items = itemNames.filter(n => names.has(n)).map(n => scopeId('krepi', n));
      out.items.push({ ...c, ...(items.length > 0 ? { items } : {}) });
    }
    out.diagnostics.push(...catalogue.diagnostics);
    const stated = /共\s*(\d+)\s*个代码/.exec(doc.text)?.[1];
    if (stated && Number(stated) !== catalogue.items.length) {
      out.diagnostics.push(diag('warning', 'scope-count-mismatch', `${path}: states ${stated} codes, the catalogue lists ${catalogue.items.length}`, ctx.src(path)));
    }
  }
  return out;
}

/**
 * Parts of a krepi item's 代码 cell: "本版：KO02、KO08（…）。余部：0.3（KI05、KM03）；0.5（KS07（…））。",
 * "先行部分：0.2（KP01）", "浮动：BP12、BP14。余部：1.1（BP14（…））。". 本版 is `home` (the page's
 * version); 先行部分 and 余部 name versions, each with its codes; 浮动, 待定 and 不排 name none.
 */
export function krepiCodeParts(raw: Md, home?: EntityId): { label: string; version?: EntityId; codes: string[] }[] {
  const out: { label: string; version?: EntityId; codes: string[] }[] = [];
  const codesOf = (s: string) => uniq([...s.matchAll(codeShape('krepi', true))].map(m => m[0]));
  for (const seg of splitTop(plain(raw), '。')) {
    const m = /^([^：（）]{1,8})：\s*([\s\S]*)$/.exec(seg);
    if (!m) continue;
    const label = m[1].trim(), body = m[2];
    if (label === '本版') {
      out.push({ label, ...(home ? { version: home } : {}), codes: codesOf(body) });
    } else if (UNPLACED_PARTS.has(label)) {
      out.push({ label, codes: codesOf(body) });
    } else {
      for (const part of splitTop(body, '；')) {
        const v = /^(\d+\.\d+)(?![0-9.])/.exec(part.trim());
        out.push({ label, ...(v ? { version: `krepi@${v[1]}` } : {}), codes: codesOf(v ? part.trim().slice(v[0].length) : part) });
      }
    }
  }
  return out;
}

/** A krepi code and the names of its 所挂条目, which the caller resolves against the items. */
interface KrepiCode { code: PlanScopeItem; itemNames: string[] }

/**
 * The krepi code catalogue: `| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |` tables under the ### domain
 * sections of ## 代码目录 (the code cell links its research section), the 拆分的代码 table (`| 代码 |
 * 名称 | 各部分的落点 |`: the text of a split code) and the 代码清单 table (`| 版本 | 代码 | 个数 |`,
 * checked against the landings).
 */
/** `reading`: how the cells 三格的文法 reads are read (cellReading), none without it. */
export function parseKrepiCodes(text: string, path: string, ctx: ParseCtx, reading?: CellReading): { items: KrepiCode[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const items: KrepiCode[] = [], diagnostics: Diagnostic[] = [];
  const cat = doc.section('代码目录', 2);
  // L01: 代码, 名称, 所挂条目, 验证等级, 落点; L07: 代码, 名称, 各部分的落点; T37: 版本, 代码, 个数.
  const tables = cat ? typedTables(doc.tables(cat), 'L01') : [];
  if (tables.length === 0) diagnostics.push(diag('warning', 'table-header-drift', `${path}: no ${headerText('L01')} tables under ## 代码目录`, ctx.src(path)));
  const splitTable = typedTables(doc.tables(), 'L07')[0];
  const split = splitTable?.t;
  const parts = new Map<string, Md>();
  const partsPlain = new Map<string, string>();
  for (const row of split?.rows ?? []) {
    parts.set(plain(row.cells[0] ?? ''), cellAt(splitTable!.b, row, 2) ?? '');
    partsPlain.set(plain(row.cells[0] ?? ''), plainCell(splitTable!.b, row, 2) ?? '');
  }
  for (const { t, b } of tables) {
    const domain = t.section?.title;
    for (const row of t.rows) {
      const code = plain(cellAt(b, row, 0) ?? '');
      if (!codeShape('krepi').test(code)) {
        diagnostics.push(diag('warning', 'scope-code', `${path}: ${JSON.stringify(code)} is not a code`, ctx.src(path, row.line)));
        continue;
      }
      const name = plain(cellAt(b, row, 1) ?? '');
      const attached = cellAt(b, row, 2) ?? '';
      const itemNames = uniq(scopeRefs(attached).filter(r => !r.project || r.project === 'krepi').map(r => r.name));
      const landing = cellAt(b, row, 4) ?? '';
      const assurance = plain(cellAt(b, row, 3) ?? '');
      const link = row.links.find(l => l.cell === b.col(0));
      const research = link ? researchRef(path, link.url) : undefined;
      const splitText = parts.get(code);
      items.push({
        code: item('krepi', code, `${code} ${name}`, {
          code, level: 'code', text: splitText ?? name, summary: name, versions: landingVersions('krepi', plain(landing)), landing,
          ...(domain ? { domain } : {}),
          ...(itemNames.length === 0 && plain(attached) && !NONE.test(plain(attached)) ? { attachedText: attached } : {}),
          ...(assurance && !NONE.test(assurance) ? { assurance } : {}),
          ...(research ? { research } : {}),
          ...codeCells(reading, plainCell(b, row, 4), partsPlain.get(code), { attached: entryRefsOf(reading, plainCell(b, row, 2)) }),
        }, ctx.src(path, row.line)),
        itemNames,
      });
    }
  }
  const byCode = new Set(items.map(c => c.code.code!));
  for (const code of parts.keys()) {
    if (!byCode.has(code)) diagnostics.push(diag('warning', 'scope-split-unknown', `${path}: 拆分的代码 lists ${code}, which the catalogue does not`, ctx.src(path, split!.line)));
  }
  for (const { code: c } of items) {
    const p = parts.get(c.code!);
    if (c.versions.length > 1 && p === undefined) diagnostics.push(diag('info', 'scope-split-missing', `${path}: ${c.code} lands in ${c.versions.length} versions but has no 拆分的代码 row`, c.src ?? ctx.src(path)));
  }
  const listTable = typedTables(doc.tables(), 'T37')[0];
  for (const row of listTable?.t.rows ?? []) {
    const lb = listTable!.b;
    const v = /^(\d+\.\d+)$/.exec(plain(cellAt(lb, row, 0) ?? ''))?.[1];
    if (!v) continue;
    // The codes outside brackets (koine/0.3/A04/T01): a code in a bracket, which the gate reports, is not listed.
    const listed = uniq([...outsideBrackets(plain(cellAt(lb, row, 1) ?? '')).matchAll(codeShape('krepi', true))].map(m => m[0])).sort();
    const placed = items.filter(c => c.code.versions.includes(`krepi@${v}`)).map(c => c.code.code!).sort();
    const stated = Number(plain(cellAt(lb, row, 2) ?? ''));
    if (listed.join() !== placed.join() || (stated && stated !== listed.length)) {
      const only = (a: string[], b: string[]) => a.filter(x => !b.includes(x));
      diagnostics.push(diag('warning', 'scope-count-mismatch',
        `${path}: 代码清单 ${v} states ${stated || '?'} and lists ${listed.length} codes, ${placed.length} land there by 落点${only(listed, placed).length ? `; listed only: ${only(listed, placed).join('、')}` : ''}${only(placed, listed).length ? `; placed only: ${only(placed, listed).join('、')}` : ''}`,
        ctx.src(path, row.line)));
    }
  }
  return { items, diagnostics };
}

/** casxi-build path and anchor of a link written in `from` ("../docs/research/krepi-target/ko-….md#ko02-…"). */
function researchRef(from: string, url: string): { path: string; anchor?: string } | undefined {
  if (/^[a-z]+:/i.test(url)) return undefined;
  const [file, anchor] = url.split('#', 2);
  if (!file) return undefined;
  const dec = (x: string) => { try { return decodeURIComponent(x); } catch { return x; } };
  const path = posix.normalize(posix.join(posix.dirname(from), dec(file)));
  return { path, ...(anchor ? { anchor: dec(anchor) } : {}) };
}

/**
 * Versions named in a landing cell ("横握 0.2–0.4；翻盖 0.3–0.5（合盖接线 0.3）；共用 0.2", "1.0 之后"):
 * EN DASH ranges are expanded over `order` (the project's version ids in table order), code spans
 * (`kyto/0.1/E00/T02`) are ignored.
 */
export function rangeVersions(project: string, raw: string, order: readonly EntityId[] = []): EntityId[] {
  const t = raw.replace(/`[^`]*`/g, ' ');
  const out: EntityId[] = [];
  for (const m of t.matchAll(/(?<![0-9.])(\d+\.\d+)(?:\s*–\s*(\d+\.\d+))?(\s*之后)?(?![0-9.])/g)) {
    const a = `${project}@${m[1]}${m[3] && !m[2] ? '+' : ''}`;
    if (!m[2]) {
      out.push(a);
      continue;
    }
    const b = `${project}@${m[2]}${m[3] ? '+' : ''}`;
    const i = order.indexOf(a), j = order.indexOf(b);
    if (i >= 0 && j >= i) out.push(...order.slice(i, j + 1));
    else out.push(a, b);
  }
  const at = (v: EntityId) => (order.includes(v) ? order.indexOf(v) : order.length);
  return uniq(out).sort((x, y) => at(x) - at(y));
}

/**
 * kyto: the 「name」 items, then the codes of ## 代码目录 (parseKytoCodes). `order` is kyto's version
 * ids in table order (to expand landing ranges); `openVersion` (the "0.2 起" row of older commits)
 * takes what is not instantiated when the table has no 落点 column.
 */
/** `legacy`: the text is a version in history, read with the old headers of lib/legacy.ts too. */
export function parseKytoScope(text: string, path: string, ctx: ParseCtx, openVersion?: EntityId, order: readonly EntityId[] = [], legacy = false): ScopeParse {
  const doc = parseMd(text);
  const reading = cellReading('kyto', order);
  const out = kytoItems(doc, path, ctx, openVersion, order, legacy, reading);
  const codes = parseKytoCodes(doc, path, ctx, reading);
  out.items.push(...codes.items);
  out.diagnostics.push(...codes.diagnostics);
  return out;
}

function kytoItems(doc: MdDoc, path: string, ctx: ParseCtx, openVersion: EntityId | undefined, order: readonly EntityId[], legacy: boolean, reading?: CellReading): ScopeParse {
  const out: ScopeParse = { items: [], diagnostics: [] };
  // L11: 条目, 内容, 代码, 需求编号, 前提, 落点（横握；翻盖；共用）, 状态.
  const found = typedTables(doc.tables(), 'L11', legacy)[0];
  if (!found) {
    out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no ${headerText('L11')} table`, ctx.src(path)));
    return out;
  }
  const { t, b } = found;
  const preCol = b.col(4);
  const landCol = b.col(5);
  for (const row of t.rows) {
    const name = plain(cellAt(b, row, 0) ?? '');
    if (!name) continue;
    const status = cellAt(b, row, 6) ?? '';
    // 三格的文法: the 代码 column (DD-112), 前提 by clause, 落点 by line and 状态.
    const lines = reading && landCol >= 0 ? readLines(plainCell(b, row, 5) ?? '', reading) : undefined;
    const cells = reading ? cellsOf({
      codes: codeListOf(reading, plainCell(b, row, 2)),
      prerequisites: preCol >= 0 ? readPrerequisites(cell(row, preCol), reading) : undefined,
      lines,
      versions: lines && partVersions(lines.flatMap(l => l.parts), reading!),
      state: readState(plainCell(b, row, 6) ?? '', states()),
    }) : {};
    // The ids of 状态; where it names none (a migrated row: the 落点 cell has them), the ones `cells` reads.
    const inst = idsOr(instantiation(status), cells);
    const full = /^已实例化/.test(plain(status));
    const landing = landCol >= 0 ? cell(row, landCol) : undefined;
    const versions = uniq([
      ...(inst.instantiatedAs ?? []).map(id => parseWorkId(id)).filter(w => w?.stage).map(w => `${w!.project}@${w!.stage}`),
      ...(landing !== undefined ? rangeVersions('kyto', landing, order) : !full && openVersion ? [openVersion] : []),
    ]);
    out.items.push(item('kyto', name, name, {
      text: cellAt(b, row, 1) ?? '', versions, prerequisites: prereqs(preCol >= 0 ? cell(row, preCol) : undefined), status,
      ...(landing ? { landing } : {}),
      ...(cellAt(b, row, 3) ? { covers: cellAt(b, row, 3) } : {}), ...inst, summary: cellAt(b, row, 1) ?? '',
      ...cells,
    }, ctx.src(path, row.line)));
  }
  dupes(out, path, ctx);
  return out;
}

/**
 * kyto's code catalogue: the tables of ## 代码目录 whose first header is 代码, written
 * `| 代码 | 名称 | 归属 | 落点 |` under one ### heading per domain. Each row is a code entry
 * `scope:kyto:<code>` as kosmo reads its rows: title "<code> <名称>", 名称 as summary, the ### heading
 * as domain, the research section its code cell links, its 拆分的代码 cell (else 名称) as text and 落点
 * as written. It has no versions: kyto's version entities do not list codes, and 归属 is not read.
 * A row that cannot be read, or not fully, is one warning: the rows of a table whose first header is
 * 代码 but whose header is another (`table-header-drift`, not read), a first cell that is no code
 * (`scope-code`), a code read before in the section (`scope-duplicate`, the first row kept), a code
 * cell that links no file under docs/research/ (`scope-code-research`, read without research). Once
 * per page: no table whose first header is 代码 (`table-header-drift`) and a stated total that is not
 * the number of codes read (`scope-count-mismatch`). Without the section (commits before ADR-0041)
 * there are no codes and nothing is reported.
 */
export function parseKytoCodes(doc: MdDoc, path: string, ctx: ParseCtx, reading?: CellReading): ScopeParse {
  const out: ScopeParse = { items: [], diagnostics: [] };
  const cat = doc.section('代码目录', 2);
  if (!cat) return out;
  // L07: 代码, 名称, 各部分的落点; L04: 代码, 名称, 归属, 落点.
  const splitTable = typedTables(doc.tables(), 'L07')[0];
  const parts = new Map<string, Md>();
  const partsPlain = new Map<string, string>();
  for (const row of splitTable?.t.rows ?? []) {
    parts.set(plain(row.cells[0] ?? ''), cellAt(splitTable!.b, row, 2) ?? '');
    partsPlain.set(plain(row.cells[0] ?? ''), plainCell(splitTable!.b, row, 2) ?? '');
  }
  const header = headerText('L04');
  const first = tableSpec()?.name('L04', 0);
  const tables = first === undefined ? [] : doc.tables(cat).filter(t => t.headers[0] === first);
  if (tables.length === 0) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no ${header} tables under ## 代码目录`, ctx.src(path, cat.line)));
  const seen = new Set<string>();
  for (const t of tables) {
    const b = bindTable(t, 'L04');
    if (!b) {
      for (const row of t.rows) {
        out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: a row of a | ${t.headers.join(' | ')} | table under ## 代码目录, expected ${header}; not read`, ctx.src(path, row.line)));
      }
      continue;
    }
    const domain = t.section?.title;
    for (const row of t.rows) {
      const code = plain(row.cells[0] ?? '');
      if (!codeShape('kyto').test(code)) {
        out.diagnostics.push(diag('warning', 'scope-code', `${path}: ${JSON.stringify(code)} is not a code`, ctx.src(path, row.line)));
        continue;
      }
      if (seen.has(code)) {
        out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${scopeId('kyto', code)} appears twice`, ctx.src(path, row.line)));
        continue;
      }
      seen.add(code);
      const name = cellAt(b, row, 1) ?? '';
      const link = row.links.find(l => l.cell === 0);
      const research = link ? researchRef(path, link.url) : undefined;
      const linked = research?.path.startsWith('docs/research/') ? research : undefined;
      if (!linked) out.diagnostics.push(diag('warning', 'scope-code-research', `${path}: ${code} links no file under docs/research/; read without a research section`, ctx.src(path, row.line)));
      // The versions by 落点 (0.1's DD-112) are read into `cells` only: `versions` stays empty until the switch (koine/0.3/A02/T01).
      out.items.push(item('kyto', code, `${code} ${plain(name)}`, {
        code, text: parts.get(code) ?? name, versions: [], landing: cellAt(b, row, 3) ?? '', summary: name,
        ...(domain ? { domain } : {}),
        ...(linked ? { research: linked } : {}),
        ...codeCells(reading, plainCell(b, row, 3), partsPlain.get(code)),
      }, ctx.src(path, row.line)));
    }
  }
  checkTotal(doc, out, path, ctx);
  return out;
}

/** "已实例化：`kyto/0.1/E00`" / "部分实例化：…`kyto/0.1/H01`…" → the work IDs named. */
function instantiation(status: string | undefined): { instantiatedAs?: EntityId[] } {
  if (!status || !/实例化：/.test(status)) return {};
  const ids = uniq(scanRefs(status, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
  return ids.length > 0 ? { instantiatedAs: ids } : {};
}

/**
 * The codes of a kalyx 整体落点 row (L09) read by 三格的文法, as the gate judges the row (koine/0.3/A04/T01): the
 * version cell and each code's bracket of instantiation ids (as in a landing cell's head) as one part. The version cell
 * is a version of the value type 版本 (x.y and a row of the version table, the gate's `cellProblem`; not “之后”, “起”
 * or a range, 0.3's DD-284), else the row is not read. The code cell is read by code (`codeList`): a code whose brackets
 * the gate reports is not read and the other codes of the row are, each an entity of its own (DD-279); a cell with a
 * piece that is no code is not read at all.
 */
function wholeRow(version: string, codes: string, r: CellReading): [string, LandingPart[]][] {
  const v = version.replace(/`/g, '').trim();
  if (!/^\d+\.\d+$/.test(v) || (r.versions.length > 0 && !r.versions.includes(`${r.project}@${v}`))) return [];
  const out: [string, LandingPart[]][] = [];
  for (const c of codeList(codes, x => codeProject(x, r.project, r.keys) !== undefined, r.words.projects, true) ?? []) {
    if (c.problem !== undefined) continue;
    const parts = readLanding(c.note === undefined ? v : `${v}（${c.note}）`, r);
    // Left out without a diagnostic, as the reading leaves out what it cannot read and only the gate reports (OD-D319
    // question 4). The gate took this code (an x.y version and a bracket of ids by `instantiationIds`, the shape
    // `readLanding` reads after a version), so `parts` is not expected to be undefined (none in review 1's 40 edge cases);
    // were it, only this code would be left out, the other codes of the row read (DD-279).
    if (parts) out.push([c.code, parts]);
  }
  return out;
}

/**
 * kalyx codes. Names: 地基组件 and 旧项 tables, and the archived CAS target scope (`archive`,
 * plans/archive/cas-target-scope.md) for A1–Q7 and X1–X8. Versions: 整体落点 and 拆分的代码. `order`:
 * kalyx's version ids in the version table's order, for the cells 三格的文法 reads; a catalogue code
 * neither table lists is an entry when its catalogue landing is written so (the migrated writing, OD-D185
 * question 10), else `scope-unplaced`.
 */
export function parseKalyxScope(text: string, path: string, ctx: ParseCtx, archive?: string, order: readonly EntityId[] = []): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const reading = cellReading('kalyx', order);
  const names = new Map<string, { name: string; text: Md; line: number; path: string }>();
  if (archive) {
    const adoc = parseMd(archive);
    for (const t of adoc.tables().filter(x => x.headers[0] === '子功能' || x.headers[0] === '代号')) {
      for (const row of t.rows) {
        const m = /^([A-Z]\d{1,2}|X\d)\s+(.+)$/.exec(plain(row.cells[0] ?? ''));
        if (m) names.set(m[1], { name: m[2], text: row.cells[1] ?? '', line: row.line, path: 'plans/archive/cas-target-scope.md' });
      }
    }
  }
  const catalog = new Map<string, { name: string; text: Md; landing: Md; landingPlain: string; line: number }>();
  // L05 (代码, 冻结树中的能力, 落点) and L06 (代码, 组件, 落点, 计划的首个生产调用者): the name is the second column.
  for (const { t, b } of typedTables(doc.tables(), ['L05', 'L06'])) {
    for (const row of t.rows) {
      const code = plain(row.cells[0] ?? '');
      if (!code) continue;
      const raw = cellAt(b, row, 1) ?? '';
      catalog.set(code, { name: plain(raw).split('：')[0], text: raw, landing: cellAt(b, row, 2) ?? '', landingPlain: plainCell(b, row, 2) ?? '', line: row.line });
    }
  }
  // L09: 版本, 代码, 个数; L08: 代码, 各部分的落点.
  const wholeTable = typedTables(doc.tables(), 'L09')[0];
  const splitTable = typedTables(doc.tables(), 'L08')[0];
  if (!wholeTable) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no 整体落点 table (${headerText('L09')})`, ctx.src(path)));
  if (!splitTable) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no 拆分的代码 table (${headerText('L08')})`, ctx.src(path)));
  const placed = new Map<string, { versions: EntityId[]; landing: Md; line: number; instantiatedAs?: EntityId[] }>();
  // 三格的文法: a code's 整体落点 row read as one part (the version, the code's notes), and its 拆分的代码 cell.
  const whole = new Map<string, LandingPart[]>();
  const splitPlain = new Map<string, string>();
  for (const row of wholeTable?.t.rows ?? []) {
    const wb = wholeTable!.b;
    const label = plain(cellAt(wb, row, 0) ?? '');
    const version = landingVersions('kalyx', label)[0];
    const codes = splitTop(cellAt(wb, row, 1) ?? '', '、');
    const stated = Number(plain(cellAt(wb, row, 2) ?? ''));
    if (stated && stated !== codes.length) out.diagnostics.push(diag('warning', 'scope-count-mismatch', `${path}: 整体落点 ${label} states ${stated} codes, lists ${codes.length}`, ctx.src(path, row.line)));
    for (const c of codes) {
      const code = plain(c.replace(/（.*$/, ''));
      const inst = uniq(scanRefs(c, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
      if (placed.has(code)) out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${code} placed twice`, ctx.src(path, row.line)));
      placed.set(code, { versions: version ? [version] : [], landing: label, line: row.line, ...(inst.length ? { instantiatedAs: inst } : {}) });
    }
    if (reading) for (const [code, parts] of wholeRow(plainCell(wb, row, 0) ?? '', plainCell(wb, row, 1) ?? '', reading)) whole.set(code, parts);
  }
  for (const row of splitTable?.t.rows ?? []) {
    const code = plain(cellAt(splitTable!.b, row, 0) ?? '');
    const landing = cellAt(splitTable!.b, row, 1) ?? '';
    const versions = uniq([...plain(landing).matchAll(/(?:^|；)\s*(\d+\.\d+(?:\s*之后)?)(?:\s*(?:队首|起))?[：:]/g)].flatMap(m => landingVersions('kalyx', m[1])));
    if (placed.has(code)) out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${code} is both whole and split`, ctx.src(path, row.line)));
    const inst = uniq(scanRefs(landing, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
    placed.set(code, { versions, landing, line: row.line, ...(inst.length ? { instantiatedAs: inst } : {}) });
    splitPlain.set(code, plainCell(splitTable!.b, row, 1) ?? '');
  }
  // The catalogue's landing is the code's (OD-D185 question 10); 整体落点 holds the archived subfeatures.
  const cellsFor = (code: string) => {
    const cat = catalog.get(code);
    if (cat) return codeCells(reading, cat.landingPlain, splitPlain.get(code));
    return codeCells(reading, undefined, splitPlain.get(code), {}, whole.get(code));
  };
  for (const [code, p] of placed) {
    const cat = catalog.get(code), arc = names.get(code);
    const name = cat?.name ?? arc?.name;
    if (!name) out.diagnostics.push(diag('info', 'scope-code-unnamed', `${path}: code ${code} has no name in the code catalogue or the archived scope`, ctx.src(path, p.line)));
    const cells = cellsFor(code);
    out.items.push(item('kalyx', code, name ? `${code} ${name}` : code, {
      code, text: cat?.text ?? arc?.text ?? '', versions: p.versions, landing: p.landing,
      ...idsOr(p, cells),
      ...cells,
    }, ctx.src(path, cat?.line ?? p.line)));
  }
  for (const [code, cat] of catalog) {
    if (placed.has(code)) continue;
    const cells = cellsFor(code);
    if (!cells.cells?.landing) {
      out.diagnostics.push(diag('warning', 'scope-unplaced', `${path}: catalogue code ${code} is in neither 整体落点 nor 拆分的代码`, ctx.src(path, cat.line)));
      continue;
    }
    // Written as the migrated page writes it: an entry, its versions read into `cells` only until the switch (D5);
    // its instantiation ids, which 整体落点 and 拆分的代码 gave before the migration, the ones `cells` reads.
    out.items.push(item('kalyx', code, `${code} ${cat.name}`, { code, text: cat.text, versions: [], landing: cat.landing, ...idsOr({}, cells), ...cells }, ctx.src(path, cat.line)));
  }
  checkTotal(doc, out, path, ctx);
  return out;
}

/**
 * The target scope of a project without tables of its own (kosmo, koine and every project founded later; koine/0.3/A02/T02
 * D3): the code catalogue's tables under `## 代码目录` (L02: 代码 | 名称 | 落点; koine's L03 with a 内容 column, which
 * becomes the item text) and the split codes (L07), each code by the shapes of the project's row of the key table
 * (lib/vocab.ts codeShape), its landing, parts and instantiation ids read by 三格的文法 into `cells`. `order`: the
 * project's version ids in the version table's order, for the cells 三格的文法 reads.
 */
export function parseCodeScope(project: ProjectId, text: string, path: string, ctx: ParseCtx, order: readonly EntityId[] = []): ScopeParse {
  const doc = parseMd(text);
  const out: ScopeParse = { items: [], diagnostics: [] };
  const reading = cellReading(project, order);
  const cat = doc.section('代码目录', 2);
  // L07: 代码, 名称, 各部分的落点; L02 (kosmo: 代码, 名称, 落点) and L03 (koine: 代码, 名称, 内容, 落点).
  const splitTable = typedTables(doc.tables(), 'L07')[0];
  const parts = new Map<string, Md>();
  const partsPlain = new Map<string, string>();
  for (const row of splitTable?.t.rows ?? []) {
    parts.set(plain(row.cells[0] ?? ''), cellAt(splitTable!.b, row, 2) ?? '');
    partsPlain.set(plain(row.cells[0] ?? ''), plainCell(splitTable!.b, row, 2) ?? '');
  }
  const tables = cat ? typedTables(doc.tables(cat), ['L02', 'L03']) : [];
  if (tables.length === 0) out.diagnostics.push(diag('warning', 'table-header-drift', `${path}: no ${headerText('L02')} or ${headerText('L03')} tables under ## 代码目录`, ctx.src(path)));
  for (const { t, b } of tables) {
    const domain = t.section?.title;
    const l03 = b.type === 'L03';
    for (const row of t.rows) {
      const code = plain(row.cells[0] ?? '');
      if (!codeShape(project).test(code)) {
        out.diagnostics.push(diag('warning', 'scope-code', `${path}: ${JSON.stringify(code)} is not a code`, ctx.src(path, row.line)));
        continue;
      }
      const name = cellAt(b, row, 1) ?? '';
      const content = l03 ? cellAt(b, row, 2) : undefined;
      const landing = cellAt(b, row, l03 ? 3 : 2) ?? '';
      const versions = landingVersions(project, plain(landing));
      const split = parts.get(code);
      if (versions.length > 1 && split === undefined) out.diagnostics.push(diag('info', 'scope-split-missing', `${path}: ${code} lands in ${versions.length} versions but has no 拆分的代码 row`, ctx.src(path, row.line)));
      // The code cell links the research section that defines the code (as krepi's catalogue).
      const link = row.links.find(l => l.cell === 0);
      const research = link ? researchRef(path, link.url) : undefined;
      out.items.push(item(project, code, `${code} ${plain(name)}`, {
        code, text: split ?? content ?? name, versions, landing, summary: name,
        ...(domain ? { domain } : {}),
        ...(research?.path.startsWith('docs/research/') ? { research } : {}),
        ...codeCells(reading, plainCell(b, row, l03 ? 3 : 2), partsPlain.get(code)),
      }, ctx.src(path, row.line)));
    }
  }
  dupes(out, path, ctx);
  checkTotal(doc, out, path, ctx);
  return out;
}

function checkTotal(doc: MdDoc, out: ScopeParse, path: string, ctx: ParseCtx): void {
  const stated = /清单共 (\d+) 个代码/.exec(doc.text)?.[1];
  if (stated && Number(stated) !== out.items.length) {
    out.diagnostics.push(diag('warning', 'scope-count-mismatch', `${path}: states ${stated} codes, found ${out.items.length}`, ctx.src(path)));
  }
}

function dupes(out: ScopeParse, path: string, ctx: ParseCtx): void {
  const seen = new Set<string>();
  out.items = out.items.filter(i => {
    if (!seen.has(i.id)) {
      seen.add(i.id);
      return true;
    }
    out.diagnostics.push(diag('warning', 'scope-duplicate', `${path}: ${i.id} appears twice`, i.src ?? ctx.src(path)));
    return false;
  });
}

// ---- target-scope relations ----

/** A project's name in a reference: a founded project of the key table (lib/projects.ts), as group 1. */
const projectWord = () => `(${alternation(projectNames().founded)})`;

/** A 「name」 reference: "kyto 目标全集「X」", "krepi 0.5「X」", "0.2「X」「Y」", "「X」" (`project` undefined). */
export interface ScopeRef { project?: string; name: string; start: number; end: number }

/** 「name」 references of `raw`; names chained after one prefix ("0.3「X」「Y」") share it and its offsets. */
export function scopeRefs(raw: string): ScopeRef[] {
  const out: ScopeRef[] = [];
  const re = new RegExp(`(?:(?<![0-9A-Za-z_/])${projectWord()}\\s*)?(?:目标全集\\s*)?(?:\\d+\\.\\d+\\s*)?((?:「[^」]+」)+)`, 'g');
  for (const m of raw.matchAll(re)) {
    for (const n of m[2].matchAll(/「([^」]+)」/g)) {
      out.push({ ...(m[1] ? { project: m[1] } : {}), name: n[1].trim(), start: m.index!, end: m.index! + m[0].length });
    }
  }
  return out;
}

/** End of the first top-level phrase of `s` (before the first "，" outside brackets and code spans). */
function firstPhraseEnd(s: string): number {
  let depth = 0, code = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (code) continue;
    else if (c === '（' || c === '(') depth++;
    else if (c === '）' || c === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && c === '，') return i;
  }
  return s.length;
}

/** Whether the reference at [start, end) of a clause says the clause's item is ITS prerequisite. */
function reverseAt(clause: string, start: number, end: number): boolean {
  const before = clause.slice(0, start).replace(/`/g, ''), after = clause.slice(end).replace(/`/g, '');
  if (/^[^，。；]*?以本条目为前提/.test(after)) return true;
  return /(?:作为|是)[^，。；]*$/.test(before) && /^[^，。；]*?的[^，。；]{0,12}?前提/.test(after);
}

/**
 * Whether the reference at [start, end) of a clause is a prerequisite of the clause's item: marked
 * anywhere in the clause ("以 X 为前提", "依赖 X"), or named in the clause's first phrase (before
 * offset `lead`) unless placed or consulted there ("在「X」另测", "见 0.3「X」", "同 X", "X 的…可作该
 * ADR 的输入").
 */
function prereqAt(clause: string, start: number, end: number, lead: number): boolean {
  const before = clause.slice(0, start).replace(/`/g, ''), after = clause.slice(end).replace(/`/g, '');
  if (/以[^，。；以]{0,24}$/.test(before) && /^[^，。；]*?为(?:判据级的?)?前提/.test(after)) return true;
  if (/依赖\s*$/.test(before)) return true;
  if (start >= lead) return false;
  if (/(?:见|在|于|按|同|参照|参考|对照|后移到|移到|改为|转自|来自)\s*$/.test(before)) return false;
  const near = /^[^，；。（）()]*/.exec(after)![0];
  return !(/(?:输入|参考|另测)$/.test(near) || /可作|只作|仅作|不作/.test(near));
}

/**
 * Relations in the 前提 clauses of target-scope items (krepi 前提与待决定, kyto 前提). A reference to
 * another scope item (「name」, resolved within its project, or within the item's own project when
 * no project is written) or a work ID counts as a prerequisite as `prereqAt` says (first phrase of
 * the clause after an optional "第二段：" label, or an explicit marker): `version-prereq` item → it.
 * "以本条目为前提" and "作为 / 是 X 的前提" turn it round (X → item). Other references are
 * `cross-ref` (structured false), left out where a prerequisite joins the same pair. All carry
 * `targetScope` and the clause as label.
 */
export function scopeRelations(items: readonly ScopeItem[], has: (id: EntityId) => boolean): Edge[] {
  const out: Edge[] = [];
  for (const it of items) {
    for (const clause of it.prerequisites) {
      const label = plain(clause);
      const lab = /^[^「」：:，。（）`]{1,12}[：:]\s*/.exec(clause);
      const bodyStart = lab ? lab[0].length : 0;
      const lead = bodyStart + firstPhraseEnd(clause.slice(bodyStart));
      const refs: { id: EntityId; start: number; end: number }[] = [];
      for (const r of scopeRefs(clause)) {
        const id = `scope:${r.project ?? it.project}:${r.name}`;
        if (has(id)) refs.push({ id, start: r.start, end: r.end });
      }
      for (const r of scanRefs(clause, { bareNumbers: false })) if (r.kind === 'work') refs.push({ id: r.id, start: r.start, end: r.end });
      for (const r of refs) {
        if (r.id === it.id) continue;
        const base = { structured: true, targetScope: true as const, label: label.length > 160 ? `${label.slice(0, 159)}…` : label, ...(it.src ? { src: it.src } : {}) };
        if (reverseAt(clause, r.start, r.end)) out.push({ ...base, from: r.id, to: it.id, kind: 'version-prereq' });
        else if (prereqAt(clause, r.start, r.end, lead)) out.push({ ...base, from: it.id, to: r.id, kind: 'version-prereq' });
        else out.push({ ...base, from: it.id, to: r.id, kind: 'cross-ref', structured: false });
      }
    }
  }
  return withoutJoinedRefs(out);
}

/** Drops a `cross-ref` between two ends that a `version-prereq` already joins (either direction). */
export function withoutJoinedRefs(edges: readonly Edge[]): Edge[] {
  const joined = new Set(edges.filter(e => e.kind === 'version-prereq').flatMap(e => [`${e.from}\u0000${e.to}`, `${e.to}\u0000${e.from}`]));
  return edges.filter(e => e.kind !== 'cross-ref' || !joined.has(`${e.from}\u0000${e.to}`));
}

/**
 * The krepi target scope's 跨项目条目 table (T36: 项目, 条目, krepi 需要的内容, krepi 落点, 时间与决定):
 * what krepi needs from another project and where it lands. Each krepi scope item named in 落点
 * (「name」, "0.2「X」「Y」") waits on what the row names of the other project: the scope item called
 * like the 条目 cell, the 「name」 references of 时间与决定 that resolve in that project, and its work
 * IDs (`version-prereq`, structured, `targetScope`). Rows whose 落点 names only tasks are left to the
 * stage plans, which state those relations themselves. With `reading` (cellReading) each edge also
 * carries the 落点 cell's entry references as 三格的文法 writes them (`entries`, project named).
 */
export function krepiCrossProject(text: string, path: string, ctx: ParseCtx, has: (id: EntityId) => boolean, reading?: CellReading): { edges: Edge[]; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const edges: Edge[] = [], diagnostics: Diagnostic[] = [];
  const found = typedTables(doc.tables(), 'T36')[0];
  if (!found) {
    diagnostics.push(diag('info', 'table-header-drift', `${path}: no ${headerText('T36')} table`, ctx.src(path)));
    return { edges, diagnostics };
  }
  const { t, b } = found;
  const unresolved: string[] = [];
  for (const row of t.rows) {
    const projCell = plain(cellAt(b, row, 0) ?? '');
    const projects = uniq([...projCell.matchAll(new RegExp(projectWord(), 'g'))].map(m => m[1]).concat(/CAS/.test(projCell) ? ['kalyx'] : []))
      .filter(p => p !== 'krepi');
    const name = plain(cellAt(b, row, 1) ?? '');
    const landing = cellAt(b, row, 3) ?? '';
    const when = cellAt(b, row, 4) ?? '';
    const from = uniq(scopeRefs(landing).filter(r => (r.project ?? 'krepi') === 'krepi').map(r => `scope:krepi:${r.name}`).filter(has));
    const to: EntityId[] = [];
    for (const p of projects) if (has(`scope:${p}:${name}`)) to.push(`scope:${p}:${name}`);
    for (const r of scopeRefs(when)) {
      for (const p of r.project ? [r.project] : projects) if (projects.includes(p) && has(`scope:${p}:${r.name}`)) to.push(`scope:${p}:${r.name}`);
    }
    for (const r of scanRefs(when, { bareNumbers: false })) if (r.kind === 'work' && projects.includes(parseWorkId(r.id)?.project ?? '')) to.push(r.id);
    if (from.length === 0 || to.length === 0) {
      if (from.length > 0 || /「/.test(landing)) unresolved.push(`${projCell} ${name}`);
      continue;
    }
    const lbl = plain(`${name}：${cellAt(b, row, 2) ?? ''}`);
    // 三格的文法: the entry references of the krepi 落点 cell, only as the spec writes them (project named).
    const entries = reading ? entryRefsIn(plainCell(b, row, 3) ?? '', reading) : [];
    for (const f of from) {
      for (const x of uniq(to)) {
        edges.push({
          from: f, to: x, kind: 'version-prereq', structured: true, targetScope: true,
          label: lbl.length > 160 ? `${lbl.slice(0, 159)}…` : lbl, src: ctx.src(path, row.line),
          ...(entries.length > 0 ? { entries } : {}),
        });
      }
    }
  }
  if (unresolved.length > 0) {
    diagnostics.push(diag('info', 'scope-cross-project-unresolved', `${path}: 跨项目条目 rows whose other side names no scope item, task or milestone: ${unresolved.join('；')}`, ctx.src(path, t.line)));
  }
  return { edges, diagnostics };
}
