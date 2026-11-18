// Daily line chart (one y axis, counts). 2 px lines, the emphasised series with a 10 % area wash,
// end labels with leader lines when they collide, a crosshair that snaps to the nearest day with a
// tooltip listing every series (pointer and ←/→ keys), and recessive hairline grid.

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Day } from '@shared/model';
import { ChartTooltip, niceTicks, useWidth } from './ChartCard';

export interface TrendSeries {
  key: string;
  label: string;
  /** CSS colour of the line. */
  color: string;
  values: number[];
  area?: boolean;
}

const M = { top: 10, right: 78, bottom: 22, left: 34 };

export function TrendChart({ days, series, height = 190, ariaLabel, testId }: { days: Day[]; series: TrendSeries[]; height?: number; ariaLabel: string; testId?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | undefined>();
  const n = days.length;
  const plotW = Math.max(10, width - M.left - M.right);
  const plotH = height - M.top - M.bottom;
  const max = Math.max(1, ...series.flatMap(s => s.values));
  const { max: top, ticks } = niceTicks(max, 4);
  const x = (i: number) => M.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => M.top + plotH - (v / top) * plotH;

  const xTicks = useMemo(() => {
    if (n === 0) return [];
    const want = Math.max(2, Math.floor(plotW / 70));
    const step = Math.max(1, Math.ceil(n / want));
    const out: number[] = [];
    for (let i = 0; i < n; i += step) out.push(i);
    if (out[out.length - 1] !== n - 1 && n - 1 - out[out.length - 1] > step / 2) out.push(n - 1);
    return out;
  }, [n, plotW]);

  // End labels: sorted by y, pushed apart to at least 14 px.
  const ends = useMemo(() => {
    const items = series.map(s => ({ s, y0: y(s.values[n - 1] ?? 0), y: y(s.values[n - 1] ?? 0) }));
    items.sort((a, b) => a.y0 - b.y0);
    for (let i = 1; i < items.length; i++) if (items[i].y - items[i - 1].y < 14) items[i].y = items[i - 1].y + 14;
    return items;
  }, [series, n, top, plotH]);

  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = (vals: number[]) => `${path(vals)}L${x(n - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z`;

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = n <= 1 ? 0 : Math.round((px / r.width) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setHover(h => Math.max(0, Math.min(n - 1, (h ?? n - 1) + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Escape') setHover(undefined);
  };

  return (
    <div ref={ref} className="relative min-w-0" style={{ height }} data-testid={testId}>
      {width > 0 && n > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={ariaLabel}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setHover(undefined)}
          className="block overflow-visible rounded-md focus-visible:outline-2"
        >
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.left} x2={M.left + plotW} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} strokeWidth={1} shapeRendering="crispEdges" />
              <text x={M.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tabular fill-ink-3 text-[10px]">
                {t}
              </text>
            </g>
          ))}
          {xTicks.map(i => (
            <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="tabular fill-ink-3 text-[10px]">
              {days[i].slice(5)}
            </text>
          ))}
          {series.map(s =>
            s.area ? <path key={`a-${s.key}`} d={area(s.values)} fill={s.color} fillOpacity={0.1} stroke="none" /> : null,
          )}
          {series.map(s => (
            <path key={s.key} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {ends.map(({ s, y0, y: ly }) => (
            <g key={`e-${s.key}`}>
              <circle cx={x(n - 1)} cy={y0} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              {Math.abs(ly - y0) > 2 && <line x1={x(n - 1) + 5} y1={y0} x2={x(n - 1) + 9} y2={ly} stroke="var(--axis)" strokeWidth={1} />}
              <text x={x(n - 1) + 10} y={ly} dy="0.32em" className="fill-ink-2 text-[11px]">
                <tspan className="tabular fill-ink-1 font-semibold">{s.values[n - 1] ?? 0}</tspan> {s.label}
              </text>
            </g>
          ))}
          {hover !== undefined && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={M.top} y2={M.top + plotH} stroke="var(--ink-3)" strokeWidth={1} shapeRendering="crispEdges" />
              {series.map(s => (
                <circle key={s.key} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              ))}
            </g>
          )}
          <rect
            x={M.left}
            y={M.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={e => e.pointerType === 'mouse' && setHover(undefined)}
            style={{ touchAction: 'pan-y' }}
          />
        </svg>
      )}
      {hover !== undefined && width > 0 && (
        <ChartTooltip x={x(hover)} y={M.top} width={width}>
          <div className="tabular mb-1 font-medium text-ink-1">{days[hover]}</div>
          {series.map(s => (
            <div key={s.key} className="flex items-center gap-2 leading-5">
              <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
              <span className="tabular font-semibold text-ink-1">{s.values[hover] ?? 0}</span>
              <span className="text-ink-2">{s.label}</span>
            </div>
          ))}
        </ChartTooltip>
      )}
    </div>
  );
}
