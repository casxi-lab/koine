// Window-scrolled list that virtualizes only when it is long (short lists render plainly, so
// anchors, find-in-page and full-page screenshots keep working for the common case).

import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function VirtualList<T>({
  items, render, getKey, estimate = 96, threshold = 60, className,
}: {
  items: T[];
  render: (item: T, index: number) => ReactNode;
  getKey: (item: T) => string;
  estimate?: number;
  threshold?: number;
  className?: string;
}) {
  if (items.length <= threshold) {
    return (
      <ul className={className}>
        {items.map((it, i) => (
          <li key={getKey(it)}>{render(it, i)}</li>
        ))}
      </ul>
    );
  }
  return <Virtual items={items} render={render} getKey={getKey} estimate={estimate} className={className} />;
}

function Virtual<T>({ items, render, getKey, estimate, className }: { items: T[]; render: (item: T, index: number) => ReactNode; getKey: (item: T) => string; estimate: number; className?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setMargin(el.getBoundingClientRect().top + window.scrollY);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, []);
  const v = useWindowVirtualizer({ count: items.length, estimateSize: () => estimate, overscan: 6, scrollMargin: margin, getItemKey: i => getKey(items[i]) });
  return (
    <ul ref={ref} className={cn('relative', className)} style={{ height: v.getTotalSize() }}>
      {v.getVirtualItems().map(row => (
        <li
          key={row.key}
          data-index={row.index}
          ref={v.measureElement}
          className="absolute inset-x-0 top-0"
          style={{ transform: `translateY(${row.start - v.options.scrollMargin}px)` }}
        >
          {render(items[row.index], row.index)}
        </li>
      ))}
    </ul>
  );
}
