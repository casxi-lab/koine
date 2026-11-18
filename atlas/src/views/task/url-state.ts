// View state in the URL search params (shareable links): one param per control, defaults left out.

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

/** A string-valued search param with a default; writing the default removes it. */
export function useParamState<T extends string>(key: string, fallback: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw !== null && (!allowed || (allowed as readonly string[]).includes(raw)) ? (raw as T) : fallback;
  const set = useCallback(
    (v: T) => {
      setParams(
        prev => {
          const next = new URLSearchParams(prev);
          if (v === fallback) next.delete(key);
          else next.set(key, v);
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setParams, key, fallback],
  );
  return [value, set];
}

/** A numeric search param (e.g. the selected batch); undefined when absent. */
export function useNumberParam(key: string): [number | undefined, (v: number | undefined) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const n = raw !== null && /^\d+$/.test(raw) ? Number(raw) : undefined;
  const set = useCallback(
    (v: number | undefined) => {
      setParams(
        prev => {
          const next = new URLSearchParams(prev);
          if (v === undefined) next.delete(key);
          else next.set(key, String(v));
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setParams, key],
  );
  return [n, set];
}
