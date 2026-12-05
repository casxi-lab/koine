// The warning register of the CI entry (ci/main.ts): koine's `extractor-warnings.tsv`, read at the
// commit the entry reads, and its comparison with the warning diagnostics of the bundle.
//
// The register is a TSV file at the top level of koine: UTF-8, tab-separated, a header line, no
// comment or blank lines, `-` for an empty value. Its columns are `code`, `source`, `message`,
// `finding` and `date`, one row per warning, so a warning that occurs twice has two rows. A
// warning is identified by its code, its source and its message, written as in a row:
//
// - `code`: the diagnostic code;
// - `source`: `<repository>:<path>` of the diagnostic's source, without the line, or `-` when it
//   has none (the repository keys are the extractor's, so koine is `casxi-build`);
// - `message`: the message with the entry's work directory written as `<work>`, then every run
//   of ASCII digits written as `#`, in that order, so that the digits of a work directory do not
//   matter and a local run identifies a warning as the CI job does.
//
// `finding` is the finding a row is registered under, and must be the number of a finding of the
// bundle that is still on a stage status page (in its findings register or the register's
// sub-table of disposed rows). `date` is the day the row was added, `YYYY-MM-DD`.
//
// The comparison pairs each warning with one row of the same identity; info and error
// diagnostics are not compared. It fails, each listed, on a warning that no row pairs with
// (unregistered), on a row that no warning pairs with (stale) and on a row whose finding the
// bundle does not define. A register that cannot be read (not at the commit, another header, a
// row with another number of columns or a date that is not one) fails before any comparison.

import type { Diagnostic, Entity } from '../shared/model.ts';

/** Path of the register in koine, from its top level. */
export const REGISTER = 'extractor-warnings.tsv';

/** The table type of the register in the table spec (docs/governance/metadata.md#表类型): its columns
 *  are, by position, the code, the source, the message, the finding and the date. */
export const REGISTER_TYPE = 'T41';

/** How a warning is identified: the first three columns of a row. */
export interface WarningKey {
  code: string;
  source: string;
  message: string;
}

/** One row of the register, with its line in the file (the header is line 1). */
export interface RegisterRow extends WarningKey {
  line: number;
  finding: string;
  date: string;
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whether `value` is a calendar day written `YYYY-MM-DD`. */
export function isDay(value: string): boolean {
  const m = DAY.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/**
 * The rows of the register `text`, or why it cannot be read: a header other than `columns` (the
 * register's columns as the table spec gives them, REGISTER_TYPE), a row with another number of
 * fields, or a date that is not a day. Every problem is listed; rows are returned only when there
 * is none. Without the five columns (a spec that lacks the type) the register cannot be read.
 */
export function parseRegister(text: string, columns: readonly string[]): { rows: RegisterRow[]; problems: string[] } {
  if (columns.length !== 5) {
    return { rows: [], problems: [`the table spec gives no header of five columns for the register (${REGISTER_TYPE})`] };
  }
  const lines = text.split('\n');
  if (lines.at(-1) === '') lines.pop();
  const header = lines[0] ?? '';
  if (header !== columns.join('\t')) {
    return { rows: [], problems: [`line 1 is ${JSON.stringify(header)}, not the header ${columns.join(', ')} separated by tabs`] };
  }
  const rows: RegisterRow[] = [];
  const problems: string[] = [];
  lines.slice(1).forEach((raw, i) => {
    const line = i + 2;
    const fields = raw.split('\t');
    if (fields.length !== columns.length) {
      problems.push(`line ${line} has ${fields.length} field(s), not ${columns.length}`);
      return;
    }
    const [code, source, message, finding, date] = fields;
    if (!isDay(date)) {
      problems.push(`line ${line}: date ${JSON.stringify(date)} is not a day written YYYY-MM-DD`);
      return;
    }
    rows.push({ line, code, source, message, finding, date });
  });
  return problems.length > 0 ? { rows: [], problems } : { rows, problems };
}

/** The identity of warning `d` of a run whose work directory is `work` (see the module comment). */
export function warningKey(d: Diagnostic, work: string): WarningKey {
  return {
    code: d.code,
    source: d.src ? `${d.src.repo}:${d.src.path}` : '-',
    message: d.message.split(work).join('<work>').replace(/[0-9]+/g, '#'),
  };
}

/** A warning's identity as the first three fields of a register row. */
export const keyText = (k: WarningKey) => `${k.code}\t${k.source}\t${k.message}`;

/** The findings a bundle defines: the numbers of its findings that are on a status page at the commit read. */
export function definedFindings(entities: readonly Entity[]): Set<string> {
  const out = new Set<string>();
  for (const e of entities) if (e.kind === 'finding' && e.present) out.add(e.number);
  return out;
}

/** The result of comparing the warnings of a bundle with the register. */
export interface Comparison {
  /** Rows of the register. */
  rows: number;
  /** Warning diagnostics of the bundle. */
  warnings: number;
  /** Warnings that no row pairs with, in the bundle's order. */
  unregistered: WarningKey[];
  /** Rows that no warning pairs with, in the register's order. */
  stale: RegisterRow[];
  /** Rows whose finding the bundle does not define, in the register's order. */
  undefinedFinding: RegisterRow[];
}

/**
 * Pair each warning diagnostic of `diagnostics` (other levels are skipped) with the first unpaired
 * row of `rows` that has its identity; `findings` are the finding numbers the bundle defines and
 * `work` the run's work directory.
 */
export function compareWarnings(rows: readonly RegisterRow[], diagnostics: readonly Diagnostic[], findings: ReadonlySet<string>, work: string): Comparison {
  const open = new Map<string, RegisterRow[]>();
  for (const r of rows) {
    const k = keyText(r);
    open.set(k, [...(open.get(k) ?? []), r]);
  }
  const warnings = diagnostics.filter(d => d.level === 'warning');
  const unregistered: WarningKey[] = [];
  for (const d of warnings) {
    const key = warningKey(d, work);
    const left = open.get(keyText(key));
    if (left && left.length > 0) left.shift();
    else unregistered.push(key);
  }
  const unpaired = new Set([...open.values()].flat());
  return {
    rows: rows.length,
    warnings: warnings.length,
    unregistered,
    stale: rows.filter(r => unpaired.has(r)),
    undefinedFinding: rows.filter(r => !findings.has(r.finding)),
  };
}

/** Whether the comparison passes: nothing unregistered, stale or undefined. */
export const matches = (c: Comparison) => c.unregistered.length === 0 && c.stale.length === 0 && c.undefinedFinding.length === 0;

/**
 * The log lines of comparison `c` with the register at `rev`: the counts, each unregistered
 * warning (its identity, tab-separated as in a row), each stale row and each row with an
 * undefined finding (with its line), and the result.
 */
export function comparisonLines(c: Comparison, rev: string): string[] {
  const out = [`ci-extract: ${REGISTER} at ${rev}: ${c.rows} row(s); warning diagnostics: ${c.warnings}`];
  out.push(`ci-extract: unregistered warnings: ${c.unregistered.length}`);
  for (const k of c.unregistered) out.push(`unregistered: ${keyText(k)}`);
  out.push(`ci-extract: stale rows: ${c.stale.length}`);
  for (const r of c.stale) out.push(`stale: ${REGISTER}:${r.line}: ${keyText(r)}`);
  out.push(`ci-extract: rows with an undefined finding: ${c.undefinedFinding.length}`);
  for (const r of c.undefinedFinding) out.push(`undefined finding: ${REGISTER}:${r.line}: ${r.finding} is not a finding on a status page`);
  out.push(matches(c)
    ? `ci-extract: the warnings match ${REGISTER}`
    : `ci-extract: the warnings do not match ${REGISTER}; how to register a warning or delete a row: the repository's CONTRIBUTING.md`);
  return out;
}
