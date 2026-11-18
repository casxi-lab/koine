// The roadmap canvas: React Flow with the custom card / stage nodes and road edges, a backdrop of
// lanes and rows under it, sticky lane headers, legend, zoom controls, minimap (desktop) and an
// edge tooltip. Pan with drag or scroll, zoom with pinch or ⌘/Ctrl + scroll.
//
// Opening view: a readable zoom (desktop ≥ 0.75, phone ≥ 0.6, at most 1; the whole width when it
// fits) and the band of rows that holds most of the work in progress (startViewport), not the
// whole map shrunk to unreadable text.
//
// Semantic zoom: below FAR_ZOOM the canvas gets .rm-zfar and the cards switch to compact faces
// (version, phase and counts in type that grows as the zoom shrinks; roadmap.css), so 适应全图 is
// an overview that can still be read. On desktop the legend sits in a strip under the canvas (it
// never covers cards); collapsed, it is a small button.

import '@xyflow/react/dist/base.css';
import './roadmap.css';
import { MiniMap, Panel, ReactFlow, ReactFlowProvider, useReactFlow, useStore, type Viewport } from '@xyflow/react';
import { ArrowUpToLine, ChevronDown, Info, Maximize, Minus, Plus, Spline } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { readStorage, writeStorage } from '@/lib/storage';
import { useTheme } from '@/lib/theme';
import { checkpointPhase } from './asOf';
import { EdgeNumber, EdgeSample } from './bits';
import { cardPhase, milestoneUnitPhase } from './cards';
import { RoadmapContext, useRoadmap, type RoadmapContextValue } from './context';
import { G, type RoadmapLayout } from './geometry';
import { EDGE_GROUPS, GROUP_HINT, GROUP_LABEL, unitName, type EdgeGroup, type RoadmapModel } from './model';
import type { StateView } from './stateView';
import type { Atlas } from '@/data';
import { edgeTypes, minimapColor, nodeTypes, type CardNode, type RoadFlowEdge, type StageNode } from './nodes';
import { useFocusStore } from './state';

const HEADER_H = 52; // sticky lane header band (screen px)
const LEGEND_H = 64; // phone legend pill / collapsed legend button and its margin (screen px)

/** Below this zoom the cards show their compact faces (.rm-zfar). */
export const FAR_ZOOM = 0.55;

/**
 * How far (screen px) a mouse may move between press and release and still click. Cards, stage chips
 * and edge badges are not `nopan` (a pan or pinch may start on them, ux-mobile-1), so a mouse press
 * on a card starts a pan; React Flow's default of 1 px turned the slightest trackpad or mouse jitter
 * into a pan that swallowed the click. Touch has its own tap slop in the browser and is unaffected.
 */
export const CLICK_SLOP = 6;

/** Smallest opening zoom at which card text stays readable (15 px titles ≥ 11 px on desktop). */
export const READABLE_ZOOM = { desktop: 0.75, phone: 0.6 } as const;

interface Rect { x: number; w: number; top: number; bottom: number }

/** Boxes of the work in progress: active checkpoint segments, active unsegmented cards (and, under
 *  as-of, a predecessor that was still active that day). */
export function activeRects(atlas: Atlas, model: RoadmapModel, layout: RoadmapLayout, view: StateView): Rect[] {
  const out: Rect[] = [];
  for (const c of model.cards) {
    const b = layout.cards.get(c.id);
    if (!b) continue;
    const phase = cardPhase(view, c);
    if (b.segments.length > 1) {
      for (const s of b.segments) {
        const unit = model.units.get(s.unit);
        const cp = unit?.checkpoint ? atlas.getAs(unit.checkpoint, 'checkpoint') : undefined;
        const p = cp ? checkpointPhase(view, cp, phase) : unit?.milestones ? milestoneUnitPhase(atlas, view, unit, phase) : undefined;
        if (p === 'active') out.push({ x: b.x, w: b.w, top: s.top, bottom: s.bottom });
      }
    } else if (phase === 'active') out.push({ x: b.x, w: b.w, top: b.y, bottom: b.y + b.h });
  }
  return out;
}

/** The opening viewport: readable zoom; the row band (starting at a row top, or the very top) that
 *  shows the most work in progress, the earliest band on ties; horizontally the whole width when it
 *  fits, else from the lane of the leftmost work in progress in that band. */
export function startViewport(
  layout: RoadmapLayout, active: Rect[], size: { w: number; h: number }, readable: number, bottomInset = LEGEND_H,
): Viewport {
  const fitW = (size.w - 24) / layout.width;
  const zoom = Math.min(1, Math.max(readable, fitW));
  const visH = Math.max(size.h - HEADER_H - bottomInset, 120) / zoom;
  // Candidate bands: the top of the map, and each row top (minus half a row gap).
  const starts = [{ y: 0, flowTop: 0, flowBottom: (size.h - bottomInset) / zoom }];
  for (const r of layout.rows) {
    const flowTop = r.top - G.ROW_GAP / 2;
    starts.push({ y: HEADER_H + 4 - flowTop * zoom, flowTop, flowBottom: flowTop + visH });
  }
  const shown = (b: (typeof starts)[number]) =>
    active.filter(a => Math.min(a.bottom, b.flowBottom) - Math.max(a.top, b.flowTop) >= Math.min(a.bottom - a.top, 60));
  let best = starts[0];
  let bestN = shown(best).length;
  for (const b of starts.slice(1)) {
    const n = shown(b).length;
    if (n > bestN) [best, bestN] = [b, n];
  }
  let x: number;
  if (fitW >= readable || fitW >= 1) x = Math.max((size.w - layout.width * Math.min(zoom, 1)) / 2, 8);
  else {
    const left = Math.min(...shown(best).map(a => a.x), Number.POSITIVE_INFINITY);
    const fx = Number.isFinite(left) ? left - 24 : 0;
    x = Math.min(8, Math.max(size.w - layout.width * zoom - 8, -fx * zoom));
  }
  return { x, y: best.y, zoom };
}

/**
 * `drawer`: fraction of the window height a phone drawer covers at its low snap point while a
 * card is selected (0: none); a selected card is brought into view above it.
 */
export function RoadmapCanvas({ rightInset, fitKey, drawer = 0 }: { rightInset: number; fitKey?: string; drawer?: number }) {
  return (
    <ReactFlowProvider>
      <CanvasInner rightInset={rightInset} fitKey={fitKey} drawer={drawer} />
    </ReactFlowProvider>
  );
}

const LEGEND_KEY = 'casxi-atlas.roadmap-legend';

function CanvasInner({ rightInset, fitKey, drawer }: { rightInset: number; fitKey?: string; drawer: number }) {
  const ctx = useRoadmap();
  const { model, layout, params } = ctx;
  const desktop = useIsDesktop();
  const theme = useTheme(s => s.theme);
  const reduce = useReducedMotion();
  const rf = useReactFlow();
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>();
  // Desktop legend: a strip under the canvas, or (collapsed, remembered) a small button on it.
  const [legendCollapsed, setLegendCollapsed] = useState(() => readStorage(LEGEND_KEY) === 'collapsed');
  const collapseLegend = useCallback((v: boolean) => {
    setLegendCollapsed(v);
    writeStorage(LEGEND_KEY, v ? 'collapsed' : null);
  }, []);
  /** Screen px at the bottom of the canvas that the floating legend (phone pill, collapsed button) covers. */
  const legendInset = desktop && !legendCollapsed ? 12 : LEGEND_H;
  /** Screen px at the bottom of the canvas under the phone drawer (low snap point). */
  const drawerInset = useCallback(() => {
    const el = ref.current;
    if (!drawer || !el) return 0;
    return Math.max(0, el.getBoundingClientRect().bottom - window.innerHeight * (1 - drawer));
  }, [drawer]);

  // Semantic zoom: --rz and .rm-zfar on the canvas element (no re-render of the nodes).
  const applyZoom = useCallback((z: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rz', z.toFixed(3));
    el.classList.toggle('rm-zfar', z < FAR_ZOOM);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setSize(s => (s && Math.abs(s.w - width) < 1 && Math.abs(s.h - height) < 1 ? s : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const nodes = useMemo(() => {
    const out: (CardNode | StageNode)[] = [];
    for (const c of model.cards) {
      const b = layout.cards.get(c.id)!;
      out.push({
        id: c.id, type: 'card', position: { x: b.x, y: b.y }, data: { card: c.id }, width: b.w, height: b.h,
        style: { width: b.w, height: b.h, pointerEvents: 'all' }, draggable: false, selectable: false, focusable: false, connectable: false,
      });
    }
    for (const s of layout.stages) {
      out.push({
        id: `stage:${s.stageId}`, type: 'stage', position: { x: s.x - 12, y: s.top }, data: { stage: s.stageId },
        width: 24, height: s.bottom - s.top, style: { width: 24, height: s.bottom - s.top, pointerEvents: 'none' },
        draggable: false, selectable: false, focusable: false, connectable: false,
      });
    }
    return out;
  }, [model, layout]);

  const edges = useMemo<RoadFlowEdge[]>(
    () =>
      model.edges
        .filter(e => params.groups.has(e.group) && layout.routes.has(e.id))
        .map(e => ({
          id: e.id, source: e.fromCard, target: e.toCard, type: 'road', data: { edge: e.id }, zIndex: e.group === 'seq' ? 0 : 1,
          selectable: false, focusable: false, deletable: false,
        })),
    [model, layout, params.groups],
  );

  const readable = desktop ? READABLE_ZOOM.desktop : READABLE_ZOOM.phone;
  /** The top of the map at the readable zoom (回到顶部). */
  const initial = useCallback(
    (w: number): Viewport => {
      const zoom = Math.min(1, Math.max(readable, (w - 24) / layout.width));
      return { x: Math.max((w - layout.width * zoom) / 2, 8), y: 0, zoom };
    },
    [layout.width, readable],
  );
  // Opening view (computed once the canvas has a size): a card selected in the URL, else the band
  // with the most work in progress.
  const start = useMemo(
    () => {
      if (!size) return undefined;
      const inset = Math.max(legendInset, drawerInset());
      const v = startViewport(layout, activeRects(ctx.atlas, model, layout, ctx.view), size, readable, inset);
      const b = params.sel ? layout.cards.get(params.sel) : undefined;
      if (!b) return v;
      const vw = size.w - rightInset;
      const fitsH = b.h * v.zoom <= size.h - HEADER_H - inset;
      return {
        zoom: v.zoom,
        x: vw / 2 - (b.x + b.w / 2) * v.zoom,
        y: fitsH ? HEADER_H + (size.h - HEADER_H - inset - b.h * v.zoom) / 2 - b.y * v.zoom : HEADER_H + 12 - b.y * v.zoom,
      };
    },
    // Only the first value is used (React Flow reads defaultViewport on mount).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size !== undefined],
  );
  const duration = reduce ? 0 : 320;

  /** Fit a flow-space rectangle into the visible area (left of the side panel, below the headers,
   *  above the floating legend and the phone drawer). */
  const fitRect = useCallback(
    (rect: { x: number; y: number; w: number; h: number }, maxZoom = 1, minZoom = 0.3) => {
      if (!size) return;
      const aw = Math.max(size.w - rightInset - 32, 120);
      const ah = Math.max(size.h - HEADER_H - Math.max(legendInset, drawerInset()) - 12, 120);
      const zoom = Math.min(maxZoom, Math.max(minZoom, Math.min(aw / rect.w, ah / rect.h)));
      const x = 16 + (aw - rect.w * zoom) / 2 - rect.x * zoom;
      // Centred when it fits; else from its top (the rest is a pan away).
      const y = HEADER_H + Math.max((ah - rect.h * zoom) / 2, 0) - rect.y * zoom;
      void rf.setViewport({ x, y, zoom }, { duration });
    },
    [size, rightInset, legendInset, drawerInset, rf, duration],
  );

  const reveal = useCallback(
    (cardId: string) => {
      const b = layout.cards.get(cardId);
      if (!b || !size) return;
      const { x, y, zoom } = rf.getViewport();
      const sx = b.x * zoom + x;
      const sy = b.y * zoom + y;
      const vw = size.w - rightInset;
      const bottomInset = drawerInset();
      const vh = size.h - bottomInset;
      const visibleH = Math.min(b.h * zoom, vh - HEADER_H - 16);
      const inside = sx >= 8 && sx + b.w * zoom <= vw - 8 && sy >= HEADER_H && sy + visibleH <= vh - 8;
      if (inside) return;
      const z = Math.max(zoom, 0.6);
      const cx = b.x + b.w / 2 + rightInset / 2 / z;
      const cy = b.y + Math.min(b.h, (vh - HEADER_H) / z - 40) / 2 - HEADER_H / 2 / z + bottomInset / 2 / z;
      void rf.setCenter(cx, cy, { zoom: z, duration });
    },
    [layout, size, rightInset, drawerInset, rf, duration],
  );

  // Selection or pinned edge → bring it into view.
  useEffect(() => {
    if (!size) return;
    if (params.edge) {
      const e = model.edgeById.get(params.edge);
      const a = e && layout.cards.get(e.fromCard);
      const b = e && layout.cards.get(e.toCard);
      if (a && b) {
        const x = Math.min(a.x, b.x);
        const y = Math.min(a.y, b.y);
        fitRect({ x: x - 20, y: y - 20, w: Math.max(a.x + a.w, b.x + b.w) - x + 40, h: Math.max(a.y + a.h, b.y + b.h) - y + 40 });
      }
    } else if (params.sel && layout.cards.has(params.sel)) reveal(params.sel);
    // Only when the target changes (not on every layout tweak).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.sel, params.edge, size !== undefined]);

  // Search: fit the matches when the search is submitted (fitKey changes).
  useEffect(() => {
    if (!fitKey || !size) return;
    const matches = useFocusStore.getState().matches;
    if (!matches?.size) return;
    const boxes = [...matches].map(id => layout.cards.get(id)).filter(b => !!b);
    const x = Math.min(...boxes.map(b => b.x));
    const y = Math.min(...boxes.map(b => b.y));
    fitRect({ x: x - 24, y: y - 24, w: Math.max(...boxes.map(b => b.x + b.w)) - x + 48, h: Math.max(...boxes.map(b => b.y + b.h)) - y + 48 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const value = useMemo<RoadmapContextValue>(() => ({ ...ctx, reveal }), [ctx, reveal]);

  const legendStrip = desktop && !legendCollapsed && size;
  const opening = start ?? (size ? initial(size.w) : undefined);
  useEffect(() => {
    if (opening) applyZoom(opening.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opening !== undefined]);

  return (
    <RoadmapContext.Provider value={value}>
      <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-plane" data-testid="roadmap-canvas">
        <div ref={ref} className="rm-flow relative min-h-0 w-full flex-1 overflow-hidden">
          {size && opening && (
            <>
              <Backdrop />
              <div className="absolute inset-0">
                <ReactFlow
                  nodes={nodes}
                  edges={edges}
                  nodeTypes={nodeTypes}
                  edgeTypes={edgeTypes}
                  defaultViewport={opening}
                  minZoom={0.2}
                  maxZoom={1.75}
                  nodesDraggable={false}
                  nodesConnectable={false}
                  nodesFocusable={false}
                  edgesFocusable={false}
                  elementsSelectable={false}
                  panOnScroll={desktop}
                  zoomOnScroll={false}
                  zoomOnPinch
                  zoomOnDoubleClick={false}
                  panOnDrag
                  paneClickDistance={CLICK_SLOP}
                  colorMode={theme}
                  attributionPosition="top-right"
                  onMove={(_, vp) => applyZoom(vp.zoom)}
                  onPaneClick={() => {
                    if (params.sel || params.edge) ctx.update({ sel: null, edge: null });
                  }}
                  translateExtent={[
                    [-400, -300],
                    // Room for the side panel on the right, so a card in the last lane can sit left of it.
                    [layout.width + 400 + rightInset, layout.height + 400],
                  ]}
                  aria-label="版本路线图画布"
                >
                  {!legendStrip && (
                    <Panel position="bottom-left" className="!m-3">
                      {desktop ? (
                        <Button variant="secondary" size="sm" className="shadow-pop" onClick={() => collapseLegend(false)} aria-expanded={false} data-testid="roadmap-legend-expand">
                          <Spline />
                          图例
                          <span className="text-xs text-ink-3 tabular">{params.groups.size}/{EDGE_GROUPS.length}</span>
                        </Button>
                      ) : (
                        <Legend />
                      )}
                    </Panel>
                  )}
                  <Panel position="bottom-right" className="!m-3" style={{ right: rightInset }}>
                    <ZoomControls
                      onFit={() => fitRect({ x: 0, y: 0, w: layout.width, h: layout.height }, 1, 0.2)}
                      onTop={() => void rf.setViewport(initial(size.w), { duration })}
                    />
                  </Panel>
                  {desktop && size.w - rightInset > 760 && (
                    <MiniMap
                      position="bottom-right"
                      style={{ right: rightInset + 60, width: 168, height: 112 }}
                      className="!m-3 overflow-hidden rounded-lg border border-line shadow-pop"
                      nodeColor={minimapColor}
                      nodeBorderRadius={6}
                      pannable
                      zoomable
                      ariaLabel="小地图"
                    />
                  )}
                </ReactFlow>
              </div>
              <LaneHeaders />
              <EdgeTooltip containerW={size.w} containerH={size.h} />
            </>
          )}
        </div>
        {legendStrip && <LegendBar onCollapse={() => collapseLegend(true)} rightInset={rightInset} />}
      </div>
    </RoadmapContext.Provider>
  );
}

// ------------------------------------------------------------------------------------------------

function useTransform(): [number, number, number] {
  return useStore(s => s.transform) as [number, number, number];
}

function Backdrop() {
  const [x, y, zoom] = useTransform();
  const { layout } = useRoadmap();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${x}px, ${y}px) scale(${zoom})`, width: layout.width, height: layout.height }}
      >
        <BackdropContent />
      </div>
    </div>
  );
}

const BackdropContent = memo(function BackdropContent() {
  const { layout, model } = useRoadmap();
  const left = layout.railW - 14;
  const right = layout.width - G.PAD_RIGHT + 14;
  const frozenRow = model.cards.some(c => c.kind === 'frozen');
  return (
    <>
      {layout.lanes.map(l => (
        <div
          key={l.lane}
          className="rm-lane absolute rounded-2xl"
          style={{ left: l.x - 14, width: l.w + 28, top: G.TOP - 14, height: layout.height - G.TOP - G.PAD_BOTTOM + 28 }}
        />
      ))}
      {layout.rows.slice(0, -1).map(r => (
        <div key={r.rank} className="absolute h-px bg-line" style={{ left, width: right - left, top: layout.gapY[r.rank] }} />
      ))}
      {layout.rows.map(r => (
        <div
          key={`n${r.rank}`}
          className="absolute flex w-[26px] justify-center text-[10px] font-medium leading-none text-ink-3 tabular"
          style={{ left: 2, top: r.top + 6 }}
        >
          {r.rank === 0 && frozenRow ? '冻结' : r.rank}
        </div>
      ))}
    </>
  );
});

function LaneHeaders() {
  const [x, y, zoom] = useTransform();
  const { layout, model } = useRoadmap();
  // Just above the first row at any zoom (at far zoom levels the band above the rows is thin).
  const top = Math.max(8, y + G.TOP * zoom - 44);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-[5]" aria-hidden>
      {layout.lanes.map((l, i) => {
        const info = model.lanes[i];
        const w = l.w * zoom;
        return (
          <div
            key={l.lane}
            className="absolute flex h-9 items-center gap-2 overflow-hidden rounded-lg border border-line bg-surface/90 px-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.05)] backdrop-blur-md"
            style={{ left: x + l.x * zoom, width: Math.max(w, 72), top }}
          >
            <ProjectStripe project={info.project} className="h-4 self-center" />
            <span className="shrink-0 text-[13px] font-semibold text-ink-1">{info.label}</span>
            {w > 150 && <span className="min-w-0 truncate text-xs text-ink-3">{info.role}</span>}
          </div>
        );
      })}
    </div>
  );
}

function ZoomControls({ onFit, onTop }: { onFit: () => void; onTop: () => void }) {
  const rf = useReactFlow();
  const desktop = useIsDesktop();
  const size = desktop ? 'icon' : 'touch';
  const items: [string, ReactNode, () => void][] = [
    ['放大', <Plus key="p" />, () => void rf.zoomIn({ duration: 160 })],
    ['缩小', <Minus key="m" />, () => void rf.zoomOut({ duration: 160 })],
    ['适应全图', <Maximize key="f" />, onFit],
    ['回到顶部', <ArrowUpToLine key="t" />, onTop],
  ];
  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-pop" role="group" aria-label="缩放">
      {items.map(([label, icon, fn]) => (
        <Button key={label} variant="ghost" size={size} className="rounded-none border-b border-line last:border-b-0" aria-label={label} title={label} onClick={fn}>
          {icon}
        </Button>
      ))}
    </div>
  );
}

/** Legend with toggles (clicking a kind shows or hides its edges). */
export function Legend({ defaultOpen, inline }: { defaultOpen?: boolean; inline?: boolean }) {
  const { model, params, toggleGroup } = useRoadmap();
  const [open, setOpen] = useState(!!defaultOpen || !!inline);
  const counts = useMemo(() => {
    const m = new Map<EdgeGroup, number>();
    for (const e of model.edges) if (e.group === 'seq' || e.cross) m.set(e.group, (m.get(e.group) ?? 0) + 1);
    return m;
  }, [model]);
  const body = (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-0.5" aria-label="连线种类">
        {EDGE_GROUPS.map(g => {
          const on = params.groups.has(g);
          const n = counts.get(g) ?? 0;
          return (
            <li key={g}>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                title={GROUP_HINT[g]}
                onClick={() => toggleGroup(g)}
                className={cn(
                  'flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-left text-xs transition-colors hover:bg-wash max-md:h-11',
                  on ? 'text-ink-1' : 'text-ink-3',
                )}
                data-testid={`legend-${g}`}
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-3.5 shrink-0 items-center justify-center rounded-[4px] border',
                    on ? 'border-ink-1 bg-ink-1' : 'border-line-strong bg-surface',
                  )}
                >
                  {on && <svg viewBox="0 0 10 10" className="size-2.5 text-surface"><path d="M2 5.2 4.1 7.3 8 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </span>
                <EdgeSample group={g} className={cn(!on && 'opacity-40')} />
                <span className="min-w-0 flex-1 truncate">{GROUP_LABEL[g]}</span>
                <span className="text-[11px] text-ink-3 tabular">{n}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-col gap-1 border-t border-line pt-2 text-[11px] leading-snug text-ink-2">
        <span className="flex items-center gap-1.5">
          <EdgeSample group="crit" structured={1} />
          判据级前提：表格写明，参与排序
        </span>
        <span className="flex items-center gap-1.5">
          <EdgeSample group="ref" structured={0} />
          只在正文中提及的归入「引用」，不参与排序
        </span>
        <span className="flex items-center gap-1.5">
          <EdgeSample group="scope" />
          目标全集前提：远期计划，示意，不参与排序
        </span>
        <span>线宽表示任务级关系的条数；编号见连线表。</span>
        <span>「示意」：版本没有跨项目约束，所在层只是示意。</span>
      </div>
    </div>
  );
  if (inline) return body;
  // Anchored at the bottom of the canvas: the toggle stays at the bottom and the list opens above
  // it (scrolling when the canvas is short), so the toggle is always on screen.
  return (
    <div className={cn('flex flex-col rounded-xl border border-line bg-surface/95 shadow-pop backdrop-blur-md', open ? 'w-64' : 'w-auto')} data-testid="roadmap-legend">
      {open && <div className="scrollbar-thin max-h-[42dvh] overflow-y-auto px-2 pt-2.5">{body}</div>}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex h-9 w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-medium text-ink-1 max-md:h-11"
      >
        图例
        <ChevronDown className={cn('ml-auto size-4 text-ink-3 transition-transform', !open && 'rotate-180')} />
      </button>
    </div>
  );
}

/** Desktop legend: a strip of toggles under the canvas (never over the cards), explanations in a
 *  popover; it collapses to a small button on the canvas (remembered). */
function LegendBar({ onCollapse, rightInset }: { onCollapse: () => void; rightInset: number }) {
  const { model, params, toggleGroup } = useRoadmap();
  const counts = useMemo(() => {
    const m = new Map<EdgeGroup, number>();
    for (const e of model.edges) if (e.group === 'seq' || e.cross) m.set(e.group, (m.get(e.group) ?? 0) + 1);
    return m;
  }, [model]);
  return (
    <div
      className="flex shrink-0 flex-wrap items-center gap-0.5 border-t border-line bg-surface px-1.5 py-1"
      style={{ marginRight: rightInset }}
      role="group"
      aria-label="图例：连线种类（点按显示或隐藏）"
      data-testid="roadmap-legend"
    >
      {EDGE_GROUPS.map(g => {
        const on = params.groups.has(g);
        return (
          <button
            key={g}
            type="button"
            role="switch"
            aria-checked={on}
            title={`${GROUP_HINT[g]}（${counts.get(g) ?? 0} 条）`}
            onClick={() => toggleGroup(g)}
            className={cn(
              'flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs transition-colors hover:bg-wash',
              on ? 'text-ink-1' : 'text-ink-3 line-through decoration-ink-3/60',
            )}
            data-testid={`legend-${g}`}
          >
            <EdgeSample group={g} className={cn('w-[30px]', !on && 'opacity-35')} />
            {GROUP_LABEL[g]}
            <span className="text-[11px] text-ink-3 tabular">{counts.get(g) ?? 0}</span>
          </button>
        );
      })}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="size-8" aria-label="图例说明">
            <Info />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" align="start" className="w-80">
          <LegendNotes counts={counts} />
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="icon" className="ml-auto size-8" aria-label="收起图例" title="收起图例" aria-expanded onClick={onCollapse} data-testid="roadmap-legend-collapse">
        <ChevronDown />
      </Button>
    </div>
  );
}

function LegendNotes({ counts }: { counts: Map<EdgeGroup, number> }) {
  return (
    <div className="flex flex-col gap-2 text-xs leading-relaxed text-ink-2">
      <ul className="flex flex-col gap-1.5">
        {EDGE_GROUPS.map(g => (
          <li key={g} className="flex items-start gap-2">
            <EdgeSample group={g} className="mt-1" />
            <span className="min-w-0">
              <span className="font-medium text-ink-1">{GROUP_LABEL[g]}</span>
              <span className="text-ink-3 tabular"> {counts.get(g) ?? 0}</span>
              <br />
              {GROUP_HINT[g]}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 border-t border-line pt-2">
        <span className="flex items-center gap-1.5">
          <EdgeSample group="crit" structured={1} />
          实线：表格写明，参与排序
        </span>
        <span className="flex items-center gap-1.5">
          <EdgeSample group="ref" structured={0} />
          点线：正文提及（含正文中的判据级前提），不参与排序；默认隐藏
        </span>
        <span className="flex items-center gap-1.5">
          <EdgeSample group="scope" />
          点划线：目标全集前提（远期版本的计划意图），示意，不参与排序；与层次相反的在连线表中标出
        </span>
        <span>线宽表示任务级关系的条数；编号与连线表一致。</span>
        <span>「示意」：版本没有跨项目约束，所在层只是示意。冻结项目在后继项目泳道的顶层。</span>
      </div>
    </div>
  );
}

function EdgeTooltip({ containerW, containerH }: { containerW: number; containerH: number }) {
  const hover = useFocusStore(s => s.hover);
  const { model, layout, atlas } = useRoadmap();
  const [x, y, zoom] = useTransform();
  if (hover?.kind !== 'edge') return null;
  const e = model.edgeById.get(hover.id);
  const route = layout.routes.get(hover.id);
  if (!e || !route) return null;
  const px = route.label.x * zoom + x;
  const py = route.label.y * zoom + y;
  const left = Math.min(Math.max(px + 16, 8), containerW - 296);
  const ranking = e.dropped
    ? '已忽略：成环中最弱的一条'
    : e.group === 'scope'
      ? e.constrains ? '参与排序（试看）' : e.against ? '示意，与当前层次相反，不参与排序' : '示意，不参与排序'
      : e.constrains ? '参与排序' : e.group === 'seq' ? '次序浮动，不参与排序' : '不参与排序';
  return (
    <div
      className="pointer-events-none absolute z-30 w-72 rounded-lg border border-line bg-surface p-2.5 text-xs leading-relaxed text-ink-1 shadow-pop"
      style={py + 170 > containerH ? { left, top: py - 14, transform: 'translateY(-100%)' } : { left, top: py + 14 }}
      role="tooltip"
      data-testid="roadmap-edge-tooltip"
    >
      <div className="flex items-center gap-1.5">
        {e.number !== undefined && <EdgeNumber edge={e} />}
        <span className="font-semibold">{e.group === 'pair' ? '配对' : e.label.length > 24 ? GROUP_LABEL[e.group] : e.label}</span>
      </div>
      <div className="mt-1 text-ink-2">
        {unitName(model, e.from, atlas)} <span className="text-ink-3">→</span> {unitName(model, e.to, atlas)}
      </div>
      {e.text && e.text !== e.label && <p className="mt-1 line-clamp-3 text-ink-2">{e.text}</p>}
      {e.count > 1 && (
        <p className="mt-1 text-ink-3">
          {e.count} 条任务级关系：表格 {e.structured}，正文 {e.count - e.structured}
        </p>
      )}
      <p className="mt-1 text-ink-3">
        {ranking} · 点击查看详情
      </p>
    </div>
  );
}
