// The shape of the TS reading table of docs/governance/task-scoping.md (ADR-0059), moved from
// scripts/check_readings.py by koine/0.3/A01/T01 batch 1, which deleted the script and its tests (the port map
// progress/data/koine-0.3/a01-t01-port-map.tsv names each function and test and where it went). The table in the
// section `## 读法表` is the one place of the projects' current readings of TS-01–TS-19; only its shape is
// checked, not what the cells say (`reading-table`, error, the checker's messages):
//
// - the page has exactly one `## 读法表` section, and the section exactly one table (a run of lines that start
//   with `|`);
// - the header is the column list of the spec's type T30 (lib/spec.ts): the rule column and a column per project,
//   in this order;
// - a delimiter row with as many cells as the header (GitHub does not render the table otherwise);
// - the rows are exactly the labels of ROWS, in this order: none missing, repeated or unknown; every row has as
//   many cells as the header, and no cell is empty.
//
// Changing the rows of the table changes ROWS and the tests (tests/readings/readings.test.ts) in the same PR;
// changing its columns changes T30 in docs/governance/metadata.md (the rules page says so in the section). Without
// the rules page nothing is checked; without T30 in the spec the header is not checked.
//
// The project columns follow the project key table (koine/0.3/A02/T02 D2): T30's columns after the rule column are the
// founded projects of the key table (lib/projects.ts), in its order, or the spec is in error (`reading-columns`, at
// T30's heading of docs/governance/metadata.md). A project founded by its row of the key table adds its column to T30
// and to the table in the same change. Like `reading-table`, not checked on a head read as history, nor without T30.
//
// `checkReadingTable` and `checkReadings` are pure (the page's text or the documents in, messages or diagnostics
// out); `extractReadings` reads koine at the commit of the run.

import type { Diagnostic } from '../../shared/model.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { foundedProjects } from '../lib/projects.ts';
import { historyRun, SPEC_PAGE, tableSpec, type TableSpec } from '../lib/spec.ts';
import { proseLines } from './front-matter.ts';

export const RULES_PAGE = 'docs/governance/task-scoping.md';
const SECTION = '读法表';
/** The row labels, in order (TS-03 末句 and the items 5, 7 and 8 of TS-07 have rows of their own). */
export const ROWS = [
  'TS-01', 'TS-02', 'TS-03', 'TS-03 末句', 'TS-04', 'TS-05', 'TS-06',
  'TS-07', 'TS-07 第 5 项', 'TS-07 第 7 项', 'TS-07 第 8 项', 'TS-08',
  'TS-09', 'TS-10', 'TS-11', 'TS-12', 'TS-13', 'TS-14', 'TS-15', 'TS-16',
  'TS-17', 'TS-18', 'TS-19',
] as const;

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const SEPARATOR = /^\|(?:\s*:?-{3,}:?\s*\|)+$/;

/** The cells of a table line, split at unescaped pipes and trimmed. */
function cells(line: string): string[] {
  return line.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());
}

/** The header the table has: the column list of T30. */
export function readingHeader(): string[] {
  return tableSpec()?.names('T30') ?? [];
}

/** The problems of the reading table on the rules page `text`, as `path:line: message` (or `path: message`). */
export function checkReadingTable(text: string, header: readonly string[] = readingHeader()): string[] {
  const errors: string[] = [];
  const lines = proseLines(text);
  const starts = lines.flatMap((l, i) => {
    const m = HEADING.exec(l);
    return m && m[1].length === 2 && m[2] === SECTION ? [i] : [];
  });
  if (starts.length === 0) return [`${RULES_PAGE}: missing section ## ${SECTION}`];
  if (starts.length > 1) errors.push(`${RULES_PAGE}:${starts[1] + 1}: more than one section ## ${SECTION}`);
  const body: [number, string][] = [];
  for (let i = starts[0] + 1; i < lines.length; i++) {
    const m = HEADING.exec(lines[i]);
    if (m && m[1].length <= 2) break;
    body.push([i + 1, lines[i]]);
  }
  // The runs of consecutive table lines.
  const runs: [number, string][][] = [];
  let previous: number | undefined;
  for (const [n, line] of body) {
    if (line.startsWith('|')) {
      if (previous === undefined || n !== previous + 1) runs.push([]);
      runs.at(-1)!.push([n, line]);
      previous = n;
    } else previous = undefined;
  }
  if (runs.length === 0) return [...errors, `${RULES_PAGE}: section ## ${SECTION} has no table`];
  if (runs.length > 1) errors.push(`${RULES_PAGE}:${runs[1][0][0]}: section ## ${SECTION} has more than one table`);
  const table = runs[0];
  const [n0, first] = table[0];
  const head = cells(first);
  if (header.length > 0 && (head.length !== header.length || head.some((h, i) => h !== header[i]))) {
    errors.push(`${RULES_PAGE}:${n0}: reading table header must be ${header.join(' | ')}`);
  }
  const width = header.length > 0 ? header.length : head.length;
  if (table.length < 2 || !SEPARATOR.test(table[1][1])) {
    errors.push(`${RULES_PAGE}:${n0}: reading table has no separator row`);
    return errors;
  }
  const separator = cells(table[1][1]);
  if (separator.length !== width) errors.push(`${RULES_PAGE}:${table[1][0]}: separator row has ${separator.length} cells, expected ${width}`);
  const labels: string[] = [];
  const known = ROWS as readonly string[];
  for (const [n, line] of table.slice(2)) {
    const row = cells(line);
    const label = row[0] ?? '';
    if (row.length !== width) errors.push(`${RULES_PAGE}:${n}: row ${label} has ${row.length} cells, expected ${width}`);
    const columns = header.length > 0 ? header : head;
    row.slice(1, columns.length).forEach((cell, i) => {
      if (!cell) errors.push(`${RULES_PAGE}:${n}: row ${label} has an empty cell in column ${columns[i + 1]}`);
    });
    if (!known.includes(label)) errors.push(`${RULES_PAGE}:${n}: unknown row label ${label}`);
    else if (labels.includes(label)) errors.push(`${RULES_PAGE}:${n}: duplicate row ${label}`);
    labels.push(label);
  }
  for (const label of ROWS) if (!labels.includes(label)) errors.push(`${RULES_PAGE}: reading table is missing row ${label}`);
  const seen = [...new Set(labels)].filter(l => known.includes(l));
  if (seen.join('\n') !== known.filter(l => seen.includes(l)).join('\n')) {
    errors.push(`${RULES_PAGE}: reading table rows out of order; expected ${ROWS.join(', ')}`);
  }
  return errors;
}

/** The diagnostics of the messages of `checkReadingTable` (`reading-table`, error, at the line a message names). */
export function readingDiagnostics(text: string, ctx: ParseCtx, header?: readonly string[]): Diagnostic[] {
  return checkReadingTable(text, header).map(message => {
    const line = /^[^:]+:(\d+): /.exec(message)?.[1];
    return diag('error', 'reading-table', message, ctx.src(RULES_PAGE, line === undefined ? undefined : Number(line)));
  });
}

/** The check on the documents (path → text): nothing without the rules page. */
export function checkReadings(files: ReadonlyMap<string, string>, ctx: ParseCtx): Diagnostic[] {
  const text = files.get(RULES_PAGE);
  return text === undefined ? [] : readingDiagnostics(text, ctx);
}

/**
 * T30's project columns (its columns after the rule column) against the founded projects of the project key table, in
 * its order: the message when they differ, else undefined (also without T30).
 */
export function readingColumnsProblem(spec: TableSpec | undefined = tableSpec()): string | undefined {
  const header = spec?.names('T30') ?? [];
  if (header.length === 0) return undefined;
  const columns = header.slice(1), founded = foundedProjects(spec);
  if (columns.length === founded.length && columns.every((c, i) => c === founded[i])) return undefined;
  return `${SPEC_PAGE}: the project columns of T30 (${columns.join(', ') || 'none'}) must be the founded projects of the project key table, in its order (${founded.join(', ') || 'none'})`;
}

/** The diagnostic of readingColumnsProblem (`reading-columns`, error, at T30's heading), or none. */
export function readingColumnsDiagnostics(ctx: ParseCtx, spec: TableSpec | undefined = tableSpec()): Diagnostic[] {
  const message = readingColumnsProblem(spec);
  return message === undefined ? [] : [diag('error', 'reading-columns', message, ctx.src(SPEC_PAGE, spec?.type('T30')?.line))];
}

/** The checks on koine at the commit of the run (not on a head read as history): the table, and T30's columns. */
export async function extractReadings(ctx: ExtractCtx): Promise<Part> {
  const part = emptyPart();
  if (historyRun()) return part;
  const text = await ctx.snap.readText(RULES_PAGE);
  part.diagnostics.push(...checkReadings(new Map(text === undefined ? [] : [[RULES_PAGE, text]]), ctx), ...readingColumnsDiagnostics(ctx));
  return part;
}
