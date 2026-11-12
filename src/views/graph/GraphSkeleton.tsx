// Placeholder while the first layout of a scope runs: a few columns of node-shaped blocks in the
// layout direction (no spinner; the frame stays still).

import { cn } from '@/lib/cn';
import type { Direction } from './layout';

const COLUMNS = [3, 5, 4, 6, 3, 4, 2];

export function GraphSkeleton({ dir, className }: { dir: Direction; className?: string }) {
  return (
    <div
      className={cn('absolute inset-0 flex items-center justify-center overflow-hidden p-6', className)}
      aria-busy="true"
      aria-label="正在计算布局"
      role="status"
      data-testid="graph-skeleton"
    >
      <div className={cn('flex gap-8', dir === 'RIGHT' ? 'flex-row items-center' : 'flex-col items-center')}>
        {COLUMNS.map((n, i) => (
          <div key={i} className={cn('flex gap-3', dir === 'RIGHT' ? 'flex-col' : 'flex-row')}>
            {Array.from({ length: dir === 'RIGHT' ? n : Math.min(n, 3) }, (_, j) => (
              <div
                key={j}
                className="g-skeleton-node skeleton-shimmer animate-shimmer h-12 w-36 rounded-[10px] border border-line max-md:h-9 max-md:w-20"
                style={{ animationDelay: `${(i + j) * 70}ms` }}
              />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">正在计算布局</span>
    </div>
  );
}
