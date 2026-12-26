// The browser's side of GET /api/live (atlas/deploy/README.md, Following the ledger): loads the ledger's
// projection and the topics once from the top, then asks again and again with the seq and the mark it
// holds, and applies the events that come with the projection code the server shares (applyEvent), so
// that an open page holds what a page loaded now would.
//
// - The state is one immutable snapshot, for useSyncExternalStore: an answer replaces it at most once, and
//   a snapshot given out never changes (the events are applied to a copy of its projection).
// - The events must continue what is held: each one's seq is the next and its prev the hash held. Anything
//   else, `reload`, or another `build` (the server's version, whose ledger spec may differ) is not taken:
//   the next request loads from the top, and what is shown stays until it is answered.
// - Once a load from the top is shown, one request goes back RECENT events: the pages read from them when
//   something happened, which the projection does not keep. They are taken when they end in the head held;
//   else the page goes on without them, and asks again after an ordinary answer, BACK times in all.
// - With `board` the loads from the top bring the board's part of the ledger alone (`view=board`), the last events with
//   it. What follows comes whole and is applied to that part as to the whole, but for an event about a finding that the
//   part leaves out, for being settled, and that the event opens again (`opens`): what it was is not known here, so the
//   part is loaded again. `whole()` asks for the whole ledger from then on; what is shown stays until that is in, its last
//   events too. A server that does not know the view (400) gives the whole at once.
// - A request that fails, or has no answer after TIMEOUT, is an interruption: the next one follows after the
//   next of DELAYS and carries the last seq, so nothing is loaded again. The server's Retry-After is not
//   read: the delays are the page's own.
// - A page in the background asks nothing; back in front it goes on at once. Only the first request is made
//   there too: its answer says which version of the server the page began with, and a page opened in the
//   background may come to the front much later. The network coming back ends a pause.
// - An expired login ends the channel and is said, without leaving the page. A server without this path (404
//   before any answer) ends it silently; a 404 later is an interruption, as when an older server or a
//   gateway stands in for a while.
//
// Nothing here touches the window or the document: the network, the clock and the page's visibility are
// given (./live-site.ts gives the browser's), so that the tests run it without waiting.

import { applyEvent, cloneProjection, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';

/** Seconds before the next request after one, two, … failures in a row; the last one from then on. */
export const DELAYS = [1, 2, 5, 10, 30] as const;
/** Seconds without an answer after which a request counts as failed; the server holds one for 25. */
export const TIMEOUT = 40;
/** How many of the last events are held; the server gives as many in one answer (BATCH in deploy/atlas_server/live.py). */
export const RECENT = 500;
/** How often they are asked for after a load from the top, until they are there. */
export const BACK = 3;
/** The query of a load from the top that brings the board's part. */
const BOARD = '?view=board';

export type LivePhase =
  /** No answer yet. */
  | 'connecting'
  | 'live'
  /** Interrupted since `since`; what is held is the last that was read. */
  | 'retrying'
  /** The login has expired: nothing more is asked. */
  | 'expired'
  /** The server has no such path: nothing more is asked. */
  | 'off';

export interface LiveState {
  readonly phase: LivePhase;
  /** When the interruption began (milliseconds, `now`'s), in phase `retrying`. */
  readonly since: number | null;
  /**
   * When the last answer that was taken came, which is from when what is held is, in the phases `retrying` and
   * `expired`; null when there was none. It may be long before `since`: a page in the background asks nothing. Null
   * while the channel is live, so that an answer with nothing new gives no snapshot.
   */
  readonly heard: number | null;
  /** The server's version in the last load from the top. */
  readonly build: string | null;
  /** The server's version is no longer the one this page began with: the page itself is an older one. */
  readonly stale: boolean;
  /** The ledger's head as held: its seq, its hash and when that event happened. Null without a ledger. */
  readonly seq: number | null;
  readonly hash: string | null;
  readonly at: string | null;
  readonly projection: Projection | null;
  /** What the projection was made with. */
  readonly spec: LedgerSpec | null;
  /** The last events up to the head, those after the seq `after`; null when they could not be had. */
  readonly recent: { readonly after: number; readonly events: readonly LedgerEvent[] } | null;
  /** Of the ledger only the board's part is held (or some of it still): enough for the board and the overview, and for no other page. */
  readonly part: boolean;
  /** The facts outside the ledger, by name, each with its current value. */
  readonly topics: Readonly<Record<string, unknown>>;
}

/** What of a fetch answer is read. */
export interface LiveResponse {
  type: string;
  status: number;
  ok: boolean;
  json(): Promise<unknown>;
}

export interface LiveOptions {
  /** fetch; it must reject when `signal` is aborted, also while the body is read. */
  fetch(url: string, init: { headers: Record<string, string>; redirect: 'manual'; cache: 'no-store'; signal: AbortSignal }): Promise<LiveResponse>;
  /** The site's base path, ending in "/". */
  base: string;
  /** Resolves after `ms`, or as soon as `signal` is aborted (`timer` below). */
  wait(ms: number, signal: AbortSignal): Promise<void>;
  now(): number;
  /** Whether the page is in front, and a call for each change. */
  visible: { get(): boolean; subscribe(cb: () => void): () => void };
  /** A call each time the network is back. */
  online(cb: () => void): () => void;
  /** Begin with the board's part of the ledger. */
  board?: boolean;
}

export interface Live {
  get(): LiveState;
  subscribe(cb: () => void): () => void;
  /** Begin; a second call changes nothing. Returns what ends it for good. */
  start(): () => void;
  /** Hold the whole ledger from now on; without `board`, and at a second call, this changes nothing. */
  whole(): void;
}

/** An answer: a load from the top (with a ledger: seq, hash, at, spec, projection; of the board's part also recent), or what follows (events, reload). */
interface Answer {
  build: string;
  mark: string;
  topics: Record<string, unknown>;
  seq?: number;
  hash?: string;
  at?: string | null;
  spec?: LedgerSpec;
  projection?: Projection;
  recent?: { after: number; events: LedgerEvent[] };
  events?: LedgerEvent[];
  reload?: boolean;
}

/** `whole`: the server does not know the board's part. */
type Got = { kind: 'answer'; value: Answer } | { kind: 'expired' | 'off' | 'whole' | 'failed' | 'left' };

/** Why a request was ended here: the page went to the background, or the channel ended. Not a failure. */
const LEFT = 'left';

const BEGINNING: LiveState = {
  phase: 'connecting', since: null, heard: null, build: null, stale: false, seq: null, hash: null, at: null, projection: null,
  spec: null, recent: null, part: false, topics: {},
};

/** The state a load from the top gives, after `before`; `first`: the server's version this page began with, `part`: whether it was asked for the board's part. */
function loaded(a: Answer, first: string, before: LiveState, part: boolean): LiveState {
  const recent = part && a.recent && a.recent.after + a.recent.events.length === a.seq ? a.recent : null;
  // The whole in the place of the part: the last events of the part stay until those of the whole are in, or the page
  // would say for a moment that it has none.
  const kept = !part && before.part && before.hash === a.hash && a.seq ? before.recent : null;
  return {
    phase: 'live', since: null, heard: null, build: a.build, stale: a.build !== first,
    seq: a.seq ?? null, hash: a.hash ?? null, at: a.at ?? null,
    // The copy's maps have no prototype, as those of a replay: a parsed answer's have one.
    projection: a.projection ? cloneProjection(a.projection) : null,
    spec: a.spec ?? null, recent: recent ?? kept, part: part || kept !== null,
    topics: { ...a.topics },
  };
}

/** Whether the event opens a finding again, or corrects its registration, that is not among those held. */
const opens = (p: Projection, e: LedgerEvent): boolean =>
  (e.type === 'finding.reopen' || (e.type === 'finding.open' && e.corrects !== undefined)) && !Object.hasOwn(p.groups.main.findings, e.subject);

/** The state after the events and topics of an answer (the same object when it brought nothing), or null when they do not continue it. */
function followed(s: LiveState, a: Answer): LiveState | null {
  if (a.reload || a.build !== s.build) return null;
  const events = a.events ?? [];
  let { seq, hash, at, projection, recent } = s;
  if (events.length > 0) {
    const { spec } = s;
    if (!spec || !projection || seq === null) return null;
    for (const e of events) {
      if (e.seq !== seq + 1 || e.prev !== hash) return null;
      seq = e.seq;
      hash = e.hash as string;
      at = e.at as string;
    }
    projection = cloneProjection(projection);
    for (const e of events) {
      if (s.part && opens(projection, e)) return null;
      applyEvent(spec, projection, e);
    }
    if (recent) {
      const all = [...recent.events, ...events].slice(-RECENT);
      recent = { after: seq - all.length, events: all };
    }
  }
  const changed = Object.keys(a.topics).length > 0;
  if (events.length === 0 && !changed && s.phase === 'live') return s;
  return { ...s, phase: 'live', since: null, heard: null, seq, hash, at, projection, recent, topics: changed ? { ...s.topics, ...a.topics } : s.topics };
}

/** The state after an answer with the events after `after`, an earlier seq than the one held; null when they do not lead to the head held. */
function lookedBack(s: LiveState, after: number, a: Answer): LiveState | null {
  const all = a.events ?? [];
  const count = (s.seq ?? 0) - after;
  const events = all.slice(0, count);
  const chained = events.every((e, i) => e.seq === after + i + 1 && (i === 0 || e.prev === events[i - 1].hash));
  if (events.length < count || !chained || events[count - 1].hash !== s.hash) return null;
  // Those that came since the load follow as in any answer.
  return followed({ ...s, recent: { after, events } }, { ...a, events: all.slice(count) });
}

export function createLive(o: LiveOptions): Live {
  let board = o.board ?? false; // whether a load from the top asks for the board's part
  let state: LiveState = { ...BEGINNING, part: board };
  const listeners = new Set<() => void>();
  const put = (next: LiveState) => {
    if (next === state) return;
    state = next;
    listeners.forEach(l => l());
  };

  let first: string | undefined; // the server's version in the first answer
  let mark = '';
  let held = false; // false: the next request loads from the top
  let back = 0; // how often the last events may still be asked for
  let looking = false; // true: the next request asks for them
  let heard: number | null = null; // when the last answer that was taken came
  let loads = 0; // loads from the top since an answer was last followed
  let failures = 0; // in a row
  let started = false;
  let ended = false;
  let turns = 0; // how often what is to be asked for has changed meanwhile
  let request: AbortController | undefined;
  let pause: AbortController | undefined;
  let shown: (() => void) | undefined;
  let leave: (() => void)[] = [];

  async function ask(query: string): Promise<Got> {
    const c = (request = new AbortController());
    const limit = new AbortController();
    void o.wait(TIMEOUT * 1000, limit.signal).then(() => {
      if (!limit.signal.aborted) c.abort();
    });
    try {
      const res = await o.fetch(`${o.base}api/live${query}`, {
        // 'manual' keeps the login's redirect visible, as in ./bundle.ts.
        headers: { accept: 'application/json' }, redirect: 'manual', cache: 'no-store', signal: c.signal,
      });
      if (res.type === 'opaqueredirect' || res.status === 401) return { kind: 'expired' };
      if (res.status === 404 && first === undefined) return { kind: 'off' };
      if (res.status === 400 && query === BOARD) return { kind: 'whole' };
      if (!res.ok) return { kind: 'failed' };
      return { kind: 'answer', value: (await res.json()) as Answer };
    } catch {
      return { kind: c.signal.reason === LEFT ? 'left' : 'failed' };
    } finally {
      limit.abort();
      request = undefined;
    }
  }

  /** Take an answer into the state; false when it cannot be: unreadable, or not a continuation. */
  function take(a: Answer): boolean {
    let next: LiveState | null;
    try {
      if (held) next = followed(state, a);
      else next = typeof a.build === 'string' ? loaded(a, (first ??= a.build), state, board) : null;
    } catch {
      next = null;
    }
    if (!next) return false;
    if (!held) back = next.projection !== null && next.seq && !(board && next.recent) ? BACK : 0;
    looking = back > 0;
    heard = o.now();
    mark = a.mark;
    put(next);
    return true;
  }

  /** Take the last events, or go on without them for now: this never loads from the top again, the next answer says if that is due. */
  function takeBack(after: number, a: Answer): void {
    let next: LiveState | null = null;
    try {
      next = lookedBack(state, after, a);
    } catch {
      // Not readable: none.
    }
    back = next ? 0 : back - 1;
    if (next) {
      heard = o.now();
      mark = a.mark;
      return put({ ...next, part: board });
    }
    const rest = unkept();
    put(rest.phase === 'live' ? rest : { ...rest, phase: 'live', since: null, heard: null });
  }

  /** The state once the whole is in and its last events could not be had: those of the part, which are cut, do not stay for longer. */
  const unkept = (): LiveState => (held && !board && state.part ? { ...state, recent: null, part: false } : state);

  /** The n-th delay (from 0), shorter when the page or the network comes back meanwhile. */
  async function rest(n: number): Promise<void> {
    pause = new AbortController();
    await o.wait(DELAYS[Math.min(n, DELAYS.length - 1)] * 1000, pause.signal);
    pause = undefined;
  }

  async function run(): Promise<void> {
    for (let begun = false; !ended; begun = true) {
      if (begun && !o.visible.get()) {
        await new Promise<void>(resolve => (shown = resolve));
        failures = 0;
        continue;
      }
      const after = looking ? Math.max(0, (state.seq ?? 0) - RECENT) : (state.seq ?? 0);
      const turn = turns;
      const got = await ask(held ? `?after=${after}&mark=${encodeURIComponent(mark)}` : board ? BOARD : '');
      if (got.kind === 'left' || turn !== turns) continue;
      if (got.kind === 'whole') {
        board = false;
        continue;
      }
      if (got.kind === 'expired' || got.kind === 'off') {
        end();
        return put({ ...unkept(), phase: got.kind, since: null, heard });
      }
      if (got.kind === 'answer') {
        if (looking) {
          looking = false;
          failures = 0;
          takeBack(after, got.value);
          continue;
        }
        if (take(got.value)) {
          failures = 0;
          loads = held ? 0 : loads + 1;
          held = true;
          continue;
        }
        if (held) {
          // Load from the top, at once; but a server that asks for it again right after a load would be
          // asked for the whole projection without a pause.
          held = false;
          if (loads > 0) await rest(loads - 1);
          continue;
        }
      }
      if (state.phase !== 'retrying') put({ ...unkept(), phase: 'retrying', since: o.now(), heard });
      await rest(failures++);
    }
  }

  function end(): void {
    ended = true;
    for (const off of leave.splice(0)) off();
    request?.abort(LEFT);
    pause?.abort();
    shown?.();
  }

  return {
    get: () => state,
    subscribe(cb) {
      listeners.add(cb);
      return () => void listeners.delete(cb);
    },
    start() {
      if (!started) {
        started = true;
        leave = [
          o.visible.subscribe(() => {
            if (o.visible.get()) return shown?.();
            request?.abort(LEFT);
            pause?.abort();
          }),
          o.online(() => {
            failures = 0;
            pause?.abort();
          }),
        ];
        void run();
      }
      return end;
    },
    whole() {
      if (!board) return;
      board = held = looking = false;
      back = loads = 0;
      turns++;
      request?.abort(LEFT);
      pause?.abort();
    },
  };
}

/** `wait` on the real clock. */
export function timer(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(t);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const t = setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}

/** `cb` with a topic's value now and each time the server sends another; returns what ends it. */
export function onTopic<T>(live: Pick<Live, 'get' | 'subscribe'>, name: string, cb: (value: T) => void): () => void {
  let seen: unknown;
  const look = () => {
    const value = live.get().topics[name];
    if (value === undefined || value === seen) return;
    seen = value;
    cb(value as T);
  };
  look();
  return live.subscribe(look);
}
