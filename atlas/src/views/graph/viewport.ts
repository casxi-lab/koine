// Opening view of the dependency graph (GraphCanvas): readable text first.
//
// Node text is set at 11.5–12 px, so below READ_ZOOM it reads at under 11 px on screen. A scope
// therefore opens on the whole graph only when the whole graph is readable; otherwise at a readable
// zoom on the work in hand: the focus seeds, else the tasks in active slots (下一步), else those in
// progress, else blocked ones, else the unfinished node earliest along the flow. The fit button
// still shows the whole graph; below FAR_ZOOM the nodes switch to their compact form (status, short
// id, progress), whose text stays at 11 px or more down to the fitted zoom of the largest scopes.
//
// Pure (no React, no atlas), so the rules are unit-tested (tests/site/graph-viewport.test.ts).

import type { Box, Direction } from './layout';

/** Zoom at which the 12 px node titles read at 11 px. */
export const READ_ZOOM = 0.92;
/** Upper bound of the opening zoom on a region of a larger graph. */
export const OPEN_MAX_ZOOM = 1;
/** Upper bound of the zoom of a small graph shown whole. */
export const FIT_MAX_ZOOM = 1.05;
/** Below this zoom nodes show their compact form (graph.css `.g-zfar`). */
export const FAR_ZOOM = 0.8;

export interface View { x: number; y: number; zoom: number }

export interface OpeningInput {
  /** Visible canvas size in screen pixels. */
  width: number;
  height: number;
  /** Screen padding kept free at the edges. */
  pad: number;
  /** Size of the laid-out graph. */
  layout: { width: number; height: number };
  /** Flow direction of the layout (prerequisites left of / above their dependents). */
  dir: Direction;
  /** Boxes of the nodes to open on (layout coordinates); empty: the start of the graph. */
  region: Box[];
  /** Layout margin kept around the region. */
  margin?: number;
  /** Centre the upstream-most node along the flow too (a focus: its neighbours on both sides). */
  centre?: boolean;
}

/**
 * The opening viewport: the whole graph, centred, when it is readable at the zoom that fits it;
 * else the region at a readable zoom, centred when it fits; on an axis where it does not, the view
 * opens on its upstream-most node (the first along the flow): at the start of the screen along the
 * flow, centred across it. The graph never leaves avoidable empty space at its edges.
 */
export function openingView(o: OpeningInput): View {
  const { width: W, height: H, pad, layout } = o;
  const zoomFor = (w: number, h: number) => Math.min((W - 2 * pad) / Math.max(w, 1), (H - 2 * pad) / Math.max(h, 1));
  const whole = zoomFor(layout.width, layout.height);
  if (whole >= READ_ZOOM) {
    const zoom = Math.min(FIT_MAX_ZOOM, whole);
    return { x: (W - layout.width * zoom) / 2, y: (H - layout.height * zoom) / 2, zoom };
  }
  const m = o.margin ?? 40;
  const region = o.region.length ? o.region : [{ x: 0, y: 0, width: 1, height: 1 }];
  const x0 = Math.min(...region.map(b => b.x)) - m, x1 = Math.max(...region.map(b => b.x + b.width)) + m;
  const y0 = Math.min(...region.map(b => b.y)) - m, y1 = Math.max(...region.map(b => b.y + b.height)) + m;
  const zoom = Math.min(OPEN_MAX_ZOOM, Math.max(READ_ZOOM, zoomFor(x1 - x0, y1 - y0)));
  const right = o.dir === 'RIGHT';
  // The first node along the flow (ties: the first across it).
  const main = (b: Box) => (right ? b.x : b.y), cross = (b: Box) => (right ? b.y : b.x);
  const anchor = region.reduce((a, b) => (main(b) < main(a) || (main(b) === main(a) && cross(b) < cross(a)) ? b : a));
  const place = (lo: number, hi: number, span: number, size: number, along: boolean, a0: number, a1: number) => {
    const fits = (hi - lo) * zoom <= span - 2 * pad;
    const want = fits ? span / 2 - ((lo + hi) / 2) * zoom : along && !o.centre ? pad - (a0 - m) * zoom : span / 2 - ((a0 + a1) / 2) * zoom;
    // The whole axis fits: centre the graph on it.
    if (size * zoom <= span - 2 * pad) return (span - size * zoom) / 2;
    // Otherwise no empty band before the graph's start or after its end.
    return Math.min(pad, Math.max(span - pad - size * zoom, want));
  };
  return {
    x: place(x0, x1, W, layout.width, right, anchor.x, anchor.x + anchor.width),
    y: place(y0, y1, H, layout.height, !right, anchor.y, anchor.y + anchor.height),
    zoom,
  };
}

/** How much a node is the work in hand: 3 active slot, 2 in progress, 1 blocked, 0 neither. */
export type Heat = 0 | 1 | 2 | 3;

export function taskHeat(t: { active?: boolean; work?: string }): Heat {
  return t.active ? 3 : t.work === 'IN PROGRESS' ? 2 : t.work === 'BLOCKED' ? 1 : 0;
}

/** The nodes of the highest heat above 0 (none when no node is in hand). */
export function hottest<N>(nodes: readonly N[], heat: (n: N) => Heat): N[] {
  let best = 0;
  let out: N[] = [];
  for (const n of nodes) {
    const h = heat(n);
    if (h === 0 || h < best) continue;
    if (h > best) {
      best = h;
      out = [];
    }
    out.push(n);
  }
  return out;
}
