// The site's one live channel: ./live.ts on the browser's fetch, clock, page visibility and network events. And what
// goes for the bundle and the channel together: to begin with little of both (SMALL in ./bundle.ts), to load the whole, and
// to go over to the server's new bundle, which the channel's status names (./update.ts).

import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { atlasResource, SMALL, update, wholeResource } from './bundle';
import { createLive, onTopic, timer, type LiveState } from './live';
import { receiveStatus, type AtlasStatus } from './pusher';

const visible = {
  get: () => !document.hidden,
  subscribe(cb: () => void) {
    document.addEventListener('visibilitychange', cb);
    return () => document.removeEventListener('visibilitychange', cb);
  },
};

const live = createLive({
  fetch: (url, init) => window.fetch(url, init),
  base: import.meta.env.BASE_URL.replace(/\/?$/, '/'),
  wait: timer,
  now: () => Date.now(),
  visible,
  online(cb) {
    window.addEventListener('online', cb);
    return () => window.removeEventListener('online', cb);
  },
  board: SMALL,
});

/** Load the whole of the bundle and of the ledger, which then stays. What a phone has begun with is shown until it is in. */
export function loadWhole(): void {
  void wholeResource.load().catch(() => {}); // who needs it reads its state
  live.whole();
}

/** Begin following the server. */
export function startLive(): void {
  update.start({ stale: () => live.get().stale, visible });
  const start = () => {
    onTopic(live, 'status', (status: AtlasStatus) => {
      receiveStatus(status);
      update.follow(status.current);
    });
    live.start();
  };
  // Until core.json is in, it has the connection to itself; without a bundle there is nothing to keep up to date.
  if (!SMALL) return void atlasResource.load().then(start, () => {});
  // The little a phone begins with comes at once. Where the server has not one half of it, the page takes the whole of both.
  start();
  const off = [atlasResource.subscribe(look), live.subscribe(look)];
  function look() {
    if (wholeResource.get().status === 'idle' && (live.get().phase !== 'live' || live.get().part)) return;
    off.forEach(f => f());
    loadWhole();
  }
}

/** Set by the data gate above a page that the board's part of the ledger is not enough for (all but the two of isSmallPage). */
export const WithoutPart = createContext(false);

/**
 * What the channel holds now (one snapshot per answer). Under `WithoutPart` a part is no ledger: until the whole is in, the
 * page is as one that has had no answer yet, and where the whole cannot be had, as one opened then.
 */
export function useLive(): LiveState {
  const s = useSyncExternalStore(live.subscribe, live.get, live.get);
  const without = useContext(WithoutPart) && s.part && s.projection !== null;
  return useMemo(() => {
    if (!without) return s;
    const none = { ...s, projection: null, spec: null, recent: null };
    return s.phase === 'live' ? { ...none, phase: 'connecting', topics: {} } : none;
  }, [s, without]);
}
