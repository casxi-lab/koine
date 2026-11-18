import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const badgeVariants = cva(
  'inline-flex max-w-full items-center gap-1 whitespace-nowrap rounded-md border text-xs font-medium leading-none [&_svg]:size-3.5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        outline: 'border-line bg-surface text-ink-2',
        solid: 'border-transparent bg-wash-strong text-ink-1',
        muted: 'border-transparent bg-wash text-ink-2',
        dashed: 'border-dashed border-line-strong bg-transparent text-ink-2',
      },
      size: {
        sm: 'h-5 px-1.5',
        md: 'h-6 px-2',
      },
    },
    defaultVariants: { variant: 'outline', size: 'md' },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
