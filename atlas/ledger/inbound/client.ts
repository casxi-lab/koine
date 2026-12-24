// The ledger agent's side of the server's run table (koine/0.4/A00/T00 D2 and D3; atlas/deploy/README.md,
// GitHub's events): post the rows the backfill read (backfill.ts), and wait for the rows that change (wake.ts).
//
// A client of its own, not agent/server.ts's: a request the server holds for a minute would run into the 5
// seconds of that one, and its back-off after a failure would keep the sessions' writes from the server, as
// theirs would keep these. This one remembers nothing; who asks decides when to ask again.
//
// The ledger token travels in a header, so the URL must be https, or http on the loopback only.

import { checkServerUrl } from '../agent/server.ts';

/** One object as GitHub's REST API gives it, cut to the fields the server uses. */
export interface GivenRow { kind: string; repo: string; value: unknown }
/** The run table's name, another one once the table was lost, and the cursor of its last change. */
export interface TableAt { table: string; cursor: number }
/** A row of the run table; its other fields are its kind's. */
export interface TableRow { kind: string; repo: string; cursor: number; [field: string]: unknown }
/** `reset`: the table is another one, or behind `at`: anything may have changed. */
export interface Waited extends TableAt { rows?: TableRow[]; more?: boolean; reset?: boolean }

/** The server refused, or gave no answer, or not the whole of one (`status` undefined). `row`: which row it refused, from 1, when it took none for the sake of that one. */
export class InboundError extends Error {
  constructor(message: string, readonly status?: number, readonly row?: number) {
    super(message);
  }
}

/** The row an answer names; none when its repository is not in the server's list, for then every row of it is wrong. */
function rowNamed(error: string): number | undefined {
  const m = /^row ([0-9]+): (?!the repository is not in )/.exec(error);
  return m ? Number(m[1]) : undefined;
}

export interface InboundServer {
  /** Store the rows, all or none. */
  fill(rows: readonly GivenRow[]): Promise<TableAt & { changed: number }>;
  /** The rows of `kinds` changed after `at`, held up to `seconds` for the first; without `at`, where the table is now. */
  wait(at: TableAt | undefined, kinds: readonly string[], seconds: number, signal: AbortSignal): Promise<Waited>;
}

/** Why a request got no answer: a failed fetch says it in its cause. */
export function noAnswerReason(e: unknown): string {
  const cause = (e as { cause?: { code?: unknown; message?: unknown } }).cause;
  return String(cause?.code ?? cause?.message ?? (e as Error).message);
}

/** The server at `base` (the upload port's URL), with the ledger token. `limitMs`: for an answer, besides the time a wait is held. */
export function inboundServer(base: string, token: string, limitMs = 15_000): InboundServer {
  checkServerUrl(base);
  async function call<T>(path: string, signal: AbortSignal, body?: unknown): Promise<T> {
    let status: number;
    let text: string;
    try {
      const r = await fetch(new URL(path, base), {
        method: body === undefined ? 'GET' : 'POST', signal,
        headers: { authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      status = r.status;
      text = await r.text();
    } catch (e) {
      throw new InboundError(`the server does not answer: ${noAnswerReason(e)}`);
    }
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      // a gateway's own page, which says nothing more than its status
    }
    if (status !== 200) {
      const error = (value as { error?: unknown } | undefined)?.error;
      const said = typeof error === 'string' ? error.slice(0, 200) : undefined;
      throw new InboundError(`the server answers ${status}${said === undefined ? '' : `: ${said}`}`, status, status === 400 && said !== undefined ? rowNamed(said) : undefined);
    }
    if (typeof (value as TableAt | undefined)?.table !== 'string') throw new InboundError('the server\'s answer names no run table');
    return value as T;
  }
  return {
    fill: rows => call('/api/inbound/rows', AbortSignal.timeout(limitMs), { rows }),
    wait: (at, kinds, seconds, signal) => call(
      `/api/inbound/wait${at === undefined ? '' : `?table=${at.table}&after=${at.cursor}&kinds=${kinds.join(',')}&timeout=${seconds}`}`,
      AbortSignal.any([signal, AbortSignal.timeout(limitMs + (at === undefined ? 0 : seconds * 1000))]),
    ),
  };
}
