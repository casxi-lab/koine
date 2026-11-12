// Per-canvas interaction state (hover, highlighted neighbourhood) and display flags. One store per
// canvas instance, so the page graph and embedded neighbourhood graphs never share hover state.

import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import type { Direction } from './layout';
import type { GraphModel } from './model';

export interface Hover {
  kind: 'node' | 'edge';
  id: string;
  /** Pointer position (viewport px) for the tooltip. */
  x: number;
  y: number;
}

export interface Highlight {
  origin: string;
  nodes: Set<string>;
  edges: Set<string>;
}

export interface GraphUiState {
  hover?: Hover;
  highlight?: Highlight;
  setHover: (h?: Hover) => void;
  setHighlight: (h?: Highlight) => void;
}

export function createGraphUi(): StoreApi<GraphUiState> {
  return createStore<GraphUiState>(set => ({
    hover: undefined,
    highlight: undefined,
    setHover: hover => set({ hover }),
    setHighlight: highlight => set({ highlight }),
  }));
}

export const GraphUiContext = createContext<StoreApi<GraphUiState> | null>(null);

export function useGraphUi<T>(pick: (s: GraphUiState) => T): T {
  const store = useContext(GraphUiContext);
  if (!store) throw new Error('useGraphUi() outside a graph canvas');
  return useStore(store, pick);
}

/** 'on' when the node is in the highlighted neighbourhood, 'off' when another one is, else 'none'. */
export function useNodeEmphasis(id: string): 'on' | 'off' | 'none' {
  return useGraphUi(s => (s.highlight ? (s.highlight.nodes.has(id) ? 'on' : 'off') : 'none'));
}

export function useEdgeEmphasis(id: string): 'on' | 'off' | 'none' {
  return useGraphUi(s => (s.highlight ? (s.highlight.edges.has(id) ? 'on' : 'off') : 'none'));
}

export interface GraphDisplay {
  model: GraphModel;
  dir: Direction;
  chain: boolean;
  queue: boolean;
  compact: boolean;
  selected?: string;
  /** Embedded canvases navigate on click; the page canvas selects. */
  embedded: boolean;
  onToggleCollapse?: (milestone: string) => void;
}

export const GraphDisplayContext = createContext<GraphDisplay | null>(null);

export function useGraphDisplay(): GraphDisplay {
  const d = useContext(GraphDisplayContext);
  if (!d) throw new Error('useGraphDisplay() outside a graph canvas');
  return d;
}
