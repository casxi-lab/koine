// What a reader opened on a page, as he finds it when he comes back from another one: kept by the page and its place in the
// history of the tab, until the tab is loaded again. A page has one such state, and one more for each `part` it names.

import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';

const kept = new Map<string, unknown>();

export function useKept<T>(initial: T, part = ''): [T, (next: T) => void] {
  const { key, pathname } = useLocation();
  // The first page of a tab has the same key on every path.
  const at = `${key} ${pathname} ${part}`;
  const [value, setValue] = useState(() => (kept.has(at) ? (kept.get(at) as T) : initial));
  const keep = useCallback((next: T) => {
    kept.set(at, next);
    setValue(() => next);
  }, [at]);
  return [value, keep];
}
