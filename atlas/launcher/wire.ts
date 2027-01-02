// What the launcher and a session's channel server say to each other (koine/0.4/A02/T01, design rows 33 to 35; koine/0.4/A02/T02,
// design rows 16 to 22), one JSON line after another on the channel server's socket, over one connection that stays. The launcher sends
// `Message`s; the server answers `{"op": "hello"}` with its `ChannelState`, and sends that again each time it changes. Of each reply in it the
// launcher says what became of it (`Heard`), and only then is the session told: the server keeps none for a launcher that is not there.
//
// What a session asks with `notify` and `ack` (design rows 35 to 47) are `calls` in the state, each by an id that the server makes up. The
// launcher first tells the server whose it is (`Task`), and that only to one that has `calls`: an older one would end the connection for it.
// Of each call it says that it has it, and then what became of it (`Told`). The ledger's event of a notice is written by the server of the
// session whose event it is: the launcher has it do so (`Write`), and reads the outcome in `wrote`. What the session reports of its batch with
// `stage` (rows 58 to 74) the server writes without being told, and its outcome stands in `wrote` too, with what was reported (`draft`).
//
// What it asks the owner with `ask` (koine/0.4/A02/T03, design rows 9 to 16) is a call like these, and the launcher has the server write what comes of it
// (questions.ts): first one number for each question, which is a draft of the type `TAKES` and no event, and then one `decision.open` after the other.

import type net from 'node:net';
import type { Rejection } from '../ledger/agent/store.ts';
import type { Ask } from '../shared/ask.ts';
import { NOTICE, type Unfit, unfit } from '../shared/session-text.ts';
import type { IN_APP } from './prompts.ts';
import type { Left, Written } from './protocol.ts';

/** What a session can say of a command, and nothing else. */
export const RESULTS = ['做了', '停住了', '没有做'] as const;
export type Result = (typeof RESULTS)[number];

/** The kinds a message can be of, of ADR-0072's four; the launcher alone sets it. */
export const KINDS = ['owner-command', 'owner-answer', 'line-notice', 'dispatcher'] as const;

export interface Message {
  op: 'send';
  kind: (typeof KINDS)[number];
  /** The number of the command, the answer or the notice, and how often it is sent with this time. */
  number: string;
  seq: number;
  text: string;
  /** Of a `line-notice`, and of no other: the task whose session has sent it, and the first eight characters of that one's id. */
  from?: string;
  session?: string;
}

/** With an end to each part: a session writes it, and a report to the site that is too long would be in the way of every command. */
export const TASK = /^[a-z][a-z0-9-]{0,31}\/[0-9]{1,3}\.[0-9]{1,3}\/[A-Z][0-9]{2}\/T[0-9]{2}$/;
/** What a notice of the ledger may be about: a pull request, a task or a criterion of one. */
export const ABOUT = /^(?:[a-z][a-z0-9-]{0,31}#[1-9][0-9]{0,6}|[a-z][a-z0-9-]{0,31}\/[0-9]{1,3}\.[0-9]{1,3}\/[A-Z][0-9]{2}\/T[0-9]{2}(?: D[1-9][0-9]?)?)$/;
/** Whether such a one is of one of the projects that there are: so no words of a session's get into the ledger by it. */
export const isOfOne = (v: string, projects: readonly string[]): boolean => projects.includes(/^[a-z0-9-]*/.exec(v)![0]);
/** The kinds of the ledger's that a task's session may send; the others are the project sessions' to send and to answer. */
export const NOTED = ['prerequisite', 'criterion'] as const;
export const isNoted = (v: unknown): boolean => (NOTED as readonly unknown[]).includes(v);

export type Call = { tool: 'notify'; to: string; text: string; kind?: string; about?: string } | { tool: 'ack'; number: string } | { tool: 'ask'; questions: Ask[] };
/** Why what a session wants to send cannot be sent. */
export type Misfit = 'to' | 'kind' | 'about' | 'empty' | Unfit;
/** `projects`: those that there are, where the launcher knows them (`LedgerOf`). */
export function misfit({ to, text, kind, about }: Call & { tool: 'notify' }, projects?: readonly string[]): Misfit | undefined {
  const fits = (v: string, form: RegExp) => form.test(v) && (projects === undefined || isOfOne(v, projects));
  if (!fits(to, TASK)) return 'to';
  if (kind !== undefined && !isNoted(kind)) return 'kind';
  if ((kind === undefined) !== (about === undefined) || (about !== undefined && !fits(about, ABOUT))) return 'about';
  return text.trim() === '' ? 'empty' : unfit(text, NOTICE);
}

/** The type of the draft that is no event: a number is wanted for each of the `questions` in its payload (shared/ask.ts `Asked`), or none. */
export const TAKES = 'ask';
/** An event to be written; what is missing in it the writer fills in (writer.ts). */
export interface Draft {
  /** By which the ledger has it once at most, however often it is asked. */
  id: string;
  type: string;
  subject: string;
  payload: Record<string, unknown>;
  /** Of `batch.open` alone: what it goes by (stage.ts). */
  note?: string;
}
export interface Wrote {
  written: Written;
  /** Of what the session reported with `stage`: the event, and when it did, in milliseconds. */
  draft?: Draft;
  at?: number;
  /** Of `batch.open`: the commit of koine's main that the plan was read at, and the criteria that it does not have. */
  plan?: string;
  missing?: string[];
  /** Of `TAKES`, where it is `stored`: a number for each question; and where it is refused, which question that is about, from 0. */
  numbers?: string[];
  index?: number;
  /** The worktree it was written from, and whether that is the task's own. */
  from?: { dir: string; own: boolean };
  /** What the agent had to tell of events of others, which it tells once. */
  rejected: Rejection[];
}

/** Of the server's refusal of an id that it has: this very event is there. And where the agent says so itself (ledger/agent/agent.ts `held`). */
const HELD = /^id .*?(?:seq (\d+) )?with other content$|^the ledger holds this draft already, .*seq (\d+):/;
/** What a refusal says of the event. */
export function refusalOf({ code, reason }: Pick<Rejection, 'code' | 'reason'>): Written {
  const held = HELD.exec(reason), seq = held?.[1] ?? held?.[2];
  return held ? { is: 'stored', ...(seq !== undefined && { seq: Number(seq) }) } : { is: 'refused', code, reason };
}

/**
 * Where a session's events go: the ledger agent's socket and its uid, the root of the worktrees and the projects that there are; and koine's main
 * checkout, in whose `origin/main` the criteria of a batch are looked up: where it is not named, no batch is opened from here.
 */
export interface LedgerOf { socket: string; agent: number; worktrees: string; projects: string[]; koine?: string }
export interface Task { op: 'task'; task: string; ledger?: LedgerOf }
/** That the session leads this stage (koine/0.4/A03/T01), and so has no task. */
export interface Leading { op: 'leads'; stage: string }
/**
 * That what the session has reported of this command counts for nothing: it may say of it again what came of it. The server keeps by itself that one is done, for most commands are over with that.
 * A handing over is not, where there is no note of it.
 */
export interface Anew { op: 'anew'; number: string }
/** `waits`: it is in the agent's queue, or may be, and is not to be put there twice. */
export interface Write { op: 'write'; draft: Draft; waits?: true }

export interface Told {
  op: 'told';
  call: string;
  /** `taken`: it is on the disk, and there is more to come; all others are the end of the call. */
  is: 'taken' | 'sent' | 'unknown' | 'left' | 'acked' | 'asked' | 'refused';
  number?: string;
  /** Of `refused` also: too many are on the site already; the session was given no such notice, or has answered it; another conversation is in its place. */
  why?: Exclude<Left, 'app'> | typeof IN_APP | Misfit | 'too-many' | 'not-yours' | 'again' | 'unread' | 'cleared';
  ledger?: Written;
  /** Of `asked`, what became of each question. */
  asked?: Became[];
}
/** What became of a question: none of `ledger`, nothing was written of it. `no`: that a refusal of them all is about this one. */
export interface Became { number?: string; ledger?: Written; no?: true }

export interface ChannelState {
  /** Which channel server this is (files.ts). */
  version: string;
  /** Claude Code has asked it for its tools. */
  listed: boolean;
  /** What the session said of the commands that this server has given it: the first it said of each. */
  results: Record<string, Result>;
  /** What the session answers to messages, by their numbers, and waits to be told of. A server from before it could answer has none. */
  replies?: Record<string, string>;
  /** What it asks, and waits to be told of; and what became of the events it was given to write, by their ids. One from before it could ask has neither. */
  calls?: Record<string, Call>;
  wrote?: Record<string, Wrote>;
}

/** What became of a reply: the launcher has it on its disk; or why it did not take it. */
export interface Heard {
  op: 'heard';
  number: string;
  /** `not-a-message`: no message of this number was sent to this session; `again`: it has the one that came first. */
  why?: 'not-a-message' | 'again' | Unfit;
}

/** The longest brief as JSON may write it, and how long a line may take from its first byte to its last. */
const LONGEST = 256 << 10, SLOW_MS = 10_000;

/** Hand on each line of a connection as the JSON it is; one that is too long, too slow or none ends the connection, and so does `take` when it throws. */
export function readLines(c: net.Socket, take: (v: unknown) => void): void {
  let kept = '', slow: NodeJS.Timeout | undefined;
  c.on('close', () => clearTimeout(slow));
  c.setEncoding('utf8').on('data', (chunk: string) => {
    const lines = (kept + chunk).split('\n');
    kept = lines.pop()!;
    if (lines.length > 0) slow = void clearTimeout(slow);
    try {
      for (const line of lines) take(JSON.parse(line));
    } catch {
      c.destroy();
    }
    if (kept.length > LONGEST) c.destroy();
    else if (kept !== '') slow ??= setTimeout(() => c.destroy(), SLOW_MS);
  });
}
