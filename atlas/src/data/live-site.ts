// The site's one live channel: ./live.ts on the browser's fetch, clock, page visibility and network events.

import { useSyncExternalStore } from 'react';
import { atlasResource } from './bundle';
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
});

/** Begin following the server once the bundle is in: until then core.json has the connection to itself. */
export function startLive(): void {
  void atlasResource.load().then(
    () => {
      onTopic(live, 'status', receiveStatus);
      live.start();
    },
    () => {}, // no bundle: the page has nothing to keep up to date
  );
}

/** What the channel holds now (one snapshot per answer). */
export function useLive(): LiveState {
  return useSyncExternalStore(live.subscribe, live.get, live.get);
}
