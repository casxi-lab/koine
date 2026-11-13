// Scroll restoration for the window-virtualized event feed (browser back / forward / reload).
//
// React Router's <ScrollRestoration> restores the window before the feed's virtualizer has
// mounted, and the window virtualizer then writes its own initial offset (the scroll position at
// mount, i.e. the top of the entity page just left), so returning from an entity landed at row 1.
// The feed therefore keeps its scroll offset and its measured row sizes per history entry in
// sessionStorage, and on a POP navigation mounts the virtualizer with them (`initialOffset` and
// `initialMeasurementsCache`, TanStack Virtual's takeSnapshot round trip): the list has its
// earlier height at once and the same row is under the top bar again.

import type { VirtualItem } from '@tanstack/react-virtual';

const PREFIX = 'casxi-atlas.feed-scroll:';
const INDEX = 'casxi-atlas.feed-scroll';
/** Entries kept (one per history entry that left the feed). */
const MAX_ENTRIES = 24;

export interface FeedScroll {
  /** window.scrollY when the feed was left. */
  y: number;
  /** Measured row sizes by row key. */
  sizes: [key: string, size: number][];
}

/** Storage key of a history entry: React Router's location key plus the URL it showed. */
export function feedScrollKey(loc: { key: string; pathname: string; search: string }): string {
  return `${loc.key}|${loc.pathname}${loc.search}`;
}

function session(): Storage | undefined {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function readFeedScroll(key: string): FeedScroll | undefined {
  try {
    const raw = session()?.getItem(PREFIX + key);
    if (!raw) return undefined;
    const v = JSON.parse(raw) as FeedScroll;
    return typeof v?.y === 'number' && Array.isArray(v.sizes) ? v : undefined;
  } catch {
    return undefined;
  }
}

export function writeFeedScroll(key: string, value: FeedScroll) {
  const s = session();
  if (!s) return;
  try {
    const index: string[] = JSON.parse(s.getItem(INDEX) ?? '[]');
    const next = [...index.filter(k => k !== key), key];
    for (const old of next.splice(0, Math.max(0, next.length - MAX_ENTRIES))) s.removeItem(PREFIX + old);
    s.setItem(PREFIX + key, JSON.stringify(value));
    s.setItem(INDEX, JSON.stringify(next));
  } catch {
    // Storage full or unavailable: back navigation starts at the top, as before.
  }
}

/** Compact snapshot of the measured rows. */
export function sizesOf(items: VirtualItem[]): FeedScroll['sizes'] {
  return items.map(it => [String(it.key), Math.round(it.size * 10) / 10]);
}

/** The snapshot as TanStack Virtual's `initialMeasurementsCache` (only key and size are read). */
export function measurementsOf(sizes: FeedScroll['sizes']): VirtualItem[] {
  return sizes.map(([key, size], index) => ({ key, size, index, start: 0, end: size, lane: 0 }));
}
