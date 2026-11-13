// 变化 of a period (default 最近 7 天; the timeline's period controls choose another, in the URL):
// counts per kind (each opens the timeline with that metric and period), a daily activity chart
// stacked by project, and the weightiest events.
//
// Chart (dataviz): ≤24 px columns with a 4 px rounded data end and a square baseline, 2 px surface
// gaps between stacked segments, one y axis (changes per day) on hairline solid gridlines. Stack
// colours are the categorical project slots in config order plus the de-emphasis grey for 其他
// (the order 其他, krepi, kosmo, kalyx, kyto is the timeline histogram's, validated adjacent in
// light and dark). Identity never rests on hue: a legend with counts sits above the plot, the
// hover/focus tooltip lists every group, and a table view carries every value.

import { CalendarRange } from 'lucide-react';
import { useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { md, mdw, rangeLabel } from '@/views/timeline/dates';
import { useParamState } from '@/views/task/url-state';
import { timelineHref, type TimelineLink as TimelineLinkOptions } from '@/views/timeline/params';
import { ChartTip, columnPath, Legend, niceTicks, useWidth, ViewToggle, type ChartView } from './chart';
import { EventLine, TimelineLink } from './events';
import { GROUP_COLOR, GROUP_LABEL, STACK, type RecentWindow } from './model';
import { CountUp } from './motion';
import type { PagePeriod } from './period';
import { PeriodPicker } from './PeriodPicker';


export function WeekPanel({ week, period, className }: { week: RecentWindow; period?: PagePeriod; className?: string }) {
  const [view, setView] = useParamState<ChartView>('wk', 'chart', ['chart', 'table']);
  const total = week.events.length;
  const title = period?.label ?? '最近 7 天';
  const link = (o: Omit<TimelineLinkOptions, 'preset' | 'since' | 'from' | 'to' | 'prs'> = {}) => (period ? period.href(o) : timelineHref({ preset: '7d', ...o }));
  return (
    <Card className={cn('flex min-w-0 flex-col', className)} data-testid="week">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-[15px] font-semibold text-ink-1" data-testid="week-title">{title}</h2>
          <span className="tabular text-[12px] text-ink-3">{rangeLabel(week.from, week.to)}</span>
        </div>
        <TimelineLink to={link()}>
          在时间线中查看 <span className="tabular" data-testid="week-total">{total}</span> 项变化
        </TimelineLink>
      </div>
      {period && <PeriodPicker period={period} className="border-b border-line px-4 py-3" />}

      <ul className="grid min-w-0 grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4" aria-label={`${title}的计数`}>
        {week.metrics.map(m => (
          <li key={m.key} className="min-w-0 bg-surface">
            <Link
              to={link({ metric: m.key })}
              className={cn(
                'flex min-h-[3.75rem] min-w-0 flex-col justify-center gap-0.5 px-4 py-2 no-underline transition-colors hover:bg-wash',
                m.value === 0 && 'text-ink-3',
              )}
              data-metric={m.key}
            >
              <CountUp value={m.value} className={cn('text-[19px] font-semibold leading-none', m.value === 0 ? 'text-ink-3' : 'text-ink-1')} />
              <span className="truncate text-[11.5px] text-ink-3">{m.label}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex min-w-0 flex-col gap-2 px-4 pb-3 pt-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-ink-2">每日变化（按项目）</span>
          <ViewToggle value={view} onChange={setView} />
        </div>
        <Legend
          items={STACK.slice().reverse().map(g => ({
            key: g,
            color: GROUP_COLOR[g],
            label: (
              <span>
                {GROUP_LABEL[g]} <span className="tabular font-medium text-ink-1">{week.byProject[g]}</span>
              </span>
            ),
          }))}
        />
        {view === 'chart' ? <WeekChart week={week} title={title} /> : <WeekTable week={week} title={title} />}
      </div>

      <div className="flex min-w-0 flex-col border-t border-line px-4 pb-2 pt-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-ink-2">要事</span>
          <span className="text-[11px] text-ink-3">检查点、实例化、关闭、阻塞、开工、ADR 与待决事项</span>
        </div>
        {week.highlights.length === 0 ? (
          <p className="py-2 text-[12px] text-ink-3">这段时间没有状态变化、ADR 或待决事项的增减。</p>
        ) : (
          <ul className="flex min-w-0 flex-col divide-y divide-line" data-testid="highlights">
            {week.highlights.map(e => (
              <li key={e.id} className="min-w-0 py-1.5 max-md:py-2.5">
                <EventLine event={e} showProject />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function WeekChart({ week, title }: { week: RecentWindow; title: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const navigate = useNavigate();
  const n = week.days.length;
  const M = { l: 28, r: 4, t: 14, b: 22 };
  const plotH = 120;
  const H = M.t + plotH + M.b;
  const plotW = Math.max(0, width - M.l - M.r);
  const band = n ? plotW / n : 0;
  const barW = Math.max(2, Math.min(24, band - 8));
  const max = Math.max(0, ...week.days.map(d => d.total));
  const { max: top, ticks } = useMemo(() => niceTicks(max, 3), [max]);
  const y = (v: number) => M.t + plotH - (v / top) * plotH;
  const peak = week.days.reduce((best, d, i) => (d.total > (week.days[best]?.total ?? -1) ? i : best), 0);
  // Day labels need about 36 px; on long periods every k-th day is labelled, counted from the last.
  const every = band > 0 ? Math.max(1, Math.ceil(36 / band)) : 1;

  const open = (i: number) => {
    const d = week.days[i];
    if (d) navigate(timelineHref({ from: d.day, to: d.day }));
  };
  const onKey = (e: KeyboardEvent<SVGGElement>, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open(i);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = Math.max(0, Math.min(n - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
      (e.currentTarget.parentNode?.querySelectorAll<SVGGElement>('[data-col]')[next])?.focus();
    }
  };

  const h = hover !== null ? week.days[hover] : undefined;
  return (
    <div ref={ref} className="relative min-w-0" style={{ height: H }} onPointerLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={H} role="img" aria-label={`${title}每日变化，共 ${week.events.length} 项；最多的一天 ${md(week.days[peak]?.day ?? week.to)} ${week.days[peak]?.total ?? 0} 项`}>
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.l} x2={width - M.r} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} shapeRendering="crispEdges" />
              <text x={M.l - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tabular fill-ink-3 text-[10px]">
                {t}
              </text>
            </g>
          ))}
          {week.days.map((d, i) => {
            const cx = M.l + band * i + band / 2;
            const x = cx - barW / 2;
            let cursor = y(0);
            const segs = STACK.filter(g => d.counts[g] > 0);
            return (
              <g
                key={d.day}
                data-col={d.day}
                tabIndex={0}
                role="button"
                aria-label={`${mdw(d.day)}：${d.total} 项变化，打开当天的时间线`}
                className="cursor-pointer outline-none"
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => open(i)}
                onKeyDown={e => onKey(e, i)}
              >
                <rect x={M.l + band * i} y={M.t} width={band} height={plotH + M.b} fill={hover === i ? 'var(--wash)' : 'transparent'} rx={6} />
                {segs.map((g, j) => {
                  const hh = (d.counts[g] / top) * plotH;
                  const isTop = j === segs.length - 1;
                  const segTop = cursor - hh;
                  const drawnH = Math.max(1, hh - (isTop ? 0 : 2));
                  const el = isTop ? (
                    <path key={g} d={columnPath(x, segTop, barW, drawnH, 4)} fill={GROUP_COLOR[g]} />
                  ) : (
                    <rect key={g} x={x} y={segTop + (hh - drawnH)} width={barW} height={drawnH} fill={GROUP_COLOR[g]} />
                  );
                  cursor = segTop;
                  return el;
                })}
                {(i === peak || i === n - 1 || hover === i) && d.total > 0 && (
                  <text x={cx} y={y(d.total) - 4} textAnchor="middle" className="tabular fill-ink-2 text-[10px] font-medium">
                    {d.total}
                  </text>
                )}
                {((n - 1 - i) % every === 0 || hover === i) && (
                  <text x={cx} y={H - 6} textAnchor="middle" className={cn('tabular text-[10px]', hover === i ? 'fill-ink-1' : 'fill-ink-3')}>
                    {band >= 56 ? md(d.day) : `${Number(d.day.slice(5, 7))}/${Number(d.day.slice(8))}`}
                  </text>
                )}
                {hover === i && (
                  <rect x={x - 2} y={y(d.total) - 2} width={barW + 4} height={Math.max(0, y(0) - y(d.total)) + 2} fill="none" stroke="var(--ink-1)" strokeOpacity={0.35} strokeWidth={1} rx={5} />
                )}
              </g>
            );
          })}
          <line x1={M.l} x2={width - M.r} y1={y(0)} y2={y(0)} stroke="var(--axis)" strokeWidth={1} shapeRendering="crispEdges" />
        </svg>
      )}
      {h && hover !== null && (
        <ChartTip
          x={M.l + band * hover + band / 2}
          y={M.t}
          width={width}
          title={mdw(h.day)}
          rows={[
            ...STACK.slice().reverse().map(g => ({ key: g, label: GROUP_LABEL[g], value: h.counts[g], color: GROUP_COLOR[g], shape: 'rect' as const })),
          ]}
          footer={
            <span className="flex items-center gap-1">
              <CalendarRange className="size-3" aria-hidden />共 <span className="tabular font-medium text-ink-1">{h.total}</span> 项 · 点击查看当天
            </span>
          }
        />
      )}
    </div>
  );
}

function WeekTable({ week, title }: { week: RecentWindow; title: string }) {
  const groups = STACK.slice().reverse();
  return (
    <div className="overflow-x-auto rounded-lg border border-line" data-testid="week-table">
      <table className="w-full min-w-[28rem] text-[12px]">
        <caption className="sr-only">{title}每日变化（按项目）</caption>
        <thead className="bg-wash text-ink-2">
          <tr>
            <th scope="col" className="px-2.5 py-1.5 text-left font-medium">日期</th>
            {groups.map(g => (
              <th key={g} scope="col" className="px-2.5 py-1.5 text-right font-medium">{GROUP_LABEL[g]}</th>
            ))}
            <th scope="col" className="px-2.5 py-1.5 text-right font-medium">合计</th>
          </tr>
        </thead>
        <tbody>
          {week.days.slice().reverse().map(d => (
            <tr key={d.day} className="border-t border-line">
              <th scope="row" className="px-2.5 py-1.5 text-left font-normal">
                <Link to={timelineHref({ from: d.day, to: d.day })} className="text-ink-1 underline decoration-line-strong underline-offset-2">
                  {mdw(d.day)}
                </Link>
              </th>
              {groups.map(g => (
                <td key={g} className={cn('tabular px-2.5 py-1.5 text-right', d.counts[g] ? 'text-ink-1' : 'text-ink-3')}>{d.counts[g]}</td>
              ))}
              <td className="tabular px-2.5 py-1.5 text-right font-semibold text-ink-1">{d.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
