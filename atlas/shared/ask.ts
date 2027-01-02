// A question that the session of a task puts to the owner with `ask` (koine/0.4/A02/T03, design rows 1 to 7): what the ledger has of it, and
// what may not stand in it, for the ledger is public and keeps what it has. The session's channel server and the ledger's guards
// go by this one file, so a question that the one lets through is not refused by the other for its words.
//
// What looks like none of the forms below is not found: atlas/README.md says so.

import { sessionNameOf } from './session-names.ts';
import { type Unfit, unfit } from './session-text.ts';

export interface Ask {
  question: string;
  options: { label: string; description?: string }[];
  /** Whether several options may be chosen. */
  multiple: boolean;
  /** The label of the option that the session recommends, which is the first. */
  recommended?: string;
  /** Keys of the task's own criteria, as `D1`. */
  criteria?: string[];
}
/** The payload of its `decision.open`. */
export interface Asked {
  question: string;
  options: string[];
  tasks: string[];
  criteria: string[];
  asked_by: string;
}

/** The longest question and the longest option, in characters without what is added here; how many options; and how many questions at once. */
export const QUESTION = 600, OPTION = 300, FEWEST = 2, MOST = 6, AT_ONCE = 4;
/** How many questions a task may ask in 24 hours, and how many may be without an answer at a time. */
export const A_DAY = 12, OPEN = 8;
/** What is added to a question of which one option may be chosen. */
export const ONE = '（只选一项）';
const SEVERAL = '（可以选几项）', RECOMMENDED = '（推荐）';

/** The question as the ledger has it, asked by the session of `task`. */
export const askedOf = ({ question, options, multiple, recommended, criteria = [] }: Ask, task: string): Asked => ({
  question: `${question}${multiple ? SEVERAL : ONE}`,
  options: options.map(({ label, description }) => `${label}${description === undefined ? '' : `：${description}`}${label === recommended ? RECOMMENDED : ''}`),
  tasks: [task], criteria: criteria.map(c => `${task}#${c}`), asked_by: sessionNameOf(task),
});

export type Wrong = Exclude<Unfit, 'lines'> | 'newline' | 'mail' | 'path' | 'host' | 'address' | 'empty' | 'count' | 'twice' | 'recommended';
/** What is wrong, and with which option, from 0; with none of them: with the question. */
export interface Problem { wrong: Wrong; option?: number }

const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}(?![\w-])/i;
/** Paths that a Mac alone has; within another path or a URL they are none. */
const PATH = /(?<![\w.~-])(?:\/(?:Users|Volumes|private)|~)\//i;
/** Names that no public name server knows. */
const HOST = /(?<![\w.-])[\w-]+(?:\.[\w-]+)*\.(?:local|localdomain|internal|intranet|lan|corp|home\.arpa)(?!\.?[\w-])/i;
/** What may be an address, also right after a word and a colon (`IPv6:fd00::1`). */
const ADDRESS = /(?<![\d.])\d{1,3}(?:\.\d{1,3}){3}(?!\.?\d)|(?<=(?:^|[^\w:.])(?:\w*[g-z]\w*:)?)(?:[\da-f]{1,4}|:)(?::[\da-f]{0,4}){2,7}(?:(?:\.\d{1,3}){3})?/gi;

function wrongWith(text: string, most: number, isInner: (address: string) => boolean): Wrong | undefined {
  if (/[\n\u2028\u2029]/.test(text)) return 'newline';
  const why = unfit(text, most) ?? (text.includes('\t') ? 'control' : undefined);
  if (why) return why as Exclude<Unfit, 'lines'>;
  if (text.trim() === '') return 'empty';
  if (MAIL.test(text)) return 'mail';
  if (PATH.test(text)) return 'path';
  if (HOST.test(text)) return 'host';
  return [...text.matchAll(ADDRESS)].some(([a]) => isInner(a.replace(/(?<!:):$/, ''))) ? 'address' : undefined;
}
const without = (text: string, ...ends: string[]): string => text.slice(0, text.length - (ends.find(e => text.endsWith(e))?.length ?? 0));

/** Why this is no question for the ledger; undefined: it is one. `isInner`: whether an address is of a network of somebody's own (ledger/inner.ts). */
export function problemOf({ question, options }: Pick<Asked, 'question' | 'options'>, isInner: (address: string) => boolean): Problem | undefined {
  const wrong = wrongWith(without(question, ONE, SEVERAL), QUESTION, isInner);
  if (wrong) return { wrong };
  if (options.length < FEWEST || options.length > MOST) return { wrong: 'count' };
  const plain = options.map(o => without(o, RECOMMENDED));
  for (const [option, text] of plain.entries()) {
    const wrong = wrongWith(text, OPTION, isInner) ?? (plain.indexOf(text) < option ? 'twice' : option > 0 && text !== options[option] ? 'recommended' : undefined);
    if (wrong) return { wrong, option };
  }
  return undefined;
}
