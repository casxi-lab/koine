// The server's side of GET /api/live for the specs that answer it themselves (live.spec.ts, board.spec.ts,
// task-live.spec.ts): each request of the page is held until the case answers it, as the server holds one with nothing new.
//
// A phone that opens the overview or the board begins with little (SMALL in src/data/bundle.ts): it reads docs/board.json for
// core.json, and `view=board` for the ledger, and the whole of both when it is wanted. The cases need not know: `serveCore`
// changes both files alike, and `openWith` answers what is asked for.

import { readFileSync } from 'node:fs';
import { expect, type Page, type Route } from '@playwright/test';
import { boardFile } from '../extractor/board-file.ts';
import { boardProjection, boardRecent } from '../ledger/board-view.ts';
import { replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { Core } from '../shared/model.ts';
import { RECENT } from '../src/data/live.ts';

export const BUILD = 'a'.repeat(40);
export const mark = (n: number) => `${'0'.repeat(16)}.${n}`;
/** The query of a page that holds `seq` and the n-th mark. */
export const after = (seq: number, n = 1) => `?after=${seq}&mark=${mark(n)}`;
/** The query of a load from the top that wants the board's part alone. */
export const BOARD = '?view=board';

const spec = JSON.parse(readFileSync(new URL('../tests/fixtures/ledger/spec.json', import.meta.url), 'utf8')) as LedgerSpec;

/** What the server has of the ledger, and the topics. */
export interface Held { events: readonly LedgerEvent[]; topics?: Record<string, unknown> }

/** The one request a page has waiting. */
export class Channel {
  /** How many requests the page has made. */
  count = 0;
  /** With it the channel answers by itself the loads from the top, and the request for the last events after one. A case that has sent more says so here. */
  held: Held | undefined;
  private waiting: Route | undefined;

  async open(page: Page) {
    await page.route(url => url.pathname.endsWith('/api/live'), route => {
      this.count++;
      const given = this.given(new URL(route.request().url()).search);
      this.waiting = given ? undefined : route;
      return given && route.fulfill({ json: given });
    });
  }

  private given(query: string): object | undefined {
    if (!this.held) return undefined;
    const { events, topics = {} } = this.held;
    const { seq, hash, at } = events.at(-1)!;
    const from = Math.max(0, seq - RECENT);
    if (query === after(from)) return { build: BUILD, mark: mark(1), topics: {}, events: events.slice(from) };
    if (query !== '' && query !== BOARD) return undefined;
    const top = { build: BUILD, mark: mark(1), topics, seq, hash, at, spec }, projection = replay(spec, events);
    return query === '' ? { ...top, projection } : { ...top, projection: boardProjection(projection), recent: boardRecent(events) };
  }

  private query(): string {
    return this.waiting ? new URL(this.waiting.request().url()).search : 'no request';
  }

  /** Once the page has made a request with this query ('' loads from the top, a phone's of the board's part too), which goes on waiting. */
  async waits(query: string): Promise<void> {
    await expect.poll(() => (query === '' && this.query() === BOARD ? '' : this.query())).toBe(query);
  }

  /** That request; the case answers it. */
  async asked(query: string): Promise<Route> {
    await this.waits(query);
    const route = this.waiting!;
    this.waiting = undefined;
    return route;
  }
}

/** Serve the bundle as `change` makes it, core.json and the board's file of it. */
export async function serveCore(page: Page, change: (core: Core) => Core): Promise<void> {
  for (const [file, made] of [['core.json', change], ['docs/board.json', (core: Core) => boardFile(change(core))]] as const) {
    await page.route(`**/data/${file}`, async route => {
      const response = await route.fetch({ url: route.request().url().replace(file, 'core.json') });
      await route.fulfill({ response, json: made((await response.json()) as Core) });
    });
  }
}

/** What a page is served: a ledger of the case's own, the topics, and the bundle as `core` changes it. */
export interface Served extends Held { core?: (core: Core) => Core }

/** The page at `path` once it holds the ledger and the last events, as many as the page asks for. */
export async function openWith(page: Page, path: string, { core = c => c, ...held }: Served): Promise<Channel> {
  await serveCore(page, core);
  const channel = new Channel();
  channel.held = held;
  await channel.open(page);
  await page.goto(path);
  await channel.waits(after(held.events.at(-1)!.seq));
  return channel;
}
