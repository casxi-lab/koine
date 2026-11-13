// Daily activity histogram stacked by project group, with a brush that selects the period.
//
// Dataviz: thin columns (≤24 px, 4 px rounded data end, square baseline), 2 px surface gaps between
// stacked segments and between columns, hairline solid grid, one axis (events per day). Colours:
// categorical project slots krepi/kosmo/kalyx/kyto (config order) plus the de-emphasis grey for
// "其他"; the stack order (其他, krepi, kosmo, kalyx, kyto) passes the validator's adjacent-pair
// checks in light and dark (worst CVD ΔE 9.1 / 8.4, normal-vision ≥ 17); the grey is the documented
// "other" role. kalyx and kyto are below 3:1 on the light surface, so the legend, the hover tooltip
// and the table view carry every value.
//
// Brush: drag on the plot to select days, drag the edges to resize, drag inside to move, click a
// column for one day. Keyboard: ←/→ move the selection, Shift+←/→ resize its end, Home/End.
// Touch: horizontal drags brush (touch-action: pan-y keeps vertical page scrolling). The property
// sits on the interaction <svg>: browsers ignore touch-action on SVG shapes such as <rect>, so a
// horizontal drag there was taken as a page pan and the pointer cancelled.

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { Day } from '@shared/model';
import { cn } from '@/lib/cn';
import { barPath, ChartTooltip, compact, niceTicks, useElementWidth } from './chart';
import { fmtInt, mdw, rangeLabel, shortDay, weekday } from './dates';
import { GROUP_COLOR, GROUP_LABEL, STACK, sumGroups, type ProjectGroup } from './events';

export interface HistogramMarker {
  day: Day;
  label: string;
}

export interface ActivityHistogramProps {
  days: Day[];
  counts: Map<Day, Record<ProjectGroup, number>>;
  groups: Set<ProjectGroup>;
  from: Day;
  to: Day;
  onSelect: (from: Day, to: Day) => void;
  compact?: boolean;
  markers?: HistogramMarker[];
  className?: string;
}

type Mode = 'new' | 'move' | 'resize-l' | 'resize-r';

export function ActivityHistogram({
  days, counts, groups, from, to, onSelect, compact: small, markers = [], className,
}: ActivityHistogramProps) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const [draft, setDraft] = useState<[number, number] | null>(null);
  const drag = useRef<{ mode: Mode; anchor: number; start: number; sel: [number, number]; moved: boolean; id: number } | null>(null);

  const n = days.length;
  const M = small ? { l: 0, r: 2, t: 10, b: 18 } : { l: 30, r: 4, t: 12, b: 20 };
  const plotH = small ? 60 : 116;
  const H = M.t + plotH + M.b;
  const plotW = Math.max(0, width - M.l - M.r);
  const band = n ? plotW / n : 0;
  const gap = band >= 6 ? 2 : band >= 3 ? 1 : 0;
  const barW = Math.max(1, Math.min(24, band - gap));

  const visible = STACK.filter(g => groups.has(g));
  const totals = useMemo(() => days.map(d => {
    const r = counts.get(d);
    return r ? visible.reduce((s, g) => s + r[g], 0) : 0;
  }), [days, counts, visible]);
  const { max: yMax, ticks } = niceTicks(Math.max(1, ...totals), small ? 2 : 3);
  const y = (v: number) => M.t + plotH - (v / yMax) * plotH;

  const idxOf = (d: Day) => {
    const i = days.indexOf(d);
    return i < 0 ? (d < days[0] ? 0 : n - 1) : i;
  };
  const sel: [number, number] = draft ?? [idxOf(from), idxOf(to)];
  const [s0, s1] = sel[0] <= sel[1] ? sel : [sel[1], sel[0]];
  const xBand = (i: number) => M.l + i * band;

  const markerDays = useMemo(() => {
    const m = new Map<Day, string[]>();
    for (const k of markers) {
      const a = m.get(k.day);
      if (a) a.push(k.label);
      else m.set(k.day, [k.label]);
    }
    return m;
  }, [markers]);

  // X ticks: Mondays, skipping labels closer than ~46 px to the previous one.
  const xTicks = useMemo(() => {
    const out: number[] = [];
    let last = -Infinity;
    const minGap = small ? 52 : 46;
    for (let i = 0; i < n; i++) {
      if (weekday(days[i]) !== 1 && i !== 0) continue;
      const cx = xBand(i) + band / 2;
      if (cx - last < minGap) continue;
      out.push(i);
      last = cx;
    }
    return out;
  }, [days, band, small]);

  const indexAt = (clientX: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    return Math.max(0, Math.min(n - 1, Math.floor(x / Math.max(band, 1e-6))));
  };

  const onPointerDown = (e: PointerEvent<SVGRectElement>) => {
    if (e.button !== 0 || !n) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const i = indexAt(e.clientX, el);
    const tol = e.pointerType === 'touch' ? 16 : 7;
    const left = s0 * band, right = (s1 + 1) * band;
    const full = s0 === 0 && s1 === n - 1;
    let mode: Mode = 'new';
    if (Math.abs(x - left) <= tol && !full) mode = 'resize-l';
    else if (Math.abs(x - right) <= tol && !full) mode = 'resize-r';
    else if (i >= s0 && i <= s1 && !full && s1 > s0) mode = 'move';
    drag.current = { mode, anchor: i, start: i, sel: [s0, s1], moved: false, id: e.pointerId };
    el.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<SVGRectElement>) => {
    if (!n) return;
    const i = indexAt(e.clientX, e.currentTarget);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      if (e.pointerType !== 'touch') setHover(i);
      return;
    }
    if (i !== d.start) d.moved = true;
    if (!d.moved) return;
    setHover(i);
    const [a, b] = d.sel;
    if (d.mode === 'new') setDraft([d.anchor, i]);
    else if (d.mode === 'resize-l') setDraft([Math.min(i, b), Math.max(i, b)]);
    else if (d.mode === 'resize-r') setDraft([Math.min(a, i), Math.max(a, i)]);
    else {
      const len = b - a;
      const na = Math.max(0, Math.min(n - 1 - len, a + (i - d.start)));
      setDraft([na, na + len]);
    }
  };

  const finish = (e: PointerEvent<SVGRectElement>, cancel = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (cancel) {
      setDraft(null);
      return;
    }
    if (!d.moved) {
      if (d.mode === 'new' || d.mode === 'move') onSelect(days[d.start], days[d.start]);
      setDraft(null);
      return;
    }
    const [a, b] = draft ?? d.sel;
    setDraft(null);
    onSelect(days[Math.min(a, b)], days[Math.max(a, b)]);
  };

  const onKeyDown = (e: KeyboardEvent<SVGRectElement>) => {
    if (!n) return;
    let a = s0, b = s1;
    const len = b - a;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (e.shiftKey) b = Math.max(a, Math.min(n - 1, b + dir));
      else {
        a = Math.max(0, Math.min(n - 1 - len, a + dir));
        b = a + len;
      }
    } else if (e.key === 'Home') {
      a = 0;
      b = len;
    } else if (e.key === 'End') {
      b = n - 1;
      a = n - 1 - len;
    } else return;
    e.preventDefault();
    setHover(b);
    onSelect(days[a], days[b]);
  };

  const hovered = hover !== null && hover < n ? hover : null;
  const hoverDay = hovered !== null ? days[hovered] : undefined;
  const hoverRow = hoverDay ? counts.get(hoverDay) : undefined;
  const selTotal = useMemo(() => totals.slice(s0, s1 + 1).reduce((a, b) => a + b, 0), [totals, s0, s1]);

  return (
    <div ref={ref} className={cn('relative w-full select-none', className)} style={{ height: H }} data-testid="activity-histogram">
      {width > 0 && n > 0 && (
        <svg width={width} height={H} className="block overflow-visible" aria-hidden>
          {/* grid + y labels */}
          {ticks.map(t => (
            <g key={t}>
              <line x1={M.l} x2={M.l + plotW} y1={y(t) + 0.5} y2={y(t) + 0.5} stroke={t === 0 ? 'var(--axis)' : 'var(--grid)'} strokeWidth={1} />
              {!small && t > 0 && (
                <text x={M.l - 6} y={y(t) + 3.5} textAnchor="end" className="tabular fill-ink-3 text-[10px]">
                  {compact(t)}
                </text>
              )}
            </g>
          ))}
          {small && (
            <text x={M.l + 2} y={y(yMax) + 11} className="tabular fill-ink-3 text-[10px]">
              {compact(yMax)}
            </text>
          )}
          {/* hover band */}
          {hovered !== null && !drag.current && (
            <rect x={xBand(hovered)} y={M.t} width={band} height={plotH} fill="var(--ink-1)" opacity={0.05} />
          )}
          {/* columns */}
          {days.map((d, i) => {
            const r = counts.get(d);
            if (!r) return null;
            const inSel = i >= s0 && i <= s1;
            const x = xBand(i) + (band - barW) / 2;
            let base = M.t + plotH;
            const segs = visible.filter(g => r[g] > 0);
            return (
              <g key={d} opacity={inSel ? 1 : 0.32}>
                {segs.map((g, k) => {
                  const h = (r[g] / yMax) * plotH;
                  const top = k === segs.length - 1;
                  const drawH = Math.max(1, top ? h : h - gap);
                  const yy = base - drawH;
                  base -= h;
                  return top ? (
                    <path key={g} d={barPath(x, yy, barW, drawH, barW >= 8 ? 4 : 1.5)} fill={GROUP_COLOR[g]} />
                  ) : (
                    <rect key={g} x={x} y={yy} width={barW} height={drawH} fill={GROUP_COLOR[g]} />
                  );
                })}
              </g>
            );
          })}
          {/* markers (tags, instantiations) along the top edge */}
          {days.map((d, i) =>
            markerDays.has(d) ? (
              <path
                key={`m-${d}`}
                d={`M${xBand(i) + band / 2},${M.t - 9} l3.5,3.5 l-3.5,3.5 l-3.5,-3.5 Z`}
                fill="var(--ink-2)"
              />
            ) : null,
          )}
          {/* selection */}
          <rect x={xBand(s0)} y={M.t} width={(s1 - s0 + 1) * band} height={plotH} fill="var(--ink-1)" opacity={0.055} />
          {[xBand(s0), xBand(s1 + 1)].map((hx, k) => (
            <g key={k}>
              <line x1={hx} x2={hx} y1={M.t} y2={M.t + plotH} stroke="var(--ink-1)" strokeOpacity={0.55} strokeWidth={1.5} />
              <rect x={hx - 3} y={M.t + plotH / 2 - (small ? 8 : 10)} width={6} height={small ? 16 : 20} rx={3} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={1.25} />
            </g>
          ))}
          {/* x labels */}
          {xTicks.map(i => (
            <text key={i} x={xBand(i) + band / 2} y={H - 4} textAnchor="middle" className="tabular fill-ink-3 text-[10px]">
              {shortDay(days[i])}
            </text>
          ))}
        </svg>
      )}
      {/* interaction layer */}
      {width > 0 && n > 0 && (
        <svg width={width} height={H} className="absolute inset-0" style={{ touchAction: 'pan-y' }} data-testid="histogram-hit">
          <rect
            x={M.l}
            y={0}
            width={plotW}
            height={M.t + plotH}
            fill="transparent"
            tabIndex={0}
            role="slider"
            aria-label="活动直方图：拖动选择时段，←/→ 平移，Shift+←/→ 调整结束日"
            aria-valuemin={0}
            aria-valuemax={n - 1}
            aria-valuenow={s1}
            aria-valuetext={`${rangeLabel(days[s0], days[s1])}，${selTotal} 个事件`}
            className="cursor-crosshair outline-none focus-visible:[outline:2px_solid_var(--ring)]"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={e => finish(e)}
            onPointerCancel={e => finish(e, true)}
            onPointerLeave={() => !drag.current && setHover(null)}
            onKeyDown={onKeyDown}
            onFocus={() => setHover(s1)}
            onBlur={() => setHover(null)}
          />
        </svg>
      )}
      {draft && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1 rounded-md bg-ink-1 px-2 py-0.5 text-[11px] font-medium text-surface shadow-pop">
          {rangeLabel(days[s0], days[s1])} · {fmtInt(selTotal)}
        </div>
      )}
      {!draft && hoverDay && hoverRow && width > 0 && (
        <ChartTooltip
          x={xBand(hovered!) + band / 2}
          y={M.t}
          width={width}
          title={
            <span className="flex items-baseline justify-between gap-2">
              <span>{mdw(hoverDay)}</span>
              <span className="tabular text-ink-2">{fmtInt(visible.reduce((s, g) => s + hoverRow[g], 0))}</span>
            </span>
          }
          rows={[...visible].reverse().map(g => ({ key: g, label: GROUP_LABEL[g], value: hoverRow[g], color: GROUP_COLOR[g], shape: 'rect' as const }))}
          footer={
            <>
              {markerDays.get(hoverDay)?.map(l => <div key={l} className="text-ink-2">◆ {l}</div>)}
              <div>{sumGroups(hoverRow) ? '点击选择这一天，拖动选择一段' : '这一天没有事件'}</div>
            </>
          }
        />
      )}
    </div>
  );
}
