// The gate on tables and cells (koine/0.3/A00/T02 D1): the table spec of koine's
// docs/governance/metadata.md (section 表类型, ADR-0078) applied to the lines a commit adds or
// changes, by the mechanism of the bare-reference gate (gate.ts: `lineDiff` against the first
// parent, lines moved as they are not judged, `--worktree` against K). The frozen readings are the
// start record's (progress/history/koine/2026-12-05-a00-t02-start.md, D1) and its two tables
// progress/data/koine-0.3/a00-t02-d1-types.tsv and a00-t02-d1-value-types.tsv, as the plan change
// progress/history/koine/2026-12-05-a00-t02-d1-plan-change.md reads them for the ledger snapshots.
//
// - Effective day: SPEC_GATE_FROM, written by koine/0.3/A00/T02 batch 2 (the day after its merge). A
//   commit committed before it (America/Los_Angeles) is not judged (`--worktree` has no such date).
// - Which tables: on a page the summary table (总表) places a type on (its 所在页 cell: the backticked
//   path patterns outside parentheses, else the document category of docs/governance/documents.md
//   whose name the cell starts with), a table whose header is one of the type's; a type whose row key
//   (行的键) names two columns (T27: 仓库键；项目键) is two tables, split at those columns, as
//   lib/spec.ts reads the key tables. Records, ADRs, frozen and archived material are on no such
//   page. When the summary gives the type one section (`## …`), a table of that header outside it is
//   `spec-table-section`, and a table inside it whose header is no type's is `spec-table-header`. A
//   table whose header line is added or changed is judged whole, else only its added and changed rows.
// - How: the types UNMIGRATED_PAGES lists for a page (the pages and types not yet migrated,
//   koine/0.3/C00) and every type on the pages of closed stages are judged by the header (the type's
//   columns, its variants, the variants written “迁移之前” and the old headers of lib/legacy.ts) only;
//   every other table by the header without the pre-migration variants, required cells
//   (`spec-cell-required`), each cell by its value type (`spec-cell-value`) and the type-specific
//   readings (`spec-cell-constraint`, key
//   names and versions once per table among them), the three cells by lib/three-cells.ts, with the
//   code catalogue's landing a subset of its split parts' versions. The status-row, finding and
//   decision tables (T08, T09, T12–T14) are judged as the spec writes them today.
// - Projects in the ledger (koine/0.3/A05/T01 D3, inventory rows 52–55; ADR-0076 decision 10, ADR-0080
//   decision 21): the projects whose row of the effectivity table (T55, docs/governance/tracking.md)
//   reads 台账 at the head read (ledger/agent/effectivity.ts, the one reader of the table, row 51). On
//   the current stage status page of such a project, the stage of its row (krepi's milestone pages
//   `<p>-<x.y>-<m>.md` too; a pointer page), the five tables of LEDGER_TABLES are not judged at all;
//   in the overview's T16, 工作状态 `见台账` is taken only on the row of such a project. Everything
//   else is judged as before (row 56): the exception sections' T11 and T15, T10, T54, T17, the
//   current pages from the overview's first links (`currentStatus`).
// - The root TSVs T40 and T41: header equal to the type's columns, the dialect of lib/tsv.ts on the
//   added and changed lines, and their value types. The known list (T40) is read on every run by the
//   check of the line citations (sources/citations.ts, koine/0.3/A01/T02 batch 3), which reports its
//   header, its fields (their number, empty ones, a CR, an escape the dialect does not know, a blank
//   line) and its byte order mark (the header then differs); here only the end of the file and the value
//   types of its changed lines.
// - The number of cells of a row is not judged here: sources/pages.ts reports a row of any table whose
//   number of cells is not the header's (doc-table-width), and such a row's cells are not judged.
// - The enumerations of 工作状态 and 验证结果 are the same on this page and docs/governance/tracking.md
//   (`spec-enum-mismatch`), judged when either page changes.
// - The ledger snapshots T56–T61 are not read here: ci/main.ts reads them (`ledgerGate`) with
//   `snapshotProblems`, the ids in them by shape and project only (OD-D269 question 2).

import { effectivityRowsWith, ledgerStages } from '../ledger/agent/effectivity.ts';
import { exportedIds, ledgerViewOf } from './lib/ledger-view.ts';
import { parseMd, type MdDoc, type MdTable } from '../parse/md.ts';
import type { Day, Diagnostic, Entity } from '../shared/model.ts';
import { commitHeader, unpairedLines } from './gate.ts';
import { diag, type ExtractCtx, type ParseCtx } from './lib/context.ts';
import { categoriesOf, isFrozenMaterial, parseDocumentRules, type DocumentRules } from './lib/documents.ts';
import { LEGACY_HEADERS } from './lib/legacy.ts';
import { enumeration, parseTableSpec, readTableSpec, SPEC_PAGE, withTableSpec, type TableSpec, type TableType } from './lib/spec.ts';
import {
  entryCodeProblems, isEntryRef, landingProblems, landingVersions, prerequisiteProblems, readThreeCellWords, splitOutside, type ThreeCellWords,
} from './lib/three-cells.ts';
import { readTsv, tsvItems, tsvValue } from './lib/tsv.ts';
import { dataDir, dataFileProblems, datedRecordDay, readRecordRules, recordProblems, registeredFiles, registerProblems, type RecordRules } from './record-gate.ts';
import { KNOWN_TYPE } from './sources/citations.ts';
import { parseProgressReadme } from './sources/status.ts';
import { laDay } from './timeline.ts';

/**
 * The first day (America/Los_Angeles) the gate judges: the day after the merge of koine/0.3/A00/T02's
 * last pull request (its start record, 生效日与告知: written before the merge as the day after the
 * expected merge day, changed in the same pull request when the merge falls on another day). Commits
 * committed on or after it are judged, and records (D2, D3's declarations) whose file name starts
 * with it or a later day; the ledger snapshots from the day a CI run starts.
 */
export const SPEC_GATE_FROM: Day = '2026-12-08';

/**
 * The pages not yet migrated and, for each, the types on it not yet migrated (the start record's D1
 * list, progress/data/koine-0.3/a00-t02-d1-pages.tsv, 41 pages with its `types` column): those
 * tables are judged by header and cells per row only, the other tables of the page in full (on
 * progress/README.md T16 only, so T17 in full). Each batch of koine/0.3/C00/T00–T04 removes the
 * pages it migrates, in the same pull request.
 */
export const UNMIGRATED_PAGES: ReadonlyMap<string, readonly string[]> = new Map<string, readonly string[]>([
  ['plans/kalyx-0.2.md', ['T01', 'T02', 'T03', 'T04']],
  ['plans/koine-0.3.md', ['T01', 'T02', 'T04']],
  ['plans/kosmo-0.1.md', ['T01', 'T02', 'T03', 'T04', 'T07']],
  ['plans/krepi-0.1.md', ['T01', 'T03', 'T04', 'T05']],
  ['plans/kyto-0.1.md', ['T01', 'T02', 'T04', 'T06']],
  ...['f00', 'f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'v00', 'v01', 'v02', 'v03', 'v04', 'v05', 'v06', 'v07', 'v08', 'v09', 'v10', 'v11']
    .map((m): [string, readonly string[]] => [`plans/krepi-0.1-${m}.md`, ['T02']]),
  ['plans/kalyx-target-scope.md', ['L05', 'L06', 'L08', 'L09']],
  ['plans/koine-target-scope.md', ['L03', 'L07']],
  ['plans/kosmo-target-scope.md', ['L02', 'L07']],
  ['plans/krepi-target-codes.md', ['T37', 'L01', 'L07']],
  ['plans/krepi-target-scope.md', ['T36', 'L10']],
  ...['0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1'].map((v): [string, readonly string[]] => [`plans/krepi-target-v${v}.md`, ['L10']]),
  ['plans/kyto-target-scope.md', ['L04', 'L07', 'L11']],
  ['progress/README.md', ['T16']],
]);

/** Whether tables of type `id` on `path` are judged by header and cells per row only: listed for the page in UNMIGRATED_PAGES, or a page of a closed stage. */
export function structureOnly(path: string, id: string, currentStatus: ReadonlySet<string>): boolean {
  return (UNMIGRATED_PAGES.get(path)?.includes(id) ?? false) || closedStage(path, currentStatus);
}

/** Where the spec places a type, and what the gate reads from its subsection beyond lib/spec.ts. */
export interface TypePlace {
  /** Path patterns of the 所在页 cell (outside parentheses). */
  patterns: RegExp[];
  /** The document category (documents.md key) the cell names when it gives no pattern. */
  category?: string;
  /** Headers written as before the migration (“迁移之前” / “迁移（…）之前”). */
  preMigration: string[][];
  /** The 说明 cell of each column, in order (plain text). */
  notes: string[];
  /** The same cells as written (backticks kept): their enumerations (`enumeration`). */
  rawNotes: string[];
  /** The ledger snapshot file name (`tasks.tsv`) for the types of the `ledger` branch. */
  ledgerFile?: string;
}

/** A path pattern of the summary (`plans/<p>-<x.y>.md`) as a regular expression. */
export function pathPattern(p: string): RegExp {
  const parts = p.split(/(<(?:p|项目|x\.y|m|阶段)>|\*)/);
  const re = parts.map(x => ({ '<p>': '[a-z]+', '<项目>': '[a-z]+', '<x.y>': '\\d+\\.\\d+', '<m>': '[a-z]\\d{2}', '<阶段>': '[^/]+', '*': '[^/]*' } as Record<string, string>)[x] ?? x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('');
  return new RegExp(`^${re}$`);
}

/** The 所在页, 说明 and lead readings of every type of the spec page's text; `categories` maps documents.md names to keys. */
export function readTypePlaces(specText: string, categories: ReadonlyMap<string, string>): Map<string, TypePlace> {
  const doc = parseMd(specText);
  const root = doc.section('表类型', 2);
  const out = new Map<string, TypePlace>();
  if (!root) return out;
  const summary = root.children.find(s => s.title.trim() === '总表');
  const table = summary ? doc.tables(summary).find(t => t.headers[0]?.trim() === '编号' && t.headers[2]?.trim() === '所在页') : undefined;
  for (const row of table?.rows ?? []) {
    const id = (row.plain[0] ?? '').replace(/`/g, '').trim();
    const cell = row.cells[2] ?? '';
    const outside = cell.replace(/（[^（）]*）/g, '');
    const ticks = [...outside.matchAll(/`([^`]+)`/g)].map(m => m[1]);
    const snapshot = ticks.find(t => t.startsWith('snapshot/'));
    const paths = ticks.filter(t => t.includes('/') || t.includes('.')).filter(t => !t.startsWith('snapshot/'));
    const lead = outside.split(/[`（]/)[0];
    const category = [...categories.keys()].filter(n => lead.includes(n)).sort((a, b) => b.length - a.length)[0];
    const heading = root.children.find(s => s.title.startsWith(`${id} `));
    const cols = heading ? doc.tables(heading).find(t => t.headers.slice(0, 4).map(h => h.trim()).join('|') === '列|值类型|必填|说明') : undefined;
    const leadText = heading && cols ? doc.slice(heading.bodyLine, cols.line - 1) : '';
    const pre: string[][] = [];
    for (const m of leadText.matchAll(/迁移(?:（[^）]*）)?之前[^。]*/g)) {
      for (const h of m[0].matchAll(/`([^`\n]*\|[^`\n]*)`/g)) pre.push(h[1].split('|').map(x => x.trim()));
    }
    out.set(id, {
      patterns: snapshot ? [] : paths.map(pathPattern),
      ...(snapshot || paths.length > 0 || !category ? {} : { category: categories.get(category) }),
      preMigration: pre,
      notes: (cols?.rows ?? []).map(r => (r.plain[3] ?? '').trim()),
      rawNotes: (cols?.rows ?? []).map(r => (r.cells[3] ?? '').trim()),
      ...(snapshot ? { ledgerFile: snapshot.split('/').pop() } : {}),
    });
  }
  return out;
}

/** The documents.md category table's names → keys (T28: the first column is the key, the second the name). */
export function categoryNames(text: string | undefined, spec: TableSpec): Map<string, string> {
  const out = new Map<string, string>();
  if (!text) return out;
  for (const t of parseMd(text).tables()) {
    if (!spec.is('T28', t.headers)) continue;
    for (const r of t.rows) out.set((r.plain[1] ?? '').trim(), (r.plain[0] ?? '').replace(/`/g, '').trim());
  }
  return out;
}

/** What the value checks need from the bundle: the defined work ids and each project's versions. */
export interface Definitions {
  tasks: ReadonlySet<string>;
  cancelled: ReadonlySet<string>;
  milestones: ReadonlySet<string>;
  versions: ReadonlyMap<string, ReadonlySet<string>>;
  categories: ReadonlySet<string>;
  /**
   * Finding and owner-decision numbers the bundle defines (data files' `id`, D3), and those the export holds
   * of the switched projects (`exported` of definitionsOf; koine/0.3/A05/T02 D3, 0.3's DD-230).
   */
  findings: ReadonlySet<string>;
  decisions: ReadonlySet<string>;
  /** Each task's plan page and budget cell as written (a record's budget unit, D2). */
  taskPlans: ReadonlyMap<string, { path: string; budget: string }>;
}

/** The numbers a switched project's export holds (lib/ledger-view.ts exportedIds). */
export interface ExportedIds { findings: Iterable<string>; decisions: Iterable<string> }

/**
 * The definitions the gate reads from the bundle's entities; `exported`: the finding and decision numbers the
 * export holds of the switched projects (T61, T57), defined too (a switched project's pointer page has no
 * register, its rendered page only the imported rows; 0.3's DD-230). The projects not switched are read as before.
 */
export function definitionsOf(entities: readonly Entity[], categories: Iterable<string> = [], exported?: ExportedIds): Definitions {
  const tasks = new Set<string>(), cancelled = new Set<string>(), milestones = new Set<string>();
  const findings = new Set<string>(exported?.findings ?? []), decisions = new Set<string>(exported?.decisions ?? []);
  const taskPlans = new Map<string, { path: string; budget: string }>();
  const versions = new Map<string, Set<string>>();
  for (const e of entities as readonly (Entity & { work?: string; project?: string; version?: string; budget?: { raw?: string } })[]) {
    if (e.kind === 'task') {
      (e.work === 'CANCELLED' ? cancelled : tasks).add(e.id);
      if (e.src?.path && typeof e.budget?.raw === 'string') taskPlans.set(e.id, { path: e.src.path, budget: e.budget.raw });
    } else if (e.kind === 'milestone') milestones.add(e.id);
    else if (e.kind === 'finding') findings.add(e.id);
    else if (e.kind === 'owner-decision') decisions.add(e.id);
    else if (e.kind === 'version' && e.project && typeof e.version === 'string') {
      let s = versions.get(e.project);
      if (!s) versions.set(e.project, (s = new Set()));
      s.add(e.version);
    }
  }
  return { tasks, cancelled, milestones, versions, categories: new Set(categories), findings, decisions, taskPlans };
}

/** Everything one judgement reads. */
export interface GateRules {
  spec: TableSpec;
  places: ReadonlyMap<string, TypePlace>;
  documents?: DocumentRules;
  words?: ThreeCellWords;
  defs: Definitions;
  /** Current stage status pages (progress/README.md's first links). */
  currentStatus: ReadonlySet<string>;
  /** The projects whose row of the effectivity table reads 台账 at the head read, with their stage (empty when none, or the table does not read). */
  ledger: ReadonlyMap<string, string>;
  /** What the record checks read (record-gate.ts). */
  records?: RecordRules;
}

/** The page of the effectivity table (T55). */
export const TRACKING_PAGE = 'docs/governance/tracking.md';

/** The status-row, decision and finding tables the gate does not judge on a pointer page (inventory rows 52–54). */
export const LEDGER_TABLES: readonly string[] = ['T08', 'T09', 'T12', 'T13', 'T14'];

/**
 * Whether `path` is the current stage status page of a project in the ledger (`ledger`: project →
 * the stage of its row): `progress/projects/<p>-<x.y>.md`, or a milestone page `<p>-<x.y>-<m>.md`.
 */
export function pointerPage(path: string, ledger: ReadonlyMap<string, string>): boolean {
  const m = /^progress\/projects\/([a-z]+)-(\d+\.\d+)(?:-[a-z]\d{2})?\.md$/.exec(path);
  return m !== null && ledger.get(m[1]) === m[2];
}

/** The project key of a T16 row's Project cell (`casξ · <p>`), or undefined. */
const overviewProject = (cell: string) => /·\s*([a-z][a-z0-9-]*)\s*$/.exec(unticked(cell))?.[1];

const STAGE_PAGE = /^(plans|progress\/projects)\/([a-z]+)-(\d+\.\d+)(?:-[a-z]\d{2})?\.md$/;

/** Whether `path` is a stage plan or status page of a stage that is not its project's current one. */
export function closedStage(path: string, currentStatus: ReadonlySet<string>): boolean {
  const m = STAGE_PAGE.exec(path);
  if (!m) return false;
  const current = [...currentStatus].find(p => p.startsWith(`progress/projects/${m[2]}-`));
  return current !== undefined && current !== `progress/projects/${m[2]}-${m[3]}.md`;
}

/** The types the spec places on `path`. */
export function typesOn(path: string, r: Pick<GateRules, 'places' | 'documents'>): string[] {
  if (path.startsWith('archive/') || path.startsWith('atlas/')) return [];
  const cats = r.documents ? categoriesOf(path, r.documents) : [];
  return [...r.places].filter(([, p]) => (p.patterns.length > 0 ? p.patterns.some(re => re.test(path)) : p.category !== undefined && cats.includes(p.category))).map(([id]) => id);
}

const eqHeader = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x.trim() === b[i].trim());

/**
 * The column lists of the tables a type is written as: one, or, when its row key (行的键) names two
 * or more of its columns (T27: 仓库键；项目键), the slices of its column list that start at those
 * columns (as lib/spec.ts reads the two key tables).
 */
export function columnLists(t: TableType): string[][] {
  const names = t.columns.map(c => c.name);
  const starts = t.rowKeys.map(k => names.indexOf(k)).filter(i => i !== -1).sort((a, b) => a - b);
  if (starts.length < 2 || starts[0] !== 0) return [names];
  return starts.map((a, j) => names.slice(a, starts[j + 1] ?? names.length));
}

/** Whether `headers` is a header of type `t` in the mode: full (no pre-migration variants) or structure (those and the old headers too). */
function headerOf(t: TableType, place: TypePlace | undefined, headers: readonly string[], structure: boolean): boolean {
  const hs = headers.map(h => h.trim());
  if (hs.length === t.columns.length && t.columns.every((c, i) => hs[i] === c.name || c.alts.includes(hs[i]))) return true;
  const lists = columnLists(t);
  if (lists.length > 1 && lists.some(l => eqHeader(l, hs))) return true;
  const pre = place?.preMigration ?? [];
  if (t.headers.slice(1).some(v => eqHeader(v, hs) && (structure || !pre.some(p => eqHeader(p, v))))) return true;
  if (!structure) return false;
  if (pre.some(p => eqHeader(p, hs))) return true;
  return LEGACY_HEADERS.some(l => (l.type === t.id || (l.type === 'T08' && t.id === 'T09')) && eqHeader(l.header, hs));
}

const inSection = (doc: MdDoc, t: MdTable, sec: TableType['section']) =>
  !sec || (() => {
    const s = doc.allSections().find(x => x.depth === sec.depth && x.title.trim() === sec.title && x.contains(t.line));
    return s !== undefined;
  })();

/** One problem the gate reports. */
export interface SpecProblem {
  code: string;
  line: number;
  message: string;
}

/** The project a page belongs to, from its path (`plans/<p>-…`, `progress/projects/<p>-…`). */
const projectOf = (path: string) => /^(?:plans|progress\/projects)\/([a-z]+)[-.]/.exec(path)?.[1];

/** The code catalogue types (落点 of each code) and the split code types (落点 of each part) whose landings the subset reading compares. */
const CATALOGUE_TYPES = ['L01', 'L02', 'L03', 'L04'];
const SPLIT_TYPES = ['L07'];

/**
 * The problems of the tables of `doc` (at `path`) in `lines` (every line when omitted): see the head of
 * this module. `structure`: judge headers and cells per row only, for every type (a boolean) or for
 * the types it says (by default `structureOnly`: UNMIGRATED_PAGES and closed stages).
 */
export function tableProblems(path: string, doc: MdDoc, r: GateRules, structure: boolean | ((type: string) => boolean) = id => structureOnly(path, id, r.currentStatus), lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  // A pointer page's status-row, decision and finding tables are not judged at all (inventory rows 52–54).
  const pointer = pointerPage(path, r.ledger);
  const ids = typesOn(path, r).filter(id => !(pointer && LEDGER_TABLES.includes(id)));
  if (ids.length === 0) return out;
  const only = typeof structure === 'boolean' ? () => structure : structure;
  /** The tables of the subset reading, judged in full: code → row line and landing cell. */
  const catalogue = new Map<string, { line: number; cell: string; id: string }>(), split = new Map<string, { line: number; cell: string }>();
  for (const t of doc.tables()) {
    const touched = !lines || lines.has(t.line) || t.rows.some(x => lines.has(x.line));
    const whole = !lines || lines.has(t.line);
    const cands = ids.filter(id => {
      const type = r.spec.type(id);
      return type && headerOf(type, r.places.get(id), t.headers, only(id));
    });
    if (cands.length === 0) {
      // A table directly in a type's own section, with the type's first column, whose header is no type's.
      const owner = ids.find(id => {
        const type = r.spec.type(id);
        const sec = type?.section;
        return sec && t.section?.depth === sec.depth && t.section.title.trim() === sec.title && t.headers[0]?.trim() === type!.columns[0]?.name;
      });
      if (owner && whole) out.push({ code: 'spec-table-header', line: t.line, message: `the table in ${r.spec.type(owner)!.section!.title} is no ${owner} (${r.spec.type(owner)!.name}): its header is not the type's columns or a variant` });
      continue;
    }
    const placed = cands.filter(id => inSection(doc, t, r.spec.type(id)!.section));
    const id = placed.find(x => r.spec.type(x)!.section) ?? placed[0];
    if (!id) {
      if (whole && touched) out.push({ code: 'spec-table-section', line: t.line, message: `a table with the header of ${cands[0]} (${r.spec.type(cands[0])!.name}) outside its section ${r.spec.type(cands[0])!.section!.title}` });
      continue;
    }
    const type = r.spec.type(id)!;
    const place = r.places.get(id);
    const structural = only(id);
    const n = t.headers.length;
    const colOf = (i: number) => r.spec.index(id, i, t.headers);
    // The subset reading compares rows of two tables, the unchanged ones too.
    if (!structural && (CATALOGUE_TYPES.includes(id) || SPLIT_TYPES.includes(id))) {
      const landing = type.columns.findIndex(c => c.valueType === '落点');
      for (const row of t.rows) {
        if (row.cells.length !== n || landing === -1 || colOf(landing) === -1) continue;
        const code = unticked(row.plain[colOf(0)] ?? '');
        const cell = (row.plain[colOf(landing)] ?? '').trim();
        if (CATALOGUE_TYPES.includes(id)) catalogue.set(code, { line: row.line, cell, id });
        else split.set(code, { line: row.line, cell });
      }
    }
    if (!touched) continue;
    // Values that a table holds once (T18's versions, the key-name columns), counted on every row.
    const counts = new Map<number, Map<string, number>>();
    if (!structural) {
      type.columns.forEach((c, i) => {
        if (!(c.valueType === '键名' || (id === 'T18' && i === 0)) || colOf(i) === -1) return;
        const m = new Map<string, number>();
        for (const row of t.rows) {
          const v = unticked(row.plain[colOf(i)] ?? '');
          if (row.cells.length === n && v !== '') m.set(v, (m.get(v) ?? 0) + 1);
        }
        counts.set(i, m);
      });
    }
    t.rows.forEach((row, index) => {
      if (lines && !whole && !lines.has(row.line)) return;
      // A row whose number of cells is not the header's is the error doc-table-width of sources/pages.ts, on every
      // run and every document (koine/0.3/A01/T02 batch 3): not reported here again, and its cells are not judged.
      if (row.cells.length !== n) return;
      if (structural) return;
      type.columns.forEach((c, i) => {
        const at = colOf(i);
        if (at === -1) return;
        const raw = (row.cells[at] ?? '').trim();
        const plain = (row.plain[at] ?? '').trim();
        const note = place?.notes[i] ?? '';
        if (plain === '') {
          if (c.required) out.push({ code: 'spec-cell-required', line: row.line, message: `${id}: column ${c.name} is required and empty` });
          return;
        }
        const ctx: CellCtx = {
          id, column: c.name, note, project: projectOf(path), rules: r, links: row.links.filter(l => l.cell === at).length,
          ...(id === 'T16' && colOf(0) !== -1 ? { rowProject: overviewProject(row.plain[colOf(0)] ?? '') } : {}),
        };
        const why = cellProblem(c.valueType, raw, plain, c.required, ctx);
        if (why) out.push({ code: 'spec-cell-value', line: row.line, message: `${id}: column ${c.name} (${c.valueType}): ${why}` });
        const v = unticked(plain);
        if ((counts.get(i)?.get(v) ?? 0) > 1) {
          out.push({ code: 'spec-cell-constraint', line: row.line, message: id === 'T18' && i === 0 ? `T18: version ${v} is in the table twice` : `${id}: key ${v} of column ${c.name} is in the table twice` });
        }
      });
      // T04's ranks run over every row of the table: the k-th row is rank k.
      for (const p of constraintProblems(id, t, row, colOf, index + 1, r)) out.push({ code: 'spec-cell-constraint', line: row.line, message: p });
    });
  }
  for (const p of subsetProblems(path, catalogue, split, r, lines)) out.push(p);
  return out;
}

/**
 * The subset reading of 三格的文法 (代码目录与拆分的代码): a code's catalogue landing lists a subset of
 * the union of its split parts' versions; krepi's catalogue lists only the versions its scale counts,
 * so its parts marked 〔表外〕 are left out of the union. Judged when either row is in `lines`
 * (reported at the catalogue row when it is, else at the split row).
 */
function subsetProblems(path: string, catalogue: ReadonlyMap<string, { line: number; cell: string; id: string }>, split: ReadonlyMap<string, { line: number; cell: string }>, r: GateRules, lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  const project = projectOf(path);
  if (!r.words || !project) return out;
  const shape = (s: string) => isCode(s, project, r);
  for (const [code, cat] of catalogue) {
    const parts = split.get(code);
    if (!parts) continue;
    if (lines && !lines.has(cat.line) && !lines.has(parts.line)) continue;
    const mentioned = [...`${cat.cell} ${parts.cell}`.matchAll(/(?<![0-9.])\d+\.\d+(?![0-9.])/g)].map(m => m[0]);
    const universe = [...new Set([...(r.defs.versions.get(project) ?? []), ...mentioned])];
    const listed = landingVersions(cat.cell, r.words, shape, universe);
    const union = landingVersions(parts.cell, r.words, shape, universe, project === 'krepi');
    const extra = [...listed].filter(v => !union.has(v));
    if (extra.length > 0) {
      const line = !lines || lines.has(cat.line) ? cat.line : parts.line;
      out.push({ code: 'spec-cell-constraint', line, message: `${cat.id}: ${code} lands in ${extra.join('、')} in the code catalogue (line ${cat.line}), which no ${project === 'krepi' ? 'part not marked 〔表外〕' : 'part'} of its split row (line ${parts.line}) lands in` });
    }
  }
  return out;
}

interface CellCtx {
  id: string;
  column: string;
  note: string;
  project?: string;
  rules: GateRules;
  links: number;
  /** Ids by shape and project only, not by their definitions (the ledger snapshots, OD-D269 question 2). */
  shapeOnly?: boolean;
  /** The project of the row (T16: its Project cell), for 见台账. */
  rowProject?: string;
}

const unticked = (s: string) => s.replace(/`/g, '').trim();
const parenless = (s: string) => s.replace(/（[^（）]*）/g, '').trim();

function projectKeys(r: GateRules): string[] {
  return r.spec.projectKeys.map(p => p.key);
}

function taskShape(r: GateRules): RegExp {
  return new RegExp(`^(?:${projectKeys(r).join('|')})/\\d+\\.\\d+/[A-Z]\\d{2}/T\\d{2}$`);
}

function milestoneShape(r: GateRules): RegExp {
  return new RegExp(`^(?:${projectKeys(r).join('|')})/\\d+\\.\\d+/[A-Z]\\d{2}$`);
}

/** Whether `s` is a code of `project` (any project's when undefined), by the project key table's shapes. */
function isCode(s: string, project: string | undefined, r: GateRules): boolean {
  const text = unticked(s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
  const shapes = r.spec.projectKeys.filter(p => !project || p.key === project).flatMap(p => p.codeShapes);
  return shapes.some(sh => new RegExp(`^(?:${sh})$`).test(text));
}

/** Whether `s` is a reference of 引用的写法: a work id, criterion reference or tag. */
function isRef(s: string, r: GateRules): boolean {
  const x = unticked(s);
  if (taskShape(r).test(x) || milestoneShape(r).test(x)) return true;
  const crit = /^(.+)#D\d+$/.exec(x);
  if (crit && taskShape(r).test(crit[1])) return true;
  return new RegExp(`^(?:${r.spec.repoKeys.map(k => k.key).join('|')})@v\\d+\\.\\d+\\.0(?:-dev\\.\\d+)?$`).test(x);
}

/**
 * Whether `s` (as written, a code span allowed) is a reference a prerequisite cell may write after
 * its relation word (三格的文法, 前提: 判据级前提与所等的 ADR、授权写“前提：”，只为说明出处的写“见”):
 * a reference of 引用的写法 (isRef), a code, an ADR (`ADR-0080`, maybe followed by 决策 n) or a
 * decision number; after 见 also a repository path (a file name with a letter extension, maybe with
 * #anchor or :line), a Markdown link
 * and a pinned citation `<repository key>@<commit>:<path>[:<line>]`.
 */
function isPrerequisiteRef(s: string, relation: '前提' | '见', r: GateRules): boolean {
  const x = unticked(s);
  if (isRef(x, r) || isCode(x, undefined, r)) return true;
  if (/^ADR-\d{4}(?: ?决策 ?\d+(?:–\d+)?)?$/.test(x)) return true;
  const letters = r.spec.projectKeys.flatMap(p => (p.decisionLetter ? [p.decisionLetter] : [])).join('');
  if (new RegExp(`^OD-[${letters}]?\\d{2,3}$`).test(x)) return true;
  if (relation !== '见') return false;
  if (/^\[[^\]]+\]\([^()\s]+\)$/.test(s.trim())) return true;
  const line = '(?::\\d+(?:[–-]\\d+)?)?';
  if (new RegExp(`^(?:${r.spec.repoKeys.map(k => k.key).join('|')})@[0-9a-f]{7,40}:[^\\s:]+${line}$`).test(x)) return true;
  return new RegExp(`^(?!/)(?!.*(?:^|/)\\.\\.(?:/|$))[\\w./-]+\\.[A-Za-z][A-Za-z0-9]*(?:#\\S+)?${line}$`).test(x);
}

const validDay = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** The reason a cell is not of its value type (start record D1, a00-t02-d1-value-types.tsv), or undefined. */
export function cellProblem(vt: string, raw: string, plain: string, required: boolean, c: CellCtx): string | undefined {
  const r = c.rules;
  const v = unticked(plain);
  // “—” reads as none only where the spec writes it (start record D1, reading of “—”).
  const dashOk = !required || ['文字', '编号列表', '落点', '前提'].includes(vt) || /或“—”|写“—”|没有.*“—”/.test(c.note);
  if (v === '—') return dashOk ? undefined : `“—” is not a value of ${vt} in a required column`;
  if (v === '同上' && vt !== '文字') return '“同上” is not read: write the value';
  switch (vt) {
    case '文字':
      return undefined;
    case '任务编号': {
      if (!taskShape(r).test(v)) return `"${v}" is not a task id`;
      if (c.shapeOnly) return undefined;
      // T05's cancelled ids are no longer defined: shape and project only (the page's project).
      if (c.id === 'T05' && c.column === r.spec.name('T05', 0)) return !c.project || v.startsWith(`${c.project}/`) ? undefined : `${v} is not a task of ${c.project}`;
      if (r.defs.cancelled.has(v)) return `${v} is cancelled`;
      return r.defs.tasks.has(v) ? undefined : `${v} is not defined in a stage plan`;
    }
    case '里程碑编号':
      if (!milestoneShape(r).test(v)) return `"${v}" is not a milestone id`;
      return c.shapeOnly || r.defs.milestones.has(v) ? undefined : `${v} is not defined in a stage plan`;
    case '编号列表': {
      if (/^—（[^（）]*）$/.test(v)) return undefined;
      const sep = /“；”/.test(c.note) ? /[、；]/ : /、/;
      for (const item of parenless(raw).split(sep).map(s => s.trim()).filter(Boolean)) {
        if (!/^`[^`]+`$/.test(item)) return `"${item}" is not backticked`;
        const id = unticked(item);
        const range = new RegExp(`^(.+/T)(\\d{2})–T(\\d{2})$`).exec(id);
        const ids = range ? [`${range[1]}${range[2]}`, `${range[1]}${range[3]}`] : [id];
        for (const x of ids) {
          if (taskShape(r).test(x)) {
            if (!c.shapeOnly && !r.defs.tasks.has(x) && !r.defs.cancelled.has(x)) return `${x} is not defined in a stage plan`;
          } else if (milestoneShape(r).test(x)) {
            if (!c.shapeOnly && !r.defs.milestones.has(x)) return `${x} is not defined in a stage plan`;
          } else return `"${id}" is not a task or milestone id`;
        }
      }
      return undefined;
    }
    case '判据键':
      return /^D\d+(?:(?:–|、)D\d+)*$/.test(v) ? undefined : `"${v}" is not a criterion key`;
    case '判据引用': {
      const m = /^(.+)#D\d+$/.exec(v);
      if (c.shapeOnly) return m && taskShape(r).test(m[1]) ? undefined : `"${v}" is not a criterion reference`;
      return m && r.defs.tasks.has(m[1]) ? undefined : `"${v}" is not a criterion reference of a defined task`;
    }
    case '发现编号': {
      const prefixes = r.spec.projectKeys.flatMap(p => (p.findingPrefix ? [p.findingPrefix] : []));
      return new RegExp(`^(?:${prefixes.join('|')})-\\d{2,3}$`).test(v) ? undefined : `"${v}" is not a finding number`;
    }
    case '决定编号': {
      const letters = r.spec.projectKeys.flatMap(p => (p.decisionLetter ? [p.decisionLetter] : [])).join('');
      return new RegExp(`^OD-[${letters}]?\\d{2,3}$`).test(v) ? undefined : `"${v}" is not a decision number`;
    }
    case '日期':
      return validDay(v) ? undefined : `"${v}" is not a calendar day YYYY-MM-DD`;
    case '标签':
      return /^v\d+\.\d+\.0(?:-dev\.\d+)?$/.test(v) ? undefined : `"${v}" is not a tag v<x.y>.0 or v<x.y>.0-dev.<n>`;
    case '版本': {
      if (c.id === 'T18') return undefined; // the version table defines the versions
      if (!/^\d+\.\d+$/.test(v)) return `"${v}" is not a version`;
      const vs = c.project ? r.defs.versions.get(c.project) : undefined;
      return !vs || vs.has(v) ? undefined : `${v} is not a row of ${c.project}'s version table`;
    }
    case '位次':
      return /^[1-9]\d*$/.test(v) ? undefined : `"${v}" is not a positive integer`;
    case '整数':
      return /^\d+$/.test(v) ? undefined : `"${v}" is not a non-negative integer`;
    case '路径':
      return v.startsWith('/') || v.split('/').includes('..') ? `"${v}" is not a repository path` : undefined;
    case '路径规则':
      return raw.split('、').every(x => /^`[^`]+`$/.test(x.trim())) ? undefined : 'path rules are backticked and separated by 、';
    case '链接':
      if (c.id === 'T26' && v === '无逐个代码的表') return undefined;
      return c.links > 0 ? undefined : 'no Markdown link';
    case '代码':
      return isCode(raw, c.project, r) ? undefined : `"${v}" is not a code of ${c.project ?? 'any project'}`;
    case '代码列表':
      return parenless(plain).split('、').every(x => isCode(x.trim(), c.project, r)) ? undefined : `"${v}" is not a list of codes`;
    case '引用列表':
      return splitOutside(parenless(plain), '、').every(x => isRef(x, r) || isEntryRef(x, projectKeys(r))) ? undefined : `"${v}" is not a list of references`;
    case '键名':
      // OD-D257 question 4: the key-name columns are definitions, read as written (DD-212).
      return /^`[a-z0-9_-]+`$/.test(raw) ? undefined : `"${raw}" is not a backticked key name`;
    case '仓库键':
      return r.spec.repoKeys.some(k => k.key === v) ? undefined : `"${v}" is not a repository key`;
    case '项目键':
      return r.spec.projectKeys.some(k => k.key === v) ? undefined : `"${v}" is not a project key`;
    case '类别键':
      return r.defs.categories.size === 0 || r.defs.categories.has(v) ? undefined : `"${v}" is not a category key`;
    case '列名列表':
      return raw.split('、').every(x => /^`[a-z][a-z0-9_]*`(?:（列表）)?$/.test(x.trim())) ? undefined : 'column names are backticked snake_case, separated by 、, a list column followed by （列表）';
    case '落点': {
      if (!r.words) return undefined;
      const shape = (s: string) => isCode(s, c.project, r);
      // krepi's entry tables write the code cell by segments; krepi's split codes may attach entries to a part.
      const p = c.id === 'L10' ? entryCodeProblems(plain, r.words, shape) : landingProblems(plain, r.words, shape, { entryNotes: c.id === 'L07' && c.project === 'krepi' });
      return p.length > 0 ? p.join('; ') : undefined;
    }
    case '前提': {
      // Read as written (links and code spans kept), a line break being a space.
      const p = prerequisiteProblems(raw.replace(/<br\s*\/?>/gi, ' '), (s, relation) => isPrerequisiteRef(s, relation, r), projectKeys(r));
      return p.length > 0 ? p.join('; ') : undefined;
    }
    case '条目引用':
      if (c.id === 'L01' && /^(?:每版例行|不挂条目|写进 ADR-\d{4} 决策 \d+|并入 )/.test(v)) return undefined;
      return splitOutside(v, '；').every(x => isEntryRef(x, projectKeys(r))) ? undefined : `"${v}" is not an entry reference`;
    default: {
      // Enumerations (写法 starting with backticked values); a value type whose values are patterns (标签) is above.
      const values = r.spec.enumeration(vt);
      if (values.length > 0 && !values.some(x => x.includes('<'))) {
        // 见台账 only on the row of a project in the ledger at the head read (inventory row 55).
        if (c.id === 'T16' && v === '见台账') {
          return c.rowProject !== undefined && r.ledger.has(c.rowProject) ? undefined : `"见台账" is written only for a project whose row of the effectivity table (T55) reads 台账; ${c.rowProject ?? 'this row'}'s does not`;
        }
        return values.includes(v) ? undefined : `"${v}" is not one of ${values.join(', ')}`;
      }
      return undefined;
    }
  }
}

/** The type-specific readings of the start record (types table, column `check`). */
function constraintProblems(id: string, t: MdTable, row: MdTable['rows'][number], colOf: (i: number) => number, rank: number, r: GateRules): string[] {
  const cell = (i: number) => (colOf(i) === -1 ? undefined : unticked(row.plain[colOf(i)] ?? ''));
  const out: string[] = [];
  if (id === 'T04') {
    const p = cell(0);
    if (p && /^\d+$/.test(p) && Number(p) !== rank) out.push(`T04: rank ${p} is not ${rank} (ranks run from 1 without gaps)`);
  }
  if (id === 'T02') {
    const task = cell(0)?.split('/')[0];
    for (const x of parenless(row.cells[colOf(2)] ?? '').split('、').map(unticked).filter(s => s && s !== '—')) {
      if (task && !x.startsWith(`${task}/`)) out.push(`T02: 验收依赖 ${x} is not of ${task}`);
    }
    const why = budgetProblem(row.plain[colOf(5)] ?? '', r.places.get('T02')?.rawNotes[5] ?? '', r);
    if (colOf(5) !== -1 && why) out.push(`T02: 预算 ${why}`);
  }
  if (id === 'T09') {
    const work = cell(1), result = cell(2), tid = cell(0) ?? '';
    const p = /\/([A-Z])\d{2}\/T\d{2}$/.exec(tid)?.[1];
    if (work === 'COMPLETE' && result !== 'PASS' && result !== 'QUALIFIED' && !(p === 'P' && result === 'FAILED')) out.push(`T09: ${tid} is COMPLETE with ${result}`);
  }
  if (id === 'T14') {
    // Task ids only: no milestone, range, text or parenthetical (the value type judges the backticks).
    const assignees = row.cells[colOf(6)] ?? '';
    if (assignees.trim() !== '—') {
      for (const x of assignees.split('、').map(s => s.trim())) {
        if (/^`[^`]+`$/.test(x) && !taskShape(r).test(unticked(x))) out.push(`T14: 承接任务 ${unticked(x)} is not a task id`);
        if (/（/.test(x)) out.push(`T14: 承接任务 "${x}" has a parenthetical`);
      }
    }
    const state = cell(2);
    const disposed = t.sectionPath.some(s => s.trim() === '已处置');
    if (state && (disposed ? state === 'OPEN' : state !== 'OPEN')) out.push(`T14: state ${state} ${disposed ? 'in' : 'outside'} the sub-table 已处置`);
  }
  if (id === 'T16') {
    const state = cell(1), work = cell(2);
    if (state === '进行' && work !== 'PLANNED' && work !== 'IN PROGRESS' && work !== '见台账') out.push(`T16: a project in 进行 has work state ${work || '(empty)'}`);
    if (state !== undefined && state !== '进行' && work !== undefined && work !== '—') out.push(`T16: a project in ${state} has work state ${work || '(empty)'}, not —`);
  }
  if (id === 'T37' || id === 'L09') {
    const codes = parenless(row.plain[colOf(1)] ?? '').split('、').filter(x => x.trim());
    const n = cell(2);
    if (n !== undefined && /^\d+$/.test(n) && Number(n) !== codes.length) out.push(`${id}: 个数 ${n}, ${codes.length} codes listed`);
  }
  if (id === 'T54') {
    const n = cell(0);
    if (n !== undefined && /^\d+$/.test(n) && Number(n) === 0) out.push('T54: 活动位数 is 0');
  }
  return out;
}

/**
 * Why a budget cell's first clause (before the first ； outside brackets) is not
 * `<规模>，<上限> <单位>` (T02's 预算 column): the scales the column's 说明 cell enumerates after 规模
 * (`note`, as written), an upper bound `≤N` or `N`, maybe the measure word 个, a unit of the value
 * type 预算单位 (“L，≤5 个 `atlas/` 的 PR”, the example of ADR-0079 decision 10), and maybe the
 * composition in brackets right after it. A clause the migration only joined with ， (“，不计入实例化预算”,
 * ADR-0079 decision 10: most rows only change the separator after the scale) is for people and not
 * read. Undefined when it is.
 */
export function budgetProblem(cell: string, note: string, r: Pick<GateRules, 'spec'>): string | undefined {
  const first = splitOutside(cell.trim(), '；')[0];
  const scales = enumeration(/规模\s*(`.*)$/.exec(note)?.[1] ?? '');
  const units = r.spec.enumeration('预算单位');
  if (scales.length === 0 || units.length === 0) return undefined;
  const head = budgetHead(first, scales, units);
  let rest = head ? first.slice(head[0].length) : undefined;
  // The composition in brackets right after the unit (nested brackets kept), then nothing or a ，-clause.
  if (rest?.startsWith('（')) {
    let depth = 0, end = -1;
    for (let i = 0; i < rest.length && end === -1; i++) {
      if (rest[i] === '（') depth++;
      else if (rest[i] === '）' && --depth === 0) end = i;
    }
    rest = end === -1 ? undefined : rest.slice(end + 1);
  }
  return rest !== undefined && (rest === '' || rest.startsWith('，')) ? undefined : `"${first}" is not written <规模>，<上限> <单位> (规模 ${scales.join('、')}; 单位 ${units.join('、')})`;
}

const escAlt = (xs: readonly string[]) => [...xs].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|');

/** The head `<规模>，<上限> [个 ]<单位>` of a budget cell's first clause and its unit, or undefined. */
function budgetHead(first: string, scales: readonly string[], units: readonly string[]): (RegExpExecArray & { unit?: string }) | null {
  return new RegExp(`^(?:${escAlt(scales)})，≤?\\d+ (?:个 )?(${escAlt(units)})(?=（|，|$)`).exec(first);
}

/**
 * The budget unit of a budget cell as written in plain text (the unit of its first clause's head,
 * `budgetProblem`), or undefined when the clause is not written so (a page before its migration).
 */
export function budgetUnit(cell: string, r: Pick<GateRules, 'spec' | 'places'>): string | undefined {
  const first = splitOutside(cell.trim(), '；')[0];
  const scales = enumeration(/规模\s*(`.*)$/.exec(r.places.get('T02')?.rawNotes[5] ?? '')?.[1] ?? '');
  const units = r.spec.enumeration('预算单位');
  if (scales.length === 0 || units.length === 0) return undefined;
  return budgetHead(first, scales, units)?.[1];
}

/** The problems of a root TSV of type `id` (T40, T41) in `lines` (every line when omitted). */
export function rootTsvProblems(id: string, text: string, r: GateRules, lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  const { table, problems } = readTsv(text, lines);
  // The known list: what sources/citations.ts reports on every run is left to it (see the head of this module).
  const known = id === KNOWN_TYPE;
  for (const p of problems) if (!known || p.line === 0) out.push({ code: 'spec-tsv-dialect', line: p.line, message: `${id}: ${p.problem}` });
  const names = r.spec.names(id).map(unticked);
  if (!known && names.length > 0 && !eqHeader(table.header, names)) out.push({ code: 'spec-table-header', line: 1, message: `${id}: the header is not ${names.join(' ')}` });
  const type = r.spec.type(id);
  for (const row of table.rows) {
    if (lines && !lines.has(row.line)) continue;
    type?.columns.forEach((c, i) => {
      const f = row.fields[i];
      if (f === undefined || f === '-') return;
      const why = cellProblem(c.valueType, f, f, false, { id, column: c.name, note: r.places.get(id)?.notes[i] ?? '', rules: r, links: 0 });
      if (why) out.push({ code: 'spec-cell-value', line: row.line, message: `${id}: column ${c.name} (${c.valueType}): ${why}` });
    });
  }
  return out;
}

/** The enumeration of a dimension (工作状态, 验证结果) in docs/governance/tracking.md's table, or undefined. */
export function trackingEnumeration(text: string, dimension: string): string[] | undefined {
  for (const t of parseMd(text).tables()) {
    if (t.headers[0]?.trim() !== '维度') continue;
    const row = t.rows.find(x => (x.plain[0] ?? '').trim() === dimension);
    if (row) return (row.plain[1] ?? '').split('/').map(s => s.trim()).filter(Boolean);
  }
  return undefined;
}

/** The texts the gate's rules are read from, at one revision. */
export interface RuleTexts {
  spec?: string;
  documents?: string;
  readme?: string;
  /** docs/governance/tracking.md: its effectivity table gives the projects in the ledger. */
  tracking?: string;
}

/**
 * The projects in the ledger from tracking.md's text (ledger/agent/effectivity.ts with the run's
 * spec): none without the text or the table, and none when the table does not read (its cells are
 * T55's, which this gate judges on that page).
 */
export function ledgerOf(tracking: string | undefined, spec: TableSpec): Map<string, string> {
  if (tracking === undefined) return new Map();
  try {
    return ledgerStages(effectivityRowsWith(tracking, spec));
  } catch {
    return new Map();
  }
}

/**
 * The gate's rules from the texts of one revision (`spec` given: the table spec read from it; `exported`: the
 * switched projects' numbers in the export, definitionsOf).
 */
export function rulesFromTexts(texts: RuleTexts, entities: readonly Entity[], pctx: ParseCtx, spec?: TableSpec, exported?: ExportedIds): GateRules | undefined {
  if (texts.spec === undefined) return undefined;
  const s = spec ?? parseTableSpec(texts.spec, pctx).spec;
  if (!s) return undefined;
  // The readers of documents.md and progress/README.md find their tables by the run's spec.
  return withTableSpec(s, () => rulesWithSpec(texts as Required<Pick<RuleTexts, 'spec'>> & RuleTexts, entities, pctx, s, exported));
}

function rulesWithSpec(texts: Required<Pick<RuleTexts, 'spec'>> & RuleTexts, entities: readonly Entity[], pctx: ParseCtx, s: TableSpec, exported?: ExportedIds): GateRules {
  const names = categoryNames(texts.documents, s);
  const documents = texts.documents === undefined ? undefined : parseDocumentRules(texts.documents, pctx).rules;
  const overview = texts.readme === undefined ? undefined : parseProgressReadme(texts.readme, pctx.src('progress/README.md'));
  const currentStatus = new Set((overview?.projects ?? []).flatMap(p => (p.statusPage ? [p.statusPage] : [])));
  const words = readThreeCellWords(texts.spec, s.projectKeys.map(p => p.key));
  return {
    spec: s, places: readTypePlaces(texts.spec, names), ...(documents ? { documents } : {}), ...(words ? { words } : {}),
    defs: definitionsOf(entities, names.values(), exported), currentStatus, ledger: ledgerOf(texts.tracking, s), records: readRecordRules(texts.spec, s),
  };
}

/**
 * Read everything one run of the gate needs at `ctx`'s head; the switched projects' numbers in the export from
 * the extractor's one reading of it (lib/ledger-view.ts ledgerViewOf: read once per snapshot, the bundle's too).
 */
export async function gateRules(ctx: ExtractCtx, entities: readonly Entity[]): Promise<GateRules | undefined> {
  const { spec } = await readTableSpec(ctx);
  if (!spec) return undefined;
  const exported = exportedIds(await withTableSpec(spec, () => ledgerViewOf(ctx)));
  const texts: RuleTexts = {};
  for (const [k, path] of [['spec', SPEC_PAGE], ['documents', 'docs/governance/documents.md'], ['readme', 'progress/README.md'], ['tracking', TRACKING_PAGE]] as const) {
    const t = await ctx.snap.readText(path);
    if (t !== undefined) texts[k] = t;
  }
  return rulesFromTexts(texts, entities, ctx, spec, exported);
}

/** What judgePages reads beyond the pages: the effective day (D2's records) and whether a path is new (D3's data files). */
export interface JudgeOptions {
  /** Records whose file name's day is before it are not judged (D2, D3's declarations); undefined: no record is. */
  from?: Day;
  /** Whether `path` is not in the first parent (a new data file is judged whole); without it, every data file is. */
  isNew?: (path: string) => Promise<boolean>;
}

/** Judge the pages of `lines` (changed lines by path; `undefined`: every line of `paths`). */
export async function judgePages(ctx: ExtractCtx, r: GateRules, lines: ReadonlyMap<string, ReadonlySet<number> | undefined>, opts: JudgeOptions = {}): Promise<Diagnostic[]> {
  const out: Diagnostic[] = [];
  const push = (path: string, ps: SpecProblem[]) => {
    for (const p of ps) out.push(diag('error', p.code, `${path}: ${p.message}`, ctx.src(path, p.line || undefined)));
  };
  const read = (p: string) => ctx.snap.readText(p);
  const readmes = new Map<string, string | undefined>();
  const readme = async (dir: string) => {
    if (!readmes.has(dir)) readmes.set(dir, await read(`${dir}/README.md`));
    return readmes.get(dir);
  };
  for (const [path, set] of lines) {
    if (r.documents && isFrozenMaterial(path, r.documents)) continue;
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const dir = dataDir(path);
    if (dir && path.endsWith('.tsv')) {
      // D3: a data file, whole when new, else its header and changed lines.
      const isNew = !opts.isNew || set === undefined || (await opts.isNew(path));
      const reg = registeredFiles((await readme(dir)) ?? '', dir, r).find(x => x.file === path);
      push(path, dataFileProblems(path, text, reg, r, isNew ? undefined : set));
      continue;
    }
    const tsvType = [...r.places].find(([, p]) => !p.ledgerFile && p.patterns.some(re => re.test(path)) && path.endsWith('.tsv') && !path.startsWith('progress/data/'));
    if (tsvType) {
      push(path, rootTsvProblems(tsvType[0], text, r, set));
      continue;
    }
    if (!path.endsWith('.md')) continue;
    if (datedRecordDay(path)) {
      // D2 and D3's declarations.
      if (opts.from !== undefined) push(path, await recordProblems({ path, text, ...(set ? { lines: set } : {}), read }, opts.from, r));
      continue;
    }
    if (dir && path === `${dir}/README.md`) push(path, await registerProblems(text, dir, r, read, set));
    push(path, tableProblems(path, parseMd(text), r, id => structureOnly(path, id, r.currentStatus), set));
  }
  // The two enumerations of 工作状态 and 验证结果, when either page changed.
  if (lines.has(SPEC_PAGE) || lines.has('docs/governance/tracking.md')) {
    const tracking = await ctx.snap.readText('docs/governance/tracking.md');
    for (const dim of ['工作状态', '验证结果']) {
      const there = tracking === undefined ? undefined : trackingEnumeration(tracking, dim);
      const here = r.spec.enumeration(dim);
      if (there && here.length > 0 && there.join('|') !== here.join('|')) {
        out.push(diag('error', 'spec-enum-mismatch', `${dim}: ${SPEC_PAGE} gives ${here.join(', ')}, docs/governance/tracking.md ${there.join(', ')}`, ctx.src(SPEC_PAGE)));
      }
    }
  }
  return out;
}

/**
 * The gate's diagnostics on koine as `ctx` reads it (see the head of this module). `from` replaces
 * SPEC_GATE_FROM (tests).
 */
export async function specGate(ctx: ExtractCtx, entities: readonly Entity[], opts: { from?: Day } = {}): Promise<Diagnostic[]> {
  const from = opts.from ?? SPEC_GATE_FROM;
  let base: string, head: string | undefined;
  if (ctx.snap.worktree) {
    if (!ctx.branch) return []; // the bare-reference gate reports gate-base-missing
    base = ctx.branch.base;
  } else {
    const c = await commitHeader(ctx.build, ctx.buildHead);
    if (!c || c.parents.length === 0 || laDay(c.time) < from) return [];
    if (!(await ctx.build.readObject(c.parents[0]))) return []; // gate-base-missing, from the other gate
    base = c.parents[0];
    head = ctx.buildHead;
  }
  const r = await gateRules(ctx, entities);
  if (!r) return [];
  const diff = await ctx.build.lineDiff(base, head);
  const changed = unpairedLines(diff, (path, mode) => (mode === '' || mode === '100644' || mode === '100755') && !path.startsWith('atlas/') && (path.endsWith('.md') || path.endsWith('.tsv')));
  // A file renamed from one of the first parent is a changed file, not a new one (git diff -M).
  const renamed = new Set(diff.files.filter(f => f.from !== undefined).map(f => f.path));
  return judgePages(ctx, r, changed, { from, isNew: async path => !renamed.has(path) && (await ctx.build.readFile(base, path)) === undefined });
}

/** The ledger snapshot files a check reads: `snapshot/<project>-<stage>/<file>` of the current stages only. */
export function snapshotTargets(paths: readonly string[], currentStatus: ReadonlySet<string>, places: ReadonlyMap<string, TypePlace>): { path: string; type: string }[] {
  const stages = new Set([...currentStatus].map(p => /^progress\/projects\/([a-z]+-\d+\.\d+)\.md$/.exec(p)?.[1]).filter(Boolean));
  const out: { path: string; type: string }[] = [];
  for (const path of paths) {
    const m = /^snapshot\/([a-z]+-\d+\.\d+)\/([^/]+)$/.exec(path);
    if (!m || !stages.has(m[1])) continue;
    const type = [...places].find(([, p]) => p.ledgerFile === m[2])?.[0];
    if (type) out.push({ path, type });
  }
  return out;
}

/**
 * The problems of one ledger snapshot file of type `id`: the dialect (list columns, those whose 说明
 * cell says 列表, item by item), the header and each cell's value type, a list column item by item
 * after its escapes are resolved (lib/tsv.ts `tsvItems`, `tsvValue`). A required cell may be `-`
 * when its 说明 cell enumerates `-` as a value (T56 `start`); an item `-` (written `\-`) of T61's
 * `to_id` is a finding not yet received. Ids are judged by shape and project only, not against the
 * stage plans of the commit read (OD-D269 question 2: a pull request that cancels or renumbers a
 * task is read before the export rewrites the snapshot).
 */
export function snapshotProblems(id: string, text: string, r: GateRules): SpecProblem[] {
  const out: SpecProblem[] = [];
  const type = r.spec.type(id);
  const place = r.places.get(id);
  const isList = (i: number) => /列表/.test(place?.notes[i] ?? '');
  const lists = new Set((type?.columns ?? []).flatMap((c, i) => (isList(i) ? [unticked(c.name)] : [])));
  const { table, problems } = readTsv(text, undefined, lists);
  for (const p of problems) out.push({ code: 'ledger-snapshot-dialect', line: p.line, message: `${id}: ${p.problem}` });
  const names = r.spec.names(id).map(unticked);
  if (!type || !eqHeader(table.header, names)) {
    out.push({ code: 'ledger-snapshot-header', line: 1, message: `${id}: the header is not ${names.join(' ')}` });
    return out;
  }
  for (const row of table.rows) {
    type.columns.forEach((c, i) => {
      const f = row.fields[i];
      if (f === undefined) return;
      if (f === '-') {
        if (c.required && !enumeration(place?.rawNotes[i] ?? '').includes('-')) out.push({ code: 'ledger-snapshot-value', line: row.line, message: `${id}: column ${c.name} is required and empty` });
        return;
      }
      const note = place?.notes[i] ?? '';
      const items = isList(i) ? tsvItems(f) : [f];
      for (const item of items) {
        const value = tsvValue(item) ?? item;
        if (id === 'T61' && unticked(c.name) === 'to_id' && value === '-') continue;
        const why = cellProblem(c.valueType, value, value, false, { id, column: c.name, note, rules: r, links: 0, shapeOnly: true });
        if (why) out.push({ code: 'ledger-snapshot-value', line: row.line, message: `${id}: column ${c.name} (${c.valueType}): ${why}` });
      }
    });
  }
  return out;
}
