// The ledger agent's side of the server's ledger paths (atlas/deploy/README.md, Ledger): post events,
// read a lease quote, read the events after a seq; and, for the rebuild (ledger/rebuild.ts), post
// stored events with their seq, prev and hash into an empty ledger (`"rebuild": true`).
// `Unreachable` is homelab not answering (no connection, a timeout, or a 5xx: the store failed or
// the ledger is broken) — the agent then queues; any other answer is the server's word on the events.
//
// The ledger token travels in a header, so the URL must be https, or http on the loopback only.
// After an unreachable answer the client backs off: for `backoffMs` every call is unreachable at
// once, without a connection, so an offline agent answers sessions quickly.

import type { LedgerEvent } from '../../shared/ledger/projection.ts';

export class Unreachable extends Error {}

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
    let res: Response;
    try {
      res = await get(new URL(path, base), {
        method,
        headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      downUntil = now() + backoffMs;
      throw new Unreachable(`the ledger server does not answer: ${(e as Error).message}`);
    }
    if (res.status >= 500) {
      downUntil = now() + backoffMs;
      throw new Unreachable(`the ledger server answers ${res.status}`);
    }
    downUntil = 0;
    const value = (await res.json()) as Record<string, unknown>;
    return { status: res.status, value };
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
