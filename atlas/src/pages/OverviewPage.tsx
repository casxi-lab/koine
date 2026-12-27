// / — 总览: what is wrong now, what waits for the owner, one card per active project (current version,
// phase, progress, the tasks in progress, blocked tasks, next checkpoint or gate, last change), headline
// figures with the time of the bundle they are from, the frozen and archived predecessors, the R00–R06
// strip, the last 7 days, open owner decisions, open findings per project and the latest merged PRs. The
// first two and the cards follow the ledger while the page is open (src/views/overview/LiveBoard.tsx);
// every other value comes from the bundle, the headline figures too, whose tiles open lists of the same
// bundle. With an as-of day selected nothing is live: states are re-evaluated at that day
// (src/views/overview/model.ts).
//
// On a phone that began with little (SMALL in src/data/bundle.ts) the page ends with the cards: what only the whole
// bundle and the timeline can say is not drawn as 0 but left out, with a button that loads it.

import {
  CalendarClock, CircleDot, ClipboardList, GitFork, Layers, Lightbulb, ListChecks, Map as MapIcon, MessageCircleQuestionMark,
  OctagonPause, Workflow,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import { Section } from '@/components/Layout';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, loadWhole, useAtlas, useTimeline, useWhole } from '@/data';
import { useAsOf } from '@/data/asof';
import { Freshness } from '@/views/overview/Freshness';
import { KpiRow, type Kpi } from '@/views/overview/Kpis';
import { LiveCards, LiveTop } from '@/views/overview/LiveBoard';
import {
  activeProjects, inactiveProjects, mergedPrs, openFindings, openOwnerDecisions, periodWindow, projectSummary, stagesAt, sumCounts,
  totalProgress,
} from '@/views/overview/model';
import { usePagePeriod } from '@/views/overview/period';
import { Predecessors } from '@/views/overview/Predecessors';
import { findingRows, FindingsPanel, OwnerDecisionsPanel, PrPanel } from '@/views/overview/Registers';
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
        合计、前身、跨项目阶段、最近的变化、PR 与发现还没有载入，要多载约 7 MB。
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
  // The cards stay as they were first drawn: what the whole adds to them would move the page under the reader.
  const [brief] = useState(!whole);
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
  const ods = useMemo(() => openOwnerDecisions(atlas, asOf), [atlas, asOf]);
  const findings = useMemo(() => openFindings(atlas, asOf), [atlas, asOf]);
  const fRows = useMemo(() => findingRows(findings, asOf, week.from, week.to), [findings, asOf, week.from, week.to]);
  const prs = useMemo(() => mergedPrs(atlas, asOf, 8), [atlas, asOf]);

  const counts = sumCounts(summaries.map(s => s.version?.counts));
  const slots = summaries.reduce((n, s) => n + s.tasks.slots.length, 0);
  const blocked = summaries.reduce((n, s) => n + s.tasks.blocked.length, 0);
  const inProgress = summaries.reduce((n, s) => n + s.tasks.inProgress.length, 0);
  const versions = summaries.flatMap(s => (s.version ? [s.version.version.id] : []));
  const odByProject = ods.reduce<Record<string, number>>((m, o) => ({ ...m, [o.project]: (m[o.project] ?? 0) + 1 }), {});
  const addedThisWeek = fRows.reduce((n, r) => n + r.added, 0);

  // Each tile links to exactly the tasks it counts: the current versions (v=) in the counted work
  // states (w=). The progress counts leave cancelled rows out, so the 完成 tiles list the four
  // other states; 总计完成 lists every version it counts, and has no list when it counts none. The
  // 阻塞 tile counts BLOCKED rows of the current versions and links to the list's 阻塞 flag
  // (blocked=1, exactly the BLOCKED rows) scoped to the same versions; both say the scope.
  const vParam = (ids: string[]) => `v=${ids.map(encodeURIComponent).join(',')}`;
  const cur = vParam(versions);
  const works = (ws: string[]) => `w=${ws.map(encodeURIComponent).join(',')}`;
  const counted = works(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE']);
  const kpis: Kpi[] = [
    {
      key: 'done', label: '当前版本完成', value: counts.complete, suffix: `/${counts.total}`, icon: ListChecks,
      to: `/tasks?${cur}&${counted}`,
      figure: <ProgressBar counts={counts} size="sm" showLabel={false} className="mt-1" />,
      note: `${versions.length} 个当前版本的任务合计（不含已取消）`,
    },
    {
      key: 'total', label: '总计完成', value: total.counts.complete, suffix: `/${total.counts.total}`, icon: Layers,
      to: total.versions.length ? `/tasks?${vParam(total.versions.map(v => v.id))}&${counted}` : undefined,
      figure: <ProgressBar counts={total.counts} size="sm" showLabel={false} className="mt-1" />,
      note: `${total.projects.length} 个项目 ${total.versions.length} 个版本的任务合计（不含已取消）`,
    },
    {
      key: 'slots', label: asOf ? '当日进行中' : '活动位', value: asOf ? inProgress : slots, icon: Workflow,
      to: asOf ? `/tasks?${cur}&${works(['IN PROGRESS'])}` : `/tasks?${cur}&active=1`, note: asOf ? '按状态史' : '下一步中占位的任务',
    },
    { key: 'progress', label: '进行中', value: inProgress, icon: CircleDot, to: `/tasks?${cur}&${works(['IN PROGRESS'])}`, note: '已开工未关闭' },
    {
      key: 'blocked', label: '阻塞', value: blocked, icon: OctagonPause, to: `/tasks?blocked=1&${cur}`, critical: true,
      note: blocked ? `${versions.length} 个当前版本中状态记 BLOCKED` : `${versions.length} 个当前版本中没有阻塞的任务`,
    },
    {
      key: 'ods', label: '待负责人决定', value: ods.length, icon: MessageCircleQuestionMark, to: '/decisions/list?st=open',
      note: Object.entries(odByProject).map(([p, n]) => `${p} ${n}`).join(' · ') || '没有待决事项',
    },
    {
      key: 'findings', label: '未处置的发现', value: findings.length, icon: Lightbulb, to: '/findings?s=open,awaiting-owner',
      note: addedThisWeek ? `其中 ${addedThisWeek} 项登记于 ${period.short}` : `${period.short}没有新登记的`,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-8" data-testid="overview">
      <header className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-end md:justify-between">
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
        </div>
        {asOf && <Freshness asOf={asOf} />}
      </header>

      {!asOf && <LiveTop />}

      <Section title="项目" description={`${ACTIVE_PROJECTS.map(p => PROJECT[p].label).join('、')} 的当前版本`} actions={<ProgressLegend className="max-sm:hidden" />}>
        <LiveCards summaries={summaries} asOf={asOf} period={period} brief={brief && !asOf} />
      </Section>

      {!whole ? <Rest /> : <>
      <Section title="合计" description={asOf ? undefined : <Freshness className="mt-1" />}>
        {/* Seven tiles: one row only from 85rem (1360px), where the labels fit; 4 + 3 from lg, 3 + 3 + 1 from sm. */}
        <KpiRow items={kpis} className="lg:grid-cols-4 xl:grid-cols-4 min-[85rem]:grid-cols-7" />
      </Section>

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
          <OwnerDecisionsPanel items={ods} />
          <FindingsPanel rows={fRows} periodShort={period.short} />
        </div>
      </div>
      </>}
    </div>
  );
}
