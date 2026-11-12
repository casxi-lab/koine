// Milestone cards (version and project pages): stream/number, title, work state, task progress
// (bar + "n/m"), the tasks in an active slot or blocked, and the close condition on hover. The whole
// card opens the milestone page; the task chips inside it are their own links.
//
// With an as-of day the state comes from the milestone's status history and the counts from its
// tasks' histories (src/data/asof.ts).

import type { Day, Milestone, StatusCounts, Task, Work } from '@shared/model';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { entityHref, useAtlas, type Atlas } from '@/data';
import { countsOfTasksAt, statusAt } from '@/data/asof';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { AtChip, shortWorkId } from './SlotList';

export interface MilestoneState {
  milestone: Milestone;
  work: Work;
  counts?: StatusCounts;
  tasks: Task[];
  active: Task[];
  blocked: Task[];
  /** Work state of each task at the point. */
  workOf: Map<string, Work | undefined>;
}

export function milestoneState(atlas: Atlas, m: Milestone, asOf: Day | undefined): MilestoneState {
  const tasks = m.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
  if (!asOf) {
    return {
      milestone: m, work: m.work, counts: m.counts, tasks,
      active: tasks.filter(t => t.active && t.work !== 'BLOCKED'),
      blocked: tasks.filter(t => t.work === 'BLOCKED'),
      workOf: new Map(tasks.map(t => [t.id, t.work])),
    };
  }
  const st = statusAt(m, asOf);
  const at = (t: Task) => statusAt(t, asOf);
  return {
    milestone: m,
    work: st?.exists && st.work ? st.work : 'PLANNED',
    counts: countsOfTasksAt(tasks, asOf),
    tasks,
    active: tasks.filter(t => at(t)?.work === 'IN PROGRESS'),
    blocked: tasks.filter(t => at(t)?.work === 'BLOCKED'),
    workOf: new Map(tasks.map(t => [t.id, at(t)?.exists ? at(t)?.work : undefined])),
  };
}

const BB: Record<string, string> = { Q: 'ℚ', Z: 'ℤ', R: 'ℝ', C: 'ℂ', N: 'ℕ', F: '𝔽', P: 'ℙ', K: '𝕂' };

/** Plain text of inline TeX for previews: \mathbb{Q} → ℚ, other commands lose their backslash. */
export function texPlain(s: string): string {
  return s
    .replace(/\\mathbb\s*\{?([A-Z])\}?/g, (_, c: string) => BB[c] ?? c)
    .replace(/\\(?:operatorname|mathrm|text|mathit)\{([^}]*)\}/g, '$1')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/_\{?p\}?(?![A-Za-z])/g, 'ₚ');
}

/** 成果 without the title it usually starts with ("对象表的规格与精化；…" → "…"). */
function outcomeRest(m: Milestone): string {
  let t = texPlain(mdToPlain(m.outcome));
  const colon = t.search(/[：:]/);
  if (t.startsWith(m.title)) t = t.slice(m.title.length).replace(/^[\s：:；;，,。]+/, '');
  else if (colon > 0 && colon <= 40 && m.title.startsWith(t.slice(0, colon).trim())) t = t.slice(colon + 1).trim();
  return t.length > 140 ? `${t.slice(0, 139)}…` : t;
}

export function MilestoneCard({ state: s, className }: { state: MilestoneState; className?: string }) {
  const m = s.milestone;
  const label = shortWorkId(m.id);
  const flagged = [...s.active, ...s.blocked];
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
            {m.title}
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
          <span className="text-[11px] text-ink-3">{s.tasks.length} 个任务</span>
        )}
        {flagged.length > 0 && (
          <div className="relative z-10 flex min-w-0 flex-wrap items-center gap-1">
            {flagged.slice(0, 4).map(t => (
              <AtChip key={t.id} id={t.id} work={s.workOf.get(t.id)} label={shortWorkId(t.id).split('/').pop()} />
            ))}
            {flagged.length > 4 && <span className="text-[11px] text-ink-3">等 {flagged.length} 项</span>}
          </div>
        )}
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

export function useMilestoneStates(ids: string[], asOf: Day | undefined): MilestoneState[] {
  const atlas = useAtlas();
  return useMemo(
    () => ids
      .map(id => atlas.getAs(id, 'milestone'))
      .filter((m): m is Milestone => !!m)
      .map(m => milestoneState(atlas, m, asOf)),
    [atlas, ids, asOf],
  );
}
