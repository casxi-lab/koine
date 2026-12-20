// The single record in the ledger (ADR-0083; koine/0.3/A03/T00 batch 2): the reconciler reads it as the evidence of its
// task's start, checks and COMPLETE (inventory no 30); batch.open opens batch 1 of a task whose start is pending on a
// single record, its start not effective and its record not merged, and only that batch (no 31; the task told by the
// pending start claim's path, shared/single.ts, through the facts index and the plan view); and at the merge the start's
// guard judges a single record, and a start record converted from one, on the acceptance dependencies only (no 36), the
// converted record told by the ledger's pending start on the single record's path, whose claims are rejected there and
// confirmed on the new path. The writing tool's `start` (and `submit`) refuse a start claim on a single record's path as
// `record new single` refuses the record (koine#1394 review 1 R1-1; the tool and koine of record-fixture.ts). The plans and
// events are invented; the ledger spec is the fixture's.

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { viewOn, UNKNOWN, type PlanAt } from '../../ledger/plan.ts';
import { decideMerge, emptyCarry, pendingClaims, type ReconcilePlan } from '../../ledger/reconcile/decide.ts';
import { readRecord } from '../../ledger/reconcile/records.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { guard, startGuard, type GuardEvent } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { A, samplePlan, sampleEffectivity, spec, stored } from './agent-fixture.ts';
import { DAY, removeDirs, SAMPLES, setup, T, tool } from './record-fixture.ts';
import { SINGLE_FROM } from '../../shared/single.ts';

const H = 'progress/history/koine';
const SINGLE = `${H}/2026-12-20-a05-t00-single.md`;
const START = `${H}/2026-12-20-a05-t00-start.md`;
const COMMIT = 'c'.repeat(40);
const ledger = (seq: number, type: string, subject: string, payload: Record<string, unknown>, o: Partial<LedgerEvent> = {}) => stored(seq, type, subject, payload, { mode: 'ledger', ...o });
const propose = (seq: number, claim: string, record: string, values: Record<string, unknown> = {}) => ledger(seq, 'claim.propose', A, { claim, record, values });

/** The completed single record's head (the draft stage's is its start side). */
const COMPLETE = { kind: 'single', date: '2026-12-20', task: A, baseline: ['koine@abcdef12'], denominators: { D2: 4 }, frozen: 'koine@0123abcd', batch: 1, criteria_checked: ['D1', 'D2'], criteria_progress: { D2: '4/4' }, closes: true, result: 'PASS', defers: ['DD-300'] };
const DRAFT = { kind: 'single', date: '2026-12-20', task: A, baseline: ['koine@abcdef12'], denominators: { D2: 4 } };

describe('the reconciler reads a single record (inventory no 30)', () => {
  it('as the evidence of the start, the checks, the count and the COMPLETE, and of what its disposition keys carry', () => {
    const r = readRecord(spec, SINGLE, COMPLETE);
    expect(r.claims.map(c => [c.claim, c.subject, c.values])).toEqual([
      ['start', A, {}],
      ['checked', A, { criteria_checked: ['D1', 'D2'] }],
      ['progress', A, { criteria_progress: { D2: '4/4' } }],
      ['close', A, { result: 'PASS' }],
      ['finding', 'DD-300', { defers: ['DD-300'] }],
    ]);
    // The draft stage: the start only. A close without result, or not closing, is no COMPLETE.
    expect(readRecord(spec, SINGLE, DRAFT).claims.map(c => c.claim)).toEqual(['start']);
    expect(readRecord(spec, SINGLE, { ...COMPLETE, result: undefined }).claims.map(c => c.claim)).toEqual(['start', 'checked', 'progress', 'finding']);
    // criteria_unchecked is no key of a single record (batch 1 checks every criterion): not read as a claim.
    expect(readRecord(spec, SINGLE, { ...COMPLETE, criteria_unchecked: 1 }).claims.map(c => c.claim)).not.toContain('unchecked');
  });
});

/** koine 0.3 with A first in the queue and B after it, no record merged. */
const plan = (): PlanAt => ({
  commit: 'p'.repeat(40), current: new Map([['koine', '0.3']]),
  stages: [{ project: 'koine', stage: '0.3', tasks: [{ id: A, queue: 1, deps: [], criteria: ['D1', 'D2'] }, { id: 'koine/0.3/A05/T01', queue: 2, deps: [], criteria: ['D1'] }], records: [] }],
});
const open = (batch: number): GuardEvent => ({ type: 'batch.open', subject: A, project: 'koine', mode: 'ledger', source: 'session', actor: { session: 'project', label: 'x' }, payload: { batch, criteria: [] } });
/** The guards' answer for `ev` after `events`, the plan view the agent's (viewOn) unless `view` is given. */
function judge(events: LedgerEvent[], ev: GuardEvent, view?: Parameters<typeof guard>[0]['plan']): string | null {
  const state = replay(spec, events);
  return guard({ spec, state, plan: view ?? viewOn(spec, plan(), state, events), effectivity: sampleEffectivity({ koine: '台账' }), writer: 'koine' }, ev)?.code ?? null;
}

describe('batch.open of a single record\'s task (inventory no 31)', () => {
  const single = [propose(1, 'start', SINGLE)];

  it('tells the task by its start pending on a single record\'s path: the facts index, the task\'s facts and the plan view', () => {
    const index = factsIndex(spec, single);
    expect([...index.singleStarts]).toEqual([A]);
    expect(ledgerFacts(spec, replay(spec, single).groups.main, 'koine', index, '0.3').task(A)).toMatchObject({ start: 'pending', singleStart: true });
    const view = viewOn(spec, plan(), replay(spec, single), single);
    expect([view.singleStart(A), view.singleStart('koine/0.3/A05/T01'), view.singleStart('koine/0.4/A00/T00')]).toEqual([true, false, undefined]);
    // A start record's path, or the start confirmed or rejected: not a single record's pending start.
    expect([...factsIndex(spec, [propose(1, 'start', START)]).singleStarts]).toEqual([]);
    const confirmed = [...single, ledger(2, 'claim.confirm', A, { claim: 'start', record: SINGLE, values: {}, commit: COMMIT }, { source: 'reconciler' })];
    expect([...factsIndex(spec, confirmed).singleStarts]).toEqual([]);
  });

  it('opens batch 1 on the pending start, its record not merged; batch 2 is judged as before', () => {
    expect(judge(single, open(1))).toBeNull();
    expect(judge(single, open(2))).toBe('start-not-effective');
    // Batch 1 opened: the exemption is spent, a second batch 1 or a batch 2 is judged as before.
    const opened = [...single, ledger(2, 'batch.open', A, { batch: 1, criteria: [] })];
    expect(judge(opened, open(1))).toBe('start-not-effective');
    expect(judge(opened, open(2))).toBe('start-not-effective');
    // Before batch 2 the guard refused batch 1 of the same task: the start pending on a start record's path is so still.
    expect(judge([propose(1, 'start', START)], open(1))).toBe('start-not-effective');
    // The slot is judged as for any task: A out of the slots (one slot, B assigned to it).
    const out = [...single, ledger(2, 'slots.set', 'koine', { slots: 1, decision: 'OD-D301', date: '2026-12-06', stage: '0.3' }), ledger(3, 'slot.assign', 'koine/0.3/A05/T01', { decision: 'OD-D301' })];
    expect(judge(out, open(1))).toBe('not-in-slot');
  });

  it('a plan view that cannot tell refuses; one without the reading gives no exemption', () => {
    expect(judge(single, open(1), UNKNOWN)).toBe('plan-unknown');
    expect(judge(single, open(1), samplePlan({ slots: [A], merged: [A] }))).toBe('start-not-effective');
  });
});

describe('the session\'s start on a single record\'s path, judged as record new single (koine#1394 review 1 R1-1)', () => {
  afterEach(removeDirs);
  const RECORD = `progress/history/koine/${SAMPLES.single.file}`;
  const REFUSED = `start ${T} --record ${RECORD}: a start claim on a single record's path is judged as record new single judges the record: `;

  it('refused before SINGLE_FROM (batch 3 wrote it), before an injected effective day and outside 台账; from the day on, as any start', async () => {
    const s = setup();
    const none = await tool(s, ['start', T, '--record', RECORD, '--write']);
    expect(none.code).toBe(1);
    expect(none.text).toContain(`${REFUSED}a single record is written from the effective day of S05 on (ADR-0083 decision 20), ${SINGLE_FROM}, and this one starts ${DAY}: write two records instead: record new start ${T}`);
    const before = await tool(s, ['start', T, '--record', RECORD], { singleFrom: '2026-12-08' });
    expect([before.code, before.text.includes(`(ADR-0083 decision 20), 2026-12-08, and this one starts ${DAY}: write two records instead`)]).toEqual([1, true]);
    // The earlier of the file name's date and today is judged: a record dated before the day, today on it.
    expect((await tool(s, ['start', T, '--record', RECORD.replace(DAY, '2026-12-06')], { singleFrom: DAY })).code).toBe(1);
    const shadow = await tool(setup({ state: '影子' }), ['start', T, '--record', RECORD], { singleFrom: DAY });
    expect(shadow.code).toBe(1);
    expect(shadow.text).toContain(`${REFUSED}a single record is written only for a project in 台账 (ADR-0083 decision 13); koine reads 影子`);
    expect(s.server.events).toEqual([]);
    // From the effective day on (a day injected) it is previewed and written as any start; a submit of its draft is judged so too.
    const preview = await tool(s, ['start', T, '--record', RECORD, '--json'], { singleFrom: DAY });
    expect(preview.code, preview.text).toBe(0);
    writeFileSync(path.join(s.koine, 'draft.json'), preview.out.join('\n'));
    const submitted = await tool(s, ['submit', '--draft', 'draft.json', '--write']);
    expect(submitted.code).toBe(1);
    expect(submitted.text).toContain(`${REFUSED}a single record is written from the effective day of S05 on (ADR-0083 decision 20), ${SINGLE_FROM}, and this one starts ${DAY}`);
    expect(s.server.events).toEqual([]);
    expect((await tool(s, ['submit', '--draft', 'draft.json', '--write'], { singleFrom: DAY })).code).toBe(0);
    expect(s.server.events.map(e => [e.type, e.subject, e.payload.claim, e.payload.record])).toEqual([['claim.propose', T, 'start', RECORD]]);
  });

  it('a path not ending -single.md is not judged so', async () => {
    const r = await tool(setup(), ['start', T, '--record', `progress/history/koine/${DAY}-a03-t01-start.md`, '--write']);
    expect(r.code, r.text).toBe(0);
  });
});

describe('the start\'s guard at the merge (inventory no 36)', () => {
  /** The reconciler's decision on a commit merging `head` at `path`, after `events`; A out of its slot, its dependencies COMPLETE unless said. */
  function decide(events: LedgerEvent[], path: string, head: Record<string, unknown>, o: { complete?: boolean } = {}) {
    const state = replay(spec, events);
    const view: ReconcilePlan = {
      ...samplePlan({ slots: [], complete: o.complete === false ? [] : [A], merged: [A] }),
      criteria: () => ['D1', 'D2'], cancelled: () => false, lastRecordedBatch: () => null,
    };
    const table = { effectivity: (p: string) => (p === 'koine' ? '台账' as const : undefined), stage: (p: string) => (p === 'koine' ? '0.3' : undefined) };
    const d = decideMerge({ spec, pending: pendingClaims(events), state, table, plan: view, findings: { assignees: () => undefined } }, { commit: COMMIT, readings: [{ ...readRecord(spec, path, head), basis: false }], adrs: [] }, emptyCarry());
    expect(d.kind).toBe('write');
    return d.kind === 'write' ? d.drafts.filter(x => x.type !== 'record.merged').map(x => [x.type, x.payload.claim, x.payload.record, x.payload.reason ?? '']) : [];
  }
  const START_HEAD = { kind: 'start', date: '2026-12-20', task: A, baseline: ['koine@abcdef12'], denominators: { D2: 4 } };

  it('a single record pushed out of the active slot merges, its start effective; a start record so is rejected', () => {
    // (Its finding aside: the dispositions' guard is the findings view's, which these cases do not wire.)
    expect(decide([propose(1, 'start', SINGLE)], SINGLE, { ...COMPLETE, defers: undefined })).toEqual([
      ['claim.confirm', 'start', SINGLE, ''],
      ['claim.confirm', 'checked', SINGLE, ''],
      ['claim.confirm', 'progress', SINGLE, ''],
      ['claim.confirm', 'close', SINGLE, ''],
    ]);
    expect(decide([propose(1, 'start', START)], START, START_HEAD)).toEqual([['claim.reject', 'start', START, `not-in-slot: ${A} holds no active slot`]]);
    // The acceptance dependencies are judged again all the same.
    expect(decide([propose(1, 'start', SINGLE)], SINGLE, DRAFT, { complete: false })[0]).toEqual(['claim.reject', 'start', SINGLE, `dependencies-incomplete: an acceptance dependency of ${A} is not effective COMPLETE`]);
  });

  it('a start record converted from a single record: dependencies only, confirmed on its path, the single record\'s claims rejected', () => {
    const conversion = `${SINGLE} was converted into ${START} (ADR-0083 decision 9)`;
    // The start pending on the single record's path, and a claim the session proposed there that the start record does not carry.
    const events = [propose(1, 'start', SINGLE), propose(2, 'checked', SINGLE, { criteria_checked: ['D1'] })];
    expect(decide(events, START, START_HEAD)).toEqual([
      ['claim.reject', 'start', SINGLE, `${conversion}: confirmed there`],
      ['claim.confirm', 'start', START, ''],
      ['claim.reject', 'checked', SINGLE, conversion],
    ]);
    // The start proposed again on the new path: that one is confirmed, the old one rejected.
    expect(decide([propose(1, 'start', SINGLE), propose(2, 'start', START)], START, START_HEAD)).toEqual([
      ['claim.confirm', 'start', START, ''],
      ['claim.reject', 'start', SINGLE, conversion],
    ]);
    // A single record of another task, or in another directory, is no conversion: the start record's start is judged whole.
    expect(decide([propose(1, 'start', SINGLE.replace('koine/', 'kyto/'))], START, START_HEAD)).toEqual([['claim.reject', 'start', START, `not-in-slot: ${A} holds no active slot`]]);
    // Another task's start pending on a single record in the same directory (review 1 R1-5): judged whole, that claim left alone.
    const other = ledger(1, 'claim.propose', 'koine/0.3/A05/T01', { claim: 'start', record: `${H}/2026-12-20-a05-t01-single.md`, values: {} });
    expect(decide([other], START, START_HEAD)).toEqual([['claim.reject', 'start', START, `not-in-slot: ${A} holds no active slot`]]);
    // Its dependencies judged again: rejected on the single record's path it was pending on.
    expect(decide([propose(1, 'start', SINGLE)], START, START_HEAD, { complete: false })).toEqual([
      ['claim.reject', 'start', SINGLE, `dependencies-incomplete: an acceptance dependency of ${A} is not effective COMPLETE`],
    ]);
  });

  it('startGuard: dependencies only when asked', () => {
    const view = samplePlan({ complete: [A] });
    expect(startGuard(view, A)?.code).toBe('not-in-slot');
    expect(startGuard(view, A, { dependenciesOnly: true })).toBeNull();
    expect(startGuard(samplePlan(), A, { dependenciesOnly: true })?.code).toBe('dependencies-incomplete');
  });
});
