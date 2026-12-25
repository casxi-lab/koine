// Milestone cards (version and project pages): stream/number, title, work state, task progress
// (bar + "n/m"), a dot for each task (src/board/dots.ts), and the close condition on hover. The whole
// card opens the milestone page; with a mouse the dots are links of their own.
//
// The states are the ledger's as they are now (states.ts). With an as-of day the state comes from the
// milestone's status history and the counts from its tasks' histories (src/data/asof.ts).

import type { Day, EntityId, Milestone, StatusCounts, Task, Work } from '@shared/model';
import { ProgressBar } from '@/components/ProgressBar';
import { RichTitle } from '@/components/RichTitle';
import { StatusBadge } from '@/components/StatusBadge';
import { TaskDots } from '@/components/TaskMark';
import type { Dot } from '@/board/dots';
import { entityHref, type Atlas } from '@/data';
import { countsOfTasksAt, statusAt } from '@/data/asof';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { shortWorkId } from './SlotList';
import { dotsAt, useStates } from './states';

export interface MilestoneState {
  milestone: Milestone;
  work: Work;
  counts?: StatusCounts;
  dots: Dot[];
}

function pointOf(atlas: Atlas, m: Milestone, asOf: Day | undefined): Omit<MilestoneState, 'dots'> {
  if (!asOf) return { milestone: m, work: m.work, counts: m.counts };
  const st = statusAt(m, asOf);
  const tasks = m.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
  return { milestone: m, work: st?.exists && st.work ? st.work : 'PLANNED', counts: countsOfTasksAt(tasks, asOf) };
}

/** 成果 without the title it usually starts with ("对象表的规格与精化；…" → "…"). */
function outcomeRest(m: Milestone): string {
  let t = mdToPlain(m.outcome);
  const colon = t.search(/[：:]/);
  if (t.startsWith(m.title)) t = t.slice(m.title.length).replace(/^[\s：:；;，,。]+/, '');
  else if (colon > 0 && colon <= 40 && m.title.startsWith(t.slice(0, colon).trim())) t = t.slice(colon + 1).trim();
  return t.length > 140 ? `${t.slice(0, 139)}…` : t;
}

export function MilestoneCard({ state: s, className }: { state: MilestoneState; className?: string }) {
  const m = s.milestone;
  const label = shortWorkId(m.id);
  return (
    <div
      className={cn(
        'group relative flex h-full min-w-0 flex-col gap-2 rounded-xl border bg-surface p-3.5 transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop',
        s.work === 'IN PROGRESS' ? 'border-good/45' : s.work === 'BLOCKED' ? 'border-critical/45' : 'border-line',
        s.work === 'COMPLETE' && 'bg-wash/40',
        className,
      )}
      data-milestone={m.id}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <Link
          to={entityHref(m.id)}
          className="min-w-0 no-underline after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-ring"
        >
          <span className="block font-mono text-[11px] text-ink-3">{label}</span>
          <span className="mt-0.5 line-clamp-2 text-[13.5px] font-medium leading-snug text-ink-1 group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-2">
            <RichTitle text={m.title} />
          </span>
        </Link>
        <StatusBadge work={s.work} size="sm" className="shrink-0" />
      </div>
      {outcomeRest(m) && (
        <p className="line-clamp-2 text-[12px] leading-relaxed text-ink-3 max-sm:hidden" title={mdToPlain(m.exitCondition || m.closeCondition, 400) || undefined}>
          {outcomeRest(m)}
        </p>
      )}
      <div className="mt-auto flex min-w-0 flex-col gap-1.5 pt-1">
        {s.counts && s.counts.total > 0 ? (
          <ProgressBar counts={s.counts} size="sm" labelClassName="text-[11px]" />
        ) : (
          <span className="text-[11px] text-ink-3">{m.tasks.length} 个任务</span>
        )}
        <TaskDots dots={s.dots} />
      </div>
    </div>
  );
}

/** Milestone cards in a responsive grid (1 column on phones). */
export function MilestoneGrid({ states, className }: { states: MilestoneState[]; className?: string }) {
  return (
    <ul className={cn('grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3', className)}>
      {states.map(s => (
        <li key={s.milestone.id} className="min-w-0">
          <MilestoneCard state={s} />
        </li>
      ))}
    </ul>
  );
}

/** The states of these milestones; the caller is drawn again when the ledger moves. */
export function useMilestoneStates(ids: readonly EntityId[]): MilestoneState[] {
  const { atlas, asOf, live, at } = useStates();
  return useMemo(
    () => ids
      .map(id => at.getAs(id, 'milestone'))
      .filter((m): m is Milestone => !!m)
      .map(m => ({ ...pointOf(at, m, asOf), dots: dotsAt({ atlas, asOf, live }, m.tasks) })),
    [ids, atlas, asOf, live, at],
  );
}
