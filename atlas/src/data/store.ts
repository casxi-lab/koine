// UI state shared across pages (zustand). Facts never live here: only what the reader selected.

import { create } from 'zustand';
import type { Day, EntityId } from '@shared/model';

export interface UiState {
  /** Entity selected in the current view (graphs, lists); drives side panels and highlights. */
  selection?: EntityId;
  setSelection: (id?: EntityId) => void;

  /**
   * "As of" day for time travel. Undefined means the latest bundle state. Pages read it and
   * re-evaluate statuses from statusHistory (semantics are implemented by the pages).
   */
  asOf?: Day;
  setAsOf: (day?: Day) => void;

  /** Per-view filters, keyed by view (e.g. "tasks", "graph"). Values are view-defined. */
  filters: Record<string, Record<string, unknown>>;
  setFilter: (view: string, key: string, value: unknown) => void;
  resetFilters: (view: string) => void;

  /** Command palette. */
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;

  /** Recently opened entities (most recent first, in memory only). */
  recent: EntityId[];
  pushRecent: (id: EntityId) => void;
}

export const useUi = create<UiState>(set => ({
  selection: undefined,
  setSelection: selection => set({ selection }),
  asOf: undefined,
  setAsOf: asOf => set({ asOf }),
  filters: {},
  setFilter: (view, key, value) =>
    set(s => ({ filters: { ...s.filters, [view]: { ...s.filters[view], [key]: value } } })),
  resetFilters: view =>
    set(s => {
      const next = { ...s.filters };
      delete next[view];
      return { filters: next };
    }),
  paletteOpen: false,
  setPaletteOpen: paletteOpen => set({ paletteOpen }),
  recent: [],
  pushRecent: id => set(s => ({ recent: [id, ...s.recent.filter(r => r !== id)].slice(0, 12) })),
}));

/** Filter value of a view with a default. */
export function useFilter<T>(view: string, key: string, fallback: T): [T, (v: T) => void] {
  const value = useUi(s => s.filters[view]?.[key]) as T | undefined;
  const setFilter = useUi(s => s.setFilter);
  return [value === undefined ? fallback : value, (v: T) => setFilter(view, key, v)];
}
