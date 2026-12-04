// The warning register of the CI entry (ci/warnings.ts), on the samples in tests/fixtures/ci/: a
// copy of koine's extractor-warnings.tsv; the warning diagnostics of a bundle the entry wrote (its
// work directory written as the runner's) with three of its info diagnostics, the same with one
// more warning in the extractor's doc-frozen-basis format, and the same without the search-budget
// warning; the findings of a status page of that bundle, and of the same page before the
// register's findings were added to it; two registers that cannot be read.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  compareWarnings, comparisonLines, definedFindings, isDay, keyText, matches, parseRegister as parseWith, REGISTER, REGISTER_TYPE,
  warningKey, type RegisterRow,
} from '../../ci/warnings.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import type { Diagnostic, Entity } from '../../shared/model.ts';

const FIXTURES = new URL('../fixtures/ci/', import.meta.url);
/** The register's columns, as the table spec gives them (T41, docs/governance/metadata.md#表类型). */
const REGISTER_COLUMNS = tableSpec()!.names(REGISTER_TYPE);
const parseRegister = (text: string) => parseWith(text, REGISTER_COLUMNS);
const text = (name: string) => readFileSync(new URL(name, FIXTURES), 'utf8');
const json = <T>(name: string) => JSON.parse(text(name)) as T;
/** The work directory of the CI job, as in the samples' messages. */
const RUNNER = '/home/runner/work/_temp/atlas-ci';

const register = parseRegister(text('extractor-warnings.tsv'));
const rows = register.rows;
const diagnostics = json<Diagnostic[]>('diagnostics.json');
const findings = definedFindings(json<Entity[]>('findings.json'));

describe('the register', () => {
  it('reads the five columns of each row, with its line', () => {
    expect(REGISTER).toBe('extractor-warnings.tsv');
    expect(REGISTER_COLUMNS).toEqual(['code', 'source', 'message', 'finding', 'date']);
    // Without the spec's five columns the register cannot be read.
    expect(parseWith('code\tsource\tmessage\tfinding\tdate\n', []).problems).toEqual(['the table spec gives no header of five columns for the register (T41)']);
    expect(register.problems).toEqual([]);
    expect(rows.map(r => r.line)).toEqual([2, 3, 4, 5, 6, 7]);
    const lines = text('extractor-warnings.tsv').trimEnd().split('\n').slice(1);
    expect(rows.map(r => [r.code, r.source, r.message, r.finding, r.date].join('\t'))).toEqual(lines);
    expect(rows.every(r => r.source === '-')).toBe(true);
  });

  it('reads a register without rows, and one without a final newline', () => {
    expect(parseRegister('code\tsource\tmessage\tfinding\tdate\n')).toEqual({ rows: [], problems: [] });
    expect(parseRegister(text('extractor-warnings.tsv').trimEnd()).rows).toEqual(rows);
  });

  it('cannot be read with another header, or when empty', () => {
    const other = parseRegister(text('register-other-header.tsv'));
    expect(other.rows).toEqual([]);
    expect(other.problems).toEqual(['line 1 is "code\\tsource\\tmessage\\tfinding", not the header code, source, message, finding, date separated by tabs']);
    expect(parseRegister('').problems).toEqual(['line 1 is "", not the header code, source, message, finding, date separated by tabs']);
  });

  it('cannot be read with a row of another width or a date that is not a day, each listed', () => {
    const bad = parseRegister(text('register-bad-rows.tsv'));
    expect(bad.rows).toEqual([]);
    expect(bad.problems).toEqual([
      'line 3 has 4 field(s), not 5',
      'line 5: date "2026-11-31" is not a day written YYYY-MM-DD',
      'line 7: date "25.11.2026" is not a day written YYYY-MM-DD',
    ]);
    // A field too many, a blank line and a carriage return are rows of the wrong width or dates that are not days.
    const lines = text('extractor-warnings.tsv').split('\n');
    expect(parseRegister([lines[0], `${lines[1]}\tmore`].join('\n')).problems).toEqual(['line 2 has 6 field(s), not 5']);
    expect(parseRegister([lines[0], lines[1], '', lines[2]].join('\n')).problems).toEqual(['line 3 has 1 field(s), not 5']);
    expect(parseRegister(lines.join('\r\n')).problems).toEqual(['line 1 is "code\\tsource\\tmessage\\tfinding\\tdate\\r", not the header code, source, message, finding, date separated by tabs']);
  });

  it('takes calendar days only', () => {
    for (const day of ['2026-11-25', '2024-02-29', '2026-12-31']) expect(isDay(day), day).toBe(true);
    for (const day of ['2026-11-31', '2025-02-29', '2026-13-01', '2026-00-10', '2026-11-5', '2026/11/25', '-', ' 2026-11-25']) expect(isDay(day), day).toBe(false);
  });
});

describe('the identity of a warning', () => {
  it('is its code, its source without the line, and its message with <work> and then # for each run of digits', () => {
    const extra = json<Diagnostic[]>('diagnostics-new-warning.json').find(d => d.code === 'doc-frozen-basis')!;
    expect(warningKey(extra, RUNNER)).toEqual({
      code: 'doc-frozen-basis',
      source: 'casxi-build:progress/projects/koine-0.2.md',
      message: 'progress/projects/koine-#.#.md:#: links to plans/archive/system.md (frozen) without a pinned commit; pin it (koine@<commit>:<path>) or say on the line that it points to history',
    });
    const keys = diagnostics.filter(d => d.level === 'warning').map(d => warningKey(d, RUNNER));
    expect(keys.map(keyText)).toEqual(rows.map(keyText));
  });

  it('writes the work directory first, so that its digits do not count', () => {
    const work = '/scratch/2026-11-25/run 7/atlas-ci';
    const moved = diagnostics.map(d => ({ ...d, message: d.message.split(RUNNER).join(work) }));
    expect(moved.filter(d => d.level === 'warning').map(d => keyText(warningKey(d, work)))).toEqual(rows.map(keyText));
    // In the other order the directory's digits would be # first and <work> never found.
    const wrong = moved[0].message.replace(/[0-9]+/g, '#').split(work).join('<work>');
    expect(wrong).not.toBe(rows[0].message);
    // Another work directory is not <work>.
    expect(moved.filter(d => d.level === 'warning').map(d => warningKey(d, RUNNER).message)).not.toEqual(rows.map(r => r.message));
  });
});

describe('the findings a bundle defines', () => {
  it('are the numbers of its findings that are on a status page', () => {
    const entities = json<Entity[]>('findings.json');
    expect([...findings]).toEqual(entities.map(e => (e as { number: string }).number));
    expect(rows.every(r => findings.has(r.finding))).toBe(true);
    // A finding row deleted from its page is in the bundle, but no longer defined.
    const deleted = entities.map(e => ({ ...e, present: false })) as Entity[];
    expect(definedFindings(deleted).size).toBe(0);
    expect(definedFindings([...deleted, entities[0]])).toEqual(new Set([(entities[0] as { number: string }).number]));
    // A row moved to the sub-table of disposed rows is still on its page; an owner decision is no finding.
    const disposed = { ...entities[0], state: 'resolved', resolvedTable: true } as Entity;
    expect(definedFindings([disposed])).toEqual(new Set([(entities[0] as { number: string }).number]));
    const decision = { ...entities[0], kind: 'owner-decision', state: 'decided' } as unknown as Entity;
    expect(definedFindings([decision]).size).toBe(0);
    // Every stage status page counts, another project's and another stage's as well.
    const elsewhere = { ...entities[0], project: 'krepi', version: 'krepi@0.1' } as Entity;
    expect(definedFindings([elsewhere])).toEqual(new Set([(entities[0] as { number: string }).number]));
  });
});

describe('comparing the warnings with the register', () => {
  it('matches when each warning pairs with one row; info diagnostics are not compared', () => {
    expect(diagnostics.some(d => d.level === 'info')).toBe(true);
    const c = compareWarnings(rows, diagnostics, findings, RUNNER);
    expect(c).toEqual({ rows: 6, warnings: 6, unregistered: [], stale: [], undefinedFinding: [] });
    expect(matches(c)).toBe(true);
    expect(comparisonLines(c, 'abc1234')).toEqual([
      'ci-extract: extractor-warnings.tsv at abc1234: 6 row(s); warning diagnostics: 6',
      'ci-extract: unregistered warnings: 0',
      'ci-extract: stale rows: 0',
      'ci-extract: rows with an undefined finding: 0',
      'ci-extract: the warnings match extractor-warnings.tsv',
    ]);
  });

  it('fails on a warning no row pairs with, listed with its identity', () => {
    const c = compareWarnings(rows, json<Diagnostic[]>('diagnostics-new-warning.json'), findings, RUNNER);
    expect(c.warnings).toBe(7);
    expect(c.unregistered.map(keyText)).toEqual([
      'doc-frozen-basis\tcasxi-build:progress/projects/koine-0.2.md\tprogress/projects/koine-#.#.md:#: links to plans/archive/system.md (frozen) without a pinned commit; pin it (koine@<commit>:<path>) or say on the line that it points to history',
    ]);
    expect(c.stale).toEqual([]);
    expect(c.undefinedFinding).toEqual([]);
    expect(matches(c)).toBe(false);
    const lines = comparisonLines(c, 'abc1234');
    expect(lines.slice(1, 3)).toEqual(['ci-extract: unregistered warnings: 1', `unregistered: ${keyText(c.unregistered[0])}`]);
    expect(lines.at(-1)).toMatch(/^ci-extract: the warnings do not match extractor-warnings\.tsv; /);
  });

  it('fails on a row no warning pairs with (stale), listed with its line', () => {
    const c = compareWarnings(rows, json<Diagnostic[]>('diagnostics-budget-fixed.json'), findings, RUNNER);
    expect(c.warnings).toBe(5);
    expect(c.unregistered).toEqual([]);
    expect(c.stale).toEqual([rows[5]]);
    expect(matches(c)).toBe(false);
    expect(comparisonLines(c, 'abc1234').slice(2, 4)).toEqual(['ci-extract: stale rows: 1', `stale: extractor-warnings.tsv:7: ${keyText(rows[5])}`]);
  });

  it('pairs one row with one warning: a second warning of an identity needs a second row', () => {
    const twice = [...diagnostics, diagnostics[0]];
    expect(compareWarnings(rows, twice, findings, RUNNER).unregistered).toEqual([warningKey(diagnostics[0], RUNNER)]);
    const doubled: RegisterRow[] = [...rows, { ...rows[0], line: 8 }];
    expect(compareWarnings(doubled, diagnostics, findings, RUNNER).stale).toEqual([doubled[6]]);
    expect(matches(compareWarnings(doubled, twice, findings, RUNNER))).toBe(true);
  });

  it('fails on a row whose finding the bundle does not define, listed with its line', () => {
    const before = definedFindings(json<Entity[]>('findings-before-registration.json'));
    expect(before.size).toBeGreaterThan(0);
    const c = compareWarnings(rows, diagnostics, before, RUNNER);
    expect(c.unregistered).toEqual([]);
    expect(c.stale).toEqual([]);
    expect(c.undefinedFinding).toEqual(rows);
    expect(matches(c)).toBe(false);
    const lines = comparisonLines(c, 'abc1234');
    expect(lines.slice(3, 10)).toEqual([
      'ci-extract: rows with an undefined finding: 6',
      ...rows.map(r => `undefined finding: extractor-warnings.tsv:${r.line}: ${r.finding} is not a finding on a status page`),
    ]);
  });

  it('lists every kind of failure in one comparison', () => {
    const before = definedFindings(json<Entity[]>('findings-before-registration.json'));
    const c = compareWarnings(rows.slice(0, 5), json<Diagnostic[]>('diagnostics-new-warning.json'), before, RUNNER);
    expect([c.unregistered.length, c.stale.length, c.undefinedFinding.length]).toEqual([2, 0, 5]);
    expect(c.unregistered.map(k => k.code)).toEqual(['search-budget', 'doc-frozen-basis']);
  });
});
