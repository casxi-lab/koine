// The diff list (koine/0.3/A02/T00 D3; koine's docs/decisions/0081-koine-record-fields.md decisions 1, 2, 19,
// 26, 27 and 30): for the commit an extraction reads, each place where what the extractor infers now from
// the text or the old reading of a table (`inferred`) and the field (`value`) differ, one row per place, in
// four groups (`source`):
//
//   record    a record with a front matter block × a key that the text also gives (KEYS): the record read
//             from its text only (RecordOptions.prose) against the record read with its front matter;
//   proposal  a proposal with a front matter block × task, batch, criteria, decided_by (0.2's DD-168):
//             ProposalInfo's inferred fields against its `head`;
//   plan      a stage plan of a current stage × row × column of S02 (T04 预留 and the P items, T02's first
//             clause, T06's prerequisites) and the project table (T16 日期, 仓库) of progress/README.md;
//   scope     a target-scope table × row × column of the three cells (versions, instantiation ids, codes,
//             attached entries, state, prerequisites): ScopeItem's old fields against `cells`.
//
// Each row has a class:
//
//   a  the field is missing (or lacks items) and the text's reading is a candidate value for it, which the
//      line checks row by row when its migration task (koine/0.3/C00) freezes the list at its start: backfill;
//   b  the text's reading is a misreading, or misses what the field holds, or reads a key the record's kind
//      does not have: it goes when the extractor switches to the fields (koine/0.3/A02/T01);
//   c  both are written and they conflict: the line decides, or a finding is registered.
//
// How a row gets its class is set out at `recordClass`, `proposalRows`, `planRows` and `scopeRows`. The list
// is the extraction's (`npm run sync -- … --diff-list <file>`, main.ts) and written as one TSV in the
// dialect of koine's data files (docs/governance/metadata.md#数据文件): `inferred` and `value` are lists,
// `value` is `-` where the field holds no items: not written, or written but read as none (an empty list, a
// key of a proposal's head whose value does not read, a cell the grammar reads as empty); `location` (a
// record's or proposal's key line, else the end of its block) or the note (a table place's) tells which. Nothing
// here reads a fact from prose that the extractor does not read already (ADR-0074 decision 4): both sides
// are readings the extractor has.

import { splitFrontMatter } from '../parse/frontmatter.ts';
import type { Doc, Edge, Entity, EntityId, LandingPart, ScopeItem, Task, Version, Project, Finding } from '../shared/model.ts';
import type { ExtractCtx } from './lib/context.ts';
import { readMetadataRules } from './lib/metadata.ts';
import { projectNames } from './lib/projects.ts';
import { entryRefsAt } from './lib/three-cells.ts';
import { NEW_KEYS } from './record-gate.ts';
import { readRecords } from './sources/records.ts';
import type { ParsedRecord } from './lib/records.ts';
import { SPEC_GATE_FROM, UNMIGRATED_PAGES } from './spec-gate.ts';

export type DiffSource = 'record' | 'proposal' | 'plan' | 'scope';
export type DiffClass = 'a' | 'b' | 'c';

/** One row of the diff list; `value` undefined where the field is not written. */
export interface DiffRow {
  source: DiffSource;
  /** The project the place belongs to (a record of maintenance/ is koine's). */
  project?: string;
  /** `path:line` at the commit read. */
  location: string;
  /** The record, proposal, task, criterion, project or target-scope entry. */
  subject: string;
  /** The front matter key, or the column. */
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

// ---- records ----

/** A key of a record's front matter that the text also gives: what each reading holds, as items. */
interface KeyReading {
  key: string;
  /** The text's reading (the record read with RecordOptions.prose). */
  text: (r: ParsedRecord) => string[];
  /** The field (the record read with its front matter, where the block writes the key). */
  value: (r: ParsedRecord) => string[];
}

const one = (x: string | number | undefined): string[] => (x === undefined || x === '' ? [] : [String(x)]);
/** Ticks the text states outside the criteria line, in this record (not "已在开工记录中取得", not a closing summary). */
const ownTicks = (r: ParsedRecord) => (r.extra.ticks ?? []).filter(t => t.in === 'this' && t.from !== 'close-summary');

/**
 * The keys compared, with the text's reading of each (koine's docs/governance/metadata.md#历史记录; the inference
 * list's items 1–12): `tasks` the tasks besides `task`; `criteria_checked` also takes the record's own ticks outside the criteria line, and
 * `criteria_others` the ticks of other tasks, as criterion references; `budget_used` the record's statement of its
 * budget use. Keys the text gives nothing for (`batches`, `reviews`, `absorbs`, `context`, …) are not compared.
 */
export const KEYS: readonly KeyReading[] = [
  { key: 'kind', text: r => [r.recordKind], value: r => [r.recordKind] },
  { key: 'date', text: r => one(r.day), value: r => one(r.day) },
  { key: 'task', text: r => one(r.task), value: r => one(r.task) },
  { key: 'tasks', text: r => r.tasks.filter(t => t !== r.task), value: r => r.tasks.filter(t => t !== r.task) },
  { key: 'batch', text: r => one(r.batch), value: r => one(r.batch) },
  { key: 'criteria_checked', text: r => uniq([...r.checked, ...ownTicks(r).filter(t => t.task === r.task).flatMap(t => t.keys)]), value: r => r.checked },
  { key: 'criteria_unchecked', text: r => one(r.unchecked), value: r => one(r.unchecked) },
  { key: 'criteria_progress', text: r => Object.entries(r.progress).map(([k, v]) => `${k}=${v}`), value: r => Object.entries(r.progress).map(([k, v]) => `${k}=${v}`) },
  {
    key: 'criteria_others',
    text: r => uniq(ownTicks(r).filter(t => t.task !== r.task).flatMap(t => t.keys.map(k => `${t.task}#${k}`))),
    value: r => r.criteriaOthers ?? [],
  },
  { key: 'closes', text: r => (r.closes ? ['true'] : []), value: r => (r.closes ? ['true'] : []) },
  { key: 'prs', text: r => r.prs, value: r => r.prs },
  { key: 'merges', text: r => r.merges, value: r => r.merges },
  { key: 'baseline', text: r => r.baseline, value: r => r.baseline },
  { key: 'artifacts', text: r => uniq(r.artifacts.map(a => `${a.repo}:${a.path}`)), value: r => uniq(r.artifacts.map(a => `${a.repo}:${a.path}`)) },
  { key: 'adrs', text: r => r.adrs, value: r => r.adrs },
  { key: 'findings', text: r => r.findings, value: r => r.findings },
  { key: 'resolves', text: r => r.resolves, value: r => r.resolves },
  {
    key: 'denominators',
    text: r => Object.entries(r.denominators ?? {}).map(([k, v]) => `${k}=${v.total ?? v.text ?? ''}`),
    value: r => Object.entries(r.denominators ?? {}).map(([k, v]) => `${k}=${v.total ?? v.text ?? ''}`),
  },
  { key: 'budget_used', text: r => one(r.budgetStated?.used), value: r => one(r.budgetUsed) },
  { key: 'projects', text: r => r.extra.projects ?? [], value: r => r.extra.projects ?? [] },
  { key: 'tag', text: r => one(r.extra.tag), value: r => one(r.extra.tag) },
  { key: 'commit', text: r => one(r.extra.commit), value: r => one(r.extra.commit) },
  { key: 'sample', text: r => one(r.extra.sample), value: r => one(r.extra.sample) },
  { key: 'event', text: r => one(r.extra.event), value: r => one(r.extra.event) },
];

/**
 * Keys ADR-0081 sets or extends to a kind (its decisions 5–8 and 9–18; the gate's NEW_KEYS): a record before the
 * effective day could only write them in the text. Asked only of a kind that has the key (recordClass: a key not
 * of the kind is b before this).
 */
function newForKind(key: string, kind: string): boolean {
  if (NEW_KEYS.includes(key)) return true;
  if (key === 'baseline' || key === 'denominators') return kind !== 'start';
  if (key === 'task') return kind === 'plan-change';
  if (key === 'criteria_checked') return kind === 'start';
  return false;
}

/**
 * The class of a record's key where the readings differ, and why; undefined where the difference has no
 * consequence. The extractor reads a key the block writes from the block already (RecordReader.applyFrontMatter)
 * and the text's reading of every other key (until koine/0.3/A02/T01 switches), so:
 *
 * - the block writes the key and the text's reading gives nothing more (`text-lacks`): no row;
 * - the block writes the key and the text gives what it does not: c, both written and the line judges; except
 *   `kind`, b: the kind is the front matter's (ADR-0081 decision 2; the two krepi decision records that are also
 *   plan changes, krepi's answer 1.2), and the cases of a below where the block only lacks items;
 * - a key the record's kind does not have (`schema`: the kind as its block writes it and the keys the rules page
 *   gives that kind, MetadataRules.recordSchemas; docs/governance/metadata.md#历史记录): b, not a key of the kind,
 *   written or not and whatever the other rules say: backfilling it would write a key the kind does not allow, and
 *   the text's reading goes with the switch. Without the page's schemas (`schema` undefined) this is not asked;
 * - the block does not write the key (the extractor reads the text's now, and none after the switch), or lacks
 *   items the text gives: a for a record whose file name's day is before the effective day (SPEC_GATE_FROM) when
 *   the key is new for its kind (decision 26: S12 backfills it) or is a criteria tick (decision 27: ticks only in
 *   the text are backfilled); a for a finding of a `review` record changed after it was added (decision 19: a
 *   section appended without adding to the key; krepi's answer 3: KD-238, KD-335); else b, the text's reading
 *   goes with the switch (decision 1: a key missing from a block is none; 0.2's DD-166), `budget_used` of a
 *   record whose task is closed (`closed`) among them (decision 26: not backfilled);
 * - but `task` of a plan change before the effective day whose block writes `tasks` and no `task` (`writesTasks`):
 *   b, not a. The backfill (koine/0.3/C00/T00–T04) wrote `task` on each such record that is a task's, so one left
 *   without is the stage-level, cross-task kind, which has no task (decision 5); the extractor reads none for it
 *   (RecordReader.applyFrontMatter; DD-347), and the text's reading is a misreading, not a value to backfill.
 */
export function recordClass(key: string, rel: Relation, written: boolean, r: Pick<ParsedRecord, 'recordKind' | 'amendedBy' | 'extra'>, closed = false,
  schema?: KindSchema, writesTasks = false): { class: DiffClass; why: string } | undefined {
  if (rel === 'equal' || rel === 'text-lacks') return undefined;
  if (written && key === 'kind') return { class: 'b', why: 'the kind is the front matter\'s (ADR-0081 decision 2)' };
  if (schema && !schema.keys.has(key)) return { class: 'b', why: notOfKind(key, schema.kind) };
  if (!written && key === 'task' && r.recordKind === 'plan-change' && writesTasks && (r.extra.fileDay ?? '') < SPEC_GATE_FROM) {
    return { class: 'b', why: 'a plan change the backfill left with tasks and no task is cross-task and has no task (ADR-0081 decision 5): the text\'s reading is a misreading, the extractor reads none (DD-347)' };
  }
  const before = (r.extra.fileDay ?? '') < SPEC_GATE_FROM;
  const lacks = rel === 'field-lacks';
  if (lacks && before && (key === 'criteria_checked' || key === 'criteria_others')) return { class: 'a', why: 'a tick only in the text, backfilled (ADR-0081 decision 27)' };
  if (lacks && (key === 'findings' || key === 'resolves') && r.recordKind === 'review' && r.amendedBy.length > 0) {
    return { class: 'a', why: 'a section appended without adding to the key (ADR-0081 decision 19)' };
  }
  if (written) return { class: 'c', why: 'both written: the extractor reads the block, the line judges whether it lacks this' };
  if (closed && key === 'budget_used') return { class: 'b', why: 'a closed task\'s budget use is not backfilled (ADR-0081 decision 26)' };
  if (before && newForKind(key, r.recordKind)) return { class: 'a', why: `${key} is new for ${r.recordKind} records, backfilled (ADR-0081 decision 26)` };
  return { class: 'b', why: 'a key the block does not write is none: the text\'s reading goes with the switch (ADR-0081 decision 1)' };
}

/** A record kind as its front matter block writes it, with the keys the rules page gives that kind (`kind` included). */
export interface KindSchema {
  kind: string;
  keys: ReadonlySet<string>;
}

/** Why a key not of the kind is b. */
const notOfKind = (key: string, kind: string) =>
  `not a key of the kind: ${kind} records have no ${key} (docs/governance/metadata.md#历史记录), the text's reading goes with the switch`;

/** The schema of a record's kind, from its block's `kind` and the page's schemas; undefined when either is missing. */
function schemaOf(kind: string | undefined, schemas: ReadonlyMap<string, ReadonlySet<string>> | undefined): KindSchema | undefined {
  const keys = kind === undefined ? undefined : schemas?.get(kind);
  return keys ? { kind: kind!, keys } : undefined;
}

/** The project a record belongs to: its directory's, koine for maintenance/. */
function recordProject(r: ParsedRecord): string {
  return r.project === 'build' ? 'koine' : r.project ?? 'koine';
}

/** The keys a front matter block writes, with their lines in the file (1-based), and its `kind` when it is a string. */
function blockKeys(text: string): { keys: Map<string, number>; end: number; kind?: string } | undefined {
  const fm = splitFrontMatter(text);
  if (!fm.data || fm.raw === undefined || fm.endLine === undefined) return undefined;
  const keys = new Map<string, number>();
  fm.raw.split('\n').forEach((l, i) => {
    const m = /^([A-Za-z_][A-Za-z0-9_]*):/.exec(l);
    if (m && Object.hasOwn(fm.data!, m[1]) && !keys.has(m[1])) keys.set(m[1], i + 2);
  });
  const kind = fm.data.kind;
  return { keys, end: fm.endLine, ...(typeof kind === 'string' ? { kind } : {}) };
}

/**
 * The rows of the records: every record with a front matter block (`withBlock`: as the extractor reads it, and
 * `fromText`: read from its text only, both by readRecords), each key of KEYS whose readings differ (recordClass).
 * `texts` gives a record's text by its path (for the block's keys and their lines). `registered` gives the findings
 * the status pages' registers attribute to a record (Finding.sourceRecord, the join's reading of 来源): the text's
 * reading of `findings` takes them too (krepi's answer 3: KD-335, registered by a line the text's reading does not read).
 * `closed` holds the tasks that are COMPLETE or CANCELLED. `schemas` gives the keys of each record kind (the rules
 * page's, MetadataRules.recordSchemas): a key not of the record's kind is b (recordClass).
 */
export function recordRows(withBlock: readonly ParsedRecord[], fromText: readonly ParsedRecord[], texts: ReadonlyMap<string, string>,
  registered: ReadonlyMap<EntityId, readonly EntityId[]> = new Map(), closed: ReadonlySet<EntityId> = new Set(),
  schemas?: ReadonlyMap<string, ReadonlySet<string>>): DiffRow[] {
  const text = new Map(fromText.map(r => [r.id, r]));
  const out: DiffRow[] = [];
  for (const r of withBlock) {
    if (!r.fromFrontMatter) continue;
    const p = text.get(r.id), raw = texts.get(r.src?.path ?? r.id);
    const block = raw === undefined ? undefined : blockKeys(raw);
    if (!p || !block) continue;
    const path = r.src?.path ?? r.id, project = recordProject(r), schema = schemaOf(block.kind, schemas);
    for (const k of KEYS) {
      const written = block.keys.has(k.key);
      const inferred = k.key === 'findings' ? uniq([...k.text(p), ...(registered.get(r.id) ?? [])]) : k.text(p);
      const value = written ? k.value(r) : undefined;
      const rel = relation(inferred, value);
      const c = recordClass(k.key, rel, written, r, r.task !== undefined && closed.has(r.task), schema, block.keys.has('tasks'));
      if (!c) continue;
      const { class: cls, why } = c;
      const fromRegister = k.key === 'findings' ? (registered.get(r.id) ?? []).filter(f => !k.text(p).includes(f) && !(value ?? []).includes(f)) : [];
      out.push({
        source: 'record', project, location: `${path}:${block.keys.get(k.key) ?? block.end}`, subject: r.id, field: k.key,
        inferred: sorted(inferred), ...(value !== undefined ? { value: sorted(value) } : {}), class: cls,
        ...(MIGRATION_TASKS[project] ? { task: MIGRATION_TASKS[project] } : {}),
        note: [differs(inferred, value), fromRegister.length ? `${fromRegister.join(', ')} from the register's 来源 (Finding.sourceRecord)` : '', why].filter(Boolean).join('; '),
      });
    }
  }
  return out;
}

/**
 * Findings that a start or plan-change record lists in `resolves` and its status page gives as ABSORBED: they
 * belong in `absorbs` (ADR-0081 decision 14), and the list gives them so (decision 30: kyto writes absorbed ones
 * in `resolves`, kyto's answer 2.6; backfilled by S12, class a, for records before the effective day, else b). A
 * record whose kind has no `absorbs` (`schemas`, as for recordRows) is b, not a key of the kind.
 */
export function absorbRows(withBlock: readonly ParsedRecord[], findings: ReadonlyMap<EntityId, Finding>, texts: ReadonlyMap<string, string>,
  schemas?: ReadonlyMap<string, ReadonlySet<string>>): DiffRow[] {
  const out: DiffRow[] = [];
  for (const r of withBlock) {
    if (!r.fromFrontMatter || (r.recordKind !== 'start' && r.recordKind !== 'plan-change')) continue;
    const absorbed = r.resolves.filter(id => findings.get(id)?.state === 'absorbed' && !(r.absorbs ?? []).includes(id));
    if (absorbed.length === 0) continue;
    const raw = texts.get(r.src?.path ?? r.id), block = raw === undefined ? undefined : blockKeys(raw);
    if (!block?.keys.has('resolves')) continue;
    const path = r.src?.path ?? r.id, project = recordProject(r), before = (r.extra.fileDay ?? '') < SPEC_GATE_FROM;
    const schema = schemaOf(block.kind, schemas), ofKind = !schema || schema.keys.has('absorbs');
    out.push({
      source: 'record', project, location: `${path}:${block.keys.get('absorbs') ?? block.keys.get('resolves')}`, subject: r.id, field: 'absorbs',
      inferred: sorted(absorbed), ...(r.absorbs ? { value: sorted(r.absorbs) } : {}), class: before && ofKind ? 'a' : 'b',
      ...(MIGRATION_TASKS[project] ? { task: MIGRATION_TASKS[project] } : {}),
      note: `absorbed findings written in resolves (status page ABSORBED); absorbs is the key (ADR-0081 decisions 14, 30)${ofKind ? '' : `; ${notOfKind('absorbs', schema!.kind)}`}`,
    });
  }
  return out;
}

// ---- proposals ----

/** A proposal's project: its task's (head, else inferred), else the project key its file name starts with. */
function proposalProject(d: Doc, projects: readonly string[]): string | undefined {
  const t = d.proposal?.head?.task ?? d.proposal?.task;
  if (t) return t.slice(0, t.indexOf('/'));
  const base = (d.src?.path ?? d.id).replace(/^.*\//, '');
  return projects.find(p => base.startsWith(`${p}-`));
}

/**
 * The rows of the proposals with a front matter block (0.2's DD-168): task, batch, criteria and decided_by, the
 * inferred field (ProposalInfo: the H1 and 性质; decided_by the ADRs that cite it in 依据, the join's) against
 * the block's key (ProposalInfo.head). Every difference is c: the line decides which is right and changes only the
 * head (koine/0.3/C00/T00–T04 D4). `texts` gives the proposal's text by its path.
 */
export function proposalRows(docs: readonly Doc[], texts: ReadonlyMap<string, string>, projects: readonly string[]): DiffRow[] {
  const out: DiffRow[] = [];
  for (const d of docs) {
    const p = d.proposal;
    if (!p) continue;
    const path = d.src?.path ?? d.id, raw = texts.get(path), block = raw === undefined ? undefined : blockKeys(raw);
    if (!block) continue;
    const head = p.head ?? {}, project = proposalProject(d, projects);
    const pairs: [string, string[], string[] | undefined][] = [
      ['task', one(p.task), block.keys.has('task') ? one(head.task) : undefined],
      ['batch', one(p.batch), block.keys.has('batch') ? one(head.batch) : undefined],
      ['criteria', p.criteria, block.keys.has('criteria') ? head.criteria ?? [] : undefined],
      ['decided_by', p.decidedBy ?? [], block.keys.has('decided_by') ? head.decidedBy ?? [] : undefined],
    ];
    for (const [key, inferred, value] of pairs) {
      const rel = relation(inferred, value);
      if (rel === 'equal') continue;
      const kind = key !== 'decided_by' ? 'the inference from the H1 and 性质 and the head differ'
        : rel === 'text-lacks' ? 'the join names fewer ADRs than the head' : rel === 'field-lacks' ? 'the join names more ADRs than the head' : 'the join and the head name different ADRs';
      out.push({
        source: 'proposal', ...(project ? { project } : {}), location: `${path}:${block.keys.get(key) ?? block.end}`, subject: d.id, field: key,
        inferred: sorted(inferred), ...(value !== undefined ? { value: sorted(value) } : {}), class: 'c',
        ...(project && MIGRATION_TASKS[project] ? { task: MIGRATION_TASKS[project] } : {}),
        note: `${differs(inferred, value)}; ${kind} (0.2's DD-168); the line decides which is right, only the head changes`,
      });
    }
  }
  return out;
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
 *   `locks` edges from the task row) against those of the prerequisite table, by waiting criterion;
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
 * - 版本: ScopeItem.versions against cells.versions (codes), the segments' (krepi entries) or the lines' (kyto);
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
    const segVersions = c?.segments ? uniq(c.segments.flatMap(s => s.parts.flatMap(p => p.versions))) : undefined;
    const lineVersions = c?.lines ? uniq(c.lines.flatMap(l => l.parts.flatMap(p => p.versions))) : undefined;
    add(tableRow('scope', project, at, it.id, '版本', it.versions ?? [], c?.versions ?? segVersions ?? lineVersions, unmigrated));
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

/** What the list is built from: the extraction's entities and edges, and its context for the records and texts. */
export interface DiffListInput {
  ctx: ExtractCtx;
  entities: readonly Entity[];
  edges: readonly Edge[];
  shards: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** The diff list of the commit `ctx` reads, in the order: records, proposals, plans, target scope; and the mention counts. */
export async function buildDiffList(input: DiffListInput): Promise<{ rows: DiffRow[]; mentions: string[] }> {
  const { ctx, entities, edges } = input;
  const [withBlock, fromText, { rules }] = await Promise.all([readRecords(ctx), readRecords(ctx, { prose: true }), readMetadataRules(ctx)]);
  const schemas = rules?.recordSchemas;
  const docs = entities.filter((e): e is Doc => e.kind === 'doc' && !!(e as Doc).proposal);
  const versions = entities.filter((e): e is Version => e.kind === 'version' && e.instantiated && e.phase === 'active');
  const planPaths = uniq([...versions.flatMap(v => (v.queueChanges ?? []).map(c => c.src?.path).filter((p): p is string => !!p)), PROJECT_TABLE]);
  const paths = uniq([...withBlock.records.filter(r => r.fromFrontMatter).map(r => r.src?.path ?? r.id), ...docs.map(d => d.src?.path ?? d.id), ...planPaths]);
  const texts = new Map<string, string>();
  await Promise.all(paths.map(async p => { const t = await ctx.snap.readText(p); if (t !== undefined) texts.set(p, t); }));
  const findings = new Map(entities.filter((e): e is Finding => e.kind === 'finding').map(f => [f.id, f]));
  // The projects a proposal's file name may start with: the staged projects of the run's spec (lib/projects.ts), so a
  // project founded later has its proposals as any other's, with no migration task.
  const projects = projectNames().staged;
  const lines = new Map(planPaths.map(p => [p, (texts.get(p) ?? '').split('\n')]));
  const scope = entities.filter((e): e is ScopeItem => e.kind === 'scope-item');
  const registered = new Map<EntityId, EntityId[]>();
  for (const f of findings.values()) if (f.sourceRecord) registered.set(f.sourceRecord, [...(registered.get(f.sourceRecord) ?? []), f.id]);
  return {
    rows: [
      ...recordRows(withBlock.records, fromText.records, texts, registered,
        new Set(entities.filter((e): e is Task => e.kind === 'task' && (e.work === 'COMPLETE' || e.work === 'CANCELLED')).map(t => t.id)), schemas),
      ...absorbRows(withBlock.records, findings, texts, schemas),
      ...proposalRows(docs, texts, projects), ...planRows(entities, edges, lines), ...scopeRows(entities),
    ],
    mentions: mentionCounts(input.shards, scope),
  };
}
