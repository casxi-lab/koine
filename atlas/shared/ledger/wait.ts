// Which wait reason a task shows (koine's docs/governance/metadata.md, 等待原因; batch 2's
// verification L-f; batch 3's review L4): stopping and pausing leave a set wait in place, so a task
// may hold several, and the snapshot T56, the active-slot function and the next step of
// koine/0.3/A03/T01 show one. This is the one copy (ADR-0076 decision 4): the first of
// - `owner-pause` (only the owner lifts it);
// - `stopped`, with the `until` of the stop (the projection does not keep it; the caller passes it);
// - the wait a session set, with its `on` and `until`;
// - `not-in-slot`: started, not complete, and holding no active slot.
// The work state then reads BLOCKED when the reason's row of 等待原因 says so (the spec's
// `waitReasons`), as `not-in-slot` does; the projection's work state knows only the first three.

import type { TaskState } from './projection.ts';
import type { LedgerSpec } from './spec.ts';

export interface ShownWait { reason: string; on: string | null; until: string | null }

export function shownWait(t: TaskState, o: { inSlot: boolean; stopUntil: string | null }): ShownWait | null {
  if (t.paused) return { reason: 'owner-pause', on: null, until: null };
  if (t.stopped) return { reason: 'stopped', on: null, until: o.stopUntil };
  if (t.wait) return { reason: t.wait.reason, on: t.wait.on, until: t.wait.until };
  if (t.start === 'effective' && !t.closed && !o.inSlot) return { reason: 'not-in-slot', on: null, until: null };
  return null;
}

/** The work state with the shown wait: BLOCKED when the wait's reason is one that blocks. */
export function shownWork(spec: LedgerSpec, t: TaskState, w: ShownWait | null): string {
  if (!t.closed && w && Object.hasOwn(spec.waitReasons, w.reason) && spec.waitReasons[w.reason].blocked) return spec.work.blocked;
  return t.work;
}
