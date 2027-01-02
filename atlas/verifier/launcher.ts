// The launcher as the verifier has it (koine/0.4/A02/T01, design rows 8 to 10): its socket (launcher/protocol.ts), in a directory of the
// owner's user that nobody else writes and only the verifier's user may besides search. The peer has to be that user, too, before a
// byte is sent. What it answers is checked, for that user's programs could be at the other end all the same: it can say that a command
// was done that was not, or that a session answered what it did not, and nothing else (ADR-0072 decision 11). What is odd about one command or one session is that one's alone: a
// stop of another session is still to get there.
//
// A launcher from before the sessions could answer, or send one another notices (koine/0.4/A02/T02), refuses the whole `sync` for the key `talk` or
// `notices`: it is asked again at once without both, each time, for it may be another launcher by then. It gives neither then, and a stop is done as ever.
// What of a session's reports the ledger does not have it says of its own accord (`unwritten`), which one from before that has not. One from before the
// Antigravity App (koine/0.4/A02/T04) knows both and not the key `antigravity`, so that one alone is left out before them; and before that the key
// `leads`, which one from before the handing over (koine/0.4/A03/T01) does not know. The owner's answers (koine/0.4/A02/T03) are a request of their own, and no key of that: one
// from before them refuses this alone, and neither keeps the other back.
//
// No answer is no answer, as of the ledger agent (ledger.ts): `Unavailable`, and what was asked for may have been done.

import type { ReadPeer } from '../ledger/agent/socket.ts';
import { type AnswersAnswer, type AppReport, type AppSession, type Became, type DoAnswer, type Given, type LeadReport, LEADS, type Memory, type NoticeEntry, type NoticeParty, type NoticeReport, type NoticesReport, PROGRAM, type Refusal, type Reply, type Request, type SessionReport, type State, type SyncAnswer, type Tuning, type Unwritten, type Written } from '../launcher/protocol.ts';
import { ABOUT, TASK } from '../launcher/wire.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import { NOTICE, REPLY, unfit } from '../shared/session-text.ts';
import { askOwner } from './ledger.ts';
import { Unavailable } from './verifier.ts';

/** How long after it is handed over the launcher may still take a command: well before its answer is waited for no more. */
export const TAKE_MS = 10_000;
const DO_MS = 20_000, SYNC_MS = 5_000;

export type Handed = Omit<Request & { op: 'do' }, 'op'>;
/** Its answer to `sync`, without what is not of the form that the site takes. */
export type Heard = Omit<SyncAnswer, 'seats' | 'memory'> & Partial<Pick<SyncAnswer, 'seats' | 'memory'>>;
/** Both throw Unavailable. */
export interface Launcher {
  sync(r: Omit<Request & { op: 'sync' }, 'op'>): Promise<Heard>;
  /** A refusal says that nothing was done: the two programs do not understand each other. */
  do(r: Handed): Promise<DoAnswer | Refusal>;
  /** Gives how far each of these answers is, by its digest; undefined where the launcher is one from before this, or there is no asking it. */
  answers?(list: Given[]): Promise<Record<string, Became> | undefined>;
}

/** What the site takes (deploy/atlas_server/commands.py): for one thing beyond that it refuses the whole report. */
export const TAKEN = {
  WORD: /^[a-z][a-z-]{0,31}$/, DETAIL: /^[a-z0-9][a-z0-9.-]{0,31}$/, MODEL: /^[!-~]{1,64}$/, SESSION: /^[0-9a-f]{8}$/, TASK, STAGE: /^[a-z][a-z0-9-]{0,31}\/[0-9]{1,3}\.[0-9]{1,3}$/,
  PROGRAM, SWAP: new Set<unknown>(['tight', 'very-tight', 'unread', null] satisfies Memory['swap'][]), PROGRAMS: 10, MOST: 1e7,
  STATUSES: new Set<unknown>(['stopped', 'lost', 'opening', 'idle', 'shell', 'busy', 'waiting', 'unread', 'other'] satisfies SessionReport['status'][]),
  SESSIONS: 50, LEADS,
  NUMBER: /^cmd-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}$/, REPLY, TALK: 10,
  NOTICE_NUMBER: /^notice-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}$/, ABOUT, NOTICE, NOTICES: 5, NOTICE_STATES: new Set<unknown>(['waiting', 'sending', 'delivered', 'unknown', 'left'] satisfies NoticeReport['state'][]),
  ENTRIES: new Set<unknown>(['writing', 'stored', 'queued', 'unknown', 'refused', 'failed'] satisfies ('writing' | Written['is'])[]), REASON: 200, SUBJECT: 80, REJECTED: 5,
  UNWRITTEN: 5,
  APP: new Set<unknown>(['on', 'app-closed', 'app-signed-out', 'app-unread'] satisfies AppReport['app'][]),
  APP_STATUSES: new Set<unknown>(['opening', 'unsure', 'idle', 'shell', 'busy', 'waiting', 'stopping', 'lost', 'unread'] satisfies AppSession['status'][]), QUEUED: 5,
};
/** What the site has in the place of a text that it would not take. */
export const NOT_SHOWN = '（这一条网站显示不了）';
const fits = (pattern: RegExp, v: unknown): v is string => typeof v === 'string' && pattern.test(v);

const STATES = new Set<unknown>(['received', 'sending', 'delivered', 'not-sent', 'done', 'not-followed', 'no-report', 'merged', 'not-done', 'unknown'] satisfies State[]);
/** What it says of a command, without what is no word of its; undefined where it names no state. */
function becameOf(v: unknown): Became | undefined {
  if (!isObj(v) || !STATES.has(v.state)) return undefined;
  const { state, reason, detail, since, over } = v;
  return { state, ...(fits(TAKEN.WORD, reason) && { reason }), ...(fits(TAKEN.DETAIL, detail) && { detail }), ...(isTime(since) && { since }), ...(over === true && { over }) } as Became;
}
const tuningOf = (v: unknown): Tuning => {
  const { model, effort, ultracode } = isObj(v) ? v : {};
  return { model: fits(TAKEN.MODEL, model) ? model : null, effort: fits(TAKEN.WORD, effort) ? effort : null, ultracode: typeof ultracode === 'boolean' ? ultracode : null };
};
/** A session as the site may have it; none where it is not said which one it is, of what task and in which account. */
function sessionOf(v: unknown): SessionReport[] {
  if (!isObj(v) || !fits(TAKEN.SESSION, v.session) || !fits(TAKEN.TASK, v.task) || !isAccount(v.account)) return [];
  const { session, task, account, status } = v;
  return [{
    session, task, account: account as number, ...(isTime(v.archived) && { archived: v.archived }), ...(v.record === 'unread' && { record: v.record }), status: TAKEN.STATUSES.has(status) ? (status as SessionReport['status']) : 'unread', ...(isPercent(v.context) && { context: v.context }), dialog: v.dialog === true,
    asked: tuningOf(v.asked), actual: tuningOf(v.actual), otherVersion: v.otherVersion === true, oldChannel: v.oldChannel === true, ...unwrittenOf(v),
  }];
}
/** What of its reports the ledger does not have, and the events of others that were refused, in words alone. */
function unwrittenOf({ unwritten, refused }: Record<string, unknown>): Pick<SessionReport, 'unwritten' | 'refused'> {
  const list = <T>(v: unknown, of: (x: Record<string, unknown>) => T[]): T[] => (Array.isArray(v) ? v.filter(isObj).flatMap(of).slice(-TAKEN.UNWRITTEN) : []);
  const reports = list(unwritten, ({ batch, phase, round, edge, is, code }) => (!isCount(batch) || !fits(TAKEN.WORD, phase) || !TAKEN.ENTRIES.has(is) || is === 'writing' || is === 'stored' ? [] : [{
    batch, phase, ...(isCount(round) && (edge === 'out' || edge === 'back') && { round, edge }), is, ...((is === 'refused' || is === 'failed') && { code: codeOf(code) }),
  } as Unwritten]));
  const others = list(refused, ({ type, code, task }) => [{ type: codeOf(type), code: codeOf(code), ...(fits(TAKEN.TASK, task) && { task }) }]);
  return { ...(reports.length > 0 && { unwritten: reports }), ...(others.length > 0 && { refused: others }) };
}
const isAccount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 9;
const isTime = (v: unknown): v is string => typeof v === 'string' && validDateTime(v);
const isPercent = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 100;
const isCount = (v: unknown): boolean => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= TAKEN.MOST;
/** The sessions that lead a stage, in the order of the launcher's, each as it was said, without what is no part of it; where a part is not of its form, that session is left out, and the others get there. */
const leadsOf = (v: unknown[]): LeadReport[] => v.flatMap((l): LeadReport[] => {
  const isTuning = (x: unknown) => isObj(x) && Object.entries(tuningOf(x)).every(([k, is]) => is === x[k]), isSession = (x: unknown) => isObj(x) && fits(TAKEN.SESSION, x.session) && isAccount(x.account);
  if (!isObj(l) || !isSession(l) || !fits(TAKEN.STAGE, l.stage) || !TAKEN.STATUSES.has(l.status) || !isTuning(l.asked) || !isTuning(l.actual)) return [];
  const { session, stage, account, status, context, from, handed, note } = l as unknown as LeadReport;
  if ((context !== undefined && !isPercent(context)) || (handed !== undefined && (!isSession(handed) || (handed.at !== undefined && !isTime(handed.at)))) || (from !== undefined && !fits(TAKEN.SESSION, from)) || ![undefined, 'whole', 'partial'].includes(note)) return [];
  return [{
    session, stage, account, status, ...(context !== undefined && { context }), asked: tuningOf(l.asked), actual: tuningOf(l.actual), ...(from !== undefined && { from }),
    ...(handed && { handed: { session: handed.session, account: handed.account, ...(handed.at !== undefined && { at: handed.at }) } }), ...(note && { note }),
  }];
}).slice(0, TAKEN.LEADS);
/** How the seats and the memory are, as the site may have them; what is not of that form is not said. */
function seatsOf(v: unknown): SyncAnswer['seats'] | undefined {
  const isPair = (x: unknown) => Array.isArray(x) && x.length === 2 && x.every(isCount);
  if (!isObj(v)) return undefined;
  if (Array.isArray(v.unread)) return v.unread.length > 0 && v.unread.every(isAccount) ? { unread: v.unread as number[] } : undefined;
  if (!isPair(v.total) || !isObj(v.accounts) || !Object.entries(v.accounts).every(([n, x]) => /^[1-9]$/.test(n) && isPair(x))) return undefined;
  return { total: v.total, accounts: v.accounts } as unknown as SyncAnswer['seats'];
}
function memoryOf(v: unknown): Memory | undefined {
  if (!isObj(v) || !TAKEN.SWAP.has(v.swap) || !(v.programs === 'unread' || Array.isArray(v.programs))) return undefined;
  const programs = v.programs === 'unread' ? v.programs : (v.programs as unknown[]).flatMap(p => (isObj(p) && fits(TAKEN.PROGRAM, p.name) && isCount(p.mb) ? [{ name: p.name, mb: p.mb as number }] : [])).slice(0, TAKEN.PROGRAMS);
  return { swap: v.swap as Memory['swap'], programs };
}
/** The Antigravity App and the launcher's sessions in it, in the same way: of what is no word of these nobody can tell how it is. */
function appOf(v: Record<string, unknown>): AppReport {
  const numbers = (x: unknown): string[] => (Array.isArray(x) ? x.filter(n => fits(TAKEN.NUMBER, n)).slice(-TAKEN.QUEUED) : []);
  const sessions = (Array.isArray(v.sessions) ? v.sessions : []).flatMap((s: unknown): AppSession[] => {
    if (!isObj(s) || !fits(TAKEN.SESSION, s.session) || !fits(TAKEN.TASK, s.task) || !isAccount(s.account) || !fits(TAKEN.MODEL, s.asked)) return [];
    const { session, task, account, asked } = s, queued = numbers(s.queued), late = numbers(s.late);
    return [{
      session, task, account: account as number, status: TAKEN.APP_STATUSES.has(s.status) ? (s.status as AppSession['status']) : 'unread', asked, actual: fits(TAKEN.MODEL, s.actual) ? s.actual : null,
      ...(isTime(s.archived) && { archived: s.archived }), ...(queued.length > 0 && { queued }), ...(late.length > 0 && { late }),
    }];
  });
  return {
    app: TAKEN.APP.has(v.app) ? (v.app as AppReport['app']) : 'app-unread', account: isAccount(v.account) || v.account === 'other' ? (v.account as number | 'other') : null,
    accounts: Array.isArray(v.accounts) ? v.accounts.filter(isAccount).slice(0, 9) : [], sessions: sessions.slice(0, TAKEN.SESSIONS),
  };
}
/** What the sessions answered, each as the site may have it: one that it would not take stands in the way of no other. */
const talkOf = (v: unknown[]): Reply[] => v.flatMap(r => {
  if (!isObj(r) || !fits(TAKEN.NUMBER, r.number)) return [];
  const { number, text } = r;
  return [{ number, text: typeof text === 'string' && text !== '' && unfit(text, TAKEN.REPLY) === undefined ? text : NOT_SHOWN }];
}).slice(0, TAKEN.TALK);
/** A line of the ledger agent's: cut to what the site has room for, the whole of it was told to the session. */
const lineOf = (v: unknown, most: number): string => {
  const line = typeof v === 'string' ? [...v].slice(0, most).join('') : '';
  return line !== '' && unfit(line, most) === undefined ? line : NOT_SHOWN;
};
const codeOf = (v: unknown): string => (fits(TAKEN.DETAIL, v) ? v : 'other');
function partyOf(v: unknown): NoticeParty | undefined {
  if (!isObj(v) || !fits(TAKEN.TASK, v.task)) return undefined;
  return { task: v.task, ...(isAccount(v.account) && { account: v.account as number }), ...(fits(TAKEN.SESSION, v.session) && { session: v.session }) };
}
function entryOf({ ledger: l, rejected }: Record<string, unknown>): NoticeEntry {
  const is = isObj(l) && TAKEN.ENTRIES.has(l.is) ? (l.is as 'writing' | Written['is']) : undefined, { seq, code, reason } = isObj(l) ? l : {};
  const others = Array.isArray(rejected) ? rejected.filter(isObj).slice(0, TAKEN.REJECTED) : [];
  return {
    ...(is && { ledger: { is, ...(is === 'stored' && isCount(seq) && { seq }), ...((is === 'refused' || is === 'failed') && { code: codeOf(code) }), ...(is === 'refused' && { reason: lineOf(reason, TAKEN.REASON) }) } as NoticeEntry['ledger'] }),
    ...(others.length > 0 && { rejected: others.map(r => ({ type: codeOf(r.type), subject: lineOf(r.subject, TAKEN.SUBJECT), code: codeOf(r.code), reason: lineOf(r.reason, TAKEN.REASON) })) }),
  };
}
/** The notices between the sessions, in the same way; of one that is none nothing is said. */
function noticesOf(v: Record<string, unknown>): NoticesReport {
  const noticeOf = (n: unknown): NoticeReport[] => {
    const from = isObj(n) && partyOf(n.from), to = isObj(n) && partyOf(n.to);
    if (!isObj(n) || !from || !to || !fits(TAKEN.NOTICE_NUMBER, n.number) || !isCount(n.rev) || !isTime(n.at) || !TAKEN.NOTICE_STATES.has(n.state)) return [];
    const { number, rev, at, state, why, since, kind, about, ack, text } = n;
    return [{
      number, rev: rev as number, at, from, to, state: state as NoticeReport['state'], ...(fits(TAKEN.WORD, why) && { why }), ...(isTime(since) && { since }),
      ...(fits(TAKEN.WORD, kind) && { kind }), ...(fits(TAKEN.ABOUT, about) && { about }), ...entryOf(n), ...(isObj(ack) && isTime(ack.at) && { ack: { at: ack.at, ...entryOf(ack) } }),
      ...(text !== undefined && { text: typeof text === 'string' && text !== '' && unfit(text, TAKEN.NOTICE) === undefined ? text : NOT_SHOWN }),
    }];
  };
  const list = Array.isArray(v.list) ? v.list.flatMap(noticeOf) : [], missed = Array.isArray(v.missed) ? v.missed.filter(isObj) : [];
  return {
    list: list.slice(0, TAKEN.NOTICES), missed: missed.flatMap(m => (fits(TAKEN.TASK, m.task) && isCount(m.n) ? [{ task: m.task, n: m.n as number }] : [])).slice(0, TAKEN.SESSIONS),
    ...(v.unread === true && { unread: true as const }),
  };
}
/** Its number of lines is asked for again (`line`), and the launcher takes none below 1. */
const isPlace = (v: unknown): boolean => isObj(v) && typeof v.id === 'string' && Number.isSafeInteger(v.lines) && (v.lines as number) > 0 && typeof v.last === 'string' && (v.line === undefined || v.line === null || typeof v.line === 'string');
const isSync = (v: SyncAnswer): boolean =>
  v.ok && typeof v.process === 'string' && isPlace(v.journal) && [v.sessions, v.paused, v.tasks].every(x => Array.isArray(x)) && isObj(v.commands);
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

  async sync(r: Parameters<Launcher['sync']>[0]): Promise<Heard> {
    let a = await this.ask<SyncAnswer>({ op: 'sync', ...r }, SYNC_MS);
    const isOlder = () => (a as unknown as Partial<Refusal>).code === 'bad-request';
    if (isOlder() && r.leads) a = await this.ask<SyncAnswer>({ op: 'sync', ...r, leads: undefined }, SYNC_MS);
    if (isOlder() && r.antigravity) a = await this.ask<SyncAnswer>({ op: 'sync', ...r, leads: undefined, antigravity: undefined }, SYNC_MS);
    if (isOlder()) a = await this.ask<SyncAnswer>({ op: 'sync', ...r, leads: undefined, antigravity: undefined, talk: undefined, notices: undefined }, SYNC_MS);
    if (!isSync(a)) this.none(notTaken(a) ?? (a as unknown as Partial<Refusal>).reason ?? 'its answer is not one to sync');
    this.said = '';
    const said = a.commands as Record<string, unknown>, seats = seatsOf(a.seats), memory = memoryOf(a.memory), ofTask = (t: unknown) => fits(TAKEN.TASK, t);
    return {
      ok: true, process: a.process, journal: a.journal, sessions: a.sessions.flatMap(sessionOf), paused: a.paused.filter(ofTask), tasks: a.tasks.filter(ofTask), ...(seats && { seats }), ...(memory && { memory }),
      commands: Object.fromEntries(r.commands.map(d => [d, isObj(said[d]) && said[d].state === 'none' ? { state: 'none' } : becameOf(said[d]) ?? { state: 'unknown' }])),
      ...(Array.isArray(a.talk) && { talk: talkOf(a.talk) }), ...(isObj(a.notices) && { notices: noticesOf(a.notices) }),
      ...(isObj(a.antigravity) && { antigravity: appOf(a.antigravity) }), ...(Array.isArray(a.leads) && { leads: leadsOf(a.leads) }),
    };
  }

  async do(r: Handed): Promise<DoAnswer | Refusal> {
    const a = await this.ask<DoAnswer | Refusal>({ op: 'do', ...r }, DO_MS);
    const became = a.ok ? becameOf(a) : undefined, peer = notTaken(a);
    if (became) return { ok: true, ...became };
    if (!a.ok && a.code === 'late') return a;
    if (!a.ok && a.code === 'wait' && fits(TAKEN.WORD, a.why)) return { ok: false, code: 'wait', why: a.why, ...(fits(TAKEN.DETAIL, a.detail) && { detail: a.detail }) };
    if (!a.ok && FAULTS.has(a.code)) return { ok: false, code: 'bad-request', reason: String((a as Refusal).reason) };
    if (peer === undefined) return this.none('its answer is not one to do');
    // As one that came too late: it has not taken it, and is asked again.
    this.note(peer);
    return { ok: false, code: 'late' };
  }

  async answers(list: Given[]): Promise<Record<string, Became> | undefined> {
    const a = await this.ask<AnswersAnswer | Refusal>({ op: 'answers', answers: list }, SYNC_MS);
    if (!a.ok && FAULTS.has(a.code)) return undefined;
    if (!a.ok || !isObj(a.answers)) return this.none(notTaken(a) ?? 'its answer is not one to answers');
    const { answers } = a;
    return Object.fromEntries(list.flatMap(({ digest }) => {
      const b = becameOf(answers[digest]);
      return b ? [[digest, b]] : [];
    }));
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
      return await askOwner<T>(this.socket, request, ms, this.o.readPeer, 'the launcher\'s');
    } catch (e) {
      return this.none((e as Error).message);
    }
  }
}
