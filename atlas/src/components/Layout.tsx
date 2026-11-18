// Page structure helpers: PageHeader, Section, KeyValue list.

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function PageHeader({
  title, eyebrow, description, actions, children, className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex min-w-0 flex-col gap-3 pb-5', className)}>
      {eyebrow && <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">{eyebrow}</div>}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere] md:text-2xl">{title}</h1>
          {description && <div className="mt-1.5 max-w-3xl text-[13px] leading-relaxed text-ink-2">{description}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}

export function Section({
  title, description, actions, children, className, id, count,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
  count?: number;
}) {
  return (
    <section id={id} className={cn('min-w-0 scroll-mt-20', className)}>
      {(title || actions) && (
        // Phones: the actions drop below the title instead of squeezing it.
        <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-1">
                {title}
                {count !== undefined && <span className="tabular text-xs font-normal text-ink-3">{count}</span>}
              </h2>
            )}
            {description && <div className="mt-0.5 text-[13px] text-ink-2">{description}</div>}
          </div>
          {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export interface KeyValueItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
}

/** Label/value rows: two columns on wide screens, stacked on phones. */
export function KeyValue({ items, className, dense }: { items: KeyValueItem[]; className?: string; dense?: boolean }) {
  return (
    <dl className={cn('grid min-w-0 grid-cols-1 sm:grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)]', className)}>
      {items.map(it => (
        <div key={it.key} className="contents">
          <dt className={cn('text-[13px] text-ink-3 sm:border-b sm:border-line sm:pr-4', dense ? 'pt-1.5 sm:pb-1.5' : 'pt-2.5 sm:pb-2.5')}>
            {it.label}
          </dt>
          <dd className={cn('min-w-0 border-b border-line text-[13px] text-ink-1 [overflow-wrap:anywhere]', dense ? 'pb-1.5 sm:pt-1.5' : 'pb-2.5 sm:pt-2.5')}>
            {it.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
