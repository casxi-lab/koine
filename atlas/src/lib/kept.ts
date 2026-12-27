// What a reader opened on a page, as he finds it when he comes back from another one: kept by the page's place in the
// history of the tab, until the tab is loaded again. A page has one such state.

import { useState } from 'react';
import { useLocation } from 'react-router';

const kept = new Map<string, unknown>();

export function useKept<T>(initial: T): [T, (next: T) => void] {
  const { key } = useLocation();
  const [value, setValue] = useState(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  return [value, next => {
    kept.set(key, next);
    setValue(next);
  }];
}
