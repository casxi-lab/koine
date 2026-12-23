// The diff list (koine/0.3/A02/T00 D3; koine's docs/decisions/0081-koine-record-fields.md decisions 26, 27 and 30): for
// the commit an extraction reads, each place where what the extractor infers now from the old reading of a table
// (`inferred`) and the field (`value`) differ, one row per place, in two groups (`source`):
//
//   plan      a stage plan of a current stage × row × column of S02 (T04 预留 and the P items, T02's first
//             clause, T06's prerequisites) and the project table (T16 日期, 仓库) of progress/README.md;
//   scope     a target-scope table × row × column of the three cells (versions, instantiation ids, codes,
//             attached entries, state, prerequisites): ScopeItem's old fields against `cells`.
//
// The list's other two groups compared the front matter of records and proposals with what their text gives. That
// reading is gone (koine/0.3/A02/T01): what has front matter is read from it only (sources/records.ts).
//
// Each row has a class:
//
//   a  the field is missing (or lacks items) and the old reading is a candidate value for it, which the line
//      checks row by row when its migration task (koine/0.3/C00) freezes the list at its start: backfill;
//   b  the old reading is a misreading, or misses what the field holds: it goes when the extractor switches to
//      the fields (koine/0.3/A02/T01);
//   c  both are written and they conflict: the line decides, or a finding is registered.
//
// How a row gets its class is set out at `planRows` and `scopeRows`. The list is the extraction's (`npm run sync --
// … --diff-list <file>`, main.ts) and written as one TSV in the dialect of koine's data files
// (docs/governance/metadata.md#数据文件): `inferred` and `value` are lists, `value` is `-` where the field holds no
// items: not written, or written but read as none (a cell the grammar reads as empty); the note tells which. Nothing
// here reads a fact from prose that the extractor does not read already (ADR-0074 decision 4): both sides are
// readings the extractor has.

import type { Edge, Entity, EntityId, LandingPart, ScopeItem, Task, Version, Project } from '../shared/model.ts';
import type { ExtractCtx } from './lib/context.ts';
import { entryRefsAt } from './lib/three-cells.ts';
import { UNMIGRATED_PAGES } from './spec-gate.ts';

export type DiffSource = 'plan' | 'scope';
export type DiffClass = 'a' | 'b' | 'c';

/** One row of the diff list; `value` undefined where the field is not written. */
export interface DiffRow {
  source: DiffSource;
  /** The project the place belongs to. */
  project?: string;
  /** `path:line` at the commit read. */
  location: string;
  /** The task, criterion, project or target-scope entry. */
  subject: string;
  /** The column. */
  field: string;
  inferred: string[];
  value?: string[];
  class: DiffClass;
  /** The task whose migration takes the row (MIGRATION_TASKS), when there is one. */
  task?: EntityId;
  note: string;
}

/** The columns of the TSV, in order (the start record of koine/0.3/A02/T00, D3; OD-D319 question 3). */
export const DIFF_LIST_COLUMNS = ['source', 'project', 'location', 'subject', 'field', 'inferred', 'value', 'class', 'task', 'note'] as const;

/**
 * The migration task of each project (S12; koine's plans/koine-0.3.md, the rows of koine/0.3/C00/T00–T04): its
 * start record freezes the rows of the list that are its project's. maintenance/ and kyma's records are koine's
 * (C00/T00). A project not listed (a frozen one: system, cas) has none.
 */
export const MIGRATION_TASKS: Readonly<Record<string, EntityId>> = {
  koine: 'koine/0.3/C00/T00', kyma: 'koine/0.3/C00/T00', kalyx: 'koine/0.3/C00/T01', kyto: 'koine/0.3/C00/T02',
  kosmo: 'koine/0.3/C00/T03', krepi: 'koine/0.3/C00/T04',
};

// ---- the TSV ----

/** A field in the data files' dialect: `-` for none, `\-` for a literal `-`, `\\`, `\t`, `\n`, `\r` escaped. */
function field(s: string | undefined): string {
  if (s === undefined || s === '') return '-';
  if (s === '-') return '\\-';
  return s.replace(/\\/g, '\\\\').replace(/\t/g, '\\t').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}

/** A list field: items `;`-separated, a `;` in an item written `\;`; `-` for none. */
function listField(items: readonly string[] | undefined): string {
  if (!items || items.length === 0) return '-';
  return items.map(x => field(x).replace(/;/g, '\\;')).join(';');
}

/** The diff list as a TSV: the header, then one line per row, in the order given. */
export function diffListTsv(rows: readonly DiffRow[]): string {
  const lines = [DIFF_LIST_COLUMNS.join('\t')];
  for (const r of rows) {
    lines.push([r.source, field(r.project), field(r.location), field(r.subject), field(r.field), listField(r.inferred), listField(r.value),
      r.class, field(r.task), field(r.note)].join('\t'));
  }
  return `${lines.join('\n')}\n`;
}

/** Counts by source and class, then by project and class: the lines the command prints. */
export function diffListCounts(rows: readonly DiffRow[]): string[] {
  const tally = (key: (r: DiffRow) => string) => {
    const m = new Map<string, Record<DiffClass, number>>();
    for (const r of rows) {
      const k = key(r);
      const c = m.get(k) ?? m.set(k, { a: 0, b: 0, c: 0 }).get(k)!;
      c[r.class]++;
    }
    return [...m].sort(([x], [y]) => x.localeCompare(y)).map(([k, c]) => `${k.padEnd(10)} a ${c.a}, b ${c.b}, c ${c.c}, total ${c.a + c.b + c.c}`);
  };
  const all = { a: 0, b: 0, c: 0 };
  for (const r of rows) all[r.class]++;
  return [`rows ${rows.length}: a ${all.a}, b ${all.b}, c ${all.c}`, 'by source:', ...tally(r => r.source).map(l => `  ${l}`),
    'by project:', ...tally(r => r.project ?? '-').map(l => `  ${l}`)];
}

// ---- lists ----

const uniq = <T>(xs: Iterable<T>): T[] => [...new Set(xs)];
const sorted = (xs: Iterable<string>): string[] => uniq(xs).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

/** How two readings of one place differ, as sets: equal, the field lacks items, the text's reading lacks items, or both. */
export type Relation = 'equal' | 'field-lacks' | 'text-lacks' | 'conflict';

/** `inferred` against `value` (undefined: not written, which lacks everything). */
export function relation(inferred: readonly string[], value: readonly string[] | undefined): Relation {
  const v = new Set(value ?? []), i = new Set(inferred);
  const extra = [...i].some(x => !v.has(x)), missing = [...v].some(x => !i.has(x));
  if (!extra && !missing) return 'equal';
  if (extra && missing) return 'conflict';
  return extra ? 'field-lacks' : 'text-lacks';
}

/** What a relation's note says first. */
function differs(inferred: readonly string[], value: readonly string[] | undefined): string {
  const v = new Set(value ?? []), i = new Set(inferred);
  const extra = inferred.filter(x => !v.has(x)), missing = (value ?? []).filter(x => !i.has(x));
  return [extra.length ? `the text only: ${extra.join(', ')}` : '', missing.length ? `the field only: ${missing.join(', ')}` : ''].filter(Boolean).join('; ');
}

// ---- plans ----

/**
 * The class of a plan or target-scope place, from the relation of the old reading (`inferred`) to the field: the
 * field not written or lacking items is a (the migration writes it: S12, koine/0.3/C00/T00–T04 D3, D4); the old
 * reading lacking what the field holds is b (the switch reads the field); both lacking is c.
 */
export function tableClass(rel: Relation): DiffClass {
  return rel === 'conflict' ? 'c' : rel === 'text-lacks' ? 'b' : 'a';
}

const tableNote = (rel: Relation, inferred: readonly string[], value: readonly string[] | undefined, more = '') => {
  const why = rel === 'conflict' ? 'both read, they conflict' : rel === 'text-lacks' ? 'the old reading misses what the field holds' : value === undefined ? 'the field is not written yet: the migration writes it' : 'the field lacks what the old reading gives';
  return [differs(inferred, value), why, more].filter(Boolean).join('; ');
};

function tableRow(source: 'plan' | 'scope', project: string, location: string, subject: string, fieldName: string,
  inferred: string[], value: string[] | undefined, more = ''): DiffRow | undefined {
  const rel = relation(inferred, value);
  if (rel === 'equal') return undefined;
  return {
    source, project, location, subject, field: fieldName, inferred: sorted(inferred), ...(value !== undefined ? { value: sorted(value) } : {}),
    class: tableClass(rel), ...(MIGRATION_TASKS[project] ? { task: MIGRATION_TASKS[project] } : {}), note: tableNote(rel, inferred, value, more),
  };
}

const loc = (e: { src?: { path: string; line?: number } }, fallback: string) => `${e.src?.path ?? fallback}:${e.src?.line ?? 1}`;

/** The page of the project table (T16). */
export const PROJECT_TABLE = 'progress/README.md';

/** A budget's first clause as items: the old reading (`size`, `prLimit` or `batchLimit`) or the head (T02). */
function budgetItems(t: Task, head: boolean): string[] | undefined {
  const b = t.budget;
  if (head) return b.head ? [`规模=${b.head.size}`, `上限=${b.head.atMost ? '≤' : ''}${b.head.limit}`, `单位=${b.head.unit}`] : undefined;
  const limit = b.prLimit !== undefined ? [`上限=≤${b.prLimit}`, 'PR'] : b.batchLimit !== undefined ? [`上限=≤${b.batchLimit}`, '批'] : undefined;
  return [...(b.size ? [`规模=${b.size}`] : []), ...(limit ? [limit[0]] : [])];
}

/**
 * The rows of the stage plans of the current stages (Version.phase 'active') and of the project table:
 *
 * - 预留 (T04): the old reading (Task.reserved: the SR line names it) against the column (Task.queueReserved), a
 *   task not reserved either way giving no row;
 * - 预算 (T02's first clause): scale and limit as the old reading gives them against the head (Budget.head); the
 *   old reading's unit is not compared (it tells PR from 批 only);
 * - P items (T04): a plan change written as a row of the queue table (the writing before the migration) is a,
 *   to move to the list before the table; `lines` gives a plan page's lines by path;
 * - 前提 (T06): a criterion's prerequisites the criteria text gives (the old reading's `criterion-prereq` and
 *   `locks` edges from the task row) against those of the prerequisite table, by waiting criterion; one the text
 *   gives the whole task is the task's when the table gives it to a criterion of that task (0.3's DD-396: the table
 *   writes a task's lock in the `#D1` row, T06's writing of a prerequisite of the whole task);
 * - 日期 and 仓库 of the project table (T16): Project.frozenAt's day and the hard-written repository against
 *   Project.stateDay and Project.repos.
 */
export function planRows(entities: readonly Entity[], edges: readonly Edge[], lines: ReadonlyMap<string, readonly string[]>): DiffRow[] {
  const out: DiffRow[] = [];
  const add = (r: DiffRow | undefined) => { if (r) out.push(r); };
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated && e.phase === 'active');
  const current = new Set(versions.map(v => v.id));
  const tasks = entities.filter((e): e is Task => e.kind === 'task' && current.has(e.version));
  const rowLines = new Set(tasks.map(t => `${t.src?.path}:${t.src?.line}`));
  for (const t of tasks) {
    const project = t.project, at = loc(t, t.id);
    const reservedText = t.reserved ? ['是'] : [], reservedField = t.queueReserved === undefined ? undefined : t.queueReserved ? ['是'] : [];
    if (t.reserved || t.queueReserved) add(tableRow('plan', project, at, t.id, '预留', reservedText, reservedField, 'T04'));
    const head = budgetItems(t, true), old = budgetItems(t, false) ?? [];
    const comparable = head?.filter(x => !x.startsWith('单位='));
    const row = tableRow('plan', project, at, t.id, '预算', old, head === undefined ? undefined : comparable, 'T02, first clause');
    if (row) { if (head) row.value = sorted(head); out.push(row); }
  }
  for (const v of versions) {
    for (const c of v.queueChanges ?? []) {
      const path = c.src?.path, line = c.src?.line;
      const inTable = path !== undefined && line !== undefined && (lines.get(path)?.[line - 1] ?? '').trimStart().startsWith('|');
      if (!inTable) continue;
      out.push({
        source: 'plan', project: v.project, location: `${path}:${line}`, subject: `${v.id} ${c.key}`, field: 'P 项', inferred: [c.key], class: 'a',
        ...(MIGRATION_TASKS[v.project] ? { task: MIGRATION_TASKS[v.project] } : {}),
        note: 'a plan change written as a row of the queue table: the migration moves it to the list before the table (T04, ADR-0079 decision 7)',
      });
    }
  }
  // Prerequisites by waiting criterion: the old reading's edges come from the task rows, the table's from its rows.
  const byFrom = new Map<string, { text: string[]; table: string[]; src?: Edge['src']; project: string }>();
  const taskOf = new Map(tasks.map(t => [t.id, t]));
  for (const e of edges) {
    if (e.kind !== 'criterion-prereq' && e.kind !== 'locks') continue;
    const task = taskOf.get(e.from.replace(/#D\d+$/, ''));
    if (!task) continue;
    const fromRow = rowLines.has(`${e.src?.path}:${e.src?.line}`);
    const g = byFrom.get(e.from) ?? byFrom.set(e.from, { text: [], table: [], project: task.project }).get(e.from)!;
    (fromRow ? g.text : g.table).push(`${e.kind === 'locks' ? '锁定' : '前提'} ${e.to}`);
    if (fromRow || !g.src) g.src = e.src;
  }
  for (const [from, g] of byFrom) {
    if (from.includes('#')) continue;
    const rows = new Set([...byFrom].filter(([f]) => f.startsWith(`${from}#`)).flatMap(([, x]) => x.table));
    g.table.push(...g.text.filter(x => rows.has(x)));
  }
  for (const [from, g] of [...byFrom].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))) {
    add(tableRow('plan', g.project, `${g.src?.path}:${g.src?.line ?? 1}`, from, '前提', g.text, g.table.length > 0 ? g.table : undefined, 'T06'));
  }
  // The project table is koine's (progress/README.md, T16; koine/0.3/C00/T00 D4), whatever project a row is of.
  const readme = lines.get(PROJECT_TABLE) ?? [];
  const projectsRead = entities.filter((e): e is Project => e.kind === 'project');
  for (const p of projectsRead) {
    if (p.id === 'build' && projectsRead.some(q => q.id === 'koine')) continue;
    const key = p.id === 'build' ? 'koine' : p.id;
    const row = readme.findIndex(l => l.startsWith(`| ${p.displayName} |`));
    const at = row >= 0 ? `${PROJECT_TABLE}:${row + 1}` : loc(p, PROJECT_TABLE);
    const push = (r: DiffRow | undefined) => { if (r) out.push({ ...r, task: MIGRATION_TASKS.koine }); };
    if (p.frozenAt) push(tableRow('plan', key, at, `project:${key}`, '日期', [p.frozenAt.day], p.stateDay ? [p.stateDay] : undefined, 'T16'));
    if (p.repo) push(tableRow('plan', key, at, `project:${key}`, '仓库', [p.repo.name], p.repos, 'T16; the old reading is atlas/shared/config.ts'));
  }
  return out;
}

// ---- target scope ----

const partsIds = (parts: readonly LandingPart[] | undefined) => uniq((parts ?? []).flatMap(p => p.instantiatedAs ?? []));

/** The names in 「」 of `name` that are entries of the list (the join's scopeNameMentions reads them so). */
function namedEntries(name: string, byName: ReadonlyMap<string, EntityId>): EntityId[] {
  return uniq([...name.matchAll(/「([^「」\n]{1,80})」/g)].map(m => byName.get(m[1].trim())).filter((x): x is EntityId => !!x));
}

/**
 * The rows of the target-scope tables (the three cells, S03): for each entry, the old reading against the cell's
 * field (ScopeItem.cells; a cell not written as the grammar says has none, OD-D319 question 4):
 *
 * - 版本: ScopeItem.versions against cells.versions (codes; krepi's and kyto's entries, 0.3's DD-340);
 * - 实例化编号: ScopeItem.instantiatedAs against the ids of the cells' notes and segments;
 * - 代码: the krepi entries' ScopeItem.codes against their segments', kyto's entries (none before) against cells.codes;
 * - 所挂条目: krepi codes' ScopeItem.items against cells.attached;
 * - 状态 and 前提: the cell as written (ScopeItem.status, ScopeItem.prerequisites) against cells.state and the
 *   texts of cells.prerequisites;
 * - 拆分（部分名）: a split part of a page not yet migrated whose name holds 「名称」 of an entry (the old writing of the
 *   attached entry; read so by the grammar, as the spec's words say, and by the join as a mention): a, the
 *   migration writes it as an entry reference; the note says the page is not migrated (UNMIGRATED_PAGES).
 */
export function scopeRows(entities: readonly Entity[]): DiffRow[] {
  const out: DiffRow[] = [];
  const add = (r: DiffRow | undefined) => { if (r) out.push(r); };
  const items = entities.filter((e): e is ScopeItem => e.kind === 'scope-item');
  const byName = new Map<string, EntityId>();
  for (const it of items) if (!byName.has(it.name)) byName.set(it.name, it.id);
  for (const it of items) {
    const c = it.cells, project = it.project, at = loc(it, it.id);
    const path = it.src?.path ?? '', unmigrated = UNMIGRATED_PAGES.has(path) ? 'the page is not migrated yet (UNMIGRATED_PAGES)' : '';
    add(tableRow('scope', project, at, it.id, '版本', it.versions ?? [], c?.versions, unmigrated));
    const ids = c ? uniq([...partsIds(c.landing), ...partsIds(c.split), ...(c.lines ?? []).flatMap(l => partsIds(l.parts)),
      ...(c.segments ?? []).flatMap(s => s.parts.flatMap(p => p.codes.flatMap(x => x.instantiatedAs ?? [])))]) : undefined;
    const idsRead = c && (c.landing || c.split || c.lines || c.segments) ? ids : undefined;
    add(tableRow('scope', project, at, it.id, '实例化编号', it.instantiatedAs ?? [], idsRead && idsRead.length === 0 && !(it.instantiatedAs ?? []).length ? undefined : idsRead, unmigrated));
    if (it.level !== 'code' && project === 'krepi') {
      add(tableRow('scope', project, at, it.id, '代码', it.codes ?? [], c?.segments ? uniq(c.segments.flatMap(s => s.parts.flatMap(p => p.codes.map(x => x.code)))) : undefined, unmigrated));
    }
    if (project === 'kyto' && it.level !== 'code' && !it.code) add(tableRow('scope', project, at, it.id, '代码', it.codes ?? [], c?.codes, unmigrated));
    if (it.level === 'code' && project === 'krepi') add(tableRow('scope', project, at, it.id, '所挂条目', it.items ?? [], c?.attached ? uniq(c.attached.flatMap(e => e.ids)) : undefined, unmigrated));
    if (it.status !== undefined) add(tableRow('scope', project, at, it.id, '状态', [it.status], c?.state !== undefined ? [c.state] : undefined, unmigrated));
    if (it.prerequisites.length > 0 || c?.prerequisites) add(tableRow('scope', project, at, it.id, '前提', it.prerequisites, c?.prerequisites?.map(p => p.text), unmigrated));
    if (unmigrated) {
      (c?.split ?? []).forEach((p, i) => {
        const named = p.name ? namedEntries(p.name, byName) : [];
        if (named.length === 0 || (p.entries ?? []).length > 0) return;
        out.push({
          source: 'scope', project, location: at, subject: it.id, field: '拆分（部分名）', inferred: named, class: 'a',
          ...(MIGRATION_TASKS[project] ? { task: MIGRATION_TASKS[project] } : {}),
          note: `part ${i + 1} 「${p.name}」: the attached entry is written in the part name (the old writing), read as part of the name; ${unmigrated}; the migration writes it as an entry reference (S03)`,
        });
      });
    }
  }
  return out;
}

/**
 * The mentions of entries by 「名称」 (the join's scopeNameMentions) counted by the entry's project: all of them, and
 * those written as an entry reference with the project's name before the names (entryRefsAt; krepi's answer 5 to
 * the consultation of koine/0.3/G00/T00, g00-t00-b2-consult.tsv): given with the list (inventory no 100).
 */
export function mentionCounts(shards: Readonly<Record<string, Readonly<Record<string, string>>>>, items: readonly Pick<ScopeItem, 'id' | 'name' | 'project' | 'src'>[]): string[] {
  const byName = new Map<string, Pick<ScopeItem, 'id' | 'name' | 'project' | 'src'>>();
  for (const it of items) if (!byName.has(it.name)) byName.set(it.name, it);
  const projects = uniq(items.map(i => i.project)).sort();
  const counts = new Map<string, { all: number; named: number; entries: Set<EntityId> }>(projects.map(p => [p, { all: 0, named: 0, entries: new Set<EntityId>() }]));
  for (const shard of Object.values(shards)) {
    for (const [doc, text] of Object.entries(shard)) {
      if (!text.includes('「')) continue;
      text.split('\n').forEach((line, i) => {
        if (!line.includes('「')) return;
        const refs = entryRefsAt(line, projects);
        for (const m of line.matchAll(/「([^「」\n]{1,80})」/g)) {
          const it = byName.get(m[1].trim());
          if (!it || (it.src?.path === doc && it.src.line === i + 1)) continue;
          const c = counts.get(it.project)!;
          c.all++;
          c.entries.add(it.id);
          if (refs.some(r => r.start <= m.index! && m.index! < r.end && r.ref.project === it.project)) c.named++;
        }
      });
    }
  }
  return projects.map(p => {
    const c = counts.get(p)!;
    return `${p.padEnd(6)} mentions ${c.all} (with the project's name ${c.named}, without ${c.all - c.named}) of ${c.entries.size} entries`;
  });
}

// ---- the whole list ----

/** What the list is built from: the extraction's entities and edges, and its context for the pages' texts. */
export interface DiffListInput {
  ctx: ExtractCtx;
  entities: readonly Entity[];
  edges: readonly Edge[];
  shards: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** The diff list of the commit `ctx` reads, in the order: plans, target scope; and the mention counts. */
export async function buildDiffList(input: DiffListInput): Promise<{ rows: DiffRow[]; mentions: string[] }> {
  const { ctx, entities, edges } = input;
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated && e.phase === 'active');
  const planPaths = uniq([...versions.flatMap(v => (v.queueChanges ?? []).map(c => c.src?.path).filter((p): p is string => !!p)), PROJECT_TABLE]);
  const lines = new Map(await Promise.all(planPaths.map(async p => [p, ((await ctx.snap.readText(p)) ?? '').split('\n')] as const)));
  const scope = entities.filter((e): e is ScopeItem => e.kind === 'scope-item');
  return {
    rows: [...planRows(entities, edges, lines), ...scopeRows(entities)],
    mentions: mentionCounts(input.shards, scope),
  };
}
