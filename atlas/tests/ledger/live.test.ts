// An open page that was cut off holds what a page loaded now does (koine/0.4/A00/T01 D2): the browser's side of
// GET /api/live (src/data/live.ts) on Node's fetch, against the atlas server on the loopback with the sample events
// (tests/fixtures/ledger/). Page A is cut off three times while its request waits: the connection is cut, the server
// is started again on its ledger, the page goes to the background; each time events are stored that A does not see.
// Page B loads from the top at the end. Every wait has a limit below the 25 seconds the server holds a request for, so
// that an event that wakes nobody fails the case instead of only coming late. The other transitions, on a clock of
// their own, are in tests/site/live.test.ts. Last, the arithmetic of the latency's readings (ledger/live-bench.ts, D3),
// which themselves run on a machine with a browser and not here.

import type { ChildProcess } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { httpServer } from '../../ledger/agent/server.ts';
import type { ProjectionFixture } from '../../ledger/fixtures.ts';
import { arrivals, benchTask, pauses, percentile, seqIn, summary, timesOf, together } from '../../ledger/live-bench.ts';
import { startLedgerServer, stopProcess, type LocalServer } from '../../ledger/local-server.ts';
import { digestOf } from '../../ledger/rebuild.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Core } from '../../shared/model.ts';
import { createLive, timer, TIMEOUT, type Live } from '../../src/data/live.ts';

const FIXTURES = fileURLToPath(new URL('../fixtures/ledger/', import.meta.url));
const events = JSON.parse(readFileSync(path.join(FIXTURES, 'events.json'), 'utf8')) as LedgerEvent[];
const sample = JSON.parse(readFileSync(path.join(FIXTURES, 'projection.json'), 'utf8')) as ProjectionFixture;
/** Milliseconds for anything awaited here. */
const LIMIT = 10_000;

const ends: (() => void)[] = [];
const servers: ChildProcess[] = [];
const dirs: string[] = [];
afterEach(async () => {
  for (const end of ends.splice(0)) end();
  for (const c of servers.splice(0)) await stopProcess(c);
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}, 20_000);

async function until(what: string, holds: () => boolean): Promise<void> {
  const end = Date.now() + LIMIT;
  while (!holds()) {
    if (Date.now() > end) throw new Error(`not within ${LIMIT / 1000} s: ${what}`);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

interface Relay {
  url: string;
  /** Whether a request whose head holds `text` has gone to the server and has no answer yet. */
  waiting(text: string): boolean;
  /** End every connection and take no new one until `mend`. */
  cut(): void;
  mend(): void;
}

/** What page A's connections go through, so that a case can cut them while the server runs on. */
async function relay(server: string): Promise<Relay> {
  interface Link { up: net.Socket; asked: string; end: () => void }
  const links = new Set<Link>();
  let broken = false;
  const listener = net.createServer(client => {
    if (broken) return void client.destroy();
    const up = net.connect(Number(new URL(server).port), '127.0.0.1');
    const link: Link = {
      up, asked: '',
      end: () => {
        links.delete(link);
        client.destroy();
        up.destroy();
      },
    };
    links.add(link);
    for (const s of [client, up]) s.on('error', link.end).on('close', link.end);
    client.on('data', head => {
      link.asked = String(head);
    });
    up.on('data', () => {
      link.asked = '';
    });
    client.pipe(up);
    up.pipe(client);
  });
  await new Promise<void>(resolve => listener.listen(0, '127.0.0.1', () => resolve()));
  const cut = () => {
    broken = true;
    for (const link of [...links]) link.end();
  };
  ends.push(() => {
    cut();
    listener.close();
  });
  return {
    url: `http://127.0.0.1:${(listener.address() as net.AddressInfo).port}`,
    waiting: text => [...links].some(l => !l.up.connecting && l.asked.includes(text)),
    cut,
    mend: () => {
      broken = false;
    },
  };
}

/** A page on the pages port at `url`, behind the login: its channel, the requests it made, and its going to the background and back. */
function page(url: string): { live: Live; asked: string[]; front(on: boolean): void } {
  let visible = true;
  let changed = () => {};
  const asked: string[] = [];
  const live = createLive({
    fetch: (at, init) => {
      asked.push(at);
      return fetch(url + at, { ...init, headers: { ...init.headers, 'X-authentik-username': 'test' } });
    },
    base: '/',
    // A tenth of the pauses after a failure, so that the case ends sooner; the limit of a request as it is.
    wait: (ms, signal) => timer(ms === TIMEOUT * 1000 ? ms : ms / 10, signal),
    now: () => Date.now(),
    visible: {
      get: () => visible,
      subscribe: cb => {
        changed = cb;
        return () => {};
      },
    },
    online: () => () => {},
  });
  ends.push(live.start());
  return {
    live, asked,
    front: on => {
      visible = on;
      changed();
    },
  };
}

describe('a page cut off three times and a page loaded at the end (D2)', () => {
  it('hold the same state, the projection of the sample, and the first went on from its last seq each time', { timeout: 60_000 }, async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'live-'));
    dirs.push(dir);
    const start = async (again?: LocalServer) => {
      const s = await startLedgerServer({ dir, spec: path.join(FIXTURES, 'spec.json'), quiet: true, again });
      servers.push(s.child);
      return s;
    };
    const first = await start();
    const client = httpServer(first.upload, first.ledgerToken, { timeoutMs: LIMIT });
    const store = async (from: number, to: number) => {
      const got = await client.rebuild!(events.slice(from, to));
      expect(got, JSON.stringify(got.results.find(r => r.status !== 201))).toMatchObject({ status: 200, seq: to });
    };
    const line = await relay(first.pages);
    await store(0, 20);

    const a = page(line.url);
    const held = async (seq: number) => {
      await until(`page A holds seq ${seq}`, () => a.live.get().seq === seq);
      expect(a.live.get().phase).toBe('live');
      expect(digestOf(a.live.get().projection)).toBe(sample.steps[seq - 1]);
      await until(`page A waits after seq ${seq}`, () => line.waiting(`?after=${seq}&`));
    };
    await held(20);
    const early = a.live.get();
    await store(20, 25); // an event ends the wait of a page that is there
    await held(25);

    // 1. The connection is cut while the request waits.
    line.cut();
    await until('page A sees the cut', () => a.live.get().phase === 'retrying');
    await store(25, 45);
    expect(a.live.get().seq).toBe(25);
    line.mend();
    await held(45);

    // 2. The server stops and starts again on the same ledger and ports.
    await stopProcess(first.child);
    await until('page A sees the stop', () => a.live.get().phase === 'retrying');
    const second = await start(first);
    expect(second).toMatchObject({ pages: first.pages, upload: first.upload, schema: first.schema });
    await store(45, 60);
    await held(60);

    // 3. The page goes to the background; meanwhile the topic `status` changes too.
    a.front(false);
    await until('page A gives its request up', () => !line.waiting('/api/live'));
    const asked = a.asked.length;
    await store(60, events.length);
    const report = await fetch(`${second.upload}/api/bundle`, {
      method: 'PUT', headers: { authorization: `Bearer ${readFileSync(path.join(dir, 'upload-token'), 'utf8')}`, 'x-atlas-report': 'pusher-status' },
      body: JSON.stringify({ failures: 1, since: '2026-12-05T05:00:00Z', lastError: null }), signal: AbortSignal.timeout(LIMIT),
    });
    expect(report.status).toBe(200);
    expect(a.live.get().seq).toBe(60);
    expect(a.asked).toHaveLength(asked);
    a.front(true);
    await held(events.length);

    const b = page(second.pages);
    await until('page B is loaded, with the last events', () => b.live.get().recent !== null);
    const [x, y] = [a.live.get(), b.live.get()];
    expect(jcs(x.projection)).toBe(sample.final);
    expect(jcs(y.projection)).toBe(sample.final);
    expect({ ...x, projection: null }).toEqual({ ...y, projection: null });
    expect(y).toMatchObject({ seq: events.length, hash: events.at(-1)!.hash, at: events.at(-1)!.at, stale: false, topics: { status: { pusher: { failures: 1 }, current: null } } });
    // Page A loaded from the top once, at the beginning.
    expect(a.asked[0]).toBe('/api/live');
    expect(a.asked.slice(1).filter(q => !q.startsWith('/api/live?after='))).toEqual([]);
    // What it gave out at seq 20 is still that.
    expect(early.seq).toBe(20);
    expect(digestOf(early.projection)).toBe(sample.steps[19]);
  });
});

describe('the reading of the latency (ledger/live-bench.ts, D3)', () => {
  it('pauses: the same for a seed, uneven, and some longer than the server holds a request', () => {
    const ms = pauses(20261224, 60);
    expect(pauses(20261224, 60)).toEqual(ms);
    expect(pauses(1, 60)).not.toEqual(ms);
    expect(new Set(ms).size).toBeGreaterThan(40);
    expect(ms.every(x => Number.isInteger(x) && x >= 0)).toBe(true);
    expect(ms.filter(x => x > 25_000)).toHaveLength(6); // more than the 3 that p95 of 60 leaves out
  });
  it('an event has arrived when the bar shows its seq or a later one; one never shown has no time', () => {
    const written = [{ seq: 1, start: 100 }, { seq: 2, start: 200 }, { seq: 3, start: 300 }, { seq: 4, start: 400 }];
    expect(arrivals(written, [{ seq: 1, at: 150 }, { seq: 3, at: 380 }])).toEqual([
      { seq: 1, start: 100, end: 150, ms: 50 }, { seq: 2, start: 200, end: 380, ms: 180 }, { seq: 3, start: 300, end: 380, ms: 80 },
      { seq: 4, start: 400, end: null, ms: null },
    ]);
  });
  it('p50, p95 and the maximum by nearest rank', () => {
    const ms = Array.from({ length: 60 }, (_, i) => 60 - i);
    expect([percentile(ms, 0.5), percentile(ms, 0.95), percentile(ms, 1)]).toEqual([30, 57, 60]);
    expect(percentile([7], 0.5)).toBe(7);
  });
  it('--pages: the task it writes about, and what it says of each page (koine/0.4/A01/T00 D4)', () => {
    const task = (id: string, queue: number, more = {}) => ({ kind: 'task', id, project: 'krepi', version: `krepi@${id.split('/')[1]}`, work: 'PLANNED', records: [], queue, ...more });
    const core = (switched: string[]) => ({
      ledger: { switched: switched.map(stage => ({ project: 'krepi', stage })) },
      entities: [
        { kind: 'project', id: 'krepi' }, task('krepi/0.1/F00/T00', 1, { records: ['progress/history/krepi/x.md'] }),
        task('krepi/0.2/F00/T03', 4), task('krepi/0.2/F00/T01', 1, { records: ['progress/history/krepi/y.md'] }),
        task('krepi/0.2/F00/T02', 3), task('krepi/0.2/F00/T04', 2, { work: 'CANCELLED' }),
      ],
    }) as unknown as Core;
    expect(benchTask(core(['0.1', '0.2']))).toEqual({ id: 'krepi/0.2/F00/T02', project: 'krepi', stage: '0.2' });
    expect(benchTask(core(['0.1']))).toBeUndefined();
    expect(summary([{ ms: 40 }, { ms: null }, { ms: 20 }, { ms: 90 }])).toEqual({ missing: 1, p50: 40, p95: 90, max: 90 });
  });
  it('--stage (koine/0.4/A02/T02, cases 43 and 44): when a card has said each report or a later one; one that was not written never; and the time that all sessions share', () => {
    const report = (start: number, phase: string, round?: number, isWritten = true, seq?: number) => ({ start, args: { batch: 1, phase, ...(round !== undefined && { round }) }, isWritten, ...(seq !== undefined && { seq }) }), at = (text: string, at: number, seq = 0) => ({ text, seq, at });
    const reports = [report(100, 'opened'), report(200, 'review', 1), report(300, 'fixing'), report(400, 'ready', undefined, false), report(500, 'review', 1)];
    const cells = [at('第 1/2 批 · 开了批', 130), at('第 1 批 · 改正中', 360), at('第 1 批 · 可以合并', 420), at('第 1 批 · 第 1 轮审查', 590)];
    expect(timesOf(reports, cells).map(r => r.ms)).toEqual([30, 160, 60, null, 90]);
    expect(timesOf(reports, cells.slice(0, 2)).map(r => r.ms)).toEqual([30, 160, 60, null, null]);
    // What it said before the report was made is not of it.
    expect(timesOf([report(200, 'fixing')], [at('改正中', 150)]).map(r => r.ms)).toEqual([null]);
    // The agents are back: the card says no other word, and the bar has the seq, that of another's event before it, or the card says the next.
    const back = [report(100, 'review', 1, true, 7), report(200, 'review', 1, true, 9)], words = '第 1 批 · 第 1 轮审查';
    expect(timesOf(back, [at(words, 130, 7), at(words, 210, 8), at(words, 240, 9), at(words, 300, 10)]).map(r => r.ms)).toEqual([30, 40]);
    expect(timesOf([...back, report(900, 'fixing', undefined, true, 10)], [at(words, 130, 7), at('第 1 批 · 改正中', 950, 10)]).map(r => r.ms)).toEqual([30, 750, 50]);
    expect(timesOf(back, [at(words, 130, 7), at(words, 210, 8)]).map(r => r.ms)).toEqual([30, null]);
    // That they were sent out was not written: so the card says it once they are back.
    expect(timesOf([report(100, 'review', 1, false), report(200, 'review', 1, true, 7)], [at(words, 230, 7)]).map(r => r.ms)).toEqual([null, 30]);
    expect([seqIn('第 1 批 review 第 1 轮 back。台账：记进了（seq 41）'), seqIn('台账：在代理里排着，还没有记进')]).toEqual([41, undefined]);
    expect(together([[{ start: 1 }, { start: 5 }, { start: 9 }], [{ start: 4 }, { start: 6 }, { start: 12 }]]).map(r => r.start)).toEqual([5, 9, 4, 6]);
  });
});
