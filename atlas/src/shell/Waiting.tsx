// The badge of the cell 待你决定 in a phone's bottom bar: how many of its cards wait for the owner to act, by the function
// that counts them beside the titles (forOwner of src/board/board.ts). None is drawn where there is none, on a past day,
// and while no ledger is read: that is not to say that there is none, which the page itself then says.

import { useDeferredValue } from 'react';
import { board, forOwner } from '@/board/board';
import { useAsOf, useAtlasState, useLive } from '@/data';

export default function Waiting() {
  const atlas = useAtlasState().value;
  const live = useDeferredValue(useLive());
  const { asOf } = useAsOf();
  const count = atlas && live.projection && !asOf ? forOwner(board(atlas, live).asks) : 0;
  if (count === 0) return null;
  return (
    <>
      <span className="sr-only">，{count} 件要你动手</span>
      <span aria-hidden data-testid="waiting" className="tabular absolute left-1/2 top-1.5 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink-1 px-1 text-[10px] font-semibold leading-none text-surface ring-2 ring-surface">
        {count > 99 ? '99+' : count}
      </span>
    </>
  );
}
