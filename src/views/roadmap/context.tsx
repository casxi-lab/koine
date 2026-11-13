// Shared roadmap context: model, layout, state view (as-of), URL params and actions.

import { createContext, useContext } from 'react';
import type { Atlas } from '@/data';
import type { StateView } from './asOf';
import type { RoadmapLayout } from './geometry';
import type { EdgeGroup, RoadEdge, RoadmapModel } from './model';
import type { ChangeLayer } from './period';
import type { RoadmapParams } from './state';

export interface RoadmapContextValue {
  atlas: Atlas;
  model: RoadmapModel;
  layout: RoadmapLayout;
  view: StateView;
  params: RoadmapParams;
  update: (patch: Record<string, string | null>) => void;
  select: (cardId?: string) => void;
  pinEdge: (edgeId?: string) => void;
  /** Open the edge list (optionally scrolled to an edge). */
  showEdges: (open: boolean, edgeId?: string) => void;
  toggleGroup: (g: EdgeGroup) => void;
  /** Pan the canvas so a card is visible (keyboard focus). */
  reveal?: (cardId: string) => void;
  /** The change layer (period, attributed changes); its `changes` is undefined while the timeline
   *  loads or when the layer is off (?chg=0). */
  changes?: ChangeLayer;
}

export const RoadmapContext = createContext<RoadmapContextValue | null>(null);

export function useRoadmap(): RoadmapContextValue {
  const v = useContext(RoadmapContext);
  if (!v) throw new Error('useRoadmap() outside <RoadmapContext>');
  return v;
}

// ------------------------------------------------------------------------------------------------
// Edge styles: neutral inks only (project hue is identity, status colours are state). Kinds differ
// by dash pattern, width, corner radius and arrowhead; the legend shows each sample.

export interface EdgeStroke {
  color: string;
  width: number;
  dash?: string;
  opacity: number;
}

export function edgeStroke(e: Pick<RoadEdge, 'group' | 'count' | 'structured' | 'floating' | 'dropped' | 'timing' | 'constrains'>): EdgeStroke {
  const byCount = (n: number) => Math.min(1.25 + Math.sqrt(n) * 0.75, 4.5);
  switch (e.group) {
    case 'seq':
      return { color: 'var(--ink-3)', width: 1.25, opacity: 0.85, dash: e.floating ? '3 3' : undefined };
    case 'pair':
      return { color: 'var(--ink-2)', width: 1.5, opacity: 0.9, dash: '6 4' };
    case 'prereq':
      return { color: 'var(--ink-2)', width: 1.6, opacity: e.timing ? 0.7 : 0.85, dash: e.dropped ? '2 3' : e.timing ? '5 4' : undefined };
    case 'lock':
      return { color: 'var(--ink-1)', width: 2, opacity: 0.8, dash: e.dropped ? '2 3' : undefined };
    case 'crit':
      return {
        color: 'var(--ink-2)',
        width: byCount(e.count),
        opacity: e.structured > 0 ? 0.6 : 0.42,
        dash: e.structured > 0 && !e.dropped ? undefined : '1 4',
      };
    case 'scope':
      // 示意: dash-dot, thinner than table prerequisites; solid-dash only when ranked on request.
      return {
        color: 'var(--ink-2)',
        width: Math.min(1.1 + Math.sqrt(e.count) * 0.45, 3.2),
        opacity: 0.62,
        dash: e.dropped ? '2 3' : e.constrains ? '7 3' : '7 3 1.5 3',
      };
    case 'handoff':
    case 'ref':
      return { color: 'var(--ink-3)', width: byCount(e.count) - 0.25, opacity: 0.55, dash: '1 4' };
  }
}

/** Short kind word for badges ("判据 ×4"). */
export function shortEdgeLabel(e: RoadEdge): string {
  switch (e.group) {
    case 'pair':
      return '配对';
    case 'prereq':
      if (e.timing) return '时点';
      return e.count > 1 ? `前提 ×${e.count}` : '前提';
    case 'lock':
      return '锁定';
    case 'crit':
      return `判据 ×${e.count}`;
    case 'scope':
      return `目标全集 ×${e.count}`;
    case 'handoff':
      return `${e.kind === 'takes-over' ? '承接' : '移交'} ×${e.count}`;
    case 'ref':
      return e.prose ? `正文判据 ×${e.count}` : e.supplies ? `供给 ×${e.count}` : e.scope ? `目标全集引用 ×${e.count}` : `引用 ×${e.count}`;
    default:
      return e.label;
  }
}

/** Arrowhead triangle at `tip` pointing along `angle`. */
export function arrowPath(tip: { x: number; y: number; angle: number }, size = 7): string {
  const { x, y, angle } = tip;
  const back = { x: x - Math.cos(angle) * size, y: y - Math.sin(angle) * size };
  const nx = -Math.sin(angle) * (size * 0.5);
  const ny = Math.cos(angle) * (size * 0.5);
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M${f(x)},${f(y)} L${f(back.x + nx)},${f(back.y + ny)} L${f(back.x - nx)},${f(back.y - ny)} Z`;
}
