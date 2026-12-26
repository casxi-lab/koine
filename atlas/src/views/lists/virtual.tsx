// Virtualized lists of the list pages. The page (window) scrolls, so long lists stay one natural
// scroll on desktop and phone; only the rows near the viewport are in the DOM.
//
// - VirtualTable: grid-aligned columns, a sticky header under the top bar (sortable headers with
//   aria-sort), an optional sticky first column, horizontal scroll inside its own box (header
//   follows), collapsible group rows, ↑/↓ keyboard movement between rows, row click → entity.
// - VirtualList: variable-height rows (phone cards, grouped lists), measured as they render.
//
// Both keep their scroll position across list → entity → back (scroll.ts).

import { defaultRangeExtractor, useWindowVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { EmptyState } from '@/components/ui/empty-state';
import { cn } from '@/lib/cn';
import { useSavedScroll, useScrollMemory } from './scroll';

/** Distance of an element from the top of the document (kept current while the page changes). */
export function useScrollMargin(ref: React.RefObject<HTMLElement | null>): number {
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const m = Math.round(el.getBoundingClientRect().top + window.scrollY);
      setMargin(prev => (prev === m ? prev : m));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    const main = document.getElementById('main');
    if (main) ro.observe(main);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref]);
  return margin;
}

export interface Column<T> {
  id: string;
  header: ReactNode;
  /** Accessible / tooltip text of the header (when `header` is an icon or abbreviation). */
  title?: string;
  /** CSS grid track: "120px" or "minmax(180px,1fr)". */
  width: string;
  /** Minimum width in px (the table's min-width is their sum). */
  min: number;
  align?: 'left' | 'right' | 'center';
  sortKey?: string;
  /** Sort descending first (dates, counts). */
  sortDescFirst?: boolean;
  cell: (row: T) => ReactNode;
  /** Pin the column at the left edge while the table scrolls sideways (first column only). */
  sticky?: boolean;
  className?: string;
}

export type ListItem<T> =
  | { type: 'row'; key: string; row: T }
  | { type: 'group'; key: string; header: ReactNode; count?: ReactNode; aside?: ReactNode; collapsed?: boolean; onToggle?: () => void };

const alignCls = (a?: Column<unknown>['align']) => (a === 'right' ? 'justify-end text-right' : a === 'center' ? 'justify-center text-center' : '');

function isInteractive(target: EventTarget | null, row: HTMLElement) {
  for (let el = target as HTMLElement | null; el && el !== row; el = el.parentElement) {
    if (/^(A|BUTTON|INPUT|SELECT|TEXTAREA|LABEL)$/.test(el.tagName) || el.getAttribute('role') === 'button') return true;
  }
  return false;
}

export interface VirtualTableProps<T> {
  columns: Column<T>[];
  items: ListItem<T>[];
  ariaLabel: string;
  rowHeight?: number;
  groupHeight?: number;
  sort?: { key: string; desc: boolean };
  onSort?: (col: Column<T>) => void;
  /** In-site link of a row (row click and Enter navigate here). */
  rowHref?: (row: T) => string | undefined;
  /** Replace navigation on row click (e.g. open a sheet). */
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  selectedKey?: string;
  empty?: ReactNode;
  testId?: string;
  overscan?: number;
}

export function VirtualTable<T>({
  columns, items, ariaLabel, rowHeight = 44, groupHeight = 40, sort, onSort, rowHref, onRowClick, rowClassName, selectedKey, empty,
  testId, overscan = 10,
}: VirtualTableProps<T>) {
  const navigate = useNavigate();
  const bodyRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const margin = useScrollMargin(innerRef);
  const listId = testId ?? ariaLabel;
  const restore = useSavedScroll(listId);
  const v = useWindowVirtualizer({
    count: items.length,
    estimateSize: i => (items[i]?.type === 'group' ? groupHeight : rowHeight),
    overscan,
    scrollMargin: margin,
    getItemKey: i => items[i]?.key ?? i,
    initialOffset: restore?.y,
    initialMeasurementsCache: restore?.items,
  });
  useScrollMemory(v, listId, restore);
  const template = columns.map(c => c.width).join(' ');
  const minWidth = columns.reduce((s, c) => s + c.min, 0);

  const onScroll = useCallback(() => {
    if (headRef.current && bodyRef.current) headRef.current.scrollLeft = bodyRef.current.scrollLeft;
  }, []);

  const focusRow = useCallback(
    (index: number) => {
      v.scrollToIndex(index, { align: 'auto' });
      requestAnimationFrame(() => {
        const row = innerRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`);
        const mark = row?.querySelector<HTMLElement>('[data-row-link]');
        const el = mark?.closest<HTMLElement>('a,button') ?? mark ?? row?.querySelector<HTMLElement>('a');
        el?.focus({ preventScroll: true });
      });
    },
    [v],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const rowEl = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
    if (!rowEl) return;
    const cur = Number(rowEl.dataset.index);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    for (let i = cur + step; i >= 0 && i < items.length; i += step) {
      if (items[i].type === 'row') {
        e.preventDefault();
        focusRow(i);
        return;
      }
    }
  };

  if (items.length === 0) return <>{empty ?? <EmptyState title="没有符合条件的条目" />}</>;

  const rows = v.getVirtualItems();
  return (
    <div role="table" aria-label={ariaLabel} aria-rowcount={items.length + 1} className="min-w-0" data-testid={testId}>
      <div
        ref={headRef}
        className="sticky top-[var(--nav-h)] z-10 overflow-hidden rounded-t-xl border border-line bg-surface"
        role="rowgroup"
      >
        <div role="row" className="grid h-9 items-stretch text-[12px] text-ink-3" style={{ gridTemplateColumns: template, minWidth }}>
          {columns.map(c => {
            const sorted = sort && c.sortKey && sort.key === c.sortKey;
            const ariaSort = sorted ? (sort!.desc ? 'descending' : 'ascending') : c.sortKey ? 'none' : undefined;
            const content = (
              <>
                <span className="truncate">{c.header}</span>
                {sorted && (sort!.desc ? <ArrowDown className="size-3 shrink-0 text-ink-1" /> : <ArrowUp className="size-3 shrink-0 text-ink-1" />)}
              </>
            );
            return (
              <div
                key={c.id}
                role="columnheader"
                aria-sort={ariaSort}
                title={c.title}
                className={cn(
                  'flex min-w-0 items-center border-b border-line px-2.5 font-medium first:pl-4 last:pr-4',
                  c.sticky && 'sticky left-0 z-[1] bg-surface',
                  alignCls(c.align),
                )}
              >
                {c.sortKey && onSort ? (
                  <button
                    type="button"
                    onClick={() => onSort(c)}
                    className={cn(
                      '-mx-1 inline-flex h-7 min-w-0 items-center gap-1 rounded px-1 hover:bg-wash hover:text-ink-1',
                      sorted && 'text-ink-1',
                      c.align === 'right' && 'flex-row-reverse',
                    )}
                    aria-label={`按${c.title ?? (typeof c.header === 'string' ? c.header : c.id)}排序`}
                  >
                    {content}
                  </button>
                ) : (
                  content
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div
        ref={bodyRef}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        className="scrollbar-thin overflow-x-auto overflow-y-hidden rounded-b-xl border border-t-0 border-line bg-surface"
        role="rowgroup"
      >
        <div ref={innerRef} className="relative" style={{ height: v.getTotalSize(), minWidth }}>
          {rows.map(r => {
            const it = items[r.index];
            const top = r.start - margin;
            if (it.type === 'group') {
              return (
                <div
                  key={r.key}
                  data-index={r.index}
                  role="row"
                  className="absolute left-0 w-full"
                  style={{ transform: `translateY(${top}px)`, height: groupHeight }}
                >
                  <GroupRow item={it} height={groupHeight} />
                </div>
              );
            }
            const href = rowHref?.(it.row);
            const clickable = !!href || !!onRowClick;
            return (
              <div
                key={r.key}
                data-index={r.index}
                role="row"
                aria-selected={selectedKey !== undefined ? selectedKey === it.key : undefined}
                className={cn(
                  'group/row absolute left-0 grid w-full items-center border-b border-line text-[13px] transition-colors',
                  clickable && 'cursor-pointer',
                  selectedKey === it.key ? 'bg-wash-strong' : 'bg-surface hover:bg-wash',
                  rowClassName?.(it.row),
                )}
                style={{ transform: `translateY(${top}px)`, height: rowHeight, gridTemplateColumns: template }}
                onClick={(e: MouseEvent<HTMLDivElement>) => {
                  if (isInteractive(e.target, e.currentTarget)) return;
                  if (onRowClick) onRowClick(it.row);
                  else if (href) {
                    if (e.metaKey || e.ctrlKey) window.open(href, '_blank', 'noopener');
                    else navigate(href);
                  }
                }}
              >
                {columns.map(c => (
                  <div
                    key={c.id}
                    role="cell"
                    className={cn(
                      'flex h-full min-w-0 items-center px-2.5 first:pl-4 last:pr-4',
                      // The sticky cell paints its own background (the scrolled columns pass under it),
                      // so it fades with the row's transition-colors, never ahead of the other cells.
                      c.sticky && 'sticky left-0 z-[1] transition-colors',
                      c.sticky && (selectedKey === it.key ? 'bg-wash-strong' : 'bg-surface group-hover/row:bg-wash'),
                      alignCls(c.align),
                      c.className,
                    )}
                  >
                    {c.cell(it.row)}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GroupRow({ item, height }: { item: Extract<ListItem<unknown>, { type: 'group' }>; height: number }) {
  const inner = (
    <>
      {item.onToggle && (
        <ChevronRight className={cn('size-4 shrink-0 text-ink-3 transition-transform duration-150', !item.collapsed && 'rotate-90')} />
      )}
      <span className="flex min-w-0 items-center gap-2">{item.header}</span>
      {item.count !== undefined && <span className="tabular shrink-0 text-xs text-ink-3">{item.count}</span>}
      {item.aside && <span className="ml-auto flex min-w-0 shrink items-center gap-2 pl-3">{item.aside}</span>}
    </>
  );
  const cls = 'sticky left-0 flex w-full min-w-0 items-center gap-2 border-b border-line bg-wash px-4 text-left text-[13px] font-medium text-ink-1';
  if (!item.onToggle) {
    return (
      <div role="cell" className={cls} style={{ height }}>
        {inner}
      </div>
    );
  }
  return (
    <div role="cell" className="h-full">
      <div className={cn(cls, 'hover:bg-wash-strong')} style={{ height }} onClick={e => isInteractive(e.target, e.currentTarget) || item.onToggle?.()}>
        <button
          type="button"
          onClick={item.onToggle}
          aria-expanded={!item.collapsed}
          className="-ml-1 inline-flex size-7 shrink-0 items-center justify-center rounded hover:bg-wash"
          aria-label={item.collapsed ? '展开分组' : '折叠分组'}
        >
          <ChevronRight className={cn('size-4 text-ink-3 transition-transform duration-150', !item.collapsed && 'rotate-90')} />
        </button>
        <span className="flex min-w-0 items-center gap-2">{item.header}</span>
        {item.count !== undefined && <span className="tabular shrink-0 text-xs text-ink-3">{item.count}</span>}
        {item.aside && <span className="ml-auto flex min-w-0 shrink items-center gap-2 pl-3">{item.aside}</span>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

export interface VirtualListProps<T> {
  items: ListItem<T>[];
  renderRow: (row: T, index: number) => ReactNode;
  estimate?: (item: ListItem<T>) => number;
  /** Render group rows yourself (default: a sticky-looking band with chevron). */
  renderGroup?: (item: Extract<ListItem<T>, { type: 'group' }>) => ReactNode;
  className?: string;
  gap?: number;
  empty?: ReactNode;
  testId?: string;
  ariaLabel?: string;
  overscan?: number;
  /** Draw every group wherever the reader is: a screen reader finds the headings of a page only in the document. */
  keepGroups?: boolean;
}

export function VirtualList<T>({
  items, renderRow, estimate, renderGroup, className, gap = 0, empty, testId, ariaLabel, overscan = 6, keepGroups,
}: VirtualListProps<T>) {
  const innerRef = useRef<HTMLDivElement>(null);
  const margin = useScrollMargin(innerRef);
  const listId = testId ?? ariaLabel ?? 'list';
  const restore = useSavedScroll(listId);
  const v = useWindowVirtualizer({
    count: items.length,
    estimateSize: i => (estimate ? estimate(items[i]) : items[i]?.type === 'group' ? 44 : 96),
    overscan,
    rangeExtractor: keepGroups
      ? range => [...new Set([...items.flatMap((it, i) => (it.type === 'group' ? i : [])), ...defaultRangeExtractor(range)])].sort((a, b) => a - b)
      : defaultRangeExtractor,
    gap,
    scrollMargin: margin,
    getItemKey: i => items[i]?.key ?? i,
    initialOffset: restore?.y,
    initialMeasurementsCache: restore?.items,
  });
  useScrollMemory(v, listId, restore);
  if (items.length === 0) return <>{empty ?? <EmptyState title="没有符合条件的条目" />}</>;
  return (
    <div ref={innerRef} className={cn('relative min-w-0', className)} style={{ height: v.getTotalSize() }} data-testid={testId} role="list" aria-label={ariaLabel}>
      {v.getVirtualItems().map(r => {
        const it = items[r.index];
        return (
          <div
            key={r.key}
            data-index={r.index}
            ref={v.measureElement}
            role="listitem"
            className="absolute left-0 top-0 w-full"
            style={{ transform: `translateY(${r.start - margin}px)` }}
          >
            {it.type === 'group' ? (renderGroup ? renderGroup(it) : <ListGroupHeader item={it} />) : renderRow(it.row, r.index)}
          </div>
        );
      })}
    </div>
  );
}

export function ListGroupHeader({ item }: { item: Extract<ListItem<unknown>, { type: 'group' }> }) {
  const body = (
    <>
      {item.onToggle && <ChevronRight className={cn('size-4 shrink-0 text-ink-3 transition-transform duration-150', !item.collapsed && 'rotate-90')} />}
      <span className="flex min-w-0 items-center gap-2">{item.header}</span>
      {item.count !== undefined && <span className="tabular shrink-0 text-xs text-ink-3">{item.count}</span>}
      {item.aside && <span className="ml-auto flex min-w-0 shrink items-center gap-2 pl-2">{item.aside}</span>}
    </>
  );
  const cls = 'flex min-h-11 w-full min-w-0 items-center gap-2 px-1 pt-3 pb-1.5 text-left text-[13px] font-semibold text-ink-1';
  if (!item.onToggle) return <div className={cls}>{body}</div>;
  return (
    <button type="button" onClick={item.onToggle} aria-expanded={!item.collapsed} className={cls}>
      {body}
    </button>
  );
}
