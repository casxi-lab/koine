// View state of the list pages in the URL search params, so every filtered / sorted / grouped view
// is a shareable link. One param per control; defaults are left out of the URL. Other params
// (`asof`, `theme`) are preserved by every write.
//
// All writes of one event go through a single setSearchParams call (useUrlUpdate), because several
// functional updates in one tick would each start from the same render-time params.

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

export type ParamUpdate = (p: URLSearchParams) => void;

/** Apply several param changes at once (replace history entry, keep scroll). */
export function useUrlUpdate(): (fn: ParamUpdate) => void {
  const [, setParams] = useSearchParams();
  return useCallback(
    (fn: ParamUpdate) =>
      setParams(
        prev => {
          const next = new URLSearchParams(prev);
          fn(next);
          return next;
        },
        { replace: true, preventScrollReset: true },
      ),
    [setParams],
  );
}

/** Set or delete one param (the default value deletes it). */
export function writeParam(p: URLSearchParams, key: string, value: string | undefined, fallback = '') {
  if (value === undefined || value === fallback || value === '') p.delete(key);
  else p.set(key, value);
}

/** A string param restricted to `allowed` (when given), with a default. */
export function useStringParam<T extends string>(key: string, fallback: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [params] = useSearchParams();
  const update = useUrlUpdate();
  const raw = params.get(key);
  const value = raw !== null && raw !== '' && (!allowed || (allowed as readonly string[]).includes(raw)) ? (raw as T) : fallback;
  const set = useCallback((v: T) => update(p => writeParam(p, key, v, fallback)), [update, key, fallback]);
  return [value, set];
}

/** A comma-separated list param ("krepi,kalyx"). */
export function useListParam(key: string): [string[], (v: string[]) => void] {
  const [params] = useSearchParams();
  const update = useUrlUpdate();
  const raw = params.get(key) ?? '';
  const value = useMemo(() => (raw ? raw.split(',').filter(Boolean) : []), [raw]);
  const set = useCallback((v: string[]) => update(p => writeParam(p, key, v.join(','))), [update, key]);
  return [value, set];
}

/** A boolean flag param ("1" when on). */
export function useFlagParam(key: string): [boolean, (v: boolean) => void] {
  const [params] = useSearchParams();
  const update = useUrlUpdate();
  const value = params.get(key) === '1';
  const set = useCallback((v: boolean) => update(p => writeParam(p, key, v ? '1' : undefined)), [update, key]);
  return [value, set];
}

/** Remove every listed param (the "清除筛选" action). */
export function useResetParams(keys: readonly string[]): () => void {
  const update = useUrlUpdate();
  return useCallback(() => update(p => keys.forEach(k => p.delete(k))), [update, keys]);
}

/** Sort state "key" / "-key" (descending) in one param. */
export interface SortState<K extends string> {
  key: K;
  desc: boolean;
}

export function useSortParam<K extends string>(fallback: SortState<K>, allowed: readonly K[], param = 'sort'): [SortState<K>, (s: SortState<K>) => void] {
  const [params] = useSearchParams();
  const update = useUrlUpdate();
  const raw = params.get(param) ?? '';
  const desc = raw.startsWith('-');
  const key = (desc ? raw.slice(1) : raw) as K;
  const value = useMemo<SortState<K>>(
    () => (allowed.includes(key) ? { key, desc } : fallback),
    [key, desc, fallback.key, fallback.desc],
  );
  const set = useCallback(
    (s: SortState<K>) => {
      const enc = `${s.desc ? '-' : ''}${s.key}`;
      const def = `${fallback.desc ? '-' : ''}${fallback.key}`;
      update(p => writeParam(p, param, enc, def));
    },
    [update, param, fallback.key, fallback.desc],
  );
  return [value, set];
}

/** Next sort when a column header is clicked: asc → desc → back to the default. */
export function cycleSort<K extends string>(cur: SortState<K>, key: K, fallback: SortState<K>, firstDesc = false): SortState<K> {
  if (cur.key !== key) return { key, desc: firstDesc };
  if (cur.desc === firstDesc) return { key, desc: !firstDesc };
  return fallback;
}
