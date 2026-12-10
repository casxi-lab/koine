// Burn-up per instantiated version over the selected period (small multiples on one shared day
// axis). Each chart: one y axis (tasks); 范围 (total) in neutral ink, 已完成 / 进行中 / 阻塞 in the
// reserved status colours (they are states), 2 px lines, a 10 % wash under 已完成, end dots with a
// 2 px surface ring, direct labels at the end of 已完成 and 范围 only, a crosshair tooltip with
// every series, vertical markers for tags / tagged checkpoints / instantiation, baseline ticks for
// plan changes. A table view shows the same numbers.

import { BarChart3, Table2 } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import type { Checkpoint, Day, EntityId, Tag, Timeline, Version } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlas } from '@/data';
import { dayOfTime, phaseAt } from '@/data/asof';
import { cn } from '@/lib/cn';
import { ChartTooltip, LegendKey, niceTicks, useElementWidth } from './chart';
import { dayRange, maxDay, mdw, minDay, rangeLabel, shortDay } from './dates';
import type { FeedEvent } from './events';

type Point = Timeline['burnup'][string][number];

const SERIES = [
  { key: 'complete', label: '已完成', color: 'var(--st-good)' },
  { key: 'inProgress', label: '进行中', color: 'var(--st-active)' },
  { key: 'blocked', label: '阻塞', color: 'var(--st-critical)' },
  { key: 'total', label: '范围（任务总数）', color: 'var(--ink-3)' },
] as const;
type SeriesKey = (typeof SERIES)[number]['key'];

interface Marker {
  day: Day;
  label: string;
  kind: 'tag' | 'instantiated' | 'plan';
}

export interface BurnupChartsProps {
  versions: Version[];
  burnup: Timeline['burnup'];
  /** Feed events (for instantiation and plan-change markers). */
  events: FeedEvent[];
  from: Day;
  to: Day;
  view: 'chart' | 'table';
  onView: (v: 'chart' | 'table') => void;
  desktop: boolean;
  /** Select a period (used by the empty state to jump to the days with data). */
  onRange?: (from: Day, to: Day) => void;
}

/** The founded projects with a burn-up series, in lane order. */
function burnupProjects(atlas: ReturnType<typeof useAtlas>, burnup: Timeline['burnup']): string[] {
  const withSeries = new Set(Object.keys(burnup).map(v => atlas.get(v)?.project));
  return ACTIVE_PROJECTS.filter(p => withSeries.has(p));
}

/** “a、b 或 c”. */
const orList = (xs: readonly string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join('、')} 或 ${xs[xs.length - 1]}` : xs.join(''));

export function BurnupCharts({ versions, burnup, events, from, to, view, onView, desktop, onRange }: BurnupChartsProps) {
  const atlas = useAtlas();
  const withSeries = versions.filter(v => burnup[v.id]?.length);
  // Shared day axis: the selected period clipped to the days that have burn-up data.
  const first = withSeries.reduce<Day | undefined>((m, v) => (!m || burnup[v.id][0].day < m ? burnup[v.id][0].day : m), undefined);
  const last = withSeries.reduce<Day | undefined>((m, v) => {
    const d = burnup[v.id][burnup[v.id].length - 1].day;
    return !m || d > m ? d : m;
  }, undefined);
  const lo = first ? maxDay(from, first) : from;
  const hi = last ? minDay(to, last) : to;
  const days = first && lo <= hi ? dayRange(lo, hi) : [];

  const markers = useMemo(() => {
    const m = new Map<EntityId, Marker[]>();
    const add = (v: EntityId, k: Marker) => {
      const a = m.get(v) ?? [];
      if (!a.some(x => x.day === k.day && x.label === k.label)) a.push(k);
      m.set(v, a);
    };
    for (const v of versions) {
      for (const c of v.checkpoints) {
        const cp = atlas.getAs(c, 'checkpoint') as Checkpoint | undefined;
        if (cp?.tagged?.day) add(v.id, { day: cp.tagged.day, label: cp.tag, kind: 'tag' });
      }
      const tag = v.tag ? (atlas.getAs(v.tag, 'tag') as Tag | undefined) : undefined;
      if (tag?.t) add(v.id, { day: dayOfTime(tag.t), label: tag.name, kind: 'tag' });
    }
    for (const e of events) {
      if (e.kind === 'version-instantiated') add(e.entity, { day: e.day, label: '实例化', kind: 'instantiated' });
      if (e.kind === 'plan-changed') add(e.entity, { day: e.day, label: `计划变更：${e.title.replace(/^.*?：/, '')}`, kind: 'plan' });
    }
    return m;
  }, [atlas, versions, events]);

  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="burnup">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2" aria-label="图例">
          {SERIES.map(s => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <LegendKey color={s.color} shape="line" />
              {s.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-3 w-px bg-ink-3" />
            标签 / 实例化
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rotate-45 bg-ink-2" />
            计划变更
          </span>
        </div>
        <SegmentedControl<'chart' | 'table'>
          aria-label="燃起图视图"
          size="sm"
          value={view}
          onChange={onView}
          options={[
            { value: 'chart', label: <><BarChart3 />图</> },
            { value: 'table', label: <><Table2 />表</> },
          ]}
        />
      </div>
      {days.length > 0 && (
        <p className="text-xs text-ink-3">
          {rangeLabel(days[0], days[days.length - 1])}（所选时段中有燃起数据的日子），各图纵轴为任务数，刻度各自独立。
        </p>
      )}
      {withSeries.length === 0 ? (
        <EmptyState title="所选项目没有已实例化的版本">选择 {orList(burnupProjects(atlas, burnup).map(p => PROJECT[p].label))} 以查看燃起图。</EmptyState>
      ) : days.length === 0 ? (
        <EmptyState
          title="所选时段内没有燃起数据"
          action={
            first && last && onRange ? (
              <Button variant="secondary" size="sm" onClick={() => onRange(first, last)}>
                查看有燃起数据的日子（{mdw(first)} 起）
              </Button>
            ) : undefined
          }
        >
          燃起数据从版本实例化那天开始（最早 {first ? mdw(first) : '—'}）。选择更晚的时段，或选择“全部”。
        </EmptyState>
      ) : (
        <div className={cn('grid min-w-0 gap-3', desktop && 'grid-cols-2')}>
          {withSeries.map((v, i) => (
            <BurnupCard
              key={v.id}
              wide={desktop && i === 0 && withSeries.length % 2 === 1}
              version={v} series={burnup[v.id]} burnup={burnup} days={days} markers={markers.get(v.id) ?? []} view={view} desktop={desktop} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Values per day with the last known point carried forward; undefined before the first point. */
function fill(series: Point[], days: Day[]): (Point | undefined)[] {
  let j = 0;
  let cur: Point | undefined;
  return days.map(d => {
    while (j < series.length && series[j].day <= d) cur = series[j++];
    return cur ? { ...cur, day: d } : undefined;
  });
}

function BurnupCard({
  version: v, series, burnup, days, markers, view, desktop, wide,
}: { version: Version; series: Point[]; burnup: Timeline['burnup']; days: Day[]; markers: Marker[]; view: 'chart' | 'table'; desktop: boolean; wide?: boolean }) {
  const pts = useMemo(() => fill(series, days), [series, days]);
  const lastPt = [...pts].reverse().find(Boolean);
  const before = useMemo(() => {
    // Counts at the end of the day before the axis starts (for the period delta).
    let p: Point | undefined;
    for (const s of series) if (s.day < days[0]) p = s;
    return p;
  }, [series, days]);
  const delta = lastPt ? lastPt.complete - (before?.complete ?? 0) : 0;
  const phase = phaseAt(v, days[days.length - 1], burnup);
  const inDomain = markers.filter(m => m.day >= days[0] && m.day <= days[days.length - 1]);

  return (
    <article className={cn('flex min-w-0 flex-col rounded-xl border border-line bg-surface', wide && 'col-span-2')} data-testid="burnup-card" data-version={v.id}>
      <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 px-4 pt-3">
        <EntityChip id={v.id} showTitle={false} />
        <ProjectBadge project={v.project} size="sm" />
        <PhaseBadge phase={phase} size="sm" />
        {lastPt && (
          <span className="ml-auto flex items-baseline gap-2 text-xs text-ink-2">
            <span>
              <span className="text-base font-semibold text-ink-1">{lastPt.complete}</span>
              <span className="tabular">/{lastPt.total}</span> 已完成
            </span>
            <span className={cn('tabular', delta > 0 ? 'text-good-ink' : 'text-ink-3')}>{delta > 0 ? `+${delta}` : '±0'} 本时段</span>
          </span>
        )}
      </header>
      {view === 'chart' ? (
        <BurnupChart pts={pts} days={days} markers={inDomain} height={desktop ? 176 : 156} />
      ) : (
        <BurnupTable pts={pts} days={days} />
      )}
    </article>
  );
}

function BurnupChart({ pts, days, markers, height }: { pts: (Point | undefined)[]; days: Day[]; markers: Marker[]; height: number }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = days.length;
  const M = { l: 30, r: 80, t: 20, b: 22 };
  const plotW = Math.max(0, width - M.l - M.r);
  const plotH = height - M.t - M.b;
  const maxTotal = Math.max(1, ...pts.map(p => p?.total ?? 0));
  const { max: yMax, ticks } = niceTicks(maxTotal, 3);
  const x = (i: number) => M.l + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (val: number) => M.t + plotH - (val / yMax) * plotH;
  const has = (k: SeriesKey) => k !== 'blocked' || pts.some(p => p && p.blocked > 0);
  const lines = SERIES.filter(s => has(s.key));

  const path = (k: SeriesKey) => {
    let d = '';
    pts.forEach((p, i) => {
      if (!p) return;
      d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`;
    });
    return d;
  };
  const firstIdx = pts.findIndex(Boolean);
  const lastIdx = pts.length - 1 - [...pts].reverse().findIndex(Boolean);
  const area = firstIdx >= 0 && lastIdx > firstIdx ? `${path('complete')}L${x(lastIdx)},${y(0)}L${x(firstIdx)},${y(0)}Z` : '';
  const lastPt = lastIdx >= 0 ? pts[lastIdx] : undefined;

  // Direct labels: 已完成 and 范围 at the right end (merged when they would collide).
  const endLabels: { y: number; value: string; label: string }[] = [];
  if (lastPt) {
    const yc = y(lastPt.complete), yt = y(lastPt.total);
    if (Math.abs(yc - yt) < 13) endLabels.push({ y: Math.min(yc, yt), value: String(lastPt.complete), label: lastPt.complete === lastPt.total ? '全部完成' : `已完成 / ${lastPt.total}` });
    else {
      endLabels.push({ y: yt, value: String(lastPt.total), label: '范围' });
      endLabels.push({ y: yc, value: String(lastPt.complete), label: '已完成' });
    }
  }

  // X ticks: every k-th day counted back from the last one (the last day is always labelled).
  const xTicks = useMemo(() => {
    const spacing = n > 1 ? plotW / (n - 1) : plotW;
    const k = Math.max(1, Math.ceil(52 / Math.max(spacing, 1)));
    const out: number[] = [];
    for (let i = n - 1; i >= 0; i -= k) out.push(i);
    return out;
  }, [n, plotW]);

  const idxAt = (clientX: number, el: Element) => {
    const r = el.getBoundingClientRect();
    const px = clientX - r.left - M.l;
    if (n <= 1) return 0;
    return Math.max(0, Math.min(n - 1, Math.round((px / Math.max(plotW, 1)) * (n - 1))));
  };
  const onMove = (e: PointerEvent<SVGRectElement>) => setHover(idxAt(e.clientX, e.currentTarget));
  const onKey = (e: KeyboardEvent<SVGRectElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    setHover(h => {
      const cur = h ?? lastIdx;
      if (e.key === 'Home') return 0;
      if (e.key === 'End') return n - 1;
      return Math.max(0, Math.min(n - 1, cur + (e.key === 'ArrowLeft' ? -1 : 1)));
    });
  };

  const lineMarkers = useMemo(() => {
    const textW = (t: string) => [...t].reduce((w, c) => w + (/[\u2e80-\uffff]/.test(c) ? 10 : 6), 0);
    const placed: [number, number][] = [];
    const items = markers
      .filter(m => m.kind !== 'plan' && days.includes(m.day))
      .map(m => {
        const mx = M.l + (n <= 1 ? plotW / 2 : (days.indexOf(m.day) / (n - 1)) * plotW);
        const w = textW(m.label);
        const lx = Math.min(Math.max(mx, M.l + w / 2), M.l + plotW + M.r - w / 2 - 4);
        return { m, mx, lx, w, show: false };
      });
    for (const it of [...items].sort((a, b) => (a.m.kind === 'tag' ? 0 : 1) - (b.m.kind === 'tag' ? 0 : 1))) {
      const a = it.lx - it.w / 2 - 3, b = it.lx + it.w / 2 + 3;
      if (placed.some(([p, q]) => a < q && b > p)) continue;
      placed.push([a, b]);
      it.show = true;
    }
    return items;
  }, [markers, days, n, plotW, M.l, M.r]);

  const hp = hover !== null ? pts[hover] : undefined;
  const hMarkers = hover !== null ? markers.filter(m => m.day === days[hover]) : [];
  const markerIdx = (m: Marker) => days.indexOf(m.day);

  return (
    <div ref={ref} className="relative min-w-0 px-1 pb-2" style={{ height: height + 8 }}>
      {width > 0 && (
        <svg width={width} height={height} className="block" aria-hidden>
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.l} x2={M.l + plotW} y1={y(t) + 0.5} y2={y(t) + 0.5} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} />
              <text x={M.l - 6} y={y(t) + 3.5} textAnchor="end" className="tabular fill-ink-3 text-[10px]">
                {t}
              </text>
            </g>
          ))}
          {xTicks.map(i => (
            <text key={i} x={x(i)} y={height - 5} textAnchor="middle" className="tabular fill-ink-3 text-[10px]">
              {shortDay(days[i])}
            </text>
          ))}
          {/* markers: a hairline each; labels placed without overlap (tags first; a label that
              would collide is left to the tooltip) */}
          {lineMarkers.map(({ m, mx, lx, show }) => (
            <g key={`${m.day}-${m.label}`}>
              <line x1={mx + 0.5} x2={mx + 0.5} y1={M.t - 4} y2={M.t + plotH} stroke="var(--ink-3)" strokeOpacity={0.7} />
              {show && (
                <text x={lx} y={M.t - 8} textAnchor="middle" className="fill-ink-2 text-[10px] font-medium">
                  {m.label}
                </text>
              )}
            </g>
          ))}
          {markers.filter(m => m.kind === 'plan').map(m => {
            const mx = x(markerIdx(m));
            return <path key={`p-${m.day}-${m.label}`} d={`M${mx},${y(0) - 3.5} l3.5,3.5 l-3.5,3.5 l-3.5,-3.5 Z`} fill="var(--ink-2)" />;
          })}
          {area && <path d={area} fill="var(--st-good)" opacity={0.1} />}
          {lines.map(s => (
            <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {/* end dots */}
          {lastPt &&
            lines.map(s => (
              <circle key={s.key} cx={x(lastIdx)} cy={y(lastPt[s.key])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          {endLabels.map(l => (
            <text key={l.label} x={x(lastIdx) + 9} y={l.y + 3.5} className="text-[11px]">
              <tspan className="tabular fill-ink-1 font-semibold">{l.value}</tspan>
              <tspan className="fill-ink-2" dx={3}>{l.label}</tspan>
            </text>
          ))}
          {/* crosshair */}
          {hover !== null && (
            <g>
              <line x1={x(hover) + 0.5} x2={x(hover) + 0.5} y1={M.t} y2={M.t + plotH} stroke="var(--ink-1)" strokeOpacity={0.35} />
              {hp && lines.map(s => <circle key={s.key} cx={x(hover)} cy={y(hp[s.key])} r={4} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
            </g>
          )}
        </svg>
      )}
      {width > 0 && (
        // touch-action on the <svg>: browsers ignore it on the <rect> (see ActivityHistogram).
        <svg width={width} height={height} className="absolute left-1 top-0" style={{ touchAction: 'pan-y' }}>
          <rect
            x={M.l - 8}
            y={M.t}
            width={plotW + 16}
            height={plotH}
            fill="transparent"
            tabIndex={0}
            role="img"
            aria-label={lastPt ? `燃起图：截至 ${days[lastIdx]}，已完成 ${lastPt.complete}，进行中 ${lastPt.inProgress}，阻塞 ${lastPt.blocked}，共 ${lastPt.total}。←/→ 查看每天` : '燃起图：没有数据'}
            className="outline-none focus-visible:[outline:2px_solid_var(--ring)]"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={e => e.pointerType !== 'touch' && setHover(null)}
            onKeyDown={onKey}
            onFocus={() => setHover(lastIdx >= 0 ? lastIdx : 0)}
            onBlur={() => setHover(null)}
          />
        </svg>
      )}
      {hover !== null && width > 0 && (
        <ChartTooltip
          x={x(hover)}
          y={M.t}
          width={width}
          title={mdw(days[hover])}
          rows={
            hp
              ? lines.map(s => ({ key: s.key, label: s.label, value: hp[s.key], color: s.color }))
              : [{ key: 'none', label: '尚未实例化', value: '—', color: 'var(--ink-3)' }]
          }
          footer={hMarkers.length ? hMarkers.map(m => <div key={m.label} className="text-ink-2 [overflow-wrap:anywhere]">{m.kind === 'plan' ? '◆ ' : '│ '}{m.label}</div>) : undefined}
        />
      )}
    </div>
  );
}

function BurnupTable({ pts, days }: { pts: (Point | undefined)[]; days: Day[] }) {
  return (
    <div className="scrollbar-thin mx-4 my-3 max-h-64 overflow-auto rounded-lg border border-line">
      <table className="w-full min-w-[22rem] text-[12px]">
        <thead className="sticky top-0 bg-wash text-ink-2">
          <tr>
            <th className="px-2.5 py-1.5 text-left font-medium">日期</th>
            <th className="px-2 py-1.5 text-right font-medium">范围</th>
            <th className="px-2 py-1.5 text-right font-medium">已完成</th>
            <th className="px-2 py-1.5 text-right font-medium">进行中</th>
            <th className="px-2 py-1.5 text-right font-medium">阻塞</th>
            <th className="px-2.5 py-1.5 text-right font-medium">未开工</th>
          </tr>
        </thead>
        <tbody className="tabular">
          {days.map((d, i) => {
            const p = pts[i];
            return (
              <tr key={d} className="border-t border-line">
                <td className="whitespace-nowrap px-2.5 py-1 text-ink-1">{mdw(d)}</td>
                {p ? (
                  <>
                    <td className="px-2 py-1 text-right text-ink-1">{p.total}</td>
                    <td className="px-2 py-1 text-right font-medium text-ink-1">{p.complete}</td>
                    <td className="px-2 py-1 text-right text-ink-1">{p.inProgress}</td>
                    <td className="px-2 py-1 text-right text-ink-1">{p.blocked}</td>
                    <td className="px-2.5 py-1 text-right text-ink-2">{Math.max(0, p.total - p.complete - p.inProgress - p.blocked)}</td>
                  </>
                ) : (
                  <td colSpan={5} className="px-2.5 py-1 text-right text-ink-3">
                    尚未实例化
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
