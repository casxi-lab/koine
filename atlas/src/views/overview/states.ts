// The states a part of the overview, project and version pages shows: the ledger's as the live channel has them, the
// bundle's without a projection, or a past day's. A part that shows them calls `useStates` itself: an event then draws
// that part again and not the page with its long lists, and is taken deferred, so that the reader's scrolling goes first.

import { useDeferredValue, useEffect, useState } from 'react';
import type { Day, EntityId, ProjectId } from '@shared/model';
import { board, type ProjectBoard } from '@/board/board';
import { dotsOf, type Dot } from '@/board/dots';
import { liveAtlas } from '@/board/live-atlas';
import type { BoardLive } from '@/board/steps';
import { useAtlas, useLive, type Atlas } from '@/data';
import { useAsOf } from '@/data/asof';
import { dayOf } from '@/lib/format';
import { atlasAt } from '@/views/atlasAt';
import type { VersionState } from './model';

/** The time, read again every half minute. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** The day it is, in the zone of the site: what uses it is drawn again when the day changes, and not with every reading of the time. */
export function useToday(): Day {
  const [day, setDay] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setDay(dayOf(new Date())), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return day;
}

export interface States {
  /** The bundle's. */
  atlas: Atlas;
  asOf?: Day;
  /** The live channel; null on a past day. */
  live: BoardLive | null;
  /** The bundle with the ledger's states laid over it; without a projection and on a past day the bundle itself. */
  at: Atlas;
}

export function useStates(): States {
  const atlas = useAtlas();
  const { asOf } = useAsOf();
  const channel = useDeferredValue(useLive());
  const live = asOf ? null : channel;
  return { atlas, asOf, live, at: live ? liveAtlas(atlas, live) : atlas };
}

/** The dots of these tasks, of the past day where one is chosen. */
export const dotsAt = ({ atlas, asOf, live }: Omit<States, 'at'>, ids: readonly EntityId[]): Dot[] => dotsOf(asOf ? atlasAt(atlas, asOf) : atlas, live, ids);

/** What the live channel says of a project; `loading`: not read yet. */
export type CardLive = ProjectBoard | 'loading';

/** What it says of `project` now; undefined where the bundle's tasks stand instead: on a past day and without a projection. */
export function projectNow(atlas: Atlas, live: BoardLive | null, project: ProjectId): CardLive | undefined {
  if (!live) return undefined;
  if (live.phase === 'connecting') return atlas.core.ledger?.switched.some(s => s.project === project) ? 'loading' : undefined;
  return live.projection ? board(atlas, live).projects.get(project) ?? { rows: null, rest: [], loose: [] } : undefined;
}

/** A version's state with the counts of `at`. */
export function withCounts(s: VersionState, at: Atlas): VersionState {
  const v = at.getAs(s.version.id, 'version');
  return v && v !== s.version ? { ...s, version: v, counts: v.counts } : s;
}
