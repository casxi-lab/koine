// Event feed of the selected period: grouped by day (default), project or kind; filters by kind,
// text and the summary metric; virtualized against the window scroll, with a sticky header for
// the group at the top of the viewport. Browser back to the feed restores its scroll position
// (feedScroll.ts).

import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { Check, ListFilter, Search, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { PROJECTS } from '@shared/config';
import type { Day } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { fmtInt, mdw, relDay } from './dates';
import { EventRow } from './EventRow';
import { CATEGORY_LABEL, KIND_META, KIND_ORDER, METRICS, type FeedEvent, type FeedKind, type KindCategory } from './events';
import { feedScrollKey, measurementsOf, readFeedScroll, sizesOf, writeFeedScroll } from './feedScroll';
import type { GroupBy, TimelineParams } from './params';

type Row =
  | { type: 'header'; key: string; label: React.ReactNode; count: number; sub?: string }
  | { type: 'event'; key: string; e: FeedEvent };

/** The projects' order (shared/config.ts PROJECTS, configured from the bundle). */
const projectOrder = (p: string) => {
  const i = PROJECTS.findIndex(s => s.id === p);
  return i < 0 ? 99 : i;
};

function groupRows(events: FeedEvent[], by: GroupBy): Row[] {
  const sorted = [...events].sort((a, b) => b.ms - a.ms || a.id.localeCompare(b.id));
  const groups = new Map<string, FeedEvent[]>();
  const keyOf = (e: FeedEvent) => (by === 'day' ? e.day : by === 'project' ? e.project ?? '—' : e.kind);
  for (const e of sorted) {
    const k = keyOf(e);
    const a = groups.get(k);
    if (a) a.push(e);
    else groups.set(k, [e]);
  }
  let keys = [...groups.keys()];
  if (by === 'project') keys.sort((a, b) => projectOrder(a) - projectOrder(b));
  if (by === 'kind') keys.sort((a, b) => KIND_ORDER.indexOf(a as FeedKind) - KIND_ORDER.indexOf(b as FeedKind));
  const rows: Row[] = [];
  for (const k of keys) {
    const items = groups.get(k)!;
    let label: React.ReactNode;
    let sub: string | undefined;
    if (by === 'day') {
      label = <span className="tabular">{mdw(k as Day)}</span>;
      const rel = relDay(k as Day);
      sub = /[今昨天前]/.test(rel) && !/月/.test(rel) ? rel : undefined;
    } else if (by === 'project') {
      label = k === '—' ? '未归属项目' : <ProjectBadge project={k} />;
    } else {
      const m = KIND_META[k as FeedKind];
      const Icon = m.icon;
      label = (
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-4 text-ink-3" aria-hidden />
          {m.label}
        </span>
      );
    }
    rows.push({ type: 'header', key: `h:${k}`, label, count: items.length, sub });
    for (const e of items) rows.push({ type: 'event', key: e.id, e });
  }
  return rows;
}

export interface EventFeedProps {
  /** Events in the period and the selected project groups. */
  events: FeedEvent[];
  /** Those of the live channel in the same: listed with the others and counted apart. */
  live?: FeedEvent[];
  params: TimelineParams;
  desktop: boolean;
  /** Called with the latest day before the period that has events (empty state jump). */
  latestBefore?: Day;
  onJump?: (day: Day) => void;
  /** Open an entity's history (EntityTimeline in a sheet). */
  onHistory?: (id: string) => void;
}

export function EventFeed({ events: bundled, live, params, desktop, latestBefore, onJump, onHistory }: EventFeedProps) {
  const events = useMemo(() => (live?.length ? [...bundled, ...live] : bundled), [bundled, live]);
  const { kinds, metric, groupBy, update } = params;
  const [q, setQ] = useState(params.q);
  useEffect(() => setQ(params.q), [params.q]);
  useEffect(() => {
    if (q === params.q) return;
    const t = setTimeout(() => update({ q: q.trim() || undefined }), 220);
    return () => clearTimeout(t);
  }, [q, params.q, update]);

  const kindCounts = useMemo(() => {
    const c = new Map<FeedKind, number>();
    for (const e of events) c.set(e.kind, (c.get(e.kind) ?? 0) + 1);
    return c;
  }, [events]);

  const shown = useMemo(() => {
    const needle = params.q.trim().toLowerCase();
    const terms = needle ? needle.split(/\s+/) : [];
    // A metric is a number of the bundle's: under it stand the events it counts.
    const m = metric ? METRICS[metric] : undefined;
    return events.filter(e => (!kinds || kinds.has(e.kind)) && (!m || (!e.live && m.test(e))) && terms.every(t => e.hay.includes(t)));
  }, [events, kinds, metric, params.q]);

  const rows = useMemo(() => groupRows(shown, groupBy), [shown, groupBy]);
  const filtered = !!kinds || !!metric || !!params.q;
  const recent = shown.reduce((n, e) => (e.live ? n + 1 : n), 0);

  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="event-feed">
      {/* toolbar */}
      <div className="flex min-w-0 flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <SegmentedControl<GroupBy>
          aria-label="分组"
          value={groupBy}
          onChange={v => update({ g: v === 'day' ? undefined : v })}
          options={[
            { value: 'day', label: '按日期' },
            { value: 'project', label: '按项目' },
            { value: 'kind', label: '按类型' },
          ]}
          className="w-full md:w-auto [&>button]:flex-1 md:[&>button]:flex-none"
        />
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <KindFilter kinds={kinds} counts={kindCounts} onChange={k => update({ kinds: k ? KIND_ORDER.filter(x => k.has(x)).join(',') : undefined })} />
          <label className="relative flex min-w-0 flex-1 items-center md:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 size-4 text-ink-3" aria-hidden />
            <Input
              type="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="筛选：编号、标题、PR…"
              aria-label="筛选事件文字"
              className="pl-8"
              data-testid="feed-search"
            />
          </label>
        </div>
        <div className="tabular shrink-0 text-xs text-ink-3 md:ml-auto" data-testid="feed-count">
          {filtered ? `${fmtInt(shown.length - recent)} / ${fmtInt(bundled.length)} 个事件` : `${fmtInt(bundled.length)} 个事件`}
          {recent > 0 && `，另有实时的 ${fmtInt(recent)} 条`}
        </div>
      </div>
      {(metric || kinds || params.q) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
          <span className="text-ink-3">筛选：</span>
          {metric && <FilterPill label={METRICS[metric].long} onClear={() => update({ m: undefined })} />}
          {kinds && <FilterPill label={`${kinds.size} 类事件`} onClear={() => update({ kinds: undefined })} />}
          {params.q && <FilterPill label={`“${params.q}”`} onClear={() => update({ q: undefined })} />}
          <button type="button" className="ml-1 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1" onClick={() => update({ m: undefined, kinds: undefined, q: undefined })}>
            全部清除
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <EmptyState
          title="这个时段没有事件"
          action={
            latestBefore && onJump ? (
              <Button variant="secondary" size="sm" onClick={() => onJump(latestBefore)}>
                查看最近有事件的一天（{mdw(latestBefore)}）
              </Button>
            ) : undefined
          }
        >
          换一个时段，或在上方直方图上拖动选择。
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState
          title="没有符合筛选条件的事件"
          action={
            <Button variant="secondary" size="sm" onClick={() => update({ m: undefined, kinds: undefined, q: undefined })}>
              清除筛选
            </Button>
          }
        />
      ) : (
        <VirtualRows rows={rows} desktop={desktop} withDate={groupBy !== 'day'} onHistory={onHistory} />
      )}
    </div>
  );
}

function FilterPill({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="inline-flex h-7 max-w-full items-center gap-1 rounded-full border border-ink-1/40 bg-wash-strong pl-2.5 pr-1 font-medium text-ink-1 max-md:h-9">
      <span className="truncate">{label}</span>
      <button type="button" onClick={onClear} aria-label={`清除筛选 ${label}`} className="inline-flex size-5 items-center justify-center rounded-full text-ink-2 hover:bg-wash hover:text-ink-1 max-md:size-7">
        <X className="size-3.5" />
      </button>
    </span>
  );
}

function KindFilter({ kinds, counts, onChange }: { kinds?: Set<FeedKind>; counts: Map<FeedKind, number>; onChange: (k?: Set<FeedKind>) => void }) {
  const cats = (Object.keys(CATEGORY_LABEL) as KindCategory[]).map(c => ({ c, items: KIND_ORDER.filter(k => KIND_META[k].category === c) }));
  const isOn = (k: FeedKind) => !kinds || kinds.has(k);
  const set = (next: Set<FeedKind>) => onChange(next.size === KIND_ORDER.length || next.size === 0 ? undefined : next);
  const toggle = (k: FeedKind) => {
    const next = new Set(kinds ?? KIND_ORDER);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    set(next);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={kinds ? 'subtle' : 'secondary'} className={cn('max-md:h-11', kinds && 'ring-1 ring-ink-1/40')} data-testid="kind-filter">
          <ListFilter />
          类型
          {kinds && <span className="tabular text-ink-2">{kinds.size}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-1.5">
        <div className="scrollbar-thin flex max-h-[min(70vh,34rem)] flex-col overflow-y-auto">
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-[13px] font-medium text-ink-1 hover:bg-wash max-md:min-h-11"
          >
            <Check className={cn('size-4', kinds ? 'opacity-0' : '')} strokeWidth={3} />
            全部类型
          </button>
          {cats.map(({ c, items }) => (
            <div key={c} className="flex flex-col border-t border-line pt-1 mt-1">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-[11px] font-medium text-ink-3">{CATEGORY_LABEL[c]}</span>
                <button type="button" className="rounded px-1.5 py-0.5 text-[11px] text-ink-2 hover:bg-wash hover:text-ink-1" onClick={() => set(new Set(items))}>
                  只看此类
                </button>
              </div>
              {items.map(k => {
                const m = KIND_META[k];
                const Icon = m.icon;
                const on = isOn(k);
                return (
                  <button
                    key={k}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={on}
                    onClick={() => toggle(k)}
                    className="flex min-h-9 items-center gap-2 rounded-md px-2 text-left text-[13px] text-ink-1 hover:bg-wash max-md:min-h-11"
                    data-testid={`kind-${k}`}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded border',
                        on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line-strong bg-surface',
                      )}
                    >
                      {on && <Check className="size-3" strokeWidth={3.5} />}
                    </span>
                    <Icon className="size-3.5 shrink-0 text-ink-3" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{m.label}</span>
                    <span className="tabular text-xs text-ink-3">{counts.get(k) ?? 0}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ------------------------------------------------------------------------------------------------

const NAV_PX = 56;

function VirtualRows({
  rows, desktop, withDate, onHistory,
}: { rows: Row[]; desktop: boolean; withDate: boolean; onHistory?: (id: string) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  // Back / forward / reload: mount at the offset and with the row sizes this history entry had.
  const location = useLocation();
  const navType = useNavigationType();
  const storeKey = feedScrollKey(location);
  const keyRef = useRef(storeKey);
  keyRef.current = storeKey;
  const [restore] = useState(() => (navType === 'POP' ? readFeedScroll(storeKey) : undefined));
  const initialCache = useMemo(() => (restore ? measurementsOf(restore.sizes) : undefined), [restore]);

  // The list's distance from the top of the document (content above it can change height).
  useLayoutEffect(() => {
    const measure = () => {
      const el = listRef.current;
      if (!el) return;
      const top = Math.round(el.getBoundingClientRect().top + window.scrollY);
      setOffset(prev => (Math.abs(prev - top) > 1 ? top : prev));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);

  const headerOf = useMemo(() => {
    const out: number[] = [];
    let h = 0;
    rows.forEach((r, i) => {
      if (r.type === 'header') h = i;
      out.push(h);
    });
    return out;
  }, [rows]);

  const v = useWindowVirtualizer({
    count: rows.length,
    estimateSize: i => (rows[i].type === 'header' ? (desktop ? 40 : 44) : desktop ? 44 : 108),
    overscan: 10,
    scrollMargin: offset,
    getItemKey: i => rows[i].key,
    ...(restore ? { initialOffset: restore.y, initialMeasurementsCache: initialCache } : {}),
  });

  // Remember where the feed was left (layout cleanup: before the next page resets the scroll).
  const vRef = useRef(v);
  vRef.current = v;
  useLayoutEffect(() => {
    const save = () => writeFeedScroll(keyRef.current, { y: window.scrollY, sizes: sizesOf(vRef.current.takeSnapshot()) });
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, []);
  // The restore target once the list is laid out (the router may have scrolled in between).
  useLayoutEffect(() => {
    if (!restore || offset === 0) return;
    if (Math.abs(window.scrollY - restore.y) > 1) window.scrollTo(0, restore.y);
    // Only for the first layout with the list's real position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset > 0]);

  const items = v.getVirtualItems();
  const scrollY = v.scrollOffset ?? 0;
  // Sticky header: the group of the first row under the top bar, once its own header has scrolled away.
  const firstVisible = items.find(it => it.end - offset > scrollY + NAV_PX - offset);
  const stickyIdx = firstVisible ? headerOf[firstVisible.index] : -1;
  const stickyStart = stickyIdx >= 0 ? v.measurementsCache[stickyIdx]?.start : undefined;
  const showSticky = stickyIdx >= 0 && stickyStart !== undefined && scrollY + NAV_PX > stickyStart + 4;
  const sticky = showSticky ? rows[stickyIdx] : undefined;

  return (
    <div className={cn('relative min-w-0', desktop && 'overflow-clip rounded-xl border border-line bg-surface')}>
      <div className="sticky top-[calc(var(--nav-h)+env(safe-area-inset-top))] z-10 h-0">
        {sticky && sticky.type === 'header' && (
          <div className={cn('absolute inset-x-0 top-0', !desktop && '-mx-0')}>
            <GroupHeader row={sticky} desktop={desktop} floating />
          </div>
        )}
      </div>
      <div ref={listRef} style={{ height: v.getTotalSize(), position: 'relative' }} data-testid="feed-list">
        {items.map(it => {
          const r = rows[it.index];
          return (
            <div
              key={it.key}
              data-index={it.index}
              ref={v.measureElement}
              className="absolute inset-x-0 top-0"
              style={{ transform: `translateY(${it.start - v.options.scrollMargin}px)` }}
            >
              {r.type === 'header' ? (
                <GroupHeader row={r} desktop={desktop} first={it.index === 0} />
              ) : desktop ? (
                <EventRow e={r.e} withDate={withDate} desktop onHistory={onHistory} />
              ) : (
                <div className="pb-2">
                  <EventRow e={r.e} withDate={withDate} desktop={false} onHistory={onHistory} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GroupHeader({ row, desktop, first, floating }: { row: Extract<Row, { type: 'header' }>; desktop: boolean; first?: boolean; floating?: boolean }) {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-2 text-[13px] font-semibold text-ink-1',
        desktop ? 'h-10 border-b border-line bg-wash px-4' : 'h-11 px-1',
        !desktop && !first && !floating && 'pt-2',
        floating && (desktop ? 'shadow-[0_1px_0_var(--line)] backdrop-blur-md bg-wash/95' : 'bg-plane/95 px-1 backdrop-blur-md shadow-[0_1px_0_var(--line)]'),
      )}
      data-testid={floating ? 'feed-sticky-header' : 'feed-group-header'}
    >
      <span className="min-w-0 truncate">{row.label}</span>
      {row.sub && <span className="text-xs font-normal text-ink-2">{row.sub}</span>}
      <span className="tabular ml-auto text-xs font-normal text-ink-3">{fmtInt(row.count)}</span>
    </div>
  );
}
