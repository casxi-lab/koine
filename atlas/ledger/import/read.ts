// The importer's reading of a status page (koine/0.3/A05/T02 D1, inventory no 2–4, 9, 16, 17): the
// tables of the seven sections by the table spec of metadata.md at the pinned commit (T08, T09, T54,
// T12, T13, T14; ADR-0078), each row with its cells as written and the typed columns read by the
// spec's value types, nothing else from prose; the `下一步` items (T10) for koine's two wait tags,
// and the sources the `## 发现登记` intro gives (kosmo), both through the extractor's own readings
// (parseStatusPage, findingIntroSources), so the importer adds no second reading of a page. The intro
// of each of the seven sections (the lines between its heading and its first table, or its first
// heading when it has none) is read as written, for the rendered page to write it back (DD-241): what
// the extractor reads in an intro (the findings' sources, the decisions decided in prose) reads the
// same on the rendered page.
//
// A krepi stage page is split (ADR-0066): the index page holds every section but the tasks, whose rows
// are in the one table at the head of each milestone page.

import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, plainAt, tableSpec, typedTables, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { findingIntroSources, OldReading, type SourceHint } from '../../extractor/old-reading/index.ts';
import { parseStatusPage, type NextItem } from '../../extractor/sources/status.ts';
import { parseMd, type MdDoc, type MdSection } from '../../parse/md.ts';
import { configureIds, idKeys } from '../../shared/ids.ts';

/** The seven tables of OD-D285 question 2 (no 19), by section. */
export type TableKind = 'milestones' | 'tasks' | 'slots' | 'open-decisions' | 'decided' | 'open-findings' | 'disposed-findings';
export const TABLE_KINDS: readonly TableKind[] = ['milestones', 'tasks', 'slots', 'open-decisions', 'decided', 'open-findings', 'disposed-findings'];
/** The table type of each kind (the spec's names give the header). */
export const TABLE_TYPE: Record<TableKind, string> = {
  milestones: 'T08', tasks: 'T09', slots: 'T54', 'open-decisions': 'T12', decided: 'T13', 'open-findings': 'T14', 'disposed-findings': 'T14',
};
/** The heading of each kind's section (`###` for the two sub-tables). */
export const TABLE_HEADING: Record<TableKind, string> = {
  milestones: '## 里程碑', tasks: '## 任务', slots: '## 活动位数', 'open-decisions': '## 待负责人决定', decided: '### 已决定',
  'open-findings': '## 发现登记', 'disposed-findings': '### 已处置',
};

export interface Row {
  kind: TableKind;
  page: string;
  line: number;
  /** The first column, without backticks. */
  id: string;
  /** Every cell as written, trimmed. */
  cells: string[];
  /** The spec's columns in order, as plain text (undefined where the table lacks one). */
  plain: (string | undefined)[];
}

export interface PageRead {
  path: string;
  rows: Row[];
  /** The 下一步 items (the extractor's reading). */
  next: NextItem[];
  /** The sources the findings intro gives, by finding (the extractor's reading). */
  hints: Map<string, SourceHint>;
  /** Rows that do not fit their table (another width): line and kind, for the candidate table. */
  misfits: { line: number; kind: TableKind }[];
  /** Lines of the sections, for removed facts' sources: heading line by kind. */
  headings: Partial<Record<TableKind, number>>;
  /** The header cells of each kind's first table, as written. */
  headers: Partial<Record<TableKind, string[]>>;
  /** Each section's intro as written (its first line's number and its lines, blank ends dropped); none when empty. */
  intros: Partial<Record<TableKind, SectionIntro>>;
}

/** A section's intro: the lines between its heading and its first table or heading, blank ends dropped. */
export interface SectionIntro { line: number; lines: string[] }

/** The intro of `section` in `lines` (the page's), or undefined when it has none. */
function introOf(lines: readonly string[], section: MdSection): SectionIntro | undefined {
  const out: string[] = [];
  let first = -1;
  for (let n = section.bodyLine - 1; n < lines.length; n++) {
    const l = lines[n];
    if (l.trimStart().startsWith('|') || /^#{1,6} /.test(l)) break;
    if (first === -1 && l.trim() === '') continue;
    if (first === -1) first = n + 1;
    out.push(l);
  }
  while (out.length && out[out.length - 1].trim() === '') out.pop();
  return out.length ? { line: first, lines: out } : undefined;
}

/** The table spec of a metadata.md text. */
export function tableSpecOf(metadata: string, commit: string): TableSpec {
  const { spec } = parseTableSpec(metadata, parseCtx(commit));
  if (!spec) throw new Error('metadata.md gives no table spec');
  return spec;
}

/** Run `fn` with the spec as the parsers' (the table spec and the id patterns), restoring what was there. */
export function withSpec<T>(spec: TableSpec, fn: () => T): T {
  const before = idKeys();
  configureIds(vocab(spec).ids);
  try {
    return withTableSpec(spec, fn);
  } finally {
    configureIds(before);
  }
}

const stripTicks = (s: string) => s.replace(/`/g, '').trim();

function sectionOf(doc: MdDoc, heading: string): MdSection | undefined {
  const depth = heading.startsWith('### ') ? 3 : 2;
  const title = heading.slice(depth + 1);
  return doc.allSections().find(s => s.depth === depth && s.title === title);
}

/**
 * The rows of a status page (or of a krepi milestone page: `milestonePage`, its head table only).
 * Call inside withSpec.
 */
export function readPage(path: string, text: string, commit: string, o: { milestonePage?: boolean; registers?: boolean } = {}): PageRead {
  const doc = parseMd(text);
  const rows: Row[] = [];
  const misfits: PageRead['misfits'] = [];
  const headings: PageRead['headings'] = {};
  const headers: PageRead['headers'] = {};
  const take = (kind: TableKind, tables: ReturnType<typeof typedTables>) => {
    const n = tableSpec()?.names(TABLE_TYPE[kind]).length ?? 0;
    for (const { t, b } of tables) {
      headers[kind] ??= t.headersRaw.map(h => h.trim());
      for (const row of t.rows) {
        if (row.cells.length !== t.headers.length) {
          misfits.push({ line: row.line, kind });
          continue;
        }
        const plain = Array.from({ length: n }, (_, i) => plainAt(b, row, i));
        rows.push({ kind, page: path, line: row.line, id: stripTicks(plain[0] ?? ''), cells: row.cells.map(c => c.trim()), plain });
      }
    }
  };
  if (o.milestonePage) {
    // The head table of a milestone page: the tables before its first `##` section.
    const first = doc.allSections().find(s => s.depth === 2);
    const tables = doc.tables().filter(t => first === undefined || t.line < first.line);
    take('tasks', typedTables(tables, 'T09'));
    return { path, rows, next: [], hints: new Map(), misfits, headings, headers, intros: {} };
  }
  const lines = text.split('\n');
  const intros: PageRead['intros'] = {};
  for (const kind of TABLE_KINDS) {
    const section = sectionOf(doc, TABLE_HEADING[kind]);
    if (!section) continue;
    headings[kind] = section.line;
    const intro = introOf(lines, section);
    if (intro) intros[kind] = intro;
    let tables = doc.tables(section);
    // The open tables stop at their sub-section (已决定, 已处置).
    if (kind === 'open-decisions' || kind === 'open-findings') {
      const sub = section.children[0];
      if (sub) tables = tables.filter(t => t.line < sub.line);
    }
    take(kind, typedTables(tables, TABLE_TYPE[kind]));
  }
  const registers = o.registers !== false;
  const src = { repo: 'casxi-build', path, sha: commit };
  const next = registers ? parseStatusPage(text, src).next : [];
  // The importer reads the page of a project before its switch (old-reading/permit.ts).
  const permit = registers ? new OldReading().permit({ kind: 'page', file: path, project: '' }) : undefined;
  const hints = permit ? findingIntroSources(permit, text, src) : new Map<string, SourceHint>();
  return { path, rows, next, hints, misfits, headings, headers, intros };
}
