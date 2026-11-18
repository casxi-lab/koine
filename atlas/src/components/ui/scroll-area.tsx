import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** Native scrolling box with thin scrollbars (wide tables and code scroll here, not the page). */
export const ScrollArea = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { axis?: 'y' | 'x' | 'both' }>(
  ({ className, axis = 'y', ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'scrollbar-thin min-h-0 min-w-0 overscroll-contain',
        axis === 'y' && 'overflow-y-auto overflow-x-hidden',
        axis === 'x' && 'overflow-x-auto overflow-y-hidden',
        axis === 'both' && 'overflow-auto',
        className,
      )}
      {...props}
    />
  ),
);
ScrollArea.displayName = 'ScrollArea';
