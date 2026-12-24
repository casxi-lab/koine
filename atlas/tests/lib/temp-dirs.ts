// Temporary directories a test file does not remove itself. Apart from temp-repo.ts, which scripts outside vitest
// import too.

import { afterAll } from 'vitest';
import { tempDir } from './temp-repo.ts';

/**
 * A maker of new empty directories under the system's temporary directory (`tempDir`), each removed with what it holds
 * after the suite this is called in, or after the file when it is called at the top level. vitest runs the `afterAll`
 * hooks last registered first and after every `afterEach`, so, called before the hooks that stop what still uses the
 * directories, it removes them after those.
 */
export function tempDirs(): (prefix: string) => string {
  const made: ReturnType<typeof tempDir>[] = [];
  afterAll(() => {
    for (const d of made.splice(0)) d.remove();
  });
  return prefix => {
    const d = tempDir(prefix);
    made.push(d);
    return d.dir;
  };
}
