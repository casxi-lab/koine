// Project identity: a hue stripe plus the text label (never the hue alone).

import { PROJECT } from '@shared/config';
import type { ProjectId } from '@shared/model';
import { cn } from '@/lib/cn';
import { projectColor } from '@/lib/tokens';

export function projectLabel(project?: string): string {
  return (project && PROJECT[project]?.label) || project || '—';
}

/** Small vertical stripe in the project hue (beside a label, a card edge, a lane header). */
export function ProjectStripe({ project, className }: { project?: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block w-[3px] shrink-0 self-stretch rounded-full', className)}
      style={{ background: projectColor(project) }}
    />
  );
}

export function ProjectBadge({
  project, size = 'md', withRole, className,
}: { project?: ProjectId | string; size?: 'sm' | 'md'; withRole?: boolean; className?: string }) {
  if (!project) return null;
  const style = PROJECT[project];
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-surface font-medium text-ink-1',
        size === 'sm' ? 'h-5 pl-1 pr-1.5 text-[11px]' : 'h-6 pl-1.5 pr-2 text-xs',
        className,
      )}
      title={style?.role}
    >
      <span aria-hidden className={cn('shrink-0 rounded-full', size === 'sm' ? 'h-2.5 w-[3px]' : 'h-3 w-[3px]')} style={{ background: projectColor(project) }} />
      <span className="truncate">{projectLabel(project)}</span>
      {withRole && style?.role && <span className="truncate font-normal text-ink-3">{style.role}</span>}
    </span>
  );
}
