// Entry-point check of the command-line programs (extractor/main.ts, query/main.ts, slice/main.ts):
// a module runs its command only when it is the script node runs, so that tests can import it.

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Whether the module at `moduleUrl` (its `import.meta.url`) is the script node runs (`script`,
 * default `process.argv[1]`). Real paths are compared: the module's URL has its symbolic links
 * resolved, the script path as given need not (an absolute path through a linked checkout
 * directory). A relative script path is resolved from the cwd; a path that does not exist is not
 * the module.
 */
export function isEntryPoint(moduleUrl: string, script: string | undefined = process.argv[1]): boolean {
  if (!script) return false;
  try {
    return realpathSync(script) === realpathSync(fileURLToPath(moduleUrl));
  } catch {
    return false;
  }
}
