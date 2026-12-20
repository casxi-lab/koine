// The tables of koine's docs/governance/metadata.md, read at the commit the extractor reads. The
// page is the only source of the front matter keys the extractor knows: atlas keeps no copy. Each
// table is found as the page's table spec (lib/spec.ts, read from the same text) gives its type:
// the header and the section of the summary table.
//
// - `## ADR`: the key table (T19), with the values of `status`, and the relation types (T21).
// - `## 历史记录`: the record kinds (T22), the keys every kind may have (T23) and those of some
//   kinds (T24), with the values of a sample record's `event` and the kinds that have a `batch`
//   (those of a criteria line).
// - `## 研究、架构、治理与产品`: the two field tables (T25) of the research, architecture,
//   governance and product documents, with the values of `lifecycle`, and the target-research
//   groups (T26).
// - `## 引用的写法`: the repository keys and the project keys (the values of `projects`), the first
//   columns of the two key tables (T27).
//
// Each table is read on its own: a table that is not where the page puts it is reported
// (`table-header-drift`), and a type the spec lacks is (lib/spec.ts `spec-type-unread`); only what
// depends on it goes unchecked. Without the page (a commit before it) nothing here is known; the
// extractor then does not check those keys and says so once (`metadata-rules-missing`).
//
// The values of the three enumerated keys (`status`, `lifecycle`, `event`) are the page's only:
// the extractor keeps no list of them, and without the page or the row it writes none of them from
// front matter (a row that gives no values is `metadata-rules-unread`). A value the page gives that
// the model's type (shared/model.ts) does not have is an error (`metadata-value-untyped`) and is
// not written into any entity: a new value needs the type and the site changed with the page.

import { AsyncLocalStorage } from 'node:async_hooks';
import { posix } from 'node:path';
import type { Adr, Diagnostic, HistoryRecord, Lifecycle, ProjectId } from '../../shared/model.ts';
import { diag, type ExtractCtx, type ParseCtx } from './context.ts';
import { parseMd, type MdRow, type MdTable } from '../../parse/md.ts';
import { enumeration, historyRun, parseTableSpec, readTableSpec, SPEC_PAGE, tableSpec, type TableSpec } from './spec.ts';

export const METADATA_PAGE = SPEC_PAGE;
export { enumeration };

/** A sample record's `event` (the model's HistoryRecord). */
export type SampleEvent = NonNullable<HistoryRecord['event']>;

/**
 * The values of an enumerated front matter key, as the 值 cell of its row gives them: `read` is what
 * the cell enumerates at its start, in its order (`enumeration`), `values` those of them the model's
 * type `T` has, the only ones the extractor writes into an entity.
 */
export interface Enumeration<T extends string> {
  read: readonly string[];
  values: ReadonlySet<T>;
}

/**
 * The members of the model's types the three enumerations are written into, as the keys of a Record
 * over each type (the compiler keeps them equal to the type). They sort the page's values only: a
 * front matter value is judged by the values the page gives.
 */
const ADR_STATUS_MEMBERS = { proposed: true, accepted: true, superseded: true, 'partially-superseded': true, redirect: true } satisfies Record<Adr['status'], true>;
const LIFECYCLE_MEMBERS = { active: true, reference: true, legacy: true, frozen: true, archived: true } satisfies Record<Lifecycle, true>;
const SAMPLE_EVENT_MEMBERS = { ordered: true, arrived: true, unboxed: true } satisfies Record<SampleEvent, true>;

/** Whether `value` is one of an enumeration's values (never without the enumeration). */
export function enumerated<T extends string>(e: Enumeration<T> | undefined, value: unknown): value is T {
  return typeof value === 'string' && e !== undefined && (e.values as ReadonlySet<string>).has(value);
}

/**
 * Where a field of the four document kinds applies (the 适用 column): the three kinds of research
 * (a domain document of a target-research group, the shared-conventions page of a group, any other
 * research) and the other three categories.
 */
export type DocScope = 'research-domain' | 'research-foundations' | 'research-topic' | 'architecture' | 'governance' | 'product';

const RESEARCH: DocScope[] = ['research-domain', 'research-foundations', 'research-topic'];
const ALL: DocScope[] = [...RESEARCH, 'architecture', 'governance', 'product'];

/** The terms of the 适用 column, as the page writes them. */
const SCOPE_TERMS: Record<string, DocScope[]> = {
  四类: ALL,
  研究: RESEARCH,
  目标研究的域文档: ['research-domain'],
  专题研究: ['research-topic'],
  架构: ['architecture'],
  治理: ['governance'],
  产品: ['product'],
};

export interface DocFieldRule {
  key: string;
  scopes: DocScope[];
}

/** A target-research directory and the project its documents belong to. */
export interface ResearchGroup {
  /** `docs/research/krepi-target/` (with the trailing slash). */
  dir: string;
  project: ProjectId;
  /**
   * The group's code table: the section a link of the 代码表 cell names by its anchor
   * (`plans/krepi-target-codes.md#代码目录`). Absent when the cell links no section (the CAS
   * target research, which has no code-by-code table).
   */
  codeTable?: { path: string; anchor: string };
}

export interface MetadataRules {
  /** ADR front matter keys. */
  adrKeys?: ReadonlySet<string>;
  /** ADR relation types (`relations[].type`). */
  adrRelationTypes?: ReadonlySet<string>;
  /** History record kinds (`kind`). */
  recordKinds?: ReadonlySet<string>;
  /** History record keys: the common ones and those of some kinds (set only when both tables are read). */
  recordKeys?: ReadonlySet<string>;
  /** Fields of the research, architecture, governance and product documents (both tables). */
  docFields?: readonly DocFieldRule[];
  /** Target-research groups. */
  researchGroups?: readonly ResearchGroup[];
  /** The repository keys (the first column of the repository key table), as the page lists them. */
  repoKeys?: readonly string[];
  /** The project keys, the values of `projects` (the first column of the project key table), as the page lists them. */
  projectKeys?: readonly string[];
  /** The kinds whose records have a `batch` (the 种类 of its row in the table of keys by kind): those of a criteria line. */
  batchKinds?: ReadonlySet<string>;
  /** The `status` of an ADR's front matter (the status row of the ADR key table). */
  adrStatus?: Enumeration<Adr['status']>;
  /** The `lifecycle` field of a research, architecture, governance or product document (the lifecycle row of the field tables). */
  lifecycle?: Enumeration<Lifecycle>;
  /** The `event` of a sample record's front matter (the event row of the table of keys by kind). */
  sampleEvent?: Enumeration<SampleEvent>;
  /** Proposal front matter keys (T20). */
  proposalKeys?: ReadonlySet<string>;
  /** The `status` of a proposal's front matter (the status row of the proposal key table). */
  proposalStatus?: readonly string[];
  /**
   * The keys each record kind allows (`kind` included): the common keys, the keys the table of keys by
   * kind gives the kind, and those its row of the kind table names, a "同 `x`" clause taking kind x's
   * (set only when the three tables are read).
   */
  recordSchemas?: ReadonlyMap<string, ReadonlySet<string>>;
  /** The keys of an entry of `criteria_reopened` (the `{…}` of its row in the table of keys by kind). */
  reopenedKeys?: ReadonlySet<string>;
  /** The four document kinds (the kind row of the field tables). */
  fourKinds?: readonly string[];
  /**
   * The keys each kind requires, `kind` aside: a record kind's 必填的键 cell outside parentheses (the
   * header's own keys, a "同 `x`" clause taking kind x's, a "加 …" clause adding, a clause with 恰有一个 or
   * a condition (… 时) requiring none), the ADR and proposal keys whose 必填 is 是, and the fields of the
   * four kinds whose 适用 names the whole kind and whose 必填 is 是.
   */
  requiredKeys?: ReadonlyMap<string, ReadonlySet<string>>;
  /** The keys of a relation (the relations row of the ADR key table) and those of them it requires (not 可选的). */
  relationKeys?: { all: ReadonlySet<string>; required: readonly string[] };
  /** The keys the table of keys by kind (T24) gives each record kind: the rows whose 种类 cell names it ("同上" the row above's). */
  kindKeys?: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * Each record kind's template, the path in the repository of the link of its 模板 cell in the kind table (T22; "同上"
   * the row above's), for the kinds whose cell names one (set only when the kind table is read).
   */
  recordTemplates?: ReadonlyMap<string, string>;
  /** The relation types whose related ADR carries a note (被关系的 ADR 要加注记 is 是, T21). */
  notedRelations?: ReadonlySet<string>;
}

const firstCells = (t: MdTable) => t.rows.map(r => (r.plain[0] ?? '').replace(/`/g, '').trim()).filter(x => x !== '');

/** Parse the page (its text at one commit). */
export function parseMetadataRules(text: string, ctx: ParseCtx): { rules: MetadataRules; diagnostics: Diagnostic[] } {
  const doc = parseMd(text);
  const diagnostics: Diagnostic[] = [];
  const rules: MetadataRules = {};
  // The page's own spec; a page without one (a commit before ADR-0078, read as history) is read by the run's.
  const spec = parseTableSpec(text, ctx).spec ?? tableSpec();
  const drift = (what: string, line?: number) =>
    diagnostics.push(diag('warning', 'table-header-drift', `${METADATA_PAGE}: no ${what} table`, ctx.src(METADATA_PAGE, line)));
  // The tables of type `id` in the section the summary table names (none when the spec lacks the type).
  const tablesOf = (id: string): { tables: MdTable[]; line?: number; where: string } => {
    const type = spec?.type(id);
    if (!spec || !type) return { tables: [], where: id };
    const s = type.section ? doc.section(type.section.title, type.section.depth) : undefined;
    const where = `${id} (| ${type.headers[0].join(' | ')} |${type.section ? ` under ${'#'.repeat(type.section.depth)} ${type.section.title}` : ''})`;
    return { tables: s ? doc.tables(s).filter(t => spec.is(id, t.headers)) : [], line: s?.line, where };
  };
  const table = (id: string, what: string): MdTable | undefined => {
    const found = tablesOf(id);
    if (found.tables.length === 0 && spec?.type(id)) drift(`${what} ${found.where}`, found.line);
    return found.tables[0];
  };
  // The 值 cell (column `valueCol` of type `id`) of the last row of `key` in `tables` (as the checker's dict of rows has it).
  const enumerate = <T extends string>(tables: readonly MdTable[], id: string, valueCol: number, key: string, what: string, members: Record<T, true>): Enumeration<T> | undefined => {
    let found: { row: MdRow; cell: string } | undefined;
    for (const t of tables) {
      const c = spec?.index(id, valueCol, t.headers) ?? -1;
      for (const row of t.rows) if ((row.cells[0] ?? '').replace(/`/g, '').trim() === key) found = { row, cell: c === -1 ? '' : row.cells[c] ?? '' };
    }
    const read = found ? enumeration(found.cell) : [];
    if (read.length === 0) {
      diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the ${what} gives no values of ${key}; front matter ${key} is not read`, ctx.src(METADATA_PAGE, found?.row.line ?? tables[0]?.line)));
      return undefined;
    }
    const values = new Set<T>();
    for (const v of read) {
      if (Object.hasOwn(members, v)) values.add(v as T);
      else diagnostics.push(diag('error', 'metadata-value-untyped', `${METADATA_PAGE}: ${key} value ${v} is not in the model's type (shared/model.ts); it is not written into any entity`, ctx.src(METADATA_PAGE, found!.row.line)));
    }
    return { read, values };
  };
  // T19: 键, 必填, 值.
  const adrKeys = table('T19', 'ADR key');
  const required = new Map<string, Set<string>>();
  // The keys of a key table (T19, T20) whose 必填 cell is 是.
  const requiredOf = (t: MdTable, id: string) => {
    const c = spec?.index(id, 1, t.headers) ?? -1;
    return new Set(t.rows.filter(r => c !== -1 && (r.plain[c] ?? '').trim() === '是').map(r => (r.cells[0] ?? '').replace(/`/g, '').trim()).filter(k => k !== 'kind'));
  };
  if (adrKeys) {
    rules.adrKeys = new Set(firstCells(adrKeys));
    rules.adrStatus = enumerate([adrKeys], 'T19', 2, 'status', 'ADR key table', ADR_STATUS_MEMBERS);
    required.set('adr', requiredOf(adrKeys, 'T19'));
    const c = spec?.index('T19', 2, adrKeys.headers) ?? -1;
    const row = adrKeys.rows.filter(r => (r.cells[0] ?? '').replace(/`/g, '').trim() === 'relations').at(-1);
    const cell = row && c !== -1 ? row.cells[c] ?? '' : '';
    const entry = cell.includes('：') ? cell.slice(cell.indexOf('：') + 1) : '';
    const names = ticked(entry);
    if (names.length > 0) rules.relationKeys = { all: new Set(names), required: names.filter(n => !entry.includes(`可选的 \`${n}\``)) };
    else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the ADR key table gives no keys of relations; relations are not checked`, ctx.src(METADATA_PAGE, row?.line ?? adrKeys.line)));
  }
  // T20: 键, 必填, 值.
  const proposalKeys = table('T20', 'proposal key');
  if (proposalKeys) {
    rules.proposalKeys = new Set(firstCells(proposalKeys));
    required.set('proposal', requiredOf(proposalKeys, 'T20'));
    const statusRow = proposalKeys.rows.filter(r => (r.cells[0] ?? '').replace(/`/g, '').trim() === 'status').at(-1);
    const c = spec?.index('T20', 2, proposalKeys.headers) ?? -1;
    const read = statusRow && c !== -1 ? enumeration(statusRow.cells[c] ?? '') : [];
    if (read.length > 0) rules.proposalStatus = read;
    else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the proposal key table gives no values of status; front matter status of a proposal is not checked`, ctx.src(METADATA_PAGE, statusRow?.line ?? proposalKeys.line)));
  }
  const types = table('T21', 'ADR relation type');
  if (types) {
    rules.adrRelationTypes = new Set(firstCells(types));
    const c = spec?.index('T21', 2, types.headers) ?? -1;
    rules.notedRelations = new Set(types.rows.filter(r => c !== -1 && (r.plain[c] ?? '').trim() === '是').map(r => (r.cells[0] ?? '').replace(/`/g, '').trim()));
  }
  const kinds = table('T22', 'record kind');
  if (kinds) {
    rules.recordKinds = new Set(firstCells(kinds));
    rules.recordTemplates = recordTemplates(kinds, spec);
  }
  const common = table('T23', 'common record key');
  // T24: 键, 种类, 值.
  const some = table('T24', 'record key by kind');
  if (common && some) rules.recordKeys = new Set([...firstCells(common), ...firstCells(some)]);
  if (some) {
    rules.sampleEvent = enumerate([some], 'T24', 2, 'event', 'table of record keys by kind', SAMPLE_EVENT_MEMBERS);
    const kindsCol = spec?.index('T24', 1, some.headers) ?? -1;
    const batchRow = some.rows.filter(r => (r.cells[0] ?? '').replace(/`/g, '').trim() === 'batch').at(-1);
    const batchKinds = batchRow && kindsCol !== -1 ? [...(batchRow.cells[kindsCol] ?? '').matchAll(/`([^`]+)`/g)].map(m => m[1]) : [];
    if (batchKinds.length > 0) rules.batchKinds = new Set(batchKinds);
    else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the table of record keys by kind gives no kinds of batch; no record is read as a batch`, ctx.src(METADATA_PAGE, batchRow?.line ?? some.line)));
    const valueCol = spec?.index('T24', 2, some.headers) ?? -1;
    const reopenedRow = some.rows.filter(r => (r.cells[0] ?? '').replace(/`/g, '').trim() === 'criteria_reopened').at(-1);
    const braces = reopenedRow && valueCol !== -1 ? /`\{([^}`]*)\}`/.exec(reopenedRow.cells[valueCol] ?? '') : null;
    if (braces) rules.reopenedKeys = new Set(braces[1].split(',').map(k => k.trim()).filter(k => k !== ''));
    else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the table of record keys by kind gives no keys of criteria_reopened; criteria_reopened is not checked`, ctx.src(METADATA_PAGE, reopenedRow?.line ?? some.line)));
  }
  if (some) rules.kindKeys = keysByKind(some, spec);
  if (kinds && common && some) {
    rules.recordSchemas = recordSchemas(kinds, common, some, spec);
    for (const [k, keys] of recordRequired(kinds, spec)) required.set(k, keys);
  }
  // T25 (two tables): 键, 适用, 必填, 值.
  const fieldTables = tablesOf('T25');
  if (fieldTables.tables.length === 2) {
    const fields: DocFieldRule[] = [];
    for (const t of fieldTables.tables) {
      const scopeCol = spec!.index('T25', 1, t.headers);
      for (const row of t.rows) {
        const key = (row.plain[0] ?? '').replace(/`/g, '').trim();
        const terms = (scopeCol === -1 ? '' : row.plain[scopeCol] ?? '').split(/[、与和，,]/).map(x => x.trim()).filter(x => x !== '');
        const scopes = new Set<DocScope>();
        for (const term of terms) {
          const s = SCOPE_TERMS[term];
          if (s) s.forEach(x => scopes.add(x));
          else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: 适用 of ${key} names "${term}", which is not a document kind the extractor knows`, ctx.src(METADATA_PAGE, row.line)));
        }
        if (key) fields.push({ key, scopes: ALL.filter(s => scopes.has(s)) });
      }
    }
    rules.docFields = fields;
    rules.lifecycle = enumerate(fieldTables.tables, 'T25', 3, 'lifecycle', 'field tables', LIFECYCLE_MEMBERS);
    let kindCell = '';
    for (const t of fieldTables.tables) {
      const c = spec!.index('T25', 3, t.headers);
      for (const row of t.rows) if ((row.cells[0] ?? '').replace(/`/g, '').trim() === 'kind' && c !== -1) kindCell = row.cells[c] ?? '';
    }
    const fourKinds = enumeration(kindCell);
    if (fourKinds.length > 0) rules.fourKinds = fourKinds;
    else diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: the field tables give no values of kind; the front matter of the four kinds is not checked`, ctx.src(METADATA_PAGE, fieldTables.line)));
    // A field is required of a kind when its 适用 names the whole kind and its 必填 is 是.
    const whole: Record<string, string[]> = { 四类: ['research', 'architecture', 'governance', 'product'], 研究: ['research'], 架构: ['architecture'], 治理: ['governance'], 产品: ['product'] };
    for (const k of fourKinds) required.set(k, new Set());
    for (const t of fieldTables.tables) {
      const [scopeCol, reqCol] = [1, 2].map(i => spec!.index('T25', i, t.headers));
      for (const row of t.rows) {
        const key = (row.plain[0] ?? '').replace(/`/g, '').trim();
        if (!key || key === 'kind' || reqCol === -1 || (row.plain[reqCol] ?? '').trim() !== '是') continue;
        for (const term of (scopeCol === -1 ? '' : row.plain[scopeCol] ?? '').split(/[、与和，,]/).map(x => x.trim())) {
          for (const k of whole[term] ?? []) required.get(k)?.add(key);
        }
      }
    }
  } else if (spec?.type('T25')) {
    drift(`field (two ${fieldTables.where})`, fieldTables.line);
  }
  // T26: 目录, 项目, 代码表.
  const groups = table('T26', 'target-research group');
  if (groups) {
    const found: ResearchGroup[] = [];
    const [dirCol, projectCol, codeCol] = [0, 1, 2].map(i => spec!.index('T26', i, groups.headers));
    for (const row of groups.rows) {
      const dir = (row.plain[dirCol] ?? '').replace(/`/g, '').trim();
      const project = (row.plain[projectCol] ?? '').replace(/`/g, '').trim();
      if (!/^docs\/research\/[^/]+\/$/.test(dir) || !/^[a-z]+$/.test(project)) {
        diagnostics.push(diag('warning', 'metadata-rules-unread', `${METADATA_PAGE}: target-research group row "${dir}" | "${project}" is not a docs/research/<dir>/ directory and a project key`, ctx.src(METADATA_PAGE, row.line)));
        continue;
      }
      const codeTable = codeTableOf(codeCol, row);
      found.push({ dir, project: project as ProjectId, ...(codeTable ? { codeTable } : {}) });
    }
    rules.researchGroups = found;
  }
  if (required.size > 0) rules.requiredKeys = required;
  // T27: the first columns of the repository key table and the project key table.
  if (spec && spec.repoKeys.length > 0) rules.repoKeys = spec.repoKeys.map(k => k.key);
  if (spec && spec.projectKeys.length > 0) rules.projectKeys = spec.projectKeys.map(k => k.key);
  return { rules, diagnostics };
}

const ticked = (cell: string) => [...cell.matchAll(/`([^`]+)`/g)].map(m => m[1]);

/** The keys of T24 by the kinds its 种类 cells name (a cell "同上" repeats the row above). */
function keysByKind(some: MdTable, spec: TableSpec | undefined): Map<string, Set<string>> {
  const byKind = new Map<string, Set<string>>();
  const kindsCol = spec?.index('T24', 1, some.headers) ?? -1;
  let previous: string[] = [];
  for (const row of some.rows) {
    const cell = kindsCol === -1 ? '' : (row.plain[kindsCol] ?? '').trim();
    const named = cell === '同上' ? previous : ticked(kindsCol === -1 ? '' : row.cells[kindsCol] ?? '');
    previous = named;
    const key = (row.cells[0] ?? '').replace(/`/g, '').trim();
    for (const k of named) (byKind.get(k) ?? byKind.set(k, new Set()).get(k)!).add(key);
  }
  return byKind;
}

/**
 * Each record kind's template from the kind table's 模板 cells (T22): the first relative link of the cell, as a path of
 * the repository (from the page's directory); a cell "同上" takes the row above's; "—" or a cell without a link, none.
 */
function recordTemplates(kinds: MdTable, spec: TableSpec | undefined): Map<string, string> {
  const col = spec?.index('T22', 4, kinds.headers) ?? -1;
  const out = new Map<string, string>();
  let previous: string | undefined;
  for (const row of kinds.rows) {
    const kind = (row.cells[0] ?? '').replace(/`/g, '').trim();
    if (!kind || col === -1) continue;
    const cell = (row.plain[col] ?? '').trim();
    const link = row.links.find(l => l.cell === col && !/^[a-z][a-z0-9+.-]*:/i.test(l.url) && !l.url.startsWith('#'));
    const path = cell === '同上' ? previous : link ? posix.normalize(posix.join(posix.dirname(METADATA_PAGE), decode(link.url.split('#')[0]))) : undefined;
    previous = path;
    if (path !== undefined && !path.startsWith('..')) out.set(kind, path);
  }
  return out;
}

/**
 * The keys each record kind allows (T22 kinds, T23 common keys, T24 keys by kind): the common keys, the
 * kind's keys of T24 (a 种类 cell "同上" repeats the row above), and the keys its 必填的键 and 另可用的键
 * cells name outside parentheses; a "同 `x`" clause adds kind x's keys (a kind listed above it).
 */
function recordSchemas(kinds: MdTable, common: MdTable, some: MdTable, spec: TableSpec | undefined): Map<string, Set<string>> {
  const commonKeys = firstCells(common);
  const byKind = keysByKind(some, spec);
  const [requiredCol, optionalCol] = [2, 3].map(i => spec?.index('T22', i, kinds.headers) ?? -1);
  const rowKeys = new Map<string, Set<string>>();
  const out = new Map<string, Set<string>>();
  for (const row of kinds.rows) {
    const kind = (row.cells[0] ?? '').replace(/`/g, '').trim();
    if (!kind) continue;
    const own = new Set<string>();
    for (const col of [requiredCol, optionalCol]) {
      const cell = (col === -1 ? '' : row.cells[col] ?? '').replace(/（[^）]*）/g, '');
      for (const clause of cell.split('，')) {
        const names = ticked(clause);
        if (clause.trim().startsWith('同 ')) rowKeys.get(names[0] ?? '')?.forEach(k => own.add(k));
        else names.forEach(k => own.add(k));
      }
    }
    rowKeys.set(kind, own);
    out.set(kind, new Set(['kind', ...commonKeys, ...(byKind.get(kind) ?? []), ...own]));
  }
  return out;
}

/**
 * The keys each record kind requires, `kind` aside, as scripts/check_metadata.py's read_rules read them:
 * the keys the 必填的键 header names (`date`), and the clauses of the kind's cell outside parentheses.
 */
function recordRequired(kinds: MdTable, spec: TableSpec | undefined): Map<string, Set<string>> {
  const col = spec?.index('T22', 2, kinds.headers) ?? -1;
  const base = col === -1 ? [] : ticked(kinds.headersRaw[col] ?? '').filter(k => k !== 'kind');
  const out = new Map<string, Set<string>>();
  for (const row of kinds.rows) {
    const kind = (row.cells[0] ?? '').replace(/`/g, '').trim();
    if (!kind) continue;
    const keys = new Set<string>(base);
    const cell = (col === -1 ? '' : row.cells[col] ?? '').replace(/（[^）]*）/g, '');
    for (const raw of cell.split('，')) {
      const clause = raw.trim();
      const names = ticked(clause);
      if (clause.startsWith('同 ')) out.get(names[0] ?? '')?.forEach(k => keys.add(k));
      else if (clause.startsWith('加 ')) names.forEach(k => keys.add(k));
      else if (clause.includes('恰有一个') || clause.split('`')[0].includes('时')) continue;
      else names.forEach(k => keys.add(k));
    }
    out.set(kind, keys);
  }
  return out;
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** The koine page and anchor of the first relative link of a group row's 代码表 cell (column `cell`) that names a section. */
function codeTableOf(cell: number, row: MdRow): { path: string; anchor: string } | undefined {
  for (const l of row.links) {
    if (l.cell !== cell || /^[a-z][a-z0-9+.-]*:/i.test(l.url)) continue;
    const hash = l.url.indexOf('#');
    if (hash <= 0 || hash === l.url.length - 1) continue;
    const path = posix.normalize(posix.join(posix.dirname(METADATA_PAGE), decode(l.url.slice(0, hash))));
    if (path.startsWith('..')) continue;
    return { path, anchor: decode(l.url.slice(hash + 1)) };
  }
  return undefined;
}

const run = new AsyncLocalStorage<{ rules?: MetadataRules }>();
let outside: MetadataRules | undefined;

/** Run `fn` with `rules` as the run's rules (the page at the head; main.ts buildBundle). */
export function withMetadataRules<T>(rules: MetadataRules | undefined, fn: () => T): T {
  return run.run({ rules }, fn);
}

/** The rules of the current run; outside a run, the ones `useMetadataRulesOutsideRuns` installed. */
export function metadataRules(): MetadataRules | undefined {
  const box = run.getStore();
  return box ? box.rules : outside;
}

/** Install the rules readers see outside a run (tests and tools that call a reader directly). */
export function useMetadataRulesOutsideRuns(rules: MetadataRules | undefined): void {
  outside = rules;
}

const NO_KINDS: ReadonlySet<string> = new Set();

/** The record kinds of a criteria line (MetadataRules.batchKinds) of the run; none without the page. */
export function batchKinds(): ReadonlySet<string> {
  return metadataRules()?.batchKinds ?? NO_KINDS;
}

const memo = new WeakMap<ExtractCtx, Promise<{ rules?: MetadataRules; diagnostics: Diagnostic[] }>>();

/**
 * The page's tables at the commit `ctx` reads (read once per context). Undefined `rules` when the
 * commit has no page; the one diagnostic then says that these keys are not checked.
 */
export function readMetadataRules(ctx: ExtractCtx): Promise<{ rules?: MetadataRules; diagnostics: Diagnostic[] }> {
  let p = memo.get(ctx);
  if (!p) {
    p = (async () => {
      const text = await ctx.snap.readText(METADATA_PAGE);
      if (text !== undefined) return parseMetadataRules(text, ctx);
      // A head read as history (lib/spec.ts) that predates the page takes the main head's rules.
      const run = historyRun() ? await readTableSpec(ctx) : undefined;
      const main = run?.history && run.mainHead ? await ctx.build.readFile(run.mainHead, METADATA_PAGE) : undefined;
      if (main !== undefined) {
        const read = parseMetadataRules(main, ctx);
        return { ...read, diagnostics: [diag('info', 'metadata-rules-missing', `${METADATA_PAGE} is not at this commit: the rules of the main head ${run!.mainHead!.slice(0, 8)} are read`, ctx.src(METADATA_PAGE)), ...read.diagnostics] };
      }
      return { diagnostics: [diag('info', 'metadata-rules-missing', `${METADATA_PAGE} is not at this commit: front matter keys of records, ADRs and documents are not checked`, ctx.src(METADATA_PAGE))] };
    })();
    memo.set(ctx, p);
  }
  return p;
}

/**
 * Where a research, architecture, governance or product document's fields apply, by its (original)
 * path, and the project of a target-research document by its group (undefined scope: not one of
 * the four kinds). A research file in a sub-directory that is no group is research of no known kind.
 */
export function docScopeOf(path: string, groups: readonly ResearchGroup[] = []): { scope?: DocScope | 'research'; project?: ProjectId } {
  const m = /^docs\/(research|architecture|governance|product)\/(.+\.md)$/.exec(path);
  if (!m) return {};
  if (m[1] !== 'research') return m[2].includes('/') ? {} : { scope: m[1] as DocScope };
  const parts = m[2].split('/');
  if (parts.length > 2) return {};
  if (parts.length === 2) {
    const g = groups.find(x => x.dir === `docs/research/${parts[0]}/`);
    return g ? { scope: 'research-domain', project: g.project } : { scope: 'research' };
  }
  const base = posix.basename(parts[0], '.md');
  const g = base.endsWith('-foundations') ? groups.find(x => x.dir === `docs/research/${base.slice(0, -'-foundations'.length)}/`) : undefined;
  return g ? { scope: 'research-foundations', project: g.project } : { scope: 'research-topic' };
}

/** Whether a field rule applies to a document of `scope` (research of no known kind: the rules of all research). */
export function fieldApplies(rule: DocFieldRule, scope: DocScope | 'research'): boolean {
  return scope === 'research' ? RESEARCH.every(s => rule.scopes.includes(s)) : rule.scopes.includes(scope);
}
