// What the verifier and the launcher say to each other (koine/0.4/A02/T01, design rows 8 to 14), on the launcher's socket:
// one request a connection, one JSON line each way (ledger/agent/socket.ts), from the verifier's user alone. The verifier
// judges whether a command is to be done, the launcher whether it can be; nothing is done without both.
//
// `do` hands over one command, whole, as it was signed, with its brief. `until` is a moment of the machine's clock
// (ledger/agent/clock.ts): the launcher looks at it when it writes down that it has received the command, and later does not.
// `process` is that of the last answer to `sync`: no other process of the launcher's takes the command.
// The answer comes at once and says how far the command is; what becomes of it is asked with `sync`.
//   → { "op": "do", "command": "<the command's text>", "brief": "<说明全文>", "until": 123456, "process": "…" }
//   ← { "ok": true, "state": "received" }                    it is written down, and is the launcher's now
//   ← { "ok": true, "state": "not-done", "reason": "…" }     written down too: it is over
//   ← { "ok": false, "code": "wait", "why": "busy" }         nothing is written down: it stays in the verifier's queue
//   ← { "ok": false, "code": "late" }                        the same: `until` was over, or it was for another process
// A command is known by the digest of its text. One that was written down is never done again: its state is the answer.
// `not-sent` alone is no end: the launcher was stopped, or a session told to pause, before anything of it was sent. The
// verifier puts it back into its queue, looks at everything again and may hand it over once more. A restart of the session has the
// same come of what still waits there to be sent; a stop ends that for good (`not-done`, `session-stopped`).
// Handed over once more, a command is `not-sent` until it is received again: see below.
// Of what is in the queue, stops, restarts, 先停一下 and 继续 are to be handed over first: a pause that waits (`other`) has not
// marked the task yet, and what was signed before it would go ahead of it.
//
// `sync` asks for the rest, and tells what the ledger says of the `tasks` that the launcher named before, and of which commands it
// has what they asked for (`done`): those that were sent are over by that, whether the session reports or not.
//   → { "op": "sync", "tasks": { "<task>": { "state": "open", "at": "…Z", "read": 123456 } }, "done": ["<digest>"], "commands": ["<digest>", …], "line": 12 }
//   ← { "ok": true, "process": "…", "journal": { "id": "…", "lines": 14, "last": "<sha256>", "line": "<sha256>" },
//       "sessions": […], "paused": ["<task>"], "tasks": ["<task>", …], "seats": {…}, "memory": {…}, "commands": { "<digest>": { "state": "delivered" }, … } }
// - `none` of a command says that it was not received, and is to be believed only when its `until` was over before this was asked,
//   or `process` is another one than it was handed over for: before that it may still arrive. Of one that was answered with a
//   state it says that the journal has lost it: that one is `unknown`.
// - `not-sent` may be what became of the command when it was handed over the time before. So it is to be believed as `none` is, or when
//   this time it was `received` first. In the answer to a `do` it is of that `do`.
// - `sessions`: the one that had a command last comes first. `tasks`: theirs, those that are paused, and those of the other sessions
//   in the accounts. A task of which the verifier says nothing counts as open.
// - `complete` is the only word that has a session stopped which nobody signed for (`archived`). So it is of an event that the
//   ledger agent has found its own signature on (`by`, its seq), and holds for ten minutes from `read`, of the machine's clock.
// - `journal`: its id, how many lines it has and the SHA-256 of the last; `line` is that of the line asked for, null when there
//   is none. With another id or another digest the journal is not the one the verifier knew: what it handed over and has no
//   end of is `unknown`, and is not handed over again, whatever the journal says of it, `not-sent` too.
// - `delivered` with `over`: its turn is over without a word, and the session has only a command in the background left. It may still
//   report. The next command for the session is taken all the same, and when that is sent this one ends as `no-report`, unless
//   one of the two is a message: so the verifier is not to hold the next one back for it.
// - After the launcher was started again, `delivered` may be `sending` for a moment, until it has read the session's record.
// - `talk` (koine/0.4/A02/T02, design rows 21 to 27) is asked for and answered together: the numbers of the messages whose replies the site has,
//   which the launcher then forgets, and at most ten of those that are left, the oldest first. One that is given is given again until it is
//   named. A launcher from before this refuses the whole request for the key, and a verifier from before it does not ask.
//   → { …, "talk": ["cmd-…"] }     ← { …, "talk": [{ "number": "cmd-…", "text": "…" }] }
// - `notices` (design rows 23, 24 and 52) goes as `talk` does, and with it: those between the sessions that have changed since the site had them.
//   A notice has `rev`, how often it has changed, and the site names the last that it has of each. With the answers there are ten at most.
//   → { …, "notices": [["notice-…", 2]] }     ← { …, "notices": { "list": [NoticeReport, …], "missed": [{ "task": "…", "n": 7 }] } }
//
// - `antigravity` (koine/0.4/A02/T04, design rows 56 and 57) is asked for as `talk` is, and is given where the config has the App: whether it answers, which account
//   is signed in, and the sessions that the launcher has opened in it. They are not among `sessions`: who does not ask would take them for Claude Code's.
//   → { …, "antigravity": true }     ← { …, "antigravity": { "app": "on", "account": 1, "accounts": [1, 2], "sessions": [AppSession, …] } }
// - `leads` (koine/0.4/A03/T01, design rows 61 and 62) is asked for in the same way: the sessions that lead a project's stage, which are not among `sessions`,
//   for they have no task. They are given where the config has `handoffs`: those that run, the last of each stage, and then those that have handed over, 32 at most.
//   → { …, "leads": true }     ← { …, "leads": [LeadReport, …] }
//
// A handing over (koine/0.4/A03/T01, progress/data/koine-0.4/a03-t01-states.tsv) is said in two sessions, one after the other: to the one that leads the stage, and, once that has
// left a note and has ended, to the one that is opened for it. From when the first has it, it is `delivered`, and `detail` says how far it is (`HandoverStep` in leads.ts), until
// it comes to its end; merged, while it is to be said again when a turn is over. What either of the two says is no end by itself. `wait` is said of one for three reasons of its own:
// `handing`, another one is under way for the stage; `old-open` and `no-note`, of a session of the app, which the owner closes himself. The first is said of a message, too,
// that would open one of the two in the middle of it.
//
// For a session in the App the states are those of progress/data/koine-0.4/a02-t04-states.tsv, and what is under way may have a reason, too. A stop that cannot be done, and of
// which nothing can have been, comes back as `not-sent` with one of four (`AWAY`); `detail` is then the number of the account that is signed in, or `other`.
//
// `answers` (koine/0.4/A02/T03, design rows 24 to 37) hands over the owner's signed answers to what the sessions have asked, each whole, and asks how far they are: the same
// one again and again, until it has come to its end. It is known by the digest of its command, and is said again as a message is (see below), but for these: `done` is one that the
// session has read and that had a turn of its own, and `delivered` has the `detail` merged only as long as it had none; no stop ends one; and where it came into other turns each time
// that the session may be told, it waits until that is opened anew.
// `had`: the launcher has said something of it before, so that one it knows nothing of now is `unknown`. `received`, with why, is one that waits, also to be said again; no time is
// set to it. `no-report` with the `detail` once: it had only one turn of its own, for it had come into others before. `merged`, with why: it came into other turns alone, and is not
// said again. A launcher from before this refuses the whole request.
//   → { "op": "answers", "answers": [Given, …] }     ← { "ok": true, "answers": { "<digest>": { "state": "received", "reason": "session-stopped" }, … } }
//
// A message goes without a brief: what is said in the session is the text in the signed command, and nothing that came beside it. Once the
// session's record has it, `since` says since when. It is taken while the session is at work, too, and `wait` is said of it only where that has
// another conversation now (`other`); a launcher from before OD-D731 says it of any session that is not at rest. Where no answer comes, and the
// session is at work still, `no-report` has the `detail` busy. `delivered` with the `detail` merged: it came into another turn, where a session
// may leave it undone, and is said again when that one is over and no other goes on; `merged`: so it was each time, or it cannot be said again.
//
// 先停一下 and 继续 are said again as a message is (OD-D735), before the messages and answers that wait for the same, and by a launcher that was started again too: their words are in the
// program. Each has to have a turn of its own in which the session says something: 先停一下 is `done` when that is over, whatever the session reports of it but 没有做, and 继续 at
// once. 继续 is `done` too where the session reports 做了 in another turn; nothing else that is reported there ends either. `no-report`: it had its own turns, and nothing was said in
// them; or, `superseded`, a later one took its place. `merged` with the reason `stuck`: it came into other turns alone, and the session had said 停住了 in one of them.
//
// Any other refusal is a fault of one of the two programs and nothing was done: `bad-request` with its reason, `peer-uid` for
// another user, `too-large` over 4 MiB. A connection ends after 20 seconds. `commands` and `done` have at most 200 digests.
//
// The states are those of progress/data/koine-0.4/a02-t01-states.tsv that the launcher can tell. It does not know the
// ledger: `no-report` may still be "done" when the ledger has the event.

import { utf8Length } from '../shared/ledger/jcs.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import { LIMITS } from '../shared/command/command.ts';
import type { AWAY, HANDING } from '../shared/command/stages.ts';

/** How far a command is: under way, back to the verifier's queue, or over. */
export type State =
  | 'received' | 'sending' | 'delivered'
  | 'not-sent'
  | 'done' | 'not-followed' | 'no-report' | 'merged' | 'not-done' | 'unknown';

export type Reason =
  // not-done: it ended before anything of it was sent
  | 'not-allowed' // `detail`: account, workspace, model or effort is not in the config, or the workspace is not that of the task's session; of a handing over: handoffs, stage, task or last
  | 'elsewhere' // `detail`: the account that has another session of the task, or this conversation in a process of its own; `unread-3`: whether account 3 has one cannot be read. Of a restart that is `not-followed`: it was stopped, and is not opened again
  | 'full' // `detail`: total or account
  | 'not-opened' // `detail`: where it stood (Step)
  | 'old-channel' // of a message: the session's channel server is from before there was a way to answer one; a restart brings the new one. An answer waits for that one (`received`)
  | 'not-mine' // no session of the launcher's; `detail`: ambiguous when two have these eight characters
  | 'no-account' // an advance that starts a task: a dispatch does, and names the account
  | 'too-late' // more than five minutes old when it came
  | 'premise' // 继续 of a task that is not paused
  // not-done or not-followed
  | 'session-stopped'
  | 'still-running' // a process that neither SIGTERM nor the end of its terminal stops
  | 'cleared' // another conversation was begun in its place (/clear)
  // not-done or no-report: a later 先停一下 or 继续 took its place, or of two restarts the later. Of a stop: what was signed more
  // than 30 seconds after it has opened the session again, and it is to be signed again
  | 'superseded'
  // done: the session has answered a message
  | 'replied'
  // not-followed
  | 'stuck' | 'declined' // what the session said (停住了, 没有做). `merged`, of a 先停一下 or 继续: it had said 停住了 meanwhile
  | 'not-resumed' // a restart that was cut short, and is too old to go on with
  // Of a session in the Antigravity App (koine/0.4/A02/T04)
  | Away // not-done, and not-sent of a stop; `app-account` of a start that is not-followed: another account was signed in while it was sent, `detail` running: and it does not stop. `app-unread` of a stop that is not-followed: nobody can tell whether it stopped
  | 'app-unset' // not-done: the config has no App any more
  | 'app-cannot' // not-done: of the kinds that are not said in such a session
  | 'app-opening' // received, of a stop: its session is being opened, and stopped then
  | 'app-queued' // sending: the App has it and the session's steps do not, for it is at work; unknown: nor once it has been at rest for a while
  | 'app-away' // sending: no answer was heard, and the App cannot be read since
  | 'app-ledger' // delivered: what comes of it the ledger says; no-report: it did not by the time that the session was stopped
  | 'app-open' // unknown: whether a session was opened
  | 'background-unread' // done, of a stop: whether something still runs in the background cannot be read
  // Of an answer (koine/0.4/A02/T03). not-done, and nothing of it was sent, or merged:
  | 'not-asked' // no session of the launcher's has asked this
  | 'closed' // the task of the session that has asked; of no-report: the session was put away with it, perhaps after one time
  | 'key-revoked' // the passkey that it was signed with
  // received: it waits
  | 'opening' | 'unread' // for its session, which is being opened, or cannot be heard just now; `session-stopped` with the `detail` still-running: it has outlived that, and was told nothing since
  | 'no-turn' // for its session to be opened anew: it came into another turn each time that it was said to this one
  | 'asked-unread' // for a person: the account of the questions cannot be read
  // Of a handing over (koine/0.4/A03/T01)
  | 'too-old' // not-done: a day old, and its turn has not come
  | 'handing' // not-done, of a restart: its stage is being handed over
  | 'no-note' // not-done, not-followed: there is no note that counts, or several are of one number (`detail`: how many)
  | 'not-taken-over' // not-followed: the old session has stopped, and the new one was not opened. `detail`: where it stood, or `elsewhere`, or `unread-3`
  | 'no-list'; // done: the new session has not said what it did of each step

/** Why the App cannot do it now: it does not run, nobody is signed in, somebody else is, or it cannot be read. */
export type Away = (typeof AWAY)[number];

/** Where an opening stood when it failed, or a fixed file's name when that is not as packaged. `record`: what was said in the session is no longer there to go on with; `record-unread`: whether it is cannot be read. */
export type Step = 'volume' | 'record' | 'record-unread' | 'tmux' | 'exited' | 'dialog' | 'channel' | 'tools' | 'status';

export interface Became {
  state: State;
  reason?: Reason;
  detail?: string;
  /** Of a message: when the session's record had it (UTC, to the second). */
  since?: string;
  /** Of `delivered`, to `sync` alone: only a command in the background is left (see above). */
  over?: true;
}

/** Why a command is not taken now, of which nothing is written down. */
export type Why = 'busy' | 'waiting' | 'unread' | 'other' | 'opening' | 'in-hand' | 'paused' | (typeof HANDING)[number];

/** What the ledger says of a task, `none` where its plan has no such, and when it was asked: `at` for people (UTC, to the second), `read` by the machine's clock. */
export const TASK_STATES = ['open', 'complete', 'cancelled', 'none'] as const;
export interface TaskFact {
  state: (typeof TASK_STATES)[number];
  at: string;
  read?: number;
  /** Of `complete`: the seq of the event that closed it. */
  by?: number;
}

/** How many tasks have a session, of how many that may: together, and in each account that may have one. */
export interface Seats {
  total: [number, number];
  accounts: Record<string, [number, number]>;
}
/** What of the Mac's memory is over a line (memory.ts): the size of a program in MB, and of nothing that is below. */
export interface Memory {
  swap: 'tight' | 'very-tight' | 'unread' | null;
  programs: { name: string; mb: number }[] | 'unread';
}
/** The name of a file that runs, and never its path; nor one with what a page does not show, or what turns round how it shows the rest. */
export const PROGRAM = /^[^\p{Cc}\p{Cf}\p{Zl}\p{Zp}/]{1,64}$/u;

export interface Tuning {
  model: string | null;
  effort: string | null;
  ultracode: boolean | null;
}

/** A session of the launcher's, as the site may have it: no title, no link, no path, no name of an account. */
export interface SessionReport {
  /** The first eight characters of its id. */
  session: string;
  task: string;
  account: number;
  /**
   * `unread`: its process is there, and its state cannot be read, or it is being stopped. `other`: another conversation was begun
   * in its place (/clear), and nothing is said there; a restart brings back the one that was. `lost`: stopped, and its record is no
   * longer in the account, so that it cannot be opened again: a stop takes it from the roster.
   */
  status: 'stopped' | 'lost' | 'opening' | 'idle' | 'shell' | 'busy' | 'waiting' | 'unread' | 'other';
  /** Since when it is put away, its task being done (UTC, to the second): it has no seat, and a restart opens it again. */
  archived?: string;
  /** Of one that is stopped: whether its record is there cannot be read. */
  record?: 'unread';
  /**
   * How much of its context is used, in whole percent of where Claude Code compacts it, as that says itself (koine/0.4/A03/T01); none: no reading, as where
   * another conversation goes on in it (`other`). It is told to the site, and nothing here goes by it.
   */
  context?: number;
  /** It stands at a dialog that is not on the list; somebody has to look at it on the Mac. */
  dialog: boolean;
  /** What it was opened with, and what is read back; null is not read yet. */
  asked: Tuning;
  actual: Tuning;
  /** Its Claude Code is another version than the list of dialogs is of. */
  otherVersion: boolean;
  /** Its channel server is another than the launcher's: a restart brings the new one. */
  oldChannel: boolean;
  /** What it reported of its batch and the ledger does not have, the last five (koine/0.4/A02/T02, design row 69): once it has it, the board shows it. */
  unwritten?: Unwritten[];
  /** And events of others that the ledger agent refused, which it told this session (row 71). */
  refused?: { type: string; code: string; task?: string }[];
}
/** A session that leads a project's stage (koine/0.4/A03/T01, design row 61), as the site may have it: no title, no link, no path, no name of an account. */
export interface LeadReport extends Pick<SessionReport, 'session' | 'account' | 'status' | 'context' | 'asked' | 'actual'> {
  /** `koine/0.4` */
  stage: string;
  /** The one that it has taken over from. */
  from?: string;
  /** The session that has taken over from it, and its account, and since when that leads the stage (UTC, to the second). */
  handed?: { session: string; account: number; at?: string };
  /** Of one that is stopped: it has left a note, which may say all, or not. */
  note?: 'whole' | 'partial';
}
/** How many of them are said (deploy/atlas_server/commands.py, LEADS): the last of each stage and the three before it, of eight projects. */
export const LEADS = 32;
/** One of the eight phases (progress/data/koine-0.4/a02-t02-phases.tsv), and why the ledger does not have it, as in `Written`. */
export interface Unwritten { batch: number; phase: string; round?: number; edge?: 'out' | 'back'; is: Exclude<Written['is'], 'stored'>; code?: string }

/** What a session answered to the owner's message of this number. */
export interface Reply {
  number: string;
  text: string;
}

/** Who has sent a notice, or who is to have it: of a task without a session, the task alone. */
export interface NoticeParty { task: string; account?: number; session?: string }
/**
 * What became of an event. `queued`: the ledger agent keeps it until homelab answers; `refused`: by the ledger's guards, in their words;
 * `failed`: it is not written; `unknown`: it may be.
 */
export type Written = { is: 'stored'; seq?: number } | { is: 'queued' | 'unknown' } | { is: 'refused'; code: string; reason: string } | { is: 'failed'; code: string };
/** Why a notice stays on the site: nothing of it was sent, and nothing will be (progress/data/koine-0.4/a02-t02-states.tsv, 16). */
export type Left =
  | 'limit' | 'launcher-stopped' | 'stopped' | 'paused' | 'other' | 'channel' | 'no-session' | 'closed' | 'not-ready' | 'old-channel'
  | 'refused' // by the ledger's guards
  | 'app'; // the other task's session is in the Antigravity App, where no notice is put in
/** What became of its event in the ledger; none, there is none to be. `rejected`: what the ledger agent told with it of events of others. */
export interface NoticeEntry {
  ledger?: Written | { is: 'writing' };
  rejected?: { type: string; subject: string; code: string; reason: string }[];
}
/** A notice from one session to another, as the site may have it (a02-t02-states.tsv, 12 to 16). */
export interface NoticeReport extends NoticeEntry {
  number: string;
  /** How often it has changed: of two the one with the greater is the later. */
  rev: number;
  at: string;
  from: NoticeParty;
  to: NoticeParty;
  kind?: string;
  about?: string;
  state: 'waiting' | 'sending' | 'delivered' | 'unknown' | 'left';
  /** Of `left`. */
  why?: string;
  /** When the session's record had it (UTC, to the second). */
  since?: string;
  ack?: NoticeEntry & { at: string };
  /** Left out once the site has it. */
  text?: string;
}
export interface NoticesReport {
  list: NoticeReport[];
  /** How many of a task's were not taken at all, in the last seven days. */
  missed: { task: string; n: number }[];
  /** The launcher's account of them cannot be read, and none is sent. */
  unread?: true;
}

/** The Antigravity App, as the site may have it: no address, no title, and no id of the App's own. */
export interface AppReport {
  app: 'on' | Exclude<Away, 'app-account'>;
  /** Who is signed in; null, that is not known. */
  account: number | 'other' | null;
  /** Those that the config has. */
  accounts: number[];
  sessions: AppSession[];
}
export interface AppSession {
  /** The first eight characters of the id that the launcher has made for it. */
  session: string;
  task: string;
  account: number;
  /**
   * `unsure`: it may have been opened, and nobody can tell. `shell`: at rest, and something runs in the background. `lost`: its account is signed in, and has no such
   * conversation. `unread`: nobody can tell at the moment, and it is not said to be at rest.
   */
  status: 'opening' | 'unsure' | 'idle' | 'shell' | 'busy' | 'waiting' | 'stopping' | 'lost' | 'unread';
  /** The model that it was opened with, and the one that is read back; null is not read yet. */
  asked: string;
  actual: string | null;
  /**
   * Since when it is put away in the App, its task being done (UTC, to the second): it is asked for no more, so that `status` is the last that is known, and a restart takes it
   * out again. A verifier from before this leaves it out, and a site from before it refuses the report (`withoutPutAway` of verifier/carry.ts).
   */
  archived?: string;
  /** The commands that ended and may still wait in the App: the next words in the session, whosever, bring them along. */
  queued?: string[];
  /** And those of them that came into the session after all. */
  late?: string[];
}

/** An answer that the owner has signed and the ledger has, with the question as he was shown it. */
export interface Given {
  /** Of the command that it was signed with. */
  digest: string;
  number: string;
  decision: string;
  /** When he signed it (UTC, to the second). */
  at: string;
  question: string;
  options: string[];
  chosen: string[];
  own?: string;
  note?: string;
  /** The passkey that it was signed with counts no more. */
  revoked?: true;
  had?: true;
}

export type Request =
  | { op: 'sync'; tasks: Record<string, TaskFact>; done: string[]; commands: string[]; line?: number; talk?: string[]; notices?: [string, number][]; antigravity?: true; leads?: true }
  | { op: 'do'; command: string; brief?: string; until: number; process: string }
  | { op: 'answers'; answers: Given[] };

export type SyncAnswer = {
  ok: true;
  /** Of this process of the launcher's alone. */
  process: string;
  journal: { id: string; lines: number; last: string; line?: string | null };
  sessions: SessionReport[];
  /**
   * The tasks that are told to pause. This alone says whether one is: the mark is set or lifted when 先停一下 or 继续 is received,
   * and a result such as `not-opened` or `still-running` says only that it was not said in the session.
   */
  paused: string[];
  /** Those that the verifier is to ask the ledger about. */
  tasks: string[];
  /** `unread`: the accounts of which not every session can be read, so that nobody can count. */
  seats: Seats | { unread: number[] };
  memory: Memory;
  commands: Record<string, Became | { state: 'none' }>;
  talk?: Reply[];
  notices?: NoticesReport;
  antigravity?: AppReport;
  leads?: LeadReport[];
};
export type DoAnswer = ({ ok: true } & Became) | { ok: false; code: 'wait'; why: Why; detail?: string } | { ok: false; code: 'late' };
export interface AnswersAnswer { ok: true; answers: Record<string, Became> }
export type Refusal = { ok: false; code: 'bad-request'; reason: string };

/** Commands named at once, and answers. */
const LISTED = 200;
export const ANSWERS = 50;
const DIGEST = /^[0-9a-f]{64}$/;

/** `v` as a request, or why it is none. */
export function readRequest(v: unknown): Request | string {
  if (!isObj(v)) return 'a request is a JSON object';
  const only = (...keys: string[]) => Object.keys(v).find(k => !['op', ...keys].includes(k));
  if (v.op === 'do') {
    const other = only('command', 'brief', 'until', 'process');
    if (other !== undefined) return `do has no ${other}`;
    if (typeof v.command !== 'string') return 'do names no command';
    if (v.brief !== undefined && (typeof v.brief !== 'string' || utf8Length(v.brief) > LIMITS.brief)) return 'the brief is no text of the length it may have';
    if (!Number.isSafeInteger(v.until)) return 'until is no moment of the machine\'s clock';
    if (typeof v.process !== 'string') return 'do names no process';
    return v as Request;
  }
  if (v.op === 'sync') {
    const other = only('tasks', 'done', 'commands', 'line', 'talk', 'notices', 'antigravity', 'leads');
    if (other !== undefined) return `sync has no ${other}`;
    if (!isObj(v.tasks) || !Object.values(v.tasks).every(isFact)) return 'tasks is not what the ledger says of each';
    for (const k of ['done', 'commands']) {
      const list = v[k];
      if (!Array.isArray(list) || list.length > LISTED || !list.every(d => typeof d === 'string' && DIGEST.test(d))) return `${k} is not a list of at most ${LISTED} digests`;
    }
    if (v.line !== undefined && !(Number.isSafeInteger(v.line) && (v.line as number) > 0)) return 'line is no number of a line';
    if (v.talk !== undefined && !(Array.isArray(v.talk) && v.talk.length <= LISTED && v.talk.every(n => typeof n === 'string'))) return `talk is not a list of at most ${LISTED} numbers`;
    if (v.notices !== undefined && !(Array.isArray(v.notices) && v.notices.length <= LISTED && v.notices.every(n => Array.isArray(n) && n.length === 2 && typeof n[0] === 'string' && Number.isSafeInteger(n[1])))) return `notices is not a list of at most ${LISTED} numbers, each with its last change`;
    for (const k of ['antigravity', 'leads']) if (v[k] !== undefined && v[k] !== true) return `${k} is only asked for`;
    return v as Request;
  }
  if (v.op === 'answers') {
    const other = only('answers');
    if (other !== undefined) return `answers has no ${other}`;
    return Array.isArray(v.answers) && v.answers.length <= ANSWERS && v.answers.every(isGiven) ? (v as Request) : `answers is not a list of at most ${ANSWERS} answers`;
  }
  return 'not a request of the launcher\'s';
}

const areTexts = (v: unknown): boolean => Array.isArray(v) && v.every(x => typeof x === 'string');
const isGiven = (v: unknown): v is Given =>
  isObj(v) && Object.keys(v).every(k => ['digest', 'number', 'decision', 'at', 'question', 'options', 'chosen', 'own', 'note', 'revoked', 'had'].includes(k)) && typeof v.digest === 'string' && DIGEST.test(v.digest)
  && ['number', 'decision', 'at', 'question'].every(k => typeof v[k] === 'string') && areTexts(v.options) && areTexts(v.chosen) && ['own', 'note'].every(k => v[k] === undefined || typeof v[k] === 'string')
  && validDateTime(v.at as string) && [v.revoked, v.had].every(x => x === undefined || x === true);
const isFact = (v: unknown): v is TaskFact =>
  isObj(v) && Object.keys(v).every(k => ['state', 'at', 'read', 'by'].includes(k)) && TASK_STATES.includes(v.state as TaskFact['state']) && typeof v.at === 'string' && validDateTime(v.at)
  && ['read', 'by'].every(k => v[k] === undefined || Number.isSafeInteger(v[k]));

/**
 * When a command is sent (design row 51): `idle`, once the session is not at work; `process`, at once, to the process and not to
 * the session; `now`, at once, to the session whatever it does; `soon`, like `now`, but it does not get old, and no later one takes its
 * place. Both are said again where nothing comes of them (OD-D731, OD-D735). The kinds that nobody carries out yet are here for the task that does.
 */
export const WHEN: Readonly<Record<string, 'idle' | 'process' | 'now' | 'soon'>> = {
  advance: 'idle', dispatch: 'idle',
  message: 'soon', handoff: 'soon',
  stop: 'process', restart: 'process',
  pause: 'now', resume: 'now', answer: 'now', permission: 'now',
};

/** How old a handing over may be when its turn comes (koine/0.4/A03/T01, design row 11). */
export const DAY_MS = 24 * 3_600_000;
/** How old one of `process` and `now` may be when it first comes (design row 51); and whether a command is one of these. */
export const FRESH_MS = 5 * 60_000;
export const getsOld = (kind: string): boolean => WHEN[kind] === 'process' || WHEN[kind] === 'now';
