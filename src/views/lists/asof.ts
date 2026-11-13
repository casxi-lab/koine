// The global "as of" day applied to the registers of the list pages: whether a row existed on that
// day, and the state it had then (from its state history). Without an as-of day every function
// returns its input unchanged.

import type { Day, Finding, FindingState, OwnerDecision, Time } from '@shared/model';
// Relative, not '@/data/asof': tests/site loads this module without the site's path aliases.
import { dayOfTime } from '../../data/asof';

/** The thing happened on or before the as-of day (or there is no as-of day). */
export const happenedBy = (t: Time | undefined, asOf: Day | undefined): boolean => !asOf || !t || dayOfTime(t) <= asOf;

/** The day of a timestamp is on or before the as-of day; unknown days count as not yet. */
export const dayBy = (d: Day | undefined, asOf: Day | undefined): boolean => !asOf || (!!d && d <= asOf);

function lastState(history: { t: Time; state: string }[] | undefined, asOf: Day): string | undefined {
  let s: string | undefined;
  for (const h of [...(history ?? [])].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))) {
    if (dayOfTime(h.t) > asOf) break;
    s = h.state;
  }
  return s;
}

/** The finding as it stood on the as-of day, or undefined when it was not registered yet. */
export function findingAt(f: Finding, asOf: Day | undefined): Finding | undefined {
  if (!asOf) return f;
  const added = f.addedIn ? dayOfTime(f.addedIn.t) : f.day;
  if (added && added > asOf) return undefined;
  const s = lastState(f.stateHistory, asOf);
  const removed = !!f.removedIn && dayOfTime(f.removedIn.t) <= asOf;
  if (!s) return { ...f, present: !removed };
  if (s === 'deleted') return { ...f, present: false };
  return { ...f, state: s as FindingState, present: !removed };
}

/** The owner decision as it stood on the as-of day, or undefined when it was not on the page yet. */
export function odAt(o: OwnerDecision, asOf: Day | undefined): OwnerDecision | undefined {
  if (!asOf) return o;
  if (o.addedIn && dayOfTime(o.addedIn.t) > asOf) return undefined;
  if (o.state !== 'decided') return o;
  const decided = o.decidedDay ?? (o.removedIn ? dayOfTime(o.removedIn.t) : undefined);
  return decided && decided > asOf ? { ...o, state: 'open', present: true } : o;
}
