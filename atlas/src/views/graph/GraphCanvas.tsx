// React Flow canvas of a laid-out graph model: pan / zoom / pinch, hover highlights the in/out
// neighbourhood, click selects (or opens, when embedded), double-click focuses, keyboard
// (Tab to a node, Enter selects, F focuses, Esc clears), minimap, zoom controls and a hover
// tooltip. Positions animate between layouts unless reduced motion is requested.

import '@xyflow/react/dist/base.css';
import './graph.css';
import {
  MiniMap, Panel, ReactFlow, ReactFlowProvider, useReactFlow, type Node, type NodeMouseHandler,
  type EdgeMouseHandler, type Viewport,
} from '@xyflow/react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import type { EntityId } from '@shared/model';
import { useAtlas } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { useCanHover } from '@/lib/media';
import { plainTitle } from '@/lib/format';
import { EDGE_TYPES, type DepFlowEdge } from './edges';
import { HoverTip } from './HoverTip';
import type { Box, Direction, LayoutResult } from './layout';
import { neighbours, type GNode, type GraphModel } from './model';
import { NODE_TYPES } from './nodes';
import { createGraphUi, GraphDisplayContext, GraphUiContext, type GraphDisplay, type GraphUiState, type Highlight } from './store';
import { FAR_ZOOM, hottest, openingView, READ_ZOOM, taskHeat, type Heat } from './viewport';
import type { StoreApi } from 'zustand/vanilla';

/** Screen-reader strings of React Flow, in Chinese and matching this canvas' keys. */
const ARIA = {
  'node.a11yDescription.default': '按 Enter 或空格查看详情，按 F 聚焦到这个节点，按 Esc 取消选择。',
  'node.a11yDescription.keyboardDisabled': '按 Enter 或空格查看详情，按 F 聚焦到这个节点，按 Esc 取消选择。',
  'edge.a11yDescription.default': '连线：单击查看它汇总的关系。',
  'minimap.ariaLabel': '小地图',
  'controls.ariaLabel': '缩放',
  'controls.zoomIn.ariaLabel': '放大',
  'controls.zoomOut.ariaLabel': '缩小',
  'controls.fitView.ariaLabel': '适配视图',
  'controls.interactive.ariaLabel': '切换交互',
  'handle.ariaLabel': '连接点',
};
export const EDGE_PREFIX = 'edge:';

export interface GraphCanvasProps {
  model: GraphModel;
  layout: LayoutResult;
  dir: Direction;
  /** The model changed and a new layout is being computed (the canvas dims). */
  stale?: boolean;
  chain: boolean;
  queue: boolean;
  compact?: boolean;
  /** Embedded in another page: clicks open the entity, the wheel scrolls the page. */
  embedded?: boolean;
  /** Selected node id, or `edge:<edge id>`. */
  selected?: string;
  onSelect?: (sel?: string) => void;
  onFocus?: (entity: EntityId) => void;
  onOpen?: (entity: EntityId) => void;
  onToggleCollapse?: (milestone: EntityId) => void;
  minimap?: boolean;
  controls?: 'full' | 'none';
  /** Changing it re-fits the viewport (scope changes). */
  fitKey?: string;
  /** Bring this node into view when it changes (selection from the table or detail panel). */
  reveal?: { id: string; nonce: number };
  /** Extra overlay (legend, notices), positioned by the caller. */
  overlay?: ReactNode;
  /** Width covered on the right (the detail panel), kept clear when centring a node. */
  rightInset?: number;
  /** Fraction of the window height the phone detail drawer covers at its low snap point while a
   *  node is selected (0: none); a selected node under it slides into the part above. */
  drawer?: number;
  className?: string;
  ariaLabel?: string;
}

export function GraphCanvas(props: GraphCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}

const zOf = (n: GNode) => (n.type !== 'group' ? 4 : n.groupKind === 'milestone' ? 2 : 1);

/** Stroke width of an aggregated edge by the number of task-level relations it carries. */
function edgeWidth(count: number, max: number, aggregated: boolean): number {
  if (!aggregated || max <= 1) return 1.35;
  return 1.35 + 3.9 * Math.sqrt((count - 1) / (max - 1));
}

let layoutSerial = 0;
const serials = new WeakMap<LayoutResult, number>();
const serialOf = (l: LayoutResult) => {
  let s = serials.get(l);
  if (s === undefined) serials.set(l, (s = ++layoutSerial));
  return s;
};

function CanvasInner(p: GraphCanvasProps) {
  const { model, layout, dir, selected, onSelect, onFocus, onOpen, embedded = false, compact = false } = p;
  const atlas = useAtlasAt();
  const rf = useReactFlow();
  const canHover = useCanHover();
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const storeRef = useRef<StoreApi<GraphUiState> | null>(null);
  if (!storeRef.current) storeRef.current = createGraphUi();
  const store = storeRef.current;

  const aggregated = model.edges.some(e => e.count > 1 && e.kind === 'depends');
  const maxCount = useMemo(() => Math.max(1, ...model.edges.map(e => e.count)), [model]);
  const serial = serialOf(layout);

  const nodes = useMemo<Node[]>(
    () =>
      model.nodes.flatMap(n => {
        const b = layout.nodes.get(n.id);
        if (!b) return [];
        const e = n.entity ? atlas.get(n.entity) : undefined;
        return [{
          id: n.id,
          type: n.type === 'group' ? 'frame' : n.stub ? 'stub' : n.type,
          position: { x: b.x, y: b.y },
          width: b.width,
          height: b.height,
          style: { width: b.width, height: b.height },
          data: { g: n },
          zIndex: zOf(n),
          draggable: false,
          selectable: false,
          connectable: false,
          focusable: n.type !== 'group',
          ariaLabel: e ? `${e.id} ${plainTitle(e.title)}` : n.label,
        } satisfies Node];
      }),
    [model, layout, atlas],
  );

  const edges = useMemo<DepFlowEdge[]>(
    () =>
      model.edges.flatMap(e => {
        if (!layout.nodes.has(e.source) || !layout.nodes.has(e.target)) return [];
        const route = e.layout ? layout.routes.get(e.id) : undefined;
        return [{
          id: e.id,
          source: e.source,
          target: e.target,
          type: 'dep',
          data: { g: e, points: route, width: edgeWidth(e.count, maxCount, aggregated), label: e.count > 1 ? `×${e.count}` : undefined, serial },
          zIndex: e.chain ? 4 : 3,
          selectable: false,
          focusable: false,
        } satisfies DepFlowEdge];
      }),
    [model, layout, maxCount, aggregated, serial],
  );

  // ---------------------------------------------------------------------------------------------
  // Highlight: the hovered element's neighbourhood, else the selection's.
  const selectionHighlight = useCallback((): Highlight | undefined => {
    if (!selected) return undefined;
    if (selected.startsWith('chain:')) {
      const nodes = new Set(model.nodes.filter(n => n.chain).map(n => n.id));
      const edges = new Set(model.edges.filter(e => e.chain).map(e => e.id));
      return nodes.size ? { origin: selected, nodes, edges } : undefined;
    }
    if (selected.startsWith(EDGE_PREFIX)) {
      const id = selected.slice(EDGE_PREFIX.length);
      const e = model.edges.find(x => x.id === id);
      return e ? { origin: selected, nodes: new Set([e.source, e.target]), edges: new Set([e.id]) } : undefined;
    }
    if (!model.byId.has(selected) || model.byId.get(selected)!.type === 'group') return undefined;
    const nb = neighbours(model, selected);
    return { origin: selected, ...nb };
  }, [selected, model]);

  useEffect(() => {
    const st = store.getState();
    if (!st.hover) st.setHighlight(selectionHighlight());
  }, [selectionHighlight, store]);

  const raf = useRef(0);
  const onNodeEnter: NodeMouseHandler = useCallback((ev, node) => {
    const g = (node.data as { g: GNode }).g;
    if (g.type === 'group') return;
    const st = store.getState();
    st.setHover(canHover ? { kind: 'node', id: node.id, x: ev.clientX, y: ev.clientY } : undefined);
    st.setHighlight({ origin: node.id, ...neighbours(model, node.id) });
  }, [store, model, canHover]);
  const onNodeMove: NodeMouseHandler = useCallback((ev, node) => {
    if (!canHover) return;
    const { clientX, clientY } = ev;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const h = store.getState().hover;
      if (h && h.id === node.id) store.getState().setHover({ ...h, x: clientX, y: clientY });
    });
  }, [store, canHover]);
  const onLeave = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const st = store.getState();
    st.setHover(undefined);
    st.setHighlight(selectionHighlight());
  }, [store, selectionHighlight]);
  const onEdgeEnter: EdgeMouseHandler = useCallback((ev, edge) => {
    const st = store.getState();
    st.setHover(canHover ? { kind: 'edge', id: edge.id, x: ev.clientX, y: ev.clientY } : undefined);
    st.setHighlight({ origin: edge.id, nodes: new Set([edge.source, edge.target]), edges: new Set([edge.id]) });
  }, [store, canHover]);
  const onEdgeMove: EdgeMouseHandler = useCallback((ev, edge) => {
    if (!canHover) return;
    const { clientX, clientY } = ev;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const h = store.getState().hover;
      if (h && h.id === edge.id) store.getState().setHover({ ...h, x: clientX, y: clientY });
    });
  }, [store, canHover]);

  const activate = useCallback((nodeId: string, ev?: { target: EventTarget | null }) => {
    const g = model.byId.get(nodeId);
    if (!g) return;
    if (g.type === 'group') {
      // Only the header of a milestone group selects the milestone; the frame body is canvas.
      const onHeader = !!(ev?.target as HTMLElement | null)?.closest?.('[data-group-header]');
      if (g.groupKind === 'milestone' && g.entity && onHeader) {
        if (embedded) onOpen?.(g.entity);
        else onSelect?.(g.entity === selected ? undefined : g.entity);
      } else if (!embedded) onSelect?.(undefined);
      return;
    }
    if (embedded) {
      if (g.entity) onOpen?.(g.entity);
      return;
    }
    onSelect?.(nodeId === selected ? undefined : nodeId);
  }, [model, embedded, onOpen, onSelect, selected]);

  const onNodeClick: NodeMouseHandler = useCallback((ev, node) => activate(node.id, ev), [activate]);
  const onNodeDoubleClick: NodeMouseHandler = useCallback((_ev, node) => {
    const g = model.byId.get(node.id);
    if (g?.entity && g.type !== 'group' && onFocus) onFocus(g.entity);
  }, [model, onFocus]);
  const onEdgeClick: EdgeMouseHandler = useCallback((_ev, edge) => {
    if (embedded) return;
    const sel = EDGE_PREFIX + edge.id;
    onSelect?.(sel === selected ? undefined : sel);
  }, [embedded, onSelect, selected]);

  const onKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest?.('.react-flow__node');
    const id = el?.getAttribute('data-id') ?? undefined;
    if (e.key === 'Escape') {
      onSelect?.(undefined);
      return;
    }
    if (!id) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate(id);
    } else if ((e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey) {
      const g = model.byId.get(id);
      if (g?.entity && onFocus) {
        e.preventDefault();
        onFocus(g.entity);
      }
    }
  }, [activate, model, onFocus, onSelect]);

  const onFocusCapture = useCallback((e: FocusEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest?.('.react-flow__node');
    const id = el?.getAttribute('data-id');
    if (!id || model.byId.get(id)?.type === 'group') return;
    const r = el!.getBoundingClientRect();
    const st = store.getState();
    if (canHover) st.setHover({ kind: 'node', id, x: r.right, y: r.top });
    st.setHighlight({ origin: id, ...neighbours(model, id) });
  }, [model, store, canHover]);

  // ---------------------------------------------------------------------------------------------
  // Viewport: semantic zoom class, fit on scope change, reveal on request.
  const applyZoom = useCallback((z: number) => {
    const el = wrapRef.current;
    if (!el) return;
    el.style.setProperty('--gz', z.toFixed(3));
    el.classList.toggle('g-zfar', z < FAR_ZOOM);
  }, []);
  const onMove = useCallback((_: unknown, vp: Viewport) => applyZoom(vp.zoom), [applyZoom]);

  const fitOptions = useMemo(() => ({ padding: compact ? 0.08 : 0.05, maxZoom: compact ? 1 : 1.05, minZoom: 0.04 }), [compact]);

  /**
   * Opening view of a scope (viewport.ts): the whole graph when it is readable, else a readable zoom
   * on the work in hand (focus seeds, active slots, in progress, blocked, else the unfinished node
   * earliest along the flow). Embedded graphs always fit. The fit button always shows the whole graph.
   */
  const smartFit = useCallback((duration: number) => {
    const el = wrapRef.current;
    if (!el) return;
    if (embedded) {
      void rf.fitView({ ...fitOptions, duration }).then(() => applyZoom(rf.getZoom()));
      return;
    }
    const leaves = model.nodes.filter(n => n.type !== 'group' && !n.stub && !n.external && n.entity);
    const workOf = (id: EntityId) => {
      const e = atlas.get(id);
      return e && (e.kind === 'task' || e.kind === 'milestone') ? e : undefined;
    };
    const heat = (n: GNode): Heat => {
      const e = workOf(n.entity!);
      if (e?.kind === 'task') return taskHeat(e);
      if (e?.kind !== 'milestone') return 0;
      return e.tasks.reduce<Heat>((h, t) => {
        const te = workOf(t);
        return te?.kind === 'task' ? (Math.max(h, taskHeat(te)) as Heat) : h;
      }, 0);
    };
    let region = model.nodes.filter(n => n.focus === 'seed');
    // A focused node opens in the middle, with room for the ends of its neighbours.
    const focused = region.length > 0;
    if (!region.length) region = hottest(leaves, heat);
    if (!region.length) {
      // The unfinished node earliest along the flow.
      let start: { n: GNode; main: number } | undefined;
      for (const n of leaves) {
        const w = workOf(n.entity!)?.work;
        const b = layout.nodes.get(n.id);
        if (!b || w === 'COMPLETE' || w === 'CANCELLED') continue;
        const main = dir === 'RIGHT' ? b.x : b.y;
        if (!start || main < start.main) start = { n, main };
      }
      if (start) region = [start.n];
    }
    const view = openingView({
      width: el.clientWidth,
      // The page canvas keeps its bottom strip for the legend.
      height: el.clientHeight - 44,
      pad: 28,
      layout,
      dir,
      region: region.map(n => layout.nodes.get(n.id)).filter((b): b is Box => !!b),
      margin: focused ? 200 : undefined,
      centre: focused,
    });
    void rf.setViewport(view, { duration }).then(() => applyZoom(view.zoom));
  }, [layout, model, atlas, dir, embedded, rf, fitOptions, applyZoom]);

  /** Centre a node in the visible part of the canvas (left of the detail panel). */
  const centreOn = useCallback((id: string, duration: number) => {
    const el = wrapRef.current;
    const b = layout.nodes.get(id);
    if (!el || !b) return false;
    const W = el.clientWidth - (p.rightInset ?? 0), H = el.clientHeight;
    // At least readable (a node located from the details or the table shows its text).
    const zoom = Math.min(1, Math.max(rf.getZoom(), READ_ZOOM));
    const x = W / 2 - (b.x + b.width / 2) * zoom;
    const y = H / 2 - (b.y + b.height / 2) * zoom;
    void rf.setViewport({ x, y, zoom }, { duration }).then(() => applyZoom(zoom));
    return true;
  }, [layout, rf, applyZoom, p.rightInset]);

  const smartFitRef = useRef(smartFit);
  smartFitRef.current = smartFit;
  const centreOnRef = useRef(centreOn);
  centreOnRef.current = centreOn;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const fitted = useRef<{ key: string; scope?: string; data: unknown } | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const fitKey = `${p.fitKey ?? ''}|${layout.key}`, data = useAtlas(), arriving = !!p.stale;
  useEffect(() => {
    const last = fitted.current;
    if (last?.key === fitKey) {
      if (!arriving) last.data = data;
      return;
    }
    fitted.current = { key: fitKey, scope: p.fitKey, data };
    // Of the same scope another graph, by new data in the page: the reader stays where they are in it.
    if (last && last.data !== data && last.scope === p.fitKey) return;
    const firstFit = !last;
    const sel = selectedRef.current;
    requestAnimationFrame(() => {
      const duration = firstFit || reduce ? 0 : 450;
      // On load with a selection, open on the selected node; otherwise the scope's initial view.
      if (!(firstFit && !embedded && sel && centreOnRef.current(sel, 0))) smartFitRef.current(duration);
      setReady(true);
    });
  }, [fitKey, p.fitKey, data, arriving, reduce, embedded]);

  useEffect(() => {
    if (p.reveal) centreOnRef.current(p.reveal.id, reduce ? 0 : 450);
  }, [p.reveal, reduce]);

  // The two below do so once for a selection and what covers it: not again for a new layout, which new data brings too.
  const slid = useRef('');
  const under = selected ? `${selected} ${p.drawer} ${p.rightInset}` : '';
  // A node selected under the phone drawer (low snap point) slides into the part of the canvas above it.
  useEffect(() => {
    const el = wrapRef.current;
    if (!selected) slid.current = '';
    if (!selected || !el || !ready || !p.drawer) return;
    const b = layout.nodes.get(selected);
    if (!b || slid.current === under) return;
    slid.current = under;
    const rect = el.getBoundingClientRect();
    const visibleBottom = Math.min(el.clientHeight, window.innerHeight * (1 - p.drawer) - rect.top);
    const vp = rf.getViewport();
    const top = b.y * vp.zoom + vp.y;
    const bottom = (b.y + b.height) * vp.zoom + vp.y;
    if (bottom <= visibleBottom - 12 && top >= 8) return;
    const y = Math.max(visibleBottom, 120) / 2 - (b.y + b.height / 2) * vp.zoom;
    void rf.setViewport({ x: vp.x, y, zoom: vp.zoom }, { duration: reduce ? 0 : 300 });
  }, [selected, under, p.drawer, ready, layout, rf, reduce]);

  // A node selected under the detail panel slides into the visible part of the canvas.
  useEffect(() => {
    const el = wrapRef.current;
    if (!selected || !el || !ready || !p.rightInset) return;
    const b = layout.nodes.get(selected);
    if (!b || slid.current === under) return;
    slid.current = under;
    const vp = rf.getViewport();
    const right = (b.x + b.width) * vp.zoom + vp.x;
    if (right > el.clientWidth - p.rightInset - 16) centreOnRef.current(selected, reduce ? 0 : 350);
  }, [selected, under, p.rightInset, ready, layout, rf, reduce]);

  const minimapColor = useCallback((n: Node) => {
    const g = (n.data as { g: GNode }).g;
    if (g.type === 'group') return g.groupKind === 'milestone' ? 'var(--wash-strong)' : 'transparent';
    const e = g.entity ? atlas.get(g.entity) : undefined;
    const w = e && (e.kind === 'task' || e.kind === 'milestone') ? e.work : undefined;
    if (p.chain && g.chain) return 'var(--ink-1)';
    if (w === 'COMPLETE') return 'var(--st-good)';
    if (w === 'IN PROGRESS') return 'var(--st-active)';
    if (w === 'BLOCKED') return 'var(--st-critical)';
    return 'var(--axis)';
  }, [atlas, p.chain]);

  const display = useMemo<GraphDisplay>(
    () => ({ model, dir, chain: p.chain, queue: p.queue, compact, selected, embedded, onToggleCollapse: p.onToggleCollapse }),
    [model, dir, p.chain, p.queue, compact, selected, embedded, p.onToggleCollapse],
  );

  return (
    <GraphUiContext.Provider value={store}>
      <GraphDisplayContext.Provider value={display}>
        <div
          ref={wrapRef}
          className={cn('g-canvas relative h-full w-full', !reduce && 'g-animate', p.className)}
          onKeyDown={onKeyDown}
          onFocusCapture={onFocusCapture}
          onBlurCapture={onLeave}
          data-testid="graph-canvas"
          data-layout-ms={layout.ms}
          data-ready={ready ? '1' : undefined}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            zIndexMode="manual"
            minZoom={0.04}
            maxZoom={2.2}
            onInit={inst => applyZoom(inst.getZoom())}
            onMove={onMove}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            edgesFocusable={false}
            deleteKeyCode={null}
            selectionKeyCode={null}
            multiSelectionKeyCode={null}
            zoomOnDoubleClick={false}
            zoomOnScroll={false}
            panOnScroll={!embedded}
            preventScrolling={!embedded}
            // ⌘ / Ctrl + wheel zooms (a trackpad pinch too); the plain wheel pans on the page.
            zoomActivationKeyCode={['Meta', 'Control']}
            onlyRenderVisibleElements={nodes.length > 160}
            onNodeMouseEnter={onNodeEnter}
            onNodeMouseMove={onNodeMove}
            onNodeMouseLeave={onLeave}
            onEdgeMouseEnter={onEdgeEnter}
            onEdgeMouseMove={onEdgeMove}
            onEdgeMouseLeave={onLeave}
            onNodeClick={onNodeClick}
            onNodeDoubleClick={onNodeDoubleClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={() => !embedded && onSelect?.(undefined)}
            attributionPosition="top-right"
            ariaLabelConfig={ARIA}
            aria-label={p.ariaLabel ?? '依赖图'}
            className={cn('transition-opacity duration-200', !ready && 'opacity-0', p.stale && 'opacity-55')}
          >
            {p.minimap && (
              <MiniMap
                position="bottom-right"
                pannable
                zoomable
                nodeColor={minimapColor}
                nodeBorderRadius={4}
                ariaLabel="小地图"
                className="!m-3 max-md:!hidden"
                style={{ width: 196, height: 124 }}
              />
            )}
            {p.controls !== 'none' && (
              <Panel position={embedded ? 'bottom-right' : 'bottom-left'} className={embedded ? '!m-2' : '!m-3'}>
                <ZoomControls compact={embedded} onFit={() => void rf.fitView({ ...fitOptions, duration: reduce ? 0 : 400 })} />
              </Panel>
            )}
          </ReactFlow>
          {canHover && <HoverTip model={model} container={wrapRef} />}
          {p.overlay}
        </div>
      </GraphDisplayContext.Provider>
    </GraphUiContext.Provider>
  );
}

function ZoomControls({ onFit, compact }: { onFit: () => void; compact?: boolean }) {
  const rf = useReactFlow();
  const btn = cn(
    'inline-flex items-center justify-center text-ink-2 transition-colors hover:bg-wash hover:text-ink-1',
    compact ? 'size-8' : 'size-9 max-md:size-11',
  );
  return (
    <div className={cn('flex overflow-hidden rounded-lg border border-line bg-surface shadow-pop', compact ? 'flex-row [&>button+button]:border-l [&>button+button]:border-t-0' : 'flex-col')} role="group" aria-label="缩放">
      <button type="button" className={btn} onClick={() => void rf.zoomIn({ duration: 200 })} aria-label="放大" title="放大（或按住 ⌘ / Ctrl 滚动）">
        <Plus className="size-4" />
      </button>
      <button type="button" className={cn(btn, 'border-t border-line')} onClick={() => void rf.zoomOut({ duration: 200 })} aria-label="缩小" title="缩小（或按住 ⌘ / Ctrl 滚动）">
        <Minus className="size-4" />
      </button>
      <button type="button" className={cn(btn, 'border-t border-line')} onClick={onFit} aria-label="适配视图" title="适配视图" data-testid="graph-fit">
        <Maximize className="size-4" />
      </button>
    </div>
  );
}

