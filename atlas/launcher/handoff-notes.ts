// The notes that the sessions which lead a project's stage leave when they hand over, and which of them counts for a command (koine/0.4/A03/T01, design
// rows 23 to 30). By a note a session is stopped and another one opened, so where it cannot be told whether one is meant, there is none, and nothing is done.
//
// What a note says is a session's word and nobody else's. Of each file one line alone is looked for here, which has the number of a command in it, and nothing of the
// file is given on but its name: that is said to the new session, and has room for a date and the short names of tasks, and for no other word.

import { closeSync, constants, fstatSync, openSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** As docs/governance/tracking.md has the name of such a note. */
const NAME = /^[0-9]{4}-[0-9]{2}-[0-9]{2}-project([+][a-z][0-9]{2}-t[0-9]{2})*[.]md$/;
/** The longest name, in characters, and the longest note, in bytes. */
const LONGEST = 200, LARGEST = 1 << 20;

/** Where the notes of a stage are, in `dir` of the config: in `koine-0.4` those of `koine/0.4`. */
export const notesOf = (dir: string, stage: string): string => path.join(dir, stage.replace('/', '-'));

/** The line that a session writes into its note for the command of this number, on a line of its own. */
export const numberLine = (number: string): string => `交接命令：${number}`;

/** What stands before a line in a list or a quotation, each time that it does. */
const MARKS = /^(?:(?:>|(?:[-*+]|[0-9]+[.)])[ \t])[ \t]*)+/;
/** A line as it is compared: a colon of either width, and without what Markdown puts around it. */
const plain = (line: string): string => line.trim().replace(MARKS, '').replace(/[`*]/g, '').trim().replace(':', '：');
/** The whole line has to be it. A longer one than a name may be cannot, and is not looked into. */
const hasNumber = (text: string, number: string): boolean => text.split('\n').some(l => l.length <= LONGEST && plain(l) === numberLine(number));

/** What is in a file that is none but a plain one of that size; a link is not followed, and a pipe is not waited for. */
function noteIn(file: string): string | undefined {
  let fd: number;
  try {
    fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  } catch {
    return undefined;
  }
  try {
    const is = fstatSync(fd);
    return is.isFile() && is.size <= LARGEST ? readFileSync(fd, 'utf8') : undefined;
  } catch {
    return undefined;
  } finally {
    closeSync(fd);
  }
}

/** The note that counts: the name of its file, and the number that it has. */
export interface Note {
  number: string;
  file: string;
  /** Its session was stopped before it had said that it is done, so something may be missing in it. */
  partial?: true;
}

/**
 * The note in `dir` that has the first of `numbers` that any has; where that is not one alone, how many have it. What is not of the form or cannot be read is not seen.
 */
export function findNote(dir: string, numbers: readonly string[]): Pick<Note, 'number' | 'file'> | { count: number } {
  let names: string[];
  try {
    names = readdirSync(dir).filter(n => n.length <= LONGEST && NAME.test(n));
  } catch {
    return { count: 0 };
  }
  const notes = names.map(file => ({ file, text: noteIn(path.join(dir, file)) ?? '' }));
  for (const number of numbers) {
    const has = notes.filter(n => hasNumber(n.text, number));
    if (has.length > 0) return has.length === 1 ? { number, file: has[0].file } : { count: has.length };
  }
  return { count: 0 };
}

/** How long each record of a session is, in bytes, by the account that has it. An account can have several, each in the directory of the workspace that it went on in. */
export type Lengths = Readonly<Record<string, readonly number[]>>;

/**
 * The note of a handing over that came to nothing, which counts for the next one of the same session while nothing was done in that since (`numbersFor`). `file`: none where
 * not one file alone had the number then. `record`: how long the session's record was once its process had ended, for Claude Code writes some lines more when it does.
 */
export interface Kept extends Omit<Note, 'file'> {
  file?: string;
  record: Lengths;
}

/**
 * How long the records of a session are in all `accounts`, one that has none left out. `read`: the lengths in one account, or undefined where they cannot be told.
 * `isAnother`: another conversation was begun in its process (/clear), and what was done there its own record does not have. None, where it cannot be compared.
 */
export function lengthsOf(accounts: readonly string[], read: (account: string) => readonly number[] | undefined, isAnother = false): Lengths | undefined {
  const all = accounts.map(a => [a, read(a)] as const);
  if (isAnother || all.every(([, of]) => of?.length === 0) || all.some(([, of]) => of === undefined || of.some(n => !(n > 0)))) return undefined;
  return Object.fromEntries(all.filter(([, of]) => of!.length > 0).map(([a, of]) => [a, [...of!].sort((x, y) => x - y)]));
}

/** Whether nothing was written to the records since. One that is shorter now, or that is in another account as well, is not the same either. */
const isSame = (then: Lengths, now: Lengths | undefined): boolean => now !== undefined && JSON.stringify(then) === JSON.stringify(now);

/**
 * The numbers by which a note counts for the command `number`, that of the command first. Only of a session that has stopped is anything `kept`; `now`: how long its record is now.
 * Of one that runs there is none but this command's: it was asked for a new note, and an older one says how things stood before.
 */
export const numbersFor = (number: string, kept?: Kept, now?: Lengths): string[] => (kept && isSame(kept.record, now) ? [number, kept.number] : [number]);
