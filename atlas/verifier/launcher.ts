// The launcher as the verifier has it (koine/0.4/A02/T01, design rows 8 to 10): its socket (launcher/protocol.ts), in a directory of the
// owner's user that nobody else writes and only the verifier's user may besides search. The peer has to be that user, too, before a
// byte is sent. What it answers is checked, for that user's programs could be at the other end all the same: it can say that a command
// was done that was not, and nothing else (ADR-0072 decision 11). What is odd about one command or one session is that one's alone: a
// stop of another session is still to get there.
//
// No answer is no answer, as of the ledger agent (ledger.ts): `Unavailable`, and what was asked for may have been done.

import { lstatSync } from 'node:fs';
import path from 'node:path';
import { checkSocketDir } from '../ledger/agent/secrets.ts';
import { peerOf, type ReadPeer } from '../ledger/agent/socket.ts';
import type { Became, DoAnswer, Refusal, Request, SessionReport, State, SyncAnswer, Tuning } from '../launcher/protocol.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { askSocket } from './ledger.ts';
import { Unavailable } from './verifier.ts';

/** How long after it is handed over the launcher may still take a command: well before its answer is waited for no more. */
export const TAKE_MS = 10_000;
const DO_MS = 20_000, SYNC_MS = 5_000;

export type Handed = Omit<Request & { op: 'do' }, 'op'>;
/** Both throw Unavailable. */
export interface Launcher {
  sync(r: Omit<Request & { op: 'sync' }, 'op'>): Promise<SyncAnswer>;
  /** A refusal says that nothing was done: the two programs do not understand each other. */
  do(r: Handed): Promise<DoAnswer | Refusal>;
}

/** What the site takes (deploy/atlas_server/commands.py): for one thing beyond that it refuses the whole report. */
export const TAKEN = {
  WORD: /^[a-z][a-z-]{0,31}$/, DETAIL: /^[a-z0-9][a-z0-9.-]{0,31}$/, MODEL: /^[!-~]{1,64}$/, SESSION: /^[0-9a-f]{8}$/, TASK: /^[a-z][a-z0-9-]*\/[0-9]+\.[0-9]+\/[A-Z][0-9]{2}\/T[0-9]{2}$/,
  STATUSES: new Set<unknown>(['stopped', 'opening', 'idle', 'shell', 'busy', 'waiting', 'unread', 'other'] satisfies SessionReport['status'][]),
  SESSIONS: 50,
};
const fits = (pattern: RegExp, v: unknown): v is string => typeof v === 'string' && pattern.test(v);

const STATES = new Set<unknown>(['received', 'sending', 'delivered', 'not-sent', 'done', 'not-followed', 'no-report', 'merged', 'not-done', 'unknown'] satisfies State[]);
/** What it says of a command, without what is no word of its; undefined where it names no state. */
function becameOf(v: unknown): Became | undefined {
  if (!isObj(v) || !STATES.has(v.state)) return undefined;
  const { state, reason, detail, over } = v;
  return { state, ...(fits(TAKEN.WORD, reason) && { reason }), ...(fits(TAKEN.DETAIL, detail) && { detail }), ...(over === true && { over }) } as Became;
}
const tuningOf = (v: unknown): Tuning => {
  const { model, effort, ultracode } = isObj(v) ? v : {};
  return { model: fits(TAKEN.MODEL, model) ? model : null, effort: fits(TAKEN.WORD, effort) ? effort : null, ultracode: typeof ultracode === 'boolean' ? ultracode : null };
};
/** A session as the site may have it; none where it is not said which one it is, of what task and in which account. */
function sessionOf(v: unknown): SessionReport[] {
  if (!isObj(v) || !fits(TAKEN.SESSION, v.session) || !fits(TAKEN.TASK, v.task) || !(Number.isInteger(v.account) && (v.account as number) >= 1 && (v.account as number) <= 9)) return [];
  const { session, task, account, status } = v;
  return [{
    session, task, account: account as number, status: TAKEN.STATUSES.has(status) ? (status as SessionReport['status']) : 'unread', dialog: v.dialog === true,
    asked: tuningOf(v.asked), actual: tuningOf(v.actual), otherVersion: v.otherVersion === true, oldChannel: v.oldChannel === true,
  }];
}
/** Its number of lines is asked for again (`line`), and the launcher takes none below 1. */
const isPlace = (v: unknown): boolean => isObj(v) && typeof v.id === 'string' && Number.isSafeInteger(v.lines) && (v.lines as number) > 0 && typeof v.last === 'string' && (v.line === undefined || v.line === null || typeof v.line === 'string');
const isSync = (v: SyncAnswer): boolean =>
  v.ok && typeof v.process === 'string' && isPlace(v.journal) && Array.isArray(v.sessions) && Array.isArray(v.paused) && isObj(v.commands);
/** What says that nothing was done: the two programs do not understand each other, or the launcher answers another user. */
const FAULTS = new Set(['bad-request', 'too-large']), PEER = new Set(['peer-uid', 'peer-unknown']);

const notTaken = (a: { ok: boolean; code?: string }): string | undefined => (!a.ok && PEER.has(a.code!) ? `it does not take the user that asks (${a.code})` : undefined);

export interface LauncherSocketOptions {
  readPeer: ReadPeer;
  log?: (line: string) => void;
}

export class LauncherSocket implements Launcher {
  private readonly socket: string;
  private readonly o: LauncherSocketOptions;
  private said = '';

  constructor(socket: string, o: LauncherSocketOptions) {
    this.socket = socket;
    this.o = o;
  }

  async sync(r: Parameters<Launcher['sync']>[0]): Promise<SyncAnswer> {
    const a = await this.ask<SyncAnswer>({ op: 'sync', ...r }, SYNC_MS);
    if (!isSync(a)) this.none(notTaken(a) ?? (a as unknown as Partial<Refusal>).reason ?? 'its answer is not one to sync');
    this.said = '';
    const said = a.commands as Record<string, unknown>;
    return {
      ...a, sessions: a.sessions.flatMap(sessionOf), paused: a.paused.filter(t => fits(TAKEN.TASK, t)),
      commands: Object.fromEntries(r.commands.map(d => [d, isObj(said[d]) && said[d].state === 'none' ? { state: 'none' } : becameOf(said[d]) ?? { state: 'unknown' }])),
    };
  }

  async do(r: Handed): Promise<DoAnswer | Refusal> {
    const a = await this.ask<DoAnswer | Refusal>({ op: 'do', ...r }, DO_MS);
    const became = a.ok ? becameOf(a) : undefined, peer = notTaken(a);
    if (became) return { ok: true, ...became };
    if (!a.ok && (a.code === 'late' || (a.code === 'wait' && fits(TAKEN.WORD, a.why)))) return a;
    if (!a.ok && FAULTS.has(a.code)) return { ok: false, code: 'bad-request', reason: String((a as Refusal).reason) };
    if (peer === undefined) return this.none('its answer is not one to do');
    // As one that came too late: it has not taken it, and is asked again.
    this.note(peer);
    return { ok: false, code: 'late' };
  }

  private note(why: string): void {
    if (why !== this.said) this.o.log?.(`no answer from the launcher: ${why}`);
    this.said = why;
  }
  private none(why: string): never {
    this.note(why);
    throw new Unavailable(why);
  }

  private async ask<T extends { ok: boolean }>(request: Record<string, unknown>, ms: number): Promise<T> {
    try {
      const dir = path.dirname(this.socket), { uid, mode } = lstatSync(dir);
      checkSocketDir(dir, uid, undefined, 'the launcher\'s');
      if ((mode & 0o007) !== 0) throw new Error(`${dir} has mode ${(mode & 0o777).toString(8)}: others may read or search it`);
      return await askSocket<T>(this.socket, request, ms, c => {
        const peer = peerOf(c, this.o.readPeer).uid;
        if (peer !== uid) throw new Error(`uid ${peer} is at the socket, and its directory is uid ${uid}'s`);
      });
    } catch (e) {
      return this.none((e as Error).message);
    }
  }
}
