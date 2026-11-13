// "As of" time travel: the reader picks a past day (`?asof=YYYY-MM-DD`, mirrored in useUi().asOf)
// and pages re-evaluate state at the end of that day (America/Los_Angeles, the project's zone).
//
// Pure helpers (no React): statusAt (work/result from statusHistory), stateAt (finding / owner
// decision state from stateHistory), countsAt (version task counts from the burn-up series),
// phaseAt (version phase derived from those counts). Hooks: useAsOf, useStatusAt, useCountsAt,
// usePhaseAt. The URL ↔ store sync lives in src/shell/AsOfControl.tsx (always mounted).
//
// A point in time is a Day ("2026-11-05" = the end of that day in the project's zone) or a Time
// (an ISO timestamp with offset = that instant). `undefined` means "now" (the bundle's state).

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type {
  Day, Entity, EntityId, Phase, Result, StatusChange, StatusCounts, Time, Timeline, Version, Work,
} from '@shared/model';
// Relative, not '@/lib/format': tests/site loads this module without the site's path aliases.
import { dayOf } from '../lib/format';
import { timelineResource } from './bundle';
import { useUi } from './store';

/** URL search parameter of the as-of day. */
export const ASOF_PARAM = 'asof';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A valid calendar day string "YYYY-MM-DD". */
export function isDay(s: unknown): s is Day {
  if (typeof s !== 'string' || !DAY_RE.test(s)) return false;
  const t = Date.parse(`${s}T12:00:00Z`);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

const dayCache = new Map<string, Day>();

/** Project-zone day of a timestamp (memoised: histories are re-read for every as-of change). */
export function dayOfTime(t: Time): Day {
  let d = dayCache.get(t);
  if (d === undefined) {
    d = dayOf(t);
    if (dayCache.size > 50_000) dayCache.clear();
    dayCache.set(t, d);
  }
  return d;
}

/** True when `t` happened at or before the point `at` (a Day means the end of that day). */
export function atOrBefore(t: Time, at: Day | Time): boolean {
  if (isDay(at)) return dayOfTime(t) <= at;
  return Date.parse(t) <= Date.parse(at);
}

/** "IN PROGRESS / NOT RUN" (event from/to cells) → work and result. */
export function parseWorkResult(s: string | undefined): { work?: Work; result?: Result } {
  if (!s) return {};
  const [w, r] = s.split('/').map(x => x.trim());
  const works: Work[] = ['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE', 'CANCELLED'];
  const results: Result[] = ['NOT RUN', 'PASS', 'FAILED', 'QUALIFIED'];
  return {
    work: works.includes(w as Work) ? (w as Work) : undefined,
    result: results.includes(r as Result) ? (r as Result) : undefined,
  };
}

// ------------------------------------------------------------------------------------------------
// Work state (tasks, milestones, stages)

export interface StatusAt {
  /** Work state at the point (carried forward from the last change that set it). */
  work?: Work;
  result?: Result;
  /** The last status change at or before the point. */
  change?: StatusChange;
  /** The row was on a tracked status page at the point. */
  exists: boolean;
  /** The row had been deleted from every tracked page at the point. */
  removed: boolean;
  /** Work or result differ from the entity's current (bundle) state. */
  differs: boolean;
}

interface HasStatus {
  statusHistory?: StatusChange[];
  work?: Work;
  result?: Result;
}

const sortedHistory = new WeakMap<StatusChange[], StatusChange[]>();
function chronological(h: StatusChange[]): StatusChange[] {
  let s = sortedHistory.get(h);
  if (!s) {
    s = [...h].sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
    sortedHistory.set(h, s);
  }
  return s;
}

/**
 * Work state of a task, milestone or stage at a point in time, from its statusHistory.
 * Returns undefined for entities without a status history. With `at` undefined it is the
 * current state. Before the first recorded change, `exists` is false (the row did not exist yet).
 */
export function statusAt(e: Entity | HasStatus | undefined, at: Day | Time | undefined): StatusAt | undefined {
  if (!e) return undefined;
  const s = e as HasStatus;
  const history = s.statusHistory;
  if (!history) return undefined;
  const current = { work: s.work, result: s.result };
  if (at === undefined) {
    const last = history.length ? chronological(history)[history.length - 1] : undefined;
    return { ...current, change: last, exists: !last?.removed, removed: !!last?.removed, differs: false };
  }
  let work: Work | undefined;
  let result: Result | undefined;
  let change: StatusChange | undefined;
  for (const c of chronological(history)) {
    if (!atOrBefore(c.t, at)) break;
    change = c;
    if (c.work) work = c.work;
    if (c.result) result = c.result;
  }
  if (!change) return { exists: false, removed: false, differs: true };
  const removed = !!change.removed;
  return {
    work, result, change,
    exists: !removed,
    removed,
    differs: removed || work !== current.work || result !== current.result,
  };
}

/** State of a finding or owner decision at a point in time, from its stateHistory. */
export function stateAt(
  e: { stateHistory?: { t: Time; state: string }[]; state?: string } | undefined,
  at: Day | Time | undefined,
): string | undefined {
  if (!e) return undefined;
  if (at === undefined) return e.state;
  let state: string | undefined;
  for (const c of [...(e.stateHistory ?? [])].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))) {
    if (!atOrBefore(c.t, at)) break;
    state = c.state;
  }
  return state;
}

// ------------------------------------------------------------------------------------------------
// Versions (burn-up)

type Burnup = Timeline['burnup'];

/** The burn-up series of the loaded timeline (undefined until timeline.json has loaded). */
function loadedBurnup(): Burnup | undefined {
  const s = timelineResource.get();
  return s.status === 'ready' ? s.value.burnup : undefined;
}

/**
 * Task counts of a version at a point in time, from the daily burn-up series. `burnup` defaults
 * to the loaded timeline (load it with useTimeline(), or call useCountsAt). Undefined before the
 * version was instantiated, or when there is no series. With `at` undefined: the current counts.
 */
export function countsAt(version: Version | EntityId, at: Day | Time | undefined, burnup?: Burnup): StatusCounts | undefined {
  const id = typeof version === 'string' ? version : version.id;
  const current = typeof version === 'string' ? undefined : version.counts;
  if (at === undefined && current) return current;
  const series = (burnup ?? loadedBurnup())?.[id];
  if (!series?.length) return at === undefined ? current : undefined;
  const day = at === undefined ? series[series.length - 1].day : isDay(at) ? at : dayOfTime(at);
  let p: (typeof series)[number] | undefined;
  for (const s of series) {
    if (s.day > day) break;
    p = s;
  }
  if (!p) return undefined;
  return {
    total: p.total,
    complete: p.complete,
    inProgress: p.inProgress,
    blocked: p.blocked,
    planned: Math.max(0, p.total - p.complete - p.inProgress - p.blocked),
  };
}

/**
 * Phase of a frozen or archived version at a day, from Version.phaseHistory: the phase of the last
 * entry on or before the day ('frozen' from its project's freeze day on), 'future' before the first
 * entry (the version had no status rows yet: kyma 0.1 before 2026-11-08). Undefined when the
 * version has no phase history (live versions: their phase comes from the burn-up counts).
 */
export function historyPhaseAt(version: Pick<Version, 'phaseHistory'>, at: Day | Time): Phase | undefined {
  const h = version.phaseHistory;
  if (!h?.length) return undefined;
  const day = isDay(at) ? at : dayOfTime(at);
  let phase: Phase = 'future';
  for (const x of h) {
    if (x.day > day) break;
    phase = x.phase;
  }
  return phase;
}

/**
 * Phase of a version at a point in time. Frozen and archived versions: from their phase history
 * (cas 0.5 is 进行中 on 2026-11-04 and 已冻结 from 11-05). Instantiated versions: done when every
 * task is complete, active when any task has started, planned otherwise, future before their first
 * burn-up day. Versions without either (not instantiated) keep their phase.
 */
export function phaseAt(version: Version, at: Day | Time | undefined, burnup?: Burnup): Phase {
  if (at === undefined) return version.phase;
  const hist = historyPhaseAt(version, at);
  if (hist) return hist;
  if (version.phase === 'frozen') return version.phase;
  const series = (burnup ?? loadedBurnup())?.[version.id];
  if (!series?.length) return version.phase;
  const c = countsAt(version.id, at, burnup ?? loadedBurnup());
  if (!c) return 'future';
  if (c.total > 0 && c.complete >= c.total) return 'done';
  if (c.complete + c.inProgress + c.blocked > 0) return 'active';
  return 'planned';
}

/** Counts of a list of tasks at a point in time (milestones, checkpoints, ad-hoc groups). */
export function countsOfTasksAt(tasks: (Entity | HasStatus)[], at: Day | Time | undefined): StatusCounts {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const t of tasks) {
    const s = statusAt(t, at);
    if (!s || !s.exists || s.work === 'CANCELLED') continue;
    c.total++;
    if (s.work === 'COMPLETE') c.complete++;
    else if (s.work === 'IN PROGRESS') c.inProgress++;
    else if (s.work === 'BLOCKED') c.blocked++;
    else c.planned++;
  }
  return c;
}

// ------------------------------------------------------------------------------------------------
// Hooks

export interface AsOf {
  /** The selected day, or undefined for the latest bundle state. */
  asOf?: Day;
  setAsOf: (day?: Day) => void;
  /** True when a past day is selected. */
  active: boolean;
}

/** The global as-of day (URL `?asof=`, kept in sync by the shell's AsOfControl). */
export function useAsOf(): AsOf {
  const asOf = useUi(s => s.asOf);
  const setAsOf = useUi(s => s.setAsOf);
  return useMemo(() => ({ asOf, setAsOf, active: asOf !== undefined }), [asOf, setAsOf]);
}

/** statusAt(e, asOf) for the global as-of day. */
export function useStatusAt(e: Entity | HasStatus | undefined): StatusAt | undefined {
  const asOf = useUi(s => s.asOf);
  return useMemo(() => statusAt(e, asOf), [e, asOf]);
}

/**
 * The burn-up series, loading timeline.json only while a past day is selected (pages that never
 * time-travel do not pay for the file).
 */
function useBurnupWhen(active: boolean): Burnup | undefined {
  const tl = useSyncExternalStore(timelineResource.subscribe, timelineResource.get, timelineResource.get);
  useEffect(() => {
    if (active && timelineResource.get().status === 'idle') void timelineResource.load().catch(() => {});
  }, [active]);
  return tl.status === 'ready' ? tl.value.burnup : undefined;
}

/** countsAt(version, asOf); loads timeline.json when a past day is selected. */
export function useCountsAt(version: Version | EntityId | undefined): StatusCounts | undefined {
  const asOf = useUi(s => s.asOf);
  const burnup = useBurnupWhen(asOf !== undefined);
  return useMemo(() => (version ? countsAt(version, asOf, burnup) : undefined), [version, asOf, burnup]);
}

/** phaseAt(version, asOf); loads timeline.json when a past day is selected. */
export function usePhaseAt(version: Version | undefined): Phase | undefined {
  const asOf = useUi(s => s.asOf);
  const burnup = useBurnupWhen(asOf !== undefined);
  return useMemo(() => (version ? phaseAt(version, asOf, burnup) : undefined), [version, asOf, burnup]);
}
