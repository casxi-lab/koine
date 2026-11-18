// Progressive mounting of long lists of heavy blocks (document chunks, ADR decision cards): the
// first `initial` items mount at once, the rest one batch per idle slot, so no single task renders
// the whole list. Callers make `initial` cover the item a deep link (#anchor, ?lines=) points at.

import { useEffect, useLayoutEffect, useState } from 'react';

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
  cancelIdleCallback?: (h: number) => void;
};

/** How many of `total` items to mount now; grows by `step` per idle slot until all are mounted. */
export function useProgressiveCount(total: number, initial: number, step = 1): number {
  const [count, setCount] = useState(() => Math.min(total, initial));
  useLayoutEffect(() => setCount(c => Math.min(total, Math.max(c, initial))), [initial, total]);
  useEffect(() => {
    if (count >= total) return;
    const w = window as IdleWindow;
    const next = () => setCount(c => Math.min(total, c + step));
    if (w.requestIdleCallback) {
      const h = w.requestIdleCallback(next, { timeout: 250 });
      return () => w.cancelIdleCallback?.(h);
    }
    const t = window.setTimeout(next, 16);
    return () => window.clearTimeout(t);
  }, [count, total, step]);
  return count;
}

/** The decoded id a URL hash names ("" when none). */
export function hashId(hash: string): string {
  if (!hash) return '';
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return hash.slice(1);
  }
}
