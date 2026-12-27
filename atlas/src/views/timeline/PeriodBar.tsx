// Period selection: presets, "since" anchors (tags, checkpoints, version instantiations, the last
// visit), a custom day range, a casxi-build PR range, the project-group filter (also the
// histogram's legend), and the activity histogram with its brush. One row of filters above
// everything they scope (dataviz: filters above the charts, date range first).

import { CalendarRange, Check, ChevronDown, GitMerge, History, RotateCcw, Table2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Day, PullRequest } from '@shared/model';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { dayOfTime } from '@/data/asof';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { ActivityHistogram, type HistogramMarker } from './ActivityHistogram';
import { LegendKey } from './chart';
import { diffDays, fmtInt, md, mdw, rangeLabel, relDay, timeOfDay } from './dates';
import { GROUP_COLOR, GROUP_HINT, GROUP_LABEL, GROUPS, type ProjectGroup } from './events';
import { PRESETS, type Anchor, type Bounds, type Period, type PresetKey, type TimelineParams } from './params';

export interface PeriodBarProps {
  params: TimelineParams;
  bounds: Bounds;
  days: Day[];
  counts: Map<Day, Record<ProjectGroup, number>>;
  /** Events per group in the selected period (chip counts). */
  groupCounts: Record<ProjectGroup, number>;
  eventCount: number;
  commitCount: number;
  anchors: Anchor[];
  prs: PullRequest[];
  markers: HistogramMarker[];
  isDesktop: boolean;
}

export function PeriodBar({
  params, bounds, days, counts, groupCounts, eventCount, commitCount, anchors, prs, markers, isDesktop,
}: PeriodBarProps) {
  const { period, setPeriod } = params;
  const [table, setTable] = useState(false);
  const span = diffDays(period.from, period.to) + 1;

  return (
    <section aria-label="时段" className="min-w-0 rounded-xl border border-line bg-surface" data-testid="period-bar">
      <div className="flex min-w-0 flex-col gap-3 px-3 pt-3 md:px-4 md:pt-4">
        {/* Row 1: presets, since, custom */}
        <div className="flex min-w-0 flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
          <SegmentedControl<PresetKey | ''>
            aria-label="预设时段"
            value={period.preset && !period.since && !period.prs ? period.preset : ''}
            onChange={v => v && setPeriod({ preset: v })}
            options={PRESETS.map(p => ({ value: p.key, label: isDesktop ? p.label : p.short }))}
            className="w-full md:w-auto [&>button]:flex-1 md:[&>button]:flex-none"
          />
          <div className="flex min-w-0 gap-2">
            <SincePicker anchors={anchors} period={period} onPick={id => setPeriod({ since: id })} />
            <CustomPicker period={period} bounds={bounds} prs={prs} onDays={(f, t) => setPeriod({ from: f, to: t })} onPrs={(a, b) => setPeriod({ pra: a, prb: b })} />
          </div>
        </div>

        {/* Row 2: the selected range in words */}
        <div className="min-w-0 text-[13px] leading-relaxed text-ink-2" data-testid="period-label">
          <span className="font-semibold text-ink-1">{rangeLabel(period.from, period.to)}</span>
          <PeriodDetail period={period} />
          <span className="text-ink-3"> · </span>
          <span className="tabular">{span}</span> 天<span className="text-ink-3"> · </span>
          <span className="tabular font-medium text-ink-1">{fmtInt(eventCount)}</span> 个事件
          <span className="text-ink-3"> · </span>
          <span className="tabular">{fmtInt(commitCount)}</span> 个 casxi-build 提交
          {!period.isDefault && (
            <button
              type="button"
              onClick={() => setPeriod({ preset: '7d' })}
              className="ml-2 inline-flex items-center gap-1 rounded px-1 align-baseline text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 max-md:py-2"
            >
              <RotateCcw className="size-3 self-center" aria-hidden />
              重置为最近 7 天
            </button>
          )}
        </div>

        {/* Row 3: project groups — the histogram's legend and the project filter */}
        <GroupChips params={params} groupCounts={groupCounts} />
      </div>

      <div className="px-3 pt-1 md:px-4">
        <ActivityHistogram
          days={days}
          counts={counts}
          groups={params.groups}
          from={period.from}
          to={period.to}
          compact={!isDesktop}
          markers={markers}
          onSelect={(f, t) => setPeriod({ from: f, to: t })}
        />
      </div>
      <div className="flex min-w-0 items-start justify-between gap-3 px-3 pb-2.5 pt-1 md:px-4">
        <p className="min-w-0 text-[11px] leading-relaxed text-ink-3">
          每日事件数（casxi-build 提交、PR 合并与组件仓库事件），按项目堆叠。
          {isDesktop ? '拖动选择时段，拖动边缘调整，单击选择一天。' : '左右拖动选择时段，轻点选择一天。'}
          {markers.length > 0 && ' ◆ 标签与版本实例化。'}
        </p>
        <Button variant={table ? 'subtle' : 'ghost'} size="sm" aria-pressed={table} onClick={() => setTable(v => !v)} className="-mr-1.5 h-7 shrink-0 px-2 text-xs max-md:h-10" data-testid="daily-table-toggle">
          <Table2 />
          {table ? '收起表格' : '表格'}
        </Button>
      </div>
      {table && <DailyTable days={days} counts={counts} period={period} groups={params.groups} />}
    </section>
  );
}

/** Presets, "since" and a custom range without the histogram (the roadmap's change layer uses the
 *  same URL parameters as the timeline). */
export function PeriodControls({
  params, bounds, anchors, prs, isDesktop,
}: { params: TimelineParams; bounds: Bounds; anchors: Anchor[]; prs: PullRequest[]; isDesktop: boolean }) {
  const { period, setPeriod } = params;
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="period-controls">
      <SegmentedControl<PresetKey | ''>
        aria-label="预设时段"
        value={period.preset && !period.since && !period.prs ? period.preset : ''}
        onChange={v => v && setPeriod({ preset: v })}
        options={PRESETS.map(p => ({ value: p.key, label: isDesktop ? p.label : p.short }))}
        className="w-full [&>button]:flex-1"
      />
      <div className="flex min-w-0 gap-2 [&>button]:flex-1">
        <SincePicker anchors={anchors} period={period} onPick={id => setPeriod({ since: id })} />
        <CustomPicker period={period} bounds={bounds} prs={prs} onDays={(f, t) => setPeriod({ from: f, to: t })} onPrs={(a, b) => setPeriod({ pra: a, prb: b })} />
      </div>
      <div className="text-[12px] leading-relaxed text-ink-2">
        <span className="font-medium text-ink-1">{rangeLabel(period.from, period.to)}</span>
        <PeriodDetail period={period} />
        <span className="text-ink-3"> · </span>
        <span className="tabular">{diffDays(period.from, period.to) + 1}</span> 天
      </div>
    </div>
  );
}

function PeriodDetail({ period }: { period: Period }) {
  if (period.prs)
    return (
      <span className="text-ink-2">
        {' '}
        （casxi-build <span className="tabular">#{period.prs.a}</span> – <span className="tabular">#{period.prs.b}</span>，
        {md(period.from)} {timeOfDay(period.prs.first.mergedAt!)} – {md(period.to)} {timeOfDay(period.prs.last.mergedAt!)}）
      </span>
    );
  if (period.since) return <span className="text-ink-2">（自{period.since.label}以来）</span>;
  return null;
}

function GroupChips({ params, groupCounts }: { params: TimelineParams; groupCounts: Record<ProjectGroup, number> }) {
  const sel = params.groupsRaw;
  const all = sel.length === 0;
  const toggle = (g: ProjectGroup) => {
    let next: ProjectGroup[];
    if (all) next = [g];
    else if (sel.includes(g)) next = sel.filter(x => x !== g);
    else next = [...sel, g];
    if (next.length === GROUPS.length) next = [];
    params.update({ proj: next.length ? GROUPS.filter(x => next.includes(x)).join(',') : undefined });
  };
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5" role="group" aria-label="项目（图例与筛选）">
      <ChipButton pressed={all} onClick={() => params.update({ proj: undefined })} title="显示全部项目">
        全部
      </ChipButton>
      {GROUPS.map(g => {
        const on = all || sel.includes(g);
        return (
          <ChipButton key={g} pressed={!all && on} dim={!on} onClick={() => toggle(g)} title={GROUP_HINT[g]} testId={`group-${g}`}>
            <LegendKey color={GROUP_COLOR[g]} />
            <span>{GROUP_LABEL[g]}</span>
            <span className="tabular text-ink-3">{fmtInt(groupCounts[g])}</span>
          </ChipButton>
        );
      })}
    </div>
  );
}

export function ChipButton({
  pressed, dim, onClick, children, title, testId, className,
}: { pressed: boolean; dim?: boolean; onClick: () => void; children: ReactNode; title?: string; testId?: string; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      title={title}
      data-testid={testId}
      className={cn(
        'relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors max-md:h-10 max-md:px-3',
        // ≥44 px touch target on phones without a taller chip (the rows have a 6 px gap).
        "max-md:before:absolute max-md:before:inset-x-0 max-md:before:-inset-y-[3px] max-md:before:content-['']",
        pressed ? 'border-ink-1/50 bg-wash-strong text-ink-1' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
        dim && 'opacity-55',
        className,
      )}
    >
      {children}
    </button>
  );
}

// ------------------------------------------------------------------------------------------------

const ANCHOR_GROUP: Record<Anchor['group'], string> = {
  visit: '上次访问',
  checkpoint: '检查点',
  tag: '标签',
  version: '版本实例化',
};

/** Popover edge padding: on phones the bottom navigation is fixed over the page, so the popover
 *  keeps clear of it (and of the sticky top bar) and its list scrolls within what is left. */
const PHONE_COLLISION = { top: 64, bottom: 84, left: 12, right: 12 };

function SincePicker({ anchors, period, onPick }: { anchors: Anchor[]; period: Period; onPick: (id: string) => void }) {
  const desktop = useIsDesktop();
  const groups = (['visit', 'checkpoint', 'tag', 'version'] as const)
    .map(g => ({ g, items: anchors.filter(a => a.group === g).sort((a, b) => (a.day < b.day ? 1 : -1)) }))
    .filter(x => x.items.length);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={period.since ? 'subtle' : 'secondary'} size="sm" className={cn('max-md:h-10 max-md:flex-1', period.since && 'ring-1 ring-ink-1/40')} title="从某个标签、检查点、版本实例化或上次访问起，到今天" data-testid="since-trigger">
          <History />
          <span className="truncate">{period.since ? `自${period.since.label}` : '自某事件以来'}</span>
          <ChevronDown className="text-ink-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={desktop ? 12 : PHONE_COLLISION}
        className="flex w-80 flex-col p-1.5 max-h-[var(--radix-popover-content-available-height)]"
        data-testid="since-popover"
      >
        <div className="scrollbar-thin flex max-h-[60vh] min-h-0 flex-col overflow-y-auto">
          {groups.length === 0 && <div className="px-2 py-3 text-[13px] text-ink-3">没有可用的锚点</div>}
          {groups.map(({ g, items }) => (
            <div key={g} className="flex flex-col py-1">
              <div className="px-2 pb-1 pt-1 text-[11px] font-medium text-ink-3">{ANCHOR_GROUP[g]}</div>
              {items.map(a => {
                const on = period.since?.id === a.id;
                return (
                  <PopoverClose asChild key={a.id}>
                    <button
                      type="button"
                      onClick={() => onPick(a.id)}
                      className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-[13px] text-ink-1 hover:bg-wash max-md:min-h-11"
                      data-testid="since-item"
                    >
                      <Check className={cn('size-4 shrink-0', on ? 'text-ink-1' : 'opacity-0')} strokeWidth={3} />
                      <span className="min-w-0 flex-1 truncate">{a.label}</span>
                      <span className="tabular shrink-0 text-xs text-ink-3">{relDay(a.day)}</span>
                    </button>
                  </PopoverClose>
                );
              })}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function CustomPicker({
  period, bounds, prs, onDays, onPrs,
}: {
  period: Period;
  bounds: Bounds;
  prs: PullRequest[];
  onDays: (from: Day, to: Day) => void;
  onPrs: (a: number, b: number) => void;
}) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  const maxPr = prs.length ? prs[prs.length - 1].number : 1;
  const [pa, setPa] = useState(String(period.prs?.a ?? Math.max(1, maxPr - 20)));
  const [pb, setPb] = useState(String(period.prs?.b ?? maxPr));
  useEffect(() => {
    if (!open) return;
    setFrom(period.from);
    setTo(period.to);
    if (period.prs) {
      setPa(String(period.prs.a));
      setPb(String(period.prs.b));
    }
    // Only when it opens: new data gives another `period`, and what the reader has typed stays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const custom = !period.preset && !period.since;
  const prA = useMemo(() => prs.find(p => p.number >= Number(pa)), [prs, pa]);
  const prB = useMemo(() => [...prs].reverse().find(p => p.number <= Number(pb)), [prs, pb]);
  const daysOk = !!from && !!to;
  const prsOk = Number(pa) > 0 && Number(pb) > 0 && !!prA && !!prB;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant={custom ? 'subtle' : 'secondary'} size="sm" className={cn('max-md:h-10 max-md:flex-1', custom && 'ring-1 ring-ink-1/40')} data-testid="custom-trigger">
          <CalendarRange />
          自定义
          <ChevronDown className="text-ink-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={desktop ? 12 : PHONE_COLLISION}
        className="w-[22rem] overflow-y-auto max-h-[var(--radix-popover-content-available-height)]"
      >
        <form
          className="flex flex-col gap-2"
          onSubmit={e => {
            e.preventDefault();
            if (daysOk) {
              onDays(from, to);
              setOpen(false);
            }
          }}
        >
          <div className="text-[13px] font-medium text-ink-1">日期范围</div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Input type="date" aria-label="开始日期" min={bounds.min} max={bounds.max} value={from} onChange={e => setFrom(e.target.value)} data-testid="custom-from" />
            <span className="text-ink-3">–</span>
            <Input type="date" aria-label="结束日期" min={bounds.min} max={bounds.max} value={to} onChange={e => setTo(e.target.value)} data-testid="custom-to" />
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary" disabled={!daysOk} data-testid="custom-apply">
              应用日期
            </Button>
          </div>
        </form>
        <div className="my-3 h-px bg-line" />
        <form
          className="flex flex-col gap-2"
          onSubmit={e => {
            e.preventDefault();
            if (prsOk) {
              onPrs(Number(pa), Number(pb));
              setOpen(false);
            }
          }}
        >
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink-1">
            <GitMerge className="size-4 text-ink-3" />
            casxi-build PR 范围
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Input type="number" inputMode="numeric" aria-label="起始 PR 编号" min={1} max={maxPr} value={pa} onChange={e => setPa(e.target.value)} data-testid="pr-from" />
            <span className="text-ink-3">–</span>
            <Input type="number" inputMode="numeric" aria-label="结束 PR 编号" min={1} max={maxPr} value={pb} onChange={e => setPb(e.target.value)} data-testid="pr-to" />
          </div>
          <div className="text-xs leading-relaxed text-ink-3">
            {prA && prB ? (
              <>
                从 #{prA.number}（{mdw(dayOfTime(prA.mergedAt!))} {timeOfDay(prA.mergedAt!)}）合并起，到 #{prB.number}（{timeOfDay(prB.mergedAt!)}）合并为止的全部事件。
              </>
            ) : (
              <>编号 1 – {maxPr}</>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" size="sm" variant="primary" disabled={!prsOk} data-testid="pr-apply">
              应用 PR 范围
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function DailyTable({ days, counts, period, groups }: { days: Day[]; counts: Map<Day, Record<ProjectGroup, number>>; period: Period; groups: Set<ProjectGroup> }) {
  const cols = GROUPS.filter(g => groups.has(g));
  const rows = days.filter(d => d >= period.from && d <= period.to).reverse();
  return (
    <div className="border-t border-line">
      <div className="scrollbar-thin max-h-72 overflow-auto">
        <table className="w-full min-w-[28rem] text-[12px]">
          <caption className="sr-only">每日事件数（所选时段）</caption>
          <thead className="sticky top-0 bg-wash text-ink-2">
            <tr>
              <th className="px-3 py-1.5 text-left font-medium md:px-4">日期</th>
              {cols.map(g => (
                <th key={g} className="px-2 py-1.5 text-right font-medium">
                  {GROUP_LABEL[g]}
                </th>
              ))}
              <th className="px-3 py-1.5 text-right font-medium md:px-4">合计</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {rows.map(d => {
              const r = counts.get(d)!;
              const sum = cols.reduce((s, g) => s + r[g], 0);
              return (
                <tr key={d} className="border-t border-line">
                  <td className="whitespace-nowrap px-3 py-1 text-ink-1 md:px-4">{mdw(d)}</td>
                  {cols.map(g => (
                    <td key={g} className={cn('px-2 py-1 text-right', r[g] ? 'text-ink-1' : 'text-ink-3')}>
                      {r[g]}
                    </td>
                  ))}
                  <td className="px-3 py-1 text-right font-medium text-ink-1 md:px-4">{sum}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
