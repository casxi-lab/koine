// Motion helpers of the overview pages: a count-up number and a staggered entrance. Both honour
// prefers-reduced-motion (the shell sets <MotionConfig reducedMotion="user">; useReducedMotion
// reads the same setting): with reduced motion the final state renders at once.

import { animate, motion, useInView, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * A number that counts up from 0 the first time it scrolls into view, and from its previous value
 * when it changes. The text node is written directly (no re-render per frame); the accessible text
 * is always the final value.
 */
export function CountUp({
  value, format = String, duration = 0.9, className,
}: { value: number; format?: (n: number) => string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const shown = useRef<number | undefined>(undefined);
  const fmt = useRef(format);
  fmt.current = format;

  // The animated text node belongs to this component, not to React (no React children), so
  // writing it directly never conflicts with reconciliation.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !el.textContent) el.textContent = fmt.current(reduce ? value : (shown.current ?? 0));
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (n: number) => {
      el.textContent = fmt.current(n);
    };
    if (reduce) {
      write(value);
      shown.current = value;
      return;
    }
    if (!inView) return;
    const from = shown.current ?? 0;
    if (from === value) {
      write(value);
      shown.current = value;
      return;
    }
    const controls = animate(from, value, {
      duration,
      ease: EASE,
      onUpdate: v => write(Math.round(v)),
      onComplete: () => {
        shown.current = value;
      },
    });
    return () => {
      controls.stop();
      shown.current = value;
      write(value);
    };
  }, [value, inView, reduce, duration]);

  return (
    <span className={className}>
      <span ref={ref} aria-hidden />
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}

/** Fade-and-rise entrance, staggered by `index` (cards, sections). */
export function Reveal({
  index = 0, children, className, as = 'div', ...rest
}: { index?: number; children: ReactNode; className?: string; as?: 'div' | 'li' | 'section' } & Omit<HTMLMotionProps<'div'>, 'children'>) {
  const reduce = useReducedMotion();
  const Comp = as === 'li' ? motion.li : as === 'section' ? motion.section : motion.div;
  return (
    <Comp
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE, delay: reduce ? 0 : Math.min(index, 12) * 0.045 }}
      className={cn('min-w-0', className)}
      {...(rest as object)}
    >
      {children}
    </Comp>
  );
}

/** Width that grows from 0 (progress fills, bars). */
export function GrowX({ pct, className, style }: { pct: number; className?: string; style?: React.CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={className}
      style={{ ...style, transformOrigin: 'left center', width: `${Math.max(0, Math.min(100, pct))}%` }}
      initial={reduce ? false : { scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
    />
  );
}
