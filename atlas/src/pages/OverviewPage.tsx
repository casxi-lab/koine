// / — 总览: what is wrong now, the headline figures, what waits for the owner, the tasks in hand and one card per active
// project, all of them as the ledger is while the page is open (src/views/overview/LiveBoard.tsx); then the frozen and
// archived predecessors, the R00–R06 strip, the last 7 days, open findings per project and the latest merged PRs, from the
// bundle. With an as-of day selected nothing is live: states are re-evaluated at that day (src/views/overview/model.ts).
//
// On a phone that began with little (SMALL in src/data/bundle.ts) the page ends with the cards: what only the whole
// bundle and the timeline can say is not drawn as 0 but left out, with a button that loads it.

import { CalendarClock, ClipboardList, GitFork, Map as MapIcon } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { Section } from '@/components/Layout';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, loadWhole, useAtlas, useTimeline, useWhole } from '@/data';
import { useAsOf } from '@/data/asof';
import { DayOverview, LiveOverview } from '@/views/overview/LiveBoard';
import {
  activeProjects, inactiveProjects, mergedPrs, openFindings, periodWindow, projectSummary, stagesAt, totalProgress,
} from '@/views/overview/model';
import { usePagePeriod } from '@/views/overview/period';
import { Predecessors } from '@/views/overview/Predecessors';
import { findingRows, FindingsPanel, PrPanel } from '@/views/overview/Registers';
import { StageStrip } from '@/views/overview/StageStrip';
import { WeekPanel } from '@/views/overview/WeekPanel';

const QUICK = [
  { to: '/roadmap', label: '路线图', icon: MapIcon },
  { to: '/graph', label: '依赖图', icon: GitFork },
  { to: '/timeline', label: '时间线', icon: CalendarClock },
  { to: '/tasks', label: '任务', icon: ClipboardList },
] as const;

const quickBtn = buttonVariants({ variant: 'secondary', size: 'sm' });

/** In the place of what a phone has not loaded. The size is that of core.json, timeline.json and the whole ledger, compressed. */
function Rest() {
  const { status } = useWhole();
  return (
    <div data-testid="overview-rest" className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line-strong p-4">
      <p className="text-[13px] leading-relaxed text-ink-2">
        前身、跨项目阶段、检查点、最近的变化、PR 与发现还没有载入，要多载约 7 MB。
        {status === 'error' && <span role="alert" className="text-critical-ink">刚才没有载成，可以再试一次。</span>}
      </p>
      <Button variant="secondary" className="max-md:h-11" disabled={status === 'loading'} onClick={loadWhole}>
        {status === 'loading' ? '正在载入…' : '显示其余内容'}
      </Button>
    </div>
  );
}

export default function OverviewPage() {
  const atlas = useAtlas();
  const whole = useWhole().status === 'ready';
  const tl = useTimeline(whole);
  const { asOf } = useAsOf();
  const timeline = tl.value;

  useEffect(() => {
    const prev = document.title;
    document.title = '总览 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

  // The 变化 period (default 最近 7 天), with the timeline's controls and URL parameters.
  const period = usePagePeriod(tl.status === 'ready' ? timeline : undefined);
  const { from: pFrom, to: pTo } = period.period;
  const week = useMemo(() => periodWindow(atlas, timeline, pFrom, pTo, period.test), [atlas, timeline, pFrom, pTo, period.test]);
  const summaries = useMemo(
    () => activeProjects(atlas).map(p => projectSummary(atlas, p, asOf, timeline, { from: week.from, to: week.to, test: period.test })),
    [atlas, asOf, timeline, week.from, week.to, period.test],
  );
  const total = useMemo(() => totalProgress(atlas, asOf, timeline.burnup), [atlas, asOf, timeline.burnup]);
  const { frozen, repoOnly } = useMemo(() => inactiveProjects(atlas), [atlas]);
  const stages = useMemo(() => stagesAt(atlas, asOf), [atlas, asOf]);
  const findings = useMemo(() => openFindings(atlas, asOf), [atlas, asOf]);
  const fRows = useMemo(() => findingRows(findings, asOf, week.from, week.to), [findings, asOf, week.from, week.to]);
  const prs = useMemo(() => mergedPrs(atlas, asOf, 8), [atlas, asOf]);

  const addedLately = fRows.reduce((n, r) => n + r.added, 0);
  const added = addedLately > 0 ? `其中 ${addedLately} 项登记于 ${period.short}` : `${period.short}没有新登记的`;

  return (
    <div className="flex min-w-0 flex-col gap-5 md:gap-8" data-testid="overview">
      <header className="flex min-w-0 flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 md:text-2xl">总览</h1>
        {/* On a phone the bar at the bottom has them, and the first screen is for what waits for the owner. */}
        <nav aria-label="快速入口" className="flex min-w-0 shrink-0 flex-wrap gap-2 max-md:hidden">
          {QUICK.map(q => (
            <Link key={q.to} to={q.to} className={quickBtn}>
              <q.icon />
              {q.label}
            </Link>
          ))}
        </nav>
      </header>

      {asOf ? <DayOverview summaries={summaries} period={period} asOf={asOf} total={total} findings={{ open: findings.length, added }} />
        : <LiveOverview summaries={summaries} period={period} findings={whole ? { open: findings.length, added } : undefined} />}

      {!whole ? <Rest /> : <>
      <Section title="冻结的前身与只建仓的仓库" description="冻结或归档的仓库由后继项目接替；只建仓的仓库没有计划">
        <Predecessors frozen={frozen} repoOnly={repoOnly} asOf={asOf} />
      </Section>

      <Section
        title="跨项目阶段"
        description="R00–R06 的工作状态、验证结果与承载它的版本"
        actions={
          atlas.get('progress/README.md') ? (
            <Link to={entityHref('progress/README.md')} className="inline-flex min-h-9 items-center text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 max-md:min-h-11">
              进度入口原文
            </Link>
          ) : undefined
        }
      >
        <StageStrip stages={stages} />
      </Section>

      <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-6">
          {tl.status === 'loading' ? (
            <Skeleton className="h-[28rem] rounded-xl" />
          ) : tl.status === 'error' ? (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-[13px] text-ink-3">时间线数据未加载，最近的变化暂不可用。</p>
          ) : (
            <WeekPanel week={week} period={period} />
          )}
          <PrPanel prs={prs} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <FindingsPanel rows={fRows} periodShort={period.short} />
          <Link to="/decisions/list" className="inline-flex min-h-11 w-fit items-center text-[13px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1" data-testid="to-decisions">决定清单</Link>
        </div>
      </div>
      </>}
    </div>
  );
}
