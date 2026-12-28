// The guards of atlas/shared/ledger/guards.ts (koine/0.3/A05/T00 batch 2, D3): the 守卫的要点 column
// of the kinds table, rows 15–30 of the inventory, and the rules on who writes (rows 55, 56), the
// acknowledgement's subject (row 67) and the return of numbers (row 68). The plan view and the
// effectivity table are sample functions (koine/0.3/A03/T01 and main's T55 give the real ones).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { factOf, genesisFacts } from '../../shared/ledger/genesis.ts';
import { guard, mayTake, numberSubject, splitNumber, type GuardContext, type GuardEvent, type LedgerState } from '../../shared/ledger/guards.ts';
import { ANSWER_NUMBERS, LEASE_SIZES, SHARED_PREFIX_PROJECTS } from '../../shared/ledger/kinds.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { A, samplePlan, sampleEffectivity, spec, stored } from './agent-fixture.ts';

const B = 'koine/0.3/A05/T01';
const COMMIT = 'c'.repeat(40);

/** The guards' answer for `ev` after `events`, as koine's writer unless `writer` says otherwise. */
const judge = (...a: Parameters<typeof refusal>): string | null => refusal(...a)?.code ?? null;
/** The refusal itself, with its reason. */
function refusal(events: LedgerEvent[], ev: Partial<GuardEvent> & { type: string; subject: string; payload: Record<string, unknown> }, o: Partial<GuardContext> = {}): ReturnType<typeof guard> {
  const ctx: GuardContext = {
    spec, state: replay(spec, events), plan: samplePlan({ slots: [A], complete: [A], merged: [A] }),
    effectivity: sampleEffectivity({ koine: '影子', kalyx: '台账', kosmo: '已回退' }), writer: 'koine', ...o,
  };
  const full: GuardEvent = { project: 'koine', mode: 'shadow', source: 'session', actor: { session: 'project', label: 'x' }, ...ev };
  return guard(ctx, full);
}

const started = [
  stored(1, 'claim.propose', A, { claim: 'start', record: 'progress/history/koine/x.md', values: {} }),
  stored(2, 'claim.confirm', A, { claim: 'start', record: 'progress/history/koine/x.md', values: {}, commit: COMMIT }, { source: 'reconciler' }),
];
const leasedDD = [stored(1, 'id.lease', 'OD-D', { from: 236, to: 245 })];

describe('task guards (inventory rows 15–17, 19–21)', () => {
  it('batch.open: an effective start, the last record merged, the next batch, an active slot', () => {
    const open = { type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D3'] } };
    expect(judge([], open)).toBe('start-not-effective');
    expect(judge(started, open)).toBeNull();
    expect(judge(started, open, { plan: samplePlan({ slots: [A] }) })).toBe('record-unmerged');
    expect(judge(started, { ...open, payload: { batch: 2, criteria: ['D3'] } })).toBe('batch-not-next');
    expect(judge(started, open, { plan: samplePlan({ merged: [A] }) })).toBe('not-in-slot');
    const after1 = [...started, stored(3, 'batch.open', A, { batch: 1, criteria: ['D1'] })];
    expect(judge(after1, { ...open, payload: { batch: 2, criteria: ['D3'] } })).toBeNull();
    expect(judge(after1, open)).toBe('batch-not-next');
  });
  it('a plan view that does not know refuses rather than guesses', () => {
    const unknown = { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined };
    expect(judge(started, { type: 'batch.open', subject: A, payload: { batch: 1, criteria: [] } }, { plan: unknown })).toBe('plan-unknown');
  });
  it('batch.phase: the batch is open', () => {
    const phase = { type: 'batch.phase', subject: A, payload: { batch: 1, phase: 'review', round: 1, edge: 'out' } };
    expect(judge(started, phase)).toBe('batch-not-open');
    expect(judge([...started, stored(3, 'batch.open', A, { batch: 1, criteria: [] })], phase)).toBeNull();
  });
  it('task.stop: an effective start, not COMPLETE; task.resume has no guard', () => {
    const stop = { type: 'task.stop', subject: A, payload: { rule: 2, record: 'r', until: 'u' } };
    expect(judge([], stop)).toBe('start-not-effective');
    expect(judge(started, stop)).toBeNull();
    const closed = [...started, stored(3, 'claim.confirm', A, { claim: 'close', record: 'progress/history/koine/c.md', values: {}, commit: COMMIT }, { source: 'reconciler' })];
    expect(judge(closed, stop)).toBe('task-complete');
    expect(judge([], { type: 'task.resume', subject: A, payload: { basis: 'b' } })).toBeNull();
  });
  it('wait.set: one wait reason at a time', () => {
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'koine#901', until: 'CI' } };
    const waiting = [stored(1, 'wait.set', A, { reason: 'merge', criteria: [], on: 'x', until: 'y' })];
    expect(judge([], wait)).toBeNull();
    expect(judge(waiting, wait)).toBe('wait-set');
    expect(judge([...waiting, stored(2, 'wait.clear', A, { reason: 'merge' })], wait)).toBeNull();
  });
  it('wait.set: not on a stopped or paused task, whose stop or pause is its wait reason (review M6)', () => {
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } };
    const stop = stored(3, 'task.stop', A, { rule: 2, record: 'r', until: 'u' });
    expect(judge([...started, stop], wait)).toBe('task-stopped');
    expect(judge([...started, stop, stored(4, 'task.resume', A, { basis: 'b' })], wait)).toBeNull();
    expect(judge([stored(1, 'task.pause', A, { decision: 'OD-D236', record: 'r' })], wait)).toBe('task-paused');
  });
  it('slots.set, slot.assign and slot.release: the decision is answered', () => {
    const asked = [...leasedDD, stored(2, 'decision.open', 'OD-D236', { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' })];
    const answered = [...asked, stored(3, 'decision.answer', 'OD-D236', { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, { source: 'transcribed' })];
    for (const [type, subject, payload] of [['slots.set', 'koine', { slots: 4, decision: 'OD-D236', date: '2026-12-05', stage: '0.3' }], ['slot.assign', A, { decision: 'OD-D236' }], ['slot.release', A, { decision: 'OD-D236' }]] as const) {
      expect(judge(asked, { type, subject, payload })).toBe('decision-unanswered');
      expect(judge(answered, { type, subject, payload })).toBeNull();
    }
  });
});

describe('decisions and numbers (rows 22–24, 68)', () => {
  it('decision.open: the number is in the project\'s lease', () => {
    const open = { type: 'decision.open', subject: 'OD-D236', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } };
    expect(judge([], open)).toBe('number-not-leased');
    expect(judge(leasedDD, open)).toBeNull();
    expect(judge(leasedDD, { ...open, subject: 'OD-D246' })).toBe('number-not-leased');
  });
  it('a new number not written as numberSubject writes it is refused, a finding\'s and a decision\'s (DD-494)', () => {
    const leased = [stored(1, 'id.lease', 'DD', { from: 1, to: 1000 }), stored(2, 'id.lease', 'OD-D', { from: 1, to: 1000 })];
    const finding = { type: 'finding.open', payload: { stage: 'koine/0.3', date: '2026-12-22', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [] } };
    const decision = { type: 'decision.open', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } };
    const said = (ev: object, subjects: string[]) => subjects.map(subject => judge(leased, { ...ev, subject } as Parameters<typeof judge>[1]));
    expect(said(finding, ['DD-06', 'DD-12', 'DD-1000', 'DD-6', 'DD-006', 'DD-012', 'DD-0100'])).toEqual([null, null, null, 'number-form', 'number-form', 'number-form', 'number-form']);
    expect(said(decision, ['OD-D06', 'OD-D12', 'OD-D1000', 'OD-D6', 'OD-D006', 'OD-D012', 'OD-D0100'])).toEqual([null, null, null, 'number-form', 'number-form', 'number-form', 'number-form']);
  });
  it('decision.answer: only to a question asked, transcribed', () => {
    const answer = { type: 'decision.answer', subject: 'OD-D236', payload: { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, source: 'transcribed' };
    expect(judge(leasedDD, answer)).toBe('decision-not-open');
    const asked = [...leasedDD, stored(2, 'decision.open', 'OD-D236', { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' })];
    expect(judge(asked, answer)).toBeNull();
    expect(judge(asked, { ...answer, source: 'session' })).toBe('source-not-transcribed');
  });
  it('decision.answer with corrects: a transcription corrected names the answer in force (koine/0.3/A03/T01 no 15)', () => {
    const answer = { type: 'decision.answer', subject: 'OD-D236', payload: { answer: 'b', answered_by: 'owner', file: 'f', sha256: 'cd'.repeat(32) }, source: 'transcribed' };
    const answered = [...leasedDD, stored(2, 'decision.open', 'OD-D236', { question: 'q', options: ['a', 'b'], tasks: [], criteria: [], asked_by: 'x' }), stored(3, 'decision.answer', 'OD-D236', { ...answer.payload, answer: 'a', sha256: 'ab'.repeat(32) }, { source: 'transcribed' })];
    expect(judge(answered, answer)).toBe('decision-not-open');
    expect(judge(answered, { ...answer, corrects: 3 })).toBeNull();
    expect(judge(answered, { ...answer, corrects: 2 })).toBe('not-the-answer');
    expect(judge(answered.slice(0, 2), { ...answer, corrects: 2 })).toBe('not-the-answer');
  });
  describe('decision.open with corrects (koine/0.3/A05/T10 D3, DD-464)', () => {
    const q = (o: Record<string, unknown> = {}) => ({ question: 'q', options: ['a', 'b'], tasks: [], criteria: [], asked_by: 'x', ...o });
    const open = (subject: string, o: Partial<GuardEvent> = {}) => ({ type: 'decision.open', subject, payload: q({ tasks: [A], criteria: [`${A}#D3`] }), ...o });
    // An open decision only the import holds, its number older than any lease.
    const imported = stored(1, 'genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D02', table: 'open', cells: ['OD-D02', '2026-11-08', 'q', '-', A] }, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:1' }, { mode: 'derived', source: 'importer' });
    const events = [
      imported, stored(2, 'id.lease', 'OD-D', { from: 236, to: 245 }), stored(3, 'decision.open', 'OD-D236', q()), stored(4, 'decision.open', 'OD-D237', q()),
      stored(5, 'decision.answer', 'OD-D237', { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, { source: 'transcribed' }),
    ];
    const corrected = [...events, stored(6, 'decision.open', 'OD-D02', open('OD-D02').payload, { corrects: 1 })];
    it('registered already and no corrects: refused, open or answered, by the ledger or by the import, in the event\'s group or in main (DD-476)', () => {
      // Stored, a second registration would put the decision back to open, its answer and its answer file gone from the projection.
      const inMain = events.map(e => (e === imported ? e : { ...e, mode: 'ledger' }));
      const again = (evs: LedgerEvent[], subject: string, mode = 'shadow') => judge(evs, open(subject, { mode }), mode === 'ledger' ? { effectivity: sampleEffectivity({ koine: '台账' }) } : {});
      expect({
        open: again(events, 'OD-D236'), answered: again(events, 'OD-D237'),
        inMain: again(inMain, 'OD-D237', 'ledger'),
        // a shadow trial's of a decision only main holds, as a finding's; the import's row, whatever the lease
        shadowOfMain: again(inMain, 'OD-D236'), imported: again(events, 'OD-D02'), importedInLedger: again(events, 'OD-D02', 'ledger'),
      }).toEqual(Object.fromEntries(['open', 'answered', 'inMain', 'shadowOfMain', 'imported', 'importedInLedger'].map(k => [k, 'decision-exists'])));
      expect(refusal(events, open('OD-D237'))?.reason).toBe('OD-D237 is registered; a correction carries corrects');
      // main does not read the shadow group: a number a trial used is registered there afterwards (the two groups' numbers are apart)
      const trial = [stored(1, 'id.lease', 'OD-D', { from: 236, to: 245 }, { mode: 'ledger' }), stored(2, 'decision.open', 'OD-D236', q())];
      expect(again(trial, 'OD-D236', 'ledger')).toBeNull();
      // who writes goes first, then this, then the number (as finding-exists)
      expect(judge(events, open('OD-D236', { actor: { session: 'task', label: 't' } }))).toBe('not-project-session');
      // an imported row taken away again (removed) holds the number no more: the lease decides
      const gone = [...events, stored(6, 'genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D02', removed: true }, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:1' }, { mode: 'derived', source: 'importer' })];
      expect(again(gone, 'OD-D02')).toBe('number-not-leased');
    });
    it('a registration corrected takes no number, whatever the lease: it names the one in force, still open', () => {
      expect(judge(events, open('OD-D02', { corrects: 1 }))).toBeNull();
      expect(judge(events, open('OD-D02', { corrects: 1, mode: 'ledger' }), { effectivity: sampleEffectivity({ koine: '台账' }) })).toBeNull();
      // A number of the lease, still open, as before; and the correction in force is corrected in turn.
      expect(judge(events, open('OD-D236', { corrects: 3 }))).toBeNull();
      const { tasks, criteria, state, seq } = replay(spec, corrected).groups.shadow.decisions['OD-D02'];
      expect({ tasks, criteria, state, seq }).toEqual({ tasks: [A], criteria: [`${A}#D3`], state: 'open', seq: 6 });
      expect(judge(corrected, open('OD-D02', { corrects: 6 }))).toBeNull();
    });
    it('refused: no corrects; another seq; an answered decision, by the answer\'s seq or the question\'s; one the ledger does not hold', () => {
      // Compared together, so that a failure shows each of them. An answered decision's correction, stored, would open it again, its answer lost.
      expect({
        noCorrects: judge(events, open('OD-D02')),
        wrongSeq: judge(events, open('OD-D236', { corrects: 2 })),
        correctedSince: judge(corrected, open('OD-D02', { corrects: 1 })),
        answered: judge(events, open('OD-D237', { corrects: 5 })),
        answeredByQuestion: judge(events, open('OD-D237', { corrects: 4 })),
        unknown: judge(events, open('OD-D238', { corrects: 3 })),
      }).toEqual({
        noCorrects: 'decision-exists', wrongSeq: 'not-the-registration', correctedSince: 'not-the-registration',
        answered: 'decision-not-open', answeredByQuestion: 'decision-not-open', unknown: 'no-such-decision',
      });
    });
  });
  it('a correction of decision.open stays the project session\'s, though it takes no number (写入者)', () => {
    const inMain = [stored(1, 'decision.open', 'OD-D02', { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' }, { mode: 'ledger' })];
    const fix = { type: 'decision.open', subject: 'OD-D02', corrects: 1, payload: { question: 'q', options: ['a'], tasks: [A], criteria: [], asked_by: 'x' } };
    // a shadow trial corrects a decision only main holds, as a finding's
    expect(judge(inMain, fix)).toBeNull();
    expect(judge(inMain, { ...fix, mode: 'ledger' }, { effectivity: sampleEffectivity({ koine: '台账' }) })).toBeNull();
    expect(judge(inMain, { ...fix, actor: { session: 'task', label: 't' } })).toBe('not-project-session');
    expect(judge(inMain, { ...fix, actor: { session: 'task', label: 't', role: 'proof' } })).toBe('proof-not-by-project');
    expect(judge(inMain, { ...fix, actor: { session: 'project', label: 'p', role: 'proof' } })).toBe('proof-takes-no-number');
    expect(judge(inMain, fix, { writer: 'kalyx' })).toBe('other-project');
    expect(judge(inMain, { ...fix, project: 'kalyx' }, { writer: 'kalyx' })).toBe('other-project-subject');
  });
  it('id.lease: by the project session, as many numbers as the table gives, fewer only where the free run ends', () => {
    const lease = (from: number, to: number) => ({ type: 'id.lease', subject: 'DD', payload: { from, to } });
    expect(judge([], lease(210, 219))).toBeNull();
    expect(judge([], lease(210, 214))).toBe('lease-size');
    expect(judge([], lease(210, 225))).toBe('lease-size');
    expect(judge([], { ...lease(210, 219), actor: { session: 'task', label: 'x' } })).toBe('not-project-session');
    const returned = [stored(1, 'id.lease', 'DD', { from: 210, to: 219 }), stored(2, 'id.return', 'DD', { from: 217, to: 219 }), stored(3, 'id.lease', 'DD', { from: 220, to: 229 })];
    expect(judge(returned, lease(217, 219))).toBeNull(); // the returned tail, up to 220 which is leased
    expect(judge([], { type: 'id.lease', subject: 'ED', project: 'kyma', payload: { from: 1, to: 10 } }, { writer: 'kyma' })).toBe('no-lease-size');
  });
  it('id.return: only the unused tail of a leased segment, with nothing of the prefix queued (row 68)', () => {
    const ret = (from: number, to: number) => ({ type: 'id.return', subject: 'DD', payload: { from, to } });
    const leased = [stored(1, 'id.lease', 'DD', { from: 210, to: 219 })];
    expect(judge(leased, ret(215, 219))).toBeNull();
    expect(judge(leased, ret(215, 218))).toBe('not-a-leased-tail');
    expect(judge([...leased, stored(2, 'finding.open', 'DD-217', { text: 't' })], ret(215, 219))).toBe('number-used');
    expect(judge(leased, ret(215, 219), { queuedSubjects: ['DD-216'] })).toBe('prefix-queued');
    expect(judge(leased, ret(215, 219), { queuedSubjects: ['DD'] })).toBe('prefix-queued');
    expect(judge(leased, ret(215, 219), { taken: ['DD-218'] })).toBe('number-used'); // handed to a session (review L2)
    expect(judge([...leased, stored(2, 'id.void', 'DD', { from: 215, to: 219 })], ret(215, 219))).toBe('not-a-leased-tail');
  });
  it('id.void: only after the stage closes or the project rolls back', () => {
    const v = { type: 'id.void', subject: 'DD', payload: { from: 215, to: 219 } };
    expect(judge([], v)).toBe('void-too-early');
    expect(judge([], v, { plan: samplePlan({ closed: ['koine'] }) })).toBeNull();
    expect(judge([stored(1, 'rollback', 'koine', { stage: '0.3', commit: COMMIT })], v)).toBeNull();
  });
  it('numbers of a prefix: subjects and the other way round', () => {
    expect([1, 9, 10, 12, 99, 100, 494, 1000].map(n => numberSubject('DD', n))).toEqual(['DD-01', 'DD-09', 'DD-10', 'DD-12', 'DD-99', 'DD-100', 'DD-494', 'DD-1000']);
    expect([1, 9, 10, 12, 99, 100, 664, 1000].map(n => numberSubject('OD-D', n))).toEqual(['OD-D01', 'OD-D09', 'OD-D10', 'OD-D12', 'OD-D99', 'OD-D100', 'OD-D664', 'OD-D1000']);
    // What the number of a prefix is written as is what the reference form of the rule page accepts (引用的写法; DD-494).
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    expect(page).toContain('；`-`，2–4 位数字 | `KD-65`、`DD-1000` |');
    expect(page).toContain('或 `D`，2–4 位数字 | `OD-K09`、`OD-D108`、`OD-D1000` |');
    for (const p of ['FD', 'KD', 'OD-F', 'OD-K']) for (const n of [1, 9, 10, 100, 999, 1000, 9999]) {
      expect(numberSubject(p, n)).toMatch(/^(?:[A-Z]{2}-|OD-[A-Z])[0-9]{2,4}$/);
      expect(splitNumber(numberSubject(p, n))).toEqual({ prefix: p, n });
    }
    expect(splitNumber('OD-K7')).toEqual({ prefix: 'OD-K', n: 7 });
    expect(splitNumber('CD-40')).toEqual({ prefix: 'CD', n: 40 });
  });
  it('the event table of metadata.md names number-form in the guard of each kind that refuses with it (DD-495)', () => {
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    // The guard is the last cell of a kind's row, in both event tables (decisions, findings).
    const guardOf = (kind: string) => page.split('\n').filter(l => l.startsWith(`| \`${kind}\` | `)).map(l => l.split(' | ').at(-1));
    for (const kind of ['decision.open', 'finding.open', 'finding.transfer']) expect(guardOf(kind), kind).toEqual([expect.stringContaining('`number-form`')]);
  });
  it('LEASE_SIZES is the size table of metadata.md (编号与租约)', () => {
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const rows = page.slice(page.indexOf('- **大小**')).split('\n').filter(l => /^\| `/.test(l)).slice(0, 4);
    const table: Record<string, number> = {};
    for (const row of rows) {
      const [prefixes, count] = row.split('|').slice(1, 3);
      for (const p of prefixes.match(/`[^`]+`/g)!) table[p.slice(1, -1)] = Number(/^\s*([0-9]+)/.exec(count)![1]);
    }
    expect(table).toEqual(LEASE_SIZES);
    expect(spec.leaseSizes).toEqual(LEASE_SIZES);
  });
  it('krino in 台账 leases FD five at a time and OD-F three (koine/0.3/A05/T11 D1 (i), D2)', () => {
    const krino = { effectivity: sampleEffectivity({ koine: '台账', krino: '台账' }), writer: 'krino' };
    const lease = (subject: string, from: number, to: number) => judge([], { type: 'id.lease', subject, project: 'krino', mode: 'ledger', payload: { from, to } }, krino);
    expect({ FD: lease('FD', 6, 10), 'OD-F': lease('OD-F', 13, 15) }).toEqual({ FD: null, 'OD-F': null });
    expect([lease('FD', 6, 8), lease('OD-F', 13, 17), lease('DD', 1, 10)]).toEqual(['lease-size', 'lease-size', 'other-project-subject']);
  });
});

describe('the answer numbers (负责人的回答文件; koine/0.3/A05/T10 D3)', () => {
  it('ANSWER_NUMBERS has a shape for each project the page gives one, and the spec\'s basis reads them all', () => {
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const line = page.split('\n').find(l => l.startsWith('- **何时、放在哪里。**'))!;
    // `krepi-<n>` and `kyto-<N>` count; `kalyx-20261204T0915Z` and `koine-<UTC 时刻>` are times (kosmo's, with kalyx's)
    const counts = [...line.matchAll(/`([a-z]+)-<[nN]>`/g)].map(m => m[1]);
    const times = Object.keys(ANSWER_NUMBERS).filter(k => !counts.includes(k));
    expect(counts.sort()).toEqual(['krepi', 'krino', 'kyto']);
    expect(times.sort()).toEqual(['koine', 'kosmo', 'kalyx'].sort());
    for (const k of times) expect(line).toContain(k);
    const basis = new RegExp(spec.shapes.basis);
    for (const [k, shape] of Object.entries(ANSWER_NUMBERS)) {
      const of = (tail: string) => [new RegExp(`^(?:${shape})$`).test(`${k}-${tail}`), basis.test(`${k}-${tail}`)];
      const counted = counts.includes(k);
      expect([k, of('150')]).toEqual([k, [counted, counted]]);
      // to the second it is also a signed answer's, in every project (koine/0.4/A02/T00)
      expect([k, of('20261204T0915Z'), of('20261204T091501Z')]).toEqual([k, [!counted, !counted], [!counted, true]]);
      expect([k, of('20261204'), of('20261204T0915Z-2'), of('')]).toEqual([k, [counted, counted], [false, false], [false, false]]);
    }
    expect(basis.test('kamp-1')).toBe(false);
  });
});

describe('ADR numbers: the shared prefix (koine/0.3/A03/T01 inventory no 20; OD-D301 question 2)', () => {
  /** The five projects whose rows decide it (编号与租约, 下限), written out here. */
  const FIVE = ['koine', 'kalyx', 'kosmo', 'kyto', 'krepi'];
  const ALL: Record<string, LedgerState> = Object.fromEntries(FIVE.map(p => [p, '台账' as const]));
  const lease = (project: string, from: number) => ({ type: 'id.lease', subject: 'ADR', project, mode: 'ledger', payload: { from, to: from } });
  it('any project\'s session leases one ADR number, only while the five read 台账; never returned', () => {
    const all = { effectivity: sampleEffectivity(ALL) };
    expect(judge([], lease('koine', 84))).toBe('shared-before-all-ledger');
    expect(judge([], lease('koine', 84), all)).toBeNull();
    expect(judge([], lease('kalyx', 84), { ...all, writer: 'kalyx' })).toBeNull();
    expect(judge([], { ...lease('koine', 84), payload: { from: 84, to: 85 } }, all)).toBe('lease-size');
    expect(judge([], { ...lease('koine', 84), actor: { session: 'task', label: 'x' } }, all)).toBe('not-project-session');
    const leased = [stored(1, 'id.lease', 'ADR', { from: 84, to: 84 }, { mode: 'ledger' })];
    expect(judge(leased, { type: 'id.return', subject: 'ADR', mode: 'ledger', payload: { from: 84, to: 84 } }, all)).toBe('shared-no-return');
  });
  it('krino is not waited for: with no row, in 影子, in 台账 or rolled back, the others lease ADR numbers as before (koine/0.3/A05/T11 D1 (ii), D2; OD-D661)', () => {
    const koine = (krino?: LedgerState) => judge([], lease('koine', 84), { effectivity: sampleEffectivity({ ...ALL, ...(krino ? { krino } : {}) }) });
    expect({ 'no row': koine(), 影子: koine('影子'), 台账: koine('台账'), 已回退: koine('已回退') }).toEqual({ 'no row': null, 影子: null, 台账: null, 已回退: null });
  });
  it('one of the five rolled back, in 影子 or without a row: ADR numbers are taken in git for every project, krino in 台账 or not, the refusal naming that one (koine/0.3/A05/T11 D2; OD-D331)', () => {
    const told = (rows: Record<string, LedgerState | undefined>, writer: string) => {
      const known = Object.fromEntries(Object.entries(rows).filter((r): r is [string, LedgerState] => r[1] !== undefined));
      const r = refusal([], lease(writer, 84), { effectivity: sampleEffectivity(known), writer });
      return [r?.code, /: ([a-z, ]+)\)$/.exec(r?.reason ?? '')?.[1]];
    };
    for (const p of FIVE) {
      for (const krino of [undefined, '影子', '台账', '已回退'] as const) {
        for (const state of ['已回退', '影子', undefined] as const) {
          const rows = { ...ALL, krino, [p]: state };
          for (const writer of ['koine', 'krino']) expect([p, state, krino, writer, ...told(rows, writer)]).toEqual([p, state, krino, writer, 'shared-before-all-ledger', p]);
        }
      }
    }
  });
  it('SHARED_PREFIX_PROJECTS is the five the page names (编号与租约, 下限)', () => {
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const floor = page.split('\n').find(l => l.startsWith('- **下限。**'))!;
    const named = /“五个项目”指 ([a-z、]+) 与 ([a-z]+)/.exec(floor)!;
    expect([...named[1].split('、'), named[2]].sort()).toEqual([...SHARED_PREFIX_PROJECTS].sort());
    expect([...SHARED_PREFIX_PROJECTS].sort()).toEqual([...FIVE].sort());
  });
  it('the project session of any project takes an ADR number; a task or proof session does not', () => {
    expect(mayTake(spec, 'kyto', { session: 'project' }, 'ADR')).toBeNull();
    expect(mayTake(spec, 'kyto', { session: 'task' }, 'ADR')?.code).toBe('not-project-session');
    expect(mayTake(spec, 'kyto', { session: 'project', role: 'proof' }, 'ADR')?.code).toBe('proof-takes-no-number');
    expect(mayTake(spec, 'kyto', { session: 'project' }, 'DD')?.code).toBe('other-project-subject');
    expect([numberSubject('ADR', 84), splitNumber('ADR-0084')]).toEqual(['ADR-0084', { prefix: 'ADR', n: 84 }]);
  });
});

describe('notices, cutovers and the agent\'s own sources (rows 26–30, 67)', () => {
  const sent = [stored(1, 'notice.send', A, { to: ['kalyx', 'kosmo'], about: 'koine#901', kind: 'pre-merge' })];
  const ack = (from: string, source = 'session') => ({ type: 'notice.ack', subject: from, project: from, source, payload: { notice: 1, from, summary: 's' } });
  it('notice.ack: the recipient writes it, or in 0.3 the sender transcribes it; no third party (row 67)', () => {
    expect(judge(sent, ack('kalyx'), { writer: 'kalyx' })).toBeNull();
    expect(judge(sent, { ...ack('kalyx', 'transcribed'), project: 'koine' }, { writer: 'koine' })).toBeNull();
    expect(judge(sent, { ...ack('kalyx'), project: 'kosmo' }, { writer: 'kosmo' })).toBe('third-party-ack');
    expect(judge(sent, { ...ack('kalyx', 'transcribed'), project: 'kosmo' }, { writer: 'kosmo' })).toBe('not-the-sender');
    expect(judge(sent, ack('krepi'), { writer: 'krepi' })).toBe('not-a-recipient');
    expect(judge([], ack('kalyx'), { writer: 'kalyx' })).toBe('no-such-notice');
    expect(judge(sent, { ...ack('kalyx'), subject: 'koine' }, { writer: 'kalyx' })).toBe('ack-subject');
  });
  it('an acknowledgement finds the notice in main first: a recipient in its shadow period acknowledges a notice sent on the ledger (review M2)', () => {
    const inMain = [stored(1, 'notice.send', A, { to: ['kalyx'], about: 'koine#901', kind: 'pre-merge' }, { mode: 'ledger' })];
    expect(judge(inMain, { ...ack('kalyx'), mode: 'shadow' }, { writer: 'kalyx' })).toBeNull();
    expect(judge(inMain, { ...ack('kalyx'), mode: 'ledger' }, { writer: 'kalyx' })).toBeNull();
  });
  it('notice.send has no guard', () => {
    expect(judge([], { type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about: 'x', kind: 'consult' } })).toBeNull();
  });
  it('cutover and rollback follow the effectivity table', () => {
    const cut = (subject: string) => ({ type: 'cutover', subject, project: subject, payload: { stage: '0.2', commit: COMMIT, deadline: '2027-01-04' } });
    expect(judge([], cut('kalyx'), { writer: 'kalyx' })).toBeNull();
    expect(judge([], cut('koine'))).toBe('effectivity');
    const back = { type: 'rollback', subject: 'kosmo', project: 'kosmo', payload: { stage: '0.1', commit: COMMIT } };
    expect(judge([], back, { writer: 'kosmo' })).toBeNull();
    expect(judge([], { ...back, subject: 'kalyx', project: 'kalyx' }, { writer: 'kalyx' })).toBe('effectivity');
  });
  it('genesis only by the importer; claim.confirm, claim.reject and record.merged only by the reconciler', () => {
    const gen = { type: 'genesis', subject: 'koine', payload: { fact: 'id.floor', value: { prefix: 'DD', max: 209 }, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:1' } };
    expect(judge([], gen)).toBe('importer-only');
    expect(judge([], { ...gen, source: 'importer', mode: 'derived' }, { writer: undefined })).toBeNull();
    const confirm = { type: 'claim.confirm', subject: A, payload: { claim: 'checked', record: 'progress/history/koine/x.md', values: {}, commit: COMMIT } };
    expect(judge([], confirm)).toBe('reconciler-only');
    expect(judge([], { ...confirm, source: 'reconciler' }, { writer: undefined })).toBeNull();
    // Before the cutover the importer writes effective claims no evidence key carries: the result and a
    // finding's disposition (review M3, narrowed by verification L-e); a check is replayed from records.
    const as = (claim: string) => ({ ...confirm, source: 'importer', mode: 'derived', payload: { ...confirm.payload, claim } });
    // The close needs the task's imported status row (OD-D285 question 4; its own case below).
    expect(judge([], as('close'), { writer: undefined })).toBe('genesis-unknown');
    expect(judge([], { ...as('finding'), subject: 'DD-300' }, { writer: undefined })).toBeNull();
    for (const claim of ['checked', 'start', 'progress', 'unchecked', 'merged']) expect(judge([], as(claim), { writer: undefined })).toBe('reconciler-only');
    expect(judge([], { ...confirm, source: 'importer', mode: 'shadow' }, { writer: undefined })).toBe('reconciler-only');
    expect(judge([], { ...confirm, type: 'claim.reject', source: 'importer', mode: 'derived', payload: { ...confirm.payload, reason: 'r' } }, { writer: undefined })).toBe('reconciler-only');
    expect(judge([], { ...confirm, type: 'claim.reject', payload: { ...confirm.payload, reason: 'r' } })).toBe('reconciler-only');
    expect(judge([], { type: 'record.merged', subject: 'progress/history/koine/x.md', payload: { commit: COMMIT } })).toBe('reconciler-only');
  });
  it('the importer\'s close: only on an imported status row of the task that reads COMPLETE with the same result (koine/0.3/A05/T02 no 12, OD-D285 question 4)', () => {
    const close = (result: string) => ({ type: 'claim.confirm', subject: A, source: 'importer', mode: 'derived', payload: { claim: 'close', record: 'progress/history/koine/c.md', values: { result }, commit: COMMIT } });
    const row = (work: string, result: string, task = A) => stored(1, 'genesis', 'koine', { fact: 'task.row', value: { id: task, page: 'progress/projects/koine-0.3.md', after: null, cells: [task, work, result, 'n'], work, result }, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:47' }, { source: 'importer', mode: 'derived' });
    const lookup = (events: LedgerEvent[]): Partial<GuardContext> => {
      const facts = genesisFacts(spec, events);
      return { writer: undefined, genesis: (p, f, k) => factOf(facts, p, f, k)?.value };
    };
    const judged = (events: LedgerEvent[], result = 'PASS') => judge(events, close(result), lookup(events));
    expect(judged([])).toBe('no-genesis');
    expect(judged([row('COMPLETE', 'PASS', B)])).toBe('no-genesis');
    expect(judged([row('IN PROGRESS', 'NOT RUN')])).toBe('genesis-not-complete');
    expect(judged([row('COMPLETE', 'QUALIFIED')])).toBe('genesis-result');
    expect(judged([row('COMPLETE', 'PASS')])).toBeNull();
    expect(judged([row('COMPLETE', 'QUALIFIED')], 'QUALIFIED')).toBeNull();
    // a row the mirror removed is no row
    const gone = stored(2, 'genesis', 'koine', { fact: 'task.row', value: { id: A, removed: true }, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:1' }, { source: 'importer', mode: 'derived' });
    expect(judged([row('COMPLETE', 'PASS'), gone])).toBe('no-genesis');
  });
  it('a cutover waits until the mirror imported its commit again (koine/0.3/A05/T02 no 26)', () => {
    const cut = { type: 'cutover', subject: 'kalyx', project: 'kalyx', payload: { stage: '0.2', commit: COMMIT, deadline: '2027-01-04' } };
    expect(judge([], cut, { writer: 'kalyx', mirrored: () => false })).toBe('not-mirrored');
    expect(judge([], cut, { writer: 'kalyx', mirrored: () => undefined })).toBe('mirror-unknown');
    expect(judge([], cut, { writer: 'kalyx', mirrored: (p, c) => p === 'kalyx' && c === COMMIT })).toBeNull();
    // a rollback does not wait
    expect(judge([], { type: 'rollback', subject: 'kosmo', project: 'kosmo', payload: { stage: '0.1', commit: COMMIT } }, { writer: 'kosmo', mirrored: () => false })).toBeNull();
  });
  it('claim.propose of a start: dependencies effective COMPLETE and an active slot; of a finding: the ledger holds it (koine/0.3/A05/T04 D3); other claims have no guard here', () => {
    const start = { type: 'claim.propose', subject: B, payload: { claim: 'start', record: 'progress/history/koine/s.md', values: {} } };
    expect(judge([], start, { plan: samplePlan({ slots: [B] }) })).toBe('dependencies-incomplete');
    expect(judge([], start, { plan: samplePlan({ complete: [B] }) })).toBe('not-in-slot');
    expect(judge([], start, { plan: samplePlan({ complete: [B], slots: [B] }) })).toBeNull();
    expect(judge([], { ...start, payload: { ...start.payload, claim: 'checked', values: { criteria_checked: ['D3'] } } })).toBeNull();
    // a finding's disposition: the number in the event's group or in main (findingOf), else no-such-finding
    const finding = (id: string) => ({ type: 'claim.propose', subject: id, payload: { claim: 'finding', record: 'progress/history/koine/b.md', values: { resolves: [id] } } });
    const open = (mode: string) => [stored(1, 'finding.open', 'DD-300', { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A] }, { mode })];
    expect(judge([], finding('DD-300'))).toBe('no-such-finding');
    expect(judge(open('shadow'), finding('DD-300'))).toBeNull();
    expect(judge(open('ledger'), finding('DD-300'))).toBeNull();
    expect(judge(open('ledger'), { ...finding('DD-301'), mode: 'ledger' }, { effectivity: sampleEffectivity({ koine: '台账' }) })).toBe('no-such-finding');
  });
});

describe('who writes (rows 55, 56)', () => {
  it('the event and its subject are the writer\'s project', () => {
    expect(judge([], { type: 'task.resume', subject: A, project: 'kalyx', payload: { basis: 'b' } })).toBe('other-project');
    expect(judge([], { type: 'task.resume', subject: 'kalyx/0.2/F04/T00', payload: { basis: 'b' } })).toBe('other-project-subject');
  });
  it('new numbers only by the project session; a proof session\'s events by the project session', () => {
    const task = { session: 'task', label: 't' };
    expect(judge(leasedDD, { type: 'decision.open', subject: 'OD-D236', actor: task, payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } })).toBe('not-project-session');
    expect(judge([], { type: 'finding.open', subject: 'DD-300', actor: task, payload: {} })).toBe('not-project-session');
    // every finding event, not only the registration, is the project session's (review 1, H-1)
    expect(judge([stored(1, 'finding.open', 'DD-300', {})], { type: 'finding.note', subject: 'DD-300', actor: task, payload: { text: 't', basis: 'koine#1' } })).toBe('not-project-session');
    expect(judge([], { type: 'task.resume', subject: A, actor: { session: 'task', label: 't', role: 'proof' }, payload: { basis: 'b' } })).toBe('proof-not-by-project');
    expect(judge([], { type: 'task.resume', subject: A, actor: { session: 'project', label: 'p', role: 'proof' }, payload: { basis: 'b' } })).toBeNull();
    // A proof session takes no number, even written by the project session (review L8).
    const proof = { session: 'project', label: 'p', role: 'proof' };
    expect(judge(leasedDD, { type: 'decision.open', subject: 'OD-D236', actor: proof, payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' } })).toBe('proof-takes-no-number');
    expect(judge([], { type: 'id.lease', subject: 'DD', actor: proof, payload: { from: 1, to: 10 } })).toBe('proof-takes-no-number');
  });
  it('taking a number: the project session, not a proof session, the project\'s prefix (review L4, L8)', () => {
    expect(mayTake(spec, 'koine', { session: 'project' }, 'OD-D')).toBeNull();
    expect(mayTake(spec, 'koine', { session: 'task' }, 'OD-D')?.code).toBe('not-project-session');
    expect(mayTake(spec, 'koine', { session: 'project', role: 'proof' }, 'OD-D')?.code).toBe('proof-takes-no-number');
    expect(mayTake(spec, 'koine', { session: 'project' }, 'KD')?.code).toBe('other-project-subject');
    expect(mayTake(spec, 'koine', { session: 'project' }, 'XX')?.code).toBe('not-a-prefix');
  });
});

describe('finding guards (发现, the 守卫 column; koine/0.3/A03/T01 no 25–31)', () => {
  const plan = samplePlan({ defined: [A, B, 'krepi/0.1/F03/T05'] });
  const fj = (events: LedgerEvent[], ev: Parameters<typeof judge>[1], o: Partial<GuardContext> = {}) => judge(events, ev, { plan, ...o });
  const leasedDDs = [stored(1, 'id.lease', 'DD', { from: 300, to: 309 })];
  const openPl = (o: Record<string, unknown> = {}) => ({ stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A], ...o });
  const opened = [...leasedDDs, stored(2, 'finding.open', 'DD-300', openPl())];
  const confirm = (key: string, extra: Record<string, unknown> = {}) =>
    stored(4, 'claim.confirm', 'DD-300', { claim: 'finding', record: 'progress/history/koine/x.md', values: { [key]: ['DD-300'], ...extra }, commit: COMMIT }, { source: 'reconciler' });
  const task = { session: 'task', label: 't' };

  it('finding.open: a number of the project\'s lease, not 未分级, the assignees defined tasks of the project; a correction needs the finding', () => {
    const open = { type: 'finding.open', subject: 'DD-300', payload: openPl() };
    expect(fj(leasedDDs, open)).toBeNull();
    expect(fj(leasedDDs, { ...open, payload: openPl({ assignees: [] }) })).toBeNull();
    expect(fj([], open)).toBe('number-not-leased');
    expect(fj(leasedDDs, { ...open, subject: 'DD-310' })).toBe('number-not-leased');
    expect(fj(leasedDDs, { ...open, payload: openPl({ severity: '未分级' }) })).toBe('unclassified');
    expect(fj(leasedDDs, { ...open, payload: openPl({ assignees: ['krepi/0.1/F03/T05'] }) })).toBe('other-project-task');
    expect(fj(leasedDDs, { ...open, payload: openPl({ assignees: ['koine/0.3/A05/T09'] }) })).toBe('task-undefined');
    expect(judge(leasedDDs, open, { plan: samplePlan() })).toBe('plan-unknown');
    expect(fj(opened, open)).toBe('finding-exists');
    expect(fj(opened, { ...open, corrects: 2 })).toBeNull();
    expect(fj(leasedDDs, { ...open, subject: 'DD-301', corrects: 2 })).toBe('no-such-finding');
    // a new number is the project session's; a correction takes none, and is the project session's too (review 1, H-1)
    expect(fj(leasedDDs, { ...open, actor: task })).toBe('not-project-session');
    expect(fj(opened, { ...open, corrects: 2, actor: task })).toBe('not-project-session');
  });
  it('finding.open with from: from a switched project, a finding transferred here not yet received; from one not switched, an OPEN finding the import brought', () => {
    const kLease = stored(10, 'id.lease', 'KD', { from: 10, to: 19 }, { project: 'krepi' });
    const receive = (from: string) => ({ type: 'finding.open', subject: 'KD-12', project: 'krepi', payload: { ...openPl({ stage: 'krepi/0.1', assignees: [] }), from } });
    const w = { writer: 'krepi' };
    const switched = { ...w, effectivity: sampleEffectivity({ koine: '台账' }) };
    expect(fj([...opened, kLease], receive('DD-300'), w)).toBeNull();
    expect(fj([...opened, kLease], receive('DD-301'), w)).toBe('from-unknown');
    expect(fj([...opened, kLease], receive('KD-11'), w)).toBe('from-own-project');
    expect(fj([...opened, confirm('absorbs'), kLease], receive('DD-300'), w)).toBe('from-not-open');
    expect(fj([...opened, kLease], receive('DD-300'), switched)).toBe('from-not-pending');
    const transferred = [...opened, stored(3, 'finding.transfer', 'DD-300', { to: ['krepi', 'kalyx'], basis: 'OD-D236' }), kLease];
    expect(fj(transferred, receive('DD-300'), switched)).toBeNull();
    const received = [...transferred, stored(11, 'finding.open', 'KD-11', { ...openPl({ stage: 'krepi/0.1', assignees: [] }), from: 'DD-300' }, { project: 'krepi' })];
    expect(fj(received, receive('DD-300'), switched)).toBe('from-not-pending');
  });
  it('finding.grade: not disposed of, never to 未分级; finding.assign: OPEN, the assignees defined tasks of the project, by the project session', () => {
    const grade = { type: 'finding.grade', subject: 'DD-300', payload: { severity: '高', basis: 'b' } };
    expect(fj(leasedDDs, grade)).toBe('no-such-finding');
    expect(fj(opened, grade)).toBeNull();
    expect(fj(opened, { ...grade, payload: { severity: '未分级', basis: 'b' } })).toBe('unclassified');
    expect(fj([...opened, confirm('defers')], grade)).toBe('finding-disposed');
    const assign = { type: 'finding.assign', subject: 'DD-300', payload: { assignees: [B], basis: 'OD-D236' } };
    expect(fj(opened, assign)).toBeNull();
    expect(fj(opened, { ...assign, actor: task })).toBe('not-project-session');
    expect(fj(opened, { ...assign, payload: { assignees: ['kalyx/0.2/F04/T00'], basis: 'OD-D236' } })).toBe('other-project-task');
    expect(fj([...opened, confirm('resolves')], assign)).toBe('finding-not-open');
  });
  it('finding.transfer: OPEN, not to its own project, to_id one per project, each a number of that project or -', () => {
    const transfer = (payload: Record<string, unknown>, o: Record<string, unknown> = {}) => ({ type: 'finding.transfer', subject: 'DD-300', payload: { basis: 'OD-D236', ...payload }, ...o });
    expect(fj(opened, transfer({ to: 'krepi' }))).toBeNull();
    expect(fj(opened, transfer({ to: ['krepi', 'kalyx'], to_id: ['-', 'CD-40'] }))).toBeNull();
    expect(fj(opened, transfer({ to: ['krepi', 'koine'] }))).toBe('transfer-to-self');
    expect(fj(opened, transfer({ to: [] }))).toBe('no-recipient');
    // the source withdraws a transfer the other project declined by correcting it (拒收)
    expect(fj(opened, transfer({ to: [] }, { corrects: 3 }))).toBeNull();
    expect(fj(opened, transfer({ to: ['krepi', 'kalyx'], to_id: ['KD-1'] }))).toBe('to-id-mismatch');
    expect(fj(opened, transfer({ to: 'krepi', to_id: 'CD-40' }))).toBe('to-id-project');
    // A number written by hand in another form would be stored for good and fail the gate (DD-494).
    expect(['FD-06', 'FD-1000', 'FD-6', 'FD-006'].map(to_id => fj(opened, transfer({ to: 'krino', to_id })))).toEqual([null, null, 'number-form', 'number-form']);
    expect(fj(opened, transfer({ to: ['krepi', 'kyto'], to_id: ['-', 'MD-6'] }))).toBe('number-form');
    expect(fj([...opened, confirm('defers')], transfer({ to: 'krepi' }))).toBe('finding-not-open');
  });
  it('finding.reopen: DEFERRED, the decision answered, the assignees defined tasks of the project; finding.note: OPEN or DEFERRED', () => {
    const decided = [
      stored(5, 'id.lease', 'OD-D', { from: 236, to: 245 }),
      stored(6, 'decision.open', 'OD-D236', { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' }),
      stored(7, 'decision.answer', 'OD-D236', { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, { source: 'transcribed' }),
    ];
    const reopen = { type: 'finding.reopen', subject: 'DD-300', payload: { assignees: [B], decision: 'OD-D236' } };
    const deferred = [...opened, confirm('defers')];
    expect(fj(opened, reopen)).toBe('finding-not-deferred');
    expect(fj(deferred, reopen)).toBe('decision-unanswered');
    expect(fj([...deferred, ...decided], reopen)).toBeNull();
    expect(fj([...deferred, ...decided], { ...reopen, payload: { assignees: ['koine/0.3/A05/T09'], decision: 'OD-D236' } })).toBe('task-undefined');
    const note = { type: 'finding.note', subject: 'DD-300', payload: { text: 't', basis: 'koine#1' } };
    expect(fj(opened, note)).toBeNull();
    expect(fj(deferred, note)).toBeNull();
    expect(fj([...opened, confirm('absorbs')], note)).toBe('finding-disposed');
    expect(fj(leasedDDs, note)).toBe('no-such-finding');
  });
  it('the six kinds are written by the project session only; task sessions and agents draft them (发现: 由持有租约的项目会话写; review 1, H-1)', () => {
    const decided = [
      stored(5, 'id.lease', 'OD-D', { from: 236, to: 245 }),
      stored(6, 'decision.open', 'OD-D236', { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x' }),
      stored(7, 'decision.answer', 'OD-D236', { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, { source: 'transcribed' }),
    ];
    const deferred = [...opened, confirm('defers'), ...decided];
    const each: [LedgerEvent[], Parameters<typeof judge>[1]][] = [
      [leasedDDs, { type: 'finding.open', subject: 'DD-300', payload: openPl() }],
      [opened, { type: 'finding.open', subject: 'DD-300', payload: openPl({ text: '更正' }), corrects: 2 }],
      [opened, { type: 'finding.grade', subject: 'DD-300', payload: { severity: '高', basis: 'b' } }],
      [opened, { type: 'finding.assign', subject: 'DD-300', payload: { assignees: [B], basis: 'OD-D236' } }],
      [opened, { type: 'finding.transfer', subject: 'DD-300', payload: { to: 'krepi', basis: 'OD-D236' } }],
      [deferred, { type: 'finding.reopen', subject: 'DD-300', payload: { assignees: [B], decision: 'OD-D236' } }],
      [opened, { type: 'finding.note', subject: 'DD-300', payload: { text: 't', basis: 'koine#1' } }],
    ];
    for (const [events, ev] of each) {
      expect(fj(events, ev), ev.type).toBeNull();
      expect(fj(events, { ...ev, actor: task }), ev.type).toBe('not-project-session');
      expect(fj(events, { ...ev, actor: { session: 'agent', label: 'a' } }), ev.type).toBe('not-project-session');
    }
  });
  it('a correction of finding.open names the registration in force: the finding.open, its last correction or the imported row (review 1, M-1)', () => {
    const open = { type: 'finding.open', subject: 'DD-300', payload: openPl({ text: '更正' }) };
    expect(fj(opened, { ...open, corrects: 2 })).toBeNull();
    expect(fj(opened, { ...open, corrects: 1 })).toBe('not-the-registration');
    const corrected = [...opened, stored(3, 'finding.open', 'DD-300', openPl({ text: '更正' }), { corrects: 2 })];
    expect(fj(corrected, { ...open, corrects: 3 })).toBeNull();
    expect(fj(corrected, { ...open, corrects: 2 })).toBe('not-the-registration');
    const imported = [stored(1, 'genesis', 'koine', { fact: 'finding.row', value: { id: 'DD-300', table: 'open', state: 'OPEN', stage: 'koine/0.3', assignees: [A], cells: [] }, source: 's' }, { mode: 'derived', source: 'importer' })];
    expect(fj(imported, { ...open, corrects: 1 })).toBeNull();
    expect(fj(imported, { ...open, corrects: 2 })).toBe('not-the-registration');
  });
  it('a plan view that has not read the task\'s stage says so (review 1, M-4)', () => {
    const why = (plan: GuardContext['plan'], ev: Parameters<typeof judge>[1], events: LedgerEvent[]) => {
      const ctx: GuardContext = { spec, state: replay(spec, events), plan, effectivity: sampleEffectivity({ koine: '影子' }), writer: 'koine' };
      return guard(ctx, { project: 'koine', mode: 'shadow', source: 'session', actor: { session: 'project', label: 'x' }, ...ev })?.reason;
    };
    const next = { type: 'finding.assign', subject: 'DD-300', payload: { assignees: ['koine/0.4/A00/T00'], basis: 'OD-D236' } };
    const read = { ...samplePlan({ defined: [A] }), taskDefined: (t: string) => (t.startsWith('koine/0.3/') ? t === A : undefined), stageRead: (st: string) => st === 'koine/0.3' };
    expect(why(read, next, opened)).toBe('whether koine/0.4/A00/T00 is defined in the plan is not known: stage koine/0.4 is not in the plan view');
    expect(why(read, { ...next, payload: { assignees: ['koine/0.3/A05/T09'], basis: 'OD-D236' } }, opened)).toBe('koine/0.3/A05/T09 is not defined in the plan');
    const unwired = { ...samplePlan(), taskDefined: () => undefined };
    expect(why(unwired, next, opened)).toBe('whether koine/0.4/A00/T00 is defined in the plan is not known (the plan view is not wired)');
    // the task guards too: a batch of a task whose stage the view did not read
    const T4 = 'koine/0.4/A00/T00';
    const started4 = [
      stored(1, 'claim.propose', T4, { claim: 'start', record: 'progress/history/koine/x.md', values: {} }),
      stored(2, 'claim.confirm', T4, { claim: 'start', record: 'progress/history/koine/x.md', values: {}, commit: COMMIT }, { source: 'reconciler' }),
    ];
    const none = { inActiveSlot: () => undefined, dependenciesComplete: () => undefined, previousRecordMerged: () => undefined, stageClosed: () => undefined, stageRead: (st: string) => st === 'koine/0.3' };
    expect(why(none, { type: 'batch.open', subject: T4, payload: { batch: 1, criteria: [] } }, started4)).toBe(`whether ${T4}'s last record is merged is not known: stage koine/0.4 is not in the plan view`);
  });
  it('a shadow trial reads a finding only main holds, as the projection copies it', () => {
    const inMain = [stored(1, 'id.lease', 'DD', { from: 300, to: 309 }, { mode: 'ledger' }), stored(2, 'finding.open', 'DD-300', openPl(), { mode: 'ledger' })];
    expect(fj(inMain, { type: 'finding.grade', subject: 'DD-300', payload: { severity: '高', basis: 'b' } })).toBeNull();
    expect(fj(inMain, { type: 'finding.grade', subject: 'DD-300', payload: { severity: '高', basis: 'b' }, mode: 'ledger' })).toBeNull();
  });
});
