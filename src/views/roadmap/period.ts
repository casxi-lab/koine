// The change layer's period: the same presets, "since" anchors, day ranges and casxi-build PR
// ranges as the timeline, read from the same URL parameters (?p=, ?since=, ?from=&to=,
// ?pra=&prb=; default 最近 7 天), over the timeline's events. Under "as of" the period ends on
// the as-of day, as on /timeline.

import { useCallback, useMemo } from 'react';
import type { PullRequest } from '@shared/model';
import { useAtlas, useTimeline, useUi } from '@/data';
import { dayOfTime } from '@/data/asof';
import { buildFeed, type FeedEvent } from '@/views/timeline/events';
import {
  buildAnchors, buildPrs, feedBounds, inPeriod, periodLink, timelineHref, useTimelineParams,
  type Anchor, type Bounds, type TimelineParams,
} from '@/views/timeline/params';
import { roadmapChanges, type RoadmapChanges } from './changes';
import type { RoadmapModel } from './model';

export interface ChangeLayer {
  /** Timeline events loaded. */
  ready: boolean;
  /** The timeline could not be loaded (the layer stays empty). */
  failed: boolean;
  params: TimelineParams;
  bounds: Bounds;
  anchors: Anchor[];
  prs: PullRequest[];
  /** Attributed changes (undefined while loading or when the layer is off). */
  changes?: RoadmapChanges;
  /** /timeline for this period, optionally scoped to projects. */
  href: (projects?: string[]) => string;
}

const NO_FEED: FeedEvent[] = [];

export function useChangeLayer(model: RoadmapModel, on: boolean): ChangeLayer {
  const atlas = useAtlas();
  const tl = useTimeline();
  const asOf = useUi(s => s.asOf);
  const ready = tl.status === 'ready';
  const timeline = ready ? tl.value : undefined;
  const feedAll = useMemo(() => (timeline ? buildFeed(timeline, atlas) : NO_FEED), [timeline, atlas]);
  const { min, max } = feedBounds(feedAll, asOf);
  const bounds = useMemo<Bounds>(() => ({ min, max }), [min, max]);
  const feed = useMemo(() => (asOf ? feedAll.filter(e => e.day <= max) : feedAll), [feedAll, asOf, max]);
  const prs = useMemo(() => buildPrs(atlas).filter(p => dayOfTime(p.mergedAt!) <= max), [atlas, max]);
  const anchors = useMemo(() => buildAnchors(atlas, feed, bounds), [atlas, feed, bounds]);
  const params = useTimelineParams(bounds, anchors, prs);
  const { period } = params;
  const changes = useMemo(
    () => (on && ready ? roadmapChanges(atlas, model, feed, e => inPeriod(e, period)) : undefined),
    [on, ready, atlas, model, feed, period],
  );
  const href = useCallback((projects?: string[]) => timelineHref({ ...periodLink(period), projects }), [period]);
  return { ready, failed: tl.status === 'error', params, bounds, anchors, prs, changes, href };
}
