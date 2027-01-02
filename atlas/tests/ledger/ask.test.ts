// What the session of a task may ask the owner (koine/0.4/A02/T03, batch 1): the form of a question (shared/ask.ts), the guards, and the
// numbers that the agent takes for it. The cases are the rows of progress/data/koine-0.4/a02-t03-cases.tsv.

import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent, type Answer } from '../../ledger/agent/agent.ts';
import { Store } from '../../ledger/agent/store.ts';
import { isInner } from '../../ledger/inner.ts';
import { type Ask, askedOf, type Asked, problemOf } from '../../shared/ask.ts';
import { FactsIndexer } from '../../shared/ledger/facts.ts';
import { guard, type GuardContext, type GuardEvent, mayTake } from '../../shared/ledger/guards.ts';
import { type LedgerEvent, replay } from '../../shared/ledger/projection.ts';
import { sessionNameOf } from '../../shared/session-names.ts';
import { ACTOR, FakeServer, sampleEffectivity, samplePlan, spec, stored } from './agent-fixture.ts';

const TASK = 'koine/0.4/A02/T03', OTHER = 'koine/0.4/A02/T04';
const SESSION = { session: 'task', label: sessionNameOf(TASK) };
const ask = (more: Partial<Ask> = {}): Ask => ({ question: '先做哪一半？', options: [{ label: '服务端' }, { label: '页面' }], multiple: false, ...more });
const asked = (more: Partial<Asked> = {}, task = TASK): Asked => ({ ...askedOf(ask(), task), ...more });
/** Addresses and names that are nobody's: of the ranges that documents use, or put together here, so that no check of this repository finds them. */
const PRIVATE = ['10', '1', '2', '3'].join('.'), SHARED = ['100', '64', '1', '2'].join('.'), LOCAL6 = ['fd00', '', '1'].join(':'), HOST = ['sample', 'local'].join('.');
const KEY = `ghp_${'a1B2'.repeat(9)}`;
const BAD: [what: string, text: string, wrong: string][] = [
  ['601 characters', '字'.repeat(601), 'long'], ['a line break', '先做\n哪一半', 'newline'], ['a line separator', '先做\u2028哪一半', 'newline'], ['a key', `用 ${KEY} 吗`, 'secret'], ['an e-mail address', '发给 someone@example.com 吗', 'mail'],
  ['a path of a user', '删 /Users/someone/a 吗', 'path'], ['a path of a volume', '删 /Volumes/sample/a 吗', 'path'], ['a private path', '删 /private/sample 吗', 'path'], ['a path from home', '删 ~/sample 吗', 'path'],
  ['a private address', `连 ${PRIVATE} 吗`, 'address'], ['a shared address', `连 ${SHARED}:80 吗`, 'address'], ['a private address of IPv6', `连 [${LOCAL6}] 吗`, 'address'], ['one right after a word', `IPv6:${LOCAL6}`, 'address'],
  ['a host inside', `连 ${HOST} 吗`, 'host'], ['a host inside, with more', 'sample.internal：8080 开着吗', 'host'], ['a character that is not seen', '先做\u200b哪一半', 'unseen'], ['one that turns the order', '先做\u202e哪一半', 'unseen'],
  ['a control character', '先做\u0007哪一半', 'control'], ['a tab', '先做\t哪一半', 'control'], ['nothing', ' ', 'empty'],
];

describe('a question as the ledger has it', () => {
  it('A02/T03, design rows 2, 3 and 5: each option in one line, the recommended one and how many may be chosen said at the end, and whose it is', () => {
    const q = ask({ question: '先做哪些？', options: [{ label: '服务端', description: '两天' }, { label: '页面' }], multiple: true, recommended: '服务端', criteria: ['D1', 'D2'] });
    expect(askedOf(q, TASK)).toEqual({ question: '先做哪些？（可以选几项）', options: ['服务端：两天（推荐）', '页面'], tasks: [TASK], criteria: [`${TASK}#D1`, `${TASK}#D2`], asked_by: 'Koine 0.4 A02/T03' });
    expect(askedOf(ask(), TASK)).toMatchObject({ question: '先做哪一半？（只选一项）', options: ['服务端', '页面'], criteria: [] });
  });

  const problem = (more: Partial<Ask>) => problemOf(askedOf(ask(more), TASK), isInner);
  it('A02/T03, case 5: 600 characters are taken, without what is added to them, and an option has 300', () => {
    const long = (n: number) => [{ label: '字'.repeat(n - 3), description: '字字' }, { label: '页面' }];
    expect([problem({ question: '字'.repeat(600), multiple: true }), problem({ options: long(300), recommended: '字'.repeat(297) })]).toEqual([undefined, undefined]);
    expect(problem({ options: long(301) })).toEqual({ wrong: 'long', option: 0 });
  });
  it('A02/T03, case 5: what may not be in the public ledger is not taken, in the question or in an option, and it is said which it is', () => {
    for (const [what, text, wrong] of BAD) {
      expect(problem({ question: text }), what).toEqual({ wrong });
      if (wrong !== 'long') expect(problem({ options: [{ label: '服务端' }, { label: '页面', description: text }] }), what).toEqual(wrong === 'empty' ? undefined : { wrong, option: 1 });
    }
  });
  it('A02/T03, case 5: what only looks a little like these is taken', () => {
    for (const text of ['koine@e441ebecf 的 atlas/private/x.ts', '改 .claude/settings.local.json 吗', '08:30:12 之后再做？', '升到 1.2.3.4 吗，还是 std::vector', '看 https://example.com/Users/a', '连 192.0.2.1 还是 2001:db8::1']) expect(problem({ question: text }), text).toBeUndefined();
  });
  it('A02/T03, case 4: 2 to 6 options, none twice, the recommended one the first', () => {
    const labels = (...all: string[]) => all.map(label => ({ label }));
    expect([problem({ options: labels('一') }), problem({ options: labels(...'一二三四五六七') }), problem({ options: labels(...'一二三四五六') })]).toEqual([{ wrong: 'count' }, { wrong: 'count' }, undefined]);
    expect([problem({ options: labels('一', '二', '一') }), problem({ options: labels('一', '二'), recommended: '二' })]).toEqual([{ wrong: 'twice', option: 2 }, { wrong: 'recommended', option: 1 }]);
    expect(problemOf({ question: 'x', options: ['一（推荐）', '一'] }, isInner)).toEqual({ wrong: 'twice', option: 1 });
  });
});

// The guards, each judged on a list of events.

const AT = '2027-01-15T08:00:00Z';
const lease = stored(1, 'id.lease', 'OD-D', { from: 700, to: 799 }, { mode: 'ledger' });
const opened = (seq: number, n: number, more: Partial<LedgerEvent> = {}): LedgerEvent => stored(seq, 'decision.open', `OD-D${n}`, { ...asked() }, { mode: 'ledger', actor: SESSION, at: AT, ...more });
const TRANSCRIBED = { answer: '页面', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) };
const answers = (seq: number, n: number) => stored(seq, 'decision.answer', `OD-D${n}`, TRANSCRIBED, { mode: 'ledger', source: 'transcribed', at: AT });
function judged(events: LedgerEvent[], ev: Partial<GuardEvent>, more: Partial<GuardContext> = {}) {
  const ix = new FactsIndexer(spec);
  events.forEach(e => ix.add(e));
  const ctx: GuardContext = { spec, state: replay(spec, events), plan: samplePlan(), effectivity: sampleEffectivity({ koine: '台账', kalyx: '台账' }), writer: 'koine', registrations: () => ix.registrations(), isInner, ...more };
  return guard(ctx, { type: 'decision.open', project: 'koine', subject: 'OD-D790', mode: 'ledger', source: 'session', actor: SESSION, at: AT, payload: { ...asked() }, ...ev });
}
const code = (...a: Parameters<typeof judged>) => judged(...a)?.code ?? null;

describe('what the session of a task may register', () => {
  it('A02/T03, case 6: a question of its own task, in its own name, and nothing else; each refusal has its code', () => {
    const open = [lease, opened(2, 700)], payload = (more: Partial<Asked>, task?: string) => ({ payload: { ...asked(more, task) } });
    expect(code([lease], {})).toBeNull();
    expect({
      correction: code(open, { subject: 'OD-D700', corrects: 2 }), two: code([lease], payload({ tasks: [TASK, OTHER] })), none: code([lease], payload({ tasks: [] })), project: code([lease], payload({ tasks: ['kalyx/0.3/F06/T01'] })),
      task: code([lease], payload({}, OTHER)), name: code([lease], payload({ asked_by: 'Koine 0.4' })), proof: code([lease], { actor: { ...SESSION, role: 'proof' } }), leased: code([lease], { subject: 'OD-D900' }),
      again: code(open, { subject: 'OD-D700' }), trial: code([lease], { mode: 'shadow' }), lease: code([lease], { type: 'id.lease', subject: 'OD-D', payload: { from: 800, to: 809 } }), finding: code([lease], { type: 'finding.open', subject: 'DD-900', payload: {} }),
    }).toEqual({
      correction: 'not-project-session', two: 'ask-one-task', none: 'ask-one-task', project: 'ask-other-project', task: 'ask-other-task', name: 'ask-asked-by', proof: 'proof-not-by-project', leased: 'number-not-leased',
      again: 'decision-exists', trial: 'not-project-session', lease: 'not-project-session', finding: 'not-project-session',
    });
    // A page or a caller from before gives the guards neither: there it is as it was.
    expect([code([lease], {}, { registrations: undefined }), code([lease], {}, { isInner: undefined })]).toEqual(['not-project-session', 'not-project-session']);
  });
  it('A02/T03, case 6: of the numbers it takes those of its project\'s decisions, and no other', () => {
    const take = (prefix: string, actor: Parameters<typeof mayTake>[2] = SESSION) => mayTake(spec, 'koine', actor, prefix)?.code ?? null;
    expect([take('OD-D'), take('DD'), take('OD-C'), take('ADR')]).toEqual([null, 'not-project-session', 'other-project-subject', 'not-project-session']);
    expect([take('OD-D', { ...SESSION, role: 'proof' }), take('OD-D', { session: 'task', label: 'Kalyx 0.3 F06/T01' }), take('OD-D', { session: 'task', label: `${SESSION.label} 证明` }), take('OD-D', { session: 'task', label: 'Koine 0.4' })])
      .toEqual(['proof-takes-no-number', ...Array(3).fill('not-project-session')]);
  });
  it('A02/T03, case 10: what the tool does not take the guards refuse too, for the same reason, and say what to do', () => {
    for (const [what, text, wrong] of BAD) expect(judged([lease], { payload: { ...asked({ question: text }) } }), what).toMatchObject({ code: `ask-${wrong}`, reason: expect.stringContaining('the question ') });
    expect(judged([lease], { payload: { ...asked({ options: ['服务端', '发给 someone@example.com'] }) } })).toEqual({ code: 'ask-mail', reason: 'option 2 has an e-mail address: take it out, the ledger is public' });
  });
  it('A02/T03, case 6: it has no note, which nobody looks at, and names no criterion but the task\'s own', () => {
    expect(judged([lease], { note: '发给 someone@example.com' })).toMatchObject({ code: 'ask-note', reason: expect.stringContaining('into the question') });
    expect([[`${TASK}#D1`, `${TASK}#D2`], [`${TASK}#D1`, `${OTHER}#D1`], ['kalyx/0.3/F06/T01#D1']].map(criteria => code([lease], { payload: { ...asked({ criteria }) } }))).toEqual([null, 'ask-criteria', 'ask-criteria']);
    expect(code([lease], { note: 'x', payload: { ...asked({ criteria: [`${OTHER}#D1`] }) }, actor: ACTOR })).toBeNull();
  });
  it('A02/T03, case 13: 12 in 24 hours by the time of each, and 8 without an answer; those of other tasks and of the project session do not count', () => {
    const early = '2027-01-14T08:00:00Z', some = (n: number, more: Partial<LedgerEvent> = {}, from = 0) => Array.from({ length: n }, (_, i) => [opened(2 + 2 * (from + i), 700 + from + i, more), answers(3 + 2 * (from + i), 700 + from + i)]).flat();
    const open = (n: number) => Array.from({ length: n }, (_, i) => opened(2 + i, 700 + i));
    expect([code([lease, ...some(11)], {}), code([lease, ...some(12)], {}), code([lease, ...some(12, { at: early })], {})]).toEqual([null, 'ask-too-many', null]);
    expect([code([lease, ...open(7)], {}), code([lease, ...open(8)], {}), code([lease, ...open(8), answers(10, 703)], {})]).toEqual([null, 'ask-too-many-open', null]);
    const others = [...some(12, { actor: ACTOR }), ...some(12, { payload: { ...asked({}, OTHER) }, actor: { session: 'task', label: sessionNameOf(OTHER) } }, 12)];
    expect(code([lease, ...others], {})).toBeNull();
    // The project session has given one to another task since: it was asked by this one all the same.
    expect(code([lease, ...some(11), opened(24, 720), stored(25, 'decision.open', 'OD-D720', { ...asked({ tasks: [OTHER] }) }, { mode: 'ledger', corrects: 24, at: AT })], {})).toBe('ask-too-many');
  });
  it('A02/T03, case 11: its answer is the owner\'s signature or the project session\'s transcription, also where that one has corrected the question', () => {
    const open = [lease, opened(2, 700)], corrected = [...open, stored(3, 'decision.open', 'OD-D700', { ...asked({ question: '先做哪一样？' }) }, { mode: 'ledger', corrects: 2, at: AT })], answer = { type: 'decision.answer', subject: 'OD-D700', source: 'transcribed', payload: TRANSCRIBED };
    expect([code(open, answer), code(corrected, answer), code(corrected, { ...answer, actor: { ...SESSION, label: 'another' } })]).toEqual(Array(3).fill('ask-answer'));
    expect([code(open, { ...answer, actor: ACTOR }), code(corrected, { ...answer, actor: ACTOR })]).toEqual([null, null]);
    // Of a question of the project session's a task's session may transcribe the answer, as before.
    expect(code([lease, opened(2, 700, { actor: ACTOR })], answer)).toBeNull();
  });
  it('A02/T03, case 7: what the project session may write, and what it may not, is as it was before', () => {
    const open = [lease, opened(2, 700, { actor: ACTOR }), opened(3, 701)], plain = { question: '长'.repeat(900), options: ['一'], tasks: [], criteria: [], asked_by: 'x' }, before = { registrations: undefined, isInner: undefined };
    const events: Partial<GuardEvent>[] = [
      { payload: plain }, { payload: { ...plain, tasks: [TASK, OTHER], question: '发给 someone@example.com\n吗' } }, { payload: plain, mode: 'shadow' }, { payload: plain, subject: 'OD-D900' }, { payload: plain, subject: 'OD-D700' }, { payload: plain, subject: 'OD-D700', corrects: 2 }, { payload: plain, subject: 'OD-D701', corrects: 3 },
      { payload: plain, subject: 'OD-D701', corrects: 2 }, { type: 'decision.answer', subject: 'OD-D700', source: 'transcribed', payload: TRANSCRIBED }, { type: 'decision.answer', subject: 'OD-D701', source: 'transcribed', payload: TRANSCRIBED }, { type: 'decision.answer', subject: 'OD-D701', payload: TRANSCRIBED },
      { type: 'id.lease', subject: 'OD-D', payload: { from: 800, to: 809 } }, { type: 'id.lease', subject: 'OD-D', payload: { from: 800, to: 801 } }, { type: 'id.return', subject: 'OD-D', payload: { from: 790, to: 799 } }, { payload: plain, project: 'kalyx', subject: 'OD-C700' },
      { type: 'notice.send', subject: 'koine', payload: { to: ['kalyx'], about: 'koine#1', kind: 'consult' } }, { payload: plain, actor: { ...ACTOR, role: 'proof' } },
    ];
    const now = events.map(ev => judged(open, { actor: ACTOR, ...ev })), was = events.map(ev => judged(open, { actor: ACTOR, ...ev }, before));
    expect(now).toEqual(was);
    expect(now.map(w => w?.code ?? null)).toEqual([null, null, 'number-not-leased', 'number-not-leased', 'decision-exists', null, null, 'not-the-registration', null, null, 'source-not-transcribed', null, 'lease-size', null, 'other-project', null, 'proof-takes-no-number']);
    // And of a task's session all that is no question of its own.
    const task = [{ type: 'notice.send', subject: TASK, payload: { to: ['kalyx'], about: 'koine#1', kind: 'criterion' } }, { type: 'decision.answer', subject: 'OD-D700', source: 'transcribed', payload: TRANSCRIBED }, { subject: 'OD-D700', corrects: 2 }, { type: 'finding.note', subject: 'DD-1', payload: {} }, { type: 'id.return', subject: 'OD-D', payload: { from: 790, to: 799 } }];
    expect(task.map(ev => judged(open, ev))).toEqual(task.map(ev => judged(open, ev, before)));
  });
  it('A02/T03, design row 11: who registered a decision first is kept by the index, in a copy of it too', () => {
    const ix = new FactsIndexer(spec), first = opened(2, 700), copy = ix.clone();
    [first, stored(3, 'decision.open', 'OD-D700', { ...asked({ tasks: [OTHER] }) }, { mode: 'ledger', corrects: 2 }), opened(4, 701, { mode: 'shadow' })].forEach(e => ix.add(e));
    expect([...ix.registrations()]).toEqual([['OD-D700', { at: AT, ...SESSION, tasks: [TASK] }]]);
    expect([copy.registrations().size, ix.clone().registrations()]).toEqual([0, ix.registrations()]);
  });
});

// The agent.

const W = '/w/worktrees', KOINE = `${W}/koine/0.4-a02-t03`;
const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach(d => rmSync(d, { recursive: true, force: true })));
/** With `n` numbers of OD-D leased. */
function agentWith(n: number, server = new FakeServer(), dir = mkdtempSync(path.join(tmpdir(), 'ledger-ask-'))) {
  dirs.push(dir);
  let now = Date.parse(AT);
  if (n > 0 && server.events.length === 0) server.inject({ id: 'lease-sample-1', type: 'id.lease', project: 'koine', subject: 'OD-D', mode: 'ledger', source: 'session', actor: ACTOR, at: AT, payload: { from: 1, to: n } });
  const agent = new Agent({ spec, store: new Store(dir), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: W, plan: samplePlan(), effectivity: sampleEffectivity({ koine: '台账', kalyx: '台账' }), now: () => new Date((now += 1000)).toISOString().replace(/\.\d+Z$/, 'Z') });
  const takes = (drafts: object[] | undefined, actor: object = SESSION, prefix = 'OD-D') => agent.handle({ op: 'take', actor, prefix, ...(drafts && { events: drafts }) }, KOINE);
  const opens = (subject: string, q = asked()) => agent.handle({ op: 'submit', actor: SESSION, events: [{ type: 'decision.open', subject, payload: q }] }, KOINE);
  /** Ask so many, as `ask` does: judged together, a number for each, and then one written after the other. */
  const asks = async (n: number, q = asked()): Promise<[Answer, ...string[]]> => {
    const a = await takes(drafts(n, q)), said: string[] = [];
    for (const number of a.numbers ?? []) said.push((await opens(number, q)).outcomes![0].status);
    return [a, ...said];
  };
  return { agent, server, dir, takes, opens, asks, leases: () => server.events.filter(e => e.type === 'id.lease').slice(n > 0 ? 1 : 0), asked: () => server.events.filter(e => e.type === 'decision.open').map(e => e.subject), later: (ms: number) => (now += ms) };
}
const drafts = (n: number, q = asked()) => Array.from({ length: n }, () => ({ type: 'decision.open', payload: q }));

describe('the numbers of its questions', () => {
  it('A02/T03, case 9: none is leased, or two are left and it asks four: the agent leases in its own name, and all are registered', async () => {
    for (const [left, n, leased] of [[0, 1, 1], [2, 4, 1], [0, 4, 1]]) {
      const a = agentWith(left), [taken, ...said] = await a.asks(n);
      expect([taken.numbers?.length, said, a.asked(), a.leases().length], `${left} left`).toEqual([n, Array(n).fill('stored'), taken.numbers, leased]);
      for (const e of a.leases()) expect(e).toMatchObject({ actor: { session: 'project', label: 'ledger-agent' }, source: 'session', subject: 'OD-D' });
    }
  });
  it('A02/T03, case 9: what the project session is short of it leases itself, as before', async () => {
    const a = agentWith(2);
    expect(await a.takes(undefined, ACTOR)).toMatchObject({ ok: true, number: 'OD-D01' });
    expect(a.leases()).toMatchObject([{ actor: ACTOR }]);
  });
  it('A02/T03, case 9: homelab is away and the lease used up: lease-exhausted, none is registered, and no number is kept', async () => {
    const a = agentWith(2);
    await a.agent.refresh();
    a.server.online = false;
    expect(await a.takes(drafts(3))).toMatchObject({ ok: false, code: 'lease-exhausted' });
    a.server.online = true;
    expect(await a.takes(drafts(2))).toMatchObject({ ok: true, numbers: ['OD-D01', 'OD-D02'] });
    expect(a.asked()).toEqual([]);
  });
  it('A02/T03, case 9: it may write no lease, nor take a number of another kind, and nothing is leased for it then', async () => {
    const a = agentWith(0);
    expect(await a.agent.handle({ op: 'submit', actor: SESSION, events: [{ type: 'id.lease', subject: 'OD-D', payload: { from: 1, to: 10 } }] }, KOINE)).toMatchObject({ ok: false, outcomes: [{ code: 'not-project-session' }] });
    for (const prefix of ['DD', 'ADR', 'OD-C', 'x']) expect((await a.takes(undefined, SESSION, prefix)).ok || (await a.takes(drafts(1), SESSION, prefix)).ok, prefix).toBe(false);
    expect(a.server.events).toEqual([]);
  });
  it('A02/T03, case 9: without the questions it gets no number, however often it asks, and nothing is leased; the project session gets one as before', async () => {
    const a = agentWith(0);
    for (let i = 0; i < 20; i++) expect(await a.takes(undefined)).toMatchObject({ ok: false, code: 'ask-without-questions' });
    expect(a.server.events).toEqual([]);
    expect(await a.takes(undefined, ACTOR)).toMatchObject({ ok: true, number: 'OD-D01' });
  });
  it('A02/T03, design row 10: what would be refused takes no number, nor do those before it; it says which', async () => {
    const a = agentWith(10);
    expect(await a.takes([...drafts(1), ...drafts(1, asked({ question: '发给 someone@example.com 吗' })), ...drafts(1)])).toMatchObject({ ok: false, outcomes: [{ index: 1, status: 'refused', code: 'ask-mail' }] });
    expect(await a.takes([])).toMatchObject({ ok: false, code: 'bad-request' });
    expect(await a.takes(drafts(1))).toMatchObject({ numbers: ['OD-D01'] });
  });
  it('A02/T03, case 6: what it writes itself past the tool is judged the same, and nothing of it is stored', async () => {
    const a = agentWith(10), write = async (more: object, payload = asked()) => (await a.agent.handle({ op: 'submit', actor: SESSION, events: [{ type: 'decision.open', subject: 'OD-D01', payload, ...more }] }, KOINE)).outcomes![0].code;
    expect([await write({ note: `/Users/someone/x ${KEY}` }), await write({}, asked({ criteria: [`${OTHER}#D1`] }))]).toEqual(['ask-note', 'ask-criteria']);
    expect(a.asked()).toEqual([]);
  });
  it('A02/T03, case 13: the 13th in 24 hours and the 9th without an answer are refused, take no number, and so after a new start too; a day later they are taken', async () => {
    const a = agentWith(30);
    for (const n of [4, 4]) await a.asks(n);
    const more = (b = a) => b.takes(drafts(1)).then(x => x.outcomes?.[0].code ?? x.numbers?.[0]);
    expect(await more()).toBe('ask-too-many-open');
    for (const subject of a.asked()) await a.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'decision.answer', subject, payload: TRANSCRIBED }] }, KOINE);
    // Four are left of the twelve, and five would be one too many.
    expect(await a.takes(drafts(5))).toMatchObject({ ok: false, outcomes: [{ index: 4, code: 'ask-too-many' }] });
    expect((await a.asks(4)).slice(1)).toEqual(Array(4).fill('stored'));
    expect([await more(), a.asked().length]).toEqual(['ask-too-many', 12]);
    const again = agentWith(30, a.server, a.dir);
    expect(await more(again)).toBe('ask-too-many');
    again.later(25 * 3_600_000);
    expect(await more(again)).toBe('OD-D13');
  });
  it('A02/T03, cases 12 and 13: while homelab is away they wait, count as registered, and are there under the same numbers when it answers again', async () => {
    const a = agentWith(30);
    await a.agent.refresh();
    a.server.online = false;
    const [first, ...said] = await a.asks(4);
    expect([said, (await a.asks(4)).slice(1), (await a.takes(drafts(1))).outcomes]).toMatchObject([Array(4).fill('queued'), Array(4).fill('queued'), [{ code: 'ask-too-many-open' }]]);
    a.server.online = true;
    await a.agent.handle({ op: 'flush', actor: SESSION }, KOINE);
    expect(a.asked()).toEqual(Array.from({ length: 8 }, (_, i) => `OD-D0${1 + i}`));
    expect(first.numbers).toEqual(a.asked().slice(0, 4));
  });
  it('A02/T03, case 56: the event has the keys that one of the project session\'s has', async () => {
    const a = agentWith(10);
    await a.asks(1);
    await a.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'decision.open', subject: 'OD-D05', payload: asked({ asked_by: 'Koine 0.4' }) }] }, KOINE);
    const [own, theirs] = a.server.events.filter(e => e.type === 'decision.open'), { actor: _a, payload: p, ...one } = own, { actor: _b, payload: q, ...other } = theirs;
    expect([Object.keys(one), { ...p, asked_by: 'Koine 0.4' }]).toEqual([Object.keys(other), q]);
  });
});
