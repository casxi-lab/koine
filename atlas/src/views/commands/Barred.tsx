// What is not done in a session, as buttons that are there and shut (koine/0.4/A02/T04, design rows 60 and 61): those with the same reason together, and the reason
// beside them, where he reads it without a pointer over them. They open nothing, and nothing else is offered in their place. Which, and why: src/board/antigravity.ts.

import { useId } from 'react';
import type { Barred } from '@/board/antigravity';
import { Button, type ButtonProps } from '@/components/ui/button';

/** A button that is shut for good, or for now, and not for a moment. */
export const SHUT = 'border border-dashed border-line-strong text-ink-3 disabled:opacity-100';

export const BarredButtons = ({ of, size }: { of: readonly Barred[]; size: ButtonProps['size'] }) => of.map(b => <Some key={b.why} of={b} size={size} />);

function Some({ of: { names, why }, size }: { of: Barred; size: ButtonProps['size'] }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5" data-cell="barred">
      {names.map(name => <Button key={name} disabled size={size} variant="subtle" aria-describedby={id} className={SHUT}>{name}</Button>)}
      <span id={id} className="min-w-0 text-[12px] leading-snug text-ink-2 [overflow-wrap:anywhere]">{why}</span>
    </div>
  );
}
