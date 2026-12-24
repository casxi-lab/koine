// `quiet(page)`: the page has had no request in flight for half a second, GET /api/live left out. An open
// page always has one of those waiting (src/data/live.ts), so Playwright's `networkidle` never comes.
// The requests are counted from before the first navigation, by the `test` of this file: a spec that waits
// with `quiet` takes its `test` and `expect` from here.

import { expect, test as base, type Page, type Request } from '@playwright/test';

export { expect };

/** Milliseconds without a request in flight, as `networkidle` has it. */
const IDLE = 500;
/** Milliseconds after which the wait fails and names what is still in flight. */
const LIMIT = 30_000;

interface Traffic {
  pending: Set<Request>;
  /** When the last request in flight ended. */
  since: number;
}
const traffic = new WeakMap<Page, Traffic>();

function count(page: Page): void {
  const t: Traffic = { pending: new Set(), since: Date.now() };
  traffic.set(page, t);
  page.on('request', r => {
    if (!new URL(r.url()).pathname.endsWith('/api/live')) t.pending.add(r);
  });
  // Every request ends in one of the two, also those a navigation leaves behind.
  const ended = (r: Request) => {
    if (t.pending.delete(r) && t.pending.size === 0) t.since = Date.now();
  };
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
}

export const test = base.extend({
  page: async ({ page }, use) => {
    count(page);
    await use(page);
  },
});

export async function quiet(page: Page): Promise<void> {
  const t = traffic.get(page);
  if (!t) throw new Error('quiet(page) needs the page of the test of e2e/quiet.ts, whose requests are counted from the start');
  const limit = Date.now() + LIMIT;
  for (;;) {
    const left = t.pending.size > 0 ? IDLE : t.since + IDLE - Date.now();
    if (left <= 0) return;
    if (Date.now() > limit) throw new Error(`the page is not quiet after ${LIMIT / 1000} s; in flight: ${[...t.pending].map(r => r.url()).join(' ') || 'nothing now'}`);
    await new Promise(resolve => setTimeout(resolve, Math.min(left, 100)));
  }
}
