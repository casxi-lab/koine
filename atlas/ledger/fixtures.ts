// The ledger's cross-language samples under tests/fixtures/ledger/ (`npm run ledger:fixtures`
// writes them, tests/ledger/ledger.test.ts checks the files equal what this module gives, and
// atlas/deploy/tests/test_ledger.py checks the Python server against the same files):
// - spec.json: the ledger spec of tests/fixtures/lib/metadata.md;
// - jcs.json: values and their JCS text and SHA-256, or the refusal;
// - validate.json: events and the status the form check gives (0 accepted, 400 or 413), each the
//   status the case was written for (validateCases throws when the TypeScript check disagrees);
// - events.json: a chain of stored events over every kind, with seq, prev and hash;
// - projection.json: the JCS text of their projection, and the SHA-256 of the projection after
//   each event.

import { createHash } from 'node:crypto';
import { JcsError, jcs } from '../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../shared/ledger/kinds.ts';
import { applyEvent, emptyProjection, groupOf, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { validateEvent } from '../shared/ledger/validate.ts';
import { eventHash } from './hash.ts';

const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const sig = (seed: string) => createHash('sha512').update(seed).digest('base64');
const COMMIT = 'c0ffee'.padEnd(40, '0');
const SHA = 'ab'.repeat(32);

export interface JcsCase { name: string; value: unknown; jcs?: string; sha256?: string; error?: boolean }

export function jcsCases(): JcsCase[] {
  const cases: [string, unknown][] = [
    ['keys sorted by UTF-16 code unit', { b: 1, a: { d: [3, 2, 1], c: null }, B: true, _: false, '10': 0, '9': 0 }],
    ['non-ASCII keys of the BMP', { 中: 1, é: 2, z: 3, Ā: 4 }],
    ['strings: controls, quotes, backslash, line separators, DEL', { s: 'a"b\\c\n\t\r\b\f\u0001\u001f  \u007f/' }],
    ['strings: CJK and a character above the BMP', { s: '台账 𝄞 ok' }],
    ['integers at the limits', { max: 2 ** 53 - 1, min: -(2 ** 53 - 1), zero: 0, neg: -7 }],
    ['empty containers', { a: [], o: {}, s: '' }],
    ['nested lists', [[1, [2, [3, {}]]], 'x']],
  ];
  const refused: [string, unknown][] = [
    ['a fraction', { x: 1.5 }],
    ['an integer beyond 2^53', { x: 2 ** 53 }],
    ['a key above the BMP', { '𝄞': 1 }],
    ['a lone surrogate', { s: 'a\ud800b' }],
  ];
  return [
    ...cases.map(([name, value]) => {
      const text = jcs(value);
      return { name, value, jcs: text, sha256: sha256(text) };
    }),
    ...refused.map(([name, value]) => {
      try {
        jcs(value);
      } catch (e) {
        if (e instanceof JcsError) return { name, value, error: true };
        throw e;
      }
      throw new Error(`jcs case "${name}" was not refused`);
    }),
  ];
}

/** A writer's event of `type` with `payload`, valid in form. */
export function writerEvent(type: string, subject: string, payload: Record<string, unknown>, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const id = `fixture-${type}-${subject}`.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 120);
  return {
    id, type, project: 'koine', subject, expect: 0, mode: 'ledger', source: 'session',
    actor: { session: 'project', label: 'calculator-12' }, at: '2026-12-05T04:00:00Z', payload, sig: sig(id), ...extra,
  };
}

const T = 'koine/0.3/A05/T00';
/** One valid event of each kind. */
export function baseEvents(): Record<string, unknown>[] {
  return [
    writerEvent('batch.open', T, { batch: 1, criteria: ['D1', 'D2'], agents: { writers: 1, reviewers: 1, verifiers: 0 } }),
    writerEvent('batch.phase', T, { batch: 1, phase: 'review', round: 1, edge: 'out' }),
    writerEvent('task.stop', T, { rule: 6, record: 'progress/history/koine/2026-12-05-a05-t00-stop.md', until: '负责人决定' }),
    writerEvent('task.resume', T, { basis: 'OD-D236' }),
    writerEvent('task.pause', T, { decision: 'OD-D236', record: 'progress/history/koine/2026-12-05-pause.md' }),
    writerEvent('task.unpause', T, { file: 'koine-03/owner-answers-od-d237.json', sha256: SHA, record: 'progress/history/koine/2026-12-05-pause.md' }),
    writerEvent('wait.set', T, { reason: 'owner-decision', criteria: ['D3'], on: 'OD-D236', until: '回答登记' }),
    writerEvent('wait.clear', T, { reason: 'owner-decision' }),
    writerEvent('slots.set', 'koine', { slots: 4, decision: 'OD-D202', date: '2026-12-04' }),
    writerEvent('slot.assign', T, { decision: 'OD-D236' }),
    writerEvent('slot.release', T, { decision: 'OD-D236' }),
    writerEvent('decision.open', 'OD-D236', { question: '批 1 用几名代理？', options: ['写作 1 + 复核 1', '先不开'], tasks: [T], criteria: [`${T}#D3`], asked_by: 'calculator-12' }),
    writerEvent('decision.answer', 'OD-D236', { answer: '写作 1 + 复核 1', answered_by: 'owner', file: 'koine-03/owner-answers-od-d236.json', sha256: SHA }, { source: 'transcribed' }),
    writerEvent('id.lease', 'DD', { from: 205, to: 214 }),
    writerEvent('id.return', 'DD', { from: 210, to: 214 }),
    writerEvent('id.void', 'OD-D', { from: 240, to: 242 }),
    writerEvent('finding.register', 'DD-205', { severity: 'medium', text: 'x' }),
    writerEvent('notice.send', T, { to: ['krepi', 'kalyx'], about: 'koine#893', kind: 'pre-merge' }),
    writerEvent('notice.ack', 'krepi', { notice: 18, from: 'krepi', summary: '已读' }),
    writerEvent('cutover', 'koine', { stage: '0.3', commit: COMMIT, deadline: '2027-01-04' }),
    writerEvent('rollback', 'koine', { stage: '0.3', commit: COMMIT }),
    writerEvent('genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 204 }, source: `koine@${COMMIT.slice(0, 8)}:progress/projects/koine-0.3.md:160` }, { source: 'importer', mode: 'derived' }),
    writerEvent('claim.propose', T, { claim: 'start', record: 'progress/history/koine/2026-12-04-a05-t00-start.md', values: {} }),
    writerEvent('claim.confirm', T, { claim: 'start', record: 'progress/history/koine/2026-12-04-a05-t00-start.md', values: {}, commit: COMMIT }, { source: 'reconciler' }),
    writerEvent('claim.reject', T, { claim: 'checked', record: 'progress/history/koine/2026-12-06-a05-t00-batch1.md', values: { criteria_checked: ['D1'] }, reason: '记录未合并' }, { source: 'reconciler' }),
    writerEvent('record.merged', 'progress/history/koine/2026-12-04-a05-t00-start.md', { commit: COMMIT }, { source: 'reconciler' }),
  ];
}

export interface ValidateCase { name: string; event: unknown; chain?: boolean; status: 0 | 400 | 413 }

const mutate = (ev: Record<string, unknown>, f: (e: Record<string, unknown>) => void): Record<string, unknown> => {
  const e = structuredClone(ev);
  f(e);
  return e;
};

export function validateCases(spec: LedgerSpec): ValidateCase[] {
  const base = baseEvents();
  const lease = base.find(e => e.type === 'id.lease')!;
  const open = base[0];
  const cases: ValidateCase[] = base.map(e => ({ name: `valid ${e.type as string}`, event: e, status: 0 }));
  const bad: [string, Record<string, unknown>, 0 | 400 | 413, boolean?][] = [
    ['writer sends seq', mutate(open, e => (e.seq = 1)), 400],
    ['writer sends hash', mutate(open, e => (e.hash = ZERO_HASH)), 400],
    ['unknown envelope key', mutate(open, e => (e.extra = 1)), 400],
    ['missing sig', mutate(open, e => delete e.sig), 400],
    ['sig of 63 bytes', mutate(open, e => (e.sig = 'A'.repeat(84) + 'A=')), 400],
    ['sig not canonical base64', mutate(open, e => (e.sig = 'A'.repeat(85) + 'B==')), 400],
    ['unknown type', mutate(open, e => (e.type = 'batch.close')), 400],
    ['finding kind with a bad name', mutate(base[16], e => (e.type = 'finding.')), 400],
    ['project not a key', mutate(open, e => (e.project = 'nope')), 400],
    ['subject not a task', mutate(open, e => (e.subject = 'koine/0.3/A05')), 400],
    ['task of a line the project lacks', mutate(open, e => (e.subject = 'koine/0.3/F05/T00')), 400],
    ['negative expect', mutate(open, e => (e.expect = -1)), 400],
    ['mode outside the three', mutate(open, e => (e.mode = 'live')), 400],
    ['source outside the five', mutate(open, e => (e.source = 'agent')), 400],
    ['actor with an extra key', mutate(open, e => ((e.actor as Record<string, unknown>).line = 'A2')), 400],
    ['actor role other than proof', mutate(open, e => ((e.actor as Record<string, unknown>).role = 'review')), 400],
    ['at not UTC', mutate(open, e => (e.at = '2026-12-05T04:00:00+08:00')), 400],
    ['at on a day that does not exist', mutate(open, e => (e.at = '2026-02-29T00:00:00Z')), 400],
    ['payload not an object', mutate(open, e => (e.payload = [])), 400],
    ['payload lacks a key', mutate(open, e => delete (e.payload as Record<string, unknown>).criteria), 400],
    ['payload with an unknown key', mutate(open, e => ((e.payload as Record<string, unknown>).x = 1)), 400],
    ['agents of neither form', mutate(open, e => ((e.payload as Record<string, unknown>).agents = { writers: 1 })), 400],
    ['criterion key not D<n>', mutate(open, e => ((e.payload as Record<string, unknown>).criteria = ['D0'])), 400],
    ['phase outside the eight', mutate(base[1], e => ((e.payload as Record<string, unknown>).phase = 'merging')), 400],
    ['wait reason not written by wait.set', mutate(base[6], e => ((e.payload as Record<string, unknown>).reason = 'stopped')), 400],
    ['slots date that does not exist', mutate(base[8], e => ((e.payload as Record<string, unknown>).date = '2026-13-01')), 400],
    ['decision of a letter no project has', mutate(base[11], e => (e.subject = 'OD-Z1')), 400],
    ['lease to before from', mutate(lease, e => ((e.payload as Record<string, unknown>).to = 200)), 400],
    ['lease prefix of no project', mutate(lease, e => (e.subject = 'ZZ')), 400],
    ['notice to an empty list', mutate(base[17], e => ((e.payload as Record<string, unknown>).to = [])), 400],
    ['cutover commit abbreviated', mutate(base[19], e => ((e.payload as Record<string, unknown>).commit = 'c0ffee00')), 400],
    ['claim of an unknown kind', mutate(base[22], e => ((e.payload as Record<string, unknown>).claim = 'reopen')), 400],
    ['corrects zero', mutate(open, e => (e.corrects = 0)), 400],
    ['a fraction', mutate(open, e => (e.expect = 0.5)), 400],
    ['note of 300 characters', mutate(open, e => (e.note = '台'.repeat(300))), 0],
    ['note of 301 characters', mutate(open, e => (e.note = '台'.repeat(301))), 413],
    ['note of 300 characters above the BMP', mutate(open, e => (e.note = '𝄞'.repeat(300))), 0],
    ['event over 16 KiB', mutate(base[11], e => ((e.payload as Record<string, unknown>).question = 'x'.repeat(16400))), 413],
    ['batch.phase round 0', mutate(base[1], e => ((e.payload as Record<string, unknown>).round = 0)), 400],
    ['batch.phase edge outside out and back', mutate(base[1], e => ((e.payload as Record<string, unknown>).edge = 'in')), 400],
    ['task.stop rule 0', mutate(base[2], e => ((e.payload as Record<string, unknown>).rule = 0)), 400],
    ['task.resume without basis', mutate(base[3], e => delete (e.payload as Record<string, unknown>).basis), 400],
    ['task.pause with both a decision and a file', mutate(base[4], e => ((e.payload as Record<string, unknown>).file = 'x.json')), 400],
    ['task.unpause sha256 not hex', mutate(base[5], e => ((e.payload as Record<string, unknown>).sha256 = 'XY'.repeat(32))), 400],
    ['wait.clear with an unknown key', mutate(base[7], e => ((e.payload as Record<string, unknown>).since = 'x')), 400],
    ['slot.assign decision not a decision', mutate(base[9], e => ((e.payload as Record<string, unknown>).decision = 'DD-1')), 400],
    ['slot.release without decision', mutate(base[10], e => delete (e.payload as Record<string, unknown>).decision), 400],
    ['decision.open without options', mutate(base[11], e => ((e.payload as Record<string, unknown>).options = [])), 400],
    ['decision.answer sha256 too short', mutate(base[12], e => ((e.payload as Record<string, unknown>).sha256 = 'ab')), 400],
    ['id.return from 0', mutate(base[14], e => ((e.payload as Record<string, unknown>).from = 0)), 400],
    ['id.void without to', mutate(base[15], e => delete (e.payload as Record<string, unknown>).to), 400],
    ['finding payload not an object', mutate(base[16], e => (e.payload = 'x')), 400],
    ['notice.ack notice 0', mutate(base[18], e => ((e.payload as Record<string, unknown>).notice = 0)), 400],
    ['notice.ack subject not a project', mutate(base[18], e => (e.subject = 'koine/0.3/A05/T00')), 400],
    ['rollback with a deadline', mutate(base[20], e => ((e.payload as Record<string, unknown>).deadline = '2027-01-04')), 400],
    ['genesis value not an object', mutate(base[21], e => ((e.payload as Record<string, unknown>).value = 204)), 400],
    ['claim.confirm without commit', mutate(base[23], e => delete (e.payload as Record<string, unknown>).commit), 400],
    ['claim.reject without reason', mutate(base[24], e => delete (e.payload as Record<string, unknown>).reason), 400],
    ['record.merged subject not a record path', mutate(base[25], e => (e.subject = 'docs/a.md')), 400],
    ['chain keys in an import', mutate(open, e => Object.assign(e, { seq: 1, prev: ZERO_HASH, hash: ZERO_HASH })), 0, true],
    ['import without hash', mutate(open, e => Object.assign(e, { seq: 1, prev: ZERO_HASH })), 400, true],
  ];
  for (const [name, event, status, chain] of bad) cases.push({ name, event, status, ...(chain ? { chain } : {}) });
  cases.push({ name: 'not an object', event: [1], status: 400 });
  for (const c of cases) {
    const r = validateEvent(spec, c.event, c.chain ?? false);
    const got = r ? r.status : 0;
    if (got !== c.status) throw new Error(`validate case "${c.name}": written for ${c.status}, the check gives ${got} (${r?.error ?? 'accepted'})`);
  }
  return cases;
}

/** A chain of stored events over every kind (their own seq, prev and hash; `expect` as the server checks it). */
export function eventChain(spec: LedgerSpec): LedgerEvent[] {
  const A = 'koine/0.3/A05/T00';
  const B = 'krepi/0.1/F03/T05';
  const start = 'progress/history/koine/2026-12-04-a05-t00-start.md';
  const b1 = 'progress/history/koine/2026-12-06-a05-t00-batch1.md';
  const steps: [string, string, Record<string, unknown>, Record<string, unknown>?][] = [
    ['genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 204 }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:171' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'id.floor', value: { prefix: 'OD-D', max: 235 }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:152' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'task.row', value: { task: A }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:47' }, { mode: 'derived', source: 'importer' }],
    ['claim.propose', A, { claim: 'start', record: start, values: {} }],
    ['claim.confirm', A, { claim: 'start', record: start, values: {}, commit: COMMIT }, { source: 'reconciler' }],
    ['record.merged', start, { commit: COMMIT }, { source: 'reconciler' }],
    ['batch.open', A, { batch: 1, criteria: ['D1', 'D2'], agents: { total: 2 } }],
    ['batch.phase', A, { batch: 1, phase: 'implementing' }],
    ['batch.phase', A, { batch: 1, phase: 'review', round: 1, edge: 'out' }],
    ['wait.set', A, { reason: 'ci', criteria: [], on: 'koine#893', until: 'CI 结果' }],
    ['wait.clear', A, { reason: 'ci' }],
    ['id.lease', 'DD', { from: 205, to: 214 }],
    ['id.return', 'DD', { from: 210, to: 214 }],
    ['id.lease', 'OD-D', { from: 236, to: 245 }],
    ['id.void', 'OD-D', { from: 243, to: 245 }],
    ['decision.open', 'OD-D236', { question: '批 2 用几名代理？', options: ['写作 1 + 复核 1', '写作 1 + 复核 2'], tasks: [A], criteria: [`${A}#D3`], asked_by: 'calculator-12' }],
    ['decision.answer', 'OD-D236', { answer: '写作 1 + 复核 1', answered_by: 'owner', file: 'koine-03/a05-t00/owner-answers-od-d236.json', sha256: SHA }, { source: 'transcribed' }],
    ['finding.register', 'DD-205', { severity: '中' }],
    ['notice.send', A, { to: ['kalyx', 'krepi'], about: 'koine#893', kind: 'pre-merge' }],
    ['notice.ack', 'krepi', { notice: 19, from: 'krepi', summary: '已读，无异议' }, { project: 'krepi' }],
    ['notice.ack', 'kalyx', { notice: 19, from: 'kalyx', summary: '由发方转录' }, { source: 'transcribed' }],
    ['claim.propose', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D1', 'D2'] } }],
    ['claim.reject', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D2'] }, reason: '记录中 D2 未勾' }, { source: 'reconciler' }],
    ['claim.confirm', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D1'] }, commit: COMMIT }, { source: 'reconciler' }],
    ['claim.confirm', A, { claim: 'progress', record: b1, values: { criteria_progress: { D1: '41/41' } }, commit: COMMIT }, { source: 'reconciler' }],
    ['task.stop', A, { rule: 6, record: 'progress/history/koine/2026-12-07-a05-t00-stop.md', until: '负责人决定' }],
    ['task.resume', A, { basis: 'OD-D236' }],
    ['task.pause', B, { decision: 'OD-K40', record: 'progress/history/krepi/2026-12-05-pause.md' }, { project: 'krepi' }],
    ['slots.set', 'koine', { slots: 4, decision: 'OD-D202', date: '2026-12-04' }],
    ['slot.assign', B, { decision: 'OD-K40' }, { project: 'krepi' }],
    ['slot.release', B, { decision: 'OD-K40' }, { project: 'krepi' }],
    ['task.unpause', B, { file: 'krepi/owner-answers-krepi-347.json', sha256: SHA, record: 'progress/history/krepi/2026-12-05-pause.md' }, { project: 'krepi' }],
    ['id.lease', 'KD', { from: 300, to: 309 }, { mode: 'shadow', project: 'krepi' }],
    ['batch.open', B, { batch: 2, criteria: ['D1'] }, { mode: 'shadow', project: 'krepi' }],
    ['id.lease', 'DD', { from: 215, to: 224 }, { mode: 'shadow' }],
    ['batch.open', A, { batch: 2, criteria: ['D3'] }, { mode: 'shadow' }],
    ['cutover', 'koine', { stage: '0.3', commit: COMMIT, deadline: '2027-01-04' }],
    ['id.lease', 'DD', { from: 210, to: 219 }],
    ['rollback', 'koine', { stage: '0.3', commit: COMMIT }],
    ['batch.phase', A, { batch: 1, phase: 'ready' }, { corrects: 9, note: '更正第 9 个事件的阶段' }],
    ['claim.confirm', A, { claim: 'close', record: 'progress/history/koine/2026-12-08-a05-t00-close.md', values: { verdict: 'PASS' }, commit: COMMIT }, { source: 'reconciler' }],
  ];
  const events: LedgerEvent[] = [];
  const p = emptyProjection();
  let prev = ZERO_HASH;
  steps.forEach(([type, subject, payload, extra], i) => {
    const w = writerEvent(type, subject, payload, extra);
    w.id = `fixture-chain-${String(i + 1).padStart(3, '0')}`;
    w.sig = sig(w.id as string);
    w.at = `2026-12-05T04:${String(i).padStart(2, '0')}:00Z`;
    w.expect = p.groups[groupOf(w.mode as string)].subjects[subject] ?? 0;
    const ev = { ...w, seq: i + 1, prev } as Record<string, unknown>;
    ev.hash = eventHash(ev);
    prev = ev.hash as string;
    applyEvent(spec, p, ev as LedgerEvent);
    events.push(ev as LedgerEvent);
  });
  return events;
}

export interface ProjectionFixture { final: string; steps: string[] }

export function projectionFixture(spec: LedgerSpec, events: readonly LedgerEvent[]): ProjectionFixture {
  const p = emptyProjection();
  const steps: string[] = [];
  for (const ev of events) {
    applyEvent(spec, p, ev);
    steps.push(sha256(jcs(p)));
  }
  return { final: jcs(p), steps };
}

/** The text of a fixture file. */
export const fixtureText = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`;
