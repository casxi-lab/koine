import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'h-9 w-full min-w-0 rounded-md border border-line bg-surface px-3 text-sm text-ink-1 placeholder:text-ink-3 ' +
        'transition-colors hover:border-line-strong focus-visible:border-ink-1 focus-visible:outline-none ' +
        'disabled:opacity-50 max-md:h-11 max-md:text-base',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';
