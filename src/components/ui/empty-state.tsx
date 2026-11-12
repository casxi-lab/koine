import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  icon: Icon, title, children, action, className, titleAs: Title = 'div',
}: {
  icon?: LucideIcon;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Use 'h1' when the empty state is the whole page (not found). */
  titleAs?: 'div' | 'h1' | 'h2' | 'h3';
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong px-6 py-10 text-center', className)}>
      {Icon && (
        <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-wash text-ink-3">
          <Icon className="size-5" />
        </div>
      )}
      <Title className="text-sm font-medium text-ink-1">{title}</Title>
      {children && <div className="max-w-md text-[13px] leading-relaxed text-ink-2">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
