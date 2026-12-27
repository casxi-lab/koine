// The page's commands (src/data/commands.ts) on this browser's fetch and storage: one store, so that going to another page
// and back loses nothing.

import { createCommands, type Stored } from '@/data/commands';
import { readStorage, writeStorage } from '@/lib/storage';

const stored = (key: string): Stored => ({
  get: () => readStorage(key),
  set(text) {
    writeStorage(key, text);
    return readStorage(key) === text;
  },
});

const KEPT = 'atlas:commands';

export const commands = createCommands({
  fetch: (url, init) => window.fetch(url, init),
  url: `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/commands`,
  storage: stored(KEPT),
  keys: stored('atlas:command-keys'),
  between: 'locks' in navigator ? { locks: navigator.locks, channel: new BroadcastChannel(KEPT) } : undefined,
  now: () => Date.now(),
});

// It comes from another tab alone; without a key, all of the storage was cleared.
window.addEventListener('storage', e => {
  if (e.key === KEPT || e.key === null) commands.changed();
});
