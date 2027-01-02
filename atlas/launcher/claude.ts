// What the launcher reads of Claude Code (koine/0.4/A02/T01, design rows 22 to 24, 50 and 53): the file of a session's state, the
// session's record, what its status line was given, and its screen. None of the forms but the status line's is documented; they
// are as 2.1.358 writes them. What is not understood is not known, and nothing is sent or pressed on it.

import { closeSync, existsSync, fstatSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import path from 'node:path';
import { isObj } from '../shared/ledger/validate.ts';

/** The version that the dialogs below were seen with. */
export const DIALOGS_OF = '2.1.358';

export interface SessionFile {
  id: string;
  status: 'idle' | 'shell' | 'busy' | 'waiting' | undefined;
  /** When the status changed last, in milliseconds. */
  since: number;
  version: string;
}

/** `sessions/<pid>.json` of an account. It holds a token too: nothing but these is taken from it. */
export function sessionFile(account: string, pid: number): SessionFile | undefined {
  const v = json(path.join(account, 'sessions', `${pid}.json`));
  if (!isObj(v) || typeof v.sessionId !== 'string') return undefined;
  const status = (['idle', 'shell', 'busy', 'waiting'] as const).find(s => s === v.status);
  return { id: v.sessionId, status, since: Number(v.statusUpdatedAt) || 0, version: String(v.version) };
}

export const atRest = (f: SessionFile | undefined): boolean => f?.status === 'idle' || f?.status === 'shell';

function json(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/** When a file was written last, in milliseconds; 0 where that cannot be read. */
function writtenAt(file: string): number {
  try {
    return statSync(file).mtimeMs;
  } catch {
    return 0;
  }
}

/** What the status line's command was given last; `context`: how much of it is used, in whole percent of where Claude Code compacts it. */
export interface StatusLine {
  model: string | null;
  effort: string | null;
  context: number | null;
}
/**
 * The same, from the `file` that the command wrote. One that was written before `since`, in milliseconds, is left of an earlier process of the
 * session, and says nothing of this one.
 */
export function statusLine(file: string, since = 0): StatusLine {
  const v = writtenAt(file) >= since ? json(file) : undefined, of = (x: unknown, key: string) => (isObj(x) && typeof x[key] === 'string' ? (x[key] as string) : null);
  return isObj(v) ? { model: of(v.model, 'id'), effort: of(v.effort, 'level'), context: usedOf(v.context_window) } : { model: null, effort: null, context: null };
}
/** Only the share that Claude Code itself gives: it alone knows where it compacts. Down to the whole, so that none is said to be at a line that it has not reached. */
function usedOf(v: unknown): number | null {
  const used = isObj(v) ? v.used_percentage : undefined;
  return typeof used === 'number' && Number.isFinite(used) && used >= 0 ? Math.min(100, Math.floor(used)) : null;
}

// The screen.

/** Whether the line `○ medium · ultracode · /effort` says ultracode; null when the screen has no such line now. */
export function ultracodeOn(screen: string): boolean | null {
  const line = screen.split('\n').findLast(l => /\S · \/effort\s*$/.test(l));
  return line === undefined ? null : / · ultracode · \/effort\s*$/.test(line);
}

export interface Dialog {
  /** In its first line. */
  title: string;
  /** The option it stands at when nobody has moved it. */
  standsAt: RegExp;
  key: 'Enter' | 'Escape';
}
/** The dialogs that a key is pressed for (a02-t01-dialogs.tsv, rows 1 and 2); of the others on that list none is, nor of any not on it. */
export const DIALOGS: readonly Dialog[] = [
  { title: 'Loading development channels', standsAt: /^I am using this for local development$/, key: 'Enter' },
  // Enter would change the account's setting.
  { title: 'Autocompact now defaults to 400k tokens', standsAt: /^Apply\b/, key: 'Escape' },
];

/**
 * The dialog on the screen: one of the list, `unknown`, or undefined when there is none. A dialog fills the screen from its last
 * rule down to the line that says which keys it takes. What a conversation says of dialogs stands above the input, which has
 * other lines below it, so it is none.
 */
export function dialogOn(screen: string): Dialog | 'unknown' | undefined {
  const lines = screen.split('\n').map(l => l.trim()).filter(Boolean);
  if (!/^(enter|esc) to \w/i.test(lines.at(-1) ?? '')) return undefined;
  const at = lines.findLastIndex(l => /^─{20,}$/.test(l));
  if (at === -1) return 'unknown';
  const chosen = lines.slice(at + 1).filter(l => l.startsWith('❯')).map(l => l.replace(/^❯\s*(\d+\.\s*)?/, ''));
  return DIALOGS.find(d => lines[at + 1].includes(d.title) && chosen.length === 1 && d.standsAt.test(chosen[0])) ?? 'unknown';
}

/** Whether the screen has the line where one writes: below a rule, which may end in the session's title. */
export const hasInput = (screen: string): boolean => /^─{20,}.*\n❯/m.test(screen);

// The record of a session: `projects/<its working directory>/<id>.jsonl`, to which Claude Code only adds.

/** The session's record, once it has one. */
export function recordOf(account: string, id: string): string | undefined {
  const projects = path.join(account, 'projects');
  if (!existsSync(projects)) return undefined;
  return readdirSync(projects).map(d => path.join(projects, d, `${id}.jsonl`)).find(f => existsSync(f));
}
/**
 * Whether the session's record is there. `gone` only where every directory of records of the account was looked into and none has it, not that of
 * its workspace alone: Claude Code clears old records away. What cannot be read, and an account without those directories, as when its volume is not there, say nothing.
 */
export function recordIs(account: string, id: string): 'there' | 'gone' | 'unread' {
  const projects = path.join(account, 'projects');
  let dirs: string[], unread = false;
  try {
    dirs = readdirSync(projects);
  } catch {
    return 'unread';
  }
  for (const d of dirs) {
    try {
      statSync(path.join(projects, d)); // of a link whose target is not there it throws
      if (statSync(path.join(projects, d, `${id}.jsonl`), { throwIfNoEntry: false })) return 'there';
    } catch {
      unread = true;
    }
  }
  return unread || dirs.length === 0 ? 'unread' : 'gone';
}
/**
 * Every record in the account of a session with this id, or of each whose id begins so, and how long it is: a session has one for each workspace that it was gone on with in.
 * None, where not all of them can be seen; where nobody has opened anything in the account yet, there are none.
 */
export function recordsOf(account: string, name: string): { id: string; size: number }[] | undefined {
  const projects = path.join(account, 'projects');
  try {
    if (!statSync(account).isDirectory()) return undefined;
    if (!statSync(projects, { throwIfNoEntry: false })) return [];
    return readdirSync(projects, { withFileTypes: true }).filter(d => !d.isFile()).flatMap(({ name: d }) => readdirSync(path.join(projects, d)).filter(f => f.startsWith(name) && f.endsWith('.jsonl')).map(f => ({ id: f.slice(0, -'.jsonl'.length), size: statSync(path.join(projects, d, f)).size })));
  } catch {
    return undefined;
  }
}
export const sizeOf = (file: string | undefined): number => (file === undefined ? 0 : (statSync(file, { throwIfNoEntry: false })?.size ?? 0));

/**
 * How a message came into the session, the time that it was sent as `seq`: as a turn of its own, or into another one that was going on (`merged`). `at`: when, in milliseconds.
 * `ended`: when it was seen that the turn that it came into is over, by the clock that `readOn` was given. `begun`, of a turn of its own: whether the session has said or done
 * something in it. Claude Code writes a line for it where it did not, for an error of the API or when the conversation is opened again after one that was broken off: `false`.
 * So it is where other words come later than with it and the session had no line until then: that turn was broken off, and what the session says from there on is of theirs.
 *
 * Into a turn that is going on Claude Code puts it with words of its own around it: that it is not from the user, and not to be done. A session may do it there all the same, or
 * not: both were seen, and neither is to be counted on. The system prompt (prompts.ts) is not to teach them to do it: what is within such words anybody can write who gets a text
 * into the output of a tool, and he would be taken for the owner then. So a message that is to be done has to be a turn of its own, and the launcher sends it again when the other
 * one is over.
 */
export interface Arrival {
  seq: number;
  how: 'own' | 'merged';
  at: number;
  ended?: number;
  begun?: boolean;
}
/** Whether the session says or does something in this line, and not Claude Code in its name: that writes one for an error of the API, and for a turn that was broken off once the conversation is opened again. */
const isItsOwn = (l: Record<string, unknown>): boolean => l.type === 'assistant' && l.isApiErrorMessage !== true && !(isObj(l.message) && l.message.model === '<synthetic>');
/** How long words without an answer are taken to begin a turn. */
const BEGIN_MS = 60_000;
/** Words that waited together are put into one turn, and their lines are some milliseconds apart: 27 at most, in the 8 pairs that real records had on 2027-01-01. */
const TOGETHER_MS = 1000;
/** Of the message of a number: how far the record was read for it, each time that it came, in order, and what the record has since a turn ended last: an answer, or since when words that may get one. */
export interface Seen {
  read: number;
  arrivals: Arrival[];
  next?: 'answered' | number;
}

/**
 * Read on in a record to its last whole line, and note in `seen` what has come of the message of this number: each arrival, and when its turn was over. Only what Claude
 * Code itself says came from the channel counts, and of that only the outermost tag: the number also stands in what the session writes, and may in a brief. At the end of each
 * turn Claude Code writes `turn_duration`, also where an agent goes on in the background, for which the session's file says busy. A record of a version that writes none has no
 * end of a turn in it: then it is over when the session is at rest, by its file (`state`, where that is read and of this conversation). Nor is one written for a turn that a stop
 * broke off, or, most often, an error of the API, such as a quota that is used up: that one is over with the next end that is written, or when the session is at rest, which it
 * is at once where no agent goes on in the background. What an agent of the session's writes there is no turn of the session. `clock`: the machine's, now.
 */
export function readOn(file: string, number: string, seen: Seen, clock: number, state?: SessionFile): void {
  const { arrivals } = seen, fd = openSync(file, 'r');
  let bytes: Buffer, start: number;
  try {
    const size = fstatSync(fd).size;
    start = size < seen.read ? 0 : seen.read;
    bytes = Buffer.alloc(size - start);
    bytes = bytes.subarray(0, readSync(fd, bytes, 0, bytes.length, start));
  } finally {
    closeSync(fd);
  }
  const end = bytes.lastIndexOf(0x0a) + 1;
  const areOver = (which: (a: Arrival) => boolean) => arrivals.filter(which).forEach(a => (a.ended ??= clock));
  for (const line of bytes.subarray(0, end).toString('utf8').split('\n')) {
    const own = arrivals.findLast(a => a.how === 'own' && a.ended === undefined && a.begun === undefined);
    // Of a turn that has an answer the rest of its lines says no more, and they are many.
    if (seen.next === 'answered' && !own && !line.includes(number) && !line.includes('turn_duration')) continue;
    const l = lineOf(line);
    if (!l || l.isSidechain === true) continue;
    const came = arrivalIn(l, number);
    if (came && !arrivals.some(a => a.seq === came.seq)) arrivals.push(came);
    if (own && l.type === 'user' && isObj(l.origin) && came?.seq !== own.seq && !(Math.abs(Date.parse(String(l.timestamp)) - own.at) < TOGETHER_MS)) own.begun = false;
    if (own && l.type === 'assistant') own.begun = isItsOwn(l);
    if (isItsOwn(l)) seen.next = 'answered';
    else if (l.type === 'user' && seen.next !== 'answered') seen.next = clock;
    else if (l.type === 'system' && l.subtype === 'turn_duration') {
      areOver(() => true);
      seen.next = undefined;
    }
  }
  seen.read = start + end;
  // At rest since before its own words came, that turn has not begun; and does not any more, where they got no answer in their time.
  const isNone = typeof seen.next === 'number' && clock - seen.next >= BEGIN_MS;
  if (state && atRest(state)) areOver(a => a.how === 'merged' || state.since > a.at || isNone);
}

/**
 * Whether the next turn goes on by now, so that what is sent would come into it. A session at rest has begun none, whatever its record has. With an answer it goes on until its end is
 * written. Words alone may get no answer: of a command that Claude Code does by itself, or of what it only tells the session, no turn comes. They count for a minute and not for
 * good, for the end of a turn that never was is never written, and with an agent in the background the session is not at rest either.
 */
export const nextHasBegun = ({ next }: Seen, clock: number, state: SessionFile): boolean => !atRest(state) && (next === 'answered' || (next !== undefined && clock - next < BEGIN_MS));

function lineOf(line: string): Record<string, unknown> | undefined {
  try {
    const l: unknown = JSON.parse(line);
    return isObj(l) ? l : undefined;
  } catch {
    return undefined;
  }
}

function arrivalIn(l: Record<string, unknown>, number: string): Arrival | undefined {
  const merged = l.type === 'attachment' && isObj(l.attachment) && l.attachment.type === 'queued_command' ? l.attachment : undefined;
  const given = merged ?? (l.type === 'user' ? l : undefined);
  if (!given || !isObj(given.origin) || given.origin.kind !== 'channel' || given.origin.server !== 'atlas') return undefined;
  const tag = tagOf(merged ? merged.prompt : isObj(l.message) ? l.message.content : undefined);
  const at = Date.parse(String(l.timestamp)), seq = Number(tag?.seq);
  if (tag?.number !== number || !(seq > 0) || Number.isNaN(at)) return undefined;
  return { seq, how: merged ? 'merged' : 'own', at };
}

/** The attributes of the tag that Claude Code has put around a message. */
function tagOf(content: unknown): Record<string, string> | undefined {
  const text = Array.isArray(content) ? (content[0] as { text?: unknown } | undefined)?.text : content;
  const m = typeof text === 'string' ? /^<channel((?: [a-z_]+="[^"]*")+)>/.exec(text) : null;
  return m ? Object.fromEntries([...m[1].matchAll(/ ([a-z_]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])) : undefined;
}
