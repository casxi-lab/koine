// Version/aggregate phase: icon + border style + label (done ✓ solid, active ◉ pulsing,
// planned ○ solid neutral, future ◌ dashed, frozen ❄ hatched).

import { Check, Circle, CircleDashed, CircleDot, Snowflake, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Phase } from '@shared/model';
import { cn } from '@/lib/cn';
import { PHASE_LABEL } from '@/lib/labels';

const ICON: Record<Phase, LucideIcon> = { done: Check, active: CircleDot, planned: Circle, future: CircleDashed, frozen: Snowflake };
const COLOR: Record<Phase, string> = {
  done: 'var(--st-good)', active: 'var(--st-good)', planned: 'var(--ink-3)', future: 'var(--ink-3)', frozen: 'var(--ink-3)',
};

/** Border/fill classes of a phase, for cards and graph nodes that show the same state. */
export const PHASE_FRAME: Record<Phase, string> = {
  done: 'border-solid border-good/45',
  active: 'border-solid border-good/60',
  planned: 'border-solid border-line-strong',
  future: 'border-dashed border-line-strong',
  frozen: 'border-solid border-line hatch',
};

export function PhaseIcon({ phase, size = 13, className }: { phase: Phase; size?: number; className?: string }) {
  const Icon = ICON[phase];
  return (
    <span className={cn('relative inline-flex shrink-0', className)} style={{ width: size, height: size }}>
      {phase === 'active' && (
        // The ring reaches 0.45 × the icon past its edge (index.css pulse-ring).
        <span aria-hidden className="motion-pulse absolute inset-0 animate-pulse-ring rounded-full" style={{ '--pulse-spread': `${size * 0.45}px` } as CSSProperties} />
      )}
      <Icon aria-hidden className="relative" style={{ width: size, height: size, color: COLOR[phase] }} strokeWidth={phase === 'done' ? 3 : 2.25} />
    </span>
  );
}

export function PhaseBadge({ phase, size = 'md', className }: { phase: Phase; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-surface font-medium leading-none text-ink-1',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        PHASE_FRAME[phase],
        phase === 'active' && 'bg-active/14',
        (phase === 'future' || phase === 'frozen') && 'text-ink-2',
        className,
      )}
    >
      <PhaseIcon phase={phase} size={size === 'sm' ? 11 : 13} />
      {PHASE_LABEL[phase]}
    </span>
  );
}
