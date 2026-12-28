// Registers on the overview: open findings per project (a one-series bar per project; the number is
// always printed beside it), and the latest merged PRs.

import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import type { Day, Finding, PullRequest } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Card } from '@/components/ui/card';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { useAsOf } from '@/data/asof';
import { RepoTag } from '@/views/task/RepoTag';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { TimelineLink } from './events';
import { findingState, projectOrder, relativeTime } from './model';
import { CountUp } from './motion';

function PanelHead({ title, count, action, description }: { title: string; count?: number; action?: React.ReactNode; description?: string }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
      <div className="min-w-0">
        <h2 className="flex items-baseline gap-2 text-[15px] font-semibold text-ink-1">
          {title}
          {count !== undefined && <span className="tabular text-xs font-normal text-ink-3">{count}</span>}
        </h2>
        {description && <p className="text-[12px] text-ink-3">{description}</p>}
      </div>
      {action}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

export interface FindingRow {
  project: string;
  open: number;
  awaiting: number;
  /** Registered within the period (default the last 7 days). */
  added: number;
}

export function findingRows(findings: Finding[], asOf: Day | undefined, weekFrom: Day, weekTo?: Day): FindingRow[] {
  const m = new Map<string, FindingRow>();
  for (const f of findings) {
    const r = m.get(f.project) ?? { project: f.project, open: 0, awaiting: 0, added: 0 };
    const s = findingState(f, asOf);
    if (s === 'awaiting-owner') r.awaiting++;
    else r.open++;
    if (f.day && f.day >= weekFrom && (!weekTo || f.day <= weekTo)) r.added++;
    m.set(f.project, r);
  }
  return [...m.values()].sort((a, b) => projectOrder(a.project) - projectOrder(b.project));
}

export function FindingsPanel({ rows, className, periodShort = '7 天内' }: { rows: FindingRow[]; className?: string; periodShort?: string }) {
  const total = rows.reduce((n, r) => n + r.open + r.awaiting, 0);
  const max = Math.max(1, ...rows.map(r => r.open + r.awaiting));
  return (
    <Card className={cn('flex min-w-0 flex-col', className)} data-testid="findings">
      <PanelHead title="未处置的发现" count={total} action={<TimelineLink to="/findings?s=open,awaiting-owner">发现登记</TimelineLink>} />
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-[13px] text-ink-3">没有未处置的发现。</p>
      ) : (
        <ul className="flex min-w-0 flex-col py-1.5">
          {rows.map(r => {
            const n = r.open + r.awaiting;
            return (
              <li key={r.project}>
                <Link
                  to={`/findings?p=${r.project}&s=open,awaiting-owner`}
                  className="grid min-h-11 min-w-0 grid-cols-[5rem_minmax(0,1fr)_8.5rem] items-center gap-3 px-4 py-1.5 no-underline transition-colors hover:bg-wash md:min-h-10"
                  data-findings={r.project}
                >
                  <ProjectBadge project={r.project} size="sm" className="justify-self-start" />
                  <Tooltip
                    content={
                      <span className="flex flex-col gap-0.5">
                        <span><span className="tabular font-semibold">{r.open}</span> 未处置</span>
                        <span><span className="tabular font-semibold">{r.awaiting}</span> 待负责人</span>
                        <span><span className="tabular font-semibold">{r.added}</span> {periodShort}登记</span>
                      </span>
                    }
                  >
                    <span className="relative h-1.5 min-w-0 overflow-hidden rounded-full bg-track" aria-hidden>
                      <span className="absolute inset-y-0 left-0 rounded-full bg-ink-2" style={{ width: `max(${(n / max) * 100}%, 4px)` }} />
                    </span>
                  </Tooltip>
                  <span className="flex min-w-0 items-baseline gap-2 text-[12px]">
                    <CountUp value={n} className="font-semibold text-ink-1" />
                    {r.awaiting > 0 && <span className="text-[11px] text-ink-3">待负责人 {r.awaiting}</span>}
                    {r.added > 0 && <span className="text-[11px] text-ink-3 max-sm:hidden" title={`${periodShort}登记`}>+{r.added}</span>}
                    <span className="sr-only">{PROJECT[r.project]?.label ?? r.project} 未处置 {r.open}，待负责人 {r.awaiting}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

// ------------------------------------------------------------------------------------------------

export function PrPanel({ prs, className, title = '最近合并的 PR', description }: { prs: PullRequest[]; className?: string; title?: string; description?: string }) {
  const { asOf } = useAsOf();
  return (
    <Card className={cn('flex min-w-0 flex-col', className)} data-testid="prs">
      <PanelHead title={title} description={description} action={<TimelineLink to="/prs">全部 PR</TimelineLink>} />
      {prs.length === 0 ? (
        <p className="px-4 py-4 text-[13px] text-ink-3">没有合并记录。</p>
      ) : (
        <ul className="flex min-w-0 flex-col divide-y divide-line">
          {prs.map(p => (
            <li key={p.id} className="flex min-w-0 flex-col gap-1 px-4 py-2 max-md:py-2.5" data-pr={p.id}>
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <RepoTag repo={p.repo} />
                <EntityChip mono id={p.id} label={`#${p.number}`} showTitle={false} size="sm" className="shrink-0" />
                <EntityLink
                  id={p.id}
                  preview={false}
                  className="min-w-0 flex-1 truncate text-[13px] no-underline hover:underline max-sm:order-last max-sm:line-clamp-2 max-sm:basis-full max-sm:whitespace-normal"
                >
                  <RichTitle text={p.title} />
                </EntityLink>
                {p.mergedAt && (
                  <time dateTime={p.mergedAt} title={formatTime(p.mergedAt)} className="tabular ml-auto shrink-0 text-[11px] text-ink-3">
                    {relativeTime(p.mergedAt, asOf)}
                  </time>
                )}
              </div>
              {p.tasks.length > 0 && (
                <div className="flex min-w-0 flex-wrap items-center gap-1 pl-0.5 text-[11px] text-ink-3">
                  <ArrowRight className="size-3" aria-hidden />
                  {p.tasks.slice(0, 3).map(t => (
                    <StateChip key={t} id={t} size="sm" statusIcon showTitle={false} />
                  ))}
                  {p.tasks.length > 3 && <span>等 {p.tasks.length} 项</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
