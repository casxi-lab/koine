import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const buttonVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium ' +
    'transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-ink-1 text-surface hover:bg-ink-1/85',
        secondary: 'border border-line bg-surface text-ink-1 hover:bg-wash',
        ghost: 'text-ink-2 hover:bg-wash hover:text-ink-1',
        subtle: 'bg-wash text-ink-1 hover:bg-wash-strong',
      },
      // sm, md and icon are below 44 px: on touch screens an invisible pseudo-element extends
      // the hit area to 44 px tall (icon: 44 × 44) without changing the layout, as on chips.
      size: {
        sm: "relative h-8 px-2.5 text-[13px] pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:content-['']",
        md: "relative h-9 px-3 text-sm pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1 pointer-coarse:after:content-['']",
        lg: 'h-11 px-4 text-sm',
        icon: "relative size-9 pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']",
        /** ≥44 px touch target (phones). */
        touch: 'size-11',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, type = 'button', ...props }, ref) => (
  <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = 'Button';
