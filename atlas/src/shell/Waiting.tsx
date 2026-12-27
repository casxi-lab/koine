// The badge of 待你决定 in the sidebar and in a phone's bottom bar: how many things wait for the owner to act, by the one
// function that counts them for every page (owing of src/board/todo.ts). None is drawn where there is none, on a past day,
// and while no ledger is read: that is not to say that there is none, which the page itself then says.

import { useDeferredValue } from 'react';
import { owing } from '@/board/todo';
import { useAsOf, useAtlasState, useLive } from '@/data';
import { cn } from '@/lib/cn';

/** Dark on yellow in both themes, 10.7 : 1. */
const LOOK = 'tabular flex min-w-4 items-center justify-center rounded-full bg-warning px-1 font-semibold leading-none text-[#0b0b0b]';

/** `side`: at the end of its line in the sidebar; else on the glyph of the bottom bar's cell. */
export default function Waiting({ side }: { side?: boolean }) {
  const atlas = useAtlasState().value;
  const live = useDeferredValue(useLive());
  const { asOf } = useAsOf();
  const count = atlas && !asOf ? owing(atlas, live) ?? 0 : 0;
  if (count === 0) return null;
  return (
    <>
      <span className="sr-only">，{count} 件要你动手</span>
      <span aria-hidden data-testid="waiting" className={cn(LOOK, side ? 'ml-auto h-[18px] text-[11px]' : 'absolute left-1/2 top-1.5 ml-1.5 h-4 text-[10px] ring-2 ring-surface')}>
        {count > 99 ? '99+' : count}
      </span>
    </>
  );
}
