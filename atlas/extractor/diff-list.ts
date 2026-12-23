// The diff list (koine/0.3/A02/T00 D3; koine's docs/decisions/0081-koine-record-fields.md decisions 26, 27 and 30): for
// the commit an extraction reads, each place where what the extractor infers now from the old reading of a table
// (`inferred`) and the field (`value`) differ, one row per place, in two groups (`source`):
//
//   plan      a stage plan of a current stage: the P items of the queue (T04); and the project table (T16 日期,
//             仓库) of progress/README.md;
//   scope     a target-scope table × row × column of the three cells (krepi's codes, the state): ScopeItem's fields
//             read from the cell as written against `cells`.
//
// What else it compared is read once since koine/0.3/A02/T01, from the field: records and proposals from their front matter
// (sources/records.ts); a plan's reserved rows, budget and prerequisites from their columns (sources/plans-stage.ts); an
// entry's versions, instantiation ids, attached entries and prerequisites from its cells (sources/plans-scope.ts).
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

import type { Entity, EntityId, ScopeItem, Version, Project } from '../shared/model.ts';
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

/**
 * The rows of the stage plans of the current stages (Version.phase 'active') and of the project table:
 *
 * - P items (T04): a plan change written as a row of the queue table (the writing before the migration) is a,
 *   to move to the list before the table; `lines` gives a plan page's lines by path;
 * - 日期 and 仓库 of the project table (T16): Project.frozenAt's day and the hard-written repository against
 *   Project.stateDay and Project.repos.
 */
export function planRows(entities: readonly Entity[], lines: ReadonlyMap<string, readonly string[]>): DiffRow[] {
  const out: DiffRow[] = [];
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated && e.phase === 'active');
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

/** The names in 「」 of `name` that are entries of the list. */
function namedEntries(name: string, byName: ReadonlyMap<string, EntityId>): EntityId[] {
  return uniq([...name.matchAll(/「([^「」\n]{1,80})」/g)].map(m => byName.get(m[1].trim())).filter((x): x is EntityId => !!x));
}

/**
 * The rows of the target-scope tables (the three cells, S03): for each entry, the old reading against the cell's
 * field (ScopeItem.cells; a cell not written as the grammar says has none, OD-D319 question 4):
 *
 * - 代码: the krepi entries' ScopeItem.codes against their segments';
 * - 状态: the cell as written (ScopeItem.status) against cells.state;
 * - 拆分（部分名）: a split part of a page not yet migrated whose name holds 「名称」 of an entry (the old writing of the
 *   attached entry; read so by the grammar, as the spec's words say): a, the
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
    if (it.level !== 'code' && project === 'krepi') {
      add(tableRow('scope', project, at, it.id, '代码', it.codes ?? [], c?.segments ? uniq(c.segments.flatMap(s => s.parts.flatMap(p => p.codes.map(x => x.code)))) : undefined, unmigrated));
    }
    if (it.status !== undefined) add(tableRow('scope', project, at, it.id, '状态', [it.status], c?.state !== undefined ? [c.state] : undefined, unmigrated));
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
 * The mentions of entries by 「名称」 counted by the entry's project: all of them, and those written as an entry
 * reference with the project's name before the names (entryRefsAt; krepi's answer 5 to the consultation of
 * koine/0.3/G00/T00, g00-t00-b2-consult.tsv), which are the backlinks (the join's scopeNameMentions): given with the
 * list (inventory no 100).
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

/** What the list is built from: the extraction's entities, and its context for the pages' texts. */
export interface DiffListInput {
  ctx: ExtractCtx;
  entities: readonly Entity[];
  shards: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** The diff list of the commit `ctx` reads, in the order: plans, target scope; and the mention counts. */
export async function buildDiffList(input: DiffListInput): Promise<{ rows: DiffRow[]; mentions: string[] }> {
  const { ctx, entities } = input;
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated && e.phase === 'active');
  const planPaths = uniq([...versions.flatMap(v => (v.queueChanges ?? []).map(c => c.src?.path).filter((p): p is string => !!p)), PROJECT_TABLE]);
  const lines = new Map(await Promise.all(planPaths.map(async p => [p, ((await ctx.snap.readText(p)) ?? '').split('\n')] as const)));
  const scope = entities.filter((e): e is ScopeItem => e.kind === 'scope-item');
  return {
    rows: [...planRows(entities, lines), ...scopeRows(entities)],
    mentions: mentionCounts(input.shards, scope),
  };
}
