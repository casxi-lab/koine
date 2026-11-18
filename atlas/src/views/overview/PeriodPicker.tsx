// The timeline's period controls (presets, since an anchor, custom days or a casxi-build PR range)
// for a 变化 section of the overview, project or version page. The period lives in the URL with the
// timeline's parameters, so the section's link opens /timeline on the same period.

import { useIsDesktop } from '@/lib/media';
import { cn } from '@/lib/cn';
import { PeriodControls } from '@/views/timeline/PeriodBar';
import type { PagePeriod } from './period';

export function PeriodPicker({ period: pp, className }: { period: PagePeriod; className?: string }) {
  const desktop = useIsDesktop();
  return (
    <div className={cn('min-w-0', className)} data-testid="page-period">
      <PeriodControls params={pp.params} bounds={pp.bounds} anchors={pp.anchors} prs={pp.prs} isDesktop={desktop} />
    </div>
  );
}
