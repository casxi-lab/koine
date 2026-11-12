// Burn-up of one version (timeline.burnup): tasks per day, one y axis. 范围 (total) in neutral
// ink, 已完成 / 进行中 / 阻塞 in the reserved status colours (they are states), 2 px lines with round
// joins, a 10 % wash under 已完成, end dots (r 4) with a 2 px surface ring, direct labels at the end
// of 已完成 and 范围 only, a crosshair tooltip listing every series (pointer and keyboard), and a
// table view with the same numbers. 阻塞 is drawn only when it was ever non-zero.

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Timeline } from '@shared/model';
import { cn } from '@/lib/cn';
import { diffDays, md, mdw } from '@/views/timeline/dates';
import { ChartTip, Legend, niceTicks, useWidth } from './chart';

type Point = Timeline['burnup'][string][number];

const SERIES = [
  { key: 'total', label: '范围（任务总数）', color: 'var(--ink-3)' },
  { key: 'complete', label: '已完成', color: 'var(--st-good)' },
  { key: 'inProgress', label: '进行中', color: 'var(--st-active)' },
  { key: 'blocked', label: '阻塞', color: 'var(--st-critical)' },
] as const;
type Key = (typeof SERIES)[number]['key'];

export function BurnupSpark({ points, height = 150, className }: { points: Point[]; height?: number; className?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const series = SERIES.filter(s => s.key !== 'blocked' || points.some(p => p.blocked > 0));
  const n = points.length;
  const M = { l: 30, r: 58, t: 12, b: 22 };
  const plotW = Math.max(0, width - M.l - M.r);
  const plotH = height - M.t - M.b;
  const max = Math.max(1, ...points.map(p => p.total));
  const { max: top, ticks } = useMemo(() => niceTicks(max, 3), [max]);
  // x by calendar day (a missing day in the series keeps its width).
  const span = n > 1 ? Math.max(1, diffDays(points[0].day, points[n - 1].day)) : 1;
  const x = (i: number) => M.l + (n <= 1 ? plotW / 2 : (diffDays(points[0].day, points[i].day) / span) * plotW);
  const y = (v: number) => M.t + plotH - (v / top) * plotH;
  const path = (k: Key) => points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join('');
  const area = n
    ? `${path('complete')}L${x(n - 1).toFixed(1)},${y(0).toFixed(1)}L${x(0).toFixed(1)},${y(0).toFixed(1)}Z`
    : '';
  const lastP = points[n - 1];
  // Tick days: first, last and up to three between.
  const tickIdx = useMemo(() => {
    if (n <= 5) return points.map((_, i) => i);
    const step = (n - 1) / 4;
    return [0, 1, 2, 3, 4].map(k => Math.round(k * step));
  }, [n, points]);

  const pick = (e: PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = M.l + ((e.clientX - r.left) / Math.max(1, r.width)) * plotW;
    let best = 0;
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
    setHover(best);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setHover(h => Math.max(0, Math.min(n - 1, (h ?? n - 1) + (e.key === 'ArrowRight' ? 1 : -1))));
    } else if (e.key === 'Home') setHover(0);
    else if (e.key === 'End') setHover(n - 1);
  };

  if (n === 0) return null;
  const h = hover !== null ? points[hover] : undefined;
  // End labels: 已完成 and 范围, nudged apart when they would overlap (leader-free: they sit at the
  // line ends, which only meet when the version is done — then one label says both).
  const yDone = y(lastP.complete);
  const yTotal = y(lastP.total);
  const merged = Math.abs(yDone - yTotal) < 12;
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <Legend items={series.map(s => ({ key: s.key, label: s.label, color: s.color, shape: 'line' as const }))} />
      <div ref={ref} className="relative min-w-0" style={{ height }} onPointerLeave={() => setHover(null)}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            tabIndex={0}
            onKeyDown={onKey}
            onFocus={() => setHover(n - 1)}
            onBlur={() => setHover(null)}
            className="outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={`燃起图：${md(points[0].day)} 至 ${md(lastP.day)}，已完成 ${lastP.complete} / 共 ${lastP.total}`}
          >
            {ticks.map(t => (
              <g key={t}>
                <line x1={M.l} x2={M.l + plotW} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} shapeRendering="crispEdges" />
                <text x={M.l - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tabular fill-ink-3 text-[10px]">{t}</text>
              </g>
            ))}
            {tickIdx.map(i => (
              <text key={i} x={x(i)} y={height - 6} textAnchor={n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle'} className="tabular fill-ink-3 text-[10px]">
                {md(points[i].day)}
              </text>
            ))}
            <path d={area} fill="var(--st-good)" opacity={0.1} />
            {series.map(s => (
              <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            ))}
            {hover !== null && (
              <line x1={x(hover)} x2={x(hover)} y1={M.t} y2={M.t + plotH} stroke="var(--ink-2)" strokeWidth={1} shapeRendering="crispEdges" />
            )}
            {series.map(s => {
              const i = hover ?? n - 1;
              return (
                <circle key={s.key} cx={x(i)} cy={y(points[i][s.key])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
              );
            })}
            {hover === null && (
              <>
                <text x={x(n - 1) + 8} y={merged ? yDone : yTotal} dy="0.32em" className="tabular fill-ink-2 text-[11px]">
                  {merged ? `${lastP.complete}/${lastP.total}` : `共 ${lastP.total}`}
                </text>
                {!merged && (
                  <text x={x(n - 1) + 8} y={yDone} dy="0.32em" className="tabular fill-ink-1 text-[11px] font-semibold">
                    完成 {lastP.complete}
                  </text>
                )}
              </>
            )}
            <rect x={M.l} y={M.t} width={plotW} height={plotH} fill="transparent" onPointerMove={pick} onPointerDown={pick} style={{ touchAction: 'pan-y' }} />
          </svg>
        )}
        {h && hover !== null && (
          <ChartTip
            x={x(hover)}
            y={M.t}
            width={width}
            title={mdw(h.day)}
            rows={series.slice().reverse().map(s => ({ key: s.key, label: s.label, value: h[s.key], color: s.color }))}
          />
        )}
      </div>
    </div>
  );
}

export function BurnupTable({ points }: { points: Point[] }) {
  return (
    <div className="max-h-80 overflow-auto rounded-lg border border-line" data-testid="burnup-table">
      <table className="w-full min-w-[24rem] text-[12px]">
        <caption className="sr-only">每日任务数</caption>
        <thead className="sticky top-0 bg-wash text-ink-2">
          <tr>
            <th scope="col" className="px-2.5 py-1.5 text-left font-medium">日期</th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-medium">已完成</th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-medium">进行中</th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-medium">阻塞</th>
            <th scope="col" className="px-2.5 py-1.5 text-right font-medium">范围</th>
          </tr>
        </thead>
        <tbody>
          {points.slice().reverse().map(p => (
            <tr key={p.day} className="border-t border-line">
              <th scope="row" className="px-2.5 py-1.5 text-left font-normal text-ink-1">{mdw(p.day)}</th>
              <td className="tabular px-2.5 py-1.5 text-right font-semibold text-ink-1">{p.complete}</td>
              <td className="tabular px-2.5 py-1.5 text-right text-ink-1">{p.inProgress}</td>
              <td className="tabular px-2.5 py-1.5 text-right text-ink-1">{p.blocked}</td>
              <td className="tabular px-2.5 py-1.5 text-right text-ink-2">{p.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
