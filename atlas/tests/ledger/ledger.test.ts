// The ledger's form, JCS, chain and projection on the TypeScript side (koine/0.3/A05/T00 batch 1,
// D1; the server's side is atlas/deploy/tests/test_ledger.py). The samples under
// tests/fixtures/ledger/ are what ledger/fixtures.ts gives (`npm run ledger:fixtures`); the Python
// tests read the same files, so the two languages agree byte for byte.
//
// Fixtures: tests/fixtures/ledger/*.json; the ledger spec of tests/fixtures/lib/metadata.md.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chainError, eventHash } from '../../ledger/hash.ts';
import { eventChain, fixtureText, jcsCases, projectionFixture, validateCases, type JcsCase, type ValidateCase } from '../../ledger/fixtures.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import { JcsError, jcs } from '../../shared/ledger/jcs.ts';
import { ENVELOPE, KINDS, kindOf } from '../../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, paint, replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';

const read = (name: string) => readFileSync(new URL(`../fixtures/ledger/${name}`, import.meta.url), 'utf8');
const spec = ledgerSpec(tableSpec()!);
const fileSpec = JSON.parse(read('spec.json')) as LedgerSpec;
const events = JSON.parse(read('events.json')) as LedgerEvent[];

describe('the fixture files are what the code gives', () => {
  it('spec.json is the ledger spec of the fixture metadata.md (one definition, read by the server)', () => {
    expect(read('spec.json')).toBe(fixtureText(spec));
  });
  it('jcs.json, validate.json, events.json and projection.json', () => {
    expect(read('jcs.json')).toBe(fixtureText(jcsCases()));
    expect(read('validate.json')).toBe(fixtureText(validateCases(spec)));
    expect(read('events.json')).toBe(fixtureText(eventChain(spec)));
    expect(read('projection.json')).toBe(fixtureText(projectionFixture(spec, eventChain(spec))));
  });
});

describe('ledger spec', () => {
  it('carries the definition of kinds.ts unchanged', () => {
    expect(fileSpec.kinds).toEqual(KINDS);
    expect(fileSpec.envelope).toEqual(ENVELOPE);
  });
  it('takes project keys, prefixes and letters from the table spec, not from constants', () => {
    expect(spec.prefixes.DD).toBe('koine');
    expect(spec.prefixes['OD-K']).toBe('krepi');
    expect(new RegExp(spec.shapes.task).test('kyto/0.1/E00/T03')).toBe(true);
    expect(new RegExp(spec.shapes.task).test('kyto/0.1/F00/T03')).toBe(false);
    expect(new RegExp(spec.shapes.project).test('ktema')).toBe(true);
    expect(spec.work).toEqual({ planned: 'PLANNED', active: 'IN PROGRESS', blocked: 'BLOCKED', complete: 'COMPLETE', verdict: 'NOT RUN' });
  });
  it('fails when the table spec lacks a work state the projection names', () => {
    const t = tableSpec()!;
    const lacking = Object.create(t) as typeof t;
    lacking.enumeration = (vt: string) => (vt === '工作状态' ? ['PLANNED', 'COMPLETE'] : t.enumeration(vt));
    expect(() => ledgerSpec(lacking)).toThrow(/IN PROGRESS/);
  });
  it('reads finding.<name> under finding.*', () => {
    expect(kindOf('finding.register')).toBe(KINDS['finding.*']);
    expect(kindOf('finding.*')).toBeUndefined();
    expect(kindOf('finding.')).toBeUndefined();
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
    const valid = new Set(cases.filter(c => c.status === 0).map(c => (c.event as { type: string }).type.replace(/^finding\..*/, 'finding.*')));
    expect([...valid].filter(t => Object.hasOwn(KINDS, t)).sort()).toEqual(Object.keys(KINDS).sort());
  });
  it.each(cases.map(c => [c.name, c] as const))('%s', (_, c) => {
    expect(validateEvent(fileSpec, c.event, c.chain ?? false)?.status ?? 0).toBe(c.status);
  });
});

describe('chain', () => {
  it('events.json holds every kind', () => {
    const kinds = new Set(events.map(e => (kindOf(e.type) === KINDS['finding.*'] ? 'finding.*' : e.type)));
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
