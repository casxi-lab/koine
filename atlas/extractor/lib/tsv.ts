// The TSV dialect of koine's data files (docs/governance/metadata.md, section 数据文件; ADR-0078):
// UTF-8 without a byte order mark; lines end with LF and so does the file; line 1 is the header and
// there are no comment or blank lines; fields are separated by tabs and every line has as many as
// the header; an empty value is `-` (a literal `-` is `\-`); inside a field `\\`, `\t`, `\n` and
// `\r` (and `\;` inside a list item) are the only escapes, any other backslash sequence is an error.
// The header is ASCII snake_case without repeats. Used by the gate (extractor/spec-gate.ts) for the
// files the spec gives this dialect: the root TSVs (T40, T41) and the ledger snapshots (T56–T61).

/** One problem of a TSV text, at a 1-based line (0: the file as a whole). */
export interface TsvProblem {
  line: number;
  problem: string;
}

export interface TsvTable {
  header: string[];
  /** Data rows, 1-based line and the raw fields (escapes not resolved). */
  rows: { line: number; fields: string[] }[];
}

/** An escape the dialect does not know in `field`: its text, or undefined. `\\` is consumed as a pair first. */
export function badEscape(field: string): string | undefined {
  for (let i = 0; i < field.length; i++) {
    if (field[i] !== '\\') continue;
    const next = field[i + 1];
    if (next === undefined) return '\\ at the end';
    if (next === '-' && field !== '\\-') return '\\-';
    if (!'\\tnr;-'.includes(next)) return `\\${next}`;
    i++;
  }
  return undefined;
}

/**
 * The rows of a TSV text and the problems of its dialect. `lines`, when given, limits the checks of
 * data rows to those lines (a changed file: only new and changed lines are judged); the header and
 * the file as a whole are always checked.
 */
export function readTsv(text: string, lines?: ReadonlySet<number>): { table: TsvTable; problems: TsvProblem[] } {
  const problems: TsvProblem[] = [];
  if (text.startsWith('﻿')) problems.push({ line: 1, problem: 'the file starts with a byte order mark' });
  if (text.includes('\r')) problems.push({ line: 0, problem: 'a line ends with CR (lines end with LF only)' });
  if (text.length > 0 && !text.endsWith('\n')) problems.push({ line: 0, problem: 'the file does not end with LF' });
  const all = text.replace(/^﻿/, '').split('\n');
  if (all.length > 0 && all[all.length - 1] === '') all.pop();
  const header = (all[0] ?? '').split('\t');
  if (all.length === 0) problems.push({ line: 1, problem: 'the file has no header line' });
  const seen = new Set<string>();
  for (const h of header) {
    if (!/^[a-z][a-z0-9_]*$/.test(h)) problems.push({ line: 1, problem: `header "${h}" is not ASCII snake_case` });
    else if (seen.has(h)) problems.push({ line: 1, problem: `header "${h}" is repeated` });
    seen.add(h);
  }
  const rows: TsvTable['rows'] = [];
  for (let i = 1; i < all.length; i++) {
    const line = i + 1;
    const fields = all[i].split('\t');
    rows.push({ line, fields });
    if (lines && !lines.has(line)) continue;
    if (all[i] === '') {
      problems.push({ line, problem: 'blank line' });
      continue;
    }
    if (fields.length !== header.length) problems.push({ line, problem: `${fields.length} fields, the header has ${header.length}` });
    fields.forEach((f, j) => {
      if (f === '') problems.push({ line, problem: `field ${header[j] ?? j + 1} is empty (an empty value is written -)` });
      const bad = badEscape(f);
      if (bad) problems.push({ line, problem: `field ${header[j] ?? j + 1} has the escape ${bad}, which the dialect does not know` });
    });
  }
  return { table: { header, rows }, problems };
}

/** A field's value with the escapes resolved; undefined for `-` (empty). */
export function tsvValue(field: string): string | undefined {
  if (field === '-') return undefined;
  return field.replace(/\\([\\tnr;-])/g, (_, c: string) => ({ '\\': '\\', t: '\t', n: '\n', r: '\r', ';': ';', '-': '-' })[c]!);
}

/** The items of a list field (`;`-separated, `\;` inside an item). */
export function tsvList(field: string): string[] {
  if (field === '-') return [];
  return field.split(/(?<!\\);/).map(x => tsvValue(x) ?? '');
}
