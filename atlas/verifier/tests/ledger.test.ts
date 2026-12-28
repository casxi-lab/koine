// The verifier on the ledger (koine/0.4/A02/T00 D4): ../ledger.ts and the judgement around it, over the real ledger agent and its
// second socket (agent.ts here), with a server in memory that can go, lose answers and forge. "Case n" is a row of
// progress/data/koine-0.4/a02-t00-cases.tsv. What the agent answers by itself is tests/ledger/owner-socket.test.ts.

import { appendFileSync, chmodSync, cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Unreachable } from '../../ledger/agent/server.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, questionDigest } from '../../shared/command/digest.ts';
import { FakeServer } from '../../tests/ledger/agent-fixture.ts';
import { saveKeys } from '../keys.ts';
import type { Entry } from '../state.ts';
import { type Ledger, type Report, Unavailable } from '../verifier.ts';
import { AgentRig, commandsIn, signedIn } from './agent.ts';
import { Passkey } from './passkey.ts';
import { AT, removeDirs, Rig } from './rig.ts';

const ends: (() => void)[] = [];
afterEach(() => {
  ends.splice(0).reverse().forEach(end => end());
  removeDirs();
});

async function setup(o: { answerMs?: number; beginMs?: number; trial?: boolean } = {}) {
  const server = new FakeServer(), a = await new AgentRig(server).start();
  const r = new Rig(undefined, o.trial);
  r.real = a.ledger(o);
  r.start();
  ends.push(() => (r.verifier.close(), a.close()));
  /** An answer to a question that a session has asked. */
  const answer = async (decision = 'OD-D999', over: Partial<Command> = {}) => {
    const q = await a.asks({ decision });
    return r.command({ kind: 'answer', target: { decision }, body: { chosen: [q.options[0]] }, object: await questionDigest(q), ...over });
  };
  const signed = () => server.events.filter(e => e.source === 'signed');
  const becameOf = async (c: Command) => commandsIn(server.events).get((await identify(c)).digest)?.state;
  return { server, a, r, answer, signed, becameOf };
}
/** The ledger answers the verifier no more, whatever is done there. */
const lost = (l: Ledger, ...ops: ('write' | 'void')[]) => {
  for (const op of ops) {
    const real = l[op].bind(l) as (e: never) => Promise<never>;
    l[op] = (async (e: never) => {
      await real(e);
      throw new Unavailable('lost');
    }) as never;
  }
};
const revoke = (r: Rig) => saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }]);

describe('a command and the ledger', () => {
  it('cases 36 and 37: an advance, an answer and a withdrawal are each one signed event, and what is said of them is what the ledger holds', async () => {
    const { a, r, answer, signed, becameOf } = await setup();
    const [c, q] = [await r.command(), await answer()];
    expect(await r.send(c)).toMatchObject({ status: 'accepted' });
    expect(await r.send(q)).toMatchObject({ status: 'accepted', answer: 'koine-20270115T083012Z' });
    expect(await r.send(await r.withdrawal(c))).toMatchObject({ status: 'accepted' });
    expect(signed().map(e => [e.type, e.payload.key])).toEqual([['owner.command', 'k1'], ['decision.answer', 'k1'], ['owner.command', 'k1']]);
    expect(signed()[1]).toMatchObject({ id: (await identify(q)).number, subject: 'OD-D999', payload: { command: q, digest: (await identify(q)).digest, number: 'koine-20270115T083012Z', answer: '服务端' } });
    expect([await becameOf(c), await becameOf(q)]).toEqual(['withdrawn', 'stands']);
    expect(await a.session('decision.answer', 'OD-D999', { answer: '页面', answered_by: '负责人', file: 'koine-20270115T0900Z', sha256: 'a'.repeat(64) })).toMatchObject({ ok: false });
  });

  it('what the ledger refuses is said in the page\'s words', async () => {
    const { server, a, r, answer } = await setup();
    const late = await answer();
    await a.asks({ decision: 'OD-D999', question: '先做哪一半？（改）' }, 1);
    expect(await r.send(late)).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
    const twice = await answer('OD-D998');
    await r.send(twice);
    expect(await r.send(await r.command({ ...twice, nonce: 'A'.repeat(22), at: '2027-01-15T08:30:13Z' }))).toMatchObject({ status: 'refused', reason: 'question-answered' });
    expect(await r.send(await r.command({ kind: 'answer', target: { decision: 'OD-D990' }, body: { chosen: ['x'] }, object: 'a'.repeat(64) }))).toMatchObject({ status: 'refused', reason: 'question-unknown' });
    // Corrected between the verifier's look at the question and its event: the guard has the last word.
    const c = await answer('OD-D997', { at: '2027-01-15T08:30:14Z' }), ask = r.real!.question.bind(r.real!);
    r.real!.question = async d => {
      const q = await ask(d);
      await a.asks({ decision: 'OD-D997', options: ['服务端', '都不做'] }, server.events.at(-1)!.seq);
      return q;
    };
    expect(await r.send(c)).toMatchObject({ status: 'refused', reason: 'object-mismatch' });
    expect(r.last.detail).toBe('question-changed');
  });

  it('case 38: a question the server altered is refused as such, and nothing is written', async () => {
    const { server, r, a, answer, signed } = await setup();
    const c = await answer();
    const [asked] = server.events;
    server.events = [];
    server.inject({ ...asked, payload: { ...asked.payload, question: '先做哪一半？并合并' } });
    rmSync(path.join(a.dir, 'mirror.jsonl'), { force: true });
    await a.start();
    expect(await r.send(c)).toMatchObject({ status: 'refused', reason: 'question-altered' });
    expect([signed(), a.log.some(l => /ALARM/.test(l))]).toEqual([[], true]);
  });

  it('case 39: signed before the question changed and judged after the ledger was away', async () => {
    const { server, r, a, answer, signed } = await setup();
    const c = await answer();
    server.online = false;
    expect(await r.send(c)).toMatchObject({ status: 'waiting' });
    server.online = true;
    await a.asks({ decision: 'OD-D999', options: ['服务端', '都不做'] }, 1);
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'refused', reason: 'object-mismatch' }]);
    expect(signed()).toEqual([]);
  });

  it('case 42: what waited while the ledger was away is written once each, and a refusal is said of the one it is about', async () => {
    const { server, r, a, answer, signed } = await setup();
    const [c, q, w] = [await r.command(), await answer(), await r.command()];
    server.online = false;
    for (const x of [c, q, w, await r.withdrawal(w)]) expect(await r.send(x)).toMatchObject({ status: 'waiting' });
    r.start();
    await a.start();
    server.online = true;
    await a.asks({ decision: 'OD-D999', options: ['服务端', '都不做'] }, 1);
    await r.verifier.tick();
    await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).map(x => [x.status, x.reason])).toEqual([['accepted', undefined], ['refused', 'object-mismatch'], ['withdrawn', undefined], ['accepted', undefined]]);
    expect(signed()).toHaveLength(2);
  });
});

describe('written, and no answer', () => {
  it('then taken back, by the next command or once the ledger answers: the ledger holds both, and so does the verifier', async () => {
    for (const later of [false, true]) {
      const { r, server, signed, becameOf } = await setup();
      const c = await r.command(), w = await r.withdrawal(c), real = r.real!.write;
      lost(r.real!, 'write');
      expect(await r.send(c)).toMatchObject({ status: 'waiting' });
      expect(await becameOf(c)).toBe('stands');
      r.real!.write = real;
      if (later) server.online = false;
      else r.start(); // with no `tick` before the withdrawal comes
      expect(await r.send(w)).toMatchObject({ status: later ? 'waiting' : 'accepted' });
      server.online = true;
      await r.verifier.tick();
      expect((await r.verifier.reports() as Report[]).map(x => x.status)).toEqual(['withdrawn', 'accepted']);
      expect([signed().length, await becameOf(c)]).toEqual([2, 'withdrawn']);
    }
  });

  it('then its passkey is revoked: an advance is void in the ledger, before it is here; an answer stands, and is said to', async () => {
    const { r, server, answer, signed, becameOf } = await setup();
    const [c, q] = [await r.command(), await answer()], real = r.real!.write;
    lost(r.real!, 'write');
    for (const x of [c, q]) {
      r.start();
      expect(await r.send(x)).toMatchObject({ status: 'waiting' });
    }
    r.real!.write = real;
    revoke(r);
    server.online = false;
    await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).map(x => x.status)).toEqual(['waiting', 'waiting']); // nothing is said of them while nobody knows
    server.online = true;
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'voided', reason: 'key-revoked' }, { status: 'accepted', answer: 'koine-20270115T083012Z' }]);
    expect([await becameOf(c), await becameOf(q), signed().length]).toEqual(['voided', 'stands', 3]);
  });

  it('what never got there is void here alone; one that a batch was opened with is said to be carried out', async () => {
    const { r, a, server, signed } = await setup();
    const crew = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } }, basis = { seq: 7, commit: 'a'.repeat(40) };
    const c = await r.command({ body: { action: 'open-batch', batch: 1, ...crew, basis } });
    const { number } = await r.send(c);
    // As the session does it, but for the plan, which this agent does not have.
    server.inject({ ...signed()[0], id: 'b-0000000001', type: 'batch.open', source: 'session', subject: 'koine/0.4/A02/T00', expect: 0, payload: { batch: 1, criteria: ['D1'], ...crew, command: number }, sig: 'x' });
    server.online = false;
    expect(await r.send(await r.command())).toMatchObject({ status: 'waiting' });
    revoke(r);
    server.online = true;
    await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).map(x => x.status)).toEqual(['handed', 'voided']);
    expect([signed().length, a.log.filter(l => /ALARM/.test(l))]).toEqual([1, []]);
  });

  it('the agent was only slow: it does not begin on what the verifier no longer waits for, and what it had begun is found', async () => {
    const { r, server, a, signed } = await setup({ beginMs: 40, answerMs: 80 });
    const post = server.post.bind(server);
    let go = () => {}, sent = () => {};
    const gate = () => {
      const reached = new Promise<void>(x => (sent = x));
      server.post = async events => (sent(), await new Promise<void>(x => (go = x)), server.post = post, post(events));
      return reached;
    };
    // It had begun: homelab takes its time, and the event is stored after the verifier has given up.
    let reached = gate();
    const c = await r.command(), saying = r.send(c);
    await reached;
    expect(await saying).toMatchObject({ status: 'waiting' });
    go();
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }]);
    // It had not: a session's event is in the way.
    reached = gate();
    const session = a.session('task.resume', 'koine/0.4/A02/T00', { basis: 'b' });
    await reached;
    const late = await r.command();
    expect(await r.send(late)).toMatchObject({ status: 'waiting' });
    await new Promise(x => setTimeout(x, 50));
    go();
    await session;
    await a.agent.owner({ op: 'held' }); // its turn is after whatever waited
    expect(signed().map(e => e.id)).toEqual([(await identify(c)).number]);
  });

  it('an agent that is not there, or is another\'s: the command waits, and the log says why, once', async () => {
    const { r, a, server } = await setup();
    a.close();
    for (let i = 0; i < 3; i++) await r.verifier.tick();
    expect(await r.send(await r.command())).toMatchObject({ status: 'waiting' });
    expect(a.log.filter(l => /^no answer from the ledger agent: /.test(l))).toHaveLength(1);
    await a.start();
    chmodSync(a.dir, 0o755);
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'waiting' }]);
    expect(a.log.at(-1)).toMatch(/has mode 755, not 700/);
    chmodSync(a.dir, 0o700);
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }]);
    expect(server.events).toHaveLength(1);
  });

  it('a ledger that does not answer is asked once in a round, not once for each command', async () => {
    const { r } = await setup();
    let asked = 0;
    r.real = { held: async () => (asked++, Promise.reject(new Unavailable())), question: async () => undefined, write: async () => undefined, void: async () => undefined };
    r.start();
    for (let i = 0; i < 5; i++) await r.send(await r.command());
    expect(asked).toBe(1);
    await r.verifier.tick();
    expect(asked).toBe(2);
  });
});

describe('case 52: the files are older than the ledger', () => {
  it('a command that the ledger holds and they do not: none is taken, from the start or as soon as the ledger answers', async () => {
    const { r, server } = await setup();
    await r.send(await r.command());
    r.verifier.close();
    const before = path.join(r.dir, '..', path.basename(r.dir) + '-before');
    ends.push(() => rmSync(before, { recursive: true, force: true }));
    cpSync(r.dir, before, { recursive: true });
    r.start();
    const c = await r.command();
    await r.send(c);
    await r.verifier.tick();
    expect(r.verifier.halt).toBeUndefined();
    r.verifier.close();
    for (const f of ['nonces.jsonl', 'audit.jsonl']) cpSync(path.join(before, f), path.join(r.dir, f));
    server.online = false;
    r.start();
    await r.verifier.tick();
    expect(await r.send(await r.command())).toMatchObject({ status: 'waiting' });
    server.online = true;
    expect(await r.verifier.tick()).toMatchObject({ halt: { code: 'files-old', message: expect.stringContaining((await identify(c)).number) } });
    expect((await r.halted(await r.delivery(await r.command()))).code).toBe('files-old');
    r.start();
    await r.verifier.tick();
    expect(r.verifier.halt).toMatchObject({ code: 'files-old' });
    expect(server.events).toHaveLength(2);
  });
});

describe('a trial', () => {
  it('nothing gets to the ledger, before or after it can be written to; what was tried is void from that moment, and so is what was signed before', async () => {
    const { r, answer, signed, server } = await setup({ trial: true });
    const [one, two, q] = [await r.command(), await r.command(), await answer()];
    const back = await r.withdrawal(one), kept = await r.command({ kind: 'answer', target: { decision: 'OD-D998' }, body: { chosen: ['服务端'] }, object: 'a'.repeat(64) });
    for (const x of [one, two, q, back]) expect(await r.send(x)).toMatchObject({ status: 'tried' });
    expect(await r.verifier.holds()).toMatchObject({ held: [{ status: 'tried' }] }); // the one not taken back
    await r.verifier.tick();
    r.start();
    await r.verifier.tick();
    const said = async () => (await r.verifier.reports() as Report[]).map(x => [x.status, x.reason]);
    expect(await said()).toEqual([['withdrawn', undefined], ['tried', undefined], ['tried', undefined], ['tried', undefined]]);

    // From here on it can be written to.
    r.writes = true;
    r.now += 3_600_000;
    r.start();
    await r.verifier.tick();
    const after = [['withdrawn', undefined], ['voided', 'trial'], ['voided', 'trial'], ['voided', 'trial']];
    expect(await said()).toEqual(after);
    // The server has kept back an answer and a withdrawal that were signed then: neither has an oldest age.
    expect(await r.send(kept)).toMatchObject({ status: 'refused', reason: 'trial' });
    expect(await r.send(await r.withdrawal(two))).toMatchObject({ status: 'refused', reason: 'trial' });
    r.start();
    for (const x of [one, two, q, back]) await r.send(x);
    await r.verifier.tick();
    expect((await said()).slice(0, 4)).toEqual(after);
    expect(signed()).toEqual([]);

    const now = new Date(r.now + 31_000).toISOString().replace(/\.\d+Z$/, 'Z');
    r.now += 32_000;
    const c = await r.command({ at: now });
    expect(await r.send(c)).toMatchObject({ status: 'accepted' });
    // The config names no ledger any more: that is no trial again, and what comes waits.
    r.writes = false;
    r.start();
    expect(await r.send(await r.command({ at: now }))).toMatchObject({ status: 'waiting' });
    r.writes = true;
    r.start();
    await r.verifier.tick();
    expect(signedIn(server.events)).toHaveLength(2);
    expect(r.lines('nonces').filter(l => l.writes)).toHaveLength(1);
  });

  it('it judges as ever: a second withdrawal, one of an answer, a bad signature and a revoked passkey', async () => {
    const r = new Rig(undefined, true);
    ends.push(() => r.verifier.close());
    const c = await r.command(), q = await r.command({ kind: 'answer', target: { decision: 'OD-D998' }, body: { chosen: ['服务端'] }, object: 'a'.repeat(64) });
    for (const x of [c, q, await r.withdrawal(c)]) await r.send(x);
    expect(await r.send(await r.withdrawal(c))).toMatchObject({ reason: 'already-withdrawn' });
    expect(await r.send(await r.withdrawal(q))).toMatchObject({ reason: 'answer-stands' });
    expect(await r.receive({ ...(await r.delivery(await r.command())), brief: '另一份说明' })).toMatchObject({ reason: 'object-mismatch' });
    const last = await r.send(await r.command());
    revoke(r);
    await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).find(x => x.digest === last.digest)).toMatchObject({ status: 'voided', reason: 'key-revoked' });
  });

  it('a disk that is full at that moment: no command is taken, and it is a trial still', async () => {
    const r = new Rig(undefined, true);
    ends.push(() => r.verifier.close());
    await r.send(await r.command());
    r.writes = true;
    r.append = (_, text) => {
      if (text.includes('"writes"')) throw new Error('no space');
    };
    r.start();
    expect(r.verifier.halt).toMatchObject({ code: 'write-failed' });
    r.append = undefined;
    r.writes = false;
    r.start();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'tried' }]);
  });
});

/** mulberry32. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

describe('in any order', () => {
  const OPS = ['advance', 'advance', 'answer', 'withdraw', 'again', 'tick', 'tick', 'away', 'back', 'lose', 'cut', 'agent', 'verifier', 'correct', 'revoke', 'use'] as const;
  /** One program of `n` steps from `seed`: what the verifier says that is not so by the ledger, and the program's steps. `change`: what is broken in it. */
  async function program(seed: number, n: number, change: (l: Ledger) => Ledger = l => l): Promise<{ wrong: string[]; steps: string; ended: string[] }> {
    const dice = random(seed), pick = <T>(xs: readonly T[]) => xs[Math.floor(dice() * xs.length)];
    const server = new FakeServer(), a = await new AgentRig(server).start();
    const second = new Passkey(), r = new Rig(p => [p.key(), second.key('k2')]);
    r.append = (fd, text) => void appendFileSync(fd, text);
    r.real = change(a.ledger());
    r.start();
    const all: { c: Command; by: Passkey }[] = [], steps: string[] = [], wrong: string[] = [];
    let once: 'lose' | 'cut' | undefined, numbers = 100;
    const post = server.post.bind(server);
    server.post = async events => {
      const what = once;
      once = undefined;
      if (what === 'cut') throw new Unreachable('cut', true); // it did not get there
      const answer = await post(events);
      if (what === 'lose') throw new Unreachable('lost', true); // it did, and nobody hears of it
      return answer;
    };
    const send = async (x: { c: Command; by: Passkey }) => {
      const d = await r.delivery(x.c);
      return r.verifier.receive({ ...d, assertion: await x.by.signsCommand(x.c) });
    };
    const entries = () => [...(r.verifier as unknown as { state: { entries: Map<string, Entry> } }).state.entries.values()];
    const says = (final: boolean) => {
      const held = commandsIn(server.events);
      for (const e of entries()) {
        const h = held.get(e.digest)?.state;
        const good = { accepted: h !== undefined, handed: h === 'used', withdrawn: h === undefined || h === 'withdrawn', voided: h === undefined || h === 'voided', refused: h === undefined, waiting: !final, tried: false }[e.status];
        if (!good || (final && e.status === 'accepted' && h !== 'stands' && h !== 'used')) wrong.push(`${e.kind} ${e.status}, and in the ledger ${h}`);
      }
    };
    let at = Date.parse(AT);
    for (let i = 0; i < n; i++) {
      const op = pick(OPS);
      steps.push(op);
      const moment = new Date((at += 1000)).toISOString().replace('.000Z', 'Z');
      r.now = at + 1000;
      const by = pick([r.passkey, second]);
      if (op === 'advance') all.push({ c: await r.command({ at: moment }), by });
      else if (op === 'answer') {
        const decision = `OD-D${numbers++}`;
        const q = await a.asks({ decision }).catch(() => undefined); // homelab is away
        if (q) all.push({ c: await r.command({ kind: 'answer', at: moment, target: { decision }, body: { chosen: [q.options[0]] }, object: await questionDigest(q) }), by });
      } else if (op === 'withdraw' && all.length > 0) all.push({ c: await r.withdrawal(pick(all).c, { at: moment }), by });
      else if (op === 'tick') await r.verifier.tick();
      else if (op === 'away' || op === 'back') server.online = op === 'back';
      else if (op === 'lose' || op === 'cut') once = op;
      else if (op === 'agent') await a.start();
      else if (op === 'verifier') r.start();
      else if (op === 'correct') {
        const seq = server.events.find(e => e.type === 'decision.open' && !server.events.some(x => x.subject === e.subject && x.seq > e.seq))?.seq;
        const decision = server.events[(seq ?? 1) - 1]?.subject;
        // At the same time as a command comes, where one does.
        if (seq !== undefined) await Promise.all([a.asks({ decision: decision as string, question: `改了 ${i}` }, seq).catch(() => undefined), ...(all.length > 0 ? [send(pick(all))] : [])]);
      } else if (op === 'use') {
        const c = [...commandsIn(server.events).values()].find(x => x.kind === 'advance' && x.state === 'stands');
        if (c) server.inject({ ...server.events[0], id: `use-${i}`.padEnd(12, '0'), type: 'batch.open', source: 'session', subject: 'koine/0.4/A02/T00', payload: { batch: 1, criteria: ['D1'], command: c.number } });
      } else if (op === 'revoke' && dice() < 0.3) saveKeys(r.dir, [{ ...r.passkey.key(), revoked: moment }, second.key('k2')]);
      // Mostly it comes at once, and else later or never.
      if (['advance', 'answer', 'withdraw'].includes(op) && all.length > 0 && dice() < 0.8) await send(all.at(-1)!);
      if (op === 'again' && all.length > 0) await send(pick(all));
      says(false);
    }
    once = undefined;
    server.online = true;
    for (let i = 0; i < 3; i++) await r.verifier.tick();
    says(true);
    const ids = server.events.map(e => e.id);
    if (new Set(ids).size !== ids.length) wrong.push('an event is there twice');
    if (r.verifier.halt) wrong.push(`halt: ${r.verifier.halt.message}`);
    const ended = entries().map(e => `${e.kind} ${e.status}${e.reason ? ` ${e.reason}` : ''}`);
    r.verifier.close();
    a.close();
    return { wrong, steps: steps.join(' '), ended };
  }
  async function programs(from: number, count: number, change?: (l: Ledger) => Ledger) {
    const orders = new Set<string>(), ended = new Set<string>(), wrong: string[] = [];
    for (let seed = from; seed < from + count; seed++) {
      const p = await program(seed, 24, change);
      orders.add(p.steps);
      p.ended.forEach(e => ended.add(e));
      wrong.push(...p.wrong.map(w => `seed ${seed}: ${w}`));
    }
    return { orders: orders.size, wrong, ended };
  }

  it('120 programs of 24 steps: whatever the verifier says of a command is so by the ledger, at every step and in the end', { timeout: 120_000 }, async () => {
    const { orders, wrong, ended } = await programs(1, 120);
    expect({ orders, wrong }).toEqual({ orders: 120, wrong: [] });
    // Every way for a command to end was among them.
    expect([...ended].sort()).toEqual([
      'advance accepted', 'advance handed', 'advance refused withdrawn', 'advance voided key-revoked', 'advance withdrawn',
      'answer accepted', 'answer refused object-mismatch', 'answer refused withdrawn', 'answer voided key-revoked',
      'withdraw accepted', 'withdraw refused already-started', 'withdraw refused already-withdrawn', 'withdraw refused answer-stands', 'withdraw refused not-withdrawable', 'withdraw voided key-revoked',
    ]);
  });

  it('the same is seen to fail when a command of which nothing was heard is taken for one that was not written', { timeout: 60_000 }, async () => {
    const { wrong } = await programs(1, 40, l => Object.assign(Object.create(l) as Ledger, { held: async (n?: string) => (n === undefined ? l.held() : []), void: async () => undefined }));
    expect(wrong.length).toBeGreaterThan(0);
  });
});
