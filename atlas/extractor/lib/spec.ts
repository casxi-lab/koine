// The table spec: the `## 表类型` section of koine's docs/governance/metadata.md (ADR-0078), with the
// repository and project key tables of its `## 引用的写法` section. atlas keeps no copy of what the
// spec gives: the headers of the table types, the value types' enumerations and the two key tables
// are read here, at the commit the extractor reads, and every reader of those tables asks this
// module.
//
// - The summary table (`### 总表`): one row per type, its id (T01–T54, L01–L11), name, page, section
//   and row key.
// - One subsection per type (`### <id> <name>`): its column table (`| 列 | 值类型 | 必填 | 说明 |`,
//   the rows in the header's order) and the variants its lead writes as backticked `a|b|c` strings
//   after its word 变体 (a header written before it is the column list's).
//   A column name may carry another name in a parenthetical, `（或“X”）` or `（<project> 为“X”）`; any
//   other parenthetical is part of the name.
// - The value types (`### 值类型`): the enumeration a 写法 cell starts with (`a`、`b` 或 `c`).
// - The key tables: the two tables of `## 引用的写法` whose headers are T27's columns, split at the
//   columns its row key names (仓库键；项目键).
//
// Readers name a type's columns by their position in its column list (the spec's order is the
// header's order), never by the text: a header renamed in the spec is read under its new name.
// A table is of a type when its header (plain text, so without backticks) equals the column list,
// or one of the type's variants, cell by cell (`通则`). What the spec does not give is not read: a
// type the extractor reads that the page lacks or that cannot be read is one `spec-type-unread`,
// and a commit whose page has no `## 表类型` section gives no spec at all (`spec-missing`). Old
// headers of history, frozen and archived material and closed stages are in lib/legacy.ts, the one
// place that lists writings outside the spec.
//
// The spec of a run is the one read at the head (the commit, ref or working tree read): buildBundle
// runs the extractors inside `withTableSpec`, and parsers ask `tableSpec()`. A head whose page has
// no spec (a commit before ADR-0078) is history: it is read with the spec of the repository's main
// head (origin/main, else main) and every page with the old headers of lib/legacy.ts too
// (`historyRun()`), and the info `spec-missing` says so; without a spec there either, nothing that
// the spec gives is read. Outside a run (tests, tools that call a parser directly) `tableSpec()`
// gives what `useTableSpecOutsideRuns` installed, else nothing.

import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import type { Diagnostic, ProjectId } from '../../shared/model.ts';
import type { MdDoc, MdRow, MdSection, MdTable } from '../../parse/md.ts';
import { diag, type ExtractCtx, type ParseCtx } from './context.ts';
import { LEGACY_DECISION_LETTERS, LEGACY_HEADERS, type LegacyHeader } from './legacy.ts';
import { parsePage } from './memory.ts';
import { readThreeCellWords, type ThreeCellWords } from './three-cells.ts';

export const SPEC_PAGE = 'docs/governance/metadata.md';

/** The types the extractor reads; a missing or unreadable one is reported once (`spec-type-unread`). */
export const READ_TYPES = [
  'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17', 'T18',
  'T19', 'T20', 'T21', 'T22', 'T23', 'T24', 'T25', 'T26', 'T27', 'T28', 'T29', 'T30', 'T31', 'T32', 'T33', 'T34', 'T35', 'T36',
  'T37', 'T39', 'T40', 'T41', 'T54', 'T63', 'L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L08', 'L09', 'L10', 'L11',
] as const;

/** The value types whose enumeration the extractor reads. */
export const READ_ENUMS = ['工作状态', '验证结果', '发现状态', '样件状态'] as const;

export interface SpecColumn {
  /** The column's name (plain text). */
  name: string;
  /** Other names the column cell gives in a parenthetical (`（或“要点”）`, `（krepi 为“阶段”）`). */
  alts: string[];
  valueType: string;
  required: boolean;
  /**
   * The 说明 cell as written (code spans kept): the T02 预算 column's enumerates the scales after 规模
   * (budgetScales). Not in TableSpec.fingerprint: only those scales are read from it.
   */
  note: string;
}

export interface TableType {
  id: string;
  name: string;
  /** Line of the type's subsection heading. Not in TableSpec.fingerprint: where the section stands changes no parse. */
  line: number;
  columns: SpecColumn[];
  /** The headers a table of the type may have: the column list (with each column's other names) is
   *  the first; then the variants, as written. */
  headers: string[][];
  /** The 节 cell of the summary row, when it is one backticked heading (`## ADR`). */
  section?: { depth: number; title: string };
  /** The 行的键 cell of the summary row, split at `；`. */
  rowKeys: string[];
}

export interface RepoKey {
  key: string;
  repo: string;
  usedFor: string;
}

export interface ProjectKey {
  key: string;
  name: string;
  /** Finding number prefix (`KD`), absent for "—". */
  findingPrefix?: string;
  /** Decision number letter (`K`), absent for "—". */
  decisionLetter?: string;
  /** Mainline letters (`F`, `P`, `V`). */
  streams: string[];
  /** Code shapes, regular expressions as written (without anchors). */
  codeShapes: string[];
  /** 依赖可跨项目: whether a dependency cell of its stage plans may name another project's work. 否, “—” and no cell are all no. */
  foreignDependencies: boolean;
}

const plainKey = (s: string) => s.replace(/`/g, '').trim();

/** The values a cell enumerates at its start (`a`、`b` 或 `c`), as scripts/check_metadata.py's `enumeration` read them. */
export function enumeration(cell: string): string[] {
  const m = /^`[^`]+`(?:(?:、|\s*或\s*)`[^`]+`)*/.exec(cell);
  return m ? [...m[0].matchAll(/`([^`]+)`/g)].map(x => x[1]) : [];
}

/** The scales T02's 预算 column enumerates after 规模 in its 说明 (`S`、`M` 或 `L`), from the cell as written. */
export function budgetScales(note: string): string[] {
  return enumeration(/规模\s*(`.*)$/.exec(note)?.[1] ?? '');
}

/** A column cell's name and other names. */
function columnName(plain: string): { name: string; alts: string[] } {
  const m = /^(.*?)（(?:或|[a-z][a-z0-9-]* 为)“([^”]+)”）$/.exec(plain.trim());
  return m ? { name: m[1].trim(), alts: [m[2].trim()] } : { name: plain.trim(), alts: [] };
}

export class TableSpec {
  private fp?: string;

  constructor(
    readonly types: ReadonlyMap<string, TableType>,
    readonly enums: ReadonlyMap<string, readonly string[]>,
    readonly repoKeys: readonly RepoKey[],
    readonly projectKeys: readonly ProjectKey[],
    /** The words of the section 三格的文法 (lib/three-cells.ts), when the page has it: the target scopes' cells are read by them. */
    readonly threeCells?: ThreeCellWords,
    /** Repository key → the line of its row on the page. Not in the fingerprint: where a row stands changes no parse. */
    readonly repoKeyLines: ReadonlyMap<string, number> = new Map(),
  ) {}

  type(id: string): TableType | undefined {
    return this.types.get(id);
  }

  /** The name of column `i` of type `id` (its position in the column list). */
  name(id: string, i: number): string | undefined {
    return this.types.get(id)?.columns[i]?.name;
  }

  /** The names of type `id`'s columns, in order ([] when the type is not in the spec). */
  names(id: string): string[] {
    return this.types.get(id)?.columns.map(c => c.name) ?? [];
  }

  /** Whether `headers` (plain cells) is a header of type `id`. */
  is(id: string, headers: readonly string[]): boolean {
    const t = this.types.get(id);
    if (!t) return false;
    const hs = headers.map(h => h.trim());
    if (hs.length === t.columns.length && t.columns.every((c, i) => hs[i] === c.name || c.alts.includes(hs[i]))) return true;
    return t.headers.slice(1).some(v => v.length === hs.length && v.every((x, i) => x === hs[i]));
  }

  /**
   * The index in `headers` of column `i` of type `id`: the cell equal to its name or one of its other
   * names; -1 when the table has no such cell (a variant without the column) or the type is unknown.
   */
  index(id: string, i: number, headers: readonly string[]): number {
    const c = this.types.get(id)?.columns[i];
    if (!c) return -1;
    return headers.findIndex(h => h.trim() === c.name || c.alts.includes(h.trim()));
  }

  /** The values of an enumerated value type ([] when the spec gives none). */
  enumeration(valueType: string): readonly string[] {
    return this.enums.get(valueType) ?? [];
  }

  /** Finding number prefix → project (the project key table). */
  findingPrefixes(): Map<string, ProjectId> {
    return new Map(this.projectKeys.filter(p => p.findingPrefix).map(p => [p.findingPrefix!, p.key as ProjectId]));
  }

  /** Decision number letter → project (the project key table). */
  decisionLetters(): Map<string, ProjectId> {
    return new Map(this.projectKeys.filter(p => p.decisionLetter).map(p => [p.decisionLetter!, p.key as ProjectId]));
  }

  /**
   * A digest of everything the spec gives (cache keys of parses that read it, and part of the fingerprint by which a
   * session keeps or forgets all it has read, main.ts `openReading`): of the columns' 说明 cells
   * only what is read from them, the scales of T02's 预算 column (budgetScales), so wording, links and IDs
   * in them do not change it; and the words of 三格的文法 (`threeCells`), which the target scopes are read by.
   * Where a type's section stands on the page (`line`) is left out, as `repoKeyLines` is: a paragraph added above
   * the tables changes no parse. What is kept by the digest holds no line of the page: the timeline's pages
   * (timeline.ts, `timeline-page`: rows with the lines of their own status page), the ledger's plans read as
   * history (ledger/plan.ts `blobKey`: IDs, queue, dependencies, criteria and budget) and the results a session
   * remembers (lib/memory.ts). Only the diagnostics of the current run name these lines (`parseTableSpec`,
   * sources/readings.ts, sources/plans-projects.ts), and none of them is kept. So a part of the spec that a parse reads
   * must stay in the digest: a session would go on with results read by the old one.
   */
  get fingerprint(): string {
    if (this.fp === undefined) {
      const types = [...this.types.values()].map(({ line: _line, ...t }) => ({ ...t, columns: t.columns.map(({ note: _note, ...c }) => c) }));
      const scales = budgetScales(this.type('T02')?.columns[5]?.note ?? '');
      this.fp = createHash('sha1').update(JSON.stringify([types, [...this.enums], this.repoKeys, this.projectKeys, scales, this.threeCells ?? null])).digest('hex').slice(0, 12);
    }
    return this.fp;
  }
}

/** The rows of the first table of `section` with exactly `header` (plain cells). */
function tableIn(doc: MdDoc, section: MdSection | undefined, header: readonly string[]): MdTable | undefined {
  return section ? doc.tables(section).find(t => t.headers.length === header.length && t.headers.every((h, i) => h.trim() === header[i])) : undefined;
}

const DASH = (s: string) => s === '' || s === '—';

/**
 * Parse the spec from the page's text. `spec` is undefined when the page has no `## 表类型` section;
 * the diagnostics name each type or key table the extractor reads that cannot be read.
 */
export function parseTableSpec(text: string, ctx: ParseCtx): { spec?: TableSpec; diagnostics: Diagnostic[] } {
  const doc = parsePage(text);
  const diagnostics: Diagnostic[] = [];
  const unread = (what: string, line?: number) =>
    diagnostics.push(diag('warning', 'spec-type-unread', `${SPEC_PAGE}: ${what}; the tables of that type are not read`, ctx.src(SPEC_PAGE, line)));
  const root = doc.section('表类型', 2);
  if (!root) {
    return { diagnostics: [diag('info', 'spec-missing', `${SPEC_PAGE} has no 表类型 section at this commit: the tables it specifies are not read`, ctx.src(SPEC_PAGE))] };
  }
  const sub = (title: string | RegExp) => root.children.find(s => (typeof title === 'string' ? s.title.trim() === title : title.test(s.title)));
  // The summary table, the value types and the column tables are the spec's own (fixed) form.
  const summary = tableIn(doc, sub('总表'), ['编号', '表类型', '所在页', '节', '子表与允许的状态', '行的键']);
  const valueTypes = tableIn(doc, sub('值类型'), ['值类型', '写法', '例', '说明']);
  const enums = new Map<string, string[]>();
  for (const row of valueTypes?.rows ?? []) {
    const values = enumeration(row.cells[1] ?? '');
    if (values.length > 0) enums.set(plainKey(row.plain[0] ?? ''), values);
  }
  if (!valueTypes) unread('no value type table (| 值类型 | 写法 | 例 | 说明 | under ### 值类型)', root.line);
  for (const name of READ_ENUMS) if (valueTypes && !enums.has(name)) unread(`the value type ${name} enumerates no values`, valueTypes.line);

  const types = new Map<string, TableType>();
  if (!summary) unread('no summary table (| 编号 | 表类型 | 所在页 | 节 | 子表与允许的状态 | 行的键 | under ### 总表)', root.line);
  for (const row of summary?.rows ?? []) {
    const id = plainKey(row.plain[0] ?? '');
    if (!/^[A-Z]\d{2}$/.test(id)) continue;
    const name = (row.plain[1] ?? '').trim();
    const section = /^`(#{1,6}) ([^`]+)`$/.exec((row.cells[3] ?? '').trim());
    const rowKeys = (row.plain[5] ?? '').split('；').map(plainKey).filter(x => !DASH(x));
    const heading = sub(new RegExp(`^${id} `));
    const columns = heading ? tableIn(doc, heading, ['列', '值类型', '必填', '说明']) : undefined;
    if (!heading || !columns) {
      if ((READ_TYPES as readonly string[]).includes(id)) unread(`${id} ${name} has ${heading ? 'no column table (| 列 | 值类型 | 必填 | 说明 |)' : `no subsection ### ${id} …`}`, heading?.line ?? row.line);
      continue;
    }
    const cols: SpecColumn[] = columns.rows.map((r: MdRow) => ({
      ...columnName(r.plain[0] ?? ''), valueType: (r.plain[1] ?? '').trim(), required: (r.plain[2] ?? '').trim() === '是',
      note: (r.cells[3] ?? '').trim(),
    }));
    // The variants: the backticked a|b|c strings of the lead (the lines before the column table)
    // after its word 变体 ("表头的变体：…", "变体：…"); a header the lead writes before it is the list's.
    const lead = doc.slice(heading.bodyLine, columns.line - 1);
    const at = lead.indexOf('变体');
    const variants = at === -1 ? [] : [...lead.slice(at).matchAll(/`([^`\n]*\|[^`\n]*)`/g)].map(m => m[1].split('|').map(x => x.trim()));
    types.set(id, {
      id, name, line: heading.line, columns: cols, headers: [cols.map(c => c.name), ...variants], rowKeys,
      ...(section ? { section: { depth: section[1].length, title: section[2].trim() } } : {}),
    });
  }
  for (const id of READ_TYPES) if (summary && !summary.rows.some(r => plainKey(r.plain[0] ?? '') === id)) unread(`the summary table has no row ${id}`, summary.line);

  // The key tables: T27's columns, split at the columns its row key names.
  const keyType = types.get('T27');
  const repoKeys: RepoKey[] = [];
  const repoKeyLines = new Map<string, number>();
  const projectKeys: ProjectKey[] = [];
  if (keyType) {
    const names = keyType.columns.map(c => c.name);
    const starts = keyType.rowKeys.map(k => names.indexOf(k));
    const refs = keyType.section ? doc.section(keyType.section.title, keyType.section.depth) : undefined;
    if (starts.length !== 2 || starts.some(i => i === -1) || !refs) {
      unread('T27 does not name its two key columns (行的键 仓库键；项目键) and its section', keyType.line);
    } else {
      const [a, b] = starts[0] < starts[1] ? starts : [starts[1], starts[0]];
      const repoHeader = names.slice(a, b), projectHeader = names.slice(b);
      const repoTable = doc.tables(refs).find(t => t.headers.join('|') === repoHeader.join('|'));
      const projectTable = doc.tables(refs).find(t => t.headers.join('|') === projectHeader.join('|'));
      if (!repoTable) unread(`no repository key table (| ${repoHeader.join(' | ')} |)`, refs.line);
      if (!projectTable) unread(`no project key table (| ${projectHeader.join(' | ')} |)`, refs.line);
      for (const r of repoTable?.rows ?? []) {
        const key = plainKey(r.plain[0] ?? '');
        if (!key) continue;
        repoKeys.push({ key, repo: plainKey(r.plain[1] ?? ''), usedFor: (r.plain[2] ?? '').trim() });
        if (!repoKeyLines.has(key)) repoKeyLines.set(key, r.line);
      }
      // The project key table's columns, by position: key, project, finding prefix, decision letter,
      // mainline letters, code shapes, whether its dependencies may cross projects (since koine#1847).
      for (const r of projectTable?.rows ?? []) {
        const key = plainKey(r.plain[0] ?? '');
        if (!key) continue;
        const cell = (i: number) => plainKey(r.plain[i] ?? '');
        const ticks = (i: number) => [...(r.cells[i] ?? '').matchAll(/`([^`]+)`/g)].map(m => m[1]);
        projectKeys.push({
          key, name: (r.plain[1] ?? '').trim(),
          ...(DASH(cell(2)) ? {} : { findingPrefix: cell(2) }),
          ...(DASH(cell(3)) ? {} : { decisionLetter: cell(3) }),
          streams: ticks(4), codeShapes: ticks(5), foreignDependencies: cell(6) === '是',
        });
      }
    }
  }
  return { spec: new TableSpec(types, enums, repoKeys, projectKeys, readThreeCellWords(text, projectKeys.map(p => p.key)), repoKeyLines), diagnostics };
}

/** The spec of a run: `history` when the head has none and is read as history (see the module comment). */
export interface RunSpec {
  spec?: TableSpec;
  history?: boolean;
  /** The main head whose spec a head read as history takes. */
  mainHead?: string;
  diagnostics: Diagnostic[];
}

const memo = new WeakMap<ExtractCtx, Promise<RunSpec>>();

/**
 * The spec at the commit `ctx` reads (read once per context); for a head without one, the spec of
 * the repository's main head, the run then being history. The diagnostics say which.
 */
export function readTableSpec(ctx: ExtractCtx): Promise<RunSpec> {
  let p = memo.get(ctx);
  if (!p) {
    p = (async (): Promise<RunSpec> => {
      const text = await ctx.snap.readText(SPEC_PAGE);
      const own = text === undefined ? undefined : parseTableSpec(text, ctx);
      if (own?.spec) return own;
      const at = text === undefined ? `${SPEC_PAGE} is not at this commit` : `${SPEC_PAGE} has no 表类型 section at this commit`;
      const main = typeof ctx.build?.resolveRef === 'function' ? (await ctx.build.resolveRef('origin/main')) ?? (await ctx.build.resolveRef('main')) : undefined;
      const mainText = main && main !== ctx.buildHead ? await ctx.build.readFile(main, SPEC_PAGE) : undefined;
      const fallback = mainText === undefined ? undefined : parseTableSpec(mainText, ctx).spec;
      if (fallback && main) {
        return { spec: fallback, history: true, mainHead: main, diagnostics: [diag('info', 'spec-missing', `${at}: the commit is read as history, with the table spec of the main head ${main.slice(0, 8)} and the old headers of the extractor`, ctx.src(SPEC_PAGE))] };
      }
      return { diagnostics: [diag('info', 'spec-missing', `${at}: the tables it specifies are not read`, ctx.src(SPEC_PAGE))] };
    })();
    memo.set(ctx, p);
  }
  return p;
}

/** A digest of the table of old writings (lib/legacy.ts): with TableSpec.fingerprint, the cache key of parses that read old headers. */
export const LEGACY_FINGERPRINT = createHash('sha1').update(JSON.stringify([LEGACY_HEADERS, LEGACY_DECISION_LETTERS])).digest('hex').slice(0, 12);

/** A table recognised as one of a type: where each of the type's columns is in it. */
export interface BoundTable {
  type: string;
  /** Index in the table of the type's column `i` (by position); -1 when the table has none. */
  col(i: number): number;
  /** Columns the type does not have that an old header gives (LegacyHeader.extra). */
  extra: Readonly<Record<string, number>>;
  /** The old header it was recognised by (lib/legacy.ts), when not by the spec. */
  legacy?: LegacyHeader;
}

/**
 * The table as one of `types` (tried in order): by the spec's headers, else, when `legacy` (history,
 * frozen and archived material, closed stages), by an old header of lib/legacy.ts. Undefined when
 * it is none of them, or the run has no spec.
 */
export function bindTable(t: { headers: readonly string[] }, types: string | readonly string[], legacy = false, spec = tableSpec()): BoundTable | undefined {
  const ids = typeof types === 'string' ? [types] : types;
  if (!spec) return undefined;
  legacy ||= historyRun();
  for (const id of ids) {
    if (spec.is(id, t.headers)) return { type: id, col: i => spec.index(id, i, t.headers), extra: {} };
  }
  if (!legacy) return undefined;
  const hs = t.headers.map(h => h.trim());
  for (const id of ids) {
    const old = LEGACY_HEADERS.find(l => (l.type === id || (l.type === 'T08' && id === 'T09')) && l.header.length === hs.length && l.header.every((h, i) => h === hs[i]));
    if (!old || !spec.type(id)) continue;
    return { type: id, col: i => (old.columns ? old.columns[i] ?? -1 : i < hs.length ? i : -1), extra: old.extra ?? {}, legacy: old };
  }
  return undefined;
}

/** The tables of `tables` that are of one of `types`, bound (bindTable). */
export function typedTables(tables: readonly MdTable[], types: string | readonly string[], legacy = false): { t: MdTable; b: BoundTable }[] {
  const spec = tableSpec();
  return tables.flatMap(t => {
    const b = bindTable(t, types, legacy, spec);
    return b ? [{ t, b }] : [];
  });
}

/** Raw cell of the bound table's column `i` (undefined when the table has none). */
export const cellAt = (b: BoundTable, row: MdRow, i: number): string | undefined => (b.col(i) === -1 ? undefined : row.cells[b.col(i)]);
/** Plain cell of the bound table's column `i`. */
export const plainAt = (b: BoundTable, row: MdRow, i: number): string | undefined => (b.col(i) === -1 ? undefined : row.plain[b.col(i)]);

/** `| a | b |`: type `id`'s column list as a header (for messages), or the id when the run's spec lacks it. */
export function headerText(id: string): string {
  const names = tableSpec()?.names(id) ?? [];
  return names.length > 0 ? `| ${names.join(' | ')} |` : id;
}

const run = new AsyncLocalStorage<{ spec?: TableSpec; history: boolean }>();
let outside: TableSpec | undefined;

/**
 * Run `fn` with `spec` as the run's spec (undefined: a run without one); `history`: every page is
 * read with the old headers of lib/legacy.ts too (a head that predates the spec, or a test of one).
 */
export function withTableSpec<T>(spec: TableSpec | undefined, fn: () => T, history = false): T {
  return run.run({ spec, history }, fn);
}

/** Whether the current run reads history (withTableSpec); false outside a run. */
export function historyRun(): boolean {
  return run.getStore()?.history ?? false;
}

/** The spec of the current run; outside a run, the one `useTableSpecOutsideRuns` installed. */
export function tableSpec(): TableSpec | undefined {
  const box = run.getStore();
  return box ? box.spec : outside;
}

/** Install the spec parsers see outside a run (tests and tools that call a parser directly). */
export function useTableSpecOutsideRuns(spec: TableSpec | undefined): void {
  outside = spec;
}
