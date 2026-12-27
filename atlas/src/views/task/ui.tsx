// Small building blocks of the task, milestone, criterion and checkpoint pages: meters, clamped
// text, finding-state badges, section wrappers and day labels.

import {
  ArrowRightLeft, Check, CheckCheck, CircleAlert, CircleHelp, Clock3, UserRound, type LucideIcon,
} from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Finding, FindingState } from '@shared/model';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/cn';
import { FINDING_STATE_LABEL } from '@/lib/labels';

/** Expands a small text control's hit area to ≥44 px tall without changing its layout. */
// Invisible hit area around small text controls: 12 px above and below with a mouse, 14 px on
// touch screens so a 16 px line reaches 44 px.
export const HIT = "relative after:absolute after:-inset-x-1.5 after:-inset-y-3 pointer-coarse:after:-inset-y-3.5 after:content-['']";

// ------------------------------------------------------------------------------------------------
// Meters (dataviz: a single ratio against a limit is a meter; the value is always printed beside it)

/**
 * Thin ratio meter. `tone`: 'good' when the thing is done (checked criterion), 'active' for partial
 * counter progress, 'neutral' for plain counts. The label carries the value, never the colour.
 */
export function Meter({
  ratio, tone = 'active', label, className, width = 'w-20', title,
}: {
  ratio: number;
  tone?: 'good' | 'active' | 'neutral' | 'warning' | 'critical';
  label?: ReactNode;
  className?: string;
  width?: string;
  title?: string;
}) {
  const fill =
    tone === 'good' ? 'var(--st-good)'
      : tone === 'active' ? 'var(--st-active)'
        : tone === 'warning' ? 'var(--st-warning)'
          : tone === 'critical' ? 'var(--st-critical)'
            : 'var(--ink-2)';
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2', className)} title={title}>
      <span className={cn('relative h-1.5 shrink-0 overflow-hidden rounded-full bg-track', width)} aria-hidden>
        {pct > 0 && <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `max(${pct}%, 4px)`, background: fill }} />}
      </span>
      {label !== undefined && <span className="tabular shrink-0 text-xs text-ink-2">{label}</span>}
    </span>
  );
}

/**
 * Discrete budget pips (PR cap): one cell per allowed PR, filled for each used one; PRs beyond the
 * cap are extra cells in the critical colour. Text label beside it always states the numbers.
 */
export function PipMeter({ used, cap, done, compact, className }: { used: number; cap?: number; done?: boolean; compact?: boolean; className?: string }) {
  if (cap === undefined || cap <= 0 || cap > 16) {
    return <span className={cn('tabular text-xs text-ink-2', className)}>{used}</span>;
  }
  const cells = Math.max(cap, used);
  const full = used >= cap;
  const fill = (i: number) =>
    i >= cap ? 'var(--st-critical)' : full && !done ? 'var(--st-warning)' : 'var(--ink-2)';
  return (
    <span className={cn('inline-flex items-center gap-[2px]', className)} aria-hidden>
      {Array.from({ length: cells }, (_, i) => (
        <span
          key={i}
          className={cn('h-2 first:rounded-l-full last:rounded-r-full', compact ? (cells > 5 ? 'w-1.5' : 'w-2') : 'w-3', i >= used && 'bg-track')}
          style={i < used ? { background: fill(i) } : undefined}
        />
      ))}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// Clamped text with 展开

/**
 * Clamp content to `lines` lines; a 展开 / 收起 toggle appears only when it overflows. `atOnce`: in a row of a virtual list,
 * whose height is read as it is drawn: a toggle that came a frame later would push what the reader has in front of him.
 */
export function Clamp({
  lines = 3, children, className, contentClassName, atOnce,
}: { lines?: number; children: ReactNode; className?: string; contentClassName?: string; atOnce?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    // Measured by the ResizeObserver (its first call comes after layout), not synchronously here:
    // a read in the layout effect would force a layout per clamp while a page mounts.
    const check = () => setOver(el.scrollHeight > el.clientHeight + 2);
    if (atOnce) check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, children, atOnce]);
  return (
    <div className={cn('min-w-0', className)}>
      <div
        ref={ref}
        className={contentClassName}
        style={open ? undefined : { display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {children}
      </div>
      {(over || open) && (
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className={cn(HIT, 'mt-1 text-xs font-medium text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}
        >
          {open ? '收起' : '展开'}
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Findings

const FINDING_ICON: Record<FindingState, LucideIcon> = {
  open: CircleAlert,
  absorbed: CheckCheck,
  resolved: Check,
  transferred: ArrowRightLeft,
  deferred: Clock3,
  'awaiting-owner': UserRound,
  unknown: CircleHelp,
};

export function FindingStateBadge({ finding: f, className }: { finding: Finding; className?: string }) {
  const Icon = FINDING_ICON[f.state] ?? CircleHelp;
  const color =
    f.state === 'resolved' || f.state === 'absorbed' ? 'var(--st-good)' : f.state === 'awaiting-owner' ? 'var(--st-warning)' : 'var(--ink-3)';
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-1.5 text-[11px] font-medium leading-none',
        f.present ? 'border-line bg-surface text-ink-1' : 'border-dashed border-line-strong text-ink-2',
        className,
      )}
      title={f.present ? undefined : '已从状态页删除'}
    >
      <Icon aria-hidden className="size-3" style={{ color }} strokeWidth={2.5} />
      {FINDING_STATE_LABEL[f.state]}
      {!f.present && <span className="font-normal text-ink-3">· 已删除</span>}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// Sections

/**
 * A page section with an anchor id that clears the sticky bars when jumped to. Same typography as
 * the shared Section, but the controls drop below the title on phones instead of squeezing it.
 */
export function PageSection({
  id, title, count, description, actions, children, className,
}: {
  id: string;
  title: ReactNode;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn('min-w-0 scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]', className)}>
      <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-1">
            {title}
            {count !== undefined && <span className="tabular text-xs font-normal text-ink-3">{count}</span>}
          </h2>
          {description && <div className="mt-0.5 text-[13px] text-ink-2">{description}</div>}
        </div>
        {actions && <div className="flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** Small label + value pair used in dense rows. */
export function Fact({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-xs', className)}>
      <span className="shrink-0 text-ink-3">{label}</span>
      <span className="min-w-0 text-ink-1">{children}</span>
    </span>
  );
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[13px] text-ink-3', className)}>{children}</p>;
}

/** Label with an optional tooltip carrying the text as written. */
export function WithTip({ tip, children }: { tip?: ReactNode; children: ReactNode }) {
  if (!tip) return <>{children}</>;
  return (
    <Tooltip content={tip}>
      <span className="cursor-default">{children}</span>
    </Tooltip>
  );
}
