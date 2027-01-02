// For how many days a task could have been begun that has no session (koine/0.4/A02/T01, design rows 82 and 83): since the last of its
// dependencies was closed, or the last task of its project, which made the room for it, whichever was later. No number of days
// is too many (OD-D722), so that this is told and nothing is made of it.

import type { EntityId, Time } from '../../shared/model.ts';
import type { Atlas } from '../data/atlas.ts';
import { closingRecord } from './gate.ts';
import { inAppOf, launcherOf, pausedOn } from './launcher.ts';
import { sessionOn, sessionsOf, type Since } from './sessions.ts';
import { decisionsNaming, eventsOf, lastEvent, stagesOf, timeOf, type BoardLive } from './steps.ts';

/** When a task was closed: its closing record's merge, or, while the bundle does not have that record, the event that confirmed it. */
export function closedAt(atlas: Atlas, live: BoardLive, id: EntityId): Time | undefined {
  const record = closingRecord(atlas, id);
  const event = lastEvent(live.recent, id, e => e.type === 'claim.confirm' && e.payload.claim === 'close');
  // A task that was opened again has an older record as well.
  return event && event.payload.record !== record?.id ? timeOf(live.recent, event.seq) : record?.addedAt;
}

/** Since when it could have been begun; undefined of one that cannot be, or that a session has. `atLeast`: it may have been longer, for something was closed at a time that is not read. */
export function freeSince(atlas: Atlas, live: BoardLive, task: EntityId): Since | undefined {
  const s = stagesOf(atlas, live).find(x => x.next.tasks.has(task)), kind = s?.next.tasks.get(task)!.step.kind;
  if (!s || (kind !== 'start' && kind !== 'start-reserved')) return undefined;
  const g = live.projection!.groups.main, l = launcherOf(live);
  // It waits for him, or for something else.
  if (pausedOn(live).includes(task) || g.tasks[task]?.wait || decisionsNaming(atlas, g).get(task)?.length) return undefined;
  if (sessionOn(sessionsOf(atlas, live), task).kind === 'own' || (l.is === 'on' && l.sessions.some(x => x.task === task)) || inAppOf(l, task)) return undefined;

  const deps = new Set(atlas.getAs(task, 'task')?.deps ?? []);
  const times = Object.keys(g.tasks).filter(id => g.tasks[id].closed && (id.startsWith(`${s.project}/`) || deps.has(id))).map(id => closedAt(atlas, live, id));
  const last = times.filter(t => t !== undefined).sort((a, b) => Date.parse(b) - Date.parse(a))[0], first = timeOf(live.recent, eventsOf(live.recent)[0]?.seq);
  // One whose time is not read was closed before the first of the events that the page holds.
  if (last !== undefined && (!times.includes(undefined) || !first || Date.parse(last) >= Date.parse(first))) return { at: last, ledger: true };
  return first ? { at: first, ledger: true, atLeast: true } : undefined;
}

/** `等了 3 天`, `等了至少 3 天`; of less than a day nothing. */
export function daysText(since: Since | undefined, now: number): string | undefined {
  const days = since ? Math.floor((now - Date.parse(since.at)) / 86_400_000) : 0;
  return days >= 1 ? `等了${since!.atLeast ? '至少' : ''} ${days} 天` : undefined;
}
