// Overview card of an active project: current version with phase and progress (ring, bar and
// counts), the tasks in progress as the ledger has them now (LiveRows), or, without the ledger and on a
// past day, the 下一步 slots with their text and PR budgets; blocked tasks, the next checkpoint or
// gate, the last change, and links to the plan, the status page, the graph and the timeline.

import { CalendarClock, FileText, ListChecks, Network, OctagonPause, Workflow } from 'lucide-react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { StatusCounts } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { PROGRESS_SEGMENTS, ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProjectBoard } from '@/board/board';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { timelineHref } from '@/views/timeline/params';
import { LastChange } from './events';
import { LiveRows } from './LiveRows';
import type { ProjectSummary } from './model';
import type { PagePeriod } from './period';
import { CountUp } from './motion';
import { SlotList } from './SlotList';

/** What the ledger says of the project now; `loading`: not read yet; `unswitched`: the project is not in the ledger. */
export type CardLive = ProjectBoard | 'loading' | 'unswitched';

export function CountsLine({ counts, className }: { counts?: StatusCounts; className?: string }) {
  if (!counts || counts.total === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-ink-3', className)}>
      {PROGRESS_SEGMENTS.map(s => (
        <span key={s.key} className="inline-flex items-center gap-1">
          <span aria-hidden className="h-1.5 w-2.5 rounded-sm" style={{ background: s.color }} />
          {s.label}
          <span className="tabular font-medium text-ink-1">{counts[s.key]}</span>
        </span>
      ))}
    </div>
  );
}

export const pctOf = (c?: StatusCounts) => (c && c.total ? Math.round((c.complete / c.total) * 100) : 0);

function SubHead({ icon: Icon, label, count, critical }: { icon: typeof ListChecks; label: string; count?: number; critical?: boolean }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-3">
      <Icon className={cn('size-3.5', critical && 'text-critical')} aria-hidden />
      <span>{label}</span>
      {count !== undefined && <span className={cn('tabular', critical && count > 0 ? 'text-critical-ink' : 'text-ink-2')}>{count}</span>}
    </div>
  );
}

function FooterLink({ to, icon: Icon, children }: { to: string; icon: typeof FileText; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-[12px] text-ink-2 no-underline transition-colors hover:bg-wash hover:text-ink-1 max-md:min-h-11"
    >
      <Icon className="size-3.5 text-ink-3" aria-hidden />
      {children}
    </Link>
  );
}

/** The tasks in progress. */
function Tasks({ summary: { tasks }, live, asOf }: { summary: ProjectSummary; live?: CardLive; asOf?: string }) {
  if (!live) {
    return (
      <div>
        <SubHead icon={Workflow} label={asOf ? '截至当日进行中' : '活动位（下一步）'} count={tasks.slots.length} />
        <SlotList slots={tasks.slots} limit={4} empty={asOf ? '当日没有进行中的任务。' : '下一步没有占活动位的任务。'} />
      </div>
    );
  }
  if (live === 'loading') {
    return (
      <div aria-busy="true">
        <SubHead icon={Workflow} label="进行中" />
        <div className="flex flex-col gap-2 py-2">{[0, 1, 2].map(i => <Skeleton key={i} className="h-11" />)}</div>
      </div>
    );
  }
  if (live === 'unswitched') {
    return (
      <div data-testid="unswitched">
        <SubHead icon={Workflow} label="进行中" count={tasks.inProgress.length} />
        <p className="pt-1.5 text-[12px] text-ink-3">还没有接入台账，看不到阶段。</p>
        <SlotList slots={tasks.inProgress} limit={6} empty="没有进行中的任务。" />
      </div>
    );
  }
  return (
    <div data-testid="live-rows">
      <SubHead icon={Workflow} label="进行中" count={live.rows.length} />
      <LiveRows board={live} />
    </div>
  );
}

export function ProjectCard({ summary: s, asOf, period, live }: {
  summary: ProjectSummary; asOf?: string; period?: Pick<PagePeriod, 'short' | 'href'>; live?: CardLive;
}) {
  const p = s.project;
  const v = s.version?.version;
  const counts = s.version?.counts;
  const label = PROJECT[p.id]?.label ?? p.title;
  // One in progress has its row above.
  const rows = typeof live === 'object' ? live.rows : [];
  const blocked = s.tasks.blocked.filter(b => !rows.some(r => r.task === b.task.id));
  const nextStepAnchor = s.status?.headings.find(h => h.text === '下一步')?.anchor;
  const gateAnchor = s.plan?.headings.find(h => h.text === '阶段门')?.anchor;
  return (
    <Card className="relative flex h-full flex-col overflow-hidden" data-project-card={p.id}>
      <ProjectStripe project={p.id} className="absolute inset-y-0 left-0 w-[3px] rounded-none" />
      <div className="flex min-w-0 items-start gap-4 pl-5 pr-4 pt-4">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Link to={entityHref(p.id)} className="text-[17px] font-semibold leading-tight tracking-[-0.01em] text-ink-1 no-underline hover:underline">
              {label}
            </Link>
            {s.version && <PhaseBadge phase={s.version.phase} size="sm" />}
          </div>
          <div className="mt-0.5 truncate text-[12px] text-ink-3">{p.role}</div>
          {v && (
            <div className="mt-2.5 flex min-w-0 items-center gap-2">
              <EntityChip id={v.id} showTitle={false} className="shrink-0" />
              <span className="min-w-0 truncate text-[13px] text-ink-2">{v.summary ?? v.theme}</span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right max-sm:hidden">
            <div className="text-[22px] font-semibold leading-none text-ink-1">
              <CountUp value={pctOf(counts)} />
              <span className="ml-0.5 text-[13px] font-normal text-ink-3">%</span>
            </div>
            <div className="mt-1 text-[11px] text-ink-3">任务已完成</div>
          </div>
          <ProgressRing counts={counts} size={60} stroke={6} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pl-5 pr-4 pt-3">
        {counts ? <ProgressBar counts={counts} showLabel={false} /> : <p className="text-[12px] text-ink-3">当前版本还没有任务。</p>}
        <CountsLine counts={counts} />
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-3 border-t border-line pl-5 pr-4 pt-3">
        <Tasks summary={s} live={live} asOf={asOf} />
        {blocked.length > 0 && (
          <div>
            <SubHead icon={OctagonPause} label="阻塞" count={blocked.length} critical />
            <SlotList slots={blocked} limit={3} showStatus />
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line pl-5 pr-4 py-3 sm:grid-cols-2">
        <div className="min-w-0">
          <SubHead icon={ListChecks} label="下一检查点" />
          {s.next ? (
            <div className="mt-1.5 flex min-w-0 flex-col gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <EntityChip id={s.next.checkpoint.id} label={s.next.checkpoint.tag} mono size="sm" />
              </div>
              <div className="line-clamp-2 text-[12px] leading-snug text-ink-2"><RichTitle text={s.next.checkpoint.title} /></div>
              <ProgressBar counts={s.next.counts} size="sm" />
            </div>
          ) : s.checkpoints.length > 0 ? (
            <p className="mt-1.5 text-[12px] text-ink-2">本版检查点均已打标签。</p>
          ) : (
            <div className="mt-1.5 flex flex-col gap-1 text-[12px] text-ink-2">
              <span>本版不设版本检查点，以阶段门为准。</span>
              {s.plan && (
                <Link to={entityHref(s.plan.id, { anchor: gateAnchor })} className="w-fit text-ink-1 underline decoration-line-strong underline-offset-2">
                  阶段门
                </Link>
              )}
            </div>
          )}
        </div>
        <div className="min-w-0">
          <SubHead icon={CalendarClock} label="最近变化" count={undefined} />
          {s.lastEvent ? (
            <div className="mt-1.5 flex min-w-0 flex-col gap-1">
              <LastChange event={s.lastEvent} />
              <Link
                to={period ? period.href({ projects: [p.id] }) : timelineHref({ preset: '7d', projects: [p.id] })}
                className="w-fit text-[11px] text-ink-3 underline decoration-line-strong underline-offset-2 hover:text-ink-1"
                data-testid="card-recent"
              >
                {period?.short ?? '7 天内'} {s.recent} 项变化
              </Link>
            </div>
          ) : (
            <p className="mt-1.5 text-[12px] text-ink-3">没有记录到变化。</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-0.5 border-t border-line px-3 py-1.5">
        {s.plan && <FooterLink to={entityHref(s.plan.id)} icon={FileText}>阶段计划</FooterLink>}
        {s.status && <FooterLink to={entityHref(s.status.id, { anchor: nextStepAnchor })} icon={ListChecks}>状态页</FooterLink>}
        {v && <FooterLink to={graphHref({ versions: [v.id] })} icon={Network}>依赖图</FooterLink>}
        <FooterLink to={timelineHref({ preset: '7d', projects: [p.id] })} icon={CalendarClock}>时间线</FooterLink>
      </div>
    </Card>
  );
}
