// The report of the usage (src/data/usage.ts) on this browser's fetch, clock and page visibility: one store, so that going to
// another page and back shows what was there until the next reading.

import { useEffect, useSyncExternalStore } from 'react';
import { createUsage, type UsageState } from '@/data/usage';

const usage = createUsage({
  fetch: (url, init) => window.fetch(url, init),
  url: `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/usage`,
  now: () => Date.now(),
  every(ms, run) {
    const timer = window.setInterval(run, ms);
    return () => window.clearInterval(timer);
  },
  visible: {
    get: () => !document.hidden,
    subscribe(cb) {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
  },
});

/** What is known of the usage; read, and read again, while a component that calls this is there. */
export function useUsage(): UsageState {
  useEffect(() => usage.open(), []);
  return useSyncExternalStore(usage.subscribe, usage.get, usage.get);
}
export const readUsage = usage.refresh;
