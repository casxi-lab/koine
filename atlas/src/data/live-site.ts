// The site's one live channel: ./live.ts on the browser's fetch, clock, page visibility and network events. And what
// goes for the bundle and the channel together: to begin with little of both (SMALL in ./bundle.ts), and to load the whole.

import { useSyncExternalStore } from 'react';
import { atlasResource, SMALL, wholeResource } from './bundle';
import { createLive, onTopic, timer, type LiveState } from './live';
import { receiveStatus } from './pusher';

const live = createLive({
  fetch: (url, init) => window.fetch(url, init),
  base: import.meta.env.BASE_URL.replace(/\/?$/, '/'),
  wait: timer,
  now: () => Date.now(),
  visible: {
    get: () => !document.hidden,
    subscribe(cb) {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
  },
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
  const start = () => {
    onTopic(live, 'status', receiveStatus);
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

/** What the channel holds now (one snapshot per answer). */
export function useLive(): LiveState {
  return useSyncExternalStore(live.subscribe, live.get, live.get);
}
