// The verifier's loop (../loop.ts; koine/0.4/A02/T00 D3, D6). "Case n" is a row of
// progress/data/koine-0.4/a02-t00-cases.tsv. The first part runs it against the atlas server itself, with a temporary
// ledger (deploy/pgtemp.py): what a page sends gets to the verifier, and what became of it is there for the page to
// read. The second gives it a server of the test's own, for what a server should not do. Nothing waits for time to go
// by: the loop's pauses are noted and not slept.

import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { httpServer } from '../../ledger/agent/server.ts';
import { startLedgerServer, stopProcess, type LocalServer } from '../../ledger/local-server.ts';
import type { Command } from '../../shared/command/command.ts';
import { identify, type Question, questionDigest } from '../../shared/command/digest.ts';
import { rowSaid, sendingSaid } from '../../src/board/command.ts';
import { createCommands, type Signed, UNSENT } from '../../src/data/commands.ts';
import { parseConfig } from '../config.ts';
import { fetchCommands, type LoopOptions, serverOf } from '../loop.ts';
import { State } from '../state.ts';
import type { Delivery, Report } from '../verifier.ts';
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
    // It names no keys while it has stopped: the server has those it named before.
    await vi.waitFor(async () => expect(await list()).toMatchObject({ open: false, why: 'halted', halt: 'clock', withdraw: true, keys: [r.passkey.id] }), LIMIT);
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
  it('five answers signed in a row: each is in the ledger, or the page says that it was not delivered; and whatever the page says is so by the verifier\'s audit log', { timeout: 60_000 }, async () => {
    const server = await startLedgerServer({ dir: tempDir(), spec: SPEC, quiet: true, commands: true, python: ['-c', SLOW, '0.4', '0.6'] });
    ends.push(() => stopProcess(server.child));
    const at = { server: server.upload, token: server.commands!.token };
    const r = new Rig();
    const before = loop(r, at);

    // The page: its own code, but it gives up after 1 second, and after 0.2 on the second command, whose storing takes longer.
    const stored = () => {
      let text: string | null = null;
      return { get: () => text, set: (t: string) => ((text = t), true) };
    };
    let posts = 0;
    const page = createCommands({
      url: `${server.pages}/api/commands`, now: () => r.now, storage: stored(), keys: stored(),
      fetch: (url, init) => fetch(url, {
        ...init, headers: { ...(init.headers as Record<string, string>), 'X-authentik-username': 'test', origin: server.commands!.origin }, signal: AbortSignal.timeout(init.method === 'POST' && ++posts === 2 ? 200 : 1000),
      }),
    });
    const refreshed = (what: () => void) => vi.waitFor(async () => {
      await page.refresh();
      what();
    }, { timeout: 30_000, interval: 20 });

    // Each time the page says something that is certain, the audit log is asked; what was not delivered the owner drops, once.
    const accepted = () => new Set(r.lines('audit').filter(l => l.status === 'accepted').map(l => l.digest as string));
    const known = () => new Set(r.lines('audit').map(l => l.digest as string));
    const heard = new Set<string>(), untrue: string[] = [];
    let dropped: string | undefined;
    page.subscribe(() => {
      const { list, kept } = page.get();
      for (const c of list?.commands ?? []) {
        const { word } = rowSaid(c);
        if (word.startsWith('已进台账') !== (c.status === 'accepted') || (c.status === 'accepted' && !accepted().has(c.digest))) untrue.push(`${word}: ${c.number}`);
      }
      for (const k of kept) {
        if (!k.sending) continue;
        const { word } = sendingSaid(k.sending);
        heard.add(word);
        if (word.startsWith('没有送到') !== UNSENT.has(k.sending) || (UNSENT.has(k.sending) && known().has(k.digest))) untrue.push(`${word}: ${k.number}`);
        if (UNSENT.has(k.sending) && !dropped) page.drop((dropped = k.digest));
      }
    });

    const sign = async (i: number): Promise<Signed> => {
      const c = await r.answer({ decision: `OD-D${980 + i}` }, { at: `2027-01-15T08:30:1${i}Z` });
      const { text, number, digest } = await identify(c);
      return { command: text, number, digest, assertion: (await r.delivery(c)).assertion as Signed['assertion'] };
    };
    r.now += 10_000;
    const five = [await sign(0), await sign(1), await sign(2), await sign(3), await sign(4)];
    await refreshed(() => expect(page.get().list).toMatchObject({ open: true }));
    await Promise.all(five.slice(0, 3).map(s => page.send(s)));
    await refreshed(() => expect(accepted().size).toBeGreaterThan(0));

    // The Mac's clock is set back, and the verifier stops: the last two are not taken, and one of them is given up.
    r.now -= 3_600_000;
    await before.stop();
    const stopped = loop(r, at);
    await refreshed(() => expect(page.get().list).toMatchObject({ open: false, why: 'halted' }));
    await Promise.all(five.slice(3).map(s => page.send(s)));
    expect(five.slice(3).map(s => s.digest)).toContain(dropped);
    await stopped.stop();
    r.now += 3_600_000;
    loop(r, at);

    const rest = five.filter(s => s.digest !== dropped);
    await refreshed(() => {
      const rows = new Map(page.get().list!.commands.map(c => [c.digest, c]));
      expect(rest.map(s => rows.get(s.digest)?.status)).toEqual(rest.map(() => 'accepted'));
      expect(page.get().kept).toEqual([]);
    });
    expect(untrue).toEqual([]);
    expect([...heard]).toEqual(expect.arrayContaining(['正在发送', '不知道送到没有', '没有送到：站点现在不收']));
    expect([...accepted()].sort()).toEqual(rest.map(s => s.digest).sort());
    expect(r.ledger.written.map(e => e.digest).sort()).toEqual(rest.map(s => s.digest).sort());
  });
});

describe('with a server that is not trusted', () => {
  type Answer = (body: Record<string, any>, res: ServerResponse) => void;

  /** A server that gives `answers` in turn, and then holds what comes. */
  async function server(...answers: Answer[]) {
    const bodies: Record<string, any>[] = [], tokens: (string | undefined)[] = [], held: ServerResponse[] = [];
    const s = createServer((req: IncomingMessage, res) => {
      let text = '';
      req.setEncoding('utf8').on('data', (x: string) => (text += x)).on('end', () => {
        const body = JSON.parse(text) as Record<string, unknown>;
        bodies.push(body);
        tokens.push(req.headers.authorization);
        expect([req.method, req.url]).toEqual(['POST', '/api/commands/next']);
        const answer = answers.shift();
        if (answer) answer(body, res);
        else held.push(res);
      });
    });
    await new Promise<void>(resolve => s.listen(0, '127.0.0.1', () => resolve()));
    ends.push(() => {
      s.closeAllConnections();
      s.close();
    });
    return { bodies, tokens, held, at: { server: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, token: 't'.repeat(40) } };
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
    const s = await server(gives(d), gives(d));
    loop(r, s.at);
    await asked(s, 2);
    expect(s.bodies[1]).toMatchObject({ keys: [], halt: 'clock', results: [], held: [] });
    expect(r.lines('nonces').filter(l => l.command)).toHaveLength(1);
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
