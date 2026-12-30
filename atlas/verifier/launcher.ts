// The launcher as the verifier has it (koine/0.4/A02/T01, design rows 8 to 10): its socket (launcher/protocol.ts), in a directory of the
// owner's user that nobody else writes and only the verifier's user may besides search. The peer has to be that user, too, before a
// byte is sent. What it answers is checked, for that user's programs could be at the other end all the same: it can say that a command
// was done that was not, and nothing else (ADR-0072 decision 11).
//
// No answer is no answer, as of the ledger agent (ledger.ts): `Unavailable`, and what was asked for may have been done.

import { lstatSync } from 'node:fs';
import path from 'node:path';
import { checkSocketDir } from '../ledger/agent/secrets.ts';
import { peerOf, type ReadPeer } from '../ledger/agent/socket.ts';
import type { DoAnswer, Refusal, Request, SyncAnswer } from '../launcher/protocol.ts';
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

const WORD = /^[a-z][a-z-]{0,31}$/, DETAIL = /^[a-z0-9][a-z0-9-]{0,31}$/;
const STATES = new Set(['none', 'received', 'sending', 'delivered', 'not-sent', 'done', 'not-followed', 'no-report', 'merged', 'not-done', 'unknown']);
const isBecame = (v: unknown): boolean =>
  isObj(v) && STATES.has(v.state as string) && (v.reason === undefined || (typeof v.reason === 'string' && WORD.test(v.reason))) && (v.detail === undefined || (typeof v.detail === 'string' && DETAIL.test(v.detail)));
const isPlace = (v: unknown): boolean => isObj(v) && typeof v.id === 'string' && Number.isSafeInteger(v.lines) && typeof v.last === 'string' && (v.line === undefined || v.line === null || typeof v.line === 'string');
const isSync = (v: SyncAnswer): boolean =>
  v.ok && typeof v.process === 'string' && isPlace(v.journal) && Array.isArray(v.sessions) && v.sessions.every(s => isObj(s) && typeof s.session === 'string' && typeof s.task === 'string' && typeof s.status === 'string')
  && Array.isArray(v.paused) && v.paused.every(t => typeof t === 'string') && isObj(v.commands) && Object.values(v.commands).every(isBecame);
/** What says that nothing was done. */
const NOTHING = new Set(['bad-request', 'peer-uid', 'peer-unknown', 'too-large']);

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
    if (!isSync(a)) this.none((a as unknown as Partial<Refusal>).reason ?? 'its answer is not one to sync');
    this.said = '';
    return a;
  }

  async do(r: Handed): Promise<DoAnswer | Refusal> {
    const a = await this.ask<DoAnswer | Refusal>({ op: 'do', ...r }, DO_MS);
    if (a.ok ? isBecame(a) : a.code === 'late' || (a.code === 'wait' && WORD.test(a.why))) return a;
    if (!a.ok && NOTHING.has(a.code)) return { ok: false, code: 'bad-request', reason: String((a as Refusal).reason) };
    return this.none('its answer is not one to do');
  }

  private none(why: string): never {
    if (why !== this.said) this.o.log?.(`no answer from the launcher: ${why}`);
    this.said = why;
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
