// 待你决定 as it follows the ledger while the page is open: on the overview the first three, on its own page all of them.
// It subscribes to the live channel by itself, so that an event draws it again and not the page around it.

import { useDeferredValue } from 'react';
import { noteOf } from '@/board/alerts';
import { board, forOwner } from '@/board/board';
import { useAtlas, useLive } from '@/data';
import { Asks } from './Asks';
import { useNow } from './states';

export function LiveAsks({ title, whole }: { title?: string; whole?: boolean }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  if (live.phase === 'connecting') return <Asks empty="" now={now} title={title} whole={whole} />;
  const { asks } = board(atlas, live);
  return (
    <Asks asks={asks} waiting={live.projection ? forOwner(asks) : undefined} note={noteOf(live, now)} empty={live.projection ? '现在没有要你做的事。' : '没有还开着的决定。'} now={now} title={title} whole={whole} />
  );
}
