import { useSyncExternalStore } from 'react';

/** Subscribe to a CSS media query. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    cb => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', cb);
      return () => mql.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Desktop layout (sidebar, side panels) from 768 px; phones get the bottom navigation and sheets. */
export const DESKTOP = '(min-width: 768px)';
export const useIsDesktop = () => useMediaQuery(DESKTOP);

/** True when the primary pointer can hover (hover cards make sense). */
export const useCanHover = () => useMediaQuery('(hover: hover) and (pointer: fine)');
