// What the sessions said to the owner and his site does not have yet (koine/0.4/A02/T02, design rows 21 to 23): `talk.json` in the
// launcher's state directory, 0600, written whole each time as the roster is. A session is told that its reply is taken once it is in
// this file, and it leaves the file once the verifier says that the site has it: a message has one reply, so the file does not grow.
// The journal says which messages were answered, and never with what.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Reply } from './protocol.ts';

/** How many are given at once (deploy/atlas_server/commands.py, TALK). */
export const AT_ONCE = 10;

export class Talk {
  /** In the order they came. */
  replies: readonly Reply[];
  private readonly file: string;
  private readonly write: typeof writeWhole;

  constructor(dir: string, write: typeof writeWhole = writeWhole) {
    this.file = path.join(dir, 'talk.json');
    this.write = write;
    this.replies = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Pick<Talk, 'replies'>).replies : [];
  }

  private save(replies: readonly Reply[]): void {
    this.write(this.file, `${JSON.stringify({ replies }, null, 1)}\n`);
    this.replies = replies;
  }
  add(reply: Reply): void {
    this.save([...this.replies, reply]);
  }
  /** The site has those with these numbers. */
  drop(numbers: readonly string[]): void {
    const left = this.replies.filter(r => !numbers.includes(r.number));
    if (left.length < this.replies.length) this.save(left);
  }
}
