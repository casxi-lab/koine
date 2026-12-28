// The ledger's cross-language samples under tests/fixtures/ledger/ (`npm run ledger:fixtures`
// writes them, tests/ledger/ledger.test.ts checks the files equal what this module gives, and
// atlas/deploy/tests/test_ledger.py checks the Python server against the same files):
// - spec.json: the ledger spec of tests/fixtures/lib/metadata.md; server-shapes.json: the shapes of its form for the server's image;
// - jcs.json: values and their JCS text and SHA-256, or the refusal;
// - validate.json: events and the status the form check gives (0 accepted, 400 or 413), each the
//   status the case was written for (validateCases throws when the TypeScript check disagrees);
// - events.json: a chain of stored events over every kind, with seq, prev and hash (the findings'
//   life: registered, graded, assigned, a disposition claimed and rejected, transferred to two
//   projects and received, noted, deferred and reopened, a task rejecting it, resolved, an imported
//   row, a shadow trial on a copy);
// - projection.json: the JCS text of their projection, and the SHA-256 of the projection after
//   each event;
// - random.json: a chain of RANDOM_COUNT events drawn by a fixed-seed generator (every kind, both
//   groups, each main event (cutover, rollback, genesis id.floor) in each mode, returned and void
//   numbers, text above ASCII and above the BMP, findings received and disposed), with the same two
//   projection readings;
// - projection-edge.json: events the form check would refuse (`__proto__` keys, criteria above the
//   BMP and in U+E000–U+FFFF, findings of every odd shape, `at` on the edges of daylight time),
//   replayed directly: the two projections must still agree;
// - board-view.json: the board's part of the same (./board-view.ts; deploy/tests/test_live.py reads it): the JCS text of what
//   is kept of the projection and the last events of events.json, and the SHA-256 of the same text for random.json;
// - sort.json: strings and their order by code point (Python's order, which the projection uses).

import { createHash } from 'node:crypto';
import { JcsError, jcs } from '../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../shared/ledger/kinds.ts';
import type { Command } from '../shared/command/command.ts';
import { DISPOSITIONS, FINDING_KINDS, NOTICE_KINDS, PHASES, WAIT_REASONS } from '../shared/ledger/kinds.ts';
import { ownerEvent, voidEvent } from '../shared/ledger/owner.ts';
import { applyEvent, byCodePoint, emptyProjection, groupOf, groupOfEvent, ownerOf, replay, type LedgerEvent, type Projection } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { validateEvent } from '../shared/ledger/validate.ts';
import { boardProjection, boardRecent } from './board-view.ts';
import { eventHash, sha256 } from './hash.ts';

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

/** A command as the page makes one, with 16 bytes from `seed` for its nonce. */
export const commandFor = (kind: string, target: Command['target'], body: Command['body'], object: string, at = '2026-12-05T04:00:00Z', seed = kind): Command =>
  ({ format: 'atlas-command/1', kind, at, nonce: createHash('sha256').update(seed).digest().subarray(0, 16).toString('base64url'), target, body, object });
/** The SHA-256 of a command's text. */
export const commandDigest = (c: Command): string => sha256(jcs(c));
/** The event of a command signed with the passkey `k1`, as the ledger agent makes it, valid in form. */
export function ownerWriterEvent(c: Command, of: { project?: string; earlier?: string[] } = {}, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const { type, subject, payload, ...e } = ownerEvent(c, { digest: commandDigest(c), key: 'k1', ...of });
  return writerEvent(type, subject, payload, { ...e, source: 'signed', ...extra });
}
const BASIS = { seq: 40, commit: COMMIT };
const CREW = { agents: { writers: 1, reviewers: 1, verifiers: 0 }, tiers: { writers: '强', reviewers: '强' } };

const T = 'koine/0.3/A05/T00';
/** One valid event of each kind, and each further form of a payload. */
export function baseEvents(): Record<string, unknown>[] {
  const advance = ownerWriterEvent(ADVANCE);
  return [
    writerEvent('batch.open', T, { batch: 1, criteria: ['D1', 'D2'], agents: { writers: 1, reviewers: 1, verifiers: 0 } }),
    writerEvent('batch.phase', T, { batch: 1, phase: 'review', round: 1, edge: 'out' }),
    writerEvent('task.stop', T, { rule: 6, record: 'progress/history/koine/2026-12-05-a05-t00-stop.md', until: '负责人决定' }),
    writerEvent('task.resume', T, { basis: 'OD-D236' }),
    writerEvent('task.pause', T, { decision: 'OD-D236', record: 'progress/history/koine/2026-12-05-pause.md' }),
    writerEvent('task.unpause', T, { file: 'koine-03/owner-answers-od-d237.json', sha256: SHA, record: 'progress/history/koine/2026-12-05-pause.md' }),
    writerEvent('wait.set', T, { reason: 'owner-decision', criteria: ['D3'], on: 'OD-D236', until: '回答登记' }),
    writerEvent('wait.clear', T, { reason: 'owner-decision' }),
    writerEvent('slots.set', 'koine', { slots: 4, decision: 'OD-D202', date: '2026-12-04', stage: '0.3' }),
    writerEvent('slot.assign', T, { decision: 'OD-D236' }),
    writerEvent('slot.release', T, { decision: 'OD-D236' }),
    writerEvent('decision.open', 'OD-D236', { question: '批 1 用几名代理？', options: ['写作 1 + 复核 1', '先不开'], tasks: [T], criteria: [`${T}#D3`], asked_by: 'calculator-12' }),
    writerEvent('decision.answer', 'OD-D236', { answer: '写作 1 + 复核 1', answered_by: 'owner', file: 'koine-03/owner-answers-od-d236.json', sha256: SHA }, { source: 'transcribed' }),
    writerEvent('id.lease', 'DD', { from: 205, to: 214 }),
    writerEvent('id.return', 'DD', { from: 210, to: 214 }),
    writerEvent('id.void', 'OD-D', { from: 240, to: 242 }),
    writerEvent('finding.open', 'DD-205', { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'koine/0.3/A05/T00 批 1', text: '节导言没有渲染', suggestion: '建议改归 koine/0.3/A05/T01', assignees: [T] }),
    writerEvent('notice.send', T, { to: ['krepi', 'kalyx'], about: 'koine#893', kind: 'pre-merge' }),
    writerEvent('notice.ack', 'krepi', { notice: 18, from: 'krepi', summary: '已读' }),
    writerEvent('cutover', 'koine', { stage: '0.3', commit: COMMIT, deadline: '2027-01-04' }),
    writerEvent('rollback', 'koine', { stage: '0.3', commit: COMMIT }),
    writerEvent('genesis', 'koine', { fact: 'id.floor', value: { prefix: 'DD', max: 204 }, source: `koine@${COMMIT.slice(0, 8)}:progress/projects/koine-0.3.md:160` }, { source: 'importer', mode: 'derived' }),
    writerEvent('claim.propose', T, { claim: 'start', record: 'progress/history/koine/2026-12-04-a05-t00-start.md', values: {} }),
    writerEvent('claim.confirm', T, { claim: 'start', record: 'progress/history/koine/2026-12-04-a05-t00-start.md', values: {}, commit: COMMIT }, { source: 'reconciler' }),
    writerEvent('claim.reject', T, { claim: 'checked', record: 'progress/history/koine/2026-12-06-a05-t00-batch1.md', values: { criteria_checked: ['D1'] }, reason: '记录未合并' }, { source: 'reconciler' }),
    writerEvent('record.merged', 'progress/history/koine/2026-12-04-a05-t00-start.md', { commit: COMMIT }, { source: 'reconciler' }),
    // the other finding kinds, after the events the cases below take by index
    writerEvent('finding.grade', 'DD-205', { severity: '高', basis: '复核 1 M-2' }),
    writerEvent('finding.assign', 'DD-205', { assignees: [T], basis: 'OD-D236' }),
    writerEvent('finding.transfer', 'DD-205', { to: 'krepi', basis: 'OD-D236' }),
    writerEvent('finding.reopen', 'DD-205', { assignees: [T], decision: 'OD-D236' }),
    writerEvent('finding.note', 'DD-205', { text: '补的依据', basis: 'koine#1036' }),
    // the owner's signed commands (koine/0.4/A02/T00): an advance and that it is void, a withdrawal, an answer; what names them
    advance,
    writerEvent('owner.command', advance.id as string, voidEvent({ number: advance.id as string, digest: commandDigest(ADVANCE), key: 'k1', project: 'koine' }).payload, { source: 'signed' }),
    ownerWriterEvent(commandFor('withdraw', { command: advance.id as string }, {}, commandDigest(ADVANCE))),
    ownerWriterEvent(commandFor('answer', { decision: 'OD-D236' }, { chosen: ['先不开'], own: '下周再说' }, SHA), { project: 'koine', earlier: ['koine-20261204T0915Z'] }),
    writerEvent('batch.open', T, { batch: 2, criteria: ['D3'], ...CREW, command: advance.id }),
    writerEvent('decision.open', 'OD-D237', { question: '再问一轮', options: ['好'], tasks: [], criteria: [], asked_by: 'calculator-12', earlier: ['koine-20261204T0915Z', 'krepi-544'] }),
  ];
}
const ADVANCE = commandFor('advance', { task: T }, { action: 'open-batch', batch: 2, ...CREW, basis: BASIS }, SHA);

export interface ValidateCase { name: string; event: unknown; chain?: boolean; status: 0 | 400 | 413 }

/** Lists nested `n` deep. */
const nest = (n: number): unknown => {
  let v: unknown = [];
  for (let i = 1; i < n; i++) v = [v];
  return v;
};

const mutate = (ev: Record<string, unknown>, f: (e: Record<string, unknown>) => void): Record<string, unknown> => {
  const e = structuredClone(ev);
  f(e);
  return e;
};

export function validateCases(spec: LedgerSpec): ValidateCase[] {
  const base = baseEvents();
  const lease = base.find(e => e.type === 'id.lease')!;
  const open = base[0];
  const kind = (type: string, key?: string) => base.find(e => e.type === type && (key === undefined || Object.hasOwn(e.payload as object, key)))!;
  const pl = (e: Record<string, unknown>) => e.payload as Record<string, unknown>;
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
    ['source outside the six', mutate(open, e => (e.source = 'agent')), 400],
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
    ['event over 16 KiB in bytes, not in characters', mutate(base[3], e => ((e.payload as Record<string, unknown>).basis = '台'.repeat(6000))), 413],
    // a genesis value of a fact other than id.floor takes any object: the event, the payload, the value and the lists
    ['objects and lists nested 32 deep', mutate(base[21], e => Object.assign(e.payload as object, { fact: 'task.row', value: { x: nest(29) } })), 0],
    ['objects and lists nested 33 deep', mutate(base[21], e => Object.assign(e.payload as object, { fact: 'task.row', value: { x: nest(30) } })), 400],
    ['objects and lists nested 64 deep', mutate(base[21], e => Object.assign(e.payload as object, { fact: 'task.row', value: { x: nest(61) } })), 400],
    ['genesis id.floor with a prefix __proto__', mutate(base[21], e => ((e.payload as Record<string, Record<string, unknown>>).value.prefix = '__proto__')), 400],
    ['genesis id.floor with a negative max', mutate(base[21], e => ((e.payload as Record<string, Record<string, unknown>>).value.max = -1)), 400],
    ['genesis id.floor with another value', mutate(base[21], e => ((e.payload as Record<string, unknown>).value = { prefix: 'DD', max: 1, extra: 1 })), 400],
    ['genesis of another fact with any value', mutate(base[21], e => Object.assign(e.payload as object, { fact: 'task.row', value: { anything: [1] } })), 0],
    ['genesis source not a pinned line', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'progress/projects/koine-0.3.md')), 400],
    ['genesis source with a line range written -', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:progress/projects/koine-0.3.md:1-3')), 0],
    ['genesis source with a line range written –', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:progress/projects/koine-0.3.md:1–3')), 0],
    ['genesis source with a path outside ASCII', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:文档/台账.md:7')), 0],
    ['genesis source path with U+0085', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:a\u0085b.md:1')), 400],
    ['genesis source path with U+001C', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:a\u001cb.md:1')), 400],
    ['genesis source path with U+001F', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:a\u001fb.md:1')), 400],
    ['genesis source path with U+FEFF', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:a\ufeffb.md:1')), 400],
    ['genesis source path with a space', mutate(base[21], e => ((e.payload as Record<string, unknown>).source = 'koine@c0ffee00:a b.md:1')), 400],
    ['claim values with other keys of the record', mutate(base[22], e => ((e.payload as Record<string, unknown>).values = { closes: true, batch: 1 })), 0],
    ['claim criteria_checked above the BMP', mutate(base[22], e => ((e.payload as Record<string, unknown>).values = { criteria_checked: ['\u{1d11e}'] })), 400],
    ['claim criteria_checked in U+E000–U+FFFF', mutate(base[22], e => ((e.payload as Record<string, unknown>).values = { criteria_checked: ['\ue000'] })), 400],
    ['claim criteria_progress keyed __proto__', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = JSON.parse('{"criteria_progress":{"__proto__":"x","D1":"1/2"}}'))), 400],
    ['claim criteria_progress with a number', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { criteria_progress: { D1: 1 } })), 400],
    ['claim result NOT RUN', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { result: 'NOT RUN' })), 400],
    ['claim result QUALIFIED', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { result: 'QUALIFIED' })), 0],
    ['claim criteria_others with a reference', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { criteria_others: ['koine/0.3/A05/T01#D1'] })), 0],
    ['claim criteria_others with a bare criterion key', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { criteria_others: ['D1'] })), 400],
    ['claim criteria_progress keyed by a criterion reference', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { criteria_progress: { 'koine/0.3/A05/T01#D2': '3/9' } })), 0],
    ['claim criteria_progress keyed by a reference to no task', mutate(base[23], e => ((e.payload as Record<string, unknown>).values = { criteria_progress: { 'koine/0.3/Z05/T01#D2': '3/9' } })), 400],
    ['lease prefix __proto__', mutate(lease, e => (e.subject = '__proto__')), 400],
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
    // the six finding kinds (发现; koine/0.3/A03/T01 no 25–31): the wildcard is gone
    ['finding kind the table does not name', mutate(base[16], e => (e.type = 'finding.register')), 400],
    ['finding.open severity outside 严重度', mutate(base[16], e => (pl(e).severity = 'medium')), 400],
    ['finding.open severity 未分级 (the guard refuses it, not the form)', mutate(base[16], e => (pl(e).severity = '未分级')), 0],
    ['finding.open stage without the project', mutate(base[16], e => (pl(e).stage = '0.3')), 400],
    ['finding.open stage of no project', mutate(base[16], e => (pl(e).stage = 'nope/0.3')), 400],
    ['finding.open date that does not exist', mutate(base[16], e => (pl(e).date = '2026-02-30')), 400],
    ['finding.open with no assignees', mutate(base[16], e => (pl(e).assignees = [])), 0],
    ['finding.open assignees not tasks', mutate(base[16], e => (pl(e).assignees = ['A05/T00'])), 400],
    ['finding.open without suggestion', mutate(base[16], e => delete pl(e).suggestion), 400],
    ['finding.open receiving, from a finding number', mutate(base[16], e => (pl(e).from = 'KD-12')), 0],
    ['finding.open from a decision number', mutate(base[16], e => (pl(e).from = 'OD-D1')), 400],
    ['finding.open with another key', mutate(base[16], e => (pl(e).state = 'OPEN')), 400],
    ['finding.grade without basis', mutate(kind('finding.grade'), e => delete pl(e).basis), 400],
    ['finding.assign basis a record', mutate(kind('finding.assign'), e => (pl(e).basis = 'progress/history/koine/2026-12-06-a03-t01-start.md')), 0],
    ['finding.assign basis a pull request', mutate(kind('finding.assign'), e => (pl(e).basis = 'krepi#42')), 0],
    // an owner's answer by its number (负责人的回答文件; koine/0.3/A05/T10 D3): the six projects' shapes, any project's
    ['finding.assign basis an answer of krepi', mutate(kind('finding.assign'), e => (pl(e).basis = 'krepi-580')), 0],
    ['finding.assign basis an answer of kyto', mutate(kind('finding.assign'), e => (pl(e).basis = 'kyto-150')), 0],
    ['finding.assign basis an answer of krino', mutate(kind('finding.assign'), e => (pl(e).basis = 'krino-12')), 0],
    ['finding.assign basis an answer of kalyx', mutate(kind('finding.assign'), e => (pl(e).basis = 'kalyx-20261204T0915Z')), 0],
    ['finding.assign basis an answer of kosmo, to the second', mutate(kind('finding.assign'), e => (pl(e).basis = 'kosmo-20261201T080000Z')), 0],
    ['finding.assign basis an answer of koine', mutate(kind('finding.assign'), e => (pl(e).basis = 'koine-20261222T0623Z')), 0],
    ['finding.assign basis koine and a year', mutate(kind('finding.assign'), e => (pl(e).basis = 'koine-2026')), 400],
    ['finding.assign basis an answer of koine and more', mutate(kind('finding.assign'), e => (pl(e).basis = 'koine-20261222T0623Z 第 1 题')), 400],
    ['finding.assign basis a time under krepi', mutate(kind('finding.assign'), e => (pl(e).basis = 'krepi-20261222T0623Z')), 400],
    ['finding.assign basis in words', mutate(kind('finding.assign'), e => (pl(e).basis = '负责人说的')), 400],
    ['finding.transfer to two projects, one number received', mutate(kind('finding.transfer'), e => Object.assign(pl(e), { to: ['krepi', 'kalyx'], to_id: ['-', 'CD-40'] })), 0],
    ['finding.transfer to_id one number', mutate(kind('finding.transfer'), e => (pl(e).to_id = 'KD-40')), 0],
    ['finding.transfer to_id in words', mutate(kind('finding.transfer'), e => (pl(e).to_id = ['待接收'])), 400],
    ['finding.transfer to no project', mutate(kind('finding.transfer'), e => (pl(e).to = 'nope')), 400],
    ['finding.reopen decision a finding number', mutate(kind('finding.reopen'), e => (pl(e).decision = 'DD-1')), 400],
    ['finding.note basis an answer of krepi', mutate(kind('finding.note'), e => (pl(e).basis = 'krepi-580')), 0],
    ['finding.note basis an answer of kyto', mutate(kind('finding.note'), e => (pl(e).basis = 'kyto-150')), 0],
    ['finding.note basis an answer of krino', mutate(kind('finding.note'), e => (pl(e).basis = 'krino-12')), 0],
    ['finding.note basis an answer of kalyx', mutate(kind('finding.note'), e => (pl(e).basis = 'kalyx-20261204T0915Z')), 0],
    ['finding.note basis an answer of kosmo', mutate(kind('finding.note'), e => (pl(e).basis = 'kosmo-20261201T0800Z')), 0],
    ['finding.note basis an answer of koine, to the second', mutate(kind('finding.note'), e => (pl(e).basis = 'koine-20261222T062300Z')), 0],
    ['finding.note basis koine and a year', mutate(kind('finding.note'), e => (pl(e).basis = 'koine-2026')), 400],
    ['finding.note basis in words', mutate(kind('finding.note'), e => (pl(e).basis = '复核时')), 400],
    ['finding.note subject a task', mutate(kind('finding.note'), e => (e.subject = 'koine/0.3/A05/T00')), 400],
    ['notice.ack notice 0', mutate(base[18], e => ((e.payload as Record<string, unknown>).notice = 0)), 400],
    ['notice.ack subject not a project', mutate(base[18], e => (e.subject = 'koine/0.3/A05/T00')), 400],
    ['rollback with a deadline', mutate(base[20], e => ((e.payload as Record<string, unknown>).deadline = '2027-01-04')), 400],
    ['genesis value not an object', mutate(base[21], e => ((e.payload as Record<string, unknown>).value = 204)), 400],
    ['claim.confirm without commit', mutate(base[23], e => delete (e.payload as Record<string, unknown>).commit), 400],
    ['claim.reject without reason', mutate(base[24], e => delete (e.payload as Record<string, unknown>).reason), 400],
    ['record.merged subject not a record path', mutate(base[25], e => (e.subject = 'docs/a.md')), 400],
    // the owner's signed commands (koine/0.4/A02/T00): what the guards judge, such as the source, the form lets pass
    ['owner.command of a session (the guard refuses it, not the form)', mutate(kind('owner.command'), e => (e.source = 'session')), 0],
    ['owner.command about a task', mutate(kind('owner.command'), e => (e.subject = T)), 400],
    ['owner.command with its signature', mutate(kind('owner.command'), e => (pl(e).assertion = {})), 400],
    ['owner.command without the key\'s name', mutate(kind('owner.command'), e => delete pl(e).key), 400],
    ['owner.command void and with the command', mutate(kind('owner.command'), e => (pl(e).void = 'key-revoked')), 400],
    ['owner.command void for another reason', mutate(kind('owner.command', 'void'), e => (pl(e).void = 'late')), 400],
    ['decision.answer signed, with a file', mutate(kind('decision.answer', 'command'), e => (pl(e).file = 'x.json')), 400],
    ['decision.answer signed, its number to the minute', mutate(kind('decision.answer', 'command'), e => (pl(e).number = 'koine-20261205T0400Z')), 400],
    ['decision.answer of neither form', mutate(kind('decision.answer'), e => delete pl(e).file), 400],
    ['decision.open with no earlier round', mutate(kind('decision.open', 'earlier'), e => (pl(e).earlier = [])), 400],
    ['decision.open with an earlier round in words', mutate(kind('decision.open', 'earlier'), e => (pl(e).earlier = ['上一轮'])), 400],
    ['batch.open with one tier of three', mutate(kind('batch.open', 'tiers'), e => (pl(e).tiers = { verifiers: '中' })), 0],
    ['batch.open with no tier (the guard refuses it, not the form)', mutate(kind('batch.open', 'tiers'), e => (pl(e).tiers = {})), 0],
    ['batch.open with a tier outside 档位', mutate(kind('batch.open', 'tiers'), e => (pl(e).tiers = { writers: 'high' })), 400],
    ['batch.open with the tier of another role', mutate(kind('batch.open', 'tiers'), e => (pl(e).tiers = { readers: '中' })), 400],
    ['batch.open naming no command number', mutate(kind('batch.open', 'command'), e => (pl(e).command = 'cmd-1')), 400],
    ['finding.assign basis a signed answer of krepi', mutate(kind('finding.assign'), e => (pl(e).basis = 'krepi-20270115T083012Z')), 0],
    ['finding.note basis a signed answer of kyto', mutate(kind('finding.note'), e => (pl(e).basis = 'kyto-20270115T083012Z')), 0],
    ['finding.assign basis a signed answer of krino', mutate(kind('finding.assign'), e => (pl(e).basis = 'krino-20270115T083012Z')), 0],
    ['chain keys in a rebuild', mutate(open, e => Object.assign(e, { seq: 1, prev: ZERO_HASH, hash: ZERO_HASH })), 0, true],
    ['rebuild without hash', mutate(open, e => Object.assign(e, { seq: 1, prev: ZERO_HASH })), 400, true],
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
  type Step = [string, string, Record<string, unknown>, Record<string, unknown>?];
  const owner = (e: Record<string, unknown>): Step => [e.type as string, e.subject as string, e.payload as Record<string, unknown>, { id: e.id, project: e.project, source: 'signed' }];
  const advance = (batch: number, seed: string) => commandFor('advance', { task: A }, { action: 'open-batch', batch, ...CREW, basis: BASIS }, SHA, '2026-12-05T05:20:00Z', seed);
  const back = (c: Command, seed: string) => commandFor('withdraw', { command: ownerEvent(c, { digest: commandDigest(c), key: 'k1' }).id }, {}, commandDigest(c), '2026-12-05T05:21:00Z', seed);
  const [taken, used, revoked, late] = ['taken', 'used', 'revoked', 'late'].map((seed, i) => advance(i + 2, seed));
  const steps: Step[] = [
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
    ['finding.open', 'DD-205', { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'koine/0.3/A05/T00 批 1', text: '节导言没有渲染', suggestion: '建议改归 koine/0.3/A05/T01', assignees: [A] }],
    ['notice.send', A, { to: ['kalyx', 'krepi'], about: 'koine#893', kind: 'pre-merge' }],
    ['notice.ack', 'krepi', { notice: 19, from: 'krepi', summary: '已读，无异议' }, { project: 'krepi' }],
    ['notice.ack', 'kalyx', { notice: 19, from: 'kalyx', summary: '由发方转录' }, { source: 'transcribed' }],
    ['claim.propose', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D1', 'D2'] } }],
    ['claim.reject', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D2'] }, reason: '记录中 D2 未勾' }, { source: 'reconciler' }],
    ['claim.confirm', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D1'] }, commit: COMMIT }, { source: 'reconciler' }],
    ['claim.confirm', A, { claim: 'progress', record: b1, values: { criteria_progress: { D1: '41/41' } }, commit: COMMIT }, { source: 'reconciler' }],
    // another task's count, keyed by a criterion reference (ADR-0081 decision 9)
    ['claim.confirm', A, { claim: 'progress', record: b1, values: { criteria_progress: { D5: '1/6', 'koine/0.3/A05/T01#D2': '3/9' } }, commit: COMMIT }, { source: 'reconciler' }],
    ['task.stop', A, { rule: 6, record: 'progress/history/koine/2026-12-07-a05-t00-stop.md', until: '负责人决定' }],
    ['task.resume', A, { basis: 'OD-D236' }],
    ['task.pause', B, { decision: 'OD-K40', record: 'progress/history/krepi/2026-12-05-pause.md' }, { project: 'krepi' }],
    ['slots.set', 'koine', { slots: 4, decision: 'OD-D202', date: '2026-12-04', stage: '0.3' }],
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
    ['claim.confirm', A, { claim: 'close', record: 'progress/history/koine/2026-12-08-a05-t00-close.md', values: { result: 'PASS' }, commit: COMMIT }, { source: 'reconciler' }],
    // a criterion rejected, then confirmed by a later record: it leaves the rejected state
    ['claim.propose', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D3'] } }],
    ['claim.reject', A, { claim: 'checked', record: b1, values: { criteria_checked: ['D3'] }, reason: '记录未合并' }, { source: 'reconciler' }],
    ['claim.confirm', A, { claim: 'checked', record: 'progress/history/koine/2026-12-07-a05-t00-batch2.md', values: { criteria_checked: ['D3'] }, commit: COMMIT }, { source: 'reconciler' }],
    // a notice sent in main (seq 46), acknowledged by a recipient's shadow trial: kept in the shadow group's acks, not on main's notice
    ['notice.send', A, { to: ['krepi'], about: 'koine#913', kind: 'consult' }],
    ['notice.ack', 'krepi', { notice: 46, from: 'krepi', summary: '影子期的回执' }, { mode: 'shadow', project: 'krepi' }],
    // another task's criterion in a record of A (criteria_others, ADR-0081 decision 9): marked on that task
    ['claim.propose', A, { claim: 'checked', record: b1, values: { criteria_checked: [], criteria_others: ['koine/0.3/A05/T01#D1'] } }],
    ['claim.confirm', A, { claim: 'checked', record: b1, values: { criteria_checked: [], criteria_others: ['koine/0.3/A05/T01#D1'] }, commit: COMMIT }, { source: 'reconciler' }],
    // the importer's facts named after a kind act as that kind (shared/ledger/genesis.ts; koine/0.3/A05/T02); the reopen stays last
    ['genesis', 'kyto', { fact: 'slots.set', value: { slots: 2, decision: 'OD-M12', date: '2026-12-05', page: 'progress/projects/kyto-0.1.md', cells: ['2', 'OD-M12', '2026-12-05'] }, source: 'koine@9bfc435a:progress/projects/kyto-0.1.md:40' }, { mode: 'derived', source: 'importer', project: 'kyto' }],
    // a decided row with the answer file the import found (koine/0.3/A05/T03 D1): T57's answer_file and sha256
    ['genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D230', page: 'progress/projects/koine-0.3.md', table: 'decided', after: null, cells: ['OD-D230', '2026-12-04', '结论', '记入'], date: '2026-12-04', file: 'doc-governance-2026-11-17/koine-03/owner-answers-od-d230.json', sha256: SHA }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:150' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D246', page: 'progress/projects/koine-0.3.md', table: 'open', after: null, cells: ['OD-D246', '事项', '—', '默认'] }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:140' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'task.stop', value: { task: 'koine/0.3/C00/T05', record: 'progress/history/koine/2026-12-05-c00-t05-stop.md', rule: '—', until: '—' }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:55' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'wait.set', value: { task: 'koine/0.3/G00/T04', reason: 'owner-decision', criteria: [], on: '—', until: '—' }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:74' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'task.pause', value: { task: 'koine/0.3/C00/T04', record: 'progress/history/koine/2026-12-05-pause.md', decision: '—' }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:54' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'task.stop', value: { task: 'koine/0.3/C00/T05', removed: true }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:55' }, { mode: 'derived', source: 'importer' }],
    ['genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D246', removed: true }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:140' }, { mode: 'derived', source: 'importer' }],
    // N preset for the next stage while 0.3 runs: each stage keeps its own (DD-233; review 1, M-2)
    ['slots.set', 'koine', { slots: 2, decision: 'OD-D202', date: '2026-12-05', stage: '0.4' }],
    // a finding's life (发现; koine/0.3/A03/T01 no 25–33): graded, assigned, a disposition claimed and rejected
    ['finding.grade', 'DD-205', { severity: '高', basis: '复核 1 M-2' }],
    ['finding.assign', 'DD-205', { assignees: [A, 'koine/0.3/A05/T01'], basis: 'OD-D236' }],
    ['claim.propose', 'DD-205', { claim: 'finding', record: b1, values: { resolves: ['DD-205'] } }],
    ['claim.reject', 'DD-205', { claim: 'finding', record: b1, values: { resolves: ['DD-205'] }, reason: '记录未合并' }, { source: 'reconciler' }],
    // transferred to two projects: krepi receives it (from), kalyx's number comes by a correction; then TRANSFERRED
    ['finding.open', 'DD-206', { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'koine#913', text: '两边都要改', suggestion: '改归 krepi 与 kalyx', assignees: [] }],
    ['finding.transfer', 'DD-206', { to: ['krepi', 'kalyx'], basis: 'OD-D236' }],
    ['finding.open', 'KD-300', { stage: 'krepi/0.1', date: '2026-12-05', severity: '中', origin: 'koine#913', text: '两边都要改', suggestion: '—', assignees: [B], from: 'DD-206' }, { project: 'krepi' }],
    ['finding.transfer', 'DD-206', { to: ['krepi', 'kalyx'], basis: 'OD-D236', to_id: ['-', 'CD-40'] }, { corrects: 64 }],
    // noted (the day in America/Los_Angeles: 05:06 UTC on 2026-12-05 is 2026-12-04), deferred, reopened
    ['finding.note', 'DD-205', { text: '复核时补的依据', basis: 'koine#1036' }],
    ['claim.confirm', 'DD-205', { claim: 'finding', record: b1, values: { defers: ['DD-205'] }, commit: COMMIT }, { source: 'reconciler' }],
    ['finding.reopen', 'DD-205', { assignees: [A, 'koine/0.3/A05/T01'], decision: 'OD-D236' }],
    // a task's start record rejects it (开工时拒绝: out of the assignees, no state), then a record resolves it
    ['claim.confirm', 'DD-205', { claim: 'finding', record: start, values: { rejects: ['DD-205'], task: A }, commit: COMMIT }, { source: 'reconciler' }],
    ['claim.propose', 'DD-205', { claim: 'finding', record: b1, values: { resolves: ['DD-205'] } }],
    // a shadow trial on a finding only main holds acts on a copy
    ['finding.grade', 'DD-206', { severity: '低', basis: '影子期的试写' }, { mode: 'shadow' }],
    ['claim.confirm', 'DD-205', { claim: 'finding', record: b1, values: { resolves: ['DD-205'] }, commit: COMMIT }, { source: 'reconciler' }],
    // an imported row: its values, the text without the grade prefix and the suggestion from the cells
    ['genesis', 'koine', { fact: 'finding.row', value: { id: 'DD-190', page: 'progress/projects/koine-0.3.md', table: 'open', after: null, cells: ['DD-190', '2026-12-01', 'OPEN', 'koine/0.3/A05/T00 批 1', '（中）导入的行', '建议改归 koine/0.3/A05/T01', '`koine/0.3/A05/T00`'], stage: 'koine/0.3', date: '2026-12-01', severity: '中', state: 'OPEN', origin: 'koine/0.3/A05/T00 批 1', assignees: [A], closed_stage: null }, source: 'koine@9bfc435a:progress/projects/koine-0.3.md:250' }, { mode: 'derived', source: 'importer' }],
    // a shadow correction of a finding only main holds corrects a copy: the state and the assignees stay (review 1, M-1); 18 is DD-205's finding.open
    ['finding.open', 'DD-205', { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'koine/0.3/A05/T00 批 1', text: '节导言没有渲染（更正）', suggestion: '建议改归 koine/0.3/A05/T01', assignees: [] }, { mode: 'shadow', corrects: 18 }],
    // the owner's signed commands (koine/0.4/A02/T00): one taken back, one that opens a batch, one void, and one whose withdrawal is
    // there first; a question of two rounds, the last of them signed
    owner(ownerWriterEvent(taken)), owner(ownerWriterEvent(back(taken, 'back'))),
    owner(ownerWriterEvent(used)),
    ['batch.open', A, { batch: 3, criteria: ['D5'], ...CREW, command: ownerWriterEvent(used).id }],
    owner(ownerWriterEvent(revoked)),
    owner({ ...voidEvent({ number: ownerWriterEvent(revoked).id as string, digest: commandDigest(revoked), key: 'k1', project: 'koine' }) }),
    owner(ownerWriterEvent(back(late, 'before'))),
    ['decision.open', 'OD-D237', { question: '再问一轮？', options: ['写作 1', '先不开'], tasks: [A], criteria: [], asked_by: 'calculator-12', earlier: ['koine-20261205T0412Z'] }],
    owner(ownerWriterEvent(commandFor('answer', { decision: 'OD-D237' }, { chosen: ['写作 1'], own: '两名也行 | 看情况', note: '下周开' }, SHA, '2026-12-05T05:30:12Z'), { project: 'koine', earlier: ['koine-20261205T0412Z'] })),
    // a plan change reopens D1 of A (criteria_reopened, koine/0.3/A05/T01 D1): D1 is unchecked again
    ['claim.confirm', A, { claim: 'merged', record: 'progress/history/koine/2026-12-07-a05-t00-plan-change.md', values: { criteria_reopened: [{ task: A, after_batch: 2, criteria: ['D1'] }] }, commit: COMMIT }, { source: 'reconciler' }],
  ];
  const events: LedgerEvent[] = [];
  const p = emptyProjection();
  let prev = ZERO_HASH;
  steps.forEach(([type, subject, payload, extra], i) => {
    const w = writerEvent(type, subject, payload, extra);
    w.id = extra?.id ?? `fixture-chain-${String(i + 1).padStart(3, '0')}`;
    w.sig = sig(w.id as string);
    // a minute apart from 04:00 (past 04:59 into the next hour, so every `at` is a real time)
    w.at = `${new Date(Date.UTC(2026, 11, 5, 4) + i * 60_000).toISOString().slice(0, 19)}Z`;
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

export interface BoardFixture { events: string; random: string }

export function boardFixture(spec: LedgerSpec, events: readonly LedgerEvent[], random: readonly LedgerEvent[]): BoardFixture {
  const part = (chain: readonly LedgerEvent[]) => jcs({ projection: boardProjection(replay(spec, chain)), recent: boardRecent(chain) });
  return { events: part(events), random: sha256(part(random)) };
}

/** The text of a fixture file. */
export const fixtureText = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`;

/** The text of a large fixture: an object whose lists hold one item per line. */
export const linesFixtureText = (v: Record<string, unknown>): string =>
  `{\n${Object.entries(v)
    .map(([k, x]) => (Array.isArray(x) ? `  ${JSON.stringify(k)}: [\n${x.map(e => `    ${JSON.stringify(e)}`).join(',\n')}\n  ]` : `  ${JSON.stringify(k)}: ${JSON.stringify(x)}`))
    .join(',\n')}\n}\n`;

// --- the fixed-seed generator (random.json) ------------------------------------------------------

export const RANDOM_SEED = 20261206;
export const RANDOM_COUNT = 400;

/** mulberry32: a small deterministic generator; the same seed gives the same events on every machine. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TASKS = ['koine/0.3/A05/T00', 'koine/0.3/A05/T01', 'koine/0.3/G00/T03', 'krepi/0.1/F03/T05', 'kalyx/0.2/F04/T00', 'kosmo/0.1/F08/T02', 'kyto/0.1/E00/T03'];
const PROJECTS = ['koine', 'krepi', 'kalyx', 'kosmo', 'kyto'];
const TEXTS = ['依据 OD-D236', 'krepi 已读 ✓', 'emoji 😀 and 𝄞', 'private  and ￿', 'plain ascii', '台账 — 第 2 批', 'ü é ñ ß'];
const CRITERIA = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'];
const MODES = ['ledger', 'shadow', 'derived'];
/** A main event's name in the coverage declaration: `cutover`, `rollback`, `genesis id.floor`. */
const mainKey = (m: { type: string; fact?: string }) => (m.fact === undefined ? m.type : `${m.type} ${m.fact}`);
const KIND_WEIGHTS: [string, number][] = [
  ['batch.open', 4], ['batch.phase', 8], ['task.stop', 2], ['task.resume', 2], ['task.pause', 2], ['task.unpause', 2],
  ['wait.set', 4], ['wait.clear', 3], ['slots.set', 2], ['slot.assign', 2], ['slot.release', 2], ['decision.open', 4],
  ['decision.answer', 4], ['id.lease', 8], ['id.return', 4], ['id.void', 3], ['finding', 3], ['notice.send', 4],
  ['notice.ack', 5], ['cutover', 2], ['rollback', 2], ['genesis', 4], ['claim.propose', 6], ['claim.confirm', 6],
  ['claim.reject', 3], ['record.merged', 3],
];

const ownerEventOf = (c: Command) => ownerEvent(c, { digest: commandDigest(c), key: 'k1' });

/** The first number a lease may take in `group`, and the end of that free run (the server's quote). */
export function freeRun(p: Projection, group: 'main' | 'shadow', prefix: string): [number, number | null] {
  const main = Object.hasOwn(p.groups.main.leases, prefix) ? p.groups.main.leases[prefix] : undefined;
  const segs = (group === 'main' ? [main] : [main, Object.hasOwn(p.groups.shadow.leases, prefix) ? p.groups.shadow.leases[prefix] : undefined])
    .flatMap(l => (l ? l.segments.filter(s => s.state !== 'returned') : []))
    .sort((a, b) => a.from - b.from);
  let n = (main?.floor ?? 0) + 1;
  for (const s of segs) {
    if (s.to < n) continue;
    if (s.from <= n) {
      n = s.to + 1;
      continue;
    }
    return [n, s.from - 1];
  }
  return [n, null];
}

export function randomChain(spec: LedgerSpec, seed = RANDOM_SEED, count = RANDOM_COUNT): LedgerEvent[] {
  const rnd = prng(seed);
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
  const chance = (q: number) => rnd() < q;
  const subset = <T>(xs: readonly T[]): T[] => xs.filter(() => chance(0.4));
  const total = KIND_WEIGHTS.reduce((n, [, w]) => n + w, 0);
  const kindPick = () => {
    let r = rnd() * total;
    for (const [k, w] of KIND_WEIGHTS) if ((r -= w) < 0) return k;
    return KIND_WEIGHTS[0][0];
  };
  const prefixesOf = (project: string) => Object.keys(spec.prefixes).filter(k => spec.prefixes[k] === project).sort(byCodePoint);
  const letterPrefix = (project: string) => prefixesOf(project).find(k => k.startsWith('OD-'))!;
  const findingPrefix = (project: string) => prefixesOf(project).find(k => !k.startsWith('OD-'))!;
  const decision = (project: string) => `${letterPrefix(project)}${int(1, 300)}`;
  const record = (project: string) => `progress/history/${project}/2026-12-0${int(1, 9)}-r${int(1, 40)}.md`;
  const hex40 = () => Array.from({ length: 40 }, () => '0123456789abcdef'[int(0, 15)]).join('');
  const location = () => `koine@${hex40().slice(0, 8)}:progress/projects/koine-0.3.md:${int(1, 400)}`;
  const writtenWaits = Object.keys(WAIT_REASONS).filter(k => WAIT_REASONS[k].written);
  const p = emptyProjection();
  const events: LedgerEvent[] = [];
  const seen = new Set<string>();
  let prev = ZERO_HASH;
  let findings = 0, owners = 0;
  /** The findings main and the group of `mode` hold, by number. */
  const findingIds = (mode: string) => [...new Set([...Object.keys(p.groups.main.findings), ...Object.keys(p.groups[groupOf(mode)].findings)])].sort(byCodePoint);
  const stageOf = (project: string) => `${project}/${project === 'koine' ? '0.3' : '0.1'}`;
  const tasksOf = (project: string) => TASKS.filter(t => t.startsWith(`${project}/`));
  while (events.length < count) {
    let type = kindPick();
    // One of the owner's events at each eleventh place, whatever was drawn for it.
    if (events.length % 11 === 7) type = 'owner';
    let mode = chance(0.25) ? 'shadow' : chance(0.1) ? 'derived' : 'ledger';
    let source = 'session';
    let project = pick(PROJECTS);
    let subject = '';
    let payload: Record<string, unknown> = {};
    let id: unknown;
    const onTask = () => {
      subject = pick(TASKS);
      project = subject.split('/')[0];
    };
    const leasedTail = (): [string, number, number] | undefined => {
      const g = p.groups[groupOf(mode)];
      const options = prefixesOf(project).flatMap(px => (Object.hasOwn(g.leases, px) ? g.leases[px].segments : []).filter(s => s.state === 'leased').map(s => [px, s] as const));
      if (options.length === 0) return undefined;
      const [px, s] = pick(options);
      return [px, int(s.from, s.to), s.to];
    };
    switch (type) {
      case 'batch.open':
        onTask();
        payload = { batch: int(1, 4), criteria: subset(CRITERIA) };
        if (chance(0.5)) payload.agents = chance(0.5) ? { writers: int(0, 2), reviewers: int(0, 2), verifiers: int(0, 1) } : { total: int(1, 4) };
        break;
      case 'batch.phase': {
        onTask();
        const phase = pick(PHASES);
        payload = { batch: int(1, 4), phase };
        if (phase === 'review') payload.round = int(1, 3);
        if (chance(0.5)) payload.edge = pick(['out', 'back']);
        break;
      }
      case 'task.stop': onTask(); payload = { rule: int(1, 9), record: record(project), until: pick(TEXTS) }; break;
      case 'task.resume': onTask(); payload = { basis: pick(TEXTS) }; break;
      case 'task.pause':
      case 'task.unpause':
        onTask();
        payload = chance(0.5) ? { decision: decision(project), record: record(project) } : { file: `${project}/owner-answers-${int(1, 99)}.json`, sha256: SHA, record: record(project) };
        break;
      case 'wait.set': onTask(); payload = { reason: pick(writtenWaits), criteria: subset(CRITERIA), on: pick(TEXTS), until: pick(TEXTS) }; break;
      case 'wait.clear': onTask(); payload = { reason: pick(writtenWaits) }; break;
      case 'slots.set': {
        // The stage from N, drawing nothing more (the stream of the other events stays as it was).
        subject = project;
        const n = int(1, 6);
        payload = { slots: n, decision: decision(project), date: `2026-12-0${int(1, 9)}`, stage: `0.${(n % 3) + 1}` };
        break;
      }
      case 'slot.assign':
      case 'slot.release': onTask(); payload = { decision: decision(project) }; break;
      case 'decision.open': {
        subject = decision(project);
        const tasks = subset(TASKS);
        payload = { question: pick(TEXTS), options: [pick(TEXTS), pick(TEXTS)], tasks, criteria: tasks.map(t => `${t}#${pick(CRITERIA)}`), asked_by: 'calculator-12' };
        break;
      }
      case 'decision.answer':
        subject = decision(project);
        source = 'transcribed';
        payload = { answer: pick(TEXTS), answered_by: 'owner', file: `${project}/owner-answers-${int(1, 99)}.json`, sha256: SHA };
        break;
      case 'id.return':
      case 'id.void': {
        const tail = leasedTail();
        if (tail) {
          [subject, payload] = [tail[0], { from: tail[1], to: tail[2] }];
          break;
        }
        type = 'id.lease';
      }
      // falls through: nothing leased yet in this group
      case 'id.lease': {
        subject = pick(prefixesOf(project));
        const [from, until] = freeRun(p, groupOf(mode), subject);
        const to = from + int(0, 9);
        payload = { from, to: until === null ? to : Math.min(to, until) };
        break;
      }
      case 'finding': {
        // The six kinds in turn; four draws whichever it is (the stream of the other events stays as
        // it was). A kind other than open acts on a finding main or the group holds (by the number
        // drawn), and on none yet registers one.
        const n = int(1, 400), severity = pick(['高', '中', '低']), a = pick(TEXTS), b = pick(TEXTS);
        const ids = findingIds(mode);
        type = FINDING_KINDS[findings++ % FINDING_KINDS.length];
        if (type !== 'finding.open' && ids.length === 0) type = 'finding.open';
        if (type === 'finding.open') {
          subject = `${findingPrefix(project)}-${n}`;
          payload = { stage: stageOf(project), date: `2026-12-0${(n % 9) + 1}`, severity, origin: a, text: b, suggestion: a, assignees: tasksOf(project) };
          // receiving: a finding transferred to this project and not yet received
          const g = p.groups[groupOf(mode)];
          const from = findingIds(mode).find(id => {
            const f = Object.hasOwn(g.findings, id) ? g.findings[id] : undefined;
            const i = f ? f.to_project.indexOf(project) : -1;
            return f !== undefined && i !== -1 && (f.to_id[i] ?? '-') === '-';
          });
          if (from !== undefined && n % 2 === 0) payload.from = from;
          break;
        }
        subject = ids[n % ids.length];
        project = ownerOf(spec, subject) ?? project;
        const decisionOf = `${letterPrefix(project)}${n}`;
        if (type === 'finding.grade') payload = { severity, basis: a };
        else if (type === 'finding.assign') payload = { assignees: tasksOf(project), basis: decisionOf };
        else if (type === 'finding.reopen') payload = { assignees: tasksOf(project), decision: decisionOf };
        else if (type === 'finding.note') payload = { text: b, basis: `koine#${800 + n}` };
        else {
          const to = PROJECTS.filter(x => x !== project).slice(n % 3, (n % 3) + 1 + (n % 2));
          payload = { to: to.length === 1 && n % 4 === 1 ? to[0] : to, basis: a };
          if (n % 5 === 0) payload.to_id = to.map((x, i) => (i === 0 ? '-' : `${findingPrefix(x)}-${n}`));
        }
        break;
      }
      case 'notice.ack': {
        const g = p.groups[groupOf(mode)];
        const notices = Object.keys(g.notices).sort(byCodePoint).map(k => g.notices[k]);
        if (notices.length > 0) {
          const n = pick(notices);
          const from = pick(n.to);
          subject = from;
          payload = { notice: n.seq, from, summary: pick(TEXTS) };
          if (chance(0.5) && n.project !== from) {
            project = n.project;
            source = 'transcribed';
          } else {
            project = from;
          }
          break;
        }
        type = 'notice.send';
      }
      // falls through: no notice yet in this group
      case 'notice.send':
        if (chance(0.5)) onTask();
        else subject = project;
        payload = { to: PROJECTS.filter(() => chance(0.5)).concat(project === 'koine' ? 'krepi' : 'koine'), about: `koine#${int(800, 999)}`, kind: pick(NOTICE_KINDS) };
        break;
      // A cutover, a rollback or an id.floor of any mode acts on main (the spec's mainEvents): draw
      // the mode evenly.
      case 'cutover': subject = project; mode = pick(MODES); payload = { stage: '0.3', commit: hex40(), deadline: `2027-01-0${int(1, 9)}` }; break;
      case 'rollback': subject = project; mode = pick(MODES); payload = { stage: '0.3', commit: hex40() }; break;
      case 'genesis':
        subject = project;
        source = 'importer';
        if (chance(0.5)) {
          mode = pick(MODES);
          payload = { fact: 'id.floor', value: { prefix: pick(prefixesOf(project)), max: int(0, 300) }, source: location() };
        } else {
          if (chance(0.7)) mode = 'derived';
          const fact = pick(['task.row', 'decision.row', 'finding.row']);
          const text = pick(TEXTS);
          // a finding row with a number, read as the finding (the draws as they were)
          const row = fact === 'finding.row'
            ? { id: `${findingPrefix(project)}-${events.length}`, table: 'open', cells: ['', '', '', '', `（中）${text}`, text], stage: stageOf(project), date: '2026-12-05', severity: '中', state: spec.finding.open, origin: text, assignees: tasksOf(project) }
            : {};
          payload = { fact, value: { text, ...row }, source: location() };
        }
        break;
      case 'claim.propose':
      case 'claim.confirm':
      case 'claim.reject': {
        if (chance(0.85)) onTask();
        else {
          // a finding the groups hold where there is one (by the number drawn), so the dispositions act
          const n = int(1, 400);
          const ids = findingIds(mode);
          subject = ids.length > 0 ? ids[n % ids.length] : `${findingPrefix(project)}-${n}`;
          if (ids.length > 0) project = ownerOf(spec, subject) ?? project;
        }
        const claim = pick(['start', 'checked', 'checked', 'progress', 'close', 'unchecked', 'finding', 'merged']);
        const values: Record<string, unknown> =
          claim === 'checked' ? { criteria_checked: subset(CRITERIA) }
          : claim === 'progress' ? { criteria_progress: { [pick(CRITERIA)]: `${int(0, 9)}/9` } }
          : claim === 'close' ? { result: pick(['PASS', 'FAILED', 'QUALIFIED']), closes: true }
          // a reopen on every other merged claim, drawn from the event's index so the generator's sequence
          // (and with it the rest of the chain) stays as it was
          : claim === 'merged' && events.length % 2 === 0
            ? { criteria_reopened: [{ task: events.length % 3 === 0 ? TASKS[events.length % TASKS.length] : subject, after_batch: 1 + (events.length % 4), criteria: [CRITERIA[events.length % CRITERIA.length]] }] }
          // a disposition, drawn from the event's index like the reopen; rejects carries the record's task
          : claim === 'finding'
            ? { [DISPOSITIONS[events.length % DISPOSITIONS.length]]: [subject], ...(events.length % DISPOSITIONS.length === 3 ? { task: TASKS[events.length % TASKS.length] } : {}) }
          : {};
        payload = { claim, record: record(project), values };
        if (type !== 'claim.propose') source = 'reconciler';
        if (type === 'claim.confirm') payload.commit = hex40();
        if (type === 'claim.reject') payload.reason = pick(TEXTS);
        break;
      }
      case 'record.merged': subject = record(project); source = 'reconciler'; payload = { commit: hex40() }; break;
      // The forms in turn: an advance, its withdrawal, one of a command that is not there, a batch it opens, that it is void, a
      // signed answer. The guards would refuse many of them; what matters is that both projections read them alike.
      case 'owner': {
        const g = p.groups[groupOf(mode)], turn = owners++ % 6;
        const there = Object.keys(g.commands ?? {}).sort(byCodePoint);
        const at = `2026-12-05T0${int(0, 9)}:00:0${int(0, 9)}Z`, seed = `random ${events.length}`;
        const batch = int(1, 4);
        onTask();
        source = 'signed';
        if (turn === 0 || there.length === 0) {
          ({ type, subject, id, payload } = ownerEventOf(commandFor('advance', { task: subject }, { action: 'open-batch', batch, ...CREW, basis: BASIS }, SHA, at, seed)));
        } else if (turn === 1 || turn === 2) {
          const c = commandFor('advance', { task: subject }, { action: 'close', basis: BASIS }, SHA, at, seed);
          const target = turn === 1 ? pick(there) : ownerEventOf(c).id;
          ({ type, subject, id, payload } = ownerEventOf(commandFor('withdraw', { command: target }, {}, turn === 1 ? g.commands![target].digest : commandDigest(c), at, seed)));
        } else if (turn === 3) {
          [type, source] = ['batch.open', 'session'];
          payload = { batch, criteria: [], ...CREW, command: pick(there) };
        } else if (turn === 4) {
          const number = pick(there);
          ({ type, subject, id, payload } = voidEvent({ number, digest: g.commands![number].digest, key: 'k2', project }));
        } else {
          const text = pick(TEXTS);
          ({ type, subject, id, payload } = ownerEvent(commandFor('answer', { decision: decision(project) }, { chosen: [text], own: text }, SHA, at, seed), { digest: SHA, key: 'k1', project }));
        }
        break;
      }
    }
    const i = events.length;
    const w: Record<string, unknown> = {
      id: id ?? `random-${seed}-${String(i + 1).padStart(4, '0')}`, type, project, subject, expect: 0, mode, source,
      actor: { session: chance(0.8) ? 'project' : 'task', label: `calculator-${int(1, 20)}`, ...(chance(0.1) ? { role: 'proof' } : {}) },
      // One minute apart from 2026-12-05T00:00:00Z, through month ends for a large count (the bench).
      at: `${new Date(Date.UTC(2026, 11, 5) + i * 60_000).toISOString().slice(0, 19)}Z`,
      payload,
    };
    if (chance(0.15)) w.note = pick(TEXTS);
    if (i > 0 && chance(0.05)) w.corrects = int(1, i);
    w.sig = sig(w.id as string);
    w.expect = p.groups[groupOfEvent(spec, w as unknown as LedgerEvent, p.groups.main)].subjects[subject] ?? 0;
    const r = validateEvent(spec, w);
    if (r) throw new Error(`random event ${i + 1} (${type}) is refused: ${r.error}`);
    const ev = { ...w, seq: i + 1, prev } as Record<string, unknown>;
    ev.hash = eventHash(ev);
    prev = ev.hash as string;
    applyEvent(spec, p, ev as LedgerEvent);
    events.push(ev as LedgerEvent);
    seen.add(type);
    seen.add(`${type}:${mode}`);
    const main = spec.mainEvents.find(m => m.type === type && (m.fact === undefined || m.fact === payload.fact));
    if (main) seen.add(`${mainKey(main)}:${mode}`);
    if ([...JSON.stringify(ev)].some(ch => ch.codePointAt(0)! > 0xffff)) seen.add('above the BMP');
  }
  // every main event of the spec in each of the three modes
  const modes = spec.mainEvents.flatMap(m => MODES.map(md => `${mainKey(m)}:${md}`));
  const missing = [...Object.keys(spec.kinds), ...modes, 'owner.command:shadow', 'id.lease:shadow', 'id.return:shadow', 'id.void:ledger', 'above the BMP'].filter(k => !seen.has(k));
  if (missing.length > 0) throw new Error(`the random chain lacks ${missing.join(', ')}`);
  return events;
}

// --- events the form check refuses, replayed directly (projection-edge.json) ---------------------

export function edgeEvents(): LedgerEvent[] {
  const T = 'koine/0.3/A05/T00';
  const rec = 'progress/history/koine/x.md';
  const base = { project: 'koine', expect: 0, source: 'reconciler', actor: { session: 'project', label: 'x' }, at: '2026-12-05T00:00:00Z', sig: 'A'.repeat(86) + '==' };
  const raw: Record<string, unknown>[] = [
    { ...base, type: 'genesis', subject: 'koine', mode: 'derived', source: 'importer', payload: { fact: 'id.floor', value: { prefix: '__proto__', max: 5 }, source: 's' } },
    { ...base, type: 'claim.propose', subject: T, mode: 'ledger', payload: { claim: 'checked', record: rec, values: { criteria_checked: ['', '\u{1d11e}', 'D1', '', '￿', 'D10', 'D2'] } } },
    { ...base, type: 'claim.reject', subject: T, mode: 'ledger', payload: { claim: 'checked', record: rec, values: { criteria_checked: [''] }, reason: 'r' } },
    { ...base, type: 'claim.confirm', subject: T, mode: 'ledger', payload: { claim: 'progress', record: rec, values: { criteria_progress: JSON.parse('{"__proto__":"x","D1":"1/2"}') }, commit: 'c'.repeat(40) } },
    { ...base, type: 'notice.send', subject: 'koine', mode: 'ledger', payload: { to: ['\u{1d11e}', '', 'krepi'], about: 'a', kind: 'consult' } },
    { ...base, type: 'claim.confirm', subject: T, mode: 'ledger', payload: { claim: 'checked', record: rec, values: { criteria_checked: ['D1', 'D2', '\u{1d11e}'] }, commit: 'c'.repeat(40) } },
    // reopen entries of every shape: only an object naming the subject is read, its criteria as strings
    { ...base, type: 'claim.confirm', subject: T, mode: 'ledger', payload: { claim: 'merged', record: rec, values: { criteria_reopened: ['D1', null, [T], { task: 'koine/0.3/A05/T01', criteria: ['D1'] }, { task: T, criteria: ['D2', 3, null, '\u{1d11e}'] }, { task: T, criteria: 'D1' }] }, commit: 'c'.repeat(40) } },
    // findings of odd shapes (发现; koine/0.3/A03/T01 no 25–33): values not strings, a `__proto__`
    // number, a receipt from itself, a transfer's to_id of every shape, claims without the keys
    { ...base, type: 'finding.open', subject: 'DD-1', mode: 'ledger', source: 'session', payload: { stage: 3, date: null, severity: '\u{1d11e}', origin: ['x'], text: '台账 𝄞', suggestion: '', assignees: [T, 3, null, '\u{1d11e}', 'koine/0.3/A05/T01', T] } },
    { ...base, type: 'finding.open', subject: '__proto__', mode: 'ledger', source: 'session', payload: { assignees: 'x', from: '__proto__' } },
    { ...base, type: 'finding.open', subject: 'DD-2', mode: 'ledger', source: 'session', payload: { from: 'DD-2', assignees: [] } },
    { ...base, type: 'finding.transfer', subject: 'DD-1', mode: 'ledger', source: 'session', payload: { to: ['krepi', 'kalyx', 'krepi', 3], to_id: [null, '-', 'KD-9'] } },
    { ...base, type: 'finding.open', subject: 'CD-7', project: 'kalyx', mode: 'ledger', source: 'session', payload: { from: 'DD-1' } },
    { ...base, type: 'finding.transfer', subject: 'DD-1', mode: 'ledger', source: 'session', payload: { to: 'kosmo', to_id: 7 } },
    { ...base, type: 'finding.transfer', subject: 'DD-2', mode: 'ledger', source: 'session', payload: { to: [] } },
    { ...base, type: 'finding.transfer', subject: '__proto__', mode: 'ledger', source: 'session', payload: { to: 5, to_id: '-' } },
    { ...base, type: 'finding.grade', subject: 'DD-404', mode: 'ledger', source: 'session', payload: { severity: '高' } },
    { ...base, type: 'finding.assign', subject: 'DD-2', mode: 'shadow', source: 'session', payload: { assignees: null } },
    // the day of finding.note's `at` in America/Los_Angeles on the edges of daylight time, and `at` no day
    ...[
      '2026-03-08T09:59:59Z', '2026-03-08T10:00:00Z', '2026-03-09T06:59:59Z', '2026-03-09T07:00:00Z', '2026-11-01T08:59:59Z',
      '2026-11-01T09:00:00Z', '2026-11-02T07:59:59Z', '2026-11-02T08:00:00Z', '2024-02-29T07:59:59Z', '2007-03-11T10:00:00Z',
      '2006-07-01T12:00:00Z', '2026-02-29T12:00:00Z', '2026-12-05T24:00:00Z', '2026-12-05T12:00:00+00:00', 20261205,
    ].map((at, i) => ({ ...base, at, type: 'finding.note', subject: 'DD-1', mode: 'ledger', source: 'session', payload: { text: `第 ${i + 1} 条`, basis: i % 2 === 0 ? 'OD-D1' : 7 } })),
    { ...base, type: 'claim.propose', subject: 'DD-1', mode: 'ledger', payload: { claim: 'finding', record: rec, values: { resolves: 'DD-1', absorbs: ['DD-1', 'DD-1', 3], defers: ['DD-2'] } } },
    { ...base, type: 'claim.propose', subject: 'DD-1', mode: 'ledger', payload: { claim: 'finding', record: 7, values: { resolves: ['DD-1'] } } },
    { ...base, type: 'claim.confirm', subject: 'DD-1', mode: 'ledger', payload: { claim: 'finding', record: rec, values: { rejects: ['DD-1'], absorbs: ['DD-1'] }, commit: 'c'.repeat(40) } },
    { ...base, type: 'claim.confirm', subject: 'DD-2', mode: 'shadow', payload: { claim: 'finding', record: rec, values: { rejects: ['DD-2'], task: 3 }, commit: 'c'.repeat(40) } },
    { ...base, type: 'claim.reject', subject: '__proto__', mode: 'ledger', payload: { claim: 'finding', record: rec, values: null, reason: 'r' } },
    { ...base, type: 'genesis', subject: 'koine', mode: 'derived', source: 'importer', payload: { fact: 'finding.row', value: { id: 'DD-3', cells: ['DD-3', 1, 2, 3, '（高）（中）𝄞 文字', null], assignees: 'x', to_project: ['krepi'], to_id: [null], from_id: 3 }, source: 's' } },
    { ...base, type: 'genesis', subject: 'koine', mode: 'derived', source: 'importer', payload: { fact: 'finding.row', value: { id: 'CD-7', removed: true }, source: 's' } },
    { ...base, type: 'genesis', subject: 'koine', mode: 'derived', source: 'importer', payload: { fact: 'finding.row', value: { id: 'OD-D3', cells: [] }, source: 's' } },
    // corrections (review 1, M-1): a shadow correction of a finding only main holds acts on a copy; a
    // `corrects` that is not a safe integer is no correction (a registration again)
    { ...base, type: 'finding.open', subject: 'DD-3', mode: 'shadow', source: 'session', corrects: 30, payload: { stage: 'koine/0.3', text: '更正', assignees: [] } },
    { ...base, type: 'finding.open', subject: 'DD-2', mode: 'ledger', source: 'session', corrects: 2 ** 60, payload: { text: '不是更正' } },
    { ...base, type: 'finding.open', subject: 'DD-404', mode: 'ledger', source: 'session', corrects: 1.5, payload: { text: '也不是' } },
    { ...base, type: 'finding.open', subject: 'DD-1', mode: 'ledger', source: 'session', corrects: '1', payload: { text: '还不是' } },
    // the owner's commands (koine/0.4/A02/T00) of every shape: void or used before there is one, a target that is no object, a withdrawal
    // of itself, of `__proto__` and of what is there already, a command after its withdrawal, a signed answer without its number
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { void: 'key-revoked' } },
    { ...base, type: 'batch.open', subject: T, mode: 'ledger', payload: { batch: 1, command: '__proto__' } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { kind: 'withdraw', target: 'c' }, digest: 5 } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { kind: 'withdraw', target: { command: 'edge-52' } }, digest: 'd' } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { kind: 'withdraw', target: { command: '__proto__' }, object: '\u{1d11e}' }, digest: 'd' } },
    { ...base, type: 'batch.open', subject: T, mode: 'ledger', payload: { batch: 1, command: '__proto__' } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { kind: 'withdraw', target: { command: 'edge-51' }, object: 'e' }, digest: 'd' } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { target: {} }, digest: 'd' } },
    { ...base, type: 'owner.command', subject: 'c', mode: 'ledger', payload: { command: { kind: 'withdraw', target: { command: 'edge-47' }, object: 'e' }, digest: 'd' } },
    { ...base, type: 'decision.answer', subject: 'OD-D9', mode: 'shadow', payload: { command: {}, number: 7 } },
    { ...base, type: 'decision.answer', subject: 'OD-D9', mode: 'shadow', payload: { command: 'x', number: '7', file: 'f' } },
    { ...base, type: 'cutover', subject: 'koine', mode: 'ledger', payload: { stage: '0.3', commit: 'c' } },
  ];
  return raw.map((e, i) => ({ ...e, id: `edge-${i + 1}`, seq: i + 1 }) as unknown as LedgerEvent);
}

export const edgeFixture = (spec: LedgerSpec) => {
  const events = edgeEvents();
  return { events, final: jcs(replay(spec, events)) };
};

export const sortFixture = () => {
  const input = ['D2', '￿', '\u{1d11e}', '', 'D10', '', '__proto__', 'D1', 'a', 'é', '中', '\u{10ffff}', 'Z'];
  return { input, sorted: [...input].sort(byCodePoint) };
};
