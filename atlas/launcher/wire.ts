// What the launcher and a session's channel server say to each other (koine/0.4/A02/T01, design rows 33 to 35; koine/0.4/A02/T02,
// design rows 16 to 22), one JSON line after another on the channel server's socket, over one connection that stays. The launcher sends
// `Message`s; the server answers `{"op": "hello"}` with its `ChannelState`, and sends that again each time it changes. Of each reply in it the
// launcher says what became of it (`Heard`), and only then is the session told: the server keeps none for a launcher that is not there.
//
// What a session asks with `notify` and `ack` (design rows 35 to 47) are `calls` in the state, each by an id that the server makes up. The
// launcher first tells the server whose it is (`Task`), and that only to one that has `calls`: an older one would end the connection for it.
// Of each call it says that it has it, and then what became of it (`Told`). The ledger's event of a notice is written by the server of the
// session whose event it is: the launcher has it do so (`Write`), and reads the outcome in `wrote`.

import type net from 'node:net';
import type { Rejection } from '../ledger/agent/store.ts';
import { NOTICE, type Unfit, unfit } from '../shared/session-text.ts';

/** What a session can say of a command, and nothing else. */
export const RESULTS = ['做了', '停住了', '没有做'] as const;
export type Result = (typeof RESULTS)[number];

/** The kinds a message can be of, of ADR-0072's four; the launcher alone sets it. */
export const KINDS = ['owner-command', 'line-notice', 'dispatcher'] as const;

export interface Message {
  op: 'send';
  kind: (typeof KINDS)[number];
  /** The command's number, and how often it is sent with this time. */
  number: string;
  seq: number;
  text: string;
  /** Of a `line-notice`, and of no other: the task whose session has sent it, and the first eight characters of that one's id. */
  from?: string;
  session?: string;
}

export const TASK = /^[a-z][a-z0-9-]*\/[0-9]+\.[0-9]+\/[A-Z][0-9]{2}\/T[0-9]{2}$/;
/** What a notice of the ledger may be about: a pull request, a task or a criterion of one. So no words of a session's get into the ledger by it. */
export const ABOUT = /^(?:[a-z][a-z0-9-]{0,31}#[1-9][0-9]{0,6}|[a-z][a-z0-9-]*\/[0-9]+\.[0-9]+\/[A-Z][0-9]{2}\/T[0-9]{2}(?: D[1-9][0-9]?)?)$/;
/** The kinds of the ledger's that a task's session may send; the others are the project sessions' to send and to answer. */
export const NOTED = ['prerequisite', 'criterion'] as const;
export const isNoted = (v: unknown): boolean => (NOTED as readonly unknown[]).includes(v);

export type Call = { tool: 'notify'; to: string; text: string; kind?: string; about?: string } | { tool: 'ack'; number: string };
/** Why what a session wants to send cannot be sent. */
export type Misfit = 'to' | 'kind' | 'about' | 'empty' | Unfit;
export const misfit = ({ to, text, kind, about }: Call & { tool: 'notify' }): Misfit | undefined =>
  !TASK.test(to) ? 'to' : kind !== undefined && !isNoted(kind) ? 'kind' : (kind === undefined) !== (about === undefined) || (about !== undefined && !ABOUT.test(about)) ? 'about'
    : text.trim() === '' ? 'empty' : unfit(text, NOTICE);

/** An event to be written; what is missing in it the writer fills in (writer.ts). */
export interface Draft {
  /** By which the ledger has it once at most, however often it is asked. */
  id: string;
  type: string;
  subject: string;
  payload: Record<string, unknown>;
}
/**
 * What became of an event. `queued`: the ledger agent keeps it until homelab answers; `refused`: by the ledger's guards, in their words;
 * `failed`: it is not written; `unknown`: it may be.
 */
export type Written = { is: 'stored'; seq?: number } | { is: 'queued' | 'unknown' } | { is: 'refused'; code: string; reason: string } | { is: 'failed'; code: string };
export interface Wrote {
  written: Written;
  /** The worktree it was written from, and whether that is the task's own. */
  from?: { dir: string; own: boolean };
  /** What the agent had to tell of events of others, which it tells once. */
  rejected: Rejection[];
}

/** Where a session's events go: the ledger agent's socket and its uid, the root of the worktrees and the projects that there are. */
export interface LedgerOf { socket: string; agent: number; worktrees: string; projects: string[] }
export interface Task { op: 'task'; task: string; ledger?: LedgerOf }
/** `waits`: it is in the agent's queue, and is not to be put there twice. */
export interface Write { op: 'write'; draft: Draft; waits?: true }

/** Why a notice stays on the site: nothing of it was sent, and nothing will be (progress/data/koine-0.4/a02-t02-states.tsv, 16). */
export type Left =
  | 'limit' | 'stopped' | 'paused' | 'other' | 'channel' | 'no-session' | 'closed' | 'not-ready' | 'old-channel'
  | 'refused'; // by the ledger's guards
export interface Told {
  op: 'told';
  call: string;
  /** `taken`: it is on the disk, and there is more to come; all others are the end of the call. */
  is: 'taken' | 'sent' | 'left' | 'acked' | 'refused';
  number?: string;
  /** Of `refused` also: too many are on the site already; the session was given no such notice, or has answered it. */
  why?: Left | Misfit | 'too-many' | 'not-yours' | 'again';
  ledger?: Written;
}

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
