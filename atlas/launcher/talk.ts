// What the sessions said to the owner and his site does not have yet (koine/0.4/A02/T02, design rows 21 to 23): `talk.json` in the
// launcher's state directory, 0600, written whole each time as the roster is. A session is told that its reply is taken once it is in
// this file, and it leaves the file once the verifier says that the site has it: a message has one reply, so the file does not grow.
// The journal says which messages were answered, and never with what.
//
// The texts of the notices between the sessions are here too, by their numbers (design row 21), from before the notice is in the account of
// them (notices.ts) until nothing is left to be done with one: it is sent or never will be, and the site has it.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Reply } from './protocol.ts';

/** How many are given at once (deploy/atlas_server/commands.py, TALK). */
export const AT_ONCE = 10;

export class Talk {
  /** In the order they came. */
  replies: readonly Reply[];
  /** The notices'. */
  texts: Readonly<Record<string, string>>;
  private readonly file: string;
  private readonly write: typeof writeWhole;

  constructor(dir: string, write: typeof writeWhole = writeWhole) {
    this.file = path.join(dir, 'talk.json');
    this.write = write;
    const kept = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Pick<Talk, 'replies'> & { notices?: Talk['texts'] }) : { replies: [] };
    this.replies = kept.replies;
    this.texts = kept.notices ?? {};
  }

  private save(replies: readonly Reply[], texts = this.texts): void {
    this.write(this.file, `${JSON.stringify({ replies, ...(Object.keys(texts).length > 0 && { notices: texts }) }, null, 1)}\n`);
    this.replies = replies;
    this.texts = texts;
  }
  add(reply: Reply): void {
    this.save([...this.replies, reply]);
  }
  /** The site has those with these numbers. */
  drop(numbers: readonly string[]): void {
    const left = this.replies.filter(r => !numbers.includes(r.number));
    if (left.length < this.replies.length) this.save(left);
  }
  note(number: string, text: string): void {
    this.save(this.replies, { ...this.texts, [number]: text });
  }
  /** Keep the texts of no notices but these. */
  keep(numbers: ReadonlySet<string>): void {
    const left = Object.entries(this.texts).filter(([n]) => numbers.has(n));
    if (left.length < Object.keys(this.texts).length) this.save(this.replies, Object.fromEntries(left));
  }
}
