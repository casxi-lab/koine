// Theme preference: system / light / dark. Order of precedence: `?theme=` in the URL (not
// persisted, used by screenshots and shared links), then the stored preference, then the system
// setting. index.html applies the same rules before first paint.

import { create } from 'zustand';
import { INK } from '@shared/config';
import { readStorage, writeStorage } from './storage';

export type ThemePref = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

const KEY = 'casxi-atlas.theme';
const isPref = (v: unknown): v is ThemePref => v === 'system' || v === 'light' || v === 'dark';

function urlOverride(): ThemePref | undefined {
  try {
    const m = /[?&]theme=(light|dark|system)\b/.exec(`${window.location.search}&${window.location.hash}`);
    return m ? (m[1] as ThemePref) : undefined;
  } catch {
    return undefined;
  }
}

const media = () =>
  typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : undefined;

function resolve(pref: ThemePref): Theme {
  if (pref !== 'system') return pref;
  return media()?.matches ? 'dark' : 'light';
}

function apply(theme: Theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', INK[theme].plane);
}

interface ThemeState {
  pref: ThemePref;
  theme: Theme;
  setPref: (pref: ThemePref) => void;
}

const stored = readStorage(KEY);
const initialPref: ThemePref = urlOverride() ?? (isPref(stored) ? stored : 'system');

export const useTheme = create<ThemeState>(set => ({
  pref: initialPref,
  theme: resolve(initialPref),
  setPref: pref => {
    writeStorage(KEY, pref === 'system' ? null : pref);
    const theme = resolve(pref);
    apply(theme);
    set({ pref, theme });
  },
}));

/** Apply the initial theme and follow system changes while the preference is "system". */
export function initTheme() {
  apply(useTheme.getState().theme);
  media()?.addEventListener('change', () => {
    const { pref } = useTheme.getState();
    if (pref !== 'system') return;
    const theme = resolve('system');
    apply(theme);
    useTheme.setState({ theme });
  });
}
