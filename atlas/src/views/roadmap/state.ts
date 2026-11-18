// Roadmap view state. Shareable state (view mode, search, selection, toggles, visible edge kinds,
// the change layer: ?chg=0 hides it, ?only=1 shows only changed cards; its period uses the
// timeline's parameters ?p= / ?since= / ?from=&to= / ?pra=&prb=) lives in the URL; transient
// hover/focus lives in a small store so a hover re-renders only the cards and edges whose
// emphasis changes.

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { create } from 'zustand';
import { useIsDesktop } from '@/lib/media';
import { DEFAULT_GROUPS, EDGE_GROUPS, type EdgeGroup, type RoadmapModel, type RoadmapOptions } from './model';

export type ViewMode = 'graph' | 'list';

export interface RoadmapParams {
  view: ViewMode;
  q: string;
  /** Selected card (version / project id). */
  sel?: string;
  /** Pinned edge id. */
  edge?: string;
  /** Edge list panel open. */
  edgesPanel: boolean;
  options: RoadmapOptions;
  stages: boolean;
  groups: Set<EdgeGroup>;
  /** Change layer (变/新 badges and notes for the period) shown. */
  changes: boolean;
  /** Only changed cards (dims the others on the canvas, hides them in the list). */
  onlyChanges: boolean;
}

const flag = (v: string | null, fallback: boolean) => (v === null ? fallback : v === '1');

export function useRoadmapParams(): [RoadmapParams, (patch: Record<string, string | null>) => void] {
  const [sp, setSp] = useSearchParams();
  const desktop = useIsDesktop();
  const raw = sp.toString();
  const params = useMemo<RoadmapParams>(() => {
    const p = new URLSearchParams(raw);
    const v = p.get('view');
    const edges = p.get('edges');
    const groups = new Set<EdgeGroup>(
      edges === null ? DEFAULT_GROUPS : (edges.split(',').filter(g => (EDGE_GROUPS as string[]).includes(g)) as EdgeGroup[]),
    );
    return {
      view: v === 'list' || v === 'graph' ? v : desktop ? 'graph' : 'list',
      q: p.get('q') ?? '',
      sel: p.get('sel') ?? undefined,
      edge: p.get('edge') ?? undefined,
      edgesPanel: p.get('panel') === 'edges',
      options: {
        future: flag(p.get('future'), true),
        frozen: flag(p.get('frozen'), true),
        repos: flag(p.get('repos'), false),
        segments: flag(p.get('seg'), true),
        scopeRank: flag(p.get('scoperank'), false),
      },
      stages: flag(p.get('stages'), true),
      groups,
      changes: flag(p.get('chg'), true),
      onlyChanges: flag(p.get('chg'), true) && flag(p.get('only'), false),
    };
  }, [raw, desktop]);
  const update = useCallback(
    (patch: Record<string, string | null>) =>
      setSp(
        prev => {
          const n = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === null) n.delete(k);
            else n.set(k, v);
          }
          return n;
        },
        { replace: true },
      ),
    [setSp],
  );
  return [params, update];
}

/** URL value for the set of visible edge groups (null when it is the default). */
export function groupsParam(groups: Set<EdgeGroup>): string | null {
  const list = EDGE_GROUPS.filter(g => groups.has(g));
  const def = EDGE_GROUPS.filter(g => DEFAULT_GROUPS.includes(g));
  return list.join(',') === def.join(',') ? null : list.join(',');
}

// ------------------------------------------------------------------------------------------------

export type Hover = { kind: 'card' | 'edge'; id: string } | undefined;

interface FocusState {
  hover: Hover;
  setHover: (h: Hover) => void;
  /** Clear the hover only if it is still `h` (a blur arrives after another element took the hover). */
  releaseHover: (h: NonNullable<Hover>) => void;
  /** Emphasised cards and edges (undefined: nothing in focus). */
  focus?: { cards: Set<string>; edges: Set<string> };
  /** Cards matching the search (undefined: no search). */
  matches?: Set<string>;
  setDerived: (focus: FocusState['focus'], matches: FocusState['matches']) => void;
}

export const useFocusStore = create<FocusState>(set => ({
  hover: undefined,
  setHover: hover => set({ hover }),
  releaseHover: h => set(s => (s.hover?.kind === h.kind && s.hover.id === h.id ? { hover: undefined } : s)),
  focus: undefined,
  matches: undefined,
  setDerived: (focus, matches) => set({ focus, matches }),
}));

export function cardDimmed(s: FocusState, id: string): boolean {
  if (s.focus) return !s.focus.cards.has(id);
  if (s.matches) return !s.matches.has(id);
  return false;
}

export function edgeEmphasis(s: FocusState, id: string, from: string, to: string): 'hl' | 'dim' | 'none' {
  if (s.focus) return s.focus.edges.has(id) ? 'hl' : 'dim';
  if (s.matches) return s.matches.has(from) && s.matches.has(to) ? 'none' : 'dim';
  return 'none';
}

/** Cards and edges in focus for a hovered card / edge, else the selected card. */
export function computeFocus(
  model: RoadmapModel, groups: Set<EdgeGroup>, hover: Hover, sel: string | undefined, pinnedEdge: string | undefined,
): FocusState['focus'] {
  const edgeFocus = (id: string) => {
    const e = model.edgeById.get(id);
    if (!e) return undefined;
    return { cards: new Set([e.fromCard, e.toCard]), edges: new Set([e.id]) };
  };
  const cardFocus = (id: string) => {
    if (id.startsWith('stage:')) {
      const track = model.stages.find(t => `stage:${t.stage.id}` === id);
      return track ? { cards: new Set(track.cards), edges: new Set<string>() } : undefined;
    }
    if (!model.cardById.has(id)) return undefined;
    const cards = new Set([id]);
    const edges = new Set<string>();
    for (const e of model.edges) {
      if (!groups.has(e.group)) continue;
      if (e.fromCard === id || e.toCard === id) {
        edges.add(e.id);
        cards.add(e.fromCard);
        cards.add(e.toCard);
      }
    }
    return { cards, edges };
  };
  if (hover?.kind === 'edge') return edgeFocus(hover.id);
  if (hover?.kind === 'card') return cardFocus(hover.id);
  if (pinnedEdge) return edgeFocus(pinnedEdge);
  if (sel) return cardFocus(sel);
  return undefined;
}

/** Cards matching a search query (title, version, theme, contents, checkpoints, milestones). */
export function searchCards(model: RoadmapModel, q: string, text: (cardId: string) => string): Set<string> | undefined {
  const needle = q.trim().toLowerCase();
  if (!needle) return undefined;
  const terms = needle.split(/\s+/);
  const out = new Set<string>();
  for (const c of model.cards) {
    const t = text(c.id).toLowerCase();
    if (terms.every(term => t.includes(term))) out.add(c.id);
  }
  return out;
}
