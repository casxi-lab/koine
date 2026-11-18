// Ring form of the progress meter (project cards, version headers). Arcs in the order complete,
// in progress, blocked, planned with surface-coloured gaps; the centre shows the fraction. With
// `cancelled` (a frozen version's cancelled rows), those rows get a neutral arc of their own and
// count in the denominator, so a version frozen half-way does not read as a full ring.

import type { StatusCounts } from '@shared/model';
import { cn } from '@/lib/cn';
import { CANCELLED_COLOR, countsLabel, PROGRESS_SEGMENTS } from './ProgressBar';

export function ProgressRing({
  counts, size = 64, stroke = 6, className, center = 'fraction', cancelled = 0,
}: { counts?: StatusCounts; size?: number; stroke?: number; className?: string; center?: 'fraction' | 'percent' | 'none'; cancelled?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = (counts?.total ?? 0) + cancelled;
  const segs: { key: string; color: string; n: number }[] = counts ? PROGRESS_SEGMENTS.map(s => ({ ...s, n: counts[s.key] })).filter(s => s.n > 0) : [];
  if (cancelled > 0) segs.push({ key: 'cancelled', color: CANCELLED_COLOR, n: cancelled });
  const drawn = segs.reduce((a, s) => a + s.n, 0);
  const gap = segs.length > 1 ? Math.min(3, c / 60) : 0;
  let offset = 0;
  const arcs = segs.map(s => {
    const len = (s.n / Math.max(drawn, 1)) * c;
    const arc = { ...s, dash: Math.max(len - gap, 0.5), offset };
    offset += len;
    return arc;
  });
  const pct = total ? Math.round(((counts?.complete ?? 0) / total) * 100) : 0;
  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={counts ? `${countsLabel(counts)}${cancelled ? `，另有已取消 ${cancelled}` : ''}` : '没有任务'}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {arcs.length === 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />}
        {arcs.map(a => (
          <circle
            key={a.key}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={stroke}
            strokeDasharray={`${a.dash} ${c - a.dash}`}
            strokeDashoffset={-a.offset}
          />
        ))}
      </svg>
      {center !== 'none' && (
        <span className="tabular absolute inset-0 flex flex-col items-center justify-center leading-none">
          {center === 'percent' ? (
            <span className="text-[13px] font-semibold text-ink-1">{pct}%</span>
          ) : (
            <span className="text-[12px] text-ink-2">
              <span className="font-semibold text-ink-1">{counts?.complete ?? 0}</span>/{total}
            </span>
          )}
        </span>
      )}
    </div>
  );
}
