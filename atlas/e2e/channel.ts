// The server's side of GET /api/live for the specs that answer it themselves (live.spec.ts, board.spec.ts): each
// request of the page is held until the case answers it, as the server holds one with nothing new.

import { expect, type Page, type Route } from '@playwright/test';

export const BUILD = 'a'.repeat(40);
export const mark = (n: number) => `${'0'.repeat(16)}.${n}`;
/** The query of a page that holds `seq` and the n-th mark. */
export const after = (seq: number, n = 1) => `?after=${seq}&mark=${mark(n)}`;

/** The one request a page has waiting. */
export class Channel {
  /** How many requests the page has made. */
  count = 0;
  private held: Route | undefined;

  async open(page: Page) {
    await page.route(url => url.pathname.endsWith('/api/live'), route => {
      this.count++;
      this.held = route;
    });
  }

  private query(): string {
    return this.held ? new URL(this.held.request().url()).search : 'no request';
  }

  /** The waiting request, once the page has made one with this query ('' loads from the top); the case answers it. */
  async asked(query: string): Promise<Route> {
    await expect.poll(() => this.query()).toBe(query);
    const route = this.held!;
    this.held = undefined;
    return route;
  }
}
