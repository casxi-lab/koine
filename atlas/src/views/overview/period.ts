// The period of the 变化 sections on the overview, project and version pages (coverage-6): the
// timeline's presets, "since" anchors, day ranges and casxi-build PR ranges, read from the same URL
// parameters (?p=, ?since=, ?from=&to=, ?pra=&prb=; default 最近 7 天) over the same feed, so a
// section's count equals the timeline's count for that period (and its link opens that period).
// Under "as of" the period ends on the as-of day, as on /timeline.

import { useCallback, useMemo } from 'react';
import type { PullRequest, Timeline } from '@shared/model';
import { useAtlas, useUi } from '@/data';
import { dayOfTime } from '@/data/asof';
import { md } from '@/views/timeline/dates';
import type { FeedEvent } from '@/views/timeline/events';
import {
  buildAnchors, buildPrs, feedBounds, inPeriod, periodLink, periodText, timelineHref, useTimelineParams,
  type Anchor, type Bounds, type Period, type TimelineLink, type TimelineParams,
} from '@/views/timeline/params';
import { feedOf } from './model';

export interface PagePeriod {
  params: TimelineParams;
  period: Period;
  bounds: Bounds;
  anchors: Anchor[];
  prs: PullRequest[];
  /** The feed up to the reference day (the as-of day, else today). */
  feed: FeedEvent[];
  /** The event falls in the period. */
  test: (e: FeedEvent) => boolean;
  /** "最近 7 天", "自 kalyx v0.1.0 以来", "casxi-build #300–#340", or the days. */
  label: string;
  /** Short form for tiles and notes: "7 天内", "30 天内", "本周", "自 … 以来", "11-01–11-05". */
  short: string;
  /** /timeline for the same period (and options such as projects or a metric). */
  href: (o?: Omit<TimelineLink, 'preset' | 'since' | 'from' | 'to' | 'prs'>) => string;
}

const NO_FEED: FeedEvent[] = [];

/** Short label of a period (tiles, notes, card lines). */
export function periodShort(p: Period): string {
  if (p.prs) return `#${p.prs.a}–#${p.prs.b}`;
  if (p.since) return `自${p.since.label}以来`;
  switch (p.preset) {
    case 'today': return '今天';
    case '7d': return '7 天内';
    case '30d': return '30 天内';
    case 'week': return '本周';
    case 'all': return '全部';
    default: return p.from === p.to ? md(p.from) : `${md(p.from)}–${md(p.to)}`;
  }
}

export function usePagePeriod(timeline: Timeline | undefined): PagePeriod {
  const atlas = useAtlas();
  const asOf = useUi(s => s.asOf);
  const feedAll = useMemo(() => (timeline ? feedOf(timeline, atlas) : NO_FEED), [timeline, atlas]);
  const { min, max } = feedBounds(feedAll, asOf);
  const bounds = useMemo<Bounds>(() => ({ min, max }), [min, max]);
  const feed = useMemo(() => (asOf ? feedAll.filter(e => e.day <= max) : feedAll), [feedAll, asOf, max]);
  const prs = useMemo(() => buildPrs(atlas).filter(p => dayOfTime(p.mergedAt!) <= max), [atlas, max]);
  const anchors = useMemo(() => buildAnchors(atlas, feed, bounds), [atlas, feed, bounds]);
  const params = useTimelineParams(bounds, anchors, prs);
  const { period } = params;
  const test = useCallback((e: FeedEvent) => inPeriod(e, period), [period]);
  const href = useCallback<PagePeriod['href']>(o => timelineHref({ ...periodLink(period), ...o }), [period]);
  return { params, period, bounds, anchors, prs, feed, test, label: periodText(period), short: periodShort(period), href };
}
