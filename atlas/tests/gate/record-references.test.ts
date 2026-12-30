// The keys `answers` and `commands` of a record (ADR-0122; koine/0.4/A02/T00): the frozen list of what is taken and
// what is refused, progress/data/koine-0.4/g00-t00-reference-cases.tsv, read row by row through the gate on records
// (extractor/record-gate.ts) and CI's step 台账引用 (ci/ledger-refs.ts `citedProblems`) together, as a pull request is: the
// gate judges the shape, the step what has it against the ledger the row describes. How the step reads a change is
// tests/ci/ledger-refs.test.ts. `record new` takes the same shapes (tests/ledger/record.test.ts).

import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { citedProblems, type LedgerView } from '../../ci/ledger-refs.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { parseKeyDirectory, publicPem } from '../../ledger/export/keys.ts';
import { commandFor, writerEvent } from '../../ledger/fixtures.ts';
import { readHead } from '../../ledger/reconcile/records.ts';
import { replayExport } from '../../ledger/spec-json.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Entity } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { recordProblems } from '../../extractor/record-gate.ts';
import { rulesFromTexts } from '../../extractor/spec-gate.ts';
import { spec } from '../ledger/agent-fixture.ts';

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

const textOf = (head: string[]) => ['---', ...head, '---', '', '# x', ''].join('\n');
const judge = (path: string, head: string[]) => recordProblems({ path, text: textOf(head), read: async () => undefined }, '2026-12-08', rules);

const agent = generateKeyPairSync('ed25519'), other = generateKeyPairSync('ed25519');
const keys = parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\t-\n'], ['test.pem', publicPem(agent.publicKey)]]));
/** The ledger of these events, each signed. */
function ledger(events: Record<string, unknown>[], key = agent.privateKey): LedgerView {
  const stored = events.map((e, i) => ({ seq: i + 1, ...e, sig: signEvent(key, e) }) as unknown as LedgerEvent);
  return { projection: replayExport(spec, stored), events: new Map(stored.map(e => [e.seq, e])), keys, head: { seq: stored.length } };
}
const BASIS = { seq: 1, commit: 'c'.repeat(40) }, SHA = 'e'.repeat(64);
/** The event of a command under the number a row gives it. */
const owner = (number: string, project: string, command: unknown) => writerEvent('owner.command', number, { command, digest: SHA, key: 'k1' }, { id: number, project, source: 'signed', mode: 'ledger' });
const advance = (number: string, task: string) => owner(number, task.split('/')[0], commandFor('advance', { task }, { action: 'close', basis: BASIS }, SHA));
const answered = (number: string, id = 'cmd-20270115T083012Z-1a2b3c4d') => writerEvent('decision.answer', 'OD-D236', {
  answer: '好', answered_by: '负责人', number, command: commandFor('answer', { decision: 'OD-D236' }, { chosen: ['好'] }, SHA), digest: SHA, key: 'k1',
}, { id, source: 'signed', mode: 'ledger' });

/** The ledger a row's `ledger` describes. What the verifier refused was never written. */
function ledgerOf(text: string, key: string, value: string): LedgerView {
  const number = value.split(';').at(-1)!;
  if (['不查', '没有', '被验签器拒绝'].includes(text)) return ledger([]);
  if (key === 'answers') return ledger([answered(number)]);
  const T = 'koine/0.4/A02/T00';
  if (text === '已撤销') return ledger([advance(number, T), owner('cmd-20270115T083100Z-00000000', 'koine', commandFor('withdraw', { command: number }, {}, SHA))]);
  const about = /^有验过签的一条，(?:对象是 (\S+)|对象属于 ([a-z]+)|种类是(签名的回答|“先停一下”))$/.exec(text);
  if (!about) throw new Error(`no reading of the ledger ${text}`);
  const [, task, project, kind] = about;
  if (kind === '签名的回答') return ledger([answered('koine-20270115T083012Z', number)]);
  if (kind) return ledger([owner(number, 'koine', { ...commandFor('advance', { task: T }, {}, SHA), kind: 'pause' })]);
  return ledger([advance(number, task ?? `${project}/0.4/A02/T00`)]);
}
const cited = (path: string, head: string[], view: LedgerView, was?: string[]) => citedProblems(path, readHead(textOf(head)), was && readHead(textOf(was)), spec, view).map(p => p.message);

describe('the frozen list of references (33 rows)', () => {
  const [header, ...rows] = CASES;
  it('is the list of 33: 18 rows by the shape alone', () => {
    expect(header).toEqual(['no', 'key', 'record', 'value', 'ledger', 'expected', 'reason']);
    expect([rows.length, rows.filter(r => r[4] === '不查').length, rows.filter(r => r[5] === '接受').length]).toEqual([33, 18, 12]);
  });

  for (const [no, key, rec, value, held, expected, reason] of rows) {
    const byGate = held === '不查' || no === '32'; // Row 32 is a maintenance record's `commands`: refused by its path.
    it(`case 49: row ${no}, ${key}: ${value} in ${rec}, the ledger: ${held}: ${expected} (${reason})`, async () => {
      const { path, head } = record(rec);
      const all = [...head, `${key}: [${value === '-' ? '' : value.replaceAll(';', ', ')}]`];
      const [gate, step] = [await judge(path, all), cited(path, all, ledgerOf(held, key, value))];
      expect(gate.map(p => [p.code, p.message.split(':')[0]])).toEqual(byGate && expected === '拒绝' ? [['spec-record-value', key]] : []);
      if (!byGate || expected === '接受') expect(step).toHaveLength(expected === '拒绝' ? 1 : 0);
    });
  }
});

describe('what a record cites, against the ledger (ci/ledger-refs.ts)', () => {
  const T = 'koine/0.4/A02/T00', N = 'cmd-20270115T083012Z-1a2b3c4d', M = 'cmd-20270116T083012Z-2a2b3c4d', path = 'progress/history/koine/2027-01-16-x-plan-change.md';
  const head = (...commands: string[]) => [`task: ${T}`, `commands: [${commands.join(', ')}]`];

  it('says what is wrong with each', () => {
    const says = (view: LedgerView, h = head(N)) => cited(path, h, view)[0];
    expect(says(ledger([]))).toBe(`${N} is no command of the ledger; the export read is at seq 0: when the number was leased or registered after it, run the job again once the export has caught up`);
    expect(says(ledgerOf('已撤销', 'commands', N))).toBe(`${N} was withdrawn (seq 2)`);
    expect(says(ledgerOf('有验过签的一条，种类是签名的回答', 'commands', N))).toBe(`${N} is a signed answer (seq 1): its answer number goes into \`answers\``);
    expect(says(ledger([advance(N, 'koine/0.4/A02/T01')]))).toBe(`${N} is of koine/0.4/A02/T01 (seq 1), the record of ${T}`);
    expect(says(ledger([advance(N, 'krepi/0.4/A02/T00')]), [`commands: [${N}]`])).toBe(`${N} is of krepi (seq 1), the record in koine's directory`);
    expect(says(ledger([]), ['answers: [kyto-20270115T083012Z]'])).toContain('kyto-20270115T083012Z: an answer of kyto with a moment is a signed one, and the ledger holds none of this number');
  });
  it('an advance whose passkey was revoked is void; one a batch was opened with may be cited; a withdrawal is no advance', () => {
    const voided = writerEvent('owner.command', N, { digest: SHA, key: 'k1', void: 'key-revoked' }, { id: `${N}-void`, source: 'signed', mode: 'ledger' });
    expect(cited(path, head(N), ledger([advance(N, T), voided]))).toEqual([`${N} is void: its passkey was revoked before it was carried out (seq 2)`]);
    const used = writerEvent('batch.open', T, { batch: 1, criteria: ['D1'], command: N }, { mode: 'ledger' });
    expect(cited(path, head(N), ledger([advance(N, T), used]))).toEqual([]);
    expect(cited(path, head(M), ledger([advance(N, T), owner(M, 'koine', commandFor('withdraw', { command: N }, {}, SHA))]))).toEqual([`${M} is no advance or dispatch (withdraw, seq 2): \`commands\` lists no other kind`]);
  });
  it('koine/0.4/A02/T01 case 41: a dispatch is cited as an advance is, by the start record of its task, and not once it was taken back or is void', () => {
    const dispatch = owner(N, 'koine', { ...commandFor('dispatch', { task: T }, { workspace: 'shared' }, SHA), account: 1 });
    const after = (...more: Record<string, unknown>[]) => cited(path, head(N), ledger([dispatch, ...more]));
    expect(after()).toEqual([]);
    expect(after(owner(M, 'koine', commandFor('withdraw', { command: N }, {}, SHA)))).toEqual([`${N} was withdrawn (seq 2)`]);
    expect(after(writerEvent('owner.command', N, { digest: SHA, key: 'k1', void: 'key-revoked' }, { id: `${N}-void`, source: 'signed', mode: 'ledger' }))).toEqual([`${N} is void: its passkey was revoked before it was carried out (seq 2)`]);
    expect(cited(path, ['task: koine/0.4/A02/T01', `commands: [${N}]`], ledger([dispatch]))).toEqual([`${N} is of ${T} (seq 1), the record of koine/0.4/A02/T01`]);
  });
  it('a command of a stage is of no task: only a record without one cites it', () => {
    const gate = ledger([owner(N, 'koine', commandFor('advance', { stage: 'koine/0.4' }, { action: 'gate', basis: BASIS }, SHA))]);
    expect([cited(path, head(N), gate), cited(path, [`commands: [${N}]`], gate)]).toEqual([[`${N} is of koine/0.4 (seq 1), the record of ${T}`], []]);
  });
  it('an event that the agent did not sign counts for nothing, a signed answer\'s neither', () => {
    const forged = ledger([advance(N, T), answered('koine-20270115T083012Z', M)], other.privateKey);
    expect(cited(path, [...head(N), 'answers: [koine-20270115T083012Z]'], forged)).toEqual([
      'koine-20270115T083012Z: the signature of its event (seq 2) does not verify with key test', `${N}: the signature of its event (seq 1) does not verify with key test`,
    ]);
    expect(cited(path, head(N), { ...ledger([advance(N, T)]), keys: undefined })).toEqual([expect.stringContaining('no key of atlas/ledger/keys at the first parent covers seq 1, the event that gave it')]);
  });
  it('what was cited before the change was judged then, unless the record is now of another task', () => {
    const back = ledgerOf('已撤销', 'commands', N);
    expect(cited(path, [...head(N), 'result: PASS'], back, head(N))).toEqual([]);
    expect(cited(path, head(N, M), back, head(N))).toEqual([expect.stringContaining(`${M} is no command of the ledger`)]);
    expect(cited(path, ['task: koine/0.4/A02/T01', `commands: [${N}]`], ledger([advance(N, T)]), head(N))).toEqual([`${N} is of ${T} (seq 1), the record of koine/0.4/A02/T01`]);
  });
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
