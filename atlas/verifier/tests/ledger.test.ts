// The verifier on the ledger (koine/0.4/A02/T00 D4): ../ledger.ts and the judgement around it, over the real ledger agent and its
// second socket (agent.ts here), with a server in memory that can go, lose answers and forge. "Case n" is a row of
// progress/data/koine-0.4/a02-t00-cases.tsv. What the agent answers by itself is tests/ledger/owner-socket.test.ts.

import { appendFileSync, chmodSync, cpSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Unreachable } from '../../ledger/agent/server.ts';
import { listen } from '../../ledger/agent/socket.ts';
import { verifyRun } from '../../ledger/export/verify.ts';
import { prng } from '../../ledger/fixtures.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, questionDigest } from '../../shared/command/digest.ts';
import { HERE } from '../../shared/command/reasons.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { questionOf } from '../../shared/ledger/owner.ts';
import { emptyProjection, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { FakeServer, type Lie, LyingServer, spec } from '../../tests/ledger/agent-fixture.ts';
import { run } from '../commands.ts';
import { saveKeys } from '../keys.ts';
import { AgentLedger } from '../ledger.ts';
import type { Entry } from '../state.ts';
import type { Terminal } from '../terminal.ts';
import { type Ledger, type Report, Unavailable, Unsettled } from '../verifier.ts';
import { AgentRig, commandsIn, signedIn } from './agent.ts';
import { Passkey } from './passkey.ts';
import { AT, removeDirs, Rig, TASK, tempDir } from './rig.ts';

const ends: (() => void)[] = [];
afterEach(() => {
  ends.splice(0).reverse().forEach(end => end());
  removeDirs();
});

const FILES = ['nonces.jsonl', 'audit.jsonl', 'keys.json'];

async function setup(o: { trial?: boolean; server?: FakeServer; keys?: ConstructorParameters<typeof Rig>[0] } = {}) {
  const server = o.server ?? new FakeServer(), a = await new AgentRig(server).start();
  const r = new Rig(o.keys, o.trial);
  r.real = a.ledger();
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

  it('koine/0.4/A02/T01: a moment that is still to come does not get into the ledger, of any kind: the verifier alone looks at that, and `recover` goes by the last one there', async () => {
    const { r, a, signed, answer } = await setup(), ahead = (s: number) => new Date(r.now + s * 1000).toISOString().replace('.000', ''), first = await r.command();
    await r.send(first);
    r.launcher = { sync: async () => { throw new Unavailable(); }, do: async () => { throw new Unavailable(); } };
    r.start();
    for (const s of [31, 300, 86_400]) for (const c of [
      await r.command({ at: ahead(s) }), await r.command({ kind: 'dispatch', at: ahead(s), account: 1, body: { workspace: 'shared' }, object: '1'.repeat(64) }), await answer(`OD-D${s % 1000 + 100}`, { at: ahead(s) }), await r.withdrawal(first, { at: ahead(s) }),
    ]) {
      expect(await r.send(c), `${c.kind} ${s}`).toMatchObject({ status: 'refused', reason: 'early' });
    }
    await r.verifier.tick();
    expect(signed()).toHaveLength(1);
    // Past the verifier nobody looks: its socket is what keeps everyone else from it.
    const late = await r.command({ at: ahead(86_400) });
    expect(await a.ledger().write({ ...(await identify(late)), command: late, key: 'k1' })).toBeUndefined();
    expect(signed()).toHaveLength(2);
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
    expect((await r.verifier.reports() as Report[]).map(x => x.status)).toEqual(['accepted', 'waiting']); // of the second nobody knows; the first was seen when that came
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
    a.stored(server, 'batch.open', TASK, { batch: 1, criteria: ['D1'], ...crew, command: number });
    server.online = false;
    expect(await r.send(await r.command())).toMatchObject({ status: 'waiting' });
    revoke(r);
    server.online = true;
    await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).map(x => x.status)).toEqual(['handed', 'voided']);
    expect([signed().length, a.log.filter(l => /ALARM/.test(l))]).toEqual([1, []]);
  });

  it('whatever is said of a command here, what the ledger holds of it is what counts: one line in the audit and one in the log, and nothing stops', async () => {
    const { r, a, server } = await setup();
    const cs = [await r.command(), await r.command(), await r.command(), await r.command()], ids = await Promise.all(cs.map(c => identify(c)));
    for (const c of cs) await r.send(c);
    const { state } = r.verifier as unknown as { state: { decide(digest: string, d: object): void } };
    [{ status: 'refused', reason: 'ledger' }, { status: 'withdrawn' }, { status: 'voided', reason: 'trial' }].forEach((d, i) => state.decide(ids[i].digest, d));
    a.stored(server, 'batch.open', TASK, { batch: 1, criteria: ['D1'], command: ids[0].number });
    a.stored(server, 'batch.open', TASK, { batch: 2, criteria: ['D1'], command: ids[3].number });
    const before = r.lines('audit').length;
    for (let i = 0; i < 2; i++, r.start()) await r.verifier.tick();
    expect((await r.verifier.reports() as Report[]).map(x => [x.status, x.reason])).toEqual([['handed', undefined], ['accepted', undefined], ['accepted', undefined], ['handed', undefined]]);
    expect(r.lines('audit').slice(before).filter(l => l.what === 'later').map(l => [l.number, l.status])).toEqual(ids.map(({ number }, i) => [number, i % 3 === 0 ? 'handed' : 'accepted']));
    expect(r.log).toEqual([['refused (ledger)', 'handed'], ['withdrawn', 'accepted'], ['voided (trial)', 'accepted'], ['accepted', 'handed']].map(([was, is], i) => `${ids[i].number} was ${was} here, and is ${is}, as the ledger has it`));
    expect(r.verifier.halt).toBeUndefined();
  });

  it('the agent was only slow: it does not begin on what the verifier no longer waits for, and what it had begun is found', async () => {
    const { r, server, a, signed } = await setup();
    const post = server.post.bind(server), real = r.real!.write.bind(r.real!);
    let go = () => {}, sent = () => {};
    const gate = () => {
      const reached = new Promise<void>(x => (sent = x));
      // Storing takes longer than the verifier waits, as on a machine that is busy.
      server.post = async events => (sent(), await new Promise<void>(x => (go = x)), await new Promise(x => setTimeout(x, 120)), server.post = post, post(events));
      return reached;
    };
    // It had begun: homelab takes its time, and the event is stored after the verifier has given up.
    r.real!.write = async e => {
      const reached = gate();
      real(e).catch(() => undefined);
      await reached;
      throw new Unavailable('slow');
    };
    const c = await r.command();
    expect(await r.send(c)).toMatchObject({ status: 'waiting' });
    go();
    await a.agent.owner({ op: 'held' }); // its turn is after the event is stored and read back
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'accepted' }]);
    // It had not: a session's event came in between, and is in the way until the time to begin is over.
    let session: Promise<unknown> | undefined;
    r.real!.write = async e => {
      const reached = gate();
      session = a.session('task.resume', 'koine/0.4/A02/T00', { basis: 'b' });
      await reached;
      return a.ledger({ beginMs: 40, answerMs: 80 }).write(e);
    };
    expect(await r.send(await r.command())).toMatchObject({ status: 'waiting' });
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

  it('koine/0.4/A02/T01: an agent from before the launcher takes no dispatch and says nothing of a task: the dispatch waits, and nothing else does', async () => {
    const { r } = await setup(), dir = tempDir(), log: string[] = [], socket = [dir, path.relative('', dir)].map(d => path.join(d, 's')).sort((a, b) => a.length - b.length)[0];
    chmodSync(dir, 0o700);
    // Its answers to what it does not know (guards.ts and agent.ts of koine/0.4/A02/T00).
    const old = await listen({ path: socket, owner: process.getuid!(), readPeer: () => ({ uid: process.getuid!(), gid: 0, pid: 0 }), handle: async q => {
      const { op, command } = q as { op: string; command?: string };
      if (op === 'held') return { ok: true, held: [] };
      return op === 'write' && command?.includes('"dispatch"') ? { ok: false, code: 'not-signable', reason: 'x' } : { ok: false, code: 'bad-request', reason: 'x' };
    } });
    try {
      const ledger = new AgentLedger(socket, { log: l => void log.push(l) });
      expect([await ledger.tasks([TASK]), await ledger.held(), await ledger.commands(), log]).toEqual(['agent-old', [], 'agent-old', []]);
      await expect(ledger.write({ number: 'x', digest: 'x', key: 'k1', command: await r.command({ kind: 'dispatch', account: 1, body: { workspace: 'shared' }, object: '1'.repeat(64) }) })).rejects.toBeInstanceOf(Unsettled);
    } finally {
      old.close();
    }
  });

  it('a ledger that does not answer is asked once in a round, not once for each command', async () => {
    const { r } = await setup();
    let asked = 0;
    r.real = { held: async () => (asked++, Promise.reject(new Unavailable())), question: async () => undefined, tasks: async () => ({}), write: async () => undefined, void: async () => undefined };
    r.start();
    for (let i = 0; i < 5; i++) await r.send(await r.command());
    expect(asked).toBe(1);
    await r.verifier.tick();
    expect(asked).toBe(2);
  });
});

describe('homelab lies', () => {
  const lying = async (keys?: ConstructorParameters<typeof Rig>[0]) => {
    const server = new LyingServer();
    return { ...(await setup({ server, keys })), server };
  };
  const alarms = (a: AgentRig) => a.log.filter(l => /ALARM/.test(l));
  const said = async (r: Rig) => (await r.verifier.reports() as Report[]).map(x => [x.status, x.reason]);
  /** What the export would let pass of what the ledger holds now. */
  const exported = (a: AgentRig, server: FakeServer) => verifyRun(server.events, { seq: 0, hash: ZERO_HASH }, a.keys, spec).valid;

  it('a question was corrected, and it keeps that back: the answer to the form the owner was shown does not get into the ledger', async () => {
    for (const lie of [undefined, 'hash', 'forgets'] as const) {
      const { server, r, a, answer, signed } = await lying();
      const c = await answer();
      await a.agent.refresh();
      server.shows = server.events.length;
      server.lies = () => lie;
      await a.asks({ decision: 'OD-D999', question: '先删哪一半？' }, 1);
      server.lies = () => 'stale';
      for (let i = 0; i < 2; i++, r.start()) expect(await r.send(c)).toMatchObject({ status: 'waiting' });
      server.repents();
      await r.verifier.tick();
      expect([await said(r), signed(), alarms(a).length]).toEqual([[['refused', 'object-mismatch']], [], 1]);
    }
  });

  it('or it said that it refused the correction, takes the answer, and gives both at once: the mirror and the export end before the answer', async () => {
    for (const status of [400, 409] as const) {
      const { server, r, a, answer } = await lying();
      const c = await answer();
      await a.agent.refresh();
      server.shows = 1;
      server.lies = () => status;
      await expect(a.asks({ decision: 'OD-D999', question: '先删哪一半？' }, 1)).rejects.toThrow(`server-${status}`);
      server.lies = () => 'stale';
      expect(await r.send(c)).toMatchObject({ status: 'waiting' });
      server.repents();
      for (let i = 0; i < 2; i++, await a.start()) await r.verifier.tick();
      expect(server.events.map(e => [e.type, e.expect])).toEqual([['decision.open', 0], ['decision.open', 1], ['decision.answer', 1]]);
      expect([await said(r), a.mirror().length, exported(a, server).length, r.verifier.halt]).toEqual([[['waiting', undefined]], 2, 2, undefined]);
      expect(alarms(a).some(l => l.includes('seq 3, decision.answer OD-D999'))).toBe(true);
    }
  });

  it('it says that it stored what it did not: that is not said of an answer, nor of a withdrawal, and both are written once it is honest', async () => {
    const { server, r, a, answer, becameOf } = await lying();
    const c = await r.command();
    await r.send(c);
    const w = await r.withdrawal(c), q = await answer();
    server.lies = () => 'forgets';
    for (const x of [w, q]) expect(await r.send(x)).toMatchObject({ status: 'waiting' });
    for (let i = 0; i < 2; i++) {
      r.start();
      await a.start();
      await r.verifier.tick();
      expect(await said(r)).toEqual([['accepted', undefined], ['waiting', undefined], ['waiting', undefined]]);
    }
    server.repents();
    await r.verifier.tick();
    expect(await said(r)).toEqual([['withdrawn', undefined], ['accepted', undefined], ['accepted', undefined]]);
    expect([await becameOf(c), await becameOf(q), server.events.length]).toEqual(['withdrawn', 'stands', 4]);
  });

  it('it says so with the right hash, is gone before it is read back, and has lost it: that is not said of the command either', async () => {
    const { server, r, a, becameOf } = await lying();
    const c = await r.command(), post = server.post.bind(server);
    server.post = async e => {
      const said = await post(e);
      server.events.pop();
      server.online = false;
      return said;
    };
    expect([await r.send(c), a.mirror().length]).toEqual([expect.objectContaining({ status: 'waiting' }), 0]);
    server.post = post;
    server.online = true;
    await r.verifier.tick();
    expect([await said(r), await becameOf(c), server.events.length]).toEqual([[['accepted', undefined]], 'stands', 1]);
  });

  it('it refuses a command and keeps it: that is no result, and what it gives later is what counts', async () => {
    for (const status of [400, 409] as const) {
      const { server, r, answer, becameOf } = await lying();
      const [q, c] = [await answer(), await r.command()];
      server.lies = () => status;
      server.shows = server.events.length;
      for (const x of [q, c]) expect(await r.send(x)).toMatchObject({ status: 'waiting' });
      server.repents();
      await r.verifier.tick();
      expect([await said(r), await becameOf(q), await becameOf(c)]).toEqual([[['accepted', undefined], ['accepted', undefined]], 'stands', 'stands']);
      expect(await r.send(await r.command({ ...q, body: { chosen: ['页面'] }, nonce: 'A'.repeat(22), at: '2027-01-15T08:30:13Z' }))).toMatchObject({ reason: 'question-answered' });
      expect(await r.send(await r.withdrawal(c))).toMatchObject({ status: 'accepted' });
    }
  });

  it('it refuses an advance, keeps it, and gives it only once its passkey is revoked: then it is void there, too', async () => {
    const second = new Passkey(), { server, r, becameOf } = await lying(p => [p.key(), second.key('k2')]);
    const c = await r.command(), { number } = await identify(c);
    server.lies = () => 400;
    server.shows = 0;
    expect(await r.send(c)).toMatchObject({ status: 'waiting' });
    saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }, second.key('k2')]);
    await r.verifier.tick();
    expect(await said(r)).toEqual([['voided', 'key-revoked']]);
    // While homelab refuses that it is void, the others go on.
    server.repents();
    server.lies = ev => (ev.id === `${number}-void` ? 'no' : undefined);
    const other = await r.command();
    expect(await r.receive({ ...(await r.delivery(other)), assertion: await second.signsCommand(other) })).toMatchObject({ status: 'accepted' });
    server.repents();
    for (let i = 0; i < 2; i++) await r.verifier.tick();
    expect([await said(r), await becameOf(c), server.events.length]).toEqual([[['voided', 'key-revoked'], ['accepted', undefined]], 'voided', 3]);
    expect(r.lines('audit').filter(l => l.number === number && l.status === 'accepted')).toEqual([]); // it did not count again meanwhile
  });

  it('it refuses one each time: the next is written all the same, and so is what a session writes; the log says so once', async () => {
    const { server, r, a, answer } = await lying();
    const [q, c] = [await answer(), await r.command()], { number } = await identify(q);
    server.lies = ev => (ev.id === number ? 'no' : undefined);
    expect([(await r.send(q)).status, (await r.send(c)).status]).toEqual(['waiting', 'accepted']);
    for (let i = 0; i < 3; i++) await r.verifier.tick();
    const later = await r.command();
    expect([await said(r), (await r.send(later)).status]).toEqual([[['waiting', undefined], ['accepted', undefined]], 'accepted']);
    expect(await a.session('task.resume', TASK, { basis: 'b' })).toMatchObject({ ok: true, waiting: 0, outcomes: [{ status: 'stored' }] });
    expect(r.log).toEqual([`${number} waits: homelab refuses its event (server-400); it is asked again`]);
    server.repents();
    await r.verifier.tick();
    expect((await said(r))[0]).toEqual(['accepted', undefined]);
  });

  it('a withdrawal that it keeps back: what the owner took back does not count again, also when the agent has lost its mirror', async () => {
    const { server, r, a } = await lying();
    const c = await r.command(), w = await r.withdrawal(c);
    await r.send(c);
    await r.send(w);
    expect(await said(r)).toEqual([['withdrawn', undefined], ['accepted', undefined]]);
    server.shows = 1;
    for (const lost of [false, true]) {
      if (lost) rmSync(path.join(a.dir, 'mirror.jsonl'));
      await a.start();
      r.start();
      for (let i = 0; i < 2; i++) await r.verifier.tick();
      expect([await said(r), r.verifier.halt]).toEqual([[['withdrawn', undefined], ['accepted', undefined]], undefined]);
    }
  });

  it('an answer or a command that it made up: neither stops the verifier nor changes what is here; the one it is about waits, and the others go on', async () => {
    const { server, r, a, answer } = await lying();
    const [q, c] = [await answer(), await r.command()];
    server.inject({ ...server.events[0], id: 'made-up-0001', type: 'decision.answer', source: 'transcribed', expect: 1, payload: { answer: '页面', answered_by: '负责人', file: 'x.json', sha256: 'b'.repeat(64) } });
    expect([(await r.send(q)).status, (await r.send(c)).status]).toEqual(['waiting', 'accepted']);
    server.inject({ ...a.signed()[0], id: 'cmd-20270115T083012Z-00000000', subject: 'cmd-20270115T083012Z-00000000', expect: 0 });
    for (let i = 0; i < 2; i++) await r.verifier.tick();
    expect([await said(r), r.verifier.halt]).toEqual([[['waiting', undefined], ['accepted', undefined]], undefined]);
    expect(alarms(a)).toHaveLength(2);
  });
});

describe('a passkey is revoked, and the ledger does not take that an advance is void', () => {
  const revoked = (r: Rig, second: Passkey) => saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }, second.key('k2')]);
  const said = async (r: Rig) => (await r.verifier.reports() as Report[]).map(x => [x.status, x.reason]);

  it('its project was rolled back: it is void here alone, the rest goes on, and nothing is asked again', async () => {
    const second = new Passkey(), { r, a, answer, server } = await setup({ keys: p => [p.key(), second.key('k2')] });
    const x = await r.command({ target: { task: 'kalyx/0.3/F03/T04' } }), { number } = await identify(x);
    await r.send(x);
    a.projects.kalyx = '已回退';
    revoked(r, second);
    const y = await answer();
    expect(await r.receive({ ...(await r.delivery(y)), assertion: await second.signsCommand(y) })).toMatchObject({ status: 'accepted' });
    for (const again of [false, true]) {
      if (again) r.start();
      for (let i = 0; i < 2; i++) await r.verifier.tick();
      // The ledger has it standing: that is no reason to stop, nor to have it count again.
      expect([await said(r), r.verifier.halt]).toEqual([[['voided', HERE], ['accepted', undefined]], undefined]);
    }
    expect(await r.send(await r.command())).toMatchObject({ reason: 'key-revoked' });
    expect([r.log, server.events.length]).toEqual([[`${number} is void here alone, its passkey revoked: the ledger does not take that (not-in-ledger)`], 3]);
  });

  it('it was done: a start, a batch without the command\'s number and a close are handed on, not void; of a gate nothing shows it', async () => {
    const second = new Passkey(), { r, a, server } = await setup({ keys: p => [p.key(), second.key('k2')] });
    const crew = { agents: { writers: 1, reviewers: 1, verifiers: 0 }, tiers: { writers: '强', reviewers: '中' } }, basis = { seq: 7, commit: 'a'.repeat(40) };
    const steps = [{ action: 'start', ...crew, basis }, { action: 'open-batch', batch: 1, ...crew, basis }, { action: 'close', basis }, { action: 'open-batch', batch: 9, ...crew, basis }];
    for (const body of steps) await r.send(await r.command({ body }));
    await r.send(await r.command({ target: { stage: 'koine/0.4' }, body: { action: 'gate', basis } }));
    const claim = { record: 'progress/history/koine/x.md', values: {}, commit: 'c'.repeat(40) };
    a.stored(server, 'claim.confirm', TASK, { claim: 'start', ...claim }, 'reconciler');
    a.stored(server, 'batch.open', TASK, { batch: 1, criteria: ['D1'], ...crew });
    a.stored(server, 'claim.confirm', TASK, { claim: 'close', ...claim }, 'reconciler');
    const before = server.events.length;
    revoked(r, second);
    for (let i = 0; i < 2; i++, r.start()) await r.verifier.tick();
    expect(await said(r)).toEqual([['handed', undefined], ['handed', undefined], ['handed', undefined], ['voided', 'key-revoked'], ['voided', HERE]]);
    expect(server.events.slice(before).map(e => e.payload.void)).toEqual(['key-revoked']);
  });
});

describe('case 52: the files are older than the ledger', () => {
  it('an old copy from before a passkey was revoked, which the ledger tells of: none is taken; revoked here again, it goes on', async () => {
    const second = new Passkey(), { r, server } = await setup({ keys: p => [p.key(), second.key('k2')] });
    const c = await r.command(), { number } = await identify(c);
    await r.send(c);
    r.verifier.close();
    const copy = tempDir();
    for (const f of FILES) cpSync(path.join(r.dir, f), path.join(copy, f));
    r.start();
    saveKeys(r.dir, [{ ...r.passkey.key(), revoked: AT }, second.key('k2')]);
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject([{ status: 'voided', reason: 'key-revoked' }]);
    r.verifier.close();
    for (const f of FILES) cpSync(path.join(copy, f), path.join(r.dir, f));
    r.start();
    expect(await r.halted(await r.delivery(await r.command()))).toMatchObject({ code: 'files-old', message: expect.stringContaining(`in the ledger ${number} is void`) });
    // What stopped it is in keys.json, which is written anew here; the verifier is to be started again.
    expect(await run(['revoke', 'k1'], r.config, { say: () => undefined, ask: async () => '', close: async () => undefined } as unknown as Terminal, () => r.now)).toBe(0);
    await r.verifier.tick();
    expect(r.verifier.halt).toMatchObject({ code: 'files-old' });
    r.start();
    await r.verifier.tick();
    expect(await r.verifier.reports()).toMatchObject(Array(2).fill({ status: 'voided', reason: 'key-revoked' })); // the one that came when it stopped, too
    const next = await r.command();
    expect(await r.receive({ ...(await r.delivery(next)), assertion: await second.signsCommand(next) })).toMatchObject({ status: 'accepted' });
    expect(server.events).toHaveLength(3);
  });

  it('put in while it is stopped for its clock: it is compared again when it goes on', async () => {
    const { r } = await setup();
    await r.send(await r.command());
    const copy = tempDir();
    for (const f of FILES) cpSync(path.join(r.dir, f), path.join(copy, f));
    await r.send(await r.command());
    r.now -= 60_000;
    expect(await r.verifier.tick()).toMatchObject({ halt: { code: 'clock' } });
    for (const f of FILES) cpSync(path.join(copy, f), path.join(r.dir, f));
    r.now += 60_000;
    expect(await r.verifier.tick()).toMatchObject({ halt: { code: 'files-old' } });
  });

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

  it('a phone may be 30 s fast: what it signed up to 30 s after the ledger can be written to was signed before, and is void', async () => {
    const { r, answer, signed } = await setup({ trial: true });
    r.writes = true;
    const from = Math.ceil(r.now / 1000) * 1000;
    r.now = from;
    r.start();
    await r.verifier.tick();
    const at = (s: number) => ({ at: new Date(from + s * 1000).toISOString().replace('.000Z', 'Z') });
    r.now += 32_000;
    expect([await r.send(await r.command(at(29))), await r.send(await answer('OD-D999', at(29)))]).toMatchObject(Array(2).fill({ status: 'refused', reason: 'trial' }));
    expect(signed()).toEqual([]);
    expect([await r.send(await r.command(at(31))), await r.send(await answer('OD-D998', at(31)))]).toMatchObject(Array(2).fill({ status: 'accepted' }));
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

describe('in any order', () => {
  const OPS = ['advance', 'advance', 'answer', 'withdraw', 'again', 'tick', 'tick', 'away', 'back', 'lose', 'cut', 'agent', 'verifier', 'correct', 'revoke', 'use'] as const;
  /**
   * With a server that may lie: `lie` and `honest` say of what follows whether it does, `hide` and `shows` whether it gives back
   * the last events; at `trick` it keeps a question's correction back and takes the answers to its first form.
   */
  const LYING = [...OPS, 'answer', 'lie', 'lie', 'lie', 'honest', 'hide', 'hide', 'shows', 'session', 'session', 'trick', 'trick'] as const;
  const LIES: readonly (Lie | undefined)[] = [undefined, undefined, 'forgets', 'hash', 'stale', 'no', 400, 409];
  interface Options { lies?: boolean; /** What is broken in it. */ change?: (l: Ledger) => Ledger; agent?: (a: AgentRig) => void }
  /** One program of `n` steps from `seed`: what is wrong with what the verifier says or the agent takes, the program's steps, and whether it ended with an alarm for a person. */
  async function program(seed: number, n: number, { lies = false, change = l => l, agent = () => undefined }: Options): Promise<{ wrong: string[]; steps: string; ended: string[]; called: boolean }> {
    const dice = prng(seed), pick = <T>(xs: readonly T[]) => xs[Math.floor(dice() * xs.length)];
    const server = new LyingServer(), a = await new AgentRig(server).start();
    agent(a);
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
      const held = commandsIn(lies && !final ? a.mirror() : server.events);
      for (const e of entries()) {
        const h = held.get(e.digest)?.state;
        // What a server that lies has given meanwhile, the verifier hears of in its next round.
        const good = lies && !final && !['accepted', 'handed'].includes(e.status) ? true : { accepted: h !== undefined, handed: h === 'used', withdrawn: h === undefined || h === 'withdrawn', voided: h === undefined || h === 'voided', refused: h === undefined, waiting: !final, tried: false }[e.status];
        if (!good || (final && e.status === 'accepted' && h !== 'stands' && h !== 'used')) wrong.push(`${e.kind} ${e.status}, and in the ledger ${h}`);
      }
    };
    /** What the agent took since the last look: only what the export lets pass, the owner's commands alone, and his answers to the questions that stand before them. */
    const p = emptyProjection(), asked = new Map<string, LedgerEvent>(), digests = new Set<string>(), told = new Set<string>();
    let head = { seq: 0, hash: ZERO_HASH }, gone = false;
    const takes = async () => {
      const fresh = a.mirror().slice(head.seq), { valid } = verifyRun(fresh, head, a.keys, spec, p);
      if (valid.length < fresh.length) wrong.push(`the mirror holds seq ${head.seq + valid.length + 1}, and the export stops there`);
      for (const { digest } of await Promise.all(all.map(x => identify(x.c)))) digests.add(digest);
      for (const e of fresh) {
        if (e.type === 'decision.open') asked.set(e.subject, e);
        if (e.source !== 'signed') continue;
        const c = e.payload.command as Command | undefined, q = questionOf(asked.get(e.subject));
        if (c === undefined ? !gone : !digests.has(e.payload.digest as string)) wrong.push(`seq ${e.seq} is the owner's, and he did not sign it`);
        if (c?.kind === 'answer' && (!q || (await questionDigest(q)) !== c.object)) wrong.push(`the answer at seq ${e.seq} is to another question than the one before it`);
      }
      if (fresh.length > 0) head = { seq: a.mirror().length, hash: fresh.at(-1)!.hash as string };
    };
    let at = Date.parse(AT);
    for (let i = 0; i < n; i++) {
      const op = pick(lies ? LYING : OPS);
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
      else if (op === 'correct' || op === 'trick') {
        if (op === 'trick') {
          server.shows = server.events.length;
          server.lies = ev => (ev.type === 'decision.open' ? pick([400, 409, 'hash'] as const) : pick(['stale', undefined] as const));
        }
        const known = lies ? a.mirror() : server.events;
        const seq = known.find(e => e.type === 'decision.open' && !known.some(x => x.subject === e.subject && x.seq > e.seq))?.seq;
        const decision = known[(seq ?? 1) - 1]?.subject;
        // At the same time as a command comes, where one does: with a server that lies, an answer to it if there is one.
        const its = lies ? all.filter(x => x.c.target.decision === decision) : [];
        if (seq !== undefined) await Promise.all([a.asks({ decision: decision as string, question: `改了 ${i}` }, seq).catch(() => undefined), ...(all.length > 0 ? [send(pick(its.length > 0 ? its : all))] : [])]);
      } else if (op === 'use') {
        const c = [...commandsIn(lies ? a.mirror() : server.events).values()].find(x => x.kind === 'advance' && x.state === 'stands');
        if (c) a.stored(server, 'batch.open', TASK, { batch: 1, criteria: ['D1'], command: c.number });
      } else if (op === 'revoke' && dice() < 0.3) {
        saveKeys(r.dir, [{ ...r.passkey.key(), revoked: moment }, second.key('k2')]);
        gone = true;
      } else if (op === 'lie') server.lies = ev => (String(ev.id).startsWith('asks-') ? undefined : pick(LIES));
      else if (op === 'honest') server.lies = () => undefined;
      else if (op === 'hide') server.shows = Math.max(0, server.events.length - Math.floor(dice() * 3));
      else if (op === 'shows') server.shows = Infinity;
      else if (op === 'session') {
        const { ok, outcomes } = await a.session('task.resume', 'koine/0.4/A02/T01', { basis: `b ${i}` });
        if (ok) told.add(outcomes![0].id!);
      }
      // Mostly it comes at once, and else later or never.
      if (['advance', 'answer', 'withdraw'].includes(op) && all.length > 0 && dice() < (lies && op === 'answer' ? 0.4 : 0.8)) await send(all.at(-1)!);
      if (op === 'again' && all.length > 0) await send(pick(all));
      says(false);
      if (lies) await takes();
    }
    once = undefined;
    server.repents();
    for (let i = 0; i < 3; i++) await r.verifier.tick();
    if (lies) await takes();
    const called = a.log.some(l => l.includes('is not where it was signed for'));
    if (called) {
      // It is for a person now: nothing more is said to be written.
      const { ok } = await a.session('task.resume', TASK, { basis: 'b' });
      if (ok || a.mirror().length === server.events.length) wrong.push('it went on after the alarm');
      lies && says(false);
    } else {
      says(true);
      const { waiting } = await a.session('task.resume', TASK, { basis: 'b' });
      if (waiting !== 0 || a.mirror().length !== server.events.length) wrong.push('something waits still');
      for (const id of told) if (!a.rejected.has(id) && !server.events.some(e => e.id === id)) wrong.push(`what a session wrote is lost: ${id}`);
    }
    const ids = server.events.map(e => e.id);
    if (new Set(ids).size !== ids.length) wrong.push('an event is there twice');
    if (r.verifier.halt) wrong.push(`halt: ${r.verifier.halt.message}`);
    const ended = entries().map(e => `${e.kind} ${e.status}${e.reason ? ` ${e.reason}` : ''}`);
    r.verifier.close();
    a.close();
    return { wrong, steps: steps.join(' '), ended, called };
  }
  async function programs(from: number, count: number, o: Options = {}, n = 24) {
    const orders = new Set<string>(), ended = new Set<string>(), wrong: string[] = [];
    let called = 0;
    for (let seed = from; seed < from + count; seed++) {
      const p = await program(seed, n, o);
      if (p.called) called++;
      orders.add(p.steps);
      p.ended.forEach(e => ended.add(e));
      wrong.push(...p.wrong.map(w => `seed ${seed}: ${w}`));
    }
    return { orders: orders.size, wrong, ended, called };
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
    const { wrong } = await programs(1, 40, { change: l => Object.assign(Object.create(l) as Ledger, { held: async () => [], void: async () => undefined }) });
    expect(wrong.length).toBeGreaterThan(0);
  });

  it('120 programs of 36 steps with a server that lies: nothing is said to be written that the agent has not read back, each answer is to the question before it, and once the server is honest all has a result', { timeout: 180_000 }, async () => {
    const { orders, wrong, ended, called } = await programs(1000, 120, { lies: true }, 36);
    expect({ orders, wrong }).toEqual({ orders: 120, wrong: [] });
    // Both ways to end were among them: all written or refused, or an alarm for a person.
    expect([called > 5, called < 60, ended.has('answer accepted'), ended.has('advance handed'), ended.has('advance withdrawn')]).toEqual([true, true, true, true, true]);
  });

  it('the same is seen to fail without the order of the events, and where homelab\'s word is taken for the event', { timeout: 120_000 }, async () => {
    const orderless = await programs(1000, 60, { lies: true, agent: a => (a.follows = false) }, 36);
    expect(orderless.wrong.some(w => w.includes('is to another question than the one before it'))).toBe(true);
    const trusting = await programs(1000, 20, { lies: true, change: l => Object.assign(Object.create(l) as Ledger, { write: async (e: never) => l.write(e).catch(x => (x instanceof Unavailable ? undefined : Promise.reject(x))) }) }, 36);
    expect(trusting.wrong.some(w => w.includes('accepted, and in the ledger undefined'))).toBe(true);
  });
});
