// Work state: icon + label + tone (WORK_STYLE). Status colours are reserved for state; the label
// text stays in ink tokens. Only IN PROGRESS pulses (and not under reduced motion).

import { Check, Circle, CircleDot, CircleSlash, OctagonPause, type LucideIcon } from 'lucide-react';
import type { CSSProperties } from 'react';
import { WORK_STYLE } from '@shared/config';
import type { Result, Work } from '@shared/model';
import { cn } from '@/lib/cn';

export const WORK_ICON: Record<Work, LucideIcon> = {
  COMPLETE: Check,
  'IN PROGRESS': CircleDot,
  BLOCKED: OctagonPause,
  PLANNED: Circle,
  CANCELLED: CircleSlash,
};

/** Colour of a state's icon (CSS expression). */
export const WORK_COLOR: Record<Work, string> = {
  COMPLETE: 'var(--st-good)',
  'IN PROGRESS': 'var(--st-good)',
  BLOCKED: 'var(--st-critical)',
  PLANNED: 'var(--ink-3)',
  CANCELLED: 'var(--ink-3)',
};

export const RESULT_LABEL: Record<Result, string> = {
  'NOT RUN': '未运行',
  PASS: '通过',
  FAILED: '失败',
  QUALIFIED: '已鉴定',
};

export function StatusIcon({ work, className, size = 14 }: { work: Work; className?: string; size?: number }) {
  const Icon = WORK_ICON[work] ?? Circle;
  const pulsing = work === 'IN PROGRESS';
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      {pulsing && (
        // The ring reaches 0.45 × the icon past its edge (index.css pulse-ring).
        <span aria-hidden className="motion-pulse absolute inset-0 animate-pulse-ring rounded-full" style={{ '--pulse-spread': `${size * 0.45}px` } as CSSProperties} />
      )}
      <Icon
        aria-hidden
        className="relative"
        style={{ width: size, height: size, color: WORK_COLOR[work] }}
        strokeWidth={work === 'COMPLETE' ? 3 : 2.25}
      />
    </span>
  );
}

export function StatusBadge({
  work, result, size = 'md', className, showResult,
}: { work: Work; result?: Result; size?: 'sm' | 'md'; className?: string; showResult?: boolean }) {
  const style = WORK_STYLE[work];
  const tone = style?.tone;
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-md border font-medium leading-none',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        tone === 'critical'
          ? 'border-critical/40 bg-critical/8 text-ink-1'
          : tone === 'active'
            ? 'border-good/35 bg-active/14 text-ink-1'
            : tone === 'good'
              ? 'border-good/30 bg-surface text-ink-1'
              : tone === 'none'
                ? 'border-dashed border-line-strong bg-transparent text-ink-3'
                : 'border-line bg-surface text-ink-2',
        className,
      )}
      title={work + (result ? ` · ${result}` : '')}
    >
      <StatusIcon work={work} size={size === 'sm' ? 11 : 13} />
      <span>{style?.label ?? work}</span>
      {showResult && result && result !== 'NOT RUN' && <span className="font-normal text-ink-3">· {RESULT_LABEL[result]}</span>}
    </span>
  );
}
