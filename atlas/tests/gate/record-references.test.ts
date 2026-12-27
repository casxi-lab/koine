// The keys `answers` and `commands` of a record (ADR-0122; koine/0.4/A02/T00): the frozen list of what is taken and
// what is refused, progress/data/koine-0.4/g00-t00-reference-cases.tsv, read row by row through the gate on records
// (extractor/record-gate.ts). The rows whose `ledger` is 不查 are decided by the shape alone and are judged here to
// the letter; of the others the gate takes what has the shape, and CI's step 台账引用 judges them against the ledger
// (koine/0.4/A02/T00 batch 3). `record new` takes the same list (tests/ledger/record.test.ts).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { recordProblems } from '../../extractor/record-gate.ts';
import { rulesFromTexts } from '../../extractor/spec-gate.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const read = (p: string) => readFileSync(`${ROOT}${p}`, 'utf8');
const CASES = read('progress/data/koine-0.4/g00-t00-reference-cases.tsv').trimEnd().split('\n').map(l => l.split('\t'));
const rules = rulesFromTexts({ spec: read('docs/governance/metadata.md'), documents: read('docs/governance/documents.md'), readme: read('progress/README.md') }, [] as Entity[], parseCtx('0'.repeat(40)))!;

/** The record a row's `record` names: its path and the lines of its head. */
function record(text: string): { path: string; head: string[] } {
  const of = (dir: string, ...head: string[]) => ({ path: `progress/history/${dir}/2027-01-16-x-plan-change.md`, head: ['kind: plan-change', 'date: 2027-01-16', ...head] });
  if (text === 'maintenance 目录的维护记录') return of('maintenance');
  const project = /^(?:没有 task 的 )?([a-z]+) 的?(?:记录|计划变更)$/.exec(text);
  if (project) return of(project[1], `tasks: [${project[1]}/0.4/A02/T00]`);
  const task = /^task 是 ([a-z]+)(\/\S+)$/.exec(text);
  if (task) return of(task[1], `task: ${task[1]}${task[2]}`, `tasks: [${task[1]}${task[2]}]`);
  throw new Error(`no reading of the record ${text}`);
}

const judge = (path: string, head: string[]) => recordProblems({ path, text: ['---', ...head, '---', '', '# x', ''].join('\n'), read: async () => undefined }, '2026-12-08', rules);

describe('the frozen list of references (33 rows)', () => {
  const [header, ...rows] = CASES;
  it('is the list of 33: 18 rows by the shape alone', () => {
    expect(header).toEqual(['no', 'key', 'record', 'value', 'ledger', 'expected', 'reason']);
    expect([rows.length, rows.filter(r => r[4] === '不查').length, rows.filter(r => r[5] === '接受').length]).toEqual([33, 18, 12]);
  });

  for (const [no, key, rec, value, ledger, expected, reason] of rows) {
    const here = ledger === '不查' || no === '32'; // Row 32 is a maintenance record's `commands`: refused by its path.
    it(`case 49: row ${no}, ${key}: ${value} in ${rec}: ${here ? `${expected} (${reason})` : 'has the shape, the rest is the ledger\'s'}`, async () => {
      const { path, head } = record(rec);
      const problems = await judge(path, [...head, `${key}: [${value === '-' ? '' : value.replaceAll(';', ', ')}]`]);
      expect(problems.map(p => [p.code, p.message.split(':')[0]])).toEqual(here && expected === '拒绝' ? [['spec-record-value', key]] : []);
    });
  }
});

describe('what the list does not name', () => {
  const answers = async (value: string) => (await judge('progress/history/koine/2027-01-16-x-plan-change.md', ['kind: plan-change', 'date: 2027-01-16', 'tasks: [koine/0.4/A02/T00]', `answers: ${value}`])).map(p => p.message);
  it('says what is wrong with a value', async () => {
    expect(await answers('krepi-544')).toEqual(['answers: must be a non-empty list']);
    expect(await answers('[544]')).toEqual(['answers: 544 is not an answer number (a project key, - and that project\'s sequence)']);
    expect(await answers('[koine-20270229T0830Z]')).toEqual(['answers: koine-20270229T0830Z names a moment that does not exist']);
    expect(await answers('[koine-20270115T2460Z]')).toEqual(['answers: koine-20270115T2460Z names a moment that does not exist']);
    expect(await answers('[krepi-20270115T0830Z]')).toEqual(['answers: krepi-20270115T0830Z is not an answer number of krepi']);
  });
  it('a project founded later writes moments, as every project the counting three aside', async () => {
    expect(await answers('[kyklo-20270115T0830Z, ktema-20270115T083012Z]')).toEqual([]);
    expect(await answers('[kyklo-12]')).toEqual(['answers: kyklo-12 is not an answer number of kyklo']);
  });
});
