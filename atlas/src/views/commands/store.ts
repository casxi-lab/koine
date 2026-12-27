// The page's commands (src/data/commands.ts) on this browser's fetch and storage: one store, so that going to another page
// and back loses nothing.

import { createCommands } from '@/data/commands';
import { readStorage, writeStorage } from '@/lib/storage';

const KEY = 'atlas:commands';

export const commands = createCommands({
  fetch: (url, init) => window.fetch(url, init),
  url: `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/commands`,
  storage: {
    get: () => readStorage(KEY),
    set(text) {
      writeStorage(KEY, text);
      return readStorage(KEY) === text;
    },
  },
  now: () => Date.now(),
});
