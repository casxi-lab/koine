// Stacked progress meter: complete / in progress / blocked / planned, separated by 2 px gaps in
// the surface colour, with a text label ("20/84") so the values never depend on colour.

import type { StatusCounts } from '@shared/model';
import { cn } from '@/lib/cn';
import { Tooltip } from './ui/tooltip';

export const PROGRESS_SEGMENTS = [
  { key: 'complete', label: '已完成', color: 'var(--st-good)' },
  { key: 'inProgress', label: '进行中', color: 'var(--st-active)' },
  { key: 'blocked', label: '阻塞', color: 'var(--st-critical)' },
  { key: 'planned', label: '未开工', color: 'var(--track)' },
] as const;

/** Cancelled rows (frozen versions): neutral, never a status colour. */
export const CANCELLED_COLOR = 'var(--line-strong)';

export function countsLabel(c: StatusCounts): string {
  const parts = [`已完成 ${c.complete} / 共 ${c.total}`];
  if (c.inProgress) parts.push(`进行中 ${c.inProgress}`);
  if (c.blocked) parts.push(`阻塞 ${c.blocked}`);
  if (c.planned) parts.push(`未开工 ${c.planned}`);
  return parts.join('，');
}

export function ProgressBar({
  counts, size = 'md', showLabel = true, className, labelClassName, cancelled = 0,
}: { counts?: StatusCounts; size?: 'sm' | 'md'; showLabel?: boolean; className?: string; labelClassName?: string; cancelled?: number }) {
  if (!counts || counts.total + cancelled <= 0) return null;
  // Cancelled tasks are drawn only when `cancelled` is given (frozen versions: a neutral segment
  // that also counts in the label's denominator); planned absorbs any rounding gap.
  const drawn = counts.complete + counts.inProgress + counts.blocked + counts.planned + cancelled;
  const segs: { key: string; label: string; color: string; n: number }[] = PROGRESS_SEGMENTS.map(s => ({ ...s, n: counts[s.key] })).filter(s => s.n > 0);
  if (cancelled > 0) segs.push({ key: 'cancelled', label: '已取消', color: CANCELLED_COLOR, n: cancelled });
  const label = `${countsLabel(counts)}${cancelled ? `，另有已取消 ${cancelled}` : ''}`;
  return (
    <Tooltip
      content={
        <span className="flex flex-col gap-0.5">
          {segs.map(s => (
            <span key={s.key} className="flex items-center gap-2">
              <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
              <span className="tabular font-semibold">{s.n}</span>
              <span className="opacity-75">{s.label}</span>
            </span>
          ))}
        </span>
      }
    >
      <div className={cn('flex min-w-0 items-center gap-2', className)} role="img" aria-label={label}>
        <div className={cn('flex min-w-0 flex-1 gap-[2px] overflow-hidden rounded-full', size === 'sm' ? 'h-1.5' : 'h-2')}>
          {segs.map(s => (
            <span key={s.key} className="h-full min-w-[2px]" style={{ flexGrow: s.n / Math.max(drawn, 1), flexBasis: 0, background: s.color }} />
          ))}
        </div>
        {showLabel && (
          <span className={cn('tabular shrink-0 text-xs text-ink-2', labelClassName)}>
            <span className="font-semibold text-ink-1">{counts.complete}</span>/{counts.total + cancelled}
          </span>
        )}
      </div>
    </Tooltip>
  );
}

/** Legend for progress meters (place once per view, above or below the meters). */
export function ProgressLegend({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2', className)}>
      {PROGRESS_SEGMENTS.map(s => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-3 rounded-sm" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}
