// The browser's side of GET /api/live (src/data/live.ts; koine/0.4/A00/T01 D2), against a server, a clock and a page
// visibility made here: every transition of the channel. Nothing sleeps: a request is answered by the case, and a wait
// ends only when the case lets that much time pass, so a request that has to go out at once and does not is a missing
// one, not a late one. After a load from the top the page asks for the last events, a few times; `page` answers those
// requests by itself, with a refusal and unseen, except in the cases about them ("the last events"). The same code
// against the real server is in tests/ledger/live.test.ts.
//
// Fixtures: tests/fixtures/ledger/ (spec.json, events.json, projection.json).

import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { boardEvent, boardProjection, boardRecent } from '../../ledger/board-view.ts';
import type { ProjectionFixture } from '../../ledger/fixtures.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { BACK, createLive, DELAYS, onTopic, RECENT, timer, TIMEOUT, type LiveState } from '../../src/data/live.ts';

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/ledger/${name}`, import.meta.url), 'utf8'));
const spec = read('spec.json') as LedgerSpec;
const events = read('events.json') as LedgerEvent[];
const sample = read('projection.json') as ProjectionFixture;
/** The JCS text of the projection after the first `n` events. */
const textAt = (n: number) => jcs(replay(spec, events.slice(0, n)));

const status = (generatedAt: string) => ({ pusher: null, current: { id: 'b', uploadedAt: generatedAt, generatedAt } });
const FIRST = status('2026-12-05T05:00:00Z');

/** The answer to a load from the top at seq `n`. */
const top = (n: number, o: Record<string, unknown> = {}) => ({
  build: 'one', mark: 'm.1', topics: { status: FIRST }, seq: n, hash: n ? events[n - 1].hash : spec.zeroHash, at: n ? events[n - 1].at : null,
  spec, projection: replay(spec, events.slice(0, n)), ...o,
});
/** The answer that brings the events after `from` up to `to`. */
const more = (from: number, to: number, o: Record<string, unknown> = {}) => ({ build: 'one', mark: 'm.1', events: events.slice(from, to), topics: {}, ...o });
const nothing = (o: Record<string, unknown> = {}) => more(0, 0, o);

/** Let everything run that waits for nothing: afterwards the channel waits for an answer, the clock or the page. */
const settle = () => new Promise<void>(resolve => setImmediate(resolve));

interface Asked {
  url: string;
  init: { headers: Record<string, string>; redirect: string; cache: string; signal: AbortSignal };
  answer(body: unknown, status?: number, type?: string): Promise<void>;
  /** The head of an answer whose body does not come. */
  stall(): Promise<void>;
  fail(): Promise<void>;
}

/** A page: the requests it made, its clock, its visibility and network, and every snapshot its channel gave out. */
function page(o: { visible?: boolean; back?: boolean; board?: boolean } = {}) {
  const asked: Asked[] = [];
  let now = Date.parse('2026-12-24T10:00:00Z');
  let waits: { at: number; ms: number; end(): void }[] = [];
  let visible = o.visible ?? true;
  const seen = new Set<() => void>();
  const online = new Set<() => void>();
  const live = createLive({
    base: '/atlas/', board: o.board,
    fetch: (url, init) => new Promise((resolve, reject) => {
      const left = (no: (why: unknown) => void) => init.signal.addEventListener('abort', () => no(init.signal.reason));
      left(reject);
      // One for the last events asks from before what the page holds.
      if (!o.back && Number(/after=(\d+)/.exec(url)?.[1]) < (live.get().seq ?? 0)) {
        return resolve({ type: 'basic', status: 200, ok: true, json: async () => ({ build: 'one', reload: true }) });
      }
      asked.push({
        url, init,
        answer(body, code = 200, type = 'basic') {
          // As the network brings it: what the page is given is its own, parsed from text.
          const text = JSON.stringify(body);
          resolve({ type, status: code, ok: code >= 200 && code < 300, json: async () => JSON.parse(text) as unknown });
          return settle();
        },
        stall() {
          resolve({ type: 'basic', status: 200, ok: true, json: () => new Promise((_, no) => left(no)) });
          return settle();
        },
        fail() {
          reject(new TypeError('Failed to fetch'));
          return settle();
        },
      });
    }),
    wait: (ms, signal) => new Promise(resolve => {
      const w = {
        at: now + ms, ms,
        end() {
          waits = waits.filter(x => x !== w);
          resolve();
        },
      };
      waits.push(w);
      signal.addEventListener('abort', w.end);
    }),
    now: () => now,
    visible: { get: () => visible, subscribe: cb => (seen.add(cb), () => void seen.delete(cb)) },
    online: cb => (online.add(cb), () => void online.delete(cb)),
  });
  const given: LiveState[] = [];
  live.subscribe(() => given.push(live.get()));
  return {
    live, asked, given,
    /** The snapshots given out since the last call. */
    fresh: () => given.splice(0),
    /** Start, and load from the top at seq `n`; the page then has its first waiting request. */
    async begin(n: number) {
      live.start();
      await settle();
      await asked[0].answer(top(n));
      given.length = 0;
    },
    last: () => asked[asked.length - 1],
    async pass(ms: number) {
      now += ms;
      for (const w of waits.filter(x => x.at <= now)) w.end();
      await settle();
    },
    /** What the channel waits for on the clock, in milliseconds. */
    waits: () => waits.map(w => w.ms),
    async front(on: boolean) {
      visible = on;
      seen.forEach(cb => cb());
      await settle();
    },
    async networkBack() {
      online.forEach(cb => cb());
      await settle();
    },
    now: () => now,
  };
}
type Page = ReturnType<typeof page>;

/** The `n`-th request (from 1) is out and there is none after it; the last one's query. */
function requests(p: Page, n: number): string {
  expect(p.asked.map(a => a.url)).toHaveLength(n);
  return p.last().url.replace(/^\/atlas\/api\/live/, '');
}

describe('a load from the top', () => {
  it('asks without a query, by itself, and gives one snapshot with the projection, the topics and the head', async () => {
    const p = page();
    expect(p.live.get()).toMatchObject({ phase: 'connecting', seq: null, projection: null, topics: {}, stale: false });
    p.live.start();
    p.live.start(); // one channel, however often it is started
    await settle();
    expect(requests(p, 1)).toBe('');
    expect(p.last().url).toBe('/atlas/api/live');
    expect(p.last().init).toMatchObject({ headers: { accept: 'application/json' }, redirect: 'manual', cache: 'no-store' });
    await p.last().answer(top(40));
    expect(p.given).toHaveLength(1);
    const s = p.live.get();
    expect(s).toMatchObject({ phase: 'live', since: null, build: 'one', stale: false, seq: 40, hash: events[39].hash, at: events[39].at, topics: { status: FIRST } });
    expect(jcs(s.projection)).toBe(textAt(40));
    // The maps are those of a replay: without a prototype, though the answer was parsed from text.
    for (const g of [s.projection!.groups.main, s.projection!.groups.shadow]) {
      for (const map of Object.values(g)) expect(Object.getPrototypeOf(map)).toBeNull();
    }
    expect(requests(p, 2)).toBe('?after=40&mark=m.1');
  });

  it('that cannot be read is a failure, and is asked for again after a pause', async () => {
    const p = page();
    p.live.start();
    await settle();
    await p.last().answer(null);
    expect(p.live.get()).toMatchObject({ phase: 'retrying', since: p.now(), seq: null });
    await p.pass(1000);
    expect(requests(p, 2)).toBe('');
    await p.last().answer(top(3));
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, seq: 3 });
  });
});

describe('what follows', () => {
  it('applies the events of an answer in one snapshot, and asks at once after the last with the new mark', async () => {
    const p = page();
    await p.begin(40);
    const before = p.live.get();
    const text = jcs(before.projection);
    await p.last().answer(more(40, 60, { mark: 'm.2', topics: { status: status('2026-12-05T06:00:00Z'), other: 1 } }));
    expect(p.given).toHaveLength(1);
    const s = p.live.get();
    expect(s).toMatchObject({ seq: 60, hash: events[59].hash, at: events[59].at, topics: { status: status('2026-12-05T06:00:00Z'), other: 1 } });
    expect(jcs(s.projection)).toBe(textAt(60));
    expect(requests(p, 3)).toBe('?after=60&mark=m.2');
    // The snapshot given out before is what it was.
    expect(s).not.toBe(before);
    expect(before).toMatchObject({ seq: 40, hash: events[39].hash, topics: { status: FIRST } });
    expect(before.topics).not.toHaveProperty('other');
    expect(jcs(before.projection)).toBe(text);
  });

  it('event by event from an empty ledger it comes to the projection of the sample, and no earlier snapshot changes', async () => {
    const p = page();
    await p.begin(0);
    expect(p.live.get()).toMatchObject({ seq: 0, hash: spec.zeroHash, at: null });
    const given = [p.live.get()];
    for (let i = 0; i < events.length; i++) {
      expect(requests(p, i + 2)).toBe(`?after=${i}&mark=m.1`);
      await p.last().answer(more(i, i + 1));
      given.push(p.live.get());
    }
    expect(jcs(p.live.get().projection)).toBe(sample.final);
    expect(given.map(s => jcs(s.projection))).toEqual(given.map((_, i) => textAt(i)));
  });

  it('an answer with nothing new gives no snapshot, and the page asks again at once', async () => {
    const p = page();
    await p.begin(40);
    const s = p.live.get();
    await p.last().answer(nothing());
    expect(requests(p, 3)).toBe('?after=40&mark=m.1');
    await p.last().answer(nothing());
    expect(requests(p, 4)).toBe('?after=40&mark=m.1');
    expect(p.given).toEqual([]);
    expect(p.live.get()).toBe(s);
  });

  it('a topic alone leaves the projection the same object', async () => {
    const p = page();
    await p.begin(40);
    const { projection } = p.live.get();
    await p.last().answer(nothing({ mark: 'm.2', topics: { other: [1] } }));
    expect(p.live.get().projection).toBe(projection);
    expect(p.live.get().topics).toEqual({ status: FIRST, other: [1] });
    expect(requests(p, 3)).toBe('?after=40&mark=m.2');
  });

  it('a server without a ledger is followed for its topics; one that has a ledger later is loaded from the top', async () => {
    const p = page();
    p.live.start();
    await settle();
    await p.last().answer({ build: 'one', mark: 'm.1', topics: { status: FIRST } });
    expect(p.live.get()).toMatchObject({ phase: 'live', seq: null, hash: null, at: null, projection: null, topics: { status: FIRST } });
    expect(requests(p, 2)).toBe('?after=0&mark=m.1');
    await p.last().answer(nothing({ mark: 'm.2', topics: { other: 1 } }));
    expect(p.live.get().topics).toEqual({ status: FIRST, other: 1 });
    await p.last().answer(more(0, 2));
    expect(requests(p, 4)).toBe('');
  });
});

describe('the last events', () => {
  /** A page that has loaded from the top at seq 40 and now asks for the events before it. */
  const start = async (o: Record<string, unknown> = {}) => {
    const p = page({ back: true });
    p.live.start();
    await settle();
    await p.last().answer(top(40, o));
    expect(p.fresh()).toHaveLength(1); // the page is shown before they are asked for
    expect(p.live.get()).toMatchObject({ seq: 40, recent: null, spec: { zeroHash: spec.zeroHash } });
    return p;
  };

  it('are asked for after the load until they are there; those that come later are added', async () => {
    const p = await start();
    expect(requests(p, 2)).toBe('?after=0&mark=m.1');
    await p.last().answer(more(0, 40));
    const s = p.live.get();
    expect(p.fresh()).toHaveLength(1);
    expect(s).toMatchObject({ phase: 'live', seq: 40, recent: { after: 0, events: events.slice(0, 40) } });
    expect(jcs(s.projection)).toBe(textAt(40)); // none of them is applied again
    expect(requests(p, 3)).toBe('?after=40&mark=m.1');
    await p.last().answer(more(40, 42));
    expect(p.live.get().recent).toEqual({ after: 0, events: events.slice(0, 42) });
    expect(s.recent!.events).toHaveLength(40);
    await p.last().answer(nothing({ topics: { other: 1 } }));
    expect(p.live.get().recent!.events).toHaveLength(42);
  });

  it('with what happened since the load: that is applied', async () => {
    const p = await start();
    await p.last().answer(more(0, 45, { mark: 'm.2', topics: { other: 1 } }));
    expect(p.live.get()).toMatchObject({ seq: 45, topics: { status: FIRST, other: 1 }, recent: { after: 0, events: events.slice(0, 45) } });
    expect(jcs(p.live.get().projection)).toBe(textAt(45));
    expect(requests(p, 3)).toBe('?after=45&mark=m.2');
  });

  it('are 500 at most', async () => {
    expect(RECENT).toBe(500);
    const p = page({ back: true });
    p.live.start();
    await settle();
    await p.last().answer(top(40, { seq: 1000 })); // the state of the sample at 40 under a later number
    expect(requests(p, 2)).toBe('?after=500&mark=m.1');
    const long = Array.from({ length: 500 }, (_, i) => ({ ...events[0], seq: 501 + i, prev: `h${500 + i}`, hash: i === 499 ? events[39].hash : `h${501 + i}` }));
    await p.last().answer(more(0, 0, { events: long }));
    expect(p.live.get().recent).toMatchObject({ after: 500 });
    await p.last().answer(more(0, 0, { events: [{ ...events[40], seq: 1001 }] }));
    const { recent } = p.live.get();
    expect([recent!.after, recent!.events.length, recent!.events[0].seq, recent!.events[499].seq]).toEqual([501, 500, 502, 1001]);
  });

  it('that do not lead to the head held are left out: the page goes on, loads nothing again, and asks for them after an ordinary answer', async () => {
    const gap = events.slice(0, 40).map((e, i) => (i === 7 ? { ...e, prev: 'f'.repeat(64) } : e));
    for (const body of [
      { build: 'one', reload: true }, nothing(), more(0, 39), more(1, 41), more(0, 0, { events: gap }),
      more(0, 0, { events: [...events.slice(0, 39), { ...events[39], hash: 'f'.repeat(64) }] }), more(0, 40, { build: 'two' }), '?', null,
    ]) {
      const p = await start();
      await p.last().answer(body);
      expect(p.given).toEqual([]);
      expect(p.live.get()).toMatchObject({ phase: 'live', seq: 40, recent: null });
      expect(requests(p, 3)).toBe('?after=40&mark=m.1');
      await p.last().answer(more(40, 41));
      expect(p.live.get()).toMatchObject({ seq: 41, recent: null });
      expect(requests(p, 4)).toBe('?after=0&mark=m.1');
      await p.last().answer(more(0, 41));
      expect(p.live.get()).toMatchObject({ seq: 41, recent: { after: 0, events: events.slice(0, 41) } });
      expect(requests(p, 5)).toBe('?after=41&mark=m.1');
      await p.last().answer(nothing());
      expect(requests(p, 6)).toBe('?after=41&mark=m.1');
    }
  });

  it('are asked for three times at most, an ordinary request between two', async () => {
    expect(BACK).toBe(3);
    const p = await start();
    for (let i = 0; i < 3; i++) {
      expect(requests(p, 2 + 2 * i)).toBe('?after=0&mark=m.1');
      await p.last().answer({ build: 'one', reload: true });
      expect(requests(p, 3 + 2 * i)).toBe('?after=40&mark=m.1');
      await p.last().answer(nothing());
    }
    expect(requests(p, 8)).toBe('?after=40&mark=m.1');
    expect(p.given).toEqual([]);
    expect(p.live.get().recent).toBeNull();
  });

  it('are not asked for on an empty ledger or without one', async () => {
    for (const body of [top(0), { build: 'one', mark: 'm.1', topics: {} }]) {
      const p = page({ back: true });
      p.live.start();
      await settle();
      await p.last().answer(body);
      await p.last().answer(nothing({ topics: { other: 1 } }));
      expect(p.asked.map(a => a.url)).toEqual(['/atlas/api/live', '/atlas/api/live?after=0&mark=m.1', '/atlas/api/live?after=0&mark=m.1']);
      expect(p.live.get().recent).toBeNull();
    }
  });

  it('a request for them that fails is made again after a pause, and any answer to it ends the interruption', async () => {
    const p = await start();
    await p.last().fail();
    expect(p.live.get()).toMatchObject({ phase: 'retrying', seq: 40 });
    await p.pass(1000);
    expect(requests(p, 3)).toBe('?after=0&mark=m.1');
    await p.last().answer({ build: 'one', reload: true });
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, recent: null });
    // Asked for again after the next load from the top.
    await p.last().answer({ build: 'one', reload: true });
    await p.pass(1000);
    await p.last().answer(top(41));
    expect(requests(p, 6)).toBe('?after=0&mark=m.1');
  });
});

// What such a page comes to, wherever it began, is in board-part.test.ts.
describe('the board\'s part of the ledger', () => {
  /** The answer to a load of it at seq `n`. */
  const part = (n: number, o: Record<string, unknown> = {}) =>
    ({ ...top(n), projection: boardProjection(replay(spec, events.slice(0, n))), recent: boardRecent(events.slice(0, n)), ...o });
  async function began(n: number): Promise<Page> {
    const p = page({ board: true, back: true });
    p.live.start();
    await settle();
    expect(requests(p, 1)).toBe('?view=board');
    await p.last().answer(part(n));
    return p;
  }

  it('comes with its last events; what follows is applied to it as to the whole', async () => {
    const p = page({ board: true, back: true });
    expect(p.live.get()).toMatchObject({ phase: 'connecting', part: true });
    const q = await began(40);
    expect(q.given).toHaveLength(1);
    expect(q.live.get()).toMatchObject({ phase: 'live', part: true, seq: 40, recent: { after: 0, events: events.slice(0, 40).map(boardEvent) } });
    // Not asked for the last events: they are there.
    expect(requests(q, 2)).toBe('?after=40&mark=m.1');
    await q.last().answer(more(40, 60));
    const s = q.live.get();
    expect(s).toMatchObject({ part: true, seq: 60, recent: { after: 0, events: [...events.slice(0, 40).map(boardEvent), ...events.slice(40, 60)] } });
    expect(jcs(boardProjection(s.projection!).groups)).toBe(jcs(boardProjection(replay(spec, events.slice(0, 60))).groups));
    expect(requests(q, 3)).toBe('?after=60&mark=m.1');
  });

  it('without its last events they are asked for, as after a load of the whole', async () => {
    const p = page({ board: true, back: true });
    p.live.start();
    await settle();
    await p.last().answer(top(40)); // an answer that knows of no view
    expect(p.live.get()).toMatchObject({ seq: 40, recent: null, part: true });
    expect(requests(p, 2)).toBe('?after=0&mark=m.1');
    await p.last().answer(more(0, 40));
    expect(p.live.get()).toMatchObject({ recent: { after: 0, events: events.slice(0, 40) }, part: true });
  });

  it('when the whole is wanted: what is shown stays until that is in, its last events too, and it is asked for from then on', async () => {
    const p = await began(40);
    p.fresh();
    p.live.whole();
    p.live.whole(); // once
    await settle();
    expect(requests(p, 3)).toBe('');
    expect(p.asked[1].init.signal.aborted).toBe(true);
    expect(p.fresh()).toEqual([]);
    await p.last().answer(top(40));
    expect(p.live.get()).toMatchObject({ phase: 'live', part: true, seq: 40, recent: { events: events.slice(0, 40).map(boardEvent) } });
    expect(jcs(p.live.get().projection)).toBe(textAt(40));
    expect(requests(p, 4)).toBe('?after=0&mark=m.1');
    await p.last().answer(more(0, 41));
    expect(p.live.get()).toMatchObject({ part: false, seq: 41, recent: { after: 0, events: events.slice(0, 41) } });
    expect(jcs(p.live.get().projection)).toBe(textAt(41));
    // A load from the top is of the whole now.
    await p.last().answer({ build: 'one', reload: true });
    await p.pass(1000); // a second load in a row is not at once
    expect(requests(p, 6)).toBe('');
  });

  it('when the whole is wanted and its last events cannot be had, those of the part do not stay', async () => {
    const p = await began(40);
    p.live.whole();
    await settle();
    await p.last().answer(top(40));
    await p.last().answer({ build: 'one', reload: true });
    expect(p.live.get()).toMatchObject({ phase: 'live', part: false, seq: 40, recent: null });

    const q = await began(40);
    q.live.whole();
    await settle();
    await q.last().fail();
    expect(q.live.get()).toMatchObject({ phase: 'retrying', part: true, seq: 40, recent: { events: events.slice(0, 40).map(boardEvent) } }); // the part is all there is
    await q.pass(1000);
    await q.last().answer(top(40));
    expect(q.live.get()).toMatchObject({ phase: 'live', part: true });
    await q.last().fail();
    expect(q.live.get()).toMatchObject({ phase: 'retrying', part: false, seq: 40, recent: null });
    expect(jcs(q.live.get().projection)).toBe(textAt(40));
  });

  it('when the whole is wanted before the first answer, or during a pause', async () => {
    const p = page({ board: true });
    p.live.start();
    await settle();
    p.live.whole();
    await settle();
    expect(requests(p, 2)).toBe('');
    await p.last().answer(top(3));
    expect(p.live.get()).toMatchObject({ phase: 'live', part: false, seq: 3 });

    const q = await began(40);
    await q.last().fail();
    expect(q.live.get().phase).toBe('retrying');
    q.live.whole();
    await settle();
    expect(requests(q, 3)).toBe('');
  });

  it('a server that does not know it (400) is asked for the whole at once; what is a 400 to any other request is a failure', async () => {
    const p = page({ board: true });
    p.live.start();
    await settle();
    await p.last().answer({ error: 'the query is empty, or after=<seq>&mark=<mark>, each once' }, 400);
    expect(p.given).toEqual([]);
    expect(requests(p, 2)).toBe('');
    await p.last().answer(top(40));
    expect(p.live.get()).toMatchObject({ phase: 'live', part: false, seq: 40 });

    const q = page();
    q.live.start();
    await settle();
    await q.last().answer({ error: 'no' }, 400);
    expect(q.live.get().phase).toBe('retrying');
  });

  it('an event that opens again a finding it leaves out is not applied: the part is loaded again', async () => {
    // Event 73 resolves DD-205 and event 75 corrects its registration.
    const p = await began(74);
    expect(Object.hasOwn(p.live.get().projection!.groups.main.findings, 'DD-205')).toBe(false);
    p.fresh();
    await p.last().answer(more(74, 75));
    await p.pass(1000); // a second load in a row is not at once
    expect(p.fresh()).toEqual([]); // what is shown stays until that is in
    expect(requests(p, 3)).toBe('?view=board');
    await p.last().answer(part(75));
    expect(p.live.get()).toMatchObject({ phase: 'live', part: true, seq: 75 });
    // A page with the whole applies it.
    const q = page();
    await q.begin(74);
    await q.last().answer(more(74, 75));
    expect(jcs(q.live.get().projection)).toBe(textAt(75));
  });
});

describe('an interruption', () => {
  it('is said with when it began, and the page asks again from its last seq after 1, 2, 5, 10, 30 and 30 seconds', async () => {
    expect(DELAYS).toEqual([1, 2, 5, 10, 30]);
    const p = page();
    await p.begin(40);
    const { projection } = p.live.get();
    await p.pass(7000);
    const began = p.now();
    await p.last().fail();
    let n = 2;
    for (const seconds of [1, 2, 5, 10, 30, 30]) {
      expect(p.live.get()).toMatchObject({ phase: 'retrying', since: began, seq: 40, topics: { status: FIRST } });
      expect(p.live.get().projection).toBe(projection);
      await p.pass(seconds * 1000 - 1);
      requests(p, n);
      await p.pass(1);
      expect(requests(p, ++n)).toBe('?after=40&mark=m.1');
      // A refused connection, or a server that cannot answer: both are failures.
      await (n % 2 ? p.last().fail() : p.last().answer({ error: 'not available now, ask again' }, 503));
    }
    // One snapshot for the whole of it.
    expect(p.given).toHaveLength(1);
    // The first answer ends it, and the next interruption begins with one second again.
    await p.pass(30_000);
    await p.last().answer(more(40, 41));
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, seq: 41 });
    expect(p.given).toHaveLength(2);
    await p.last().fail();
    expect(p.waits()).toEqual([1000]);
  });

  it('an empty answer ends it too', async () => {
    const p = page();
    await p.begin(40);
    await p.last().answer({}, 500);
    await p.pass(1000);
    await p.last().answer(nothing());
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, seq: 40 });
  });

  it('a 404 after an answer is one: the path was there before', async () => {
    const p = page();
    await p.begin(40);
    await p.last().answer({ error: 'not found' }, 404);
    expect(p.live.get()).toMatchObject({ phase: 'retrying', since: p.now(), seq: 40 });
    await p.pass(1000);
    expect(requests(p, 3)).toBe('?after=40&mark=m.1');
    await p.last().answer(more(40, 41));
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, seq: 41 });
  });

  it('a request without an answer, or whose answer does not come whole, counts as failed after 40 seconds', async () => {
    expect(TIMEOUT).toBe(40);
    const p = page();
    await p.begin(40);
    for (const stalled of [false, true]) {
      const n = p.asked.length;
      if (stalled) await p.last().stall();
      await p.pass(39_999);
      expect(p.last().init.signal.aborted).toBe(false);
      expect(p.live.get().phase).toBe('live');
      await p.pass(1);
      expect(p.last().init.signal.aborted).toBe(true);
      expect(p.live.get().phase).toBe('retrying');
      await p.pass(1000);
      expect(requests(p, n + 1)).toBe('?after=40&mark=m.1');
      await p.last().answer(nothing());
    }
    // An answer in time leaves no limit behind but its successor's.
    expect(p.waits()).toEqual([40_000]);
  });

  it('the network coming back ends the pause at once, and begins the delays again', async () => {
    const p = page();
    await p.begin(40);
    for (const seconds of [1, 2, 5]) {
      await p.last().fail();
      expect(p.waits()).toEqual([seconds * 1000]);
      if (seconds < 5) await p.pass(seconds * 1000);
    }
    await p.networkBack();
    expect(requests(p, 5)).toBe('?after=40&mark=m.1');
    // It leaves a waiting request alone.
    await p.networkBack();
    requests(p, 5);
    expect(p.last().init.signal.aborted).toBe(false);
    await p.last().fail();
    expect(p.waits()).toEqual([1000]);
  });
});

describe('when what is held is from', () => {
  // Nothing was heard since the page left the front, though the interruption is noticed only when it is back.
  const away = async () => {
    const p = page();
    await p.begin(40);
    await p.pass(20_000);
    await p.last().answer(nothing());
    const heard = p.now();
    expect(p.live.get().heard).toBeNull(); // live: an answer with nothing new gives no snapshot
    expect(p.given).toEqual([]);
    await p.pass(5000);
    await p.front(false);
    await p.pass(9 * 3_600_000);
    await p.front(true);
    return { p, heard };
  };

  it('is the last answer, not the moment the interruption was noticed, and stays until there is one', async () => {
    const { p, heard } = await away();
    await p.last().fail();
    expect(p.live.get()).toMatchObject({ phase: 'retrying', since: p.now(), heard, seq: 40 });
    await p.pass(1000);
    await p.last().fail();
    expect(p.live.get().heard).toBe(heard);
    await p.pass(2000);
    await p.last().answer(nothing());
    expect(p.live.get()).toMatchObject({ phase: 'live', since: null, heard: null });
    await p.last().fail();
    expect(p.live.get()).toMatchObject({ since: p.now(), heard: p.now() });
  });

  it('is the last answer of an expired login too', async () => {
    const { p, heard } = await away();
    await p.last().answer({ error: 'login required' }, 401);
    expect(p.live.get()).toMatchObject({ phase: 'expired', since: null, heard, seq: 40 });
  });

  it('is not said before there was an answer', async () => {
    const p = page();
    p.live.start();
    await settle();
    await p.last().fail();
    expect(p.live.get()).toMatchObject({ phase: 'retrying', since: p.now(), heard: null });
    await p.pass(1000);
    await p.last().answer({ error: 'login required' }, 401);
    expect(p.live.get()).toMatchObject({ phase: 'expired', heard: null });
  });
});

describe('the background', () => {
  it('ends the request at once and asks nothing, however long; in front again the page goes on at once from its last seq', async () => {
    const p = page();
    await p.begin(40);
    await p.front(false);
    expect(p.last().init.signal.aborted).toBe(true);
    await p.pass(3_600_000);
    requests(p, 2);
    expect(p.waits()).toEqual([]);
    await p.networkBack();
    requests(p, 2);
    // Not an interruption.
    expect(p.given).toEqual([]);
    expect(p.live.get().phase).toBe('live');
    await p.front(true);
    expect(requests(p, 3)).toBe('?after=40&mark=m.1');
    await p.last().answer(more(40, events.length));
    expect(jcs(p.live.get().projection)).toBe(sample.final);
  });

  it('ends a pause; in front again the page asks at once, and the delays begin again', async () => {
    const p = page();
    await p.begin(40);
    await p.last().fail();
    await p.pass(1000);
    await p.last().fail();
    expect(p.waits()).toEqual([2000]);
    await p.front(false);
    expect(p.waits()).toEqual([]);
    await p.pass(3_600_000);
    requests(p, 3);
    await p.front(true);
    expect(requests(p, 4)).toBe('?after=40&mark=m.1');
    expect(p.live.get().phase).toBe('retrying'); // until an answer
    await p.last().fail();
    expect(p.waits()).toEqual([1000]);
  });

  it('left and back before the request has ended is no interruption either', async () => {
    const p = page();
    await p.begin(40);
    void p.front(false);
    await p.front(true);
    expect(requests(p, 3)).toBe('?after=40&mark=m.1');
    expect(p.last().init.signal.aborted).toBe(false);
    expect(p.given).toEqual([]);
  });

  it('a page opened in the background loads once there, and so tells a newer server when it comes to the front', async () => {
    const p = page({ visible: false });
    p.live.start();
    await settle();
    expect(requests(p, 1)).toBe('');
    await p.last().answer(top(40));
    expect(p.live.get()).toMatchObject({ phase: 'live', seq: 40 });
    await p.pass(3_600_000);
    requests(p, 1);
    await p.front(true);
    expect(requests(p, 2)).toBe('?after=40&mark=m.1');
    await p.last().answer(nothing({ build: 'two' }));
    await p.pass(1000); // the server asks for a second load before anything followed the first
    expect(requests(p, 3)).toBe('');
    await p.last().answer(top(76, { build: 'two' }));
    expect(p.live.get()).toMatchObject({ seq: 76, stale: true });
  });

  it('a load that fails there is not tried again before the page is in front', async () => {
    const p = page({ visible: false });
    p.live.start();
    await settle();
    await p.last().fail();
    await p.pass(3_600_000);
    requests(p, 1);
    expect(p.waits()).toEqual([]);
    await p.front(true);
    expect(requests(p, 2)).toBe('');
  });
});

describe('what ends the channel', () => {
  const over = async (p: Page, phase: string, holds: object = { seq: 40, topics: { status: FIRST } }) => {
    await settle();
    const n = p.asked.length;
    expect(p.live.get()).toMatchObject({ phase, since: null, ...holds });
    expect(p.waits()).toEqual([]);
    await p.pass(3_600_000);
    await p.front(false);
    await p.front(true);
    await p.networkBack();
    p.live.start();
    await settle();
    requests(p, n);
    expect(p.live.get().phase).toBe(phase);
  };

  it('an expired login (401, or the redirect to the login): what was read stays, nothing more is asked', async () => {
    for (const [code, type] of [[401, 'basic'], [0, 'opaqueredirect']] as const) {
      const p = page();
      await p.begin(40);
      await p.last().answer({ error: 'login required' }, code, type);
      await over(p, 'expired');
    }
  });

  it('a server without the path (404 before any answer)', async () => {
    const p = page();
    p.live.start();
    await settle();
    await p.last().answer({ error: 'not found' }, 404);
    await over(p, 'off', { seq: null, topics: {} });
  });

  it('its own end: the request is given up and nothing more is asked', async () => {
    const p = page();
    await p.begin(40);
    p.live.start()();
    expect(p.last().init.signal.aborted).toBe(true);
    await over(p, 'live');
    expect(p.given).toEqual([]);
  });
});

describe('a load from the top again', () => {
  const again = async (body: unknown) => {
    const p = page();
    await p.begin(40);
    await p.last().answer(more(40, 41)); // the page has followed since its load
    p.fresh();
    const s = p.live.get();
    await p.last().answer(body);
    // At once, and until it is answered the page shows what it has, nothing of the answer it did not take.
    expect(requests(p, 4)).toBe('');
    expect(p.live.get()).toBe(s);
    return p;
  };

  it('when the server says so', async () => {
    const p = await again({ build: 'one', reload: true });
    await p.last().answer(top(events.length, { mark: 'n.1' }));
    expect(p.fresh()).toHaveLength(1);
    expect(p.live.get()).toMatchObject({ phase: 'live', seq: events.length, stale: false });
    expect(jcs(p.live.get().projection)).toBe(sample.final);
    expect(requests(p, 5)).toBe(`?after=${events.length}&mark=n.1`);
  });

  it('when the events do not continue what is held: another seq, another prev, one missing in the middle', async () => {
    await again(more(42, 44));
    await again(more(40, 44));
    await again(more(0, 0, { events: [{ ...events[41], prev: 'f'.repeat(64) }] }));
    await again(more(0, 0, { events: [events[41], events[43]] }));
  });

  it('when an answer cannot be read', async () => {
    await again('?');
    await again({ build: 'one', mark: 'm.1', events: [] }); // no topics
  });

  it('when the server has another version: the page is stale until the version it began with is back', async () => {
    const p = await again(more(41, 43, { build: 'two', topics: { other: 1 } }));
    await p.last().answer(top(43, { build: 'two' }));
    expect(p.live.get()).toMatchObject({ build: 'two', stale: true, seq: 43, topics: { status: FIRST } });
    expect(p.live.get().topics).not.toHaveProperty('other');
    await p.last().answer(more(43, 44, { build: 'two' }));
    expect(p.live.get()).toMatchObject({ stale: true, seq: 44 });
    await p.last().answer(more(44, 45, { build: 'one' }));
    await p.last().answer(top(45));
    expect(p.live.get()).toMatchObject({ build: 'one', stale: false, seq: 45 });
  });

  it('a server that asks for it after every load is asked less and less often', async () => {
    const p = page();
    await p.begin(40);
    let n = 2;
    for (const seconds of [1, 2, 5, 10, 30, 30]) {
      await p.last().answer({ build: 'one', reload: true });
      expect(p.waits()).toEqual([seconds * 1000]);
      requests(p, n);
      await p.pass(seconds * 1000);
      expect(requests(p, ++n)).toBe('');
      await p.last().answer(top(40));
      expect(requests(p, ++n)).toBe('?after=40&mark=m.1');
    }
    // Once an answer was followed, the next load is at once again.
    await p.last().answer(nothing());
    await p.last().answer({ build: 'one', reload: true });
    expect(requests(p, n + 2)).toBe('');
  });
});

describe('the topic `status` and what reads it', () => {
  // A variable specifier, as in pusher-status.test.ts: pusher.ts is typed for the browser only.
  const PUSHER = '../../src/data/pusher.ts';
  interface PusherModule {
    onStatus: (cb: (status: unknown) => void) => () => void;
    receiveStatus: (status: unknown) => void;
    newerData: (loaded: string | undefined, status: unknown) => boolean;
    refreshAction: (loaded: string | undefined, read: unknown, again?: boolean) => { kind: string; generatedAt?: string };
  }
  const fresh = async () => {
    vi.resetModules();
    return (await import(PUSHER)) as PusherModule;
  };
  const NEWER = status('2026-12-05T06:00:00Z');

  it('each new value goes the way of a status read: to who listens, and to who comes later', async () => {
    const { onStatus, receiveStatus, newerData } = await fresh();
    const p = page();
    const got: unknown[] = [];
    onStatus(s => got.push(s));
    const leave = onTopic(p.live, 'status', receiveStatus);
    await p.begin(40);
    expect(got).toEqual([FIRST]);
    await p.last().answer(more(40, 42)); // events alone are no status
    expect(got).toEqual([FIRST]);
    await p.last().answer(nothing({ mark: 'm.2', topics: { status: NEWER } }));
    expect(got).toEqual([FIRST, NEWER]);
    // The refresh button registers once the bundle is loaded: the newer bundle is not lost on it.
    const marks: boolean[] = [];
    onStatus(s => marks.push(newerData('2026-12-05T05:00:00Z', s)));
    expect(marks).toEqual([true]);
    leave();
    await p.last().answer(nothing({ mark: 'm.3', topics: { status: FIRST } }));
    expect(got).toEqual([FIRST, NEWER]);
  });

  it('a value that is there already is given when one begins to listen', async () => {
    const p = page();
    await p.begin(40);
    const got: unknown[] = [];
    onTopic(p.live, 'status', s => got.push(s));
    onTopic(p.live, 'none', s => got.push(s));
    expect(got).toEqual([FIRST]);
  });

  it('the refresh button reloads a page that has to load again, whatever its data; an expired login comes first', async () => {
    const { refreshAction } = await fresh();
    const same = { kind: 'ok', status: FIRST };
    const loaded = FIRST.current.generatedAt;
    expect(refreshAction(loaded, same)).toEqual({ kind: 'latest', generatedAt: loaded });
    expect(refreshAction(loaded, same, true)).toEqual({ kind: 'reload' });
    expect(refreshAction(loaded, { kind: 'expired' }, true)).toEqual({ kind: 'login' });
    expect(refreshAction(loaded, { kind: 'error' }, true)).toEqual({ kind: 'error' });
  });
});

describe('the real clock\'s wait', () => {
  afterEach(() => vi.useRealTimers());

  it('ends after its time, or as soon as it is called off, and leaves no timer', async () => {
    vi.useFakeTimers();
    const ended: string[] = [];
    const c = new AbortController();
    void timer(5000, new AbortController().signal).then(() => ended.push('time'));
    void timer(5000, c.signal).then(() => ended.push('called off'));
    await vi.advanceTimersByTimeAsync(4999);
    expect(ended).toEqual([]);
    c.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(ended).toEqual(['called off']);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(ended).toEqual(['called off', 'time']);
    await timer(5000, c.signal); // called off before it began
    expect(vi.getTimerCount()).toBe(0);
  });
});
