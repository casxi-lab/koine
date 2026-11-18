// A list that renders plainly when short and virtualizes inside its own scroll box when long
// (anchors, find-in-page and screenshots keep working for the common case).

import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function VirtualRows<T>({
  items, render, getKey, estimate = 64, threshold = 40, maxHeight = '34rem', className, label,
}: {
  items: T[];
  render: (item: T, index: number) => ReactNode;
  getKey: (item: T) => string;
  estimate?: number;
  threshold?: number;
  maxHeight?: string;
  className?: string;
  label?: string;
}) {
  if (items.length <= threshold) {
    return (
      <ul className={className} aria-label={label}>
        {items.map((it, i) => (
          <li key={getKey(it)}>{render(it, i)}</li>
        ))}
      </ul>
    );
  }
  return <Virtual items={items} render={render} getKey={getKey} estimate={estimate} maxHeight={maxHeight} className={className} label={label} />;
}

function Virtual<T>({
  items, render, getKey, estimate, maxHeight, className, label,
}: { items: T[]; render: (item: T, index: number) => ReactNode; getKey: (item: T) => string; estimate: number; maxHeight: string; className?: string; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({
    count: items.length,
    getScrollElement: () => box.current,
    estimateSize: () => estimate,
    overscan: 8,
    getItemKey: i => getKey(items[i]),
  });
  return (
    <div
      ref={box}
      className="scrollbar-thin relative overflow-y-auto overscroll-contain"
      style={{ maxHeight }}
      tabIndex={0}
      role="region"
      aria-label={label ? `${label}（可滚动，共 ${items.length} 项）` : `可滚动列表，共 ${items.length} 项`}
    >
      <ul className={cn('relative', className)} style={{ height: v.getTotalSize() }}>
        {v.getVirtualItems().map(row => (
          <li
            key={row.key}
            data-index={row.index}
            ref={v.measureElement}
            className="absolute inset-x-0 top-0"
            style={{ transform: `translateY(${row.start}px)` }}
          >
            {render(items[row.index], row.index)}
          </li>
        ))}
      </ul>
    </div>
  );
}
