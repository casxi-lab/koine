// Scroll position of the virtualized lists across list → entity → back.
//
// The shell's <ScrollRestoration> restores the window position before a virtualized list has its
// full height (the data gate and the lazily loaded page render later), so the browser clamps it to
// 0 and nothing retries. Each list therefore remembers the window position per location (path +
// search, the shell's restoration key) and list, with the virtualizer's measured rows, and when the
// location is entered again — by a history step (back / forward / reload) or by a link, as the
// shell does for every other page — it hands the rows back to the virtualizer, so the page has the
// same height and the rows the same places, then scrolls to the position once the page is tall
// enough. It keeps the position for a moment while late content (charts, fonts) settles, and stops
// as soon as the reader scrolls, taps or types. URL replacements (filters, sort) never restore.

import type { VirtualItem, Virtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';

export interface SavedScroll {
  /** window.scrollY when the reader left. */
  y: number;
  /** Measured rows of the virtualizer (`takeSnapshot()`), for `initialMeasurementsCache`. */
  items?: VirtualItem[];
  /** Read from sessionStorage (an earlier document of this tab): used on reload or back only. */
  stored?: boolean;
}

const STORAGE_KEY = 'atlas:list-scroll';
const KEEP = 40;
/** How long a restored position is held against late layout shifts. */
const HOLD_MS = 1500;

let saved: Map<string, SavedScroll> | undefined;

function memory(): Map<string, SavedScroll> {
  if (saved) return saved;
  saved = new Map();
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as [string, number][]) : [];
    for (const [k, y] of list) if (typeof k === 'string' && Number.isFinite(y)) saved.set(k, { y, stored: true });
  } catch {
    // Storage unavailable or corrupt: positions live for this document only.
  }
  window.addEventListener('pagehide', persist);
  return saved;
}

function persist() {
  if (!saved) return;
  try {
    const list = [...saved].slice(-KEEP).map(([k, s]) => [k, Math.round(s.y)]);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable: nothing to keep.
  }
}

const log = (...a: unknown[]) => {
  const w = window as unknown as { __scroll?: unknown[] };
  (w.__scroll ??= []).push([Math.round(performance.now()), ...a]);
};

function remember(key: string, s: SavedScroll) {
  log('remember', key, s.y, s.items?.length ?? null);
  const m = memory();
  m.delete(key);
  m.set(key, s);
  if (m.size > KEEP * 2) m.delete(m.keys().next().value!);
}

/** The document itself was reloaded or reached by back/forward (not a fresh navigation). */
function documentRevisited(): boolean {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload' || nav?.type === 'back_forward';
  } catch {
    return false;
  }
}

/** Storage key of a list on the current location. */
function useListKey(listId: string): string {
  const { pathname, search } = useLocation();
  return `${pathname}${search}#${listId}`;
}

/**
 * Position to restore for this list, read once when it mounts: when the location is entered by a
 * history step (POP) or a link (PUSH), as <ScrollRestoration> keyed by path and search does for the
 * other pages; never on a replacement (REPLACE: filters and sort rewrite the URL in place).
 * Positions kept from an earlier document of the tab count on reload and back / forward only.
 * Pass `items` as `initialMeasurementsCache` and `y` as `initialOffset` of the virtualizer.
 */
export function useSavedScroll(listId: string): SavedScroll | undefined {
  const key = useListKey(listId);
  const nav = useNavigationType();
  const [target] = useState(() => {
    const s = memory().get(key);
    log('mount', key, nav, s?.y ?? null, s?.stored ?? null, s?.items?.length ?? null);
    if (nav === 'REPLACE') return undefined;
    if (!s || s.y <= 0 || (s.stored && !documentRevisited())) return undefined;
    return s;
  });
  return target;
}

/**
 * Record the window position of this list while it is shown, and restore `target` (from
 * useSavedScroll) once the page is tall enough.
 */
export function useScrollMemory(v: Virtualizer<Window, Element>, listId: string, target: SavedScroll | undefined) {
  const key = useListKey(listId);
  const vRef = useRef(v);
  vRef.current = v;

  // Record: on every scroll, and with the measured rows when the list goes away (layout cleanup
  // runs before the next page resets the scroll position).
  useLayoutEffect(() => {
    let frame = 0;
    log('record on', key, window.scrollY);
    const read = () => {
      frame = 0;
      remember(key, { y: window.scrollY });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      log('record off', key, window.scrollY, document.documentElement.scrollHeight);
      remember(key, { y: window.scrollY, items: vRef.current.takeSnapshot() });
    };
  }, [key]);

  // Restore once, on mount.
  useLayoutEffect(() => {
    log('restore on', target?.y ?? null, window.scrollY, document.documentElement.scrollHeight);
    if (!target || target.y <= 0) return;
    const y = target.y;
    const started = performance.now();
    let frame = 0;
    let done = false;
    let n = 0;
    const stop = (e?: unknown) => {
      if (!done) log('stop', e instanceof Event ? e.type : e === undefined ? 'cleanup or late' : String(e), n, window.scrollY, document.documentElement.scrollHeight);
      done = true;
      cancelAnimationFrame(frame);
      for (const t of INPUT_EVENTS) window.removeEventListener(t, stop, true);
    };
    for (const t of INPUT_EVENTS) window.addEventListener(t, stop, { capture: true, passive: true });
    const tick = () => {
      if (done) return;
      if (n++ < 3) log('tick', window.scrollY, document.documentElement.scrollHeight);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      const late = performance.now() - started > HOLD_MS;
      // The page is tall enough (or, at the end, as close as it gets: the list may have shrunk).
      const to = room >= y - 1 ? y : late ? Math.max(0, room) : undefined;
      if (to !== undefined && Math.abs(window.scrollY - to) > 1) window.scrollTo({ top: to, behavior: 'instant' });
      if (late) return stop();
      frame = requestAnimationFrame(tick);
    };
    tick();
    return stop;
    // Mount only: the target is read once.
  }, [target]);
}

const INPUT_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
