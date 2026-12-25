// The server's side of GET /api/live for the specs that answer it themselves (live.spec.ts, board.spec.ts,
// task-live.spec.ts): each request of the page is held until the case answers it, as the server holds one with nothing new.

import { readFileSync } from 'node:fs';
import { expect, type Page, type Route } from '@playwright/test';
import { replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { Core } from '../shared/model.ts';
import { RECENT } from '../src/data/live.ts';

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

/** What a page is served: a ledger of the case's own, the topics, and the bundle as `core` changes it. */
export interface Served { events: readonly LedgerEvent[]; topics?: Record<string, unknown>; core?: (core: Core) => Core }

/** The page at `path` once it holds the ledger and the last events, as many as the page asks for. */
export async function openWith(page: Page, path: string, { events, topics = {}, core = c => c }: Served): Promise<Channel> {
  await page.route('**/data/core.json', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, json: core((await response.json()) as Core) });
  });
  const channel = new Channel();
  await channel.open(page);
  await page.goto(path);
  const spec = JSON.parse(readFileSync(new URL('../tests/fixtures/ledger/spec.json', import.meta.url), 'utf8')) as LedgerSpec;
  const { seq, hash, at } = events.at(-1)!;
  await (await channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics, seq, hash, at, spec, projection: replay(spec, events) } });
  const from = Math.max(0, seq - RECENT);
  await (await channel.asked(after(from))).fulfill({ json: { build: BUILD, mark: mark(1), topics: {}, events: events.slice(from) } });
  return channel;
}
