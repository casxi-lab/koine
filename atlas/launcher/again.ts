// What is said to a session once more, for nothing came of it: a message of the owner's, 先停一下 and 继续 (koine/0.4/A02/T04, OD-D731, OD-D735; launcher.ts) and his answer to a
// question of the session's (koine/0.4/A02/T03; questions.ts), all by what is here. What comes into another turn may not be done there (claude.ts, `Arrival`): it is said again when that
// turn is over, and only a turn of its own counts as said. The launcher says one after the other in each session: 先停一下 and 继续 first, and the others as they were signed (`sayAgain` there).

import type { Arrival, Seen, SessionFile } from './claude.ts';

/** How long a session has after the turn of what was said to it to answer that, before it is said once more, where it is at work all the while: with an agent in the background it
 *  may be so for hours (DD-624). */
export const ANSWER_MS = 10 * 60_000;
/** How often such a one is said as a turn of its own; and how often in all. */
export const OWN_MOST = 2, SAID_MOST = 4;
/** How long one that was said again and is not in the record keeps the next one back. */
export const LOST_MS = 120_000;
/** How long after its file says that a session is at rest the last lines of its turn may still come into its record. Measured: up to a tenth of a second. */
const LATE_MS = 1000;

/** What the session's record has of one that was sent, and when it was sent last, by the machine's clock. */
export interface Sent extends Seen { since: number }

export const isOwn = ({ how }: Arrival): boolean => how === 'own';
/** Whether it came into another turn, the last time that it came. */
export const isMerged = ({ arrivals }: Seen): boolean => arrivals.at(-1)?.how === 'merged';
/** Whether one that was said so `often` may be once more. */
export const isLeft = ({ arrivals }: Seen, often: number): boolean => often < SAID_MOST && arrivals.filter(isOwn).length < OWN_MOST;
/** Whether a line of the session's may still come for the turn of its own that it had last, and had none yet: with `file` read, that turn would be over without one. */
export function isLate({ arrivals }: Seen, file: SessionFile, now: number): boolean {
  const last = arrivals.at(-1);
  return last !== undefined && isOwn(last) && last.begun === undefined && Math.abs(now - file.since) < LATE_MS;
}
/** Whether one that was said again, as `seq`, is in its turn, or may be about to. */
export function hasItsTurn({ arrivals, since }: Sent, seq: number, clock: number): boolean {
  const arrival = arrivals.find(a => a.seq === seq);
  return seq > 1 && (arrival ? arrival.ended === undefined : clock - since < LOST_MS);
}
