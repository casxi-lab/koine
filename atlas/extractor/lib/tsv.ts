// The TSV dialect of koine's data files (docs/governance/metadata.md, section 数据文件; ADR-0078):
// UTF-8 without a byte order mark; lines end with LF and so does the file; line 1 is the header and
// there are no comment or blank lines; fields are separated by tabs and every line has as many as
// the header; an empty value is `-` (a value that is exactly `-` is `\-`, also as an item of a list);
// inside a field `\\`, `\t`, `\n` and `\r` (and `\;` inside a list item) are the only escapes, any
// other backslash sequence is an error. A list field's items are separated by `;`, read after the
// `\\` pairs (so `a\\;b` is the two items `a\` and `b`). The header is ASCII snake_case without
// repeats. Used by the gate (extractor/spec-gate.ts) for the files the spec gives this dialect: the
// root TSVs (T40, T41) and the ledger snapshots (T56–T61).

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

/**
 * The raw items of a list field: split at each `;` that is not escaped, the `\\` pairs read first
 * (escapes not resolved). `-` (empty) has none.
 */
export function tsvItems(field: string): string[] {
  if (field === '-') return [];
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < field.length; i++) {
    const c = field[i];
    if (c === '\\' && i + 1 < field.length) {
      cur += c + field[i + 1];
      i++;
    } else if (c === ';') {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

/**
 * An escape the dialect does not know in `field`: its text, or undefined. `\\` is consumed as a pair
 * first. `\-` is an escape only as the whole value: the field, or with `list` (a list column) one
 * whole item.
 */
export function badEscape(field: string, list = false): string | undefined {
  const values = list ? tsvItems(field) : [field];
  for (const value of values) {
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== '\\') continue;
      const next = value[i + 1];
      if (next === undefined) return '\\ at the end';
      if (next === '-' && value !== '\\-') return '\\-';
      if (!'\\tnr;-'.includes(next)) return `\\${next}`;
      i++;
    }
  }
  return undefined;
}

/**
 * The rows of a TSV text and the problems of its dialect. `lines`, when given, limits the checks of
 * data rows to those lines (a changed file: only new and changed lines are judged, a CR at the end of
 * a line too); the header and the file as a whole (a byte order mark, no LF at the end) are always
 * checked. `lists`: the list columns by header name (their escapes are judged item by item).
 */
export function readTsv(text: string, lines?: ReadonlySet<number>, lists: ReadonlySet<string> = new Set()): { table: TsvTable; problems: TsvProblem[] } {
  const problems: TsvProblem[] = [];
  if (text.startsWith('﻿')) problems.push({ line: 1, problem: 'the file starts with a byte order mark' });
  if (text.length > 0 && !text.endsWith('\n')) problems.push({ line: 0, problem: 'the file does not end with LF' });
  const all = text.replace(/^﻿/, '').split('\n');
  if (all.length > 0 && all[all.length - 1] === '') all.pop();
  const cr = (line: number, l: string) => {
    if (l.includes('\r')) problems.push({ line, problem: 'the line has a CR (lines end with LF only)' });
  };
  const header = (all[0] ?? '').split('\t');
  if (all.length === 0) problems.push({ line: 1, problem: 'the file has no header line' });
  else cr(1, all[0]);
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
    cr(line, all[i]);
    if (all[i] === '') {
      problems.push({ line, problem: 'blank line' });
      continue;
    }
    if (fields.length !== header.length) problems.push({ line, problem: `${fields.length} fields, the header has ${header.length}` });
    fields.forEach((f, j) => {
      if (f === '') problems.push({ line, problem: `field ${header[j] ?? j + 1} is empty (an empty value is written -)` });
      const bad = badEscape(f, lists.has(header[j] ?? ''));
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

/** The items of a list field with the escapes resolved (`tsvItems`, then `tsvValue`); `-` has none. */
export function tsvList(field: string): string[] {
  return tsvItems(field).map(x => tsvValue(x) ?? '');
}

/**
 * Whether `path` is a data file of this repository (metadata.md#数据文件): a TSV of a directory of
 * progress/data/, or one of the two root TSVs.
 */
export function isDataFile(path: string): boolean {
  return /^progress\/data\/[^/]+\/[^/]+\.tsv$/.test(path) || path === 'citations-known.tsv' || path === 'extractor-warnings.tsv';
}
