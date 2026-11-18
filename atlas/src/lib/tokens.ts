// Colour tokens, generated from shared/config.ts (the single presentation source) and injected as
// CSS custom properties before the first render. index.css maps them into Tailwind's theme
// (bg-surface, text-ink-2, …) and derives washes and hairlines from them with color-mix().
//
// Dark mode is a selected set (config's dark steps and INK.dark), not an inversion.

import { INK, PROJECTS, STATUS_COLORS } from '@shared/config';

type Mode = 'light' | 'dark';

/**
 * In-progress step of the status scale. STATUS_COLORS has no step for work that is under way, so
 * the site uses a lighter step of the `good` hue (a meter: done → under way → not started).
 * Validated with the dataviz validator as the sequence good / in progress / critical: CVD ΔE ≥ 15
 * and normal-vision ΔE ≥ 15.5 against `good` in both modes. On the light surface it is below 3:1
 * (1.9:1), so it never carries meaning alone: progress bars always carry the "n/m" label, a
 * legend or tooltip, and status icons use shape + label.
 */
export const ACTIVE_STEP: Record<Mode, string> = { light: '#7fcc7f', dark: '#76c876' };

/**
 * Muted text (--ink-3: dates, counts, hints, placeholders, mostly 10–13 px). Darker than config's
 * `muted` step (#898781: 3.5:1 on the light surface) so small text meets WCAG AA 4.5:1 on the
 * surface, the plane and both washes: light #6b6963 is 5.35:1 on #fcfcfb, 5.21:1 on #f9f9f7, 4.86:1
 * on --wash and 4.52:1 on --wash-strong; dark #9a9891 is 6.0:1 on #1a1a19, 6.7:1 on #0d0d0d, 5.2:1
 * on --wash and 4.5:1 on --wash-strong, and stays clearly below --ink-2 (#c3c2b7).
 */
export const MUTED_TEXT: Record<Mode, string> = { light: '#6b6963', dark: '#9a9891' };

function vars(mode: Mode): Record<string, string> {
  const ink = INK[mode];
  const v: Record<string, string> = {
    '--plane': ink.plane,
    '--surface': ink.surface,
    '--ink-1': ink.primary,
    '--ink-2': ink.secondary,
    '--ink-3': MUTED_TEXT[mode],
    '--grid': ink.grid,
    '--axis': ink.axis,
    // Unfilled part of meters and progress bars: one step off the surface.
    '--track': mode === 'light' ? ink.grid : ink.axis,
    '--st-good': STATUS_COLORS.good,
    '--st-active': ACTIVE_STEP[mode],
    '--st-warning': STATUS_COLORS.warning,
    '--st-serious': STATUS_COLORS.serious,
    '--st-critical': STATUS_COLORS.critical,
    // Status text (rare: values that must read as a status in running text).
    '--st-good-ink': mode === 'light' ? '#006300' : STATUS_COLORS.good,
    '--st-critical-ink': mode === 'light' ? STATUS_COLORS.critical : '#e66767',
  };
  for (const p of PROJECTS) {
    v[`--p-${p.id}`] = p.color[mode];
    v[`--p-${p.id}-ink`] = p.ink[mode];
  }
  return v;
}

const block = (sel: string, mode: Mode) =>
  `${sel}{color-scheme:${mode};${Object.entries(vars(mode)).map(([k, val]) => `${k}:${val}`).join(';')}}`;

export function tokenCss(): string {
  return [block(':root', 'light'), block(":root[data-theme='dark']", 'dark')].join('\n');
}

export function injectTokens(doc: Document = document) {
  const id = 'atlas-tokens';
  let el = doc.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement('style');
    el.id = id;
    doc.head.prepend(el);
  }
  el.textContent = tokenCss();
}

/** CSS colour expression of a project's hue (falls back to the neutral muted ink). */
export function projectColor(project?: string): string {
  return project && PROJECTS.some(p => p.id === project) ? `var(--p-${project})` : 'var(--ink-3)';
}
