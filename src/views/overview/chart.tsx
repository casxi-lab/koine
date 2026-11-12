// Chart chrome of the overview pages (dataviz method): element width, clean ticks, the tooltip
// box (values lead, labels follow, line or rect keys), legend keys, a bar path with a rounded
// data end, and the chart/table toggle every chart carries.

import { BarChart3, Table2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';

export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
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

/** 0 … a clean maximum in about `count` steps. */
export function niceTicks(max: number, count = 3): { max: number; ticks: number[] } {
  if (max <= 0) return { max: 1, ticks: [0, 1] };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) ?? 10 * mag);
  const s = Number.isInteger(step) ? step : Math.ceil(step);
  const top = Math.ceil(max / s) * s;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += s) ticks.push(v);
  return { max: top, ticks };
}

/** Column path: rounded data end (top), square baseline. */
export function columnPath(x: number, y: number, w: number, h: number, r = 4): string {
  if (h <= 0 || w <= 0) return '';
  const rr = Math.max(0, Math.min(r, w / 2, h));
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

export interface TipRow {
  key: string;
  label: ReactNode;
  value: ReactNode;
  color: string;
  shape?: 'line' | 'rect';
}

export function ChartTip({
  x, y, width, title, rows, footer, boxW = 176,
}: { x: number; y: number; width: number; title: ReactNode; rows: TipRow[]; footer?: ReactNode; boxW?: number }) {
  const left = x + 12 + boxW > width ? Math.max(0, x - 12 - boxW) : x + 12;
  return (
    <div
      role="presentation"
      className="pointer-events-none absolute z-10 rounded-lg border border-line bg-surface/95 px-2.5 py-2 text-xs shadow-pop backdrop-blur-sm"
      style={{ left, top: Math.max(0, y), width: boxW }}
    >
      <div className="mb-1 font-medium text-ink-1">{title}</div>
      <div className="flex flex-col gap-0.5">
        {rows.map(r => (
          <div key={r.key} className="flex items-center gap-2">
            <Key color={r.color} shape={r.shape ?? 'line'} />
            <span className="tabular min-w-[2.5ch] font-semibold text-ink-1">{r.value}</span>
            <span className="min-w-0 truncate text-ink-2">{r.label}</span>
          </div>
        ))}
      </div>
      {footer && <div className="mt-1.5 border-t border-line pt-1.5 text-[11px] text-ink-3">{footer}</div>}
    </div>
  );
}

export function Key({ color, shape = 'rect' }: { color: string; shape?: 'rect' | 'line' }) {
  return shape === 'rect' ? (
    <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
  ) : (
    <span aria-hidden className="h-0.5 w-3.5 shrink-0 rounded-full" style={{ background: color }} />
  );
}

export function Legend({ items, className }: { items: { key: string; label: ReactNode; color: string; shape?: 'rect' | 'line' }[]; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2', className)}>
      {items.map(i => (
        <span key={i.key} className="inline-flex items-center gap-1.5">
          <Key color={i.color} shape={i.shape} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

export type ChartView = 'chart' | 'table';

export function ViewToggle({ value, onChange, className }: { value: ChartView; onChange: (v: ChartView) => void; className?: string }) {
  return (
    <SegmentedControl
      size="sm"
      aria-label="图表或表格"
      value={value}
      onChange={onChange}
      // ≥44 px targets on phones (the control's own sizes stop at 40 px).
      className={cn('max-md:[&>button]:h-11 max-md:[&>button]:min-w-11', className)}
      options={[
        { value: 'chart', label: <BarChart3 />, title: '图表' },
        { value: 'table', label: <Table2 />, title: '表格' },
      ]}
    />
  );
}
