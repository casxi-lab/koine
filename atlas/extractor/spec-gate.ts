// The gate on tables and cells (koine/0.3/A00/T02 D1): the table spec of koine's
// docs/governance/metadata.md (section 表类型, ADR-0078) applied to the lines a commit adds or
// changes, by the mechanism of the bare-reference gate (gate.ts: `lineDiff` against the first
// parent, lines moved as they are not judged, `--worktree` against K). The frozen readings are the
// start record's (progress/history/koine/2026-12-05-a00-t02-start.md, D1) and its two tables
// progress/data/koine-0.3/a00-t02-d1-types.tsv and a00-t02-d1-value-types.tsv.
//
// - Effective day: SPEC_GATE_FROM; until it is written (koine/0.3/A00/T02 batch 2) nothing is judged.
//   A commit committed before it is not judged (`--worktree` has no such date).
// - Which tables: on a page the summary table (总表) places a type on (its 所在页 cell: the backticked
//   path patterns outside parentheses, else the document category of docs/governance/documents.md
//   whose name the cell starts with), a table whose header is one of the type's. Records, ADRs,
//   frozen and archived material are on no such page. When the summary gives the type one section
//   (`## …`), a table of that header outside it is `spec-table-section`, and a table inside it whose
//   header is no type's is `spec-table-header`. A table whose header line is added or changed is
//   judged whole, else only its added and changed rows.
// - How: on the pages of UNMIGRATED_PAGES (the pages not yet migrated, koine/0.3/C00) and of closed
//   stages, only the header (the type's columns, its variants, the variants written “迁移之前” and
//   the old headers of lib/legacy.ts) and the number of cells per row (`spec-table-cells`); on the
//   other pages the header without the pre-migration variants, the cells per row, required cells
//   (`spec-cell-required`), each cell by its value type (`spec-cell-value`) and the type-specific
//   readings (`spec-cell-constraint`), the three cells by lib/three-cells.ts. The status-row,
//   finding and decision tables (T08, T09, T12–T14) are judged as the spec writes them today.
// - The root TSVs T40 and T41: header equal to the type's columns, the dialect of lib/tsv.ts on the
//   added and changed lines, and their value types.
// - The enumerations of 工作状态 and 验证结果 are the same on this page and docs/governance/tracking.md
//   (`spec-enum-mismatch`), judged when either page changes.
// - The ledger snapshots T56–T61 are not read here: ci/main.ts reads them (`ledgerSnapshotGate`).

import { parseMd, type MdDoc, type MdTable } from '../parse/md.ts';
import type { Day, Diagnostic, Entity } from '../shared/model.ts';
import { commitHeader, unpairedLines } from './gate.ts';
import { diag, type ExtractCtx, type ParseCtx } from './lib/context.ts';
import { categoriesOf, isFrozenMaterial, parseDocumentRules, type DocumentRules } from './lib/documents.ts';
import { LEGACY_HEADERS } from './lib/legacy.ts';
import { parseTableSpec, readTableSpec, SPEC_PAGE, withTableSpec, type TableSpec, type TableType } from './lib/spec.ts';
import { landingProblems, prerequisiteProblems, isEntryRef, readThreeCellWords, type ThreeCellWords } from './lib/three-cells.ts';
import { readTsv } from './lib/tsv.ts';
import { parseProgressReadme } from './sources/status.ts';
import { laDay } from './timeline.ts';

/**
 * The first day (America/Los_Angeles) the gate judges: the day after the merge of koine/0.3/A00/T02's
 * last pull request, written there (its start record, 生效日与告知). Undefined: not judged yet.
 */
export const SPEC_GATE_FROM: Day | undefined = undefined;

/**
 * The pages not yet migrated (the start record's D1 list, progress/data/koine-0.3/a00-t02-d1-pages.tsv,
 * 41 pages): judged by header and cells per row only. Each batch of koine/0.3/C00/T00–T04 removes
 * the pages it migrates, in the same pull request.
 */
export const UNMIGRATED_PAGES: ReadonlySet<string> = new Set([
  'plans/kalyx-0.2.md', 'plans/koine-0.3.md', 'plans/kosmo-0.1.md', 'plans/krepi-0.1.md', 'plans/kyto-0.1.md',
  ...['f00', 'f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'v00', 'v01', 'v02', 'v03', 'v04', 'v05', 'v06', 'v07', 'v08', 'v09', 'v10', 'v11'].map(m => `plans/krepi-0.1-${m}.md`),
  'plans/kalyx-target-scope.md', 'plans/koine-target-scope.md', 'plans/kosmo-target-scope.md',
  'plans/krepi-target-codes.md', 'plans/krepi-target-scope.md',
  ...['0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1'].map(v => `plans/krepi-target-v${v}.md`),
  'plans/kyto-target-scope.md', 'progress/README.md',
]);

/** Where the spec places a type, and what the gate reads from its subsection beyond lib/spec.ts. */
export interface TypePlace {
  /** Path patterns of the 所在页 cell (outside parentheses). */
  patterns: RegExp[];
  /** The document category (documents.md key) the cell names when it gives no pattern. */
  category?: string;
  /** Headers written as before the migration (“迁移之前” / “迁移（…）之前”). */
  preMigration: string[][];
  /** The 说明 cell of each column, in order. */
  notes: string[];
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
}

export function definitionsOf(entities: readonly Entity[], categories: Iterable<string> = []): Definitions {
  const tasks = new Set<string>(), cancelled = new Set<string>(), milestones = new Set<string>();
  const versions = new Map<string, Set<string>>();
  for (const e of entities as readonly (Entity & { work?: string; project?: string; version?: string })[]) {
    if (e.kind === 'task') (e.work === 'CANCELLED' ? cancelled : tasks).add(e.id);
    else if (e.kind === 'milestone') milestones.add(e.id);
    else if (e.kind === 'version' && e.project && typeof e.version === 'string') {
      let s = versions.get(e.project);
      if (!s) versions.set(e.project, (s = new Set()));
      s.add(e.version);
    }
  }
  return { tasks, cancelled, milestones, versions, categories: new Set(categories) };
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
}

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

/** Whether `headers` is a header of type `t` in the mode: full (no pre-migration variants) or structure (those and the old headers too). */
function headerOf(t: TableType, place: TypePlace | undefined, headers: readonly string[], structure: boolean): boolean {
  const hs = headers.map(h => h.trim());
  if (hs.length === t.columns.length && t.columns.every((c, i) => hs[i] === c.name || c.alts.includes(hs[i]))) return true;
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

/**
 * The problems of the tables of `doc` (at `path`) in `lines` (every line when omitted): see the head of
 * this module. `structure`: judge headers and cells per row only.
 */
export function tableProblems(path: string, doc: MdDoc, r: GateRules, structure: boolean, lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  const ids = typesOn(path, r);
  if (ids.length === 0) return out;
  for (const t of doc.tables()) {
    const touched = !lines || lines.has(t.line) || t.rows.some(x => lines.has(x.line));
    if (!touched) continue;
    const whole = !lines || lines.has(t.line);
    const cands = ids.filter(id => {
      const type = r.spec.type(id);
      return type && headerOf(type, r.places.get(id), t.headers, structure);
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
      if (whole) out.push({ code: 'spec-table-section', line: t.line, message: `a table with the header of ${cands[0]} (${r.spec.type(cands[0])!.name}) outside its section ${r.spec.type(cands[0])!.section!.title}` });
      continue;
    }
    const type = r.spec.type(id)!;
    const place = r.places.get(id);
    const n = t.headers.length;
    const colOf = (i: number) => r.spec.index(id, i, t.headers);
    const seenVersions = new Set<string>();
    let rank = 0;
    for (const row of t.rows) {
      if (lines && !whole && !lines.has(row.line)) {
        if (id === 'T04') rank++;
        continue;
      }
      if (row.cells.length !== n) {
        out.push({ code: 'spec-table-cells', line: row.line, message: `${id}: the row has ${row.cells.length} cells, the header ${n}` });
        continue;
      }
      if (id === 'T04') rank++;
      if (structure) continue;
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
        const ctx: CellCtx = { id, column: c.name, note, project: projectOf(path), rules: r, links: row.links.filter(l => l.cell === at).length };
        const why = cellProblem(c.valueType, raw, plain, c.required, ctx);
        if (why) out.push({ code: 'spec-cell-value', line: row.line, message: `${id}: column ${c.name} (${c.valueType}): ${why}` });
        if (id === 'T18' && i === 0) {
          if (seenVersions.has(plain)) out.push({ code: 'spec-cell-constraint', line: row.line, message: `T18: version ${plain} is in the table twice` });
          seenVersions.add(plain);
        }
      });
      if (!structure) for (const p of constraintProblems(id, t, row, colOf, rank, r)) out.push({ code: 'spec-cell-constraint', line: row.line, message: p });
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
      if (c.id === 'T05' && c.column === r.spec.name('T05', 0)) return undefined;
      if (r.defs.cancelled.has(v)) return `${v} is cancelled`;
      return r.defs.tasks.has(v) ? undefined : `${v} is not defined in a stage plan`;
    }
    case '里程碑编号':
      if (!milestoneShape(r).test(v)) return `"${v}" is not a milestone id`;
      return r.defs.milestones.has(v) ? undefined : `${v} is not defined in a stage plan`;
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
            if (!r.defs.tasks.has(x) && !r.defs.cancelled.has(x)) return `${x} is not defined in a stage plan`;
          } else if (milestoneShape(r).test(x)) {
            if (!r.defs.milestones.has(x)) return `${x} is not defined in a stage plan`;
          } else return `"${id}" is not a task or milestone id`;
        }
      }
      return undefined;
    }
    case '判据键':
      return /^D\d+(?:(?:–|、)D\d+)*$/.test(v) ? undefined : `"${v}" is not a criterion key`;
    case '判据引用': {
      const m = /^(.+)#D\d+$/.exec(v);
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
      return parenless(plain).split('、').every(x => isRef(x, r) || isEntryRef(x)) ? undefined : `"${v}" is not a list of references`;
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
      const p = landingProblems(plain, r.words, s => isCode(s, c.project, r));
      return p.length > 0 ? p.join('; ') : undefined;
    }
    case '前提': {
      const p = prerequisiteProblems(plain, s => isRef(s, r) || isCode(s, undefined, r));
      return p.length > 0 ? p.join('; ') : undefined;
    }
    case '条目引用':
      if (c.id === 'L01' && /^(?:每版例行|不挂条目|写进 ADR-\d{4} 决策 \d+|并入 )/.test(v)) return undefined;
      return v.split('；').every(x => isEntryRef(x)) ? undefined : `"${v}" is not an entry reference`;
    default: {
      // Enumerations (写法 starting with backticked values); a value type whose values are patterns (标签) is above.
      const values = r.spec.enumeration(vt);
      if (values.length > 0 && !values.some(x => x.includes('<'))) {
        if (c.id === 'T16' && v === '见台账') return undefined;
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
    if (state === '进行' && work !== 'PLANNED' && work !== 'IN PROGRESS' && work !== '见台账') out.push(`T16: a project in 进行 has work state ${work}`);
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

/** The problems of a root TSV of type `id` (T40, T41) in `lines` (every line when omitted). */
export function rootTsvProblems(id: string, text: string, r: GateRules, lines?: ReadonlySet<number>): SpecProblem[] {
  const out: SpecProblem[] = [];
  const { table, problems } = readTsv(text, lines);
  for (const p of problems) out.push({ code: 'spec-tsv-dialect', line: p.line, message: `${id}: ${p.problem}` });
  const names = r.spec.names(id).map(unticked);
  if (names.length > 0 && !eqHeader(table.header, names)) out.push({ code: 'spec-table-header', line: 1, message: `${id}: the header is not ${names.join(' ')}` });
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
}

/** The gate's rules from the texts of one revision (`spec` given: the table spec read from it). */
export function rulesFromTexts(texts: RuleTexts, entities: readonly Entity[], pctx: ParseCtx, spec?: TableSpec): GateRules | undefined {
  if (texts.spec === undefined) return undefined;
  const s = spec ?? parseTableSpec(texts.spec, pctx).spec;
  if (!s) return undefined;
  // The readers of documents.md and progress/README.md find their tables by the run's spec.
  return withTableSpec(s, () => rulesWithSpec(texts as Required<Pick<RuleTexts, 'spec'>> & RuleTexts, entities, pctx, s));
}

function rulesWithSpec(texts: Required<Pick<RuleTexts, 'spec'>> & RuleTexts, entities: readonly Entity[], pctx: ParseCtx, s: TableSpec): GateRules {
  const names = categoryNames(texts.documents, s);
  const documents = texts.documents === undefined ? undefined : parseDocumentRules(texts.documents, pctx).rules;
  const overview = texts.readme === undefined ? undefined : parseProgressReadme(texts.readme, pctx.src('progress/README.md'));
  const currentStatus = new Set((overview?.projects ?? []).flatMap(p => (p.statusPage ? [p.statusPage] : [])));
  const words = readThreeCellWords(texts.spec);
  return {
    spec: s, places: readTypePlaces(texts.spec, names), ...(documents ? { documents } : {}), ...(words ? { words } : {}),
    defs: definitionsOf(entities, names.values()), currentStatus,
  };
}

/** Read everything one run of the gate needs at `ctx`'s head. */
export async function gateRules(ctx: ExtractCtx, entities: readonly Entity[]): Promise<GateRules | undefined> {
  const { spec } = await readTableSpec(ctx);
  if (!spec) return undefined;
  const texts: RuleTexts = {};
  for (const [k, path] of [['spec', SPEC_PAGE], ['documents', 'docs/governance/documents.md'], ['readme', 'progress/README.md']] as const) {
    const t = await ctx.snap.readText(path);
    if (t !== undefined) texts[k] = t;
  }
  return rulesFromTexts(texts, entities, ctx, spec);
}

/** Judge the pages of `lines` (changed lines by path; `undefined`: every line of `paths`). */
export async function judgePages(ctx: ExtractCtx, r: GateRules, lines: ReadonlyMap<string, ReadonlySet<number> | undefined>): Promise<Diagnostic[]> {
  const out: Diagnostic[] = [];
  const push = (path: string, ps: SpecProblem[]) => {
    for (const p of ps) out.push(diag('error', p.code, `${path}: ${p.message}`, ctx.src(path, p.line || undefined)));
  };
  for (const [path, set] of lines) {
    if (r.documents && isFrozenMaterial(path, r.documents)) continue;
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const tsvType = [...r.places].find(([, p]) => !p.ledgerFile && p.patterns.some(re => re.test(path)) && path.endsWith('.tsv') && !path.startsWith('progress/data/'));
    if (tsvType) {
      push(path, rootTsvProblems(tsvType[0], text, r, set));
      continue;
    }
    if (!path.endsWith('.md')) continue;
    const structure = UNMIGRATED_PAGES.has(path) || closedStage(path, r.currentStatus);
    push(path, tableProblems(path, parseMd(text), r, structure, set));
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
 * SPEC_GATE_FROM (tests); without either, nothing is judged.
 */
export async function specGate(ctx: ExtractCtx, entities: readonly Entity[], opts: { from?: Day } = {}): Promise<Diagnostic[]> {
  const from = opts.from ?? SPEC_GATE_FROM;
  if (from === undefined) return [];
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
  const changed = unpairedLines(await ctx.build.lineDiff(base, head), (path, mode) => (mode === '' || mode === '100644' || mode === '100755') && !path.startsWith('atlas/') && (path.endsWith('.md') || path.endsWith('.tsv')));
  return judgePages(ctx, r, changed);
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

/** The problems of one ledger snapshot file of type `id`: the dialect, the header and each cell's value type. */
export function snapshotProblems(id: string, text: string, r: GateRules): SpecProblem[] {
  const out: SpecProblem[] = [];
  const { table, problems } = readTsv(text);
  for (const p of problems) out.push({ code: 'ledger-snapshot-dialect', line: p.line, message: `${id}: ${p.problem}` });
  const names = r.spec.names(id).map(unticked);
  if (!eqHeader(table.header, names)) {
    out.push({ code: 'ledger-snapshot-header', line: 1, message: `${id}: the header is not ${names.join(' ')}` });
    return out;
  }
  const type = r.spec.type(id)!;
  for (const row of table.rows) {
    type.columns.forEach((c, i) => {
      const f = row.fields[i];
      if (f === undefined) return;
      if (f === '-') {
        if (c.required) out.push({ code: 'ledger-snapshot-value', line: row.line, message: `${id}: column ${c.name} is required and empty` });
        return;
      }
      const note = r.places.get(id)?.notes[i] ?? '';
      const list = /列表/.test(note);
      const items = list ? f.split(/(?<!\\);/) : [f];
      for (const item of items) {
        if (id === 'T61' && c.name.replace(/`/g, '') === 'to_id' && item === '-') continue;
        const why = cellProblem(c.valueType, item, item, false, { id, column: c.name, note, rules: r, links: 0 });
        if (why) out.push({ code: 'ledger-snapshot-value', line: row.line, message: `${id}: column ${c.name} (${c.valueType}): ${why}` });
      }
    });
  }
  return out;
}
