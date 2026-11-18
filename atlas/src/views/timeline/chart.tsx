// Small chart helpers shared by the histogram and the burn-up charts: element width, nice ticks,
// the tooltip box (values lead, labels follow; line keys) and a legend item.

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Width of an element (ResizeObserver), 0 before the first layout. */
export function useElementWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(entries => {
      const cw = Math.round(entries[0].contentRect.width);
      setW(prev => (prev === cw ? prev : cw));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Clean axis maximum and ticks for counts (0 … max in 2–4 steps). */
export function niceTicks(max: number, count = 3): { max: number; ticks: number[] } {
  if (max <= 0) return { max: 1, ticks: [0, 1] };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) ?? 10 * mag;
  const s = step < 1 ? 1 : Math.ceil(step);
  const top = Math.ceil(max / s) * s;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += s) ticks.push(v);
  return { max: top, ticks };
}

export const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K` : String(n));

export interface TooltipRow {
  key: string;
  label: ReactNode;
  value: ReactNode;
  color: string;
  /** Key shape: a short stroke (lines) or a small square (bars). */
  shape?: 'line' | 'rect';
}

/** Positioned tooltip box inside a relative chart container; flips to stay inside. */
export function ChartTooltip({
  x, y, width, title, rows, footer, className,
}: { x: number; y: number; width: number; title: ReactNode; rows: TooltipRow[]; footer?: ReactNode; className?: string }) {
  const boxW = 188;
  const left = x + 14 + boxW > width ? Math.max(0, x - 14 - boxW) : x + 14;
  return (
    <div
      role="presentation"
      className={cn(
        'pointer-events-none absolute z-10 w-[188px] rounded-lg border border-line bg-surface/95 px-2.5 py-2 text-xs shadow-pop backdrop-blur-sm',
        className,
      )}
      style={{ left, top: Math.max(0, y) }}
    >
      <div className="mb-1 font-medium text-ink-1">{title}</div>
      <div className="flex flex-col gap-0.5">
        {rows.map(r => (
          <div key={r.key} className="flex items-center gap-2">
            {r.shape === 'rect' ? (
              <span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ background: r.color }} />
            ) : (
              <span aria-hidden className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: r.color }} />
            )}
            <span className="tabular min-w-[2.5ch] font-semibold text-ink-1">{r.value}</span>
            <span className="min-w-0 truncate text-ink-2">{r.label}</span>
          </div>
        ))}
      </div>
      {footer && <div className="mt-1.5 border-t border-line pt-1.5 text-[11px] text-ink-3">{footer}</div>}
    </div>
  );
}

/** Legend key: rect for bars/areas, line for lines. */
export function LegendKey({ color, shape = 'rect' }: { color: string; shape?: 'rect' | 'line' }) {
  return shape === 'rect' ? (
    <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
  ) : (
    <span aria-hidden className="h-0.5 w-3.5 shrink-0 rounded-full" style={{ background: color }} />
  );
}

/** Path of a bar with a rounded data end (top) and a square baseline. */
export function barPath(x: number, y: number, w: number, h: number, r = 4): string {
  if (h <= 0 || w <= 0) return '';
  const rr = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}
