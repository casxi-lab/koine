// /timeline — 时间线: an arbitrary period (presets, since a tag/checkpoint, custom days, a
// casxi-build PR range, a brush over the daily activity histogram), range summary cards that
// filter the event feed, the feed grouped by day / project / kind, burn-up per version, and a
// compare view (task states at the end of day A vs day B). All view state is in the URL. The feed
// also lists what the live channel brings; everything else here is of the bundle.

import { Check, Link2 } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Day, Task, Timeline, Version } from '@shared/model';
import { PageHeader } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAtlas, useTimeline } from '@/data';
import { dayOfTime, useAsOf } from '@/data/asof';
import { readStorage, writeStorage } from '@/lib/storage';
import { useIsDesktop } from '@/lib/media';
import { useToday } from '@/views/overview/states';
import { BurnupCharts } from '@/views/timeline/BurnupCharts';
import { CompareView } from '@/views/timeline/CompareView';
import { addDays, dayRange, fmtInt, maxDay, md, today } from '@/views/timeline/dates';
import { HistorySheet } from '@/views/timeline/HistorySheet';
import { LiveFeed } from '@/views/timeline/LiveFeed';
import { buildFeed, dailyCounts, groupOf, GROUPS, type FeedEvent, type ProjectGroup } from '@/views/timeline/events';
import { buildAnchors, buildPrs, feedBounds, inPeriod, useTimelineParams, type Anchor, type Bounds, type Tab } from '@/views/timeline/params';
import { PeriodBar } from '@/views/timeline/PeriodBar';
import { SummaryCards } from '@/views/timeline/SummaryCards';

export default function TimelinePage() {
  const tl = useTimeline();
  return (
    <div className="flex min-w-0 flex-col gap-4 md:gap-5">
      {tl.status === 'ready' ? (
        <TimelineView timeline={tl.value} />
      ) : (
        <>
          <PageHeader title="时间线" description="从 casxi-build 的提交历史重建的变化。" className="pb-0" />
          {tl.status === 'error' ? (
            <EmptyState title="时间线数据未加载">{tl.error?.message}</EmptyState>
          ) : (
            <div className="flex flex-col gap-4" aria-busy="true">
              <Skeleton className="h-64 rounded-xl" />
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
                {Array.from({ length: 8 }, (_, i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
              <Skeleton className="h-96 rounded-xl" />
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Previous visit day (for the "上次访问以来" anchor): read once per page load, then today is stored.
const VISIT_KEY = 'atlas.timeline.visit';
const PREV_VISIT_KEY = 'atlas.timeline.prev-visit';
let previousVisit: Day | null | undefined;
function readPreviousVisit(): Day | undefined {
  if (previousVisit === undefined) {
    const now = today();
    const cur = readStorage(VISIT_KEY);
    if (cur && cur !== now && /^\d{4}-\d{2}-\d{2}$/.test(cur)) writeStorage(PREV_VISIT_KEY, cur);
    writeStorage(VISIT_KEY, now);
    previousVisit = readStorage(PREV_VISIT_KEY);
  }
  return previousVisit ?? undefined;
}

function TimelineView({ timeline }: { timeline: Timeline }) {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const reduce = useReducedMotion();
  const { asOf } = useAsOf();
  const [prevVisit] = useState(readPreviousVisit);

  const feedAll = useMemo(() => buildFeed(timeline, atlas), [timeline, atlas]);
  const now = useToday();
  const firstDay = feedAll[0]?.day ?? now;
  const lastDay = feedAll[feedAll.length - 1]?.day ?? now;
  const { min: bMin, max: bMax } = feedBounds(feedAll, asOf, now);
  const bounds = useMemo<Bounds>(() => ({ min: bMin, max: bMax }), [bMin, bMax]);
  const feed = useMemo(() => (asOf ? feedAll.filter(e => e.day <= bounds.max) : feedAll), [feedAll, asOf, bounds.max]);

  const prs = useMemo(() => buildPrs(atlas).filter(p => dayOfTime(p.mergedAt!) <= bounds.max), [atlas, bounds.max]);
  const anchors = useMemo<Anchor[]>(() => buildAnchors(atlas, feed, bounds, prevVisit), [atlas, feed, prevVisit, bounds]);

  const params = useTimelineParams(bounds, anchors, prs);
  const { period, groups } = params;

  const days = useMemo(() => dayRange(bounds.min, bounds.max), [bounds.min, bounds.max]);
  const counts = useMemo(() => dailyCounts(feed, days, groups), [feed, days, groups]);
  const inPer = useMemo(() => feed.filter(e => inPeriod(e, period)), [feed, period]);
  const groupCounts = useMemo(() => {
    const c = Object.fromEntries(GROUPS.map(g => [g, 0])) as Record<ProjectGroup, number>;
    for (const e of inPer) c[e.group]++;
    return c;
  }, [inPer]);
  const shown = useMemo(() => inPer.filter(e => groups.has(e.group)), [inPer, groups]);
  const has = useCallback((e: FeedEvent) => inPeriod(e, period) && groups.has(e.group), [period, groups]);
  const commitCount = useMemo(() => {
    const p = period.prs;
    if (p) return timeline.commits.filter(c => Date.parse(c.t) >= p.fromMs && Date.parse(c.t) <= p.toMs).length;
    return timeline.commits.filter(c => {
      const d = dayOfTime(c.t);
      return d >= period.from && d <= period.to;
    }).length;
  }, [timeline.commits, period]);
  const markers = useMemo(() => anchors.filter(a => a.group !== 'visit').map(a => ({ day: a.day, label: a.label })), [anchors]);
  const latestBefore = useMemo(() => {
    for (let i = feed.length - 1; i >= 0; i--) if (feed[i].day < period.from && groups.has(feed[i].group)) return feed[i].day;
    return undefined;
  }, [feed, period.from, groups]);

  const versions = useMemo(
    () => (atlas.ofKind('version') as Version[]).filter(v => v.instantiated && groups.has(groupOf(v.project))),
    [atlas, groups],
  );
  const tasks = useMemo(() => (atlas.ofKind('task') as Task[]).filter(t => groups.has(groupOf(t.project))), [atlas, groups]);
  const compareA = params.compareA ?? maxDay(addDays(period.from, -1), bounds.min);
  const compareB = params.compareB ?? period.to;

  const setTab = (t: Tab) => params.update({ tab: t === 'feed' ? undefined : t });

  return (
    <>
      <PageHeader
        title="时间线"
        className="pb-0"
        eyebrow={
          <span className="tabular">
            {fmtInt(timeline.events.length)} 个事件 · {fmtInt(timeline.commits.length)} 个 casxi-build 提交 · {md(firstDay)} 至 {md(lastDay)}
          </span>
        }
        description="从 casxi-build 的提交历史与组件仓库重建的变化。选一个时段，看这段时间发生了什么（点卡片筛选事件）、各版本的燃起图，或比较两天之间的任务状态。"
        actions={desktop ? <CopyLinkButton /> : undefined}
      />

      <PeriodBar
        params={params}
        bounds={bounds}
        days={days}
        counts={counts}
        groupCounts={groupCounts}
        eventCount={shown.length}
        commitCount={commitCount}
        anchors={anchors}
        prs={prs}
        markers={markers}
        isDesktop={desktop}
      />

      <SummaryCards events={shown} metric={params.metric} onMetric={m => params.update({ m, tab: undefined })} />

      <Tabs value={params.tab} onValueChange={v => setTab(v as Tab)} className="min-w-0">
        <TabsList aria-label="时间线视图">
          <TabsTrigger value="feed" data-testid="tab-feed" className="max-md:h-11">
            事件
            <span className="tabular text-xs font-normal text-ink-3">{fmtInt(shown.length)}</span>
          </TabsTrigger>
          <TabsTrigger value="burnup" data-testid="tab-burnup" className="max-md:h-11">
            燃起图
          </TabsTrigger>
          <TabsTrigger value="compare" data-testid="tab-compare" className="max-md:h-11">
            比较 A → B
          </TabsTrigger>
        </TabsList>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={params.tab}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="min-w-0 pt-4"
          >
            {params.tab === 'feed' && (
              <LiveFeed
                all={timeline.events}
                current={!asOf && !period.prs && period.to >= now}
                has={has}
                events={shown}
                params={params}
                desktop={desktop}
                latestBefore={latestBefore}
                onJump={d => params.setPeriod({ from: d, to: d })}
                onHistory={id => params.update({ focus: id })}
              />
            )}
            {params.tab === 'burnup' && (
              <BurnupCharts
                versions={versions}
                burnup={timeline.burnup}
                events={feed}
                from={period.from}
                to={period.to}
                view={params.burnupView}
                onView={v => params.update({ bv: v === 'chart' ? undefined : v })}
                desktop={desktop}
                onRange={(f, t) => params.setPeriod({ from: f, to: t })}
              />
            )}
            {params.tab === 'compare' && (
              <CompareView
                tasks={tasks}
                events={feed}
                versions={versions}
                burnup={timeline.burnup}
                a={compareA}
                b={compareB}
                min={bounds.min}
                max={bounds.max}
                periodFrom={period.from}
                periodTo={period.to}
                onChange={(a, b) => params.update({ ca: a, cb: b })}
                desktop={desktop}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </Tabs>
      <HistorySheet id={params.focus} onClose={() => params.update({ focus: undefined })} />
    </>
  );
}

function CopyLinkButton() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <Button
      variant="secondary"
      size="sm"
      className="max-md:h-10"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          setDone(true);
        } catch {
          window.prompt('复制此链接', window.location.href);
        }
      }}
    >
      {done ? <Check /> : <Link2 />}
      {done ? '已复制' : '复制链接'}
    </Button>
  );
}
