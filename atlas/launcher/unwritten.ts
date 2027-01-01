// What of a session's reports the ledger does not have (koine/0.4/A02/T02, design rows 69 and 71): kept with the session in the roster, for its
// channel server forgets it when the session is started again, and given to the site with the session, in words alone. The board shows
// what the ledger has. So a report goes from here once it is stored, or one that was made after it is: the board is right again then.

import type { SessionReport, Written } from './protocol.ts';
import { stageOf } from './stage.ts';
import { type Draft, TASK, type Wrote } from './wire.ts';

export interface Unwritten {
  reports: { draft: Draft; at: number; written: Written }[];
  /** Events of others that the ledger agent refused, and told with the answer to one of these. */
  others: { id: string; at: number; type: string; subject: string; code: string }[];
}
/** The last so many of each; and how long the site has those of others, which nothing that the session does takes away. */
export const SHOWN = 5;
const WEEK_MS = 7 * 24 * 3_600_000;
const last = <T extends { at: number }>(all: Iterable<T>, after = -Infinity): T[] => [...all].filter(x => x.at > after).sort((a, b) => a.at - b.at).slice(-SHOWN);

/** What is kept once the channel server says this of the reports that it has written; undefined when there is nothing. */
export function unwrittenOf(was: Unwritten | undefined, wrote: readonly Wrote[], now: number): Unwritten | undefined {
  const reports = new Map(was?.reports.map(r => [r.draft.id, r])), others = new Map(was?.others.map(o => [o.id, o]));
  let stored = -Infinity;
  for (const { draft, at, written, rejected } of wrote) {
    if (!draft) continue;
    // Of one that an earlier server had written this one does not know when it was reported.
    const since = reports.get(draft.id)?.at ?? at ?? now;
    reports.set(draft.id, { draft, at: since, written });
    if (written.is === 'stored') stored = Math.max(stored, since);
    for (const { id, type, subject, code, at } of rejected) others.set(id, { id, at: Date.parse(at) || now, type, subject, code });
  }
  const kept = { reports: last(reports.values(), stored), others: last(others.values()) };
  return kept.reports.length + kept.others.length > 0 ? kept : undefined;
}

/** As the site may have it. */
export function shownOf({ reports, others }: Unwritten, projects: readonly string[], now: number): Pick<SessionReport, 'unwritten' | 'refused'> {
  const unwritten = reports.flatMap(({ draft, written: w }) => {
    const s = stageOf(draft, projects);
    return s && w.is !== 'stored' ? [{ batch: s.batch, phase: s.phase, ...(s.round !== undefined && { round: s.round, edge: s.edge }), is: w.is, ...('code' in w && { code: w.code }) }] : [];
  });
  const recent = last(others, now - WEEK_MS);
  return { ...(unwritten.length > 0 && { unwritten }), ...(recent.length > 0 && { refused: recent.map(({ type, subject, code }) => ({ type, code, ...(TASK.test(subject) && { task: subject }) })) }) };
}
