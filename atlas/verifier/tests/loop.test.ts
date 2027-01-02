// The verifier's loop (../loop.ts; koine/0.4/A02/T00 D3, D6). "Case n" is a row of
// progress/data/koine-0.4/a02-t00-cases.tsv. The first part runs it against the atlas server itself, with a temporary
// ledger (deploy/pgtemp.py): what a page sends gets to the verifier, and what became of it is there for the page to
// read. The second gives it a server of the test's own, for what a server should not do. Nothing waits for time to go
// by: the loop's pauses are noted and not slept.

import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { httpServer, Unreachable } from '../../ledger/agent/server.ts';
import { startLedgerServer, stopProcess, type LocalServer } from '../../ledger/local-server.ts';
import { FakeApp } from '../../launcher/tests/fake-app.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, type Question, questionDigest } from '../../shared/command/digest.ts';
import { commandOfRow, RESENT, rowSaid, sendingSaid } from '../../src/board/command.ts';
import { createCommands, type Cells, type Signed } from '../../src/data/commands.ts';
import { parseConfig } from '../config.ts';
import { fetchCommands, type LoopOptions, serverOf } from '../loop.ts';
import { State } from '../state.ts';
import type { Delivery, Report } from '../verifier.ts';
import { AgentRig } from './agent.ts';
import { Chain, TASK } from './chain.ts';
import { Passkey } from './passkey.ts';
import { AT, removeDirs, Rig, tempDir } from './rig.ts';

/** For anything awaited here; reached only by a failure. */
const LIMIT = { timeout: 15_000, interval: 10 };
const SPEC = fileURLToPath(new URL('../../tests/fixtures/ledger/spec.json', import.meta.url));

interface Row extends Partial<Report> { command?: string }
interface Listed { open: boolean; why?: string; halt?: string; withdraw?: true; keys: string[]; questions: Question[]; commands: Row[] }

const ends: (() => unknown)[] = [];
afterEach(async () => {
  for (const end of ends.splice(0).reverse()) await end();
  removeDirs();
});

/** Run the loop of `r` until `stop`; its pauses and what it logs are noted. */
function loop(r: Rig, at: Pick<LoopOptions, 'server' | 'token'>, o: Partial<LoopOptions> = {}) {
  const end = new AbortController();
  const pauses: number[] = [], log: string[] = [];
  const pause = async (ms: number) => {
    pauses.push(ms);
    await new Promise(resolve => setTimeout(resolve, 5));
  };
  const done = fetchCommands({ verifier: r.verifier, ...at, log: l => void log.push(l), pause, ...o }, end.signal);
  const stop = async () => {
    end.abort();
    await done;
  };
  ends.push(stop);
  return { pauses, log, stop };
}

// --- the page, by its own code --------------------------------------------------------------------

function stored(): Cells {
  const cells = new Map<string, string>();
  return { names: () => [...cells.keys()], get: name => cells.get(name) ?? null, set: (name, text) => (text === null ? cells.delete(name) : cells.set(name, text), true) };
}

/** The clock of the pages goes on whenever one reads it: what is signed later is later. */
let ms = 0;
/** A page over `at()`, which may be another server from one request to the next; it gives one up after `patience` ms. */
const pageOn = (r: Rig, at: () => LocalServer, storage = stored(), patience: (method?: string) => number = () => 15_000) => createCommands({
  url: '/api/commands', now: () => r.now + ms++, storage,
  fetch: (url, init) => fetch(at().pages + url, {
    ...init, headers: { ...(init.headers as Record<string, string>), 'X-authentik-username': 'test', origin: at().commands!.origin }, signal: AbortSignal.timeout(patience(init.method)),
  }),
});
type Page = ReturnType<typeof pageOn>;

const signedOf = async (r: Rig, c: Command): Promise<Signed> => {
  const { text, number, digest } = await identify(c), { assertion, brief } = await r.delivery(c);
  return { command: text, number, digest, assertion: assertion as Signed['assertion'], ...(brief === undefined ? {} : { brief: brief as string }) };
};

/** Read the list until `what` holds of it. */
const refreshed = (page: Page, what: () => void) => vi.waitFor(async () => {
  await page.refresh();
  what();
}, { timeout: 30_000, interval: 20 });

/**
 * Hold what the page says against the verifier's audit log and, with `stored`, against the ledger, each time that it says something:
 * `untrue` is that one counts when it does not, or in the end one that counts and has gone from the page.
 */
function watch(r: Rig, page: Page, stored?: () => ReadonlySet<string>) {
  const accepted = () => new Set(r.lines('audit').filter(l => l.status === 'accepted').map(l => l.digest as string));
  const heard = new Set<string>(), untrue: string[] = [], had = new Set<string>();
  page.subscribe(() => {
    const { list, kept } = page.get();
    for (const c of list?.commands ?? []) {
      const { word } = rowSaid(c), done = /^(已进台账|已接受|撤销已记下)/.test(word);
      if (done !== (c.status === 'accepted') || (done && !(accepted().has(c.digest) && (stored?.().has(c.digest) ?? true)))) untrue.push(`${word}: ${c.number}`);
    }
    for (const k of kept) {
      had.add(k.digest);
      if (k.sending) heard.add(sendingSaid(k.sending, commandOfRow(k)).word);
    }
  });
  const there = () => new Set([...(page.get().list?.commands ?? []), ...page.get().kept].map(c => c.digest));
  return { heard, accepted, untrue: () => [...untrue, ...[...had].filter(digest => accepted().has(digest) && !there().has(digest)).map(digest => `gone: ${digest}`)] };
}

describe('with the atlas server', () => {
  let dir: string, server: LocalServer;
  const start = async (again?: LocalServer) => {
    server = await startLedgerServer({ dir, spec: SPEC, quiet: true, commands: true, again });
  };
  beforeAll(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'commands-'));
    await start();
  }, 60_000);
  afterAll(async () => {
    await stopProcess(server.child);
    rmSync(dir, { recursive: true, force: true });
  });

  const page = async (method: string, body?: unknown) => {
    const res = await fetch(`${server.pages}/api/commands`, {
      method, headers: { 'X-authentik-username': 'test', origin: server.commands!.origin, 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: res.status, value: (await res.json()) as Record<string, unknown> };
  };
  const list = async () => (await page('GET')).value as unknown as Listed;
  /** Send a command as the page does; its number. */
  const send = async (d: Delivery) => {
    const { status, value } = await page('POST', d);
    expect(value, JSON.stringify(value)).toHaveProperty('number');
    expect([200, 201]).toContain(status);
    return value.number as string;
  };
  const at = () => ({ server: server.upload, token: server.commands!.token });
  const opened = () => vi.waitFor(async () => expect(await list()).toMatchObject({ open: true }), LIMIT);
  /** Wait until the list shows these results. */
  const shows = (want: Record<string, Row>) => vi.waitFor(async () => {
    const rows = new Map((await list()).commands.map(c => [c.number!, c]));
    for (const [number, row] of Object.entries(want)) expect(rows.get(number), number).toMatchObject(row);
  }, LIMIT);

  it('case 27: forty commands go to the verifier and back, in any mix, none of them missing', { timeout: 60_000 }, async () => {
    const r = new Rig();
    loop(r, at());
    await opened();
    expect((await list()).keys).toEqual([r.passkey.id]);
    const want: Record<string, Row> = {};
    let last: Command | undefined;
    for (let i = 0; i < 40; i++) {
      const moment = new Date(Date.parse(AT) + i * 1000).toISOString().replace('.000Z', 'Z');
      r.now = Date.parse(moment) + 1000;
      const kind = ['advance', 'answer', 'withdraw', 'none'][i % 4];
      const c = kind === 'answer' ? await r.answer({ decision: `OD-D${800 + i}` }, { at: moment })
        : kind === 'withdraw' ? await r.withdrawal(last!, { at: moment }) : await r.command({ at: moment });
      const d = await r.delivery(c);
      const number = await send(kind === 'none' ? { ...d, assertion: undefined } : d);
      want[number] = kind === 'none' ? { status: 'refused', reason: 'no-assertion' } : { status: 'accepted' };
      if (kind === 'withdraw') want[(await identify(last!)).number] = { status: 'withdrawn' };
      if (kind === 'advance') last = c;
      else if (kind === 'withdraw') last = undefined;
      if (i % 4 === 3) await shows(want);
      if (kind === 'answer') r.ledger.questions.delete(`OD-D${800 + i - 4}`);
    }
    expect(Object.keys(want)).toHaveLength(40);
    expect(r.ledger.written).toHaveLength(30);
    expect(r.lines('audit').filter(l => l.repeated)).toEqual([]);
  });

  it('a question is signed as the server\'s ledger has it, with the answers before it', async () => {
    const r = new Rig();
    loop(r, at());
    await opened();
    const ledger = httpServer(server.upload, server.ledgerToken);
    const event = (type: string, expect: number, payload: unknown) => ({
      id: `test-${type}-${expect}`, type, project: 'koine', subject: 'OD-D990', expect, mode: 'ledger', source: 'session',
      actor: { session: 'project', label: 'test' }, at: '2027-01-15T08:00:00Z', payload, sig: Buffer.alloc(64).toString('base64'),
    });
    const got = await ledger.post([event('decision.open', 0, { question: '先做\u2068哪一半？', options: ['服务端', '页面'], tasks: [], criteria: [], asked_by: 'test' })]);
    expect(got.results).toMatchObject([{ status: 201 }]);
    const [q] = (await list()).questions;
    expect(q).toEqual({ decision: 'OD-D990', question: '先做\u2068哪一半？', options: ['服务端', '页面'], earlier: [] });
    const number = await send(await r.delivery(await r.answer(q, { object: await questionDigest(q) })));
    await shows({ [number]: { status: 'accepted', answer: 'koine-20270115T083012Z' } });
  });

  it('cases 30, 31 and 32: a command is taken back once, an answer that has come is not, and one taken back before it came is refused', async () => {
    const r = new Rig();
    const running = loop(r, at());
    await opened();
    const c = await r.command(), w = await r.withdrawal(c);
    const [one, two] = [await send(await r.delivery(c)), await identify(w).then(x => x.number)];
    await shows({ [one]: { status: 'accepted' } });
    await send(await r.delivery(w));
    await shows({ [one]: { status: 'withdrawn' }, [two]: { status: 'accepted' } });
    const a = await r.answer();
    await send(await r.delivery(a));
    const [again, late] = [await send(await r.delivery(await r.withdrawal(c))), await send(await r.delivery(await r.withdrawal(a)))];
    await shows({ [again]: { status: 'refused', reason: 'already-withdrawn' }, [late]: { status: 'refused', reason: 'answer-stands' } });

    const begun = await r.command();
    const number = await send(await r.delivery(begun));
    await shows({ [number]: { status: 'accepted' } });
    await running.stop();
    r.verifier.close();
    const s = new State({ dir: r.dir, now: () => r.now });
    s.decide((await identify(begun)).digest, { status: 'handed' }); // the executor is koine/0.4/A02/T01's
    s.close();
    r.start();
    // While nobody fetches: an answer, then two withdrawals, which are given first (OD-D702).
    const b = await r.answer({ decision: 'OD-D997' }, { at: '2027-01-15T08:30:13Z' });
    const answer = await send(await r.delivery(b));
    await send(await r.delivery(await r.withdrawal(b)));
    const tooLate = await send(await r.delivery(await r.withdrawal(begun)));
    loop(r, at());
    await shows({ [number]: { status: 'handed' }, [tooLate]: { status: 'refused', reason: 'already-started' }, [answer]: { status: 'refused', reason: 'withdrawn' } });
    expect(r.lines('audit').filter(l => l.status === 'refused').map(l => l.reason)).toEqual(['already-withdrawn', 'answer-stands', 'already-started', 'withdrawn']);
  });

  it('cases 29 and 33: the server gone and back, and the verifier stopped before it said its results: each command is there, with one result', { timeout: 60_000 }, async () => {
    const r = new Rig();
    const running = loop(r, at());
    await opened();
    const [first, second] = [await r.delivery(await r.command()), await r.delivery(await r.command())];
    const a = await send(first);
    await shows({ [a]: { status: 'accepted' } });
    await stopProcess(server.child);
    await vi.waitFor(() => expect(running.pauses.length).toBeGreaterThan(1), LIMIT);
    await start(server);
    await opened(); // which only the verifier's next request makes it
    // The verifier judges and is stopped before the site is told.
    await running.stop();
    expect(await r.receive(second)).toMatchObject({ status: 'accepted' });
    const b = await send(second);
    r.start();
    loop(r, at());
    await shows({ [a]: { status: 'accepted' }, [b]: { status: 'accepted' } });
    expect(r.ledger.written).toHaveLength(2);
  });

  it('case 35: a volume that is lost: what the Mac holds is still listed, and a page that sends again is told', async () => {
    const r = new Rig();
    const running = loop(r, at());
    await opened();
    const d = await r.delivery(await r.answer()), c = await r.delivery(await r.command());
    const [answer, advance] = [await send(d), await send(c)];
    await shows({ [answer]: { status: 'accepted' }, [advance]: { status: 'accepted' } });
    await running.stop();
    await stopProcess(server.child);
    writeFileSync(path.join(dir, 'data', 'commands.sqlite3'), '');
    await start(server);
    loop(r, at());
    await opened();
    const { digest } = await identify(JSON.parse(c.command) as Command);
    expect((await list()).commands).toEqual([{ number: advance, digest, status: 'accepted' }]);
    expect(await send(d)).toBe(answer);
    await shows({ [answer]: { status: 'accepted', answer: 'koine-20270115T083012Z' } });
    expect(r.ledger.written).toHaveLength(2);
  });

  it('case 35: a volume that is lost once the site had taken them: the page says that it does not know whether they arrived, until the Mac has said what became of them', async () => {
    const r = new Rig(), storage = stored();
    const running = loop(r, at());
    await opened();
    const page = pageOn(r, () => server, storage), said = watch(r, page);
    const [a, v] = [await signedOf(r, await r.answer({ decision: 'OD-D995' })), await signedOf(r, await r.command())];
    for (const x of [a, v]) await page.send(x);
    await vi.waitFor(() => expect(said.accepted()).toEqual(new Set([a.digest, v.digest])), LIMIT);
    await running.stop();
    await stopProcess(server.child);
    writeFileSync(path.join(dir, 'data', 'commands.sqlite3'), '');
    await start(server);
    const again = pageOn(r, () => server, storage), saidAgain = watch(r, again);
    for (const p of [page, again]) {
      await p.refresh();
      expect(p.get()).toMatchObject({ list: { open: false, why: 'unknown' }, kept: [{ digest: v.digest, sending: 'lost' }, { digest: a.digest, sending: 'lost' }] });
    }
    r.now += 6 * 60_000;
    await again.refresh();
    expect(again.get().kept).toMatchObject([{ sending: 'late' }, { sending: 'lost' }]);
    loop(r, at());
    for (const p of [page, again]) await refreshed(p, () => expect(p.get().kept).toEqual([]));
    expect([said.untrue(), saidAgain.untrue()]).toEqual([[], []]);
    expect(saidAgain.heard).toEqual(new Set(['不知道送到没有', '签名已经过期，不再发']));
    expect(r.ledger.written).toHaveLength(2);
  });

  it('100 newer results have taken the place of what the page has not read yet: it asks again for the answer, and of the advance says that it may have arrived', { timeout: 60_000 }, async () => {
    const r = new Rig(), storage = stored();
    const running = loop(r, at());
    await opened();
    const [a, v] = [await signedOf(r, await r.answer({ decision: 'OD-D994' })), await signedOf(r, await r.command())];
    const closed = pageOn(r, () => server, storage);
    for (const x of [a, v]) await closed.send(x);
    await shows({ [a.number]: { status: 'accepted' }, [v.number]: { status: 'accepted' } });
    await running.stop();
    r.verifier.close();
    const s = new State({ dir: r.dir, now: () => r.now });
    s.decide(v.digest, { status: 'handed' }); // so the Mac no longer holds it
    s.close();
    r.start();
    r.now += 3_600_000;
    loop(r, at());
    for (let i = 0; i < 100; i++) await send(await r.delivery(await r.answer({ decision: `OD-D${100 + i}` }, { at: new Date(r.now - (200 - i) * 1000).toISOString().replace(/\.\d+Z/, 'Z') })));
    await vi.waitFor(async () => expect((await list()).commands.filter(c => !c.status || c.digest === a.digest || c.digest === v.digest)).toEqual([]), { timeout: 40_000, interval: 50 });
    const page = pageOn(r, () => server, storage), said = watch(r, page);
    await refreshed(page, () => expect(page.get().kept).toMatchObject([{ digest: v.digest, sending: 'late' }]));
    expect(rowSaid(page.get().list!.commands.find(c => c.digest === a.digest)!).word).toMatch(/^已进台账/);
    expect(said.untrue()).toEqual([]);
    expect(r.ledger.written.filter(e => e.digest === a.digest)).toHaveLength(1);
    page.drop(v.digest);
    expect(storage.names()).toEqual(['atlas:command-keys']);
  });

  it('while the verifier is stopped the page is told why, and nothing is taken', async () => {
    const r = new Rig();
    loop(r, at());
    await opened();
    r.now -= 3_600_000;
    await send(await r.delivery(await r.command()));
    await vi.waitFor(async () => expect(await list()).toMatchObject({ open: false, why: 'halted', halt: 'clock' }), LIMIT);
    expect((await page('POST', await r.delivery(await r.command()))).status).toBe(503);
  });

  it('OD-D702: while the verifier is stopped an answer that waits is taken back, and the verifier, right again, gets the withdrawal first', async () => {
    const r = new Rig();
    const before = loop(r, at());
    await opened();
    await before.stop();
    const a = await r.answer({ decision: 'OD-D996' });
    const answer = await send(await r.delivery(a));
    r.now -= 3_600_000;
    const stopped = loop(r, at());
    const halted = () => vi.waitFor(async () => expect(await list()).toMatchObject({ open: false, why: 'halted', halt: 'clock', withdraw: true, keys: [r.passkey.id] }), LIMIT);
    await halted();
    // Nor is a server that starts anew meanwhile in the way: it is told which passkeys count.
    await stopProcess(server.child);
    await start(server);
    await halted();
    expect((await page('POST', await r.delivery(await r.command()))).status).toBe(503);
    const back = await send(await r.delivery(await r.withdrawal(a)));
    await stopped.stop();
    r.now += 4_200_000; // right again, and ten minutes on: a withdrawal has no oldest age (OD-D703)
    loop(r, at());
    await shows({ [back]: { status: 'accepted' }, [answer]: { status: 'refused', reason: 'withdrawn' } });
    expect(r.lines('audit').map(l => l.number).filter(n => n === back || n === answer)).toEqual([back, answer]);
  });
});

/** The atlas server on a disk that takes so many seconds for each commit of the queue, during which nothing else is done with it. */
const SLOW = `
import functools, sqlite3, sys, time
from atlas_server import __main__, commands
seconds, commands.PATIENCE = float(sys.argv[1]), float(sys.argv[2])
class Slow(sqlite3.Connection):
    def execute(self, sql, *given):
        if sql == "BEGIN IMMEDIATE":
            self.before = self.total_changes
        if sql == "COMMIT" and self.total_changes > self.before:
            time.sleep(seconds)
        return super().execute(sql, *given)
sqlite3.connect = functools.partial(sqlite3.connect, factory=Slow)
sys.exit(__main__.main(sys.argv[3:]))
`;

describe('with the atlas server on a slow disk, and the page', () => {
  it('five answers signed in a row: each is in the ledger, or taken back; and whatever the page says is so by the verifier\'s audit log and by the ledger', { timeout: 60_000 }, async () => {
    const server = await startLedgerServer({ dir: tempDir(), spec: SPEC, quiet: true, commands: true, python: ['-c', SLOW, '0.4', '0.6'] });
    ends.push(() => stopProcess(server.child));
    const at = { server: server.upload, token: server.commands!.token };
    // The ledger agent: its first event is stored and the answer lost, and it does not reach the ledger until the page has shown a
    // command that waits for it.
    const ledger = httpServer(server.upload, server.ledgerToken);
    let cut: 'not yet' | 'away' | 'back' = 'not yet';
    const agent = await new AgentRig({
      ...ledger,
      after: seq => (cut === 'away' ? Promise.reject(new Unreachable('away')) : ledger.after(seq)),
      post: async events => {
        const answer = await ledger.post(events);
        if (cut !== 'not yet' || events[0].source !== 'signed') return answer;
        cut = 'away';
        throw new Unreachable('no answer', true);
      },
    }).start();
    ends.push(() => agent.close());
    const r = new Rig();
    r.real = agent.ledger();
    r.start();
    const before = loop(r, at);

    // The page gives up after 1 second, and after 0.2 on the second command, whose storing takes longer. Of what the site did not
    // take the owner takes one back.
    let posts = 0, taken: string | undefined, back: Signed;
    const page = pageOn(r, () => server, stored(), method => (method === 'POST' && ++posts === 2 ? 200 : 1000));
    const said = watch(r, page, () => new Set(agent.signed().map(e => e.payload.digest as string))), accepted = said.accepted;
    page.subscribe(() => {
      if (page.get().list?.commands.some(c => c.status === 'waiting')) cut = 'back';
      const k = page.get().kept.find(x => x.sending && x.sending !== 'lost' && RESENT.has(x.sending));
      if (!k || taken) return;
      taken = k.digest;
      void r.withdrawal(JSON.parse(k.command) as Command).then(w => signedOf(r, w)).then(w => page.send((back = w)));
    });

    const sign = async (i: number) => signedOf(r, await r.answer(await agent.asks({ decision: `OD-D${980 + i}` }), { at: `2027-01-15T08:30:1${i}Z` }));
    r.now += 10_000;
    const five = [await sign(0), await sign(1), await sign(2), await sign(3), await sign(4)];
    await refreshed(page, () => expect(page.get().list).toMatchObject({ open: true }));
    await Promise.all(five.slice(0, 3).map(s => page.send(s)));
    await refreshed(page, () => expect(accepted().size).toBeGreaterThan(0));

    // The Mac's clock is set back, and the verifier stops: the last two are not taken, and one of them is taken back.
    await before.stop();
    r.now -= 3_600_000;
    const stopped = loop(r, at);
    await refreshed(page, () => expect(page.get().list).toMatchObject({ open: false, why: 'halted' }));
    await Promise.all(five.slice(3).map(s => page.send(s)));
    expect(five.slice(3).map(s => s.digest)).toContain(taken);
    await stopped.stop();
    r.now += 3_600_000;
    loop(r, at);

    const rest = five.filter(s => s.digest !== taken);
    await refreshed(page, () => {
      const rows = new Map(page.get().list!.commands.map(c => [c.digest, c]));
      expect(rest.map(s => rows.get(s.digest)?.status)).toEqual(rest.map(() => 'accepted'));
      expect(page.get().kept).toMatchObject([{ digest: taken, sending: 'stopped' }]);
    });
    expect(said.untrue()).toEqual([]);
    expect([...said.heard]).toEqual(expect.arrayContaining(['正在发送', '不知道送到没有', '站点这一次没有收：现在不收', '你签了撤销，这一页不再发它']));
    const count = [...rest, back!].map(s => s.digest).sort();
    const { events } = await ledger.after(0);
    expect([[...accepted()].sort(), events.filter(e => e.source === 'signed').map(e => e.payload.digest).sort()]).toEqual([count, count]);
    // And the other way round: the page says of each of the owner's events that it is in the ledger.
    const words = new Map(page.get().list!.commands.map(c => [c.number, rowSaid(c).word]));
    for (const e of events.filter(x => x.source === 'signed')) expect(words.get(e.id as string)).toMatch(e.type === 'decision.answer' ? /^已进台账/ : /^撤销已记下/);
    expect(cut).toBe('back');
  });

  it('case 33: a server takes over while the one before it is still storing an answer: the page that asks the new one does not say that it was not delivered', { timeout: 60_000 }, async () => {
    const both = { dir: tempDir(), spec: SPEC, quiet: true, commands: true, python: ['-c', SLOW, '2', '20'] };
    const old = await startLedgerServer(both);
    ends.push(() => stopProcess(old.child));
    const r = new Rig();
    const running = loop(r, { server: old.upload, token: old.commands!.token });
    let site = old;
    const page = pageOn(r, () => site, stored(), method => (method === 'POST' ? 500 : 15_000)), said = watch(r, page);
    await refreshed(page, () => expect(page.get().list).toMatchObject({ open: true }));
    const next = await startLedgerServer(both);
    ends.push(() => stopProcess(next.child));

    const a = await signedOf(r, await r.answer({ decision: 'OD-D991' }));
    const sending = page.send(a);
    site = next;
    await page.refresh();
    expect(page.get()).toMatchObject({ list: { open: false, why: 'unknown', commands: [] }, kept: [{ sending: 'sending' }] });
    await sending;
    await page.refresh();
    expect(page.get()).toMatchObject({ list: { commands: [] }, kept: [{ sending: 'lost' }] });
    page.drop(a.digest);
    expect(page.get().kept).toHaveLength(1);

    await vi.waitFor(() => expect(said.accepted()).toEqual(new Set([a.digest])), { timeout: 30_000 });
    await running.stop();
    loop(r, { server: next.upload, token: next.commands!.token });
    await refreshed(page, () => expect(page.get().kept).toEqual([]));
    expect(page.get().list!.commands).toMatchObject([{ digest: a.digest, status: 'accepted' }]);
    expect([said.untrue(), r.ledger.written.length]).toEqual([[], 1]);
  });
});

describe('with a server that is not trusted', () => {
  type Answer = (body: Record<string, any>, res: ServerResponse) => void;

  /** A server that gives `answers` in turn, and then holds what comes, if it is asked to. */
  async function server(...answers: Answer[]) {
    const bodies: Record<string, any>[] = [], tokens: (string | undefined)[] = [], untold: unknown[] = [], held: ServerResponse[] = [];
    const s = createServer((req: IncomingMessage, res) => {
      let text = '';
      req.setEncoding('utf8').on('data', (x: string) => (text += x)).on('end', () => {
        const body = JSON.parse(text) as Record<string, unknown>;
        bodies.push(body);
        tokens.push(req.headers.authorization);
        untold.push(req.headers['atlas-untold']);
        expect([req.method, req.url]).toEqual(['POST', '/api/commands/next']);
        const answer = answers.shift();
        if (answer) answer(body, res);
        else if (body.wait === 0) gives()(body, res);
        else held.push(res);
      });
    });
    await new Promise<void>(resolve => s.listen(0, '127.0.0.1', () => resolve()));
    ends.push(() => {
      s.closeAllConnections();
      s.close();
    });
    return { bodies, tokens, untold, held, at: { server: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, token: 't'.repeat(40) } };
  }
  const gives = (...commands: unknown[]): Answer => (_, res) => void res.end(JSON.stringify({ commands }));
  const says = (status: number): Answer => (_, res) => void res.writeHead(status).end('{}');
  const asked = (s: { bodies: unknown[] }, n: number) => vi.waitFor(() => expect(s.bodies.length).toBeGreaterThanOrEqual(n), LIMIT);

  it('case 28: it says what it holds, is held for 25 seconds, and asks again as soon as it is answered', async () => {
    let t = 0;
    const r = new Rig();
    const nothing: Answer = (_, res) => {
      t += 25_000;
      gives()({}, res);
    };
    const s = await server(nothing, nothing);
    const { pauses } = loop(r, s.at, { clock: () => t });
    await asked(s, 3);
    expect(s.bodies).toEqual(Array(3).fill({ keys: [r.passkey.id], halt: null, results: [], held: [], wait: 25 }));
    expect(s.tokens[0]).toBe(`Bearer ${'t'.repeat(40)}`);
    expect(s.untold).toEqual([undefined, undefined, undefined]); // it never had a launcher
    expect(pauses).toEqual([]);
  });

  it('case 29: whatever goes wrong, it says its results again, ever later up to 30 seconds, until they are taken', async () => {
    const r = new Rig();
    const d = await r.delivery(await r.command());
    const bad: Answer[] = [
      says(401), says(503), (_, res) => void res.destroy(), (_, res) => void res.writeHead(302, { location: '/elsewhere' }).end(), (_, res) => void res.end('<!doctype html>'),
      (_, res) => void res.end('{"commands":{}}'), gives({ command: 5 }), gives({ command: 'x', number: 'cmd' }), (_, res) => void res.end(`"${'x'.repeat((4 << 20) + 1)}"`), gives(),
    ];
    const s = await server(gives(d), ...bad, gives(), gives());
    const { pauses, log } = loop(r, s.at);
    await asked(s, bad.length + 2);
    const report = { digest: (await identify(JSON.parse(d.command) as Command)).digest, number: expect.stringMatching(/^cmd-/), status: 'accepted' };
    for (const body of s.bodies.slice(1, bad.length + 1)) expect(body.results).toEqual([report]);
    expect(pauses.slice(0, bad.length)).toEqual([1000, 2000, 4000, 8000, 16_000, 30_000, 30_000, 30_000, 30_000, 30_000]);
    expect(log.slice(0, 3)).toEqual(['no commands from the site: it answers 401', 'no commands from the site: it answers 503', expect.stringContaining('no commands from the site')]);
    // The last of them, empty and at once, was an answer: the result is taken, and only the pace is held.
    expect(s.bodies[bad.length + 1]).toMatchObject({ results: [], held: [report] });
    expect(r.lines('nonces').filter(l => l.delivered)).toHaveLength(1);
    expect(r.lines('audit').filter(l => l.what === 'arrival')).toHaveLength(1);
  });

  it('says a refusal made before the signature once, and one of a command that came again', async () => {
    const r = new Rig();
    const d = await r.delivery(await r.command());
    const s = await server(gives(d, { ...d, assertion: undefined, command: 'x' }), gives(d), gives({ ...d, assertion: { ...(d.assertion as object), signature: 'AAAA' } }));
    loop(r, s.at);
    await asked(s, 4);
    expect(s.bodies[1].results).toMatchObject([{ status: 'accepted' }, { status: 'refused', reason: 'malformed' }]);
    expect(s.bodies[1].results[1]).not.toHaveProperty('number');
    // What was done stands, whatever is made of the command later.
    for (const i of [2, 3]) expect(s.bodies[i].results).toEqual([s.bodies[1].results[0]]);
  });

  it('judges what is no new command of the owner\'s at a limited rate, and the owner\'s as they come', async () => {
    let t = 0;
    const r = new Rig();
    const stranger = new Passkey();
    const junk = async () => {
      const c = await r.command();
      return { ...(await r.delivery(c)), assertion: await stranger.signsCommand(c) };
    };
    const own = await Promise.all(Array.from({ length: 30 }, async () => r.delivery(await r.command())));
    const all = await Promise.all(Array.from({ length: 10 }, junk));
    const flood = gives(...all);
    const s = await server(gives(...own), flood, flood, flood, flood, flood);
    const { pauses } = loop(r, s.at, { clock: () => t, pause: async ms => {
      pauses.push(ms);
      t += ms;
    } });
    await asked(s, 7);
    expect(s.bodies[1].results).toHaveLength(30);
    expect(pauses).toEqual([60_000, 60_000, 60_000, 60_000]);
    expect(r.lines('audit').filter(l => l.reason === 'key-unknown')).toHaveLength(20 + 3);
  });

  it('puts the time in the audit once an hour while no command comes, so that a clock set back is seen', async () => {
    let t = 0;
    const r = new Rig();
    const nothing: Answer = (_, res) => {
      t += 25_000;
      r.now += 20 * 60_000;
      gives()({}, res);
    };
    const back: Answer = (_, res) => {
      t += 25_000;
      r.now -= 45 * 60_000;
      gives()({}, res);
    };
    const s = await server(...Array<Answer>(7).fill(nothing), back);
    loop(r, s.at, { clock: () => t });
    await asked(s, 9);
    expect(r.lines('audit').map(l => [l.what, l.at])).toEqual(['08:30:14', '09:30:14', '10:30:14'].map(at => ['time', `2027-01-15T${at}.000Z`]));
    expect(s.bodies.map(b => b.halt)).toEqual([...Array(8).fill(null), 'clock']);
  });

  it('while it is stopped it says why and takes nothing', async () => {
    const r = new Rig();
    const d = await r.delivery(await r.command());
    await r.send(await r.command());
    r.now -= 60_000;
    const damaged: Answer = (_, res) => {
      writeFileSync(path.join(r.dir, 'keys.json'), '{');
      gives(d)({}, res);
    };
    const s = await server(gives(d), damaged);
    const { log } = loop(r, s.at);
    await asked(s, 3);
    // And so does the log, once each.
    expect(log.filter(l => l.startsWith('takes'))).toEqual([expect.stringMatching(/^takes no command \(clock\): ./), expect.stringMatching(/^takes no command \(files-damaged\): ./)]);
    // Its passkeys as long as they can be read: a server that started anew takes a withdrawal only once it knows them.
    expect(s.bodies[1]).toMatchObject({ keys: [r.passkey.id], halt: 'clock', results: [], held: [] });
    expect(s.bodies[2]).toMatchObject({ keys: [], halt: 'files-damaged' });
    expect(r.lines('nonces').filter(l => l.command)).toHaveLength(1);
  });

  /** The form of a report before there was a launcher (deploy/atlas_server/commands.py, parse_report): any other key is a 400. */
  const old = (then: Answer): Answer => (body, res) =>
    (Object.keys(body).sort().join() === 'halt,held,keys,results,wait' && [...body.results, ...body.held].every((x: object) => Object.keys(x).every(k => ['digest', 'number', 'status', 'reason', 'answer'].includes(k))) ? then : says(400))(body, res);

  /** The same when there were no seats, no memory, and no session that is lost or put away. */
  const third = (then: Answer): Answer => (body, res) => {
    const only = (x: object, ...keys: string[]) => Object.keys(x).every(k => keys.includes(k)), { launcher } = body;
    const session = (s: { status: string }) => s.status !== 'lost' && only(s, 'session', 'task', 'account', 'status', 'dialog', 'asked', 'actual', 'otherVersion', 'oldChannel');
    (launcher === undefined || (launcher && only(launcher, 'answers', 'since', 'sessions', 'paused') && launcher.sessions.every(session)) ? then : says(400))(body, res);
  };

  it('koine/0.4/A02/T01, batch 4: a server of batch 3 is told what it knows, and of a launcher that is there never that there is none', async () => {
    let t = 0;
    const c = await new Chain().opened(), a = await c.sign('advance'), nine: Answer = (_, res) => {
      t += 9 * 60_000;
      gives()({}, res);
    };
    const { sessions } = c.mac.launcher.roster, [{ run: _, ...own }] = sessions;
    sessions.push({ ...own, id: '0a1b2c3d-0000-4000-8000-000000000000', task: 'koine/0.4/A02/T02' }, { ...own, id: '0a1b2c3e-0000-4000-8000-000000000000', task: 'koine/0.4/A02/T03', archived: '2027-01-15T08:30:00Z' });
    await c.wait(3);
    const s = await server(third(gives()), third(gives()), third(nine), third(nine), nine), { log } = loop(c.v, s.at, { clock: () => t });
    await asked(s, 6);
    const [all, whole, less, still, again] = s.bodies.map(b => b.launcher);
    expect(all).toEqual({ ...whole, talk: [], notices: { list: [], missed: [] } });
    expect(whole).toMatchObject({ seats: { total: [2, 6] }, memory: { swap: null, programs: [] }, sessions: [{ status: 'busy' }, { status: 'lost' }, { status: 'lost', archived: '2027-01-15T08:30:00Z' }] });
    const { seats: _s, memory: _m, ...rest } = whole;
    expect(less).toEqual({ ...rest, sessions: whole.sessions.map(({ archived: _, ...x }: Record<string, unknown>) => ({ ...x, status: x.status === 'lost' ? 'stopped' : x.status })) });
    expect([still, again]).toEqual([less, all]);
    // How far its command is, it is told all the while.
    expect(s.bodies[2].results.find((r: Report) => r.digest === a.digest)).toMatchObject({ stage: { at: expect.any(String) } });
    expect(s.untold.slice(0, 5)).toEqual(Array(5).fill(undefined));
    expect(log.filter(l => /site/.test(l))).toEqual(['the site does not know all of the launcher\'s part of a report: it is told what one before it knew']);
  });

  it('koine/0.4/A02/T02, case 10: a server that knows no answers is told the rest, and has them once it knows them; the launcher is told only then', async () => {
    let t = 0;
    const c = await new Chain().opened(), m = await c.sign('message'), { talk } = c.mac.launcher;
    await c.wait(2);
    c.mac.world.last.reply('样例');
    await c.wait(1);
    // How many it was told of, and how many the launcher has still.
    const told: [number | undefined, number][] = [], notes = (then: Answer): Answer => (body, res) => {
      told.push([body.launcher.talk?.length, talk.replies.length]);
      then(body, res);
    };
    const second = (then: Answer) => notes((body, res) => (body.launcher.talk ? says(400) : then)(body, res)), nine: Answer = (_, res) => {
      t += 9 * 60_000;
      gives()({}, res);
    };
    const s = await server(second(gives()), second(nine), second(nine), notes(says(500)), gives()), { log } = loop(c.v, s.at, { clock: () => t });
    await asked(s, 4);
    expect([told, s.bodies[3].launcher.talk]).toEqual([[[1, 1], [undefined, 1], [undefined, 1], [1, 1]], [{ number: m.number, text: '样例' }]]);
    expect(Object.keys(s.bodies[1].launcher)).toContain('seats');
    await vi.waitFor(() => expect([s.bodies.at(-1)!.launcher.talk, talk.replies]).toEqual([[], []]), LIMIT);
    expect(log.join('\n')).not.toContain('样例');
  });

  it('koine/0.4/A02/T02: with all that the sessions may have said at its longest a stop gets there with the next request, and so does all of it, by and by; also where the site finds a report too long', async () => {
    const MOST = 256 << 10, long = (n: number) => '\u{1F600}'.repeat(n), T = `${'a'.repeat(32)}/123.456/A01/T01`, W = 'w'.repeat(32), AT = '2027-01-15T08:30:12Z', n8 = (i: number) => String(i).padStart(8, '0');
    const other = { type: W, subject: long(80), code: W, reason: long(200) }, entry = { ledger: { is: 'refused', code: W, reason: long(200) }, rejected: Array(5).fill(other) }, party = { task: T, account: 9, session: '0a1b2c3d' };
    const talk = Array.from({ length: 5 }, (_, i) => ({ number: `cmd-20270115T083012Z-${n8(i)}`, text: long(4000) }));
    const list = Array.from({ length: 5 }, (_, i) => ({ number: `notice-20270115T083012Z-${n8(i)}`, rev: 1, at: AT, from: party, to: party, state: 'left', why: W, since: AT, kind: W, about: `${T} D99`, ...entry, ack: { at: AT, ...entry }, text: long(2000) }));
    const unwritten = Array(5).fill({ batch: 1e7, phase: W, round: 1e7, edge: 'back', is: 'refused', code: W }), refused = Array(5).fill({ type: W, code: W, task: T });
    for (const most of [MOST, 100 << 10]) {
      const c = await new Chain().opened(), real = c.v.launcher!, { command } = await c.command('stop'), d = await c.v.delivery(command), { digest } = await identify(command), had = new Set<string>();
      c.v.launcher = { do: r => real.do(r), sync: async r => {
        for (const n of [...(r.talk ?? []), ...(r.notices ?? []).map(([n]) => n)]) had.add(n);
        const { talk: _, notices: __, ...a } = await real.sync(r), others = Array.from({ length: 49 }, (_, i) => ({ ...a.sessions[0], session: n8(i), task: T, unwritten, refused }));
        return { ...a, sessions: [...a.sessions, ...others], talk: talk.filter(x => !had.has(x.number)), notices: { list: list.filter(x => !had.has(x.number)), missed: [] } } as Awaited<ReturnType<typeof real.sync>>;
      } };
      c.restart('verifier');
      await c.wait(1);
      const given: string[] = [], sizes: number[] = [], answer: Answer = (body, res) => {
        sizes.push(Buffer.byteLength(JSON.stringify(body)));
        if (sizes.at(-1)! > most) return says(413)(body, res);
        given.push(...(body.launcher?.talk ?? []).map((x: { number: string }) => x.number), ...(body.launcher?.notices?.list ?? []).map((x: { number: string }) => x.number));
        gives(...(sizes.filter(s => s <= most).length === 1 ? [d] : []))(body, res);
      };
      const s = await server(...Array(12).fill(answer));
      loop(c.v, s.at);
      const has = (b: Record<string, any>) => b.results.some((r: { digest: string }) => r.digest === digest);
      await vi.waitFor(() => expect(s.bodies.some(has)).toBe(true), LIMIT);
      // No request came before the one that got it, but the one that was too long.
      expect([s.bodies.findIndex(has), sizes.filter(n => n > most).length]).toEqual(most === MOST ? [1, 0] : [2, 1]);
      if (most < MOST) continue;
      await vi.waitFor(() => expect(new Set(given).size).toBe(10), LIMIT);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(MOST);
    }
  });

  it('koine/0.4/A02/T02, cases 51 and 57: what a session reported and the ledger does not have the site hears at once, and that it is there by now; a server that does not know it gets the rest, and a stop', async () => {
    let t = 0;
    const draft = { id: 'a', type: 'batch.phase', subject: TASK, payload: { batch: 1, phase: 'implementing' } }, waits = [{ batch: 1, phase: 'implementing', is: 'queued' }], nine: Answer = (_, res) => {
      t += 9 * 60_000;
      gives()({}, res);
    };
    const second = (then: Answer): Answer => (body, res) => (body.launcher.sessions.some((s: object) => 'unwritten' in s) ? says(400) : then)(body, res);
    const c = await new Chain().opened(), claude = c.mac.world.last, { command } = await c.command('stop'), { digest } = await identify(command);
    claude.reported(draft, { is: 'queued' });
    await c.wait(1);
    const s = await server(second(gives()), second(nine), second(nine)), { log, stop } = loop(c.v, s.at, { clock: () => t }), told = (x = s) => x.bodies.map(b => b.launcher.sessions[0].unwritten);
    await asked(s, 4);
    expect(told().slice(0, 4)).toEqual([waits, undefined, undefined, waits]);
    claude.reported(draft, { is: 'stored', seq: 5 });
    c.mac.wait(1);
    await vi.waitFor(() => expect(told().at(-1)).toBeUndefined(), LIMIT); // and it stays so
    expect(log.filter(l => /site/.test(l))).toEqual(['the site does not know all of the launcher\'s part of a report: it is told what one before it knew']);
    await stop();

    claude.reported({ ...draft, id: 'b' }, { is: 'queued' });
    await c.wait(1);
    const old = await server(second(gives()), second(gives(await c.v.delivery(command))), ...Array(20).fill(second(gives())));
    loop(c.v, old.at, { clock: () => t });
    await vi.waitFor(() => {
      c.mac.wait(1);
      // Some report has it: once the site took it no later one does.
      expect([c.mac.launcher.roster.sessions[0].run, old.bodies.some(b => b.results.some((r: Report) => r.digest === digest && r.stage?.at === 'done'))]).toEqual([undefined, true]);
    }, LIMIT);
    expect(told(old).slice(0, 2)).toEqual([waits, undefined]);
  });

  it('koine/0.4/A02/T04, case 47: a server from before the Antigravity App is told all but that, what the sessions say too; one from before those without them; and one that finds it too long is not told less of the App first', async () => {
    const app = await FakeApp.start();
    ends.push(() => app.close());
    const KEYS = ['antigravity', 'talk', 'notices', 'seats'], all = [true, true, true, true], keys = (s: { bodies: Record<string, any>[] }) => s.bodies.map(b => KEYS.map(k => k in (b.launcher ?? {})));
    const without = (...no: string[]) => (then: Answer): Answer => (body, res) => (no.some(k => k in body.launcher) ? says(400) : then)(body, res);
    const c = await new Chain({ app }).opened(), { command } = await c.command('stop', { target: { session: c.mac.world.last.name } }), d = await c.v.delivery(command), { digest } = await identify(command);
    let t = 0;
    const after = (ms: number): Answer => (_, res) => {
      t += ms;
      gives()({}, res);
    };
    const one = without('antigravity'), soon = after(2000), s = await server(one(soon), one(gives(d)), one(after(10 * 60_000)), ...Array(20).fill(one(soon))), a = loop(c.v, s.at, { clock: () => t });
    await asked(s, 5);
    expect(keys(s).slice(0, 5)).toEqual([all, [false, true, true, true], [false, true, true, true], all, [false, true, true, true]]);
    expect(s.bodies.slice(1).some(b => b.results.some((r: Report) => r.digest === digest))).toBe(true);
    expect(a.log.filter(l => /site/.test(l))[0]).toBe('the site does not know all of the launcher\'s part of a report: it is told what one before it knew');
    await a.stop();

    const two = without('antigravity', 'talk', 'notices'), old = await server(...Array(4).fill(two(soon))), b = loop(c.v, old.at, { clock: () => t });
    await asked(old, 4);
    expect(keys(old).slice(0, 4)).toEqual([all, [false, true, true, true], [false, false, false, true], [false, false, false, true]]);
    expect(b.log.filter(l => /site/.test(l))).toEqual(['the site does not know all of the launcher\'s part of a report: it is told what one before it knew']);
    await b.stop();

    const long = await server(says(413), soon);
    loop(c.v, long.at, { clock: () => t });
    await asked(long, 2);
    expect(keys(long).slice(0, 2)).toEqual([all, [false, false, false, true]]);
  });

  it('koine/0.4/A02/T04, batch 3, case 47: a server from before a session in the App said when it was put away is told all but that; older ones then less and less, as ever; and where none was put away, nothing is asked twice', async () => {
    const app = await FakeApp.start();
    ends.push(() => app.close());
    const c = await new Chain({ app }).opened(), real = c.v.launcher!, { app: { antigravity }, leads: { leads } } = JSON.parse(readFileSync(new URL('../../tests/fixtures/launcher/reports.json', import.meta.url), 'utf8'));
    let sessions: { archived?: string }[] = antigravity.sessions;
    c.v.launcher = { do: r => real.do(r), sync: async r => ({ ...(await real.sync(r)), ...(r.leads && { leads }), ...(r.antigravity && { antigravity: { ...antigravity, sessions } }) }) };
    c.restart('verifier');
    await c.wait(11);
    let t = 0;
    const after = (ms: number): Answer => (_, res) => {
      t += ms;
      gives()({}, res);
    }, soon = after(2000);
    const KEYS = ['leads', 'antigravity', 'talk', 'seats'], told = (s: { bodies: Record<string, any>[] }, n: number) => s.bodies.slice(0, n).map(({ launcher: l }) => [...(l.antigravity?.sessions.some((x: object) => 'archived' in x) ? ['archived'] : []), ...KEYS.filter(k => k in l)]);
    const knows = (...no: string[]) => (then: Answer): Answer => (body, res) => (no.some(k => k in body.launcher || body.launcher.antigravity?.sessions.some((s: object) => k in s)) ? says(400) : then)(body, res);
    const all = ['archived', ...KEYS], one = knows('archived'), s = await server(one(soon), one(after(10 * 60_000)), ...Array(20).fill(one(soon))), a = loop(c.v, s.at, { clock: () => t });
    await asked(s, 4);
    expect(told(s, 4)).toEqual([all, KEYS, all, KEYS]);
    // That alone is left out: the session is told of all the same, and is not said to be another one.
    expect(s.bodies[1].launcher).toEqual({ ...s.bodies[0].launcher, antigravity: { ...antigravity, sessions: antigravity.sessions.map(({ archived: _, ...x }: Record<string, unknown>) => x) } });
    expect(a.log.filter(l => /site/.test(l))[0]).toBe('the site does not know all of the launcher\'s part of a report: it is told what one before it knew');
    await a.stop();

    for (const [no, then] of [[['leads'], [KEYS.slice(1)]], [['leads', 'antigravity'], [KEYS.slice(1), KEYS.slice(2)]], [['leads', 'antigravity', 'talk', 'notices'], [KEYS.slice(1), KEYS.slice(2), ['seats']]]]) {
      const older = knows('archived', ...(no as string[])), old = await server(...Array(8).fill(older(soon))), b = loop(c.v, old.at, { clock: () => t });
      await asked(old, then.length + 2);
      expect(told(old, then.length + 2), String(no)).toEqual([all, KEYS, ...then]);
      await b.stop();
    }

    sessions = sessions.filter(x => !x.archived);
    await c.wait(11);
    const none = await server(...Array(4).fill(knows('leads')(soon))), d = loop(c.v, none.at, { clock: () => t });
    await asked(none, 2);
    expect(told(none, 2)).toEqual([KEYS, KEYS.slice(1)]);
    await d.stop();

    sessions = antigravity.sessions;
    await c.wait(11);
    const long = await server(says(413), soon);
    loop(c.v, long.at, { clock: () => t });
    await asked(long, 2);
    expect(told(long, 2)).toEqual([all, ['seats']]);
  });

  it('koine/0.4/A03/T01, design row 62: a server from before the handing over is told all but how full each context is, and which sessions lead a stage; an older one then less and less, as ever; and one that finds it too long is not told less of these first', async () => {
    const app = await FakeApp.start();
    ends.push(() => app.close());
    const c = await new Chain({ app }).opened(), real = c.v.launcher!, { leads } = JSON.parse(readFileSync(new URL('../../tests/fixtures/launcher/reports.json', import.meta.url), 'utf8')).leads;
    c.v.launcher = { do: r => real.do(r), sync: async r => ({ ...(await real.sync(r)), ...(r.leads && { leads }) }) };
    c.mac.world.last.uses(85);
    c.restart('verifier');
    await c.wait(11);
    let t = 0;
    const after = (ms: number): Answer => (_, res) => {
      t += ms;
      gives()({}, res);
    };
    /** What of it each report had. */
    const KEYS = ['leads', 'antigravity', 'talk', 'seats'], told = (s: { bodies: Record<string, any>[] }, n: number) => s.bodies.slice(0, n).map(({ launcher: l }) => [...KEYS.filter(k => k in l), ...(l.sessions[0].context === undefined ? [] : ['context'])]);
    const knows = (...no: string[]) => (then: Answer): Answer => (body, res) => (no.some(k => k in body.launcher || body.launcher.sessions.some((s: object) => k in s)) ? says(400) : then)(body, res), soon = after(2000);
    const all = [...KEYS, 'context'], less = KEYS.slice(1), one = knows('leads', 'context'), s = await server(one(soon), one(after(10 * 60_000)), ...Array(20).fill(one(soon))), a = loop(c.v, s.at, { clock: () => t });
    await asked(s, 4);
    expect(told(s, 4)).toEqual([all, less, all, less]);
    expect([s.bodies[0].launcher.leads, s.bodies[0].launcher.sessions[0].context]).toEqual([leads, 85]);
    const { leads: _, ...rest } = s.bodies[0].launcher;
    expect(s.bodies[1].launcher).toEqual({ ...rest, sessions: rest.sessions.map(({ context: _, ...x }: Record<string, unknown>) => x) });
    expect(a.log.filter(l => /site/.test(l))[0]).toBe('the site does not know all of the launcher\'s part of a report: it is told what one before it knew');
    await a.stop();

    // With one of the two, and where the App is not had: that alone is left out, and the answers stay.
    for (const has of ['context', 'leads']) {
      const plain = await new Chain().opened(), real = plain.v.launcher!;
      if (has === 'leads') plain.v.launcher = { do: r => real.do(r), sync: async r => ({ ...(await real.sync(r)), ...(r.leads && { leads }) }) };
      else plain.mac.world.last.uses(85);
      plain.restart('verifier');
      await plain.wait(11);
      const bare = await server(...Array(4).fill(knows('context', 'leads')(soon))), d = loop(plain.v, bare.at, { clock: () => t });
      await asked(bare, 2);
      expect(told(bare, 2), has).toEqual([has === 'leads' ? ['leads', 'talk', 'seats'] : ['talk', 'seats', 'context'], ['talk', 'seats']]);
      await d.stop();
    }

    const older = knows('leads', 'context', 'antigravity', 'talk', 'notices'), old = await server(...Array(6).fill(older(soon))), b = loop(c.v, old.at, { clock: () => t });
    await asked(old, 5);
    expect(told(old, 5)).toEqual([all, less, less.slice(1), ['seats'], ['seats']]);
    await b.stop();

    const long = await server(says(413), soon);
    loop(c.v, long.at, { clock: () => t });
    await asked(long, 2);
    expect(told(long, 2)).toEqual([all, ['seats']]);
  });

  it('koine/0.4/A02/T02: a notice is told to the site until that has taken it, and again when it has changed', async () => {
    const c = await new Chain().opened(), claude = c.mac.world.last, { notices } = c.mac.launcher;
    claude.notify('kalyx/0.3/F06/T01', '样例');
    await c.wait(1);
    const has = () => notices.report(5).list.length, listed = (s: Awaited<ReturnType<typeof server>>) => s.bodies.map(b => b.launcher.notices.list.map((n: { state: string }) => n.state));
    const s = await server(says(500), says(503), gives()), { log } = loop(c.v, s.at);
    await vi.waitFor(() => expect(has()).toBe(0), LIMIT);
    expect(listed(s).slice(0, 3)).toEqual([['left'], ['left'], ['left']]);
    await vi.waitFor(() => expect(listed(s).at(-1)).toEqual([]), LIMIT);
    expect(log.join('\n')).not.toContain('样例');
  });

  it('koine/0.4/A02/T01, batch 4: that there is no launcher any more is said as such, and where that is refused, that something is left out', async () => {
    const c = await new Chain().opened();
    c.v.launcher = undefined;
    c.restart('verifier');
    const s = await server(third(gives()), third(says(500)), third(gives()));
    loop(c.v, s.at);
    await asked(s, 2);
    expect(s.bodies.slice(0, 2).map(b => b.launcher)).toEqual([null, undefined]);
    expect(s.untold.slice(0, 2)).toEqual([undefined, 'launcher']);
  });

  it('koine/0.4/A02/T01 case 39: a server that refuses the launcher\'s part is told the rest at once and gives its commands as ever, and one that knows it is told all, also after a start', async () => {
    let t = 0;
    const c = await new Chain().opened(), r = c.v, held: Answer = (_, res) => {
      t += 25_000;
      gives()({}, res);
    };
    const [first, second] = [await c.command('advance'), await c.command('advance')];
    const d = async (x: typeof first) => ({ ...(await r.delivery(x.command)), brief: x.brief });
    const s = await server(old(gives()), old(gives()), old(gives()), old(gives(await d(first))), old(held), old(gives(await d(second))), old(held));
    const { pauses, log, stop } = loop(r, s.at, { clock: () => t });
    await asked(s, 8);
    for (const body of s.bodies.splice(0, 3)) expect(Object.keys(body)).toContain('launcher');
    const digests = await Promise.all([first, second].map(async x => (await identify(x.command)).digest)), of = (body: Record<string, any>) => digests.flatMap(x => body.results.filter((y: Report) => y.digest === x));
    for (const body of s.bodies.slice(0, 4)) expect(Object.keys(body)).not.toContain('launcher');
    // A server that has just started has heard nothing else of it.
    expect(s.untold.slice(0, 7)).toEqual([undefined, undefined, undefined, ...Array(4).fill('launcher')]);
    expect(of(s.bodies[1])).toEqual([{ digest: digests[0], number: expect.any(String), status: 'accepted' }]);
    expect(of(s.bodies[3])).toEqual([{ digest: digests[0], number: expect.any(String), status: 'accepted' }, { digest: digests[1], number: expect.any(String), status: 'refused', reason: 'in-hand' }]);
    expect(log.filter(l => /launcher/.test(l))).toEqual(['the site does not know all of the launcher\'s part of a report: it is told what one before it knew', 'the site does not know the launcher yet: it is told what it knows']);
    expect(log.some(l => /no commands/.test(l))).toBe(false);
    expect(pauses.every(ms => ms === 2000 || ms === 5000)).toBe(true); // those of the rounds of carrying out alone
    await stop();
    // The image is changed, and the verifier starts anew.
    c.restart('verifier');
    const next = await server(held, held);
    loop(r, next.at, { clock: () => t });
    await asked(next, 1);
    expect(next.bodies[0].launcher).toMatchObject({ sessions: expect.any(Array) });
    expect(of(next.bodies[0])).toMatchObject([{ status: 'accepted', stage: { at: expect.stringMatching(/^(queued|given|delivered)$/) } }, { reason: 'in-hand', of: expect.stringMatching(/^cmd-/) }]);
  });

  it('koine/0.4/A02/T01: a server that took the launcher\'s part and now refuses it is not said to be from before it', async () => {
    let t = 0;
    const c = await new Chain().opened(), held: Answer = (_, res) => {
      t += 25_000;
      gives()({}, res);
    };
    const s = await server(held, says(400), says(400), says(400), held), { log } = loop(c.v, s.at, { clock: () => t });
    await asked(s, 6);
    expect(s.bodies.slice(0, 5).map(b => ['talk', 'notices', 'seats', 'sessions'].map(k => k in (b.launcher ?? {})))).toEqual([[true, true, true, true], [true, true, true, true], [false, false, true, true], [false, false, false, true], [false, false, false, false]]);
    expect(new Set(log.filter(l => /site/.test(l)))).toEqual(new Set(['the site refuses the part of a report that is about the launcher (400), which it has taken before: it is told less']));
  });

  /** A site that gives `d` with each answer until it has a result of it, and holds what comes then, if it is asked to. */
  async function insists(c: Chain, kind: string) {
    const { command } = await c.command(kind), { brief: _, ...d } = await c.v.delivery(command), { digest } = await identify(command);
    let times = 0, told = false;
    const give: Answer = (_, res) => {
      times++;
      gives(d)({}, res);
    };
    const s = await server(...Array<Answer>(200).fill((body, res) => {
      told ||= body.results.some((r: Report) => r.digest === digest);
      if (!told) give(body, res);
      else if (body.wait === 0) gives()(body, res);
      else s.held.push(res);
    }));
    return { s, times: () => times, result: () => s.bodies.flatMap(b => b.results as Report[]).filter(r => r.digest === digest).at(-1) };
  }

  it('koine/0.4/A02/T01 case 30: a stop is taken when it is given first, also with the answer to a report of a command that waits for nothing that can be named', async () => {
    // One that waited for the ledger, which is back: it is told of before the next round of carrying out.
    const c = await new Chain().opened();
    c.v.ledger.down = true;
    await c.sign('advance');
    c.v.ledger.down = false;
    const x = await insists(c, 'stop'), { log } = loop(c.v, x.s.at, { pause: ms => new Promise(resolve => setTimeout(resolve, ms / 100)) });
    await vi.waitFor(() => expect(x.result()).toBeDefined(), LIMIT);
    expect([x.times(), log.filter(l => /no commands|failed/.test(l))]).toEqual([1, []]);
  });

  it('koine/0.4/A02/T01 case 30: and carried out, while the ledger is away and another command that came back waits for its withdrawal', async () => {
    const c = await new Chain().opened(), { world } = c.mac;
    world.fuse = { left: 2, when: 'before' };
    const a = await c.sign('advance');
    await c.carry();
    world.fuse = undefined;
    expect((await c.withdraw(a.command)).status).toBe('waiting');
    c.v.ledger.down = true;
    c.restart('launcher');
    c.mac.wait(1);
    await c.carry();
    expect(await c.of(a)).toBe('queued');
    const x = await insists(c, 'stop'), { log } = loop(c.v, x.s.at, { pause: async ms => {
      await new Promise(resolve => setTimeout(resolve, 5));
      c.mac.wait(ms / 1000);
    } });
    await vi.waitFor(() => expect(x.result()).toMatchObject({ status: 'accepted', stage: { at: 'done' } }), LIMIT);
    expect([x.times(), world.running(), log.filter(l => /no commands|failed/.test(l))]).toEqual([1, [], []]);
  });

  it('koine/0.4/A02/T01: takes the commands of an answer also when a result cannot be noted as taken, and says that once, without its words', async () => {
    const c = await new Chain().opened(), x = await insists(c, 'stop');
    c.v.verifier.delivered = async () => {
      throw new TypeError('the text of a command');
    };
    const { log } = loop(c.v, x.s.at);
    await vi.waitFor(() => expect(x.result()).toBeDefined(), LIMIT);
    expect([x.times(), log.filter(l => /failed/.test(l))]).toEqual([1, ['noting a result as taken failed: TypeError']]);
  });

  it('koine/0.4/A02/T01, design row 56: after ten minutes a server that did not know the launcher is told of it again', async () => {
    let t = 0;
    const c = await new Chain().opened(), nine: Answer = (_, res) => {
      t += 9 * 60_000;
      gives()({}, res);
    };
    const s = await server(old(gives()), old(gives()), old(gives()), old(nine), old(nine), nine);
    loop(c.v, s.at, { clock: () => t });
    await asked(s, 7);
    expect(s.bodies.slice(0, 7).map(b => 'launcher' in b)).toEqual([true, true, true, false, false, true, true]);
  });

  it('koine/0.4/A02/T01, design row 55: what comes of a command is told at once: the request that hangs is given up, and what was given with it comes again', async () => {
    const c = await new Chain().opened(), x = await c.command('advance'), d = { ...(await c.v.delivery(x.command)), brief: x.brief }, { digest } = await identify(x.command);
    const s = await server();
    const { log, pauses } = loop(c.v, s.at, { pause: async ms => {
      pauses.push(ms);
      await new Promise(resolve => setTimeout(resolve, 5));
      c.mac.wait(ms / 1000);
    } });
    await asked(s, 1);
    // Every request hangs from here on, but the one that gives the command.
    s.held.at(-1)!.end(JSON.stringify({ commands: [d] }));
    const stage = () => s.bodies.flatMap(b => b.results as Report[]).filter(q => q.digest === digest).at(-1)?.stage?.at;
    await vi.waitFor(() => expect(stage()).toBe('delivered'), LIMIT);
    c.mac.world.last.finish('做了');
    await vi.waitFor(() => expect(stage()).toBe('done'), LIMIT);
    const n = s.bodies.length;
    expect([n < 12, log.filter(l => /no commands/.test(l)), c.mac.world.last.got.length]).toEqual([true, [], 2]);
    // With nothing new it hangs as long as it is let.
    const more = pauses.length;
    await vi.waitFor(() => expect(pauses.length).toBeGreaterThan(more + 10), LIMIT);
    expect(s.bodies.length).toBeLessThanOrEqual(n + 1);
    // The site gave the command with a request that was given up: it gives it again, and it is known.
    const before = c.wire.given.length;
    s.held.at(-1)!.end(JSON.stringify({ commands: [d] }));
    await asked(s, n + 1);
    await vi.waitFor(() => expect(pauses.length).toBeGreaterThan(more + 20), LIMIT);
    expect(c.wire.given.length).toBe(before);
  });

  /**
   * The launcher hangs with `a`, and the site gives its withdrawal, and `more`. Right after the loop has judged what waits, and before it asks the
   * site, it is known that the launcher does not have `a`.
   */
  async function backBetween(...more: unknown[]) {
    const c = await new Chain().opened(), a = await c.sign('advance'), { verifier } = c.v, tick = verifier.tick.bind(verifier);
    c.wire.holds = true;
    await c.carry();
    c.wire.holds = false;
    const w = (await c.command('withdraw', { target: { command: a.number }, object: a.digest })).command;
    const s = await server(gives(await c.v.delivery(w), ...more));
    let ticks = 0;
    verifier.tick = async () => {
      const said = await tick();
      if (++ticks !== 2) return said;
      expect([await c.of(a), s.bodies.length]).toEqual(['given', 1]);
      c.mac.world.now += 11_000;
      await vi.waitFor(async () => expect(await c.of(a)).toBe('queued launcher'), LIMIT);
      // Until that round of carrying out is over.
      const { length } = pauses;
      await vi.waitFor(() => expect(pauses.length).toBeGreaterThan(length), LIMIT);
      return said;
    };
    const { log, pauses } = loop(c.v, s.at);
    return { c, a, s, log, w: await identify(w) };
  }

  it('koine/0.4/A02/T01 case 20: what comes of a command between the judging of what waits and the request: the site is not to hold that request, and the withdrawal does not wait for another 25 seconds', async () => {
    const { c, a, s, log, w } = await backBetween();
    const last = () => Object.fromEntries((s.bodies.at(-1)!.results as Report[]).map(r => [r.digest, r.status]));
    await vi.waitFor(() => expect(last()).toEqual({ [w.digest]: 'accepted', [a.digest]: 'withdrawn' }), LIMIT);
    expect([log.filter(l => /no commands/.test(l)), c.got(a)]).toEqual([[], 0]);
  });

  it('koine/0.4/A02/T01: and that request says all there is to say, also of what the verifier does not keep', async () => {
    const { s } = await backBetween({ command: 'x' }, { command: 'y' });
    await asked(s, 2);
    expect([s.bodies[1].wait, (s.bodies[1].results as Report[]).filter(r => r.reason === 'malformed').length]).toEqual([0, 2]);
  });

  /** The launcher has something new in every round, while `on`, and to judge what waits takes longer than a round: `next` is once two more have begun. */
  function newsEachTime(c: Chain) {
    const { verifier } = c.v, tick = verifier.tick.bind(verifier), carry = verifier.carry.bind(verifier), news = { on: true, next: async () => {
      // When the loop is told to end, no more rounds begin.
      for (let n = rounds, waits = 0; rounds < n + 2 && waits < 200; waits++) await new Promise(resolve => setTimeout(resolve, 5));
    } };
    let rounds = 0;
    verifier.carry = async () => {
      const said = await carry();
      rounds += 1;
      return 'halt' in said ? said : { ...said, news: news.on };
    };
    verifier.tick = async () => {
      const said = await tick();
      if (news.on) await news.next();
      return said;
    };
    return news;
  }

  it('koine/0.4/A02/T01 case 30: a stop that waits at the site is taken while there is something new each time before the site is asked; it is not to hold those requests, and the others for 25 seconds as ever', async () => {
    const c = await new Chain().opened(), stop = (await c.command('stop')).command, { digest } = await identify(stop), news = newsEachTime(c), d = await c.v.delivery(stop);
    // The answer takes until there is more that is new.
    const s = await server((_, res) => void news.next().then(() => gives(d)({}, res)));
    const { log, pauses } = loop(c.v, s.at);
    await vi.waitFor(() => expect(s.bodies.flatMap(b => b.results as Report[]).find(r => r.digest === digest)).toMatchObject({ status: 'accepted' }), LIMIT);
    await asked(s, 5);
    expect(s.bodies.slice(0, 5).map(b => b.wait)).toEqual([0, 0, 0, 0, 0]);
    expect([log.filter(l => /site/.test(l)), pauses.filter(ms => ms !== 2000 && ms !== 5000)]).toEqual([[], []]);
    news.on = false;
    await vi.waitFor(() => expect(s.held).toHaveLength(1), LIMIT);
    expect(s.bodies.at(-1)!.wait).toBe(25);
  });

  it('koine/0.4/A02/T01: a stop is taken, too, by a site that answers more slowly than there is something new: a request that was given up is made again as one that nothing ends', async () => {
    const c = await new Chain().opened(), stop = (await c.command('stop')).command, { digest } = await identify(stop), d = await c.v.delivery(stop);
    const { verifier } = c.v, carry = verifier.carry.bind(verifier);
    // There is something new once after each request has come, and only then the site answers.
    let isAsked = false;
    verifier.carry = async () => {
      const said = await carry(), news = isAsked;
      isAsked = false;
      return 'halt' in said ? said : { ...said, news };
    };
    const late: Answer = (_, res) => {
      isAsked = true;
      void vi.waitFor(() => expect(isAsked).toBe(false), LIMIT).then(() => gives(d)({}, res));
    };
    const s = await server(late, late, late, late), { log, pauses } = loop(c.v, s.at);
    // The fifth is held: with nothing new it is as ever.
    await vi.waitFor(() => expect(s.held).toHaveLength(1), LIMIT);
    expect(s.bodies.map(b => b.wait)).toEqual([25, 0, 25, 0, 25]);
    expect((s.bodies.at(-1)!.results as Report[]).find(r => r.digest === digest)).toMatchObject({ status: 'accepted' });
    expect([log.filter(l => /site/.test(l)), pauses.filter(ms => ms !== 2000 && ms !== 5000)]).toEqual([[], []]);
  });

  it('koine/0.4/A02/T01 case 29: and where the site is not there for such a request, the log says so, and it is waited for ever longer', async () => {
    const c = await new Chain().opened(), gone = createServer();
    await new Promise<void>(resolve => gone.listen(0, '127.0.0.1', () => resolve()));
    const { port } = gone.address() as AddressInfo;
    await new Promise(resolve => gone.close(resolve));
    newsEachTime(c);
    const { log, pauses } = loop(c.v, { server: `http://127.0.0.1:${port}`, token: 't'.repeat(40) });
    await vi.waitFor(() => expect(pauses.filter(ms => ms !== 2000 && ms !== 5000).slice(0, 4)).toEqual([1000, 4000, 8000, 16_000]), LIMIT);
    expect(log.filter(l => /site/.test(l))).toEqual(['no commands from the site: ECONNREFUSED']);
  });

  it('koine/0.4/A02/T01: what goes wrong before it asks is in the log, and waited for ever longer, also after a request that was given up', async () => {
    const c = await new Chain().opened(), a = await c.sign('advance'), s = await server(), { verifier } = c.v, tick = verifier.tick.bind(verifier);
    let isWrong = false;
    verifier.tick = async () => {
      if (!isWrong) return tick();
      await new Promise(resolve => setTimeout(resolve, 5));
      throw new Error('sample');
    };
    const { log, pauses } = loop(c.v, s.at, { pause: async ms => {
      pauses.push(ms);
      await new Promise(resolve => setTimeout(resolve, 5));
      c.mac.wait(ms / 1000);
    } });
    const stage = () => s.bodies.flatMap(b => b.results as Report[]).filter(r => r.digest === a.digest).at(-1)?.stage?.at;
    await vi.waitFor(() => expect(stage()).toBe('delivered'), LIMIT);
    isWrong = true;
    c.mac.world.last.finish('做了');
    // Without those of carrying out.
    await vi.waitFor(() => expect(pauses.filter(ms => ms !== 2000 && ms !== 5000).slice(0, 5)).toEqual([1000, 4000, 8000, 16_000, 30_000]), LIMIT);
    isWrong = false;
    await vi.waitFor(() => expect(stage()).toBe('done'), LIMIT);
    // The request after the one that was given up is not held: it is answered as soon as it can be made.
    await vi.waitFor(() => expect(log.filter(l => /site/.test(l))).toEqual(['no commands from the site: sample', 'the site answers again']), LIMIT);
  });

  it('takes its address and token from the config, over https or on this machine, from a file of its own', () => {
    const dir = tempDir();
    const tokenFile = path.join(dir, 'token');
    writeFileSync(tokenFile, 'secret\n', { mode: 0o600 });
    const config = { state: dir, server: 'https://atlas.example', tokenFile };
    expect(serverOf(parseConfig(JSON.stringify(config)))).toEqual({ server: 'https://atlas.example', token: 'secret' });
    chmodSync(tokenFile, 0o644);
    expect(() => serverOf(parseConfig(JSON.stringify(config)))).toThrow(/wider than 600/);
    expect(() => serverOf(parseConfig(JSON.stringify({ state: dir, server: 'https://atlas.example' })))).toThrow(/tokenFile/);
    for (const bad of [{ server: 'http://atlas.example' }, { server: 'atlas.example' }, { tokenFile: 'token' }]) expect(() => parseConfig(JSON.stringify({ ...config, ...bad }))).toThrow();
  });
});
