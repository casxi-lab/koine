// NeighborhoodEmbed: the dependency neighbourhood (NeighborhoodGraph) as entity pages embed it.
// The graph code (React Flow, the ELK worker) loads only when the graph is drawn: right away on
// desktop; on phones behind a button, since the canvas is tall and the page lists the neighbours.

import { ChevronDown, Network } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import type { NeighborhoodGraphProps } from './NeighborhoodGraph';

const NeighborhoodGraph = lazy(() => import('./NeighborhoodGraph'));

export function NeighborhoodEmbed({ label, ...props }: NeighborhoodGraphProps & { label?: string }) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const height = props.height ?? 320;
  if (desktop || open) {
    return (
      <Suspense fallback={<Skeleton className={cn('w-full rounded-xl', props.className)} style={{ height }} />}>
        <NeighborhoodGraph {...props} />
      </Suspense>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cn(
        'flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface text-[13px] text-ink-2 transition-colors hover:bg-wash hover:text-ink-1',
        props.className,
      )}
      data-testid="neighborhood-expand"
    >
      <Network className="size-4 text-ink-3" aria-hidden />
      {label ?? '显示依赖图'}
      <ChevronDown className="size-4 text-ink-3" aria-hidden />
    </button>
  );
}
