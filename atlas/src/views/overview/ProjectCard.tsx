// Overview card of an active project: current version with phase and progress (ring, bar and counts), the tasks that are held
// up, the next checkpoint or gate, the last change, and links to the plan, the status page, the progress board, the graph and
// the timeline. Its tasks in hand are the rows of 现在在做的 above, and its counts those of the progress board (`lane`). On a
// phone a card is its name, how far it is and what is held up, with all else behind a button.

import { CalendarClock, ChevronDown, FileText, ListChecks, Network, OctagonPause, SquareKanban } from 'lucide-react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { StatusCounts, Version } from '@shared/model';
import type { Card as BoardCard, Lane } from '@/board/columns';
import { countsNow, inHand, ofVersion } from '@/board/totals';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { PROGRESS_SEGMENTS, ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { useIsDesktop } from '@/lib/media';
import { RichTitle } from '@/components/RichTitle';
import { graphHref } from '@/views/graph/scope';
import { timelineHref } from '@/views/timeline/params';
import { LastChange } from './events';
import type { ProjectSummary } from './model';
import type { PagePeriod } from './period';
import { CountUp } from './motion';
import { SlotList } from './SlotList';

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

/** What the live channel says of a project: its lane on the progress board, none where nothing of it stands there. */
export interface CardNow {
  /** The bundle with the ledger's states laid over it. */
  at: Atlas;
  lane?: Lane;
  /** Until when what holds a task up does, for each that is blocked. */
  until: (task: string) => string | undefined;
  /** The ledger is on its way. */
  reading: boolean;
}

/**
 * The counts of its version in the words of the progress board, which the bar has too: together they are all its tasks. What
 * can begin and what cannot yet the ledger alone tells. What the project has in hand of another version is said apart.
 */
function Counts({ counts, version, now: { lane, reading } }: { counts: StatusCounts; version: Version; now: CardNow }) {
  if (reading) return <Skeleton className="h-4 w-56" aria-busy="true" />;
  const own = (cards: BoardCard[]) => ofVersion(version, cards.map(c => c.task));
  const start = lane ? own(lane.columns.start) : 0, idle = ofVersion(version, lane?.idle ?? []);
  const open = lane ? [...inHand(lane), ...lane.columns.blocked] : [], elsewhere = open.length - own(open);
  const of = [
    ['done', '完成', counts.complete], ['progress', '在做', counts.inProgress], ['blocked', '阻塞', counts.blocked],
    ...(lane?.later ? [['start', '可开工', start], ['later', '还不能开工', Math.max(0, counts.planned - start - idle)]] as const : []),
    ...(idle > 0 ? [['idle', '等发现', idle]] as const : []), ...(elsewhere > 0 ? [['elsewhere', '别的版本', elsewhere]] as const : []),
  ] as const;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-ink-3" data-cell="counts">
      {of.map(([key, word, n]) => <span key={key} data-count={key}>{word} <span className={cn('tabular font-medium', key === 'blocked' && n > 0 ? 'text-critical-ink' : 'text-ink-1')}>{n}</span></span>)}
    </p>
  );
}

/** The tasks that are held up, and until when. */
function Blocked({ now: { at, lane, until } }: { now: CardNow }) {
  const cards = lane?.columns.blocked ?? [];
  return cards.length > 0 && (
    <div data-cell="blocked">
      <SubHead icon={OctagonPause} label="阻塞" count={cards.length} critical />
      <ul className="mt-1 flex min-w-0 flex-col gap-2">
        {cards.map(c => {
          const title = <RichTitle text={c.title} />, says = until(c.task);
          const said = <><span className="mr-1.5 font-mono text-[11px] text-ink-3">{c.number}</span>{title}</>;
          return (
            <li key={c.task} className="min-w-0 text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]" data-blocked={c.task}>
              {/* A task newer than the bundle has no page yet. */}
              {at.get(c.task) ? <Link to={entityHref(c.task)} className="block text-inherit no-underline hover:underline pointer-coarse:pb-1 pointer-coarse:pt-2.5">{said}</Link> : said}
              {says && <span className="block text-[12px] text-ink-2 [overflow-wrap:anywhere]">{says}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** `now`: absent on a past day, of which the summary is. `brief`: without what the whole bundle alone has (the checkpoints, the changes, the documents). */
export function ProjectCard({ summary: s, period, now, brief }: {
  summary: ProjectSummary; period?: Pick<PagePeriod, 'short' | 'href'>; now?: CardNow; brief?: boolean;
}) {
  const p = s.project;
  const v = s.version?.version;
  const counts = now && !now.reading && v ? countsNow(v, now.lane) : s.version?.counts;
  const label = PROJECT[p.id]?.label ?? p.title;
  const phone = !useIsDesktop();
  const [open, setOpen] = useKept(false, p.id);
  const folded = phone && !open;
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
          {v && !folded && (
            <div className="mt-2.5 flex min-w-0 items-center gap-2">
              <EntityChip id={v.id} showTitle={false} className="shrink-0" />
              <span className="min-w-0 truncate text-[13px] text-ink-2">{v.summary ?? v.theme}</span>
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right" data-cell="percent">
            <div className="text-[22px] font-semibold leading-none text-ink-1">
              <CountUp value={pctOf(counts)} />
              <span className="ml-0.5 text-[13px] font-normal text-ink-3">%</span>
            </div>
            <div className={phone ? 'sr-only' : 'mt-1 text-[11px] text-ink-3'}>任务已完成</div>
          </div>
          {phone ? (
            <Button variant="ghost" size="icon" className="-mr-1.5" aria-expanded={open} aria-label={`${label}：${open ? '收起' : '展开'}`} onClick={() => setOpen(!open)}>
              <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
            </Button>
          ) : <ProgressRing counts={counts} size={60} stroke={6} />}
        </div>
      </div>

      <div className="flex flex-col gap-1.5 pl-5 pr-4 pt-3">
        {counts ? <ProgressBar counts={counts} showLabel={false} /> : <p className="text-[12px] text-ink-3">当前版本还没有任务。</p>}
        {counts && !folded && (now ? <Counts counts={counts} version={v!} now={now} /> : <CountsLine counts={counts} />)}
      </div>

      <div className={cn('mt-3 flex flex-1 flex-col gap-3 pl-5 pr-4', folded && '[&:not(:empty)]:pb-3')}>
        {now ? !now.reading && <Blocked now={now} /> : s.tasks.blocked.length > 0 && (
          <div>
            <SubHead icon={OctagonPause} label="阻塞" count={s.tasks.blocked.length} critical />
            <SlotList slots={s.tasks.blocked} limit={3} showStatus />
          </div>
        )}
      </div>

      {!brief && !folded && <div className="mt-3 grid grid-cols-1 gap-3 border-t border-line pl-5 pr-4 py-3 sm:grid-cols-2">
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
      </div>}

      {!folded && <div className={cn('flex flex-wrap items-center gap-0.5 border-t border-line px-3 py-1.5', brief && 'mt-3')}>
        {!brief && s.plan && <FooterLink to={entityHref(s.plan.id)} icon={FileText}>阶段计划</FooterLink>}
        {!brief && s.status && <FooterLink to={entityHref(s.status.id, { anchor: nextStepAnchor })} icon={ListChecks}>状态页</FooterLink>}
        <FooterLink to="/board" icon={SquareKanban}>看板</FooterLink>
        {v && <FooterLink to={graphHref({ versions: [v.id] })} icon={Network}>依赖图</FooterLink>}
        <FooterLink to={timelineHref({ preset: '7d', projects: [p.id] })} icon={CalendarClock}>时间线</FooterLink>
      </div>}
    </Card>
  );
}
