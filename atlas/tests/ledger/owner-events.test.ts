// The owner's signed commands in the ledger (koine/0.4/A02/T00 D4; the task's cases 40, 41, 43, 44, 46 and 47): what event
// a command makes, and the guards of it, both ways round. How such an event gets here is owner-socket.test.ts.

import { describe, expect, it } from 'vitest';
import { commandDigest, commandFor, ownerWriterEvent, prng } from '../../ledger/fixtures.ts';
import { sha256 } from '../../ledger/hash.ts';
import { escapeCell, plainText } from '../../ledger/cells.ts';
import { citationsOf } from '../../extractor/sources/citations.ts';
import { parseMd } from '../../parse/md.ts';
import type { Command } from '../../shared/command/command.ts';
import { questionText } from '../../shared/command/digest.ts';
import { guard, hasDecisionBasis, type GuardContext, type GuardEvent } from '../../shared/ledger/guards.ts';
import { KINDS, SOURCES, TIERS } from '../../shared/ledger/kinds.ts';
import { answerLine, ownerEvent, voidEvent } from '../../shared/ledger/owner.ts';
import { applyEvent, cloneProjection, emptyProjection, replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { factsIndex } from '../../shared/ledger/facts.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { A, sampleEffectivity, samplePlan, spec, stored } from './agent-fixture.ts';

const HEX = 'c'.repeat(40);
const BASIS = { seq: 7, commit: HEX };
const CREW = { agents: { writers: 1, reviewers: 2, verifiers: 0 }, tiers: { writers: '强', reviewers: '中' } };
const OPEN = commandFor('advance', { task: A }, { action: 'open-batch', batch: 1, ...CREW, basis: BASIS }, 'e'.repeat(64));
const ask = { question: '批 1 用几名？', options: ['1+1', '先不开'], tasks: [A], criteria: [], asked_by: 'x' };

const numberOf = (c: Command) => ownerEvent(c, { digest: commandDigest(c), key: 'k1' }).id;
const withdraw = (c: Command, number = numberOf(c), object = commandDigest(c)) => commandFor('withdraw', { command: number }, {}, object, '2026-12-05T04:01:00Z', number);
const answer = (body: Command['body'], q = { decision: 'OD-D236', question: ask.question, options: ask.options, earlier: [] as string[] }, at = '2026-12-05T04:02:03Z') =>
  commandFor('answer', { decision: q.decision }, body, sha256(questionText(q)), at);

/** Events of main, in the order given, each with its seq. */
const chain = (...es: Record<string, unknown>[]) => es.map((e, i) => ({ mode: 'ledger', ...e, seq: i + 1 }) as unknown as LedgerEvent);
const main = (type: string, subject: string, payload: Record<string, unknown>, o: Partial<LedgerEvent> = {}) => ({ ...stored(0, type, subject, payload, o), mode: 'ledger' });
const started = [
  main('claim.confirm', A, { claim: 'start', record: 'progress/history/koine/x.md', values: {}, commit: HEX }, { source: 'reconciler' }),
];

/** The guards' answer for `ev` after `events`; every stored event is vouched for but those of the seqs `forged`. */
function judge(events: LedgerEvent[], ev: Record<string, unknown>, o: Partial<GuardContext> = {}, forged: number[] = []): string | null {
  const ctx: GuardContext = {
    spec, state: replay(spec, events), plan: samplePlan({ slots: [A], complete: [A], merged: [A] }), effectivity: sampleEffectivity({ koine: '台账', krepi: '台账' }),
    vouched: seq => (forged.includes(seq) ? undefined : events.find(e => e.seq === seq)), sha256, ...o,
  };
  return guard(ctx, ev as unknown as GuardEvent)?.code ?? null;
}

describe('the event of a command', () => {
  it('an advance and a withdrawal are about their own number, which is the id; the payload holds the command, its SHA-256 and the key\'s name, no more', () => {
    const digest = commandDigest(OPEN);
    expect(ownerEvent(OPEN, { digest, key: 'k2' })).toEqual({
      id: `cmd-20261205T040000Z-${digest.slice(0, 8)}`, type: 'owner.command', project: 'koine', subject: `cmd-20261205T040000Z-${digest.slice(0, 8)}`,
      payload: { command: OPEN, digest, key: 'k2' },
    });
    const gate = commandFor('advance', { stage: 'krepi/0.1' }, { action: 'gate', basis: BASIS }, 'e'.repeat(64));
    expect([ownerEvent(gate, { digest, key: 'k1' }).project, ownerEvent(withdraw(OPEN), { digest, key: 'k1' }).project, ownerEvent(withdraw(OPEN), { digest, key: 'k1', project: 'krepi' }).project]).toEqual(['krepi', 'koine', 'krepi']);
  });
  it('an answer is one line of what was chosen and written, then the earlier rounds; it has the signed answer\'s number and no file (case 46)', () => {
    const c = answer({ chosen: ['先不开'], own: '下周 | 再说', note: '见 [页](a.md)' });
    const { payload, ...e } = ownerEvent(c, { digest: 'd'.repeat(64), key: 'k1', project: 'koine', earlier: ['koine-20261204T0915Z', 'koine-20261204T091700Z'] });
    expect(e).toEqual({ id: 'cmd-20261205T040203Z-dddddddd', type: 'decision.answer', project: 'koine', subject: 'OD-D236' });
    expect(payload).toEqual({
      answer: '先不开；自填：下周 | 再说；备注：见 [页](a.md)；前几轮：koine-20261204T0915Z、koine-20261204T091700Z', answered_by: '负责人', number: 'koine-20261205T040203Z',
      command: c, digest: 'd'.repeat(64), key: 'k1',
    });
    expect([answerLine({ chosen: ['a', 'b'] }, []), answerLine({ chosen: [], own: 'c' }, [])]).toEqual(['a；b', '自填：c']);
  });
});

describe('a signed answer in a page\'s table (case 45)', () => {
  const read = (text: string) => parseMd(['| a | b |', '| --- | --- |', `| ${escapeCell(plainText(text))} | x |`, ''].join('\n')).tables()[0].rows;
  it('reads as it was written, whatever it holds: 2,000 texts of the marks that mean something in Markdown', () => {
    const marks = ['|', '\\', '[', ']', '(', ')', '(a.md)', '`', '*', '_', '~~', '<', '>', '<b>', '&', '&lt;', '#1', '!', '$', '$$', ':', '1', 'plans/koine.md:3', 'http:', ' ', '甲', 'b'];
    const rnd = prng(45);
    for (let i = 0; i < 2000; i++) {
      const text = `甲${Array.from({ length: 1 + Math.floor(rnd() * 12) }, () => marks[Math.floor(rnd() * marks.length)]).join('')}乙`;
      const rows = read(text), one = (s: string) => s.replace(/ +/g, ' ');
      expect([rows.length, rows[0].cells.length, rows[0].links, one(rows[0].plain[0])], text).toEqual([1, 2, [], one(text)]);
      expect(citationsOf('progress/projects/koine-0.4.md', [plainText(text)], new Set(['plans/koine.md'])), text).toEqual([]);
    }
  });
  it('an amount is no mathematics and an address no link', () => {
    expect(plainText('见 https://a.example/x 与 www.a.example，$5 或 $x$')).toBe('见 https\\://a.example/x 与 www\\.a.example，\\$5 或 \\$x\\$');
  });
});

describe('the owner\'s events are signed, and nothing else is (case 43)', () => {
  const events = chain(...started, main('decision.open', 'OD-D236', ask));
  const advance = ownerWriterEvent(OPEN), reply = ownerWriterEvent(answer({ chosen: ['1+1'] }), { project: 'koine' });
  it('each is taken as the verifier hands it over', () => {
    expect([judge(events, advance), judge(events, reply), judge(events, ownerWriterEvent(withdraw(OPEN)))]).toEqual([null, null, null]);
  });
  it('from any other source, or for a session, each is refused', () => {
    for (const source of SOURCES.filter(s => s !== 'signed')) {
      expect([source, judge(events, { ...advance, source }), judge(events, { ...reply, source })]).toEqual([source, 'source-not-signed', 'source-not-signed']);
    }
    expect([judge(events, advance, { writer: 'koine' }), judge(events, reply, { writer: 'koine' })]).toEqual(['source-not-signed', 'source-not-signed']);
  });
  it('no other kind is signed, whatever its payload', () => {
    const others = Object.keys(KINDS).filter(k => k !== 'owner.command' && k !== 'decision.answer');
    expect(others.length).toBeGreaterThan(25);
    for (const type of others) expect([type, judge(events, { ...advance, type })]).toEqual([type, 'not-signable']);
    const transcribed = { ...reply, payload: { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) } };
    expect([judge(events, transcribed), judge(events, { ...transcribed, id: 'x-12345678', source: 'transcribed' })]).toEqual(['no-such-command', null]);
  });
  it('an id of the owner\'s commands is nobody else\'s', () => {
    const phase = { ...main('task.resume', A, { basis: 'b' }), id: advance.id };
    for (const source of SOURCES.filter(s => s !== 'signed')) expect(judge(events, { ...phase, source })).toBe('id-reserved');
    expect(judge(events, { ...phase, id: 'command-12345' })).toBeNull();
  });
  it('is written for no trial and corrects nothing', () => {
    expect([judge(events, { ...advance, mode: 'shadow' }), judge(events, { ...advance, mode: 'derived' }), judge(events, { ...advance, corrects: 1 })]).toEqual(['not-in-ledger', 'not-in-ledger', 'signed-corrects']);
  });
  it('is what its command makes it: any other id, subject, project, digest, key or text is refused', () => {
    const p = advance.payload as Record<string, unknown>, r = reply.payload as Record<string, unknown>;
    const changed = {
      id: { ...advance, id: `${String(advance.id).slice(0, -1)}0` }, subject: { ...advance, subject: numberOf(withdraw(OPEN)) }, project: { ...advance, project: 'krepi' },
      digest: { ...advance, payload: { ...p, digest: 'f'.repeat(64) } }, command: { ...advance, payload: { ...p, command: { ...OPEN, body: { ...OPEN.body, batch: 2 } } } },
      type: { ...advance, type: 'decision.answer', subject: 'OD-D236' }, answer: { ...reply, payload: { ...r, answer: '先不开' } }, number: { ...reply, payload: { ...r, number: 'koine-20261205T040204Z' } },
      by: { ...reply, payload: { ...r, answered_by: '会话' } }, decision: { ...reply, subject: 'OD-D237' },
    };
    expect(Object.fromEntries(Object.entries(changed).map(([k, e]) => [k, judge(events, e)]))).toEqual(Object.fromEntries(Object.keys(changed).map(k => [k, 'not-as-signed'])));
    expect(judge(events, { ...advance, payload: { ...p, command: { ...OPEN, extra: 1 } } })).toBe('not-a-command');
    const { object: _, ...pause } = commandFor('pause', { task: A }, {}, '');
    expect(judge(events, ownerWriterEvent(pause))).toBe('not-signable'); // a command of the format that this task does not take
  });
  it('a kind without a guard of its own is refused, and the five that have none by the pages are not', () => {
    expect(judge(events, main('exporter.note', A, {}))).toBe('unknown-kind');
    for (const type of ['task.resume', 'task.pause', 'task.unpause', 'wait.clear', 'notice.send']) expect(judge(events, main(type, A, {}))).toBeNull();
    // every kind of the spec is named by the guards
    for (const type of Object.keys(KINDS)) expect([type, judge(events, main(type, A, {}, { source: 'reconciler' }))]).not.toEqual([type, 'unknown-kind']);
  });
});

describe('a signed answer', () => {
  const c = answer({ chosen: ['1+1'] }), reply = ownerWriterEvent(c, { project: 'koine' });
  const asked = chain(...started, main('decision.open', 'OD-D236', ask));
  it('to a question that was changed since, answered, or that the agent does not vouch for, is refused (cases 38 and 39)', () => {
    const corrected = chain(...started, main('decision.open', 'OD-D236', ask), main('decision.open', 'OD-D236', { ...ask, options: ['1+1', '1+2'] }, { corrects: 2 }));
    const tasksOnly = chain(...started, main('decision.open', 'OD-D236', ask), main('decision.open', 'OD-D236', { ...ask, tasks: [] }, { corrects: 2 }));
    const earlier = chain(...started, main('decision.open', 'OD-D236', { ...ask, earlier: ['koine-20261204T0915Z'] }));
    const done = chain(...started, main('decision.open', 'OD-D236', ask), main('decision.answer', 'OD-D236', { answer: 'a', answered_by: 'owner', file: 'f', sha256: 'ab'.repeat(32) }, { source: 'transcribed' }));
    const imported = chain(main('genesis', 'koine', { fact: 'decision.row', value: { id: 'OD-D236', table: 'open' }, source: 's' }, { source: 'importer' }));
    expect({
      corrected: judge(corrected, reply), tasksOnly: judge(tasksOnly, reply), earlier: judge(earlier, reply), done: judge(done, reply), unasked: judge(chain(...started), reply),
      forged: judge(asked, reply, {}, [2]), unwired: judge(asked, reply, { vouched: undefined }), imported: judge(imported, reply),
    }).toEqual({
      corrected: 'question-changed', tasksOnly: null, earlier: 'question-changed', done: 'decision-not-open', unasked: 'decision-not-open',
      forged: 'not-vouched', unwired: 'not-vouched', imported: 'not-vouched',
    });
  });
  it('takes the options as they are, once each', () => {
    const of = (chosen: string[]) => judge(asked, ownerWriterEvent(answer({ chosen }), { project: 'koine' }));
    expect([of(['1+1', '先不开']), of(['1+3']), of(['1+1', '1+1'])]).toEqual([null, 'not-an-option', 'not-an-option']);
  });
  it('is once in the ledger, and its number is no other answer\'s', () => {
    const q2 = { decision: 'OD-D237', question: ask.question, options: ask.options, earlier: [] };
    const both = chain(...started, main('decision.open', 'OD-D236', ask), main('decision.open', 'OD-D237', ask), reply);
    expect(judge(both, reply)).toBe('command-exists');
    expect(judge(both, ownerWriterEvent(answer({ chosen: ['先不开'] }, q2), { project: 'koine' }))).toBe('answer-number-taken');
    expect(judge(both, ownerWriterEvent(answer({ chosen: ['先不开'] }, q2, '2026-12-05T04:02:04Z'), { project: 'koine' }))).toBeNull();
  });
  it('is corrected by no transcription', () => {
    const file = { answer: 'b', answered_by: 'owner', file: 'f', sha256: 'cd'.repeat(32) };
    const signed = chain(...started, main('decision.open', 'OD-D236', ask), reply);
    expect(replay(spec, signed).groups.main.decisions['OD-D236']).toEqual({ state: 'answered', tasks: [A], criteria: [], file: null, sha256: null, seq: 3, signed: 'koine-20261205T040203Z' });
    expect(judge(signed, main('decision.answer', 'OD-D236', file, { source: 'transcribed', corrects: 3 }))).toBe('answer-signed');
  });
});

describe('what becomes of an advance (cases 40, 41 and 44)', () => {
  const number = numberOf(OPEN), signed = ownerWriterEvent(OPEN), back = ownerWriterEvent(withdraw(OPEN));
  const voided = { ...signed, ...voidEvent({ number, digest: commandDigest(OPEN), key: 'k1', project: 'koine' }) };
  const batch = (more: Record<string, unknown> = {}) => main('batch.open', A, { batch: 1, criteria: ['D1'], ...CREW, command: number, ...more });
  const there = chain(...started, signed);
  it('a batch that names it is the one it asks for, down to the tiers', () => {
    expect(judge(there, batch())).toBeNull();
    const other = {
      agents: batch({ agents: { ...CREW.agents, reviewers: 1 } }), total: batch({ agents: { total: 3 } }), tiers: batch({ tiers: { writers: '强' } }), noTiers: batch({ tiers: undefined }), noAgents: batch({ agents: undefined }),
    };
    expect(Object.fromEntries(Object.entries(other).map(([k, e]) => [k, judge(there, e)]))).toEqual(Object.fromEntries(Object.keys(other).map(k => [k, 'not-as-signed'])));
    // the next batch, of a command for this one; another action; another task
    const after1 = chain(...started, main('batch.open', A, { batch: 1, criteria: [] }), signed);
    expect(judge(after1, batch({ batch: 2 }))).toBe('not-as-signed');
    const start = commandFor('advance', { task: A }, { action: 'start', ...CREW, basis: BASIS }, 'e'.repeat(64));
    expect(judge(chain(...started, ownerWriterEvent(start)), batch({ command: numberOf(start) }))).toBe('not-as-signed');
    const elsewhere = commandFor('advance', { task: 'koine/0.3/A05/T01' }, OPEN.body, 'e'.repeat(64));
    expect(judge(chain(...started, ownerWriterEvent(elsewhere)), batch({ command: numberOf(elsewhere) }))).toBe('not-as-signed');
  });
  it('one that the ledger lacks, or the agent does not vouch for, opens no batch, nor does an answer or a trial', () => {
    expect([judge(chain(...started), batch()), judge(there, batch(), {}, [2]), judge(there, { ...batch(), mode: 'shadow' })]).toEqual(['no-such-command', 'not-vouched', 'start-not-effective']);
    const reply = ownerWriterEvent(answer({ chosen: ['1+1'] }), { project: 'koine' });
    expect(judge(chain(...started, main('decision.open', 'OD-D236', ask), reply), batch({ command: reply.id }))).toBe('no-such-command');
  });
  it('taken back, void or used, it opens none; and what is used, void or taken back is not taken back', () => {
    const used = chain(...started, signed, batch());
    const next = main('batch.open', A, { batch: 2, criteria: [], ...CREW, command: number });
    expect([judge(chain(...started, signed, back), batch()), judge(chain(...started, signed, voided), batch()), judge(used, next)]).toEqual(['command-withdrawn', 'command-voided', 'command-used']);
    const again = ownerWriterEvent(withdraw({ ...OPEN }), {}, {});
    const late = ownerWriterEvent(commandFor('withdraw', { command: number }, {}, commandDigest(OPEN), '2026-12-05T04:09:00Z'));
    expect([judge(there, again), judge(used, again), judge(chain(...started, signed, voided), again), judge(chain(...started, signed, back), late)]).toEqual([null, 'command-used', 'command-voided', 'command-withdrawn']);
  });
  it('a withdrawal that comes first keeps it out; one that names another text, an answer or a withdrawal is refused', () => {
    expect([judge(chain(back), signed), judge(there, ownerWriterEvent(withdraw(OPEN, number, 'f'.repeat(64))))]).toEqual(['command-withdrawn', 'not-as-signed']);
    const c = answer({ chosen: ['1+1'] }), events = chain(...started, main('decision.open', 'OD-D236', ask), ownerWriterEvent(c, { project: 'koine' }), back);
    expect([judge(events, ownerWriterEvent(withdraw(c))), judge(events, ownerWriterEvent(withdraw(withdraw(OPEN))))]).toEqual(['not-withdrawable', 'not-withdrawable']);
  });
  it('is void only as it stands there, by the key that signed it', () => {
    expect([judge(there, voided), judge(chain(...started), voided), judge(chain(...started, signed, batch()), voided)]).toEqual([null, 'no-such-command', 'command-used']);
    expect([judge(there, { ...voided, payload: { ...voided.payload, key: 'k2' } }), judge(there, { ...voided, id: number }), judge(there, voided, {}, [2])]).toEqual(['not-as-signed', 'not-as-signed', 'no-such-command']);
    expect(judge(there, signed)).toBe('command-exists');
  });
  it('is void only where the ledger shows that it was not done; the other steps do not show there', () => {
    const claim = (verb: string, of: string) => main(`claim.${verb}`, A, { claim: of, record: 'progress/history/koine/x.md', values: {}, commit: HEX }, { source: 'reconciler' });
    const opened = (n: number) => main('batch.open', A, { batch: n, criteria: ['D1'] });
    /** The guards' answer to its voiding, after it was signed and `then` came. */
    const voids = (action: string, body: Record<string, unknown>, before: Record<string, unknown>[], then: Record<string, unknown>[], target: Command['target'] = { task: A }) => {
      const c = commandFor('advance', target, { action, ...body, basis: BASIS }, 'e'.repeat(64)), e = ownerWriterEvent(c, {}, target.stage ? { project: 'koine' } : {});
      const events = chain(...before, e, ...then), claims = factsIndex(spec, events).claims;
      return judge(events, { ...e, ...voidEvent({ number: numberOf(c), digest: commandDigest(c), key: 'k1', project: 'koine' }) }, { claimed: (t, k) => claims.get(t)?.has(k) ?? false });
    };
    const done = {
      start: [voids('start', CREW, [], []), voids('start', CREW, [], [claim('propose', 'start')]), voids('start', CREW, [], [claim('confirm', 'start')]), voids('start', CREW, [], [claim('propose', 'start'), claim('reject', 'start')])],
      'open-batch': [voids('open-batch', { batch: 2, ...CREW }, started, [opened(1)]), voids('open-batch', { batch: 2, ...CREW }, started, [opened(1), opened(2)]), voids('open-batch', { batch: 1, ...CREW }, started, [opened(1), opened(2)])],
      'write-stop': [voids('write-stop', {}, started, []), voids('write-stop', {}, started, [main('task.stop', A, { basis: 'x' })]), voids('write-stop', {}, started, [main('task.stop', A, { basis: 'x' }), main('task.resume', A, { basis: 'x' })])],
      close: [voids('close', {}, started, []), voids('close', {}, started, [claim('propose', 'close')]), voids('close', {}, started, [claim('confirm', 'close')]), voids('close', {}, started, [claim('propose', 'close'), claim('reject', 'close')])],
    };
    expect(done).toEqual({ start: [null, 'command-done', 'command-done', null], 'open-batch': [null, 'command-done', 'command-done'], 'write-stop': ['command-unsure', 'command-done', 'command-unsure'], close: [null, 'command-done', 'command-done', null] });
    expect([voids('gate', {}, [], [], { stage: 'koine/0.4' }), ...['plan-change', 'notify', 'unblock'].map(a => voids(a, {}, started, []))]).toEqual(Array(4).fill('command-unsure'));
  });
  it('is of a task or a stage of the key table', () => {
    const of = (target: Command['target'], project: string) => judge([], ownerWriterEvent(commandFor('advance', target, { action: 'notify', basis: BASIS }, 'e'.repeat(64)), {}, { project }));
    expect([of({ task: 'koine/0.4/A02/T00' }, 'koine'), of({ stage: 'krepi/0.1' }, 'krepi'), of({ task: 'nope/0.1/A00/T00' }, 'nope'), of({ stage: 'nope/0.1' }, 'nope')]).toEqual([null, null, 'not-in-plan', 'not-in-plan']);
  });
  it('tiers: one or two of three are enough, none is not, nor is one for a role without an agent; one of a total or alone is not known to be such', () => {
    const open = (agents: unknown, tiers: unknown) => judge(chain(...started), main('batch.open', A, { batch: 1, criteria: [], ...(agents ? { agents } : {}), tiers }));
    const all = { writers: 1, reviewers: 1, verifiers: 1 };
    expect([open(all, { writers: '强' }), open(all, { writers: '强', verifiers: '轻' }), open(all, Object.fromEntries(Object.keys(all).map(r => [r, '中'])))]).toEqual([null, null, null]);
    expect([open(all, {}), open({ ...all, verifiers: 0 }, { writers: '强', verifiers: '轻' })]).toEqual(['no-tier', 'tier-without-agent']);
    expect([open({ total: 2 }, { writers: '强' }), open(undefined, { writers: '强' })]).toEqual([null, null]);
    expect(TIERS).toEqual(['轻', '中', '强']);
  });
});

describe('a signed answer as a basis (case 47)', () => {
  it('of krepi, kyto and krino to the second, and not to the minute', () => {
    for (const p of ['krepi', 'kyto', 'krino']) {
      expect([hasDecisionBasis(spec, p, `依据 ${p}-20270115T083012Z。`), hasDecisionBasis(spec, p, `依据 ${p}-20270115T0830Z。`), hasDecisionBasis(spec, p, `依据 ${p}-544。`)]).toEqual([true, false, true]);
    }
    expect(hasDecisionBasis(spec, 'krepi', '依据 kyto-20270115T083012Z。')).toBe(false);
  });
});

describe('a projection without signed commands', () => {
  it('has no such map, and the first signed command makes it', () => {
    const p = replay(spec, chain(...started));
    expect(Object.hasOwn(p.groups.main, 'commands')).toBe(false);
    expect(Object.hasOwn(cloneProjection(p).groups.main, 'commands')).toBe(false);
    const copy = cloneProjection(p);
    applyEvent(spec, copy, { ...ownerWriterEvent(OPEN), seq: 2 } as unknown as LedgerEvent);
    expect([Object.keys(copy.groups.main.commands!), p.groups.main.commands]).toEqual([[numberOf(OPEN)], undefined]);
    const next = cloneProjection(copy);
    applyEvent(spec, next, { ...ownerWriterEvent(withdraw(OPEN)), seq: 3 } as unknown as LedgerEvent);
    expect([copy.groups.main.commands![numberOf(OPEN)].state, next.groups.main.commands![numberOf(OPEN)].state]).toEqual(['stands', 'withdrawn']);
  });
  it('a kind that the reader does not know changes the subject\'s seq and nothing else (an older page and a newer kind)', () => {
    const p = emptyProjection();
    applyEvent(spec, p, { ...main('owner.other', 'cmd-1', { command: {} }), seq: 1 });
    expect(p.groups.main).toEqual({ ...emptyProjection().groups.main, subjects: { 'cmd-1': 1 } });
  });
  it('the forms of the events above are good', () => {
    for (const e of [ownerWriterEvent(OPEN), ownerWriterEvent(withdraw(OPEN)), ownerWriterEvent(answer({ chosen: ['1+1'] }), { project: 'koine' })]) expect(validateEvent(spec, e)).toBeUndefined();
  });
});
