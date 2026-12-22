// The ledger agent's side of the server's ledger paths (atlas/deploy/README.md, Ledger): post events,
// read a lease quote, read the events after a seq; and, for the rebuild (ledger/rebuild.ts), post
// stored events with their seq, prev and hash into an empty ledger (`"rebuild": true`).
// `Unreachable` is homelab not answering (no connection, a timeout, an answer whose body does not come
// whole, or a 5xx: the store failed or the ledger is broken) — the agent then queues; any other answer is
// the server's word on the events. A body that came whole and is not JSON is an answer of something else
// than the server (which gives every body's length): an error, not `Unreachable`, since a gateway that
// answers a page every time would otherwise fill the queue with nothing said (koine/0.3/A05/T10 D2).
//
// The ledger token travels in a header, so the URL must be https, or http on the loopback only.
// After an unreachable answer the client backs off: for `backoffMs` every call is unreachable at
// once, without a connection, so an offline agent answers sessions quickly.

import type { LedgerEvent } from '../../shared/ledger/projection.ts';

/**
 * No answer, or not the whole of one. `sent`: the request may have reached the server, so what it hands over may be
 * done there (a time limit, a connection lost, an answer cut off, a 5xx); false when it went nowhere (no connection
 * made, or none tried while the client backs off).
 */
export class Unreachable extends Error {
  constructor(message: string, readonly sent = false) {
    super(message);
  }
}

export interface PostResult { index: number; id?: string; status: number; seq?: number; hash?: string; error?: string; rolledBack?: boolean; skipped?: boolean }
export interface PostAnswer { status: number; results: PostResult[]; seq: number; hash: string; error?: string }
export interface Quote { prefix: string; mode: string; from: number; until: number | null; expect: number }

export interface LedgerServer {
  post(events: readonly Record<string, unknown>[]): Promise<PostAnswer>;
  /** Post stored events that continue the server's chain (seq, prev and hash kept). */
  rebuild?(events: readonly Record<string, unknown>[]): Promise<PostAnswer>;
  quote(prefix: string, mode: string): Promise<Quote>;
  after(seq: number): Promise<{ seq: number; events: LedgerEvent[] }>;
}

export interface HttpOptions {
  timeoutMs?: number;
  backoffMs?: number;
  fetch?: typeof fetch;
  now?: () => number;
}

const LOOPBACK = new Set(['127.0.0.1', '[::1]', 'localhost']);

/** Throws unless the URL is https, or http on the loopback. */
export function checkServerUrl(base: string): URL {
  const u = new URL(base);
  if (u.protocol === 'https:' || (u.protocol === 'http:' && LOOPBACK.has(u.hostname))) return u;
  throw new Error(`the ledger server ${base} is neither https nor on the loopback: the token would travel in clear`);
}

/** Whether a failed fetch made no connection (refused, no address, no route): the request did not go out. */
function notConnected(e: unknown): boolean {
  const cause = (e as { cause?: { errors?: unknown } }).cause;
  const each = (Array.isArray(cause?.errors) ? cause.errors : [cause]) as ({ code?: unknown; syscall?: unknown } | undefined)[];
  return each.length > 0 && each.every(x => x?.syscall === 'connect' || x?.syscall === 'getaddrinfo' || x?.code === 'UND_ERR_CONNECT_TIMEOUT');
}

/** The server at `base` (the upload port's URL), with the ledger token. */
export function httpServer(base: string, token: string, o: HttpOptions = {}): LedgerServer {
  checkServerUrl(base);
  const timeoutMs = o.timeoutMs ?? 5000;
  const backoffMs = o.backoffMs ?? 30000;
  const get = o.fetch ?? fetch;
  const now = o.now ?? Date.now;
  let downUntil = 0;
  async function call(method: string, path: string, body?: unknown): Promise<{ status: number; value: Record<string, unknown> }> {
    if (now() < downUntil) throw new Unreachable('the ledger server did not answer a moment ago');
    let res: Response | undefined;
    let text = '';
    try {
      res = await get(new URL(path, base), {
        method,
        headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      // The time limit covers the body too: an answer is one when the whole of it is here (DD-460).
      if (res.status < 500) text = await res.text();
    } catch (e) {
      downUntil = now() + backoffMs;
      throw new Unreachable(`the ledger server ${res ? 'did not send the whole of its answer' : 'does not answer'}: ${(e as Error).message}`, !notConnected(e));
    }
    if (res.status >= 500) {
      downUntil = now() + backoffMs;
      throw new Unreachable(`the ledger server answers ${res.status}`, true);
    }
    downUntil = 0;
    return { status: res.status, value: JSON.parse(text) as Record<string, unknown> };
  }
  return {
    async post(events) {
      const { status, value } = await call('POST', '/api/ledger/events', { events });
      return { status, results: (value.results as PostResult[]) ?? [], seq: value.seq as number, hash: value.hash as string, error: value.error as string | undefined };
    },
    async rebuild(events) {
      const { status, value } = await call('POST', '/api/ledger/events', { events, rebuild: true });
      return { status, results: (value.results as PostResult[]) ?? [], seq: value.seq as number, hash: value.hash as string, error: value.error as string | undefined };
    },
    async quote(prefix, mode) {
      const { status, value } = await call('POST', '/api/ledger/lease', { prefix, mode });
      if (status !== 200) throw new Error(`the lease quote is refused (${status}): ${String(value.error)}`);
      return value as unknown as Quote;
    },
    async after(seq) {
      const { status, value } = await call('GET', `/api/ledger/wait?after=${seq}&timeout=0`);
      if (status !== 200) throw new Error(`reading the events after ${seq} is refused (${status}): ${String(value.error)}`);
      return value as unknown as { seq: number; events: LedgerEvent[] };
    },
  };
}
