// An injected clock for the tests that read real repositories. Their time depends on the machine's
// load, so they put no limit on it; running the work under this clock makes that checked: a limit
// on a duration measured inside it fails.

import { vi } from 'vitest';

/**
 * Run `fn` with performance.now() moving on by `step` ms (default an hour) at each call, then
 * restore it.
 */
export async function withSlowClock<T>(fn: () => Promise<T>, step = 3_600_000): Promise<T> {
  let t = 0;
  const spy = vi.spyOn(performance, 'now').mockImplementation(() => (t += step));
  try {
    return await fn();
  } finally {
    spy.mockRestore();
  }
}
