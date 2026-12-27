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

export const commands = createCommands({
  fetch: (url, init) => window.fetch(url, init),
  url: `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/commands`,
  storage: stored('atlas:commands'),
  keys: stored('atlas:command-keys'),
  now: () => Date.now(),
});
