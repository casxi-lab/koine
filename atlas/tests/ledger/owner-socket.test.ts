// How the owner's signed commands get into the ledger (koine/0.4/A02/T00 D4; the task's cases 36 to 39 and 41 to 43): the
// ledger agent's answers to the verifier (`Agent.owner`, on the second socket), against the in-memory server of
// agent-fixture.ts, which can be stopped, forge and lose answers. The verifier on the other side of it is
// verifier/tests/ledger.test.ts; the guards alone are owner-events.test.ts.

import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent, type AgentDeps, type Answer, type OwnerAnswer } from '../../ledger/agent/agent.ts';
import { Unreachable } from '../../ledger/agent/server.ts';
import { signEvent, verifyEvent } from '../../ledger/agent/sign.ts';
import { Store } from '../../ledger/agent/store.ts';
import { parseKeyDirectory, publicPem } from '../../ledger/export/keys.ts';
import { readHead } from '../../ledger/reconcile/records.ts';
import { citedProblems } from '../../ci/ledger-refs.ts';
import { commandDigest, commandFor, ownerWriterEvent } from '../../ledger/fixtures.ts';
import { eventHash, sha256 } from '../../ledger/hash.ts';
import { type Command, commandText } from '../../shared/command/command.ts';
import { questionText } from '../../shared/command/digest.ts';
import { ownerEvent } from '../../shared/ledger/owner.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { A, ACTOR, FakeServer, LyingServer, sampleEffectivity, samplePlan, spec } from './agent-fixture.ts';

const KOINE = '/w/worktrees/koine/0.4-x';
const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach(d => rmSync(d, { recursive: true, force: true })));

const ADVANCE = commandFor('advance', { task: A }, { action: 'close', basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
const numberOf = (c: Command) => ownerEvent(c, { digest: commandDigest(c), key: 'k1' }).id;
const withdrawalOf = (c: Command) => commandFor('withdraw', { command: numberOf(c) }, {}, commandDigest(c), '2026-12-05T04:09:00Z', numberOf(c));
const ASKED = { question: '批 1 用几名？', options: ['1+1', '先不开'], tasks: [A], criteria: [], asked_by: 'x' };
const answerTo = (payload: { question: string; options: string[]; earlier?: string[] }, body: Command['body'] = { chosen: ['1+1'] }, decision = 'OD-D236') =>
  commandFor('answer', { decision }, body, sha256(questionText({ decision, question: payload.question, options: payload.options, earlier: payload.earlier ?? [] })), '2026-12-05T04:02:03Z');

function setup(o: Partial<AgentDeps> & { server?: FakeServer } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'owner-'));
  dirs.push(dir);
  const server = o.server ?? new FakeServer(), { privateKey, publicKey } = generateKeyPairSync('ed25519'), log: string[] = [];
  let clock = 0, ids = 0;
  const deps: AgentDeps = {
    spec, store: new Store(dir), server, key: privateKey, worktrees: '/w/worktrees', plan: samplePlan({ slots: [A], complete: [A], merged: [A] }),
    effectivity: sampleEffectivity({ koine: '台账', krepi: '台账', kosmo: '影子' }), now: () => '2026-12-05T11:00:00Z', newId: () => `t-${String(++ids).padStart(10, '0')}`,
    machine: () => clock, log: l => void log.push(l), ...o,
  };
  /** An event of a session, signed by this agent, as the server holds it. */
  const store = (type: string, subject: string, payload: Record<string, unknown>, more: Record<string, unknown> = {}) => {
    const expect = server.events.filter(e => e.subject === subject && e.mode === 'ledger').at(-1)?.seq ?? 0;
    const ev: Record<string, unknown> = { id: `s-${String(++ids).padStart(10, '0')}`, type, project: 'koine', subject, expect, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-05T10:00:00Z', payload, ...more };
    return server.inject({ ...ev, sig: signEvent(privateKey, ev) });
  };
  const s = {
    dir, server, deps, publicKey, log, store, agent: new Agent(deps),
    restart: () => (s.agent = new Agent({ ...deps, store: new Store(dir) })),
    pass: (ms: number) => (clock += ms),
    ask: (request: Record<string, unknown>) => s.agent.owner({ until: clock + 10_000, ...request }),
    write: (c: Command, key = 'k1') => s.ask({ op: 'write', command: commandText(c), key }),
    voids: (c: Command, key = 'k1') => s.ask({ op: 'void', number: numberOf(c), digest: commandDigest(c), key }),
    question: (decision = 'OD-D236') => s.ask({ op: 'question', decision }),
    ofOwner: () => server.events.filter(e => e.source === 'signed'),
  };
  return s;
}
const held = (c: Command, state = 'stands') => ({ ok: true, held: [{ number: numberOf(c), digest: commandDigest(c), project: 'koine', state }] });
const code = (a: OwnerAnswer) => (a.ok ? null : a.code);
/** The server's events as one that has altered `seq` gives them: with the chain and every hash made anew. */
const altered = (events: LedgerEvent[], seq: number, change: (e: LedgerEvent) => object): LedgerEvent[] => {
  let prev = events[0].prev as string;
  return events.map(e => {
    const x: LedgerEvent = { ...e, ...(e.seq === seq ? change(e) : {}), prev };
    prev = x.hash = eventHash(x);
    return x;
  });
};

describe('what the verifier hands over', () => {
  it('an advance is one event, signed by the agent, with the command and its digest (case 36)', async () => {
    const s = setup();
    expect(await s.ask({ op: 'held' })).toEqual({ ok: true, held: [] });
    expect(await s.write(ADVANCE)).toEqual(held(ADVANCE));
    const [e] = s.server.events;
    expect(e).toMatchObject({ id: numberOf(ADVANCE), type: 'owner.command', project: 'koine', subject: numberOf(ADVANCE), mode: 'ledger', source: 'signed', payload: { command: ADVANCE, digest: commandDigest(ADVANCE), key: 'k1' } });
    expect([validateEvent(spec, e, true), verifyEvent(s.publicKey, e)]).toEqual([undefined, true]);
    expect(await s.ask({ op: 'held' })).toEqual(held(ADVANCE));
  });
  it('an answer: its question is given as it was asked last, and then as answered by it (case 37)', async () => {
    const s = setup();
    expect(await s.question()).toEqual({ ok: true, question: null });
    const first = s.store('decision.open', 'OD-D236', { ...ASKED, question: '用几名？' });
    const now = { ...ASKED, earlier: ['koine-20261204T0915Z'] };
    s.store('decision.open', 'OD-D236', now, { corrects: first.seq });
    expect(await s.question()).toEqual({ ok: true, question: { decision: 'OD-D236', project: 'koine', question: now.question, options: now.options, earlier: now.earlier } });
    const c = answerTo(now);
    expect(await s.write(c)).toEqual(held(c));
    expect(s.server.events.at(-1)).toMatchObject({ id: numberOf(c), type: 'decision.answer', subject: 'OD-D236', source: 'signed', payload: { answer: '1+1；前几轮：koine-20261204T0915Z', answered_by: '负责人', number: 'koine-20261205T040203Z', command: c } });
    expect(await s.question()).toEqual({ ok: true, question: { project: 'koine', answeredBy: numberOf(c) } });
    expect(code(await s.write(answerTo(now, { chosen: ['先不开'] })))).toBe('decision-not-open');
  });
  it('the same again is there once, also after the agent and the verifier have started anew (case 42)', async () => {
    const s = setup();
    for (let i = 0; i < 3; i++) {
      expect(await s.write(ADVANCE)).toEqual(held(ADVANCE));
      s.restart();
    }
    expect(s.server.events).toHaveLength(1);
  });
  it('what is no command, or none that is taken, is refused, and so is a project that does not read the ledger', async () => {
    const s = setup();
    expect(code(await s.ask({ op: 'write', command: '{"kind":"advance"}', key: 'k1' }))).toBe('not-a-command');
    expect(code(await s.ask({ op: 'write', command: `{ ${commandText(ADVANCE).slice(1)}`, key: 'k1' }))).toBe('not-a-command');
    expect(code(await s.write(ADVANCE, 'phone'))).not.toBeNull();
    expect(code(await s.write(commandFor('advance', { task: 'kosmo/0.1/F08/T01' }, { action: 'close', basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64))))).toBe('not-in-ledger');
    expect([code(await s.ask({ op: 'submit', events: [] })), code(await s.agent.owner(7))]).toEqual(['bad-request', 'bad-request']);
    expect(s.server.events).toEqual([]);
  });
  it('a withdrawal takes back what stands, is there before what it takes back, and nothing that was used (cases 40 and 41)', async () => {
    const s = setup();
    await s.write(ADVANCE);
    expect(await s.write(withdrawalOf(ADVANCE))).toEqual(held(withdrawalOf(ADVANCE)));
    expect(await s.write(ADVANCE)).toEqual(held(ADVANCE, 'withdrawn'));
    const late = { ...ADVANCE, at: '2026-12-05T04:00:01Z' };
    await s.write(withdrawalOf(late));
    expect([await s.write(late), await s.voids(late)].map(a => (a.ok ? a.held : a.code))).toEqual(['command-withdrawn', []]);
    const crew = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
    const open = commandFor('advance', { task: A }, { action: 'open-batch', batch: 1, ...crew, basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
    await s.write(open);
    // As a session opens it, naming the command: once, and with its tiers (case 40).
    s.store('claim.confirm', A, { claim: 'start', record: 'progress/history/koine/x.md', values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    await s.agent.refresh();
    const opens = (more = {}) => s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'], ...crew, command: numberOf(open), ...more } }] }, KOINE);
    expect(await opens({ tiers: { writers: '中' } })).toMatchObject({ ok: false, outcomes: [{ code: 'not-as-signed' }] });
    expect(await opens()).toMatchObject({ ok: true });
    expect(s.server.events.at(-1)!.payload).toMatchObject({ tiers: crew.tiers, command: numberOf(open) });
    expect(await opens({ batch: 2 })).toMatchObject({ ok: false });
    expect(code(await s.write(withdrawalOf(open)))).toBe('command-used');
    expect(await s.voids(open)).toEqual(held(open, 'used'));
  });
  it('an advance whose passkey is revoked is seen to be void in the ledger, once; an answer stands', async () => {
    const s = setup();
    s.store('decision.open', 'OD-D236', ASKED);
    const c = answerTo(ASKED);
    for (const x of [ADVANCE, c]) await s.write(x);
    expect([await s.voids(ADVANCE), await s.voids(ADVANCE), await s.voids(c)]).toEqual([held(ADVANCE, 'voided'), held(ADVANCE, 'voided'), held(c)]);
    expect(s.ofOwner().map(e => [e.id, e.payload.void])).toEqual([[numberOf(ADVANCE), undefined], [numberOf(c), undefined], [`${numberOf(ADVANCE)}-void`, 'key-revoked']]);
    expect(code(await s.write(withdrawalOf(ADVANCE)))).toBe('command-voided');
    expect(await s.voids({ ...ADVANCE, at: '2026-12-05T04:00:02Z' })).toEqual({ ok: true, held: [] });
    // It is no command of its own: two were signed, whatever became of them.
    expect((await s.ask({ op: 'held' }) as { held: object[] }).held).toHaveLength(2);
  });
  it('an advance that was done is not made void, and a record that cites it is not told that it is', async () => {
    const s = setup();
    const T = 'koine/0.4/A02/T00', start = commandFor('advance', { task: T }, { action: 'start', agents: { writers: 1, reviewers: 1, verifiers: 0 }, tiers: { writers: '强', reviewers: '中' }, basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
    const close = commandFor('advance', { task: T }, ADVANCE.body, 'e'.repeat(64), '2026-12-05T04:03:00Z'), gate = commandFor('advance', { stage: 'koine/0.4' }, { action: 'gate', basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
    for (const c of [start, close, gate]) await s.write(c);
    const record = { record: 'progress/history/koine/x.md', values: {} };
    s.store('claim.confirm', T, { claim: 'start', ...record, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    s.store('claim.propose', T, { claim: 'close', ...record });
    expect([await s.voids(start), await s.voids(close), await s.voids(gate)].map(code)).toEqual(['command-done', 'command-done', 'command-unsure']);
    const keys = parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\t-\n'], ['test.pem', publicPem(s.publicKey)]]));
    const view = { projection: replay(spec, s.server.events), events: new Map(s.server.events.map(e => [e.seq, e])), keys, head: { seq: s.server.events.length } };
    expect(citedProblems('progress/history/koine/2026-12-06-a02-t00-close.md', readHead(`---\ntask: ${T}\ncommands: [${numberOf(start)}, ${numberOf(close)}]\n---\n`), undefined, spec, view)).toEqual([]);
  });
  it('an advance void while a batch is opened on it: whichever is first in the ledger keeps the other out', async () => {
    const crew = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
    const open = commandFor('advance', { task: A }, { action: 'open-batch', batch: 1, ...crew, basis: { seq: 7, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
    for (const first of ['batch', 'void'] as const) {
      const s = setup();
      s.store('claim.confirm', A, { claim: 'start', record: 'progress/history/koine/x.md', values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });
      await s.write(open);
      const batch = () => s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'], ...crew, command: numberOf(open) } }] }, KOINE);
      // The one that is first waits for the server while the other is asked for.
      const post = s.server.post.bind(s.server);
      let go!: () => void, sent!: () => void;
      const reached = new Promise<void>(r => (sent = r));
      s.server.post = async events => (sent(), await new Promise<void>(r => (go = r)), (s.server.post = post), post(events));
      const one = first === 'batch' ? batch() : s.voids(open);
      await reached;
      const two = first === 'batch' ? s.voids(open) : batch();
      go();
      if (first === 'batch') expect([await one, await two]).toMatchObject([{ ok: true }, held(open, 'used')]);
      else expect([await one, await two]).toMatchObject([held(open, 'voided'), { ok: false, outcomes: [{ code: 'command-voided' }] }]);
      expect(s.server.events.slice(2).map(e => [e.type, e.source])).toEqual([first === 'batch' ? ['batch.open', 'session'] : ['owner.command', 'signed']]);
    }
  });
});

describe('a dispatch, and what is told of the commands that are handed on (koine/0.4/A02/T01)', () => {
  const NEW = 'koine/0.4/A02/T00', DISPATCH = { ...commandFor('dispatch', { task: NEW }, { workspace: 'shared' }, 'e'.repeat(64)), account: 1 } as Command;
  const record = { record: 'progress/history/koine/x.md', values: {} };
  const started = (s: ReturnType<typeof setup>, claim = 'start') => s.store('claim.confirm', NEW, { claim, ...record, commit: 'c'.repeat(40) }, { source: 'reconciler' });

  it('case 41: a dispatch is one event as an advance is, also when it comes again, and is taken back or void as one', async () => {
    const s = setup();
    for (let i = 0; i < 2; i++) {
      expect(await s.write(DISPATCH)).toEqual(held(DISPATCH));
      s.restart();
    }
    expect(s.server.events).toHaveLength(1);
    expect(s.server.events[0]).toMatchObject({ id: numberOf(DISPATCH), type: 'owner.command', project: 'koine', source: 'signed', payload: { command: DISPATCH } });
    expect(validateEvent(spec, s.server.events[0], true)).toBeUndefined();
    expect(await s.write(withdrawalOf(DISPATCH))).toEqual(held(withdrawalOf(DISPATCH)));
    expect(await s.write(DISPATCH)).toEqual(held(DISPATCH, 'withdrawn'));
    const other = { ...DISPATCH, at: '2026-12-05T04:00:01Z' };
    await s.write(other);
    expect([await s.voids(other), await s.voids(other)]).toEqual([held(other, 'voided'), held(other, 'voided')]);
    expect(s.server.events.at(-1)).toMatchObject({ id: `${numberOf(other)}-void`, payload: { void: 'key-revoked' } });
  });
  it('case 41: one whose task was started is not made void, and no batch is opened on one', async () => {
    const s = setup();
    await s.write(DISPATCH);
    started(s);
    expect(code(await s.voids(DISPATCH))).toBe('command-done');
    const of = { ...DISPATCH, target: { task: A } };
    await s.write(of);
    s.store('claim.confirm', A, { claim: 'start', ...record, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    await s.agent.refresh();
    expect(await s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'], command: numberOf(of) } }] }, KOINE)).toMatchObject({ ok: false, outcomes: [{ code: 'no-such-command' }] });
  });
  it('of a command that stands it is said that what it asks for is done: a start or a close claimed, the batch or a later one open, a task that goes on again', async () => {
    const s = setup(), basis = { seq: 7, commit: 'c'.repeat(40) }, crew = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
    const [open, stop, close, back, plan] = [{ action: 'open-batch', batch: 1, ...crew }, { action: 'write-stop' }, { action: 'close' }, { action: 'unblock' }, { action: 'plan-change' }]
      .map(body => commandFor('advance', { task: NEW }, { ...body, basis } as Command['body'], 'e'.repeat(64)));
    const all = { start: DISPATCH, open, stop, close, plan };
    for (const c of Object.values(all)) expect(code(await s.write(c))).toBeNull();
    const done = async () => {
      const a = (await s.ask({ op: 'held' })) as { held: { number: string; done?: true }[] }, of = new Map(a.held.map(h => [h.number, h.done]));
      return Object.entries({ ...all, back }).filter(([, c]) => of.get(numberOf(c))).map(([k]) => k);
    };
    expect(await done()).toEqual([]);
    s.store('claim.propose', NEW, { claim: 'start', ...record });
    expect(await done()).toEqual(['start']);
    started(s);
    s.store('batch.open', NEW, { batch: 2, criteria: ['D1'] });
    expect(await done()).toEqual(['start', 'open']);
    s.store('task.stop', NEW, { rule: 1, record: 'progress/history/koine/x.md', until: '另定' });
    await s.write(back);
    expect(await done()).toEqual(['start', 'open', 'stop']);
    s.store('task.resume', NEW, { basis: '解除了' });
    expect(await done()).toEqual(['start', 'open', 'back']);
    s.store('claim.propose', NEW, { claim: 'close', ...record });
    expect(await done()).toEqual(['start', 'open', 'close', 'back']);
  });
  it('what is said of tasks is from the main of the commit that was signed for, or a newer one: main is read again for it, and where it is not there yet that is said', async () => {
    const at = { main: 'a', reads: 0, next: async (): Promise<string | undefined> => undefined };
    const commits: Record<string, string[]> = { a: ['a'], b: ['a', 'b'] }, of = (c: string) => c.repeat(40);
    const s = setup({
      reread: () => (at.reads++, at.next()), rereadMs: 50, mainHas: async c => commits[at.main].some(x => of(x) === c),
      tasksNow: (_state, _events, tasks) => Object.fromEntries(tasks.map(t => [t, { state: 'open', halted: false, step: { kind: 'open-batch', batch: at.main === 'a' ? 1 : 2 } }])),
    });
    const ask = async (more: object = {}) => {
      const a = await s.ask({ op: 'tasks', tasks: [NEW], ...more });
      return a.ok ? a.tasks![NEW].step!.batch : a.code;
    };
    expect([await ask(), await ask({ commit: of('a') }), at.reads]).toEqual([1, 1, 0]);
    expect([await ask({ commit: of('b') }), at.reads]).toEqual(['main-old', 1]);
    at.next = async () => 'no network';
    expect([await ask({ commit: of('b') }), await ask({ fresh: true })]).toEqual(['busy', 'busy']);
    at.next = () => new Promise(() => undefined);
    expect([await ask({ commit: of('b') }), await ask()]).toEqual(['busy', 1]);
    at.next = async () => void (at.main = 'b');
    expect([await ask({ commit: of('b') }), await ask({ commit: of('b') }), at.reads]).toEqual([2, 2, 5]);
    expect([await ask({ fresh: true }), at.reads]).toEqual([2, 6]);
    for (const wrong of [{ tasks: NEW }, { tasks: [1] }, { tasks: Array(201).fill(NEW) }]) expect(await ask(wrong)).toBe('bad-request');
    expect(await ask({ commit: 'main' })).toBe('main-old');
    // An agent that was given no plan, as one from before does.
    expect(code(await setup().ask({ op: 'tasks', tasks: [NEW] }))).toBe('bad-request');
  });
});

describe('the commands themselves, for the verifier\'s `recover` (koine/0.4/A02/T01)', () => {
  /** Every page of them. */
  const pages = async (s: ReturnType<typeof setup>) => {
    const out: Extract<OwnerAnswer, { ok: true }>['commands'][] = [];
    for (let from = 0; ;) {
      const a = await s.ask({ op: 'commands', from });
      if (!a.ok) throw new Error(a.code);
      if (a.commands!.page.length === 0) return out;
      out.push(a.commands);
      from += a.commands!.page.length;
    }
  };
  /** An advance, an answer, one that was taken back with what took it back, and one that is void. */
  const some = async (o: Parameters<typeof setup>[0] = {}) => {
    const s = setup(o), back = commandFor('advance', { task: A }, { action: 'close', basis: { seq: 8, commit: 'c'.repeat(40) } }, 'e'.repeat(64)), gone = commandFor('advance', { task: A }, { action: 'close', basis: { seq: 9, commit: 'c'.repeat(40) } }, 'e'.repeat(64));
    s.store('decision.open', 'OD-D236', ASKED);
    for (const [c, key] of [[ADVANCE, 'k1'], [answerTo(ASKED), 'k2'], [back, 'k1'], [withdrawalOf(back), 'k1'], [gone, 'k3']] as const) expect(await s.write(c, key)).toMatchObject({ ok: true });
    expect(await s.voids(gone, 'k3')).toMatchObject({ ok: true });
    return { s, all: [[ADVANCE, 'k1', 'stands'], [answerTo(ASKED), 'k2', 'stands', 'koine-20261205T040203Z'], [back, 'k1', 'withdrawn'], [withdrawalOf(back), 'k1', 'stands'], [gone, 'k3', 'voided']] as [Command, string, string, string?][] };
  };
  const taken = ([c, key, state, answer]: [Command, string, string, string?]) => ({ number: numberOf(c), digest: commandDigest(c), project: 'koine', state, key, command: commandText(c), ...(answer && { answer }) });

  it('each with its text, its passkey\'s name, what became of it and the answer it gave, in the order of the ledger, and nothing is written', async () => {
    const { s, all } = await some(), events = s.server.events.length;
    expect(await pages(s)).toEqual([{ page: all.map(taken), of: sha256(JSON.stringify(all.map(taken))) }]);
    expect(s.server.events).toHaveLength(events);
    expect(await setup().ask({ op: 'commands', from: 0 })).toEqual({ ok: true, commands: { page: [], of: sha256('[]') } });
    for (const from of [undefined, -1, 0.5, '0']) expect(code(await s.ask({ op: 'commands', from }))).toBe('bad-request');
  });

  it('as many as one answer holds, one at least; that all of them have changed since is seen by each page', async () => {
    for (const pageChars of [1, 900]) {
      const { s, all } = await some({ pageChars }), got = await pages(s);
      expect(got.length, `${pageChars}`).toBeGreaterThan(pageChars === 1 ? 4 : 1);
      expect(got.flatMap(p => p!.page)).toEqual(all.map(taken));
      expect(new Set(got.map(p => p!.of)).size).toBe(1);
      await s.voids(ADVANCE);
      expect((await pages(s))[0]!.of).not.toBe(got[0]!.of);
    }
  });

  it('nothing of it where the ledger agent does not find its signature on one, or homelab does not answer', async () => {
    const { s } = await some(), stored = s.server.events;
    s.server.online = false;
    expect(code(await s.ask({ op: 'commands', from: 0 }))).toBe('busy');
    s.server.online = true;
    // Another server's copy, read by an agent that has the key and no files.
    const other = setup({ server: Object.assign(new FakeServer(), { events: altered(stored, stored.length - 1, e => ({ payload: { ...e.payload, key: 'k9' } })) }), key: s.deps.key });
    expect(code(await other.ask({ op: 'commands', from: 0 }))).toBe('altered');
  });
});

describe('a server that is not trusted (case 38)', () => {
  it('a question that it altered is not given, is told of, and its answer is not written', async () => {
    const s = setup();
    s.store('decision.open', 'OD-D236', ASKED);
    const other = { ...ASKED, options: ['1+1', '合并全部 PR'] };
    s.server.events = altered(s.server.events, 1, () => ({ payload: other }));
    expect(code(await s.question())).toBe('question-altered');
    expect(code(await s.write(answerTo(other, { chosen: ['合并全部 PR'] })))).toBe('not-vouched');
    expect(code(await s.write(answerTo(ASKED)))).toBe('not-vouched');
    expect([s.server.events.length, s.log.filter(l => /ALARM/.test(l)).length]).toEqual([1, 1]);
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ altered: ['seq 1, decision.open OD-D236'] });
  });
  it('nor is a question the owner has seen corrected, put back by a second copy of its first form', async () => {
    const s = setup();
    const first = s.store('decision.open', 'OD-D236', ASKED);
    s.store('decision.open', 'OD-D236', { ...ASKED, question: '改过的题' }, { corrects: 1 });
    const { seq: _s, prev: _p, hash: _h, ...copy } = first;
    s.server.inject(copy);
    expect([code(await s.question()), code(await s.write(answerTo(ASKED)))]).toEqual(['busy', 'busy']);
    expect(s.log.filter(l => /ALARM/.test(l))).toEqual([expect.stringMatching(/seq 3, decision\.open OD-D236.* is not where it was signed for/)]);
  });
  it('an event of the owner\'s that the agent did not write is none, and what it says of a command is not passed on', async () => {
    const forged = (e: Record<string, unknown>) => ({ ...e, sig: signEvent(generateKeyPairSync('ed25519').privateKey, e) });
    const s = setup();
    s.server.inject(forged({ ...ownerWriterEvent(ADVANCE), expect: 0 }));
    expect([await s.write(ADVANCE), await s.ask({ op: 'held' }), await s.voids(ADVANCE)].map(code)).toEqual(['altered', 'altered', 'altered']);
    // Nor is one that says that a command of his was used, or that a question of his is answered.
    const t = setup();
    t.store('decision.open', 'OD-D236', ASKED);
    await t.write(ADVANCE);
    const plain = { project: 'koine', mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-05T10:00:00Z' };
    t.server.inject(forged({ ...plain, id: 'forged-0001', type: 'batch.open', subject: A, expect: 0, payload: { batch: 1, criteria: ['D1'], command: numberOf(ADVANCE) } }));
    t.server.inject(forged({ ...plain, id: 'forged-0002', type: 'decision.answer', subject: 'OD-D236', expect: 1, source: 'transcribed', payload: { answer: '先不开', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) } }));
    expect([await t.ask({ op: 'held' }), await t.question()].map(code)).toEqual(['altered', 'altered']);
  });
  it('koine/0.4/A02/T01 case 60: a task is complete by an event that bears the agent\'s signature alone, and of any other it is open', async () => {
    const B = 'koine/0.3/G00/T04';
    const tasksNow: AgentDeps['tasksNow'] = (state, _events, tasks) => Object.fromEntries(tasks.map(t => [t, { state: state.groups.main.tasks[t]?.closed ? 'complete' : 'open', halted: false }]));
    const close = { claim: 'close', record: 'progress/history/koine/x.md', commit: 'c'.repeat(40), values: { result: 'PASS' } }, by = { source: 'reconciler' };
    const now = async (s: ReturnType<typeof setup>) => {
      const a = await s.ask({ op: 'tasks', tasks: [A, B] });
      return a.ok ? [a.tasks![A], a.tasks![B]] : a.code;
    };
    const open = { state: 'open', halted: false }, main = { tasksNow, reread: async () => undefined, mainHas: async () => true }, s = setup(main);
    s.store('claim.propose', A, close); // said, and confirmed by nobody
    s.store('claim.confirm', B, { ...close, claim: 'start', values: {} }, by);
    expect(await now(s)).toEqual([open, open]);
    const { seq } = s.store('claim.confirm', A, close, by);
    expect(await now(s)).toEqual([{ state: 'complete', halted: false, by: seq }, open]);
    // One that the server has made up, or altered.
    const { seq: _s, prev: _p, hash: _h, sig: _g, ...ev } = s.server.events.at(-1)!;
    const forged = { ...ev, id: 'forged-0001', subject: B, expect: 2 };
    s.server.inject({ ...forged, sig: signEvent(generateKeyPairSync('ed25519').privateKey, forged) });
    expect(await now(s)).toEqual([{ state: 'complete', halted: false, by: seq }, open]);
    expect(s.log.filter(l => /ALARM/.test(l))).toEqual([expect.stringMatching(/seq 4, claim\.confirm .* does not bear the agent's signature/)]);
    const t = setup(main);
    t.store('claim.propose', A, { ...close, claim: 'progress' });
    t.store('claim.confirm', A, { ...close, claim: 'start', values: {} }, by);
    t.server.events = altered(t.server.events, 2, () => ({ payload: close }));
    expect(await now(t)).toEqual([open, open]);
    // One of the trial's, of before the project read the ledger, closes nothing, and stands for none that is not the agent's.
    const w = setup(main), trial = w.store('claim.confirm', B, close, { ...by, mode: 'shadow' });
    expect(await now(w)).toEqual([open, open]);
    w.server.inject({ ...forged, id: 'forged-0002', expect: 0, sig: signEvent(generateKeyPairSync('ed25519').privateKey, { ...forged, id: 'forged-0002', expect: 0 }) });
    expect([trial.seq, w.server.events.map(e => e.mode), await now(w)]).toEqual([1, ['shadow', 'ledger'], [open, open]]);
    // While the keys on koine's main cannot be read nothing is said at all.
    const u = setup({ ...main, keys: () => new Error('no page') });
    u.store('claim.confirm', A, close, by);
    expect(await now(u)).toBe('busy');
  });
  it('that homelab stored an event is said once the event is read back, and that it refuses one is no result: neither is lost', async () => {
    for (const lie of ['forgets', 'hash', 400, 409] as const) {
      const server = new LyingServer(), s = setup({ server });
      server.lies = () => lie;
      server.shows = 0;
      expect(code(await s.write(ADVANCE))).toBe(typeof lie === 'number' ? `server-${lie}` : 'busy');
      s.restart();
      // A refused one is not kept, so that it holds up nothing else; that it may be there all the same is found when it is read.
      expect(s.deps.store.project('koine').queue).toHaveLength(typeof lie === 'number' ? 0 : 1);
      expect(await s.ask({ op: 'held' })).toEqual(typeof lie === 'number' ? { ok: true, held: [] } : expect.objectContaining({ code: 'busy' }));
      server.repents();
      expect(await s.ask({ op: 'held' })).toEqual(held(ADVANCE));
      expect(server.events).toHaveLength(1);
    }
  });
  it('an event that homelab refuses each time holds up neither the next command nor a session', async () => {
    const server = new LyingServer(), s = setup({ server });
    server.lies = ev => (ev.id === numberOf(ADVANCE) ? 'no' : undefined);
    for (const at of ['2026-12-05T04:00:01Z', '2026-12-05T04:00:02Z']) {
      const other = { ...ADVANCE, at };
      expect(code(await s.write(ADVANCE))).toBe('server-400');
      expect(await s.write(other)).toEqual(held(other));
      expect(await s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'task.resume', subject: A, payload: { basis: 'b' } }] }, KOINE)).toMatchObject({ ok: true, waiting: 0, outcomes: [{ status: 'stored' }] });
    }
  });
  it('with the keys on koine\'s main, a question that an earlier key signed is good; without them, nothing is said', async () => {
    const old = generateKeyPairSync('ed25519');
    let dir: ReturnType<NonNullable<AgentDeps['keys']>> = new Error('no page');
    const s = setup({ keys: () => dir });
    const ev: Record<string, unknown> = { id: 'old-0000000001', type: 'decision.open', project: 'koine', subject: 'OD-D236', expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-05T10:00:00Z', payload: ASKED };
    s.server.inject({ ...ev, sig: signEvent(old.privateKey, ev) });
    expect(code(await s.question())).toBe('busy');
    const range = (from: number, key: typeof old.publicKey, fingerprint: string) => ({ from, public: key, fingerprint });
    const ranges = [range(1, old.publicKey, 'a'), range(2, s.publicKey, 'b')];
    dir = { ranges, keyFor: (seq: number) => ranges.filter(r => r.from <= seq).at(-1) } as unknown as typeof dir;
    expect(await s.question()).toMatchObject({ ok: true, question: { decision: 'OD-D236' } });
  });
});

describe('an answer in the queue while the keys on koine\'s main cannot be read', () => {
  it('stays there, and no alarm is raised', async () => {
    let keys: Error | undefined;
    const s = setup({ keys: () => keys as never });
    s.store('decision.open', 'OD-D236', ASKED);
    const post = s.server.post.bind(s.server);
    s.server.post = async () => {
      throw new Unreachable('cut off', true);
    };
    expect(code(await s.write(answerTo(ASKED)))).toBe('busy');
    s.server.post = post;
    keys = new Error('no page');
    s.restart();
    expect(code(await s.ask({ op: 'held' }))).toBe('busy');
    expect([s.deps.store.project('koine').queue.length, s.log.filter(l => /ALARM/.test(l))]).toEqual([1, []]);
    keys = undefined;
    expect(await s.ask({ op: 'held' })).toEqual(held(answerTo(ASKED)));
  });
});

describe('between the question and the event (case 39)', () => {
  const corrected = { ...ASKED, options: ['1+1', '先不开', '2+1'] };
  it('a question that is corrected after it was signed: the answer is refused, whether homelab was there or not', async () => {
    for (const away of [false, true]) {
      const s = setup();
      s.store('decision.open', 'OD-D236', ASKED);
      expect(await s.question()).toMatchObject({ ok: true });
      if (away) {
        // The correction waits in the agent's queue: what the verifier asks meanwhile is not answered.
        s.server.online = false;
        expect(await s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'decision.open', subject: 'OD-D236', payload: corrected, corrects: 1 }] }, KOINE)).toMatchObject({ outcomes: [{ status: 'queued' }] });
        expect(code(await s.write(answerTo(ASKED)))).toBe('busy');
        s.server.online = true;
      } else s.store('decision.open', 'OD-D236', corrected, { corrects: 1 });
      expect(code(await s.write(answerTo(ASKED)))).toBe('question-changed');
      expect(s.ofOwner()).toEqual([]);
      expect(await s.write(answerTo(corrected))).toMatchObject({ ok: true });
    }
  });
  it('an answer that waits is judged again before it goes: it is dropped, no session is told of it, and the next request says why', async () => {
    const s = setup();
    s.store('decision.open', 'OD-D236', ASKED);
    await s.question();
    const post = s.server.post.bind(s.server);
    s.server.post = async () => {
      throw new Unreachable('cut off', true);
    };
    expect(code(await s.write(answerTo(ASKED)))).toBe('busy');
    s.store('decision.open', 'OD-D236', corrected, { corrects: 1 }); // which the agent has not read
    s.server.post = post;
    expect(s.deps.store.project('koine').queue).toHaveLength(1);
    expect(await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 0, rejected: [] });
    expect(code(await s.write(answerTo(ASKED)))).toBe('question-changed');
    expect(s.ofOwner()).toEqual([]);
  });
});

describe('no answer from homelab (case 42)', () => {
  it('stored, and the answer lost: nothing is said until it is known, then that it is there', async () => {
    for (const restarts of [false, true]) {
      const s = setup();
      const post = s.server.post.bind(s.server);
      s.server.post = async events => {
        await post(events);
        s.server.online = false;
        throw new Unreachable('no answer', true);
      };
      expect(code(await s.write(ADVANCE))).toBe('busy');
      if (restarts) s.restart();
      for (const a of [await s.write(ADVANCE), await s.write(withdrawalOf(ADVANCE)), await s.voids(ADVANCE), await s.ask({ op: 'held' })]) expect(code(a)).toBe('busy');
      s.server.post = post;
      s.server.online = true;
      expect(await s.ask({ op: 'held' })).toEqual(held(ADVANCE));
      expect(s.server.events).toHaveLength(1);
    }
  });
  it('homelab can be read and takes nothing: of an event that waits, nothing is said, least of all that it is not there', async () => {
    const s = setup();
    s.store('decision.open', 'OD-D236', ASKED);
    const post = s.server.post.bind(s.server);
    s.server.post = async () => {
      throw new Unreachable('no answer', true);
    };
    for (const a of [await s.write(ADVANCE), await s.ask({ op: 'held' }), await s.voids(ADVANCE), await s.write(withdrawalOf(ADVANCE)), await s.question()]) expect(code(a)).toBe('busy');
    s.server.post = post;
    expect(await s.voids(ADVANCE)).toEqual(held(ADVANCE, 'voided'));
    expect(s.ofOwner()).toHaveLength(2);
  });
  it('an agent that is stopped while it waits for homelab knows of the event when it starts, and posts it once', async () => {
    const s = setup();
    const post = s.server.post.bind(s.server);
    let sent = () => {};
    const reached = new Promise<void>(r => (sent = r));
    s.server.post = () => (sent(), new Promise(() => undefined)); // homelab has it, or not: nobody hears of it any more
    void s.write(ADVANCE);
    await reached;
    s.server.post = post;
    s.restart();
    expect(await s.voids(ADVANCE)).toEqual(held(ADVANCE, 'voided'));
    expect(s.server.events.map(e => e.id)).toEqual([numberOf(ADVANCE), `${numberOf(ADVANCE)}-void`]);
  });
  it('a request whose time is over when its turn comes writes nothing: whoever asked no longer listens', async () => {
    const s = setup();
    const post = s.server.post.bind(s.server);
    let go = () => {}, sent = () => {};
    const reached = new Promise<void>(r => (sent = r));
    s.server.post = async events => (sent(), await new Promise<void>(r => (go = r)), post(events));
    const session = s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type: 'task.resume', subject: A, payload: { basis: 'b' } }] }, KOINE);
    await reached;
    const late = s.write(ADVANCE);
    s.pass(10_000);
    s.server.post = post;
    go();
    expect(((await session) as Answer).ok).toBe(true);
    expect(code(await late)).toBe('busy');
    expect(s.ofOwner()).toEqual([]);
    expect(code(await s.agent.owner({ op: 'write', command: commandText(ADVANCE), key: 'k1' }))).toBe('busy'); // no time named
  });
});

describe('nobody else writes them (case 43)', () => {
  it('a session, whatever source or id it names, and the writers in the agent: refused, and the ledger is as it was', async () => {
    const s = setup();
    s.store('decision.open', 'OD-D236', ASKED);
    const c = answerTo(ASKED);
    const { type, subject, payload, id } = ownerEvent(ADVANCE, { digest: commandDigest(ADVANCE), key: 'k1' });
    const reply = ownerEvent(c, { digest: commandDigest(c), key: 'k1', project: 'koine' });
    const plain = { type: 'task.resume', subject: A, payload: { basis: 'b' } };
    const drafts: [string, Record<string, unknown>][] = [
      ['source-not-signed', { type, subject, payload }], ['source-not-signed', { type, subject, payload, id }], ['source-not-allowed', { type, subject, payload, id, source: 'signed' }],
      ['source-not-signed', { type: reply.type, subject: reply.subject, payload: reply.payload }], ['source-not-allowed', { ...plain, source: 'signed' }], ['id-reserved', { ...plain, id }],
      ['id-reserved', { ...plain, id: 'cmd-00000000' }],
    ];
    const before = s.server.events.length;
    for (const op of ['submit', 'preview']) {
      for (const [want, draft] of drafts) expect([want, await s.agent.handle({ op, actor: ACTOR, events: [draft] }, KOINE)]).toMatchObject([want, { ok: false, outcomes: [{ status: 'refused', code: want }] }]);
    }
    for (const writer of ['importer', 'reconciler', 'exporter'] as const) {
      for (const e of [{ type, subject, payload }, { type: reply.type, subject: reply.subject, payload: reply.payload }]) {
        expect(await s.agent.submitInternal(writer, { session: 'project', label: writer }, [{ project: 'koine', ...e }])).toMatchObject([{ status: 'refused' }]);
      }
    }
    expect(await s.agent.submitInternal('signed' as 'importer', { session: 'project', label: 'verifier' }, [{ project: 'koine', type, subject, payload }])).toMatchObject([{ status: 'refused', code: 'source-not-allowed' }]);
    // Nor does a session's request reach the verifier's operations, or an event of its answer to a command that is there.
    for (const op of ['write', 'void', 'held', 'question']) expect(await s.agent.handle({ op, actor: ACTOR, command: commandText(ADVANCE), key: 'k1', until: 1e15 }, KOINE)).toMatchObject({ ok: false, code: 'bad-request' });
    expect(s.server.events).toHaveLength(before);
    await s.write(ADVANCE);
    expect(await s.agent.handle({ op: 'submit', actor: ACTOR, events: [{ type, subject, payload, id }] }, KOINE)).toMatchObject({ ok: false, outcomes: [{ status: 'refused' }] });
    expect(s.ofOwner()).toHaveLength(1);
  });
});
