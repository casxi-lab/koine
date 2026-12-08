// Which wait reason a task shows (koine's docs/governance/metadata.md, 等待原因; batch 2's
// verification L-f; batch 3's review L4): stopping and pausing leave a set wait in place, so a task
// may hold several, and the snapshot T56, the active-slot function and the next step of
// koine/0.3/A03/T01 show one. This is the one copy (ADR-0076 decision 4): the first of
// - `owner-pause` (only the owner lifts it);
// - `stopped`, with the `until` of the stop (the projection does not keep it: `stopUntils` reads it
//   from the events, the one copy of that reading too; verification R3-L3);
// - the wait a session set, with its `on` and `until`;
// - `not-in-slot`: started, not complete, and holding no active slot.
// The work state then reads BLOCKED when the reason's row of 等待原因 says so (the spec's
// `waitReasons`), as `not-in-slot` does; the projection's work state knows only the first three.

import { groupOfEvent, ownerOf, type LedgerEvent, type TaskState } from './projection.ts';
import type { LedgerSpec } from './spec.ts';

export interface ShownWait { reason: string; on: string | null; until: string | null }

export function shownWait(t: Pick<TaskState, 'paused' | 'stopped' | 'wait' | 'start' | 'closed'>, o: { inSlot: boolean; stopUntil: string | null }): ShownWait | null {
  if (t.paused) return { reason: 'owner-pause', on: null, until: null };
  if (t.stopped) return { reason: 'stopped', on: null, until: o.stopUntil };
  if (t.wait) return { reason: t.wait.reason, on: t.wait.on, until: t.wait.until };
  if (t.start === 'effective' && !t.closed && !o.inSlot) return { reason: 'not-in-slot', on: null, until: null };
  return null;
}

/**
 * The `until` of each task's last stop in a group, in one pass over the events in seq order: a
 * `task.stop` sets it, a `task.resume` clears it, and a cutover of a project drops what the shadow
 * group holds of it (as the projection does).
 */
export function stopUntils(spec: LedgerSpec, events: readonly LedgerEvent[], group: 'main' | 'shadow' = 'main'): Map<string, string | null> {
  const out = new Map<string, string | null>();
  for (const ev of events) stopStep(spec, out, ev, group);
  return out;
}

/** One event of `stopUntils`, in seq order (the incremental index of shared/ledger/facts.ts applies it too). */
export function stopStep(spec: LedgerSpec, out: Map<string, string | null>, ev: LedgerEvent, group: 'main' | 'shadow'): void {
  if (group === 'shadow' && ev.type === 'cutover') for (const t of [...out.keys()]) if (ownerOf(spec, t) === ev.subject) out.delete(t);
  if (groupOfEvent(spec, ev) !== group) return;
  if (ev.type === 'task.stop') out.set(ev.subject, typeof ev.payload.until === 'string' ? ev.payload.until : null);
  if (ev.type === 'task.resume') out.delete(ev.subject);
  // An imported stop (a genesis `task.stop`, koine/0.3/A05/T02): its until is `—`, read from no prose.
  const v = ev.type === 'genesis' && ev.payload.fact === 'task.stop' ? ev.payload.value : undefined;
  const x = v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
  if (x && typeof x.task === 'string' && new RegExp(spec.shapes.task).test(x.task)) {
    if (x.removed === true) out.delete(x.task as string);
    else out.set(x.task as string, typeof x.until === 'string' ? x.until : null);
  }
}

/** The `until` of a task's stop in force (null when it is not stopped or the stop gave none). */
export const stopUntilOf = (spec: LedgerSpec, events: readonly LedgerEvent[], task: string, group: 'main' | 'shadow' = 'main'): string | null =>
  stopUntils(spec, events, group).get(task) ?? null;

/** The work state with the shown wait: BLOCKED when the wait's reason is one that blocks. */
export function shownWork(spec: { waitReasons: Readonly<LedgerSpec['waitReasons']>; work: Pick<LedgerSpec['work'], 'blocked'> }, t: Pick<TaskState, 'closed' | 'work'>, w: ShownWait | null): string {
  if (!t.closed && w && Object.hasOwn(spec.waitReasons, w.reason) && spec.waitReasons[w.reason].blocked) return spec.work.blocked;
  return t.work;
}
