// Opening view of the dependency graph (src/views/graph/viewport.ts): readable zoom on the work in
// hand instead of a fit that shrinks node text to 4–7 px (review finding ux-desktop-6).
//
// The site module is loaded by a computed path: it is type-checked by the app config, not by this
// one (see search-rank.test.ts).

import { describe, expect, it } from 'vitest';

interface Box { x: number; y: number; width: number; height: number }
interface View { x: number; y: number; zoom: number }
interface ViewportModule {
  READ_ZOOM: number;
  FAR_ZOOM: number;
  openingView(o: { width: number; height: number; pad: number; layout: { width: number; height: number }; dir: 'RIGHT' | 'DOWN'; region: Box[]; margin?: number; centre?: boolean }): View;
  taskHeat(t: { active?: boolean; work?: string }): number;
  hottest<N>(nodes: readonly N[], heat: (n: N) => number): N[];
}

const SITE = new URL('../../src/views/graph/viewport.ts', import.meta.url).pathname;
const { READ_ZOOM, FAR_ZOOM, openingView, taskHeat, hottest } = (await import(/* @vite-ignore */ SITE)) as ViewportModule;

const canvas = { width: 1160, height: 590, pad: 28, dir: 'RIGHT' as const };
/** The part of the layout on screen for a view. */
const shown = (v: View, c: { width: number; height: number; pad: number } = canvas) => ({
  x0: (c.pad - v.x) / v.zoom, x1: (c.width - c.pad - v.x) / v.zoom,
  y0: (c.pad - v.y) / v.zoom, y1: (c.height - c.pad - v.y) / v.zoom,
});

describe('openingView', () => {
  it('shows a graph that is readable as a whole, centred', () => {
    const v = openingView({ ...canvas, layout: { width: 900, height: 400 }, region: [{ x: 800, y: 300, width: 100, height: 60 }] });
    expect(v.zoom).toBeGreaterThanOrEqual(READ_ZOOM);
    expect(v.zoom).toBeLessThanOrEqual(1.05);
    const s = shown(v);
    expect(s.x0).toBeLessThanOrEqual(0);
    expect(s.x1).toBeGreaterThanOrEqual(900);
    expect(s.y0).toBeLessThanOrEqual(0);
    expect(s.y1).toBeGreaterThanOrEqual(400);
    expect(Math.abs((s.x0 + s.x1) / 2 - 450)).toBeLessThan(1);
  });

  it('opens a large graph at a readable zoom on the region, centred when it fits', () => {
    const view = openingView({ ...canvas, layout: { width: 5200, height: 1400 }, region: [{ x: 2000, y: 600, width: 244, height: 92 }] });
    expect(view.zoom).toBeGreaterThanOrEqual(READ_ZOOM);
    expect(view.zoom).toBeLessThanOrEqual(1);
    const s = shown(view);
    // The region is on screen, about in the middle.
    expect(s.x0).toBeLessThan(2000);
    expect(s.x1).toBeGreaterThan(2244);
    expect(Math.abs((s.x0 + s.x1) / 2 - 2122)).toBeLessThan(2);
    expect(s.y0).toBeLessThan(600);
    expect(s.y1).toBeGreaterThan(692);
  });

  it('opens on the first node along the flow of a region too large for the screen', () => {
    const region = [{ x: 4200, y: 100, width: 204, height: 60 }, { x: 1500, y: 900, width: 204, height: 60 }];
    const view = openingView({ ...canvas, layout: { width: 6000, height: 1600 }, region });
    expect(view.zoom).toBe(READ_ZOOM);
    const s = shown(view);
    // Left to right: the upstream node starts the screen and is centred across it.
    expect(s.x0).toBeLessThanOrEqual(1500);
    expect(s.x0).toBeGreaterThan(1400);
    expect(Math.abs((s.y0 + s.y1) / 2 - 930)).toBeLessThan(2);
    // Top to bottom (phones): the same node, the axes swapped.
    const phone = { width: 360, height: 560, pad: 28 };
    const down = openingView({ ...phone, dir: 'DOWN', layout: { width: 1600, height: 6000 }, region: region.map(b => ({ x: b.y, y: b.x, width: b.height, height: b.width })) });
    const d = shown(down, phone);
    expect(d.y0).toBeLessThanOrEqual(1500);
    expect(d.y0).toBeGreaterThan(1400);
    expect(d.x0).toBeLessThan(900);
    expect(d.x1).toBeGreaterThan(960);
  });

  it('centres a focused node on both axes', () => {
    const seed = { x: 1500, y: 900, width: 244, height: 92 };
    const phone = { width: 360, height: 400, pad: 28 };
    const view = openingView({ ...phone, dir: 'DOWN', layout: { width: 2400, height: 6000 }, region: [seed], margin: 200, centre: true });
    expect(view.zoom).toBe(READ_ZOOM);
    const s = shown(view, phone);
    expect(Math.abs((s.x0 + s.x1) / 2 - 1622)).toBeLessThan(2);
    expect(Math.abs((s.y0 + s.y1) / 2 - 946)).toBeLessThan(2);
  });

  it('leaves no empty band before the start or after the end of the graph', () => {
    // A region at the very start: the view does not scroll before x = 0.
    const start = openingView({ ...canvas, layout: { width: 5000, height: 1200 }, region: [{ x: 0, y: 0, width: 204, height: 60 }] });
    expect(start.x).toBeLessThanOrEqual(canvas.pad + 0.01);
    expect(start.y).toBeLessThanOrEqual(canvas.pad + 0.01);
    expect(start.x).toBeCloseTo(canvas.pad);
    // A region at the very end: the end of the graph stays at the right edge.
    const end = openingView({ ...canvas, layout: { width: 5000, height: 1200 }, region: [{ x: 4796, y: 1140, width: 204, height: 60 }] });
    expect(5000 * end.zoom + end.x).toBeCloseTo(canvas.width - canvas.pad);
    // A short graph is centred across.
    const flat = openingView({ ...canvas, layout: { width: 5000, height: 300 }, region: [{ x: 2400, y: 120, width: 204, height: 60 }] });
    expect(flat.y).toBeCloseTo((canvas.height - 300 * flat.zoom) / 2);
  });

  it('opens at the start when no region is given', () => {
    const view = openingView({ ...canvas, layout: { width: 5000, height: 1200 }, region: [] });
    expect(view.zoom).toBeGreaterThanOrEqual(READ_ZOOM);
    expect(view.x).toBeCloseTo(canvas.pad);
  });

  it('switches to compact nodes only below the opening zoom', () => {
    expect(FAR_ZOOM).toBeLessThan(READ_ZOOM);
    expect(FAR_ZOOM).toBeGreaterThanOrEqual(0.75);
  });
});

describe('work in hand', () => {
  it('ranks active slots, then in progress, then blocked', () => {
    expect(taskHeat({ active: true, work: 'PLANNED' })).toBe(3);
    expect(taskHeat({ work: 'IN PROGRESS' })).toBe(2);
    expect(taskHeat({ work: 'BLOCKED' })).toBe(1);
    expect(taskHeat({ work: 'COMPLETE' })).toBe(0);
    const nodes = [{ id: 'a', work: 'BLOCKED' }, { id: 'b', work: 'IN PROGRESS' }, { id: 'c', active: true }, { id: 'd', active: true }];
    expect(hottest(nodes, taskHeat).map(n => n.id)).toEqual(['c', 'd']);
    expect(hottest(nodes.slice(0, 2), taskHeat).map(n => n.id)).toEqual(['b']);
    expect(hottest([{ work: 'PLANNED' }], taskHeat)).toEqual([]);
  });
});
