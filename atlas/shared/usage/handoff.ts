// What there is to say of a session before it cannot go on (koine/0.4/A03/T01 D3): how full its context is, and what ./forecast.ts says of
// the week's quota of its account. The rules and their cases are the frozen list progress/data/koine-0.4/a03-t01-hints.tsv, by whose
// rows the comments go. It is a hint and no more: nothing is sent, stopped or held back for it, and the launcher and the verifier do not
// read it (D4). Pure: the time is given, the words are the page's, and no pace is worked out here a second time.

import { DAY, HOUR, type Forecast } from './forecast.ts';

/** So much of the context, in percent, leaves enough of it to hand over with: at 100 Claude Code compacts it (1, 2; design row 65). */
const FULL = 80;
/** Used up within `SOON`, and then for `LONG` or more until the quota is given anew: a shorter wait is less trouble than handing over (4 to 8; design row 66). */
const SOON = DAY, LONG = 3 * HOUR;

export interface Session {
  /** `lead`: it leads a project's stage, and can be handed over. `task`: it is not handed over, and waits for the quota (17, 18). `other`: nothing is said of it, whatever is read (19). */
  is: 'lead' | 'task' | 'other';
  runs: boolean;
  /** Another session has taken over from it. */
  handed: boolean;
  /** How much of its context is used, in percent; null: no reading. */
  context: number | null;
  /** The week's quota of its account; null: nothing is known of it. */
  quota: Forecast | null;
}

/**
 * Of the quota, `out`: when it is used up, and at which pace, that of the last 24 hours or of the last 6. Without it, it is as good as used up.
 * `resets`: null, that was not read, and nobody can say how long it would have to wait.
 */
export type Reason = { what: 'context'; used: number } | { what: 'quota'; out?: { at: number; by: 'day' | 'six' }; resets: number | null };

/** What there is to say of it at `now`; nothing where the list is empty. */
export function reasonsOf({ is, runs, handed, context, quota }: Session, now: number): Reason[] {
  if (is === 'other' || !runs || handed) return [];
  const full: Reason[] = is === 'lead' && context !== null && context >= FULL ? [{ what: 'context', used: context }] : [];
  const out = quota && quotaReason(quota, now);
  return out ? [...full, out] : full;
}

function quotaReason({ state, day, six, resets }: Forecast, now: number): Reason | undefined {
  const isLong = (from: number) => resets === undefined || resets - from >= LONG;
  const why = (out?: { at: number; by: 'day' | 'six' }): Reason => ({ what: 'quota', ...(out && { out }), resets: resets ?? null });
  if (state === 'gone') return isLong(now) ? why() : undefined;
  // A week that has just begun to be used has paces too, and nobody can go by them (12); the other states have none (13).
  if (state !== 'runs-out' && state !== 'near' && state !== 'lasts') return undefined;
  const ends = [{ at: day?.out, by: 'day' as const }, { at: six?.out, by: 'six' as const }].flatMap(({ at, by }) => (at === undefined ? [] : [{ at, by }]));
  const [first] = ends.sort((a, b) => a.at - b.at);
  return first && first.at - now <= SOON && isLong(first.at) ? why(first) : undefined;
}
