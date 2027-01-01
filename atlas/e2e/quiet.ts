// `quiet(page)`: the page has had no request in flight for half a second, two kinds left out. An open page
// always has a GET /api/live waiting (src/data/live.ts), so Playwright's `networkidle` never comes. And
// Chromium does not always tell the page that the requests for a worker's script, and for the modules that
// this takes in, have ended, though the worker runs (DD-627). The requests are counted from before the first
// navigation, by the `test` of this file: a spec that waits with `quiet` takes its `test` and `expect` from here.
// `rest(page)`: the whole overview, also on a phone, which begins with the first part of it.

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
  const workers = new Set<string>();
  /**
   * Whether it is for what a worker that is there runs, by who asks: a module that the page takes in too is asked for twice, and the page's own is waited for. So is a
   * module that only a module of the worker's takes in, for that one may be the page's as well, and what the worker asks for when it runs, as its data.
   */
  const isOfWorker = (r: Request) => workers.has(r.url()) || (r.resourceType() === 'script' && workers.has(r.headers().referer));
  page.on('request', r => {
    if (new URL(r.url()).pathname.endsWith('/api/live')) return;
    if (isOfWorker(r)) t.since = Date.now(); // not waited for, but the worker is only about to begin
    else t.pending.add(r);
  });
  // Every other request ends in one of the two, also those a navigation leaves behind.
  const ended = (r: Request) => {
    if (t.pending.delete(r) && t.pending.size === 0) t.since = Date.now();
  };
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
  page.on('worker', w => {
    workers.add(w.url());
    for (const r of [...t.pending]) if (isOfWorker(r)) ended(r);
  });
}

export const test = base.extend({
  page: async ({ page }, use) => {
    count(page);
    await use(page);
  },
});

/** On a phone, press the button that stands for the rest of the overview (src/pages/OverviewPage.tsx) and wait until it is there; nothing to do elsewhere. */
export async function rest(page: Page): Promise<void> {
  const button = page.getByTestId('overview-rest').getByRole('button');
  if ((await button.count()) === 0) return;
  await button.click();
  await expect(button).toHaveCount(0);
  await quiet(page);
}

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
