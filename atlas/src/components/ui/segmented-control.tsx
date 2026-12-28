import { Children, isValidElement, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  /**
   * Tooltip. When `label` has no visible text (an icon only) it is also the accessible name;
   * otherwise the visible text stays the name and the title only describes it.
   */
  title?: string;
  /** It cannot be chosen now; what is beside the control says why. */
  disabled?: boolean;
}

/** True when a label renders some text (not just an icon). */
function hasText(node: ReactNode): boolean {
  if (typeof node === 'string') return node.trim().length > 0;
  if (typeof node === 'number' || typeof node === 'bigint') return true;
  if (Array.isArray(node)) return node.some(hasText);
  if (isValidElement<{ children?: ReactNode }>(node)) return Children.toArray(node.props.children).some(hasText);
  return false;
}

/** A radio group drawn as joined buttons (theme, granularity, grouping). Segments are 44 px tall on phones. */
export function SegmentedControl<T extends string>({
  value, onChange, options, className, size = 'md', 'aria-label': ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentOption<T>[];
  className?: string;
  size?: 'sm' | 'md';
  'aria-label'?: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('inline-flex items-center rounded-lg border border-line bg-wash p-0.5', className)}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.title}
            disabled={o.disabled}
            aria-label={o.title && !hasText(o.label) ? o.title : undefined}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors [&_svg]:size-4',
              size === 'sm' ? 'h-7 min-w-7 px-2 text-xs' : 'h-8 min-w-8 px-2.5 text-[13px]',
              'max-md:h-11 max-md:min-w-11',
              on ? 'bg-surface text-ink-1 shadow-[0_0_0_1px_var(--line),0_1px_2px_rgb(0_0_0/0.06)]' : 'text-ink-2 hover:text-ink-1',
              o.disabled && 'opacity-50 hover:text-ink-2',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
