// The page's commands (src/data/commands.ts) on this browser's fetch and storage: one store, so that going to another page
// and back loses nothing.

import { createCommands } from '@/data/commands';
import { readStorage, storageNames, writeStorage } from '@/lib/storage';

export const commands = createCommands({
  fetch: (url, init) => window.fetch(url, init),
  url: `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/commands`,
  storage: {
    names: storageNames,
    get: readStorage,
    set(name, text) {
      writeStorage(name, text);
      return readStorage(name) === text;
    },
  },
  now: () => Date.now(),
});

// It comes from another tab alone.
window.addEventListener('storage', () => commands.changed());
