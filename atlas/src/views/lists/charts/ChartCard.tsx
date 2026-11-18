// Chart frame of the list pages: title, one-line description, legend, and a 图 / 表 switch so every
// chart has a table view (dataviz: tooltips enhance, the table is the accessible twin).

import { ChartNoAxesColumn, Table2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';

/** Width of an element (ResizeObserver), for responsive SVG charts. */
export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(Math.floor(el.getBoundingClientRect().width));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function ChartCard({
  title, description, legend, table, children, className, testId, actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  legend?: ReactNode;
  /** The table view (omit when the chart itself is a table). */
  table?: ReactNode;
  children: ReactNode;
  className?: string;
  testId?: string;
  actions?: ReactNode;
}) {
  const [mode, setMode] = useState<'chart' | 'table'>('chart');
  return (
    <section className={cn('flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface p-4', className)} data-testid={testId}>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <h2 className="min-w-0 pt-1 text-[14px] font-semibold text-ink-1">{title}</h2>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            {table && (
              <SegmentedControl
                size="sm"
                aria-label="图或表"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'chart', label: <ChartNoAxesColumn />, title: '图' },
                  { value: 'table', label: <Table2 />, title: '表' },
                ]}
              />
            )}
          </div>
        </div>
        {description && <p className="max-w-3xl text-xs leading-relaxed text-ink-2">{description}</p>}
      </div>
      {legend && mode === 'chart' && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">{legend}</div>}
      {mode === 'chart' || !table ? children : <div className="scrollbar-thin max-h-72 overflow-auto">{table}</div>}
    </section>
  );
}

/** Legend key: a short line (line charts) or a swatch (bars), always with a text label. */
export function LegendKey({ color, label, kind = 'line', dash, value }: { color: string; label: ReactNode; kind?: 'line' | 'rect'; dash?: string; value?: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {kind === 'line' ? (
        <svg width="16" height="8" aria-hidden className="shrink-0">
          <line x1="1" y1="4" x2="15" y2="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray={dash} />
        </svg>
      ) : (
        <span aria-hidden className="h-2.5 w-3 shrink-0 rounded-sm" style={{ background: color }} />
      )}
      <span>{label}</span>
      {value !== undefined && <span className="tabular font-semibold text-ink-1">{value}</span>}
    </span>
  );
}

/** Simple data table used as the table view of a chart. */
export function DataTable({ head, rows, className }: { head: ReactNode[]; rows: ReactNode[][]; className?: string }) {
  return (
    <table className={cn('w-full border-collapse text-xs', className)}>
      <thead className="sticky top-0 bg-surface">
        <tr>
          {head.map((h, i) => (
            <th key={i} className={cn('border-b border-line px-2 py-1.5 font-medium text-ink-3', i === 0 ? 'text-left' : 'text-right')}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {r.map((c, j) => (
              <td key={j} className={cn('tabular px-2 py-1.5', j === 0 ? 'text-left text-ink-2' : 'text-right text-ink-1')}>
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Round a maximum up to a clean axis value and return ~4 ticks. */
export function niceTicks(max: number, count = 4): { max: number; ticks: number[] } {
  if (max <= 0) return { max: 1, ticks: [0, 1] };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return { max: top, ticks };
}

/** Tooltip box positioned inside a chart wrapper (flips to the left near the right edge). */
export function ChartTooltip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = x > width - 190 ? x - 12 : x + 12;
  return (
    <div
      role="status"
      className={cn(
        'pointer-events-none absolute z-10 min-w-36 max-w-60 rounded-lg border border-line bg-surface px-2.5 py-2 text-xs shadow-pop',
        x > width - 190 && '-translate-x-full',
      )}
      style={{ left, top: Math.max(0, y) }}
    >
      {children}
    </div>
  );
}
