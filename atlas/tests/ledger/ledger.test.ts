// The ledger's form, JCS, chain and projection on the TypeScript side (koine/0.3/A05/T00 batch 1,
// D1; the server's side is atlas/deploy/tests/test_ledger.py). The samples under
// tests/fixtures/ledger/ are what ledger/fixtures.ts gives (`npm run ledger:fixtures`); the Python
// tests read the same files, so the two languages agree byte for byte.
//
// Fixtures: tests/fixtures/ledger/*.json; the ledger spec of tests/fixtures/lib/metadata.md.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chainError, eventHash } from '../../ledger/hash.ts';
import {
  boardFixture, edgeFixture, eventChain, fixtureText, jcsCases, linesFixtureText, projectionFixture, randomChain, RANDOM_COUNT, RANDOM_SEED, sortFixture,
  validateCases, writerEvent, type JcsCase, type ValidateCase,
} from '../../ledger/fixtures.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import { kindsWithResults, ledgerSpec, serverSpec } from '../../ledger/spec-json.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import { JcsError, jcs } from '../../shared/ledger/jcs.ts';
import { ENVELOPE, FINDING_KIND, FINDING_KINDS, KINDS, kindOf } from '../../shared/ledger/kinds.ts';
import { FactsIndexer, factsIndex, type FactsIndex } from '../../shared/ledger/facts.ts';
import { applyEvent, byCodePoint, cloneProjection, emptyProjection, floorAfterRollback, laDay, paint, replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { deeperThan, validateEvent } from '../../shared/ledger/validate.ts';
import { voidDrafts } from '../../ledger/rollback/rollback.ts';
import { stopUntils } from '../../shared/ledger/wait.ts';

const read = (name: string) => readFileSync(new URL(`../fixtures/ledger/${name}`, import.meta.url), 'utf8');
const spec = ledgerSpec(tableSpec()!);
const fileSpec = JSON.parse(read('spec.json')) as LedgerSpec;
const events = JSON.parse(read('events.json')) as LedgerEvent[];

describe('the fixture files are what the code gives', () => {
  it('spec.json is the ledger spec of the fixture metadata.md (one definition, read by the server)', () => {
    expect(read('spec.json')).toBe(fixtureText(spec));
    expect(read('server-shapes.json')).toBe(fixtureText(serverSpec(spec).shapes));
  });
  it('jcs.json, validate.json, events.json and projection.json', () => {
    expect(read('jcs.json')).toBe(fixtureText(jcsCases()));
    expect(read('validate.json')).toBe(fixtureText(validateCases(spec)));
    expect(read('events.json')).toBe(fixtureText(eventChain(spec)));
    expect(read('projection.json')).toBe(fixtureText(projectionFixture(spec, eventChain(spec))));
  });
  it('random.json, board-view.json, projection-edge.json and sort.json', () => {
    const chain = randomChain(spec);
    expect(read('random.json')).toBe(linesFixtureText({ seed: RANDOM_SEED, count: RANDOM_COUNT, events: chain, ...projectionFixture(spec, chain) }));
    expect(read('board-view.json')).toBe(fixtureText(boardFixture(spec, eventChain(spec), chain)));
    expect(read('projection-edge.json')).toBe(fixtureText(edgeFixture(spec)));
    expect(read('sort.json')).toBe(fixtureText(sortFixture()));
  });
});

describe('ledger spec', () => {
  it('carries the definition of kinds.ts unchanged, the claims\' result made the spec\'s results but NOT RUN and the findings\' severity its 严重度', () => {
    expect(fileSpec.kinds).toEqual(kindsWithResults(['PASS', 'FAILED', 'QUALIFIED'], ['高', '中', '低', '未分级']));
    expect((fileSpec.kinds['finding.open'].payload as { fields: Record<string, unknown[]> }).fields.severity[0]).toEqual({ t: 'enum', of: ['高', '中', '低', '未分级'] });
    expect(kindsWithResults(['PASS'])['finding.grade']).toEqual(KINDS['finding.grade']);
    expect(kindsWithResults(['PASS'])['batch.open']).toEqual(KINDS['batch.open']);
    expect(fileSpec.envelope).toEqual(ENVELOPE);
  });
  it('takes project keys, prefixes and letters from the table spec, not from constants', () => {
    expect(spec.prefixes.DD).toBe('koine');
    expect(spec.prefixes['OD-K']).toBe('krepi');
    expect(new RegExp(spec.shapes.task).test('kyto/0.1/E00/T03')).toBe(true);
    expect(new RegExp(spec.shapes.task).test('kyto/0.1/F00/T03')).toBe(false);
    expect(new RegExp(spec.shapes.project).test('ktema')).toBe(true);
    expect(spec.work).toEqual({ planned: 'PLANNED', active: 'IN PROGRESS', blocked: 'BLOCKED', complete: 'COMPLETE', result: 'NOT RUN' });
    expect(spec.finding).toEqual({ open: 'OPEN', absorbed: 'ABSORBED', resolved: 'RESOLVED', transferred: 'TRANSFERRED', deferred: 'DEFERRED', unclassified: '未分级' });
    expect(new RegExp(spec.shapes.projectStage).test('krepi/0.1')).toBe(true);
    expect(new RegExp(spec.shapes.projectStage).test('0.1')).toBe(false);
    for (const b of ['OD-D236', 'progress/history/koine/2026-12-06-a03-t01-start.md', 'krepi#42']) expect(new RegExp(spec.shapes.basis).test(b)).toBe(true);
    for (const b of ['OD-Z1', 'docs/a.md', '#42', '负责人说的']) expect(new RegExp(spec.shapes.basis).test(b)).toBe(false);
  });
  it('fails when the table spec lacks a work state the projection names', () => {
    const t = tableSpec()!;
    const lacking = Object.create(t) as typeof t;
    lacking.enumeration = (vt: string) => (vt === '工作状态' ? ['PLANNED', 'COMPLETE'] : t.enumeration(vt));
    expect(() => ledgerSpec(lacking)).toThrow(/IN PROGRESS/);
  });
  it('fails when the table spec lacks a finding state or 未分级', () => {
    const t = tableSpec()!;
    for (const [vt, values, missing] of [['发现状态', ['OPEN', 'RESOLVED'], /ABSORBED/], ['严重度', ['高', '中', '低'], /未分级/]] as const) {
      const lacking = Object.create(t) as typeof t;
      lacking.enumeration = (x: string) => (x === vt ? values : t.enumeration(x));
      expect(() => ledgerSpec(lacking)).toThrow(missing);
    }
  });
  it('carries the chain keys, the first prev, the finding kinds, the main events and the depth limit', () => {
    expect(spec.chainKeys).toEqual(['seq', 'prev', 'hash']);
    expect(spec.zeroHash).toBe('0'.repeat(64));
    expect(spec.mainEvents.map(m => m.type)).toEqual(['cutover', 'rollback', 'genesis']);
    expect(spec.limits.depth).toBe(32);
  });
  it('builds from the repository\'s own metadata.md (the page the image workflow reads)', () => {
    // The one test that reads a page of this checkout rather than a fixture: the image is built from
    // it, so a change to the key tables or the enumerations that breaks the ledger spec fails here.
    const page = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const real = ledgerSpec(parseTableSpec(page, parseCtx('0'.repeat(40))).spec!);
    expect(real.kinds).toEqual(kindsWithResults(['PASS', 'FAILED', 'QUALIFIED'], ['高', '中', '低', '未分级']));
    expect(real.finding).toEqual(spec.finding);
    for (const p of ['koine', 'krepi', 'kalyx', 'kosmo', 'kyto']) expect(Object.values(real.prefixes)).toContain(p);
    expect(new RegExp(real.shapes.task).test('koine/0.3/A05/T00')).toBe(true);
  });
  it('names the six finding kinds, each with its own form; no wildcard (koine/0.3/A03/T01 no 25–31)', () => {
    expect(FINDING_KINDS.map(k => kindOf(k))).toEqual(FINDING_KINDS.map(k => KINDS[k]));
    expect(new Set(FINDING_KINDS.map(k => JSON.stringify(KINDS[k].payload))).size).toBe(6);
    for (const t of ['finding.register', 'finding.*', 'finding.', 'finding.open.x', '__proto__', 'toString']) expect(kindOf(t)).toBeUndefined();
    expect(FINDING_KINDS.every(k => new RegExp(FINDING_KIND).test(k))).toBe(true);
    expect(new RegExp(FINDING_KIND).test('finding.register')).toBe(false);
  });
});

describe('JCS', () => {
  const cases = JSON.parse(read('jcs.json')) as JcsCase[];
  it.each(cases.filter(c => !c.error).map(c => [c.name, c] as const))('%s', (_, c) => {
    expect(jcs(c.value)).toBe(c.jcs);
  });
  it.each(cases.filter(c => c.error).map(c => [c.name, c] as const))('refuses %s', (_, c) => {
    expect(() => jcs(c.value)).toThrow(JcsError);
  });
});

describe('form (validate.json)', () => {
  const cases = JSON.parse(read('validate.json')) as ValidateCase[];
  it('covers every kind of kinds.ts with a valid event', () => {
    const valid = new Set(cases.filter(c => c.status === 0).map(c => (c.event as { type: string }).type));
    expect([...valid].filter(t => Object.hasOwn(KINDS, t)).sort()).toEqual(Object.keys(KINDS).sort());
  });
  it.each(cases.map(c => [c.name, c] as const))('%s', (_, c) => {
    expect(validateEvent(fileSpec, c.event, c.chain ?? false)?.status ?? 0).toBe(c.status);
  });
  it('refuses nesting far beyond the limit without recursing (5000 and 50000 deep)', () => {
    for (const n of [5000, 50000]) {
      let v: unknown = [];
      for (let i = 0; i < n; i++) v = [v];
      expect(deeperThan(v, 32)).toBe(true);
      expect(validateEvent(fileSpec, writerEvent('genesis', 'koine', { fact: 'task.row', value: { x: v }, source: 'koine@c0ffee00:a.md:1' }, { source: 'importer', mode: 'derived' }))?.status).toBe(400);
    }
  });
});

describe('chain', () => {
  it('events.json holds every kind', () => {
    const kinds = new Set(events.map(e => e.type));
    expect([...kinds].sort()).toEqual(Object.keys(KINDS).sort());
  });
  it('each event of events.json hashes to its hash and links to the one before', () => {
    expect(chainError(events)).toBeUndefined();
    for (const ev of events) expect(eventHash(ev)).toBe(ev.hash);
  });
  it('a changed byte, a skipped seq or a broken prev is found', () => {
    const changed = structuredClone(events);
    (changed[3].payload as Record<string, unknown>).record = 'progress/history/koine/x.md';
    expect(chainError(changed)).toMatch(/event 4: hash/);
    expect(chainError(events.slice(1))).toMatch(/seq/);
    const relinked = structuredClone(events);
    relinked[5].prev = relinked[3].hash;
    expect(chainError(relinked)).toMatch(/event 6: prev/);
  });
});

describe('projection', () => {
  const fixture = JSON.parse(read('projection.json')) as { final: string; steps: string[] };
  const random = JSON.parse(read('random.json')) as { events: LedgerEvent[]; final: string; steps: string[] };
  it('the fixed-seed chain (random.json): one by one, each step is the replay of the prefix and its recorded hash', () => {
    expect(chainError(random.events)).toBeUndefined();
    const p = emptyProjection();
    random.events.forEach((ev, i) => {
      applyEvent(fileSpec, p, ev);
      const text = jcs(p);
      expect(createHash('sha256').update(text).digest('hex')).toBe(random.steps[i]);
      if (i % 50 === 49) expect(jcs(replay(fileSpec, random.events.slice(0, i + 1)))).toBe(text);
    });
    expect(jcs(p)).toBe(random.final);
    expect(jcs(replay(fileSpec, random.events))).toBe(random.final);
  });
  it('events the form check refuses still project as Python projects them, without touching Object.prototype', () => {
    const edge = JSON.parse(read('projection-edge.json')) as { events: LedgerEvent[]; final: string };
    expect(jcs(replay(fileSpec, edge.events))).toBe(edge.final);
    expect(Object.hasOwn(Object.prototype, 'floor')).toBe(false);
    const p = replay(fileSpec, edge.events);
    expect(Object.keys(p.groups.main.leases)).toEqual(['__proto__']);
    expect(Object.keys(p.groups.main.tasks['koine/0.3/A05/T00'].progress).sort()).toEqual(['D1', '__proto__']);
  });
  it('sorts by code point (sort.json), as Python does', () => {
    const sort = JSON.parse(read('sort.json')) as { input: string[]; sorted: string[] };
    expect([...sort.input].sort(byCodePoint)).toEqual(sort.sorted);
    expect(sort.sorted.indexOf('\ue000')).toBeLessThan(sort.sorted.indexOf('\u{1d11e}'));
  });
  it('a cutover, a rollback and an id.floor act on main whatever their mode', () => {
    const ev = (seq: number, type: string, subject: string, payload: Record<string, unknown>, mode: string) =>
      ({ seq, type, project: 'koine', subject, mode, payload }) as LedgerEvent;
    const p = replay(fileSpec, [
      ev(1, 'genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 10 }, source: 's' }, 'shadow'),
      ev(2, 'id.lease', 'DD', { from: 11, to: 20 }, 'ledger'),
      ev(3, 'id.lease', 'DD', { from: 21, to: 30 }, 'shadow'),
      ev(4, 'rollback', 'koine', { stage: '0.3', commit: 'c'.repeat(40) }, 'shadow'),
      ev(5, 'cutover', 'koine', { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-04' }, 'shadow'),
      ev(6, 'genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 40 }, source: 's' }, 'shadow'),
    ]);
    expect(p.groups.main.leases.DD.floor).toBe(40);
    expect(p.groups.main.cutovers.koine.state).toBe('cutover');
    expect(Object.keys(p.groups.shadow.cutovers)).toEqual([]);
    expect(Object.keys(p.groups.shadow.leases)).toEqual([]);
    expect(p.groups.main.subjects.koine).toBe(6);
  });
  it('after a rollback, the project\'s id.void acts on main (its unused leases; koine/0.3/A05/T02 no 128)', () => {
    // The session writes it while the row reads 已回退, so its mode is shadow; the leases it voids are main's.
    const ev = (seq: number, type: string, project: string, subject: string, payload: Record<string, unknown>, mode: string) =>
      ({ seq, type, project, subject, mode, payload }) as LedgerEvent;
    const p = replay(fileSpec, [
      ev(1, 'id.lease', 'koine', 'DD', { from: 11, to: 20 }, 'ledger'),
      ev(2, 'rollback', 'koine', 'koine', { stage: '0.3', commit: 'c'.repeat(40) }, 'shadow'),
      ev(3, 'id.void', 'koine', 'DD', { from: 14, to: 20 }, 'shadow'),
      // another project's void in shadow, with no rollback of its own, stays in the shadow group
      ev(4, 'id.lease', 'krepi', 'KD', { from: 1, to: 10 }, 'shadow'),
      ev(5, 'id.void', 'krepi', 'KD', { from: 1, to: 10 }, 'shadow'),
    ]);
    expect(p.groups.main.leases.DD.segments.map(s => [s.from, s.to, s.state])).toEqual([[11, 13, 'leased'], [14, 20, 'void']]);
    expect([p.groups.main.subjects.DD, p.groups.shadow.subjects.DD]).toEqual([3, undefined]);
    expect(Object.keys(p.groups.shadow.leases)).toEqual(['KD']);
    expect(p.groups.shadow.leases.KD.segments.map(s => s.state)).toEqual(['void']);
  });
  it('after a rollback, only a void of numbers main still holds leased acts on main: a trial lease and its void stay in shadow (OD-D303; koine/0.3/A05/T02 review 1 M-1)', () => {
    // 编号与租约: the trial leases do not take numbers, and the floor is the largest number the ledger handed out.
    const ev = (seq: number, type: string, subject: string, payload: Record<string, unknown>, mode: string) =>
      ({ seq, type, project: 'koine', subject, mode, payload }) as LedgerEvent;
    const events = [
      ev(1, 'genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 10 }, source: 's' }, 'ledger'),
      ev(2, 'id.lease', 'DD', { from: 11, to: 20 }, 'ledger'),
      ev(3, 'decision.open', 'DD-13', { tasks: [], criteria: [] }, 'ledger'),
      ev(4, 'rollback', 'koine', { stage: '0.3', commit: 'c'.repeat(40) }, 'shadow'),
    ];
    const drafts = voidDrafts(fileSpec, replay(fileSpec, events).groups.main, 'koine');
    expect(drafts.map(d => [d.subject, d.payload.from, d.payload.to])).toEqual([['DD', 14, 20]]);
    const p = replay(fileSpec, [
      ...events,
      ...drafts.map((d, i) => ev(5 + i, d.type, d.subject, d.payload, 'shadow')),
      // a trial in the shadow after the rollback: a lease past main's floor and a void of part of it
      ev(6, 'id.lease', 'DD', { from: 21, to: 30 }, 'shadow'),
      ev(7, 'id.void', 'DD', { from: 25, to: 30 }, 'shadow'),
      // a void reaching past the numbers main holds leased is a trial's too
      ev(8, 'id.void', 'DD', { from: 13, to: 21 }, 'shadow'),
      // a later void of numbers main still holds leased (a stage close's) acts on main
      ev(9, 'id.void', 'DD', { from: 11, to: 12 }, 'shadow'),
    ]);
    const segs = (g: 'main' | 'shadow') => p.groups[g].leases.DD.segments.map(s => `${s.from}-${s.to} ${s.state}`);
    expect(segs('main')).toEqual(['11-12 void', '13-13 leased', '14-20 void']);
    expect(floorAfterRollback(p.groups.main.leases.DD)).toBe(20);
    expect(segs('shadow')).toEqual(['13-21 void', '22-24 leased', '25-30 void']);
    expect([p.groups.main.subjects.DD, p.groups.shadow.subjects.DD]).toEqual([9, 8]);
  });
  it('criteria have three states: checked, pending and rejected; a later confirm clears a rejection', () => {
    // before the last event, the plan change's reopen
    const t = replay(fileSpec, events.slice(0, -1)).groups.main.tasks['koine/0.3/A05/T00'];
    expect([t.checked, t.pending, t.rejected]).toEqual([['D1', 'D3'], [], ['D2']]);
  });
  it('a reopen confirmed by the reconciler takes the criteria it names back to unchecked, only on the task it is about (koine/0.3/A05/T01 inventory no 11, 29)', () => {
    const last = events[events.length - 1];
    expect([last.type, (last.payload as Record<string, unknown>).claim]).toEqual(['claim.confirm', 'merged']);
    const g = replay(fileSpec, events).groups.main;
    expect(g.tasks['koine/0.3/A05/T00'].checked).toEqual(['D3']);
    expect(g.tasks['koine/0.3/A05/T00'].rejected).toEqual(['D2']);
    expect(g.tasks['koine/0.3/A05/T01'].checked).toEqual(['D1']);
    // checked again by a later record (the last confirmation on the task before the reopen)
    const before = [...events.slice(0, -1)].reverse().find(e => e.type === 'claim.confirm' && e.subject === 'koine/0.3/A05/T00')!;
    const again = { ...before, seq: events.length + 1 } as LedgerEvent;
    const again2 = { ...again, payload: { claim: 'checked', record: 'progress/history/koine/2026-12-08-a05-t00-batch3.md', values: { criteria_checked: ['D1'] }, commit: 'c'.repeat(40) } } as LedgerEvent;
    expect(replay(fileSpec, [...events, again2]).groups.main.tasks['koine/0.3/A05/T00'].checked).toEqual(['D1', 'D3']);
  });
  it('the importer\'s facts named after a kind act as that kind; removed undoes them (koine/0.3/A05/T02 no 13, 16, 17)', () => {
    const g = replay(fileSpec, events).groups.main;
    const { seq: _s, ...slots } = g.slots.kyto['0.1'];
    expect(slots).toEqual({ slots: 2, decision: 'OD-M12', date: '2026-12-05' });
    // N preset for 0.4 while 0.3 runs: each stage keeps its own (DD-233; review 1, M-2).
    expect(Object.keys(g.slots.koine).map(s => [s, g.slots.koine[s].slots])).toEqual([['0.3', 4], ['0.4', 2]]);
    expect(g.decisions['OD-D230'].state).toBe('answered');
    expect(Object.hasOwn(g.decisions, 'OD-D246')).toBe(false);
    expect([g.tasks['koine/0.3/C00/T05'].stopped, g.tasks['koine/0.3/C00/T05'].work]).toEqual([false, 'PLANNED']);
    expect([g.tasks['koine/0.3/C00/T04'].paused, g.tasks['koine/0.3/C00/T04'].work]).toEqual([true, 'BLOCKED']);
    expect(g.tasks['koine/0.3/G00/T04'].wait).toEqual({ reason: 'owner-decision', criteria: [], on: '—', until: '—' });
    // the stop's until is read by the one copy that reads stops (wait.ts), the imported one too
    const stop = { seq: events.length + 1, type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', payload: { fact: 'task.stop', value: { task: 'koine/0.3/C00/T05', record: 'r', rule: '—', until: '—' }, source: 's' } } as LedgerEvent;
    expect(stopUntils(fileSpec, [...events, stop]).get('koine/0.3/C00/T05')).toBe('—');
    expect(stopUntils(fileSpec, events).has('koine/0.3/C00/T05')).toBe(false);
  });
  it('a count keyed by a criterion reference is the named task\'s; a close claim carries the result (DD-209)', () => {
    const g = replay(fileSpec, events).groups.main;
    expect(g.tasks['koine/0.3/A05/T00'].progress).toEqual({ D1: '41/41', D5: '1/6' });
    expect(g.tasks['koine/0.3/A05/T01'].progress).toEqual({ D2: '3/9' });
    expect(g.tasks['koine/0.3/A05/T00'].result).toBe('PASS');
    expect(Object.keys(g.tasks['koine/0.3/A05/T01'])).not.toContain('verdict');
  });
  it('a shadow trial\'s acknowledgement of a notice in main stays in the shadow group, dropped at the cutover; criteria_others marks the task each names (review M7, verification N2)', () => {
    const p = replay(fileSpec, events);
    expect(p.groups.main.notices['46'].acked).toEqual([]);
    expect(p.groups.shadow.acks['46']).toEqual(['krepi']);
    const cut = { seq: events.length + 1, type: 'cutover', project: 'krepi', subject: 'krepi', mode: 'shadow', payload: { stage: '0.1', commit: 'c'.repeat(40), deadline: '2027-01-04' } } as LedgerEvent;
    const after = replay(fileSpec, [...events, cut]);
    expect(Object.keys(after.groups.shadow.acks)).toEqual([]);
    expect(after.groups.main.notices['46'].acked).toEqual([]);
    expect(p.groups.main.tasks['koine/0.3/A05/T01'].checked).toEqual(['D1']);
    expect(replay(fileSpec, events.slice(0, -1)).groups.main.tasks['koine/0.3/A05/T00'].checked).toEqual(['D1', 'D3']);
  });
  it('a project\'s trial acknowledgements of other projects\' shadow notices go at its cutover (verification r2)', () => {
    const ev = (seq: number, type: string, subject: string, payload: Record<string, unknown>, project: string) => ({ seq, type, project, subject, mode: 'shadow', payload }) as LedgerEvent;
    const events2 = [
      ev(1, 'notice.send', 'koine', { to: ['krepi', 'kalyx'], about: 'a', kind: 'consult' }, 'koine'),
      ev(2, 'notice.ack', 'krepi', { notice: 1, from: 'krepi', summary: 's' }, 'krepi'),
      ev(3, 'notice.ack', 'kalyx', { notice: 1, from: 'kalyx', summary: 's' }, 'kalyx'),
    ];
    expect(replay(fileSpec, events2).groups.shadow.notices['1'].acked).toEqual(['kalyx', 'krepi']);
    const cut = ev(4, 'cutover', 'krepi', { stage: '0.1', commit: 'c'.repeat(40), deadline: '2027-01-04' }, 'krepi');
    expect(replay(fileSpec, [...events2, cut]).groups.shadow.notices['1'].acked).toEqual(['kalyx']);
  });
  it('replaying events.json gives projection.json', () => {
    expect(jcs(replay(fileSpec, events))).toBe(fixture.final);
  });
  it('applying events one by one gives the same text as replaying the prefix', () => {
    const p = emptyProjection();
    events.forEach((ev, i) => {
      applyEvent(fileSpec, p, ev);
      expect(jcs(p)).toBe(jcs(replay(fileSpec, events.slice(0, i + 1))));
    });
  });
  it('a cutover drops what the shadow group holds of the project, and nothing else', () => {
    const p = replay(fileSpec, events);
    expect(Object.keys(p.groups.shadow.leases)).toEqual(['KD']);
    expect(Object.keys(p.groups.shadow.tasks)).toEqual(['krepi/0.1/F03/T05']);
  });
  it('a rollback raises the floor to the largest number ever leased, voided included', () => {
    const p = replay(fileSpec, events);
    expect(p.groups.main.leases.DD.floor).toBe(219);
    expect(p.groups.main.leases['OD-D'].floor).toBe(245);
  });
  it('paint keeps segments sorted and disjoint', () => {
    let s = paint([], 1, 10, 'leased', 1);
    s = paint(s, 4, 6, 'returned', 2);
    s = paint(s, 5, 12, 'leased', 3);
    expect(s).toEqual([
      { from: 1, to: 3, state: 'leased', seq: 1 },
      { from: 4, to: 4, state: 'returned', seq: 2 },
      { from: 5, to: 12, state: 'leased', seq: 3 },
    ]);
  });
});

describe('DD-217: the projection and the index kept event by event are a replay\'s (koine/0.3/A03/T01 inventory no 88)', () => {
  // The random chain, then imported facts it lacks (a wait, a stop and a pause set and removed, a
  // finding row open then closed, the slots of a status page), so the index's genesis side is read too.
  const chain = randomChain(spec);
  const last = chain[chain.length - 1];
  const task = 'koine/0.3/A03/T01';
  const facts: [string, Record<string, unknown>][] = [
    ['wait.set', { task, reason: 'decision', criteria: ['D1'], on: 'OD-D301', until: '—' }],
    ['task.stop', { task, until: '—' }],
    ['task.pause', { task }],
    ['finding.row', { id: 'DD-900', table: 'open', state: 'OPEN', stage: 'koine/0.3', assignees: [task] }],
    ['slots.set', { slots: 2, decision: 'OD-D1', date: '2026-12-01', page: 'progress/projects/koine-0.3.md' }],
    ['wait.set', { task, removed: true }],
    ['finding.row', { id: 'DD-900', table: 'closed', state: 'ABSORBED', stage: 'koine/0.3', assignees: [task] }],
    ['task.stop', { task, removed: true }],
  ];
  const all: LedgerEvent[] = [
    ...chain,
    ...facts.map(([fact, value], i) => ({
      seq: last.seq + 1 + i, id: `dd217-${i}`, type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer',
      actor: last.actor, at: last.at, payload: { fact, value, source: 'koine@3942d0bf:progress/projects/koine-0.3.md:1' },
    }) as unknown as LedgerEvent),
  ];
  const plain = (ix: FactsIndex) => jcs({
    stopUntil: [...ix.stopUntil].sort(), waitSeq: [...ix.waitSeq].sort(), merged: [...ix.merged].sort(),
    claims: [...ix.claims].map(([k, v]) => [k, [...v].sort()]).sort(), findings: [...ix.findings].sort(),
  } as unknown as Parameters<typeof jcs>[0]);

  it('a copy taken at any seq, with the later events applied to it, is the replay of them all, key for key; the copy leaves the original as it was', () => {
    const kept = emptyProjection();
    const whole = jcs(replay(spec, all) as unknown as Parameters<typeof jcs>[0]);
    for (let k = 0; k <= all.length; k++) {
      if (k > 0) applyEvent(spec, kept, all[k - 1]);
      if (k % 17 !== 0 && k !== all.length) continue;
      const before = jcs(kept as unknown as Parameters<typeof jcs>[0]);
      const copy = cloneProjection(kept);
      for (const ev of all.slice(k)) applyEvent(spec, copy, ev);
      expect(jcs(copy as unknown as Parameters<typeof jcs>[0])).toBe(whole);
      expect(jcs(kept as unknown as Parameters<typeof jcs>[0])).toBe(before);
      expect(before).toBe(jcs(replay(spec, all.slice(0, k)) as unknown as Parameters<typeof jcs>[0]));
      // The copy's maps keep no prototype, as a replay's (a subject named like Object's keys is a key).
      expect(Object.getPrototypeOf(copy.groups.main.tasks)).toBeNull();
    }
  });
  it('the index kept event by event is factsIndex of the events so far, at every seq; a copy goes on alone', () => {
    const kept = new FactsIndexer(spec);
    for (let k = 1; k <= all.length; k++) {
      kept.add(all[k - 1]);
      if (k % 13 !== 0 && k < chain.length) continue;
      expect(plain(kept.index())).toBe(plain(factsIndex(spec, all.slice(0, k))));
      const copy = kept.clone();
      for (const ev of all.slice(k)) copy.add(ev);
      expect(plain(copy.index())).toBe(plain(factsIndex(spec, all)));
      expect(plain(kept.index())).toBe(plain(factsIndex(spec, all.slice(0, k))));
    }
    // The facts imported last are in it: the wait and the stop removed, the pause in force, the finding closed.
    const ix = factsIndex(spec, all);
    expect([ix.waitSeq.has(task), ix.stopUntil.has(task)]).toEqual([false, false]);
    expect(ix.findings.get('koine')?.find(f => f.id === 'DD-900')).toMatchObject({ open: false });
  });
  it('an index taken earlier does not change when events come later', () => {
    const kept = new FactsIndexer(spec);
    for (const ev of all.slice(0, chain.length + 1)) kept.add(ev);
    const then = kept.index();
    const text = plain(then);
    for (const ev of all.slice(chain.length + 1)) kept.add(ev);
    expect(plain(then)).toBe(text);
  });
});

describe('findings (发现; koine/0.3/A03/T01 no 25–33): the six kinds and the claims in the projection', () => {
  const A = 'koine/0.3/A05/T00';
  const b1 = 'progress/history/koine/2026-12-06-a05-t00-batch1.md';
  const at = (seq: number) => replay(fileSpec, events.slice(0, seq));
  const seqOf = (type: string, subject: string, nth = 1) => events.filter(e => e.type === type && e.subject === subject)[nth - 1].seq;
  const ev = (seq: number, type: string, subject: string, payload: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    ({ seq, type, project: 'koine', subject, mode: 'ledger', at: '2026-12-05T04:00:00Z', payload, ...extra }) as unknown as LedgerEvent;

  it('a finding registered, graded, assigned, noted, deferred, reopened, rejected by a task and resolved (events.json)', () => {
    const f = replay(fileSpec, events).groups.main.findings['DD-205'];
    expect(f).toMatchObject({ stage: 'koine/0.3', date: '2026-12-05', severity: '高', state: 'RESOLVED', origin: 'koine/0.3/A05/T00 批 1', text: '节导言没有渲染', from_id: null, pending: [] });
    // the start record's rejects took A out; the reopen had set both
    expect(f.assignees).toEqual(['koine/0.3/A05/T01']);
    // the note: the day of `at` (05:06 UTC on 2026-12-05) in America/Los_Angeles
    expect(f.suggestion).toBe('建议改归 koine/0.3/A05/T01；补记（2026-12-04，koine#1036）：复核时补的依据');
    expect(at(seqOf('claim.confirm', 'DD-205')).groups.main.findings['DD-205'].state).toBe('DEFERRED');
    expect(at(seqOf('finding.reopen', 'DD-205')).groups.main.findings['DD-205']).toMatchObject({ state: 'OPEN', assignees: [A, 'koine/0.3/A05/T01'] });
  });
  it('a claimed disposition is pending until confirmed or rejected', () => {
    const proposed = seqOf('claim.propose', 'DD-205');
    expect(at(proposed).groups.main.findings['DD-205']).toMatchObject({ state: 'OPEN', pending: [`resolves ${b1}`] });
    expect(at(proposed + 1).groups.main.findings['DD-205']).toMatchObject({ state: 'OPEN', pending: [] });
    expect(at(seqOf('claim.propose', 'DD-205', 2)).groups.main.findings['DD-205'].pending).toEqual([`resolves ${b1}`]);
  });
  it('a transfer to two projects: received by krepi (from), kalyx\'s number by a correction, then TRANSFERRED', () => {
    expect(at(seqOf('finding.transfer', 'DD-206')).groups.main.findings['DD-206']).toMatchObject({ state: 'OPEN', to_project: ['krepi', 'kalyx'], to_id: ['-', '-'] });
    const received = at(seqOf('finding.open', 'KD-300')).groups.main.findings;
    expect(received['DD-206']).toMatchObject({ state: 'OPEN', to_id: ['KD-300', '-'] });
    expect(received['KD-300']).toMatchObject({ state: 'OPEN', from_id: 'DD-206', stage: 'krepi/0.1', assignees: ['krepi/0.1/F03/T05'] });
    expect(replay(fileSpec, events).groups.main.findings['DD-206']).toMatchObject({ state: 'TRANSFERRED', to_id: ['KD-300', 'CD-40'] });
  });
  it('a shadow trial on a finding only main holds acts on its own copy; a cutover drops it', () => {
    const p = replay(fileSpec, events);
    expect(p.groups.main.findings['DD-206'].severity).toBe('中');
    expect(p.groups.shadow.findings['DD-206']).toMatchObject({ severity: '低', state: 'TRANSFERRED', to_id: ['KD-300', 'CD-40'] });
    const cut = ev(events.length + 1, 'cutover', 'koine', { stage: '0.3', commit: 'c'.repeat(40), deadline: '2027-01-04' });
    expect(Object.keys(replay(fileSpec, [...events, cut]).groups.shadow.findings)).toEqual([]);
  });
  it('a shadow correction of a finding only main holds corrects a copy: the state and the assignees stay, the correction is the registration in force (review 1, M-1)', () => {
    const p = replay(fileSpec, events);
    const fix = events.find(e => e.type === 'finding.open' && e.subject === 'DD-205' && e.corrects !== undefined)!;
    expect([fix.mode, fix.corrects]).toEqual(['shadow', seqOf('finding.open', 'DD-205')]);
    const main = p.groups.main.findings['DD-205'];
    expect(main).toMatchObject({ state: 'RESOLVED', assignees: ['koine/0.3/A05/T01'], severity: '高', text: '节导言没有渲染', registered: fix.corrects });
    expect(main.notes).toBe('；补记（2026-12-04，koine#1036）：复核时补的依据');
    // the registration's fields corrected (the severity it wrote too), the notes appended again
    expect(p.groups.shadow.findings['DD-205']).toEqual({ ...main, text: '节导言没有渲染（更正）', severity: '中', seq: fix.seq, registered: fix.seq });
    // the same in main: a correction keeps what came after and is the registration in force; a corrects that is no safe integer registers again
    const open = ev(1, 'finding.open', 'DD-1', { stage: 'koine/0.3', date: '2026-12-01', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A] });
    const defer = ev(2, 'claim.confirm', 'DD-1', { claim: 'finding', record: b1, values: { defers: ['DD-1'] }, commit: 'c'.repeat(40) });
    const note = ev(3, 'finding.note', 'DD-1', { text: '补', basis: 'koine#1' });
    const again = (corrects: unknown) => replay(fileSpec, [open, defer, note, ev(4, 'finding.open', 'DD-1', { text: 't2', suggestion: 's2', assignees: [] }, { corrects })]).groups.main.findings['DD-1'];
    expect(again(1)).toMatchObject({ state: 'DEFERRED', assignees: [A], text: 't2', suggestion: 's2；补记（2026-12-04，koine#1）：补', registered: 4 });
    for (const odd of [1.5, 2 ** 60, '1']) expect(again(odd), String(odd)).toMatchObject({ state: 'OPEN', assignees: [], suggestion: 's2', notes: '', registered: 4 });
  });
  it('an imported row is read from its values and cells, the grade prefix taken off the text', () => {
    expect(replay(fileSpec, events).groups.main.findings['DD-190']).toMatchObject({
      state: 'OPEN', severity: '中', text: '导入的行', suggestion: '建议改归 koine/0.3/A05/T01', assignees: [A], origin: 'koine/0.3/A05/T00 批 1',
    });
  });
  it('the states a disposition moves from: absorbs and defers only OPEN, resolves OPEN or DEFERRED; a corrected open keeps what came after', () => {
    const open = ev(1, 'finding.open', 'DD-1', { stage: 'koine/0.3', date: '2026-12-01', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A] });
    const claim = (seq: number, key: string, extra: Record<string, unknown> = {}) =>
      ev(seq, 'claim.confirm', 'DD-1', { claim: 'finding', record: b1, values: { [key]: ['DD-1'], ...extra }, commit: 'c'.repeat(40) });
    const state = (...rest: LedgerEvent[]) => replay(fileSpec, [open, ...rest]).groups.main.findings['DD-1'];
    expect(state(claim(2, 'defers'), claim(3, 'absorbs')).state).toBe('DEFERRED');
    expect(state(claim(2, 'defers'), claim(3, 'resolves')).state).toBe('RESOLVED');
    expect(state(claim(2, 'absorbs'), claim(3, 'resolves')).state).toBe('ABSORBED');
    expect(state(claim(2, 'rejects', { task: A })).assignees).toEqual([]);
    expect(state(claim(2, 'rejects')).assignees).toEqual([A]);
    const corrected = state(claim(2, 'defers'), ev(3, 'finding.open', 'DD-1', { stage: 'koine/0.3', date: '2026-12-02', severity: '高', origin: 'o', text: 't2', suggestion: 's', assignees: [] }, { corrects: 1 }));
    expect(corrected).toMatchObject({ state: 'DEFERRED', assignees: [A], severity: '高', date: '2026-12-02', text: 't2' });
    // a claim on another finding, or naming another finding, changes nothing
    expect(state(ev(2, 'claim.confirm', 'DD-1', { claim: 'finding', record: b1, values: { resolves: ['DD-2'] }, commit: 'c'.repeat(40) })).state).toBe('OPEN');
  });
  it('laDay is the America/Los_Angeles day of the time zone database, hour by hour across 2007–2030 and on each edge of daylight time', () => {
    const tz = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' });
    const iso = (t: number) => `${new Date(t).toISOString().slice(0, 19)}Z`;
    for (let t = Date.UTC(2007, 0, 1); t < Date.UTC(2031, 0, 1); t += 3_600_000 * 7 + 60_000 * 13) expect(laDay(iso(t))).toBe(tz.format(t));
    for (let y = 2007; y <= 2030; y++) {
      for (const day of [7, 8, 9, 10, 11, 12, 13, 14, 15]) for (const h of [6, 7, 8, 9, 10, 11]) for (const s of [-1, 0]) {
        const t = Date.UTC(y, 2, day, h) + s * 1000;
        expect(laDay(iso(t))).toBe(tz.format(t));
      }
      for (const day of [1, 2, 3, 4, 5, 6, 7, 8]) for (const h of [6, 7, 8, 9, 10]) for (const s of [-1, 0]) {
        const t = Date.UTC(y, 10, day, h) + s * 1000;
        expect(laDay(iso(t))).toBe(tz.format(t));
      }
    }
    for (const bad of ['2006-07-01T12:00:00Z', '2026-02-29T12:00:00Z', '2026-12-05T24:00:00Z', '2026-12-05T12:00:60Z', '2026-12-05T12:00:00+00:00', '2026-12-05', 20261205, null]) expect(laDay(bad)).toBe('');
  });
});
