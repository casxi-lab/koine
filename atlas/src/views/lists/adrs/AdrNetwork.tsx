// The ADR relation network on a React Flow canvas: pan, zoom (pinch on touch), three layouts that
// morph into each other (positions tween unless reduced motion is requested), hover or keyboard
// focus isolates a node's relations and labels them with their verbs, a hover tooltip reads an
// edge's clauses, click selects (the page shows the details), double-click or Shift+Enter opens the
// ADR. Edges are neutral ink; the line style carries how strongly a relation changes its target
// (heavy solid 改变, thin solid 补充, dashed 背景), arrows point at the ADR acted on.

import '@xyflow/react/dist/base.css';
import './adrs.css';
import {
  BaseEdge, EdgeLabelRenderer, Handle, Panel, Position, ReactFlow, ReactFlowProvider, useReactFlow, useStore,
  type Edge, type EdgeProps, type Node, type NodeProps,
} from '@xyflow/react';
import { Maximize, Minus, Plus } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import type { Adr } from '@shared/model';
import { projectLabel } from '@/components/ProjectBadge';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { mdToPlain, plainTitle } from '@/lib/format';
import { useCanHover } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { RELATION, type RelationWeight } from '@/views/entity/labels';
import { RichTitle } from '@/components/RichTitle';
import { layoutNetwork, neighboursOf, primaryProject, verbsOf, type AxisTick, type Band, type LayoutMode, type NetEdge, type NetLayout, type Placed } from './model';

export const WEIGHT_STROKE: Record<RelationWeight, { w: number; dash?: string }> = {
  changes: { w: 2.25 },
  adds: { w: 1.25 },
  context: { w: 1.25, dash: '5 4' },
};

const ARIA = {
  'node.a11yDescription.default': '按 Enter 查看详情，Shift+Enter 打开 ADR，Esc 取消选择。',
  'node.a11yDescription.keyboardDisabled': '按 Enter 查看详情，Shift+Enter 打开 ADR，Esc 取消选择。',
  'edge.a11yDescription.default': 'ADR 关系',
  'controls.ariaLabel': '缩放',
  'handle.ariaLabel': '连接点',
};

export interface AdrNetworkProps {
  adrs: Adr[];
  edges: NetEdge[];
  mode: LayoutMode;
  selected?: string;
  onSelect: (id?: string) => void;
  onOpen: (id: string) => void;
  className?: string;
  /** Width covered on the right by the detail panel (kept clear when centring). */
  rightInset?: number;
}

export function AdrNetwork(props: AdrNetworkProps) {
  return (
    <ReactFlowProvider>
      <Inner {...props} />
    </ReactFlowProvider>
  );
}

// ------------------------------------------------------------------------------------------------
// Nodes

interface AdrNodeData extends Record<string, unknown> {
  adr: Adr;
  compact: boolean;
  dim: boolean;
  hl: boolean;
  sel: boolean;
}
interface BandData extends Record<string, unknown> {
  band: Band;
}
interface TickData extends Record<string, unknown> {
  tick: AxisTick;
}
type AdrFlowNode = Node<AdrNodeData, 'adr'>;
type BandFlowNode = Node<BandData, 'band'>;
type TickFlowNode = Node<TickData, 'tick'>;
type FlowNode = AdrFlowNode | BandFlowNode | TickFlowNode;

/** Zoom below which nodes show only their number (titles are unreadable there). */
const FAR = 0.68;
const useZoom = () => useStore(s => s.transform[2]);

const AdrNode = memo(function AdrNode({ data }: NodeProps<AdrFlowNode>) {
  const { adr: a, compact, dim, hl, sel } = data;
  const zoom = useZoom();
  const far = zoom < FAR;
  const p = primaryProject(a);
  const num = String(a.number).padStart(4, '0');
  // Numbers stay legible when zoomed out: the font grows as the zoom shrinks (capped by the box).
  const bigFont = Math.min(compact ? 24 : 30, Math.max(compact ? 12 : 14, 12.5 / zoom));
  return (
    <>
      <Handle type="target" position={Position.Left} className="adr-handle" isConnectable={false} />
      <div
        className={cn(
          'adr-node relative flex h-full w-full min-w-0 flex-col justify-center overflow-hidden rounded-lg border bg-surface transition-[opacity,box-shadow,border-color] duration-150',
          compact || far ? 'items-center px-2' : 'gap-0.5 pl-3 pr-2',
          sel ? 'border-ink-1 shadow-[0_0_0_1px_var(--ink-1)]' : hl ? 'border-line-strong shadow-pop' : 'border-line shadow-[0_1px_2px_rgb(0_0_0/0.05)]',
          a.status !== 'accepted' && 'border-dashed',
          dim && 'opacity-30',
        )}
        title={compact || far ? `${a.id}：${plainTitle(a.title)}` : undefined}
      >
        <span aria-hidden className="absolute inset-y-1.5 left-1 w-[3px] rounded-full" style={{ background: projectColor(p) }} />
        {compact || far ? (
          <span className="flex min-w-0 flex-col items-center leading-none">
            <span className="font-mono font-semibold text-ink-1" style={{ fontSize: bigFont }}>
              {num}
            </span>
            {!compact && zoom >= 0.42 && <span className="mt-1 max-w-full truncate text-[11px] text-ink-3" style={{ fontSize: Math.min(15, 9 / zoom) }}>{projectLabel(p)}</span>}
          </span>
        ) : (
          <>
            <span className="flex min-w-0 items-center gap-1.5 text-[10.5px] leading-none text-ink-3">
              <span className="font-mono text-[11px] font-semibold text-ink-1">{a.id}</span>
              <span className="tabular">{a.day?.slice(5)}</span>
              <span className="ml-auto truncate">{projectLabel(p)}</span>
            </span>
            <span className="truncate text-[12px] leading-snug text-ink-1"><RichTitle text={a.title} /></span>
          </>
        )}
      </div>
      <Handle type="source" position={Position.Right} className="adr-handle" isConnectable={false} />
    </>
  );
});

function BandNode({ data }: NodeProps<BandFlowNode>) {
  const b = data.band;
  const zoom = useZoom();
  return (
    <div className="relative h-full w-full rounded-xl border border-line/70 bg-wash/50" style={{ width: b.w, height: b.h }}>
      <span className="absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 font-medium text-ink-2" style={{ fontSize: Math.min(24, Math.max(12, 11.5 / zoom)) }}>
        {b.project && <span aria-hidden className="w-[3px] self-stretch rounded-full" style={{ background: projectColor(b.project) }} />}
        {b.project ? projectLabel(b.project) : b.label}
      </span>
    </div>
  );
}

function TickNode({ data }: NodeProps<TickFlowNode>) {
  const zoom = useZoom();
  return (
    <span className="tabular block whitespace-nowrap text-ink-3" style={{ fontSize: Math.min(22, Math.max(11, 10.5 / zoom)) }}>
      {data.tick.label}
    </span>
  );
}

const NODE_TYPES = { adr: AdrNode, band: BandNode, tick: TickNode };

// ------------------------------------------------------------------------------------------------
// Edges

interface RelData extends Record<string, unknown> {
  e: NetEdge;
  s: Placed;
  t: Placed;
  center?: { x: number; y: number };
  dim: boolean;
  hl: boolean;
  label: boolean;
  /** The edge itself is hovered: label it at any zoom. */
  forced: boolean;
}
type RelFlowEdge = Edge<RelData, 'rel'>;

/** Where the segment from the centre of `b` towards (px, py) leaves the box. */
function exit(b: Placed, px: number, py: number): [number, number] {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const dx = px - cx, dy = py - cy;
  if (!dx && !dy) return [cx, cy];
  const s = Math.min((b.w / 2 + 2) / Math.abs(dx || 1e-9), (b.h / 2 + 2) / Math.abs(dy || 1e-9));
  return [cx + dx * s, cy + dy * s];
}

export function edgeGeometry(s: Placed, t: Placed, center?: { x: number; y: number }) {
  const sc = [s.x + s.w / 2, s.y + s.h / 2], tc = [t.x + t.w / 2, t.y + t.h / 2];
  const mx = (sc[0] + tc[0]) / 2, my = (sc[1] + tc[1]) / 2;
  const dx = tc[0] - sc[0], dy = tc[1] - sc[1];
  const len = Math.hypot(dx, dy) || 1;
  let c: [number, number];
  if (center) c = [mx + (center.x - mx) * 0.62, my + (center.y - my) * 0.62];
  else {
    const k = Math.min(70, len * 0.16);
    c = [mx - (dy / len) * k, my + (dx / len) * k];
  }
  const [x1, y1] = exit(s, c[0], c[1]);
  const [x2, y2] = exit(t, c[0], c[1]);
  // Arrowhead at the target, pointing along the tangent (control → end).
  const ax = x2 - c[0], ay = y2 - c[1];
  const al = Math.hypot(ax, ay) || 1;
  const ux = ax / al, uy = ay / al;
  const size = 7;
  const bx = x2 - ux * size, by = y2 - uy * size;
  const arrow = `M${x2},${y2}L${bx - uy * size * 0.55},${by + ux * size * 0.55}L${bx + uy * size * 0.55},${by - ux * size * 0.55}Z`;
  // Stop the line at the arrow's base.
  const path = `M${x1},${y1}Q${c[0]},${c[1]} ${bx},${by}`;
  const lx = 0.25 * x1 + 0.5 * c[0] + 0.25 * x2, ly = 0.25 * y1 + 0.5 * c[1] + 0.25 * y2;
  return { path, arrow, lx, ly };
}

const RelEdge = memo(function RelEdge({ id, data }: EdgeProps<RelFlowEdge>) {
  const zoom = useZoom();
  if (!data) return null;
  const { e, s, t, center, dim, hl, forced } = data;
  const label = data.label && (forced || zoom >= FAR);
  const { path, arrow, lx, ly } = edgeGeometry(s, t, center);
  const st = WEIGHT_STROKE[e.weight];
  const color = hl ? 'var(--ink-1)' : e.weight === 'changes' ? 'var(--ink-2)' : 'var(--ink-3)';
  const opacity = dim ? 0.1 : 1;
  return (
    <g className="adr-edge" data-edge={id}>
      <BaseEdge id={id} path={path} interactionWidth={16} style={{ stroke: color, strokeWidth: st.w + (hl ? 0.5 : 0), strokeDasharray: st.dash, opacity, fill: 'none' }} />
      <path d={arrow} style={{ fill: color, opacity }} />
      {label && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none absolute rounded-md border border-line bg-surface/95 px-1.5 py-0.5 text-[10.5px] font-medium leading-tight text-ink-1 shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px) scale(${Math.min(2.4, Math.max(1, 0.95 / zoom))})` }}
          >
            {verbsOf(e.types)}
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
});

const EDGE_TYPES = { rel: RelEdge };

// ------------------------------------------------------------------------------------------------
// Canvas

type Hover = { kind: 'node' | 'edge'; id: string; x: number; y: number };

function useTweened(target: Map<string, Placed>, reduce: boolean): Map<string, Placed> {
  const [shown, setShown] = useState(target);
  const cur = useRef(target);
  useEffect(() => {
    const from = cur.current;
    if (reduce || from === target) {
      cur.current = target;
      setShown(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 460);
      const ease = 1 - (1 - k) ** 3;
      const m = new Map<string, Placed>();
      for (const [id, p] of target) {
        const f = from.get(id);
        if (!f) m.set(id, p);
        else m.set(id, { x: f.x + (p.x - f.x) * ease, y: f.y + (p.y - f.y) * ease, w: p.w, h: p.h });
      }
      cur.current = k >= 1 ? target : m;
      setShown(k >= 1 ? target : m);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return shown;
}

function boundsOf(lay: NetLayout) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of lay.pos.values()) {
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.h);
  }
  for (const b of lay.bands) {
    x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h);
  }
  for (const t of lay.ticks) {
    x0 = Math.min(x0, t.x);
    y0 = Math.min(y0, t.y);
  }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, width: 1, height: 1 };
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

function Inner({ adrs, edges, mode, selected, onSelect, onOpen, className, rightInset = 0 }: AdrNetworkProps) {
  const rf = useReactFlow();
  const reduce = !!useReducedMotion();
  const canHover = useCanHover();
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | undefined>();
  const [ready, setReady] = useState(false);
  // Canvas aspect (width / height, in 0.25 steps) so the force layout fills phones and desktops alike.
  const [aspect, setAspect] = useState(1.9);
  const userMoved = useRef(false);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!el.clientHeight) return;
        const a = Math.round((el.clientWidth / el.clientHeight) * 4) / 4;
        setAspect(Math.max(0.5, Math.min(2.5, a || 1)));
      });
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const layout = useMemo(() => layoutNetwork(mode, adrs, edges, aspect), [mode, adrs, edges, aspect]);
  const shown = useTweened(layout.pos, reduce);
  const byId = useMemo(() => new Map(adrs.map(a => [a.id, a])), [adrs]);

  // Highlight: the hovered node (or edge ends), else the selection.
  const focusId = hover?.kind === 'node' ? hover.id : selected && byId.has(selected) ? selected : undefined;
  const hoverEdge = hover?.kind === 'edge' ? edges.find(e => e.id === hover.id) : undefined;
  const lit = useMemo(() => {
    if (hoverEdge) return new Set([hoverEdge.from, hoverEdge.to]);
    return focusId ? neighboursOf(edges, focusId) : undefined;
  }, [edges, focusId, hoverEdge]);

  const nodes = useMemo<FlowNode[]>(() => {
    const out: FlowNode[] = [];
    for (const b of layout.bands) {
      out.push({ id: b.id, type: 'band', position: { x: b.x, y: b.y }, data: { band: b }, width: b.w, height: b.h, selectable: false, draggable: false, focusable: false, zIndex: -1 });
    }
    for (const t of layout.ticks) {
      out.push({ id: t.id, type: 'tick', position: { x: t.x, y: t.y }, data: { tick: t }, selectable: false, draggable: false, focusable: false });
    }
    for (const a of adrs) {
      const p = shown.get(a.id);
      if (!p) continue;
      out.push({
        id: a.id,
        type: 'adr',
        position: { x: p.x, y: p.y },
        width: p.w,
        height: p.h,
        data: { adr: a, compact: layout.compact, dim: !!lit && !lit.has(a.id), hl: !!lit && lit.has(a.id) && a.id !== selected, sel: a.id === selected },
        ariaLabel: `${a.id}：${plainTitle(a.title)}`,
        draggable: false,
        selectable: false,
      });
    }
    return out;
  }, [adrs, shown, layout, lit, selected]);

  const flowEdges = useMemo<RelFlowEdge[]>(() => {
    const out: RelFlowEdge[] = [];
    for (const e of edges) {
      const s = shown.get(e.from), t = shown.get(e.to);
      if (!s || !t) continue;
      const touches = !!lit && lit.has(e.from) && lit.has(e.to) && (hoverEdge ? hoverEdge.id === e.id : e.from === focusId || e.to === focusId);
      out.push({
        id: e.id,
        type: 'rel',
        source: e.from,
        target: e.to,
        data: { e, s, t, center: layout.center, dim: !!lit && !touches, hl: touches, label: touches, forced: hoverEdge?.id === e.id },
        ariaLabel: `${e.from} ${verbsOf(e.types)} ${e.to}`,
        zIndex: touches ? 2 : 0,
      });
    }
    return out;
  }, [edges, shown, lit, layout.center, focusId, hoverEdge]);

  // Fit the whole layout when the layout (or the set of ADRs) changes.
  const fitKey = `${mode}|${aspect}|${adrs.length}|${adrs[0]?.id ?? ''}|${adrs[adrs.length - 1]?.id ?? ''}`;
  const data = useAtlas(), fitted = useRef<unknown>(undefined);
  useEffect(() => {
    if (!ready) return;
    // Another set by new data in the page: the reader stays where they are.
    const arrived = fitted.current !== undefined && fitted.current !== data;
    fitted.current = data;
    if (arrived) return;
    userMoved.current = false;
    // Wait a frame so the canvas has its final size.
    const raf = requestAnimationFrame(() => rf.fitBounds(boundsOf(layout), { padding: 0.08, duration: reduce ? 0 : 420 }));
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, ready, data]);
  // Refit when the canvas is resized, until the reader pans or zooms.
  useEffect(() => {
    const el = wrap.current;
    if (!el || !ready) return;
    let last = `${el.clientWidth}x${el.clientHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${el.clientWidth}x${el.clientHeight}`;
      if (now === last || userMoved.current) return;
      last = now;
      rf.fitBounds(boundsOf(layout), { padding: 0.08, duration: 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready, layout, rf]);

  // Bring the selection into view when it changes from outside (list, detail panel).
  const lastSel = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!ready || !selected || selected === lastSel.current) {
      lastSel.current = selected;
      return;
    }
    lastSel.current = selected;
    const p = layout.pos.get(selected);
    const el = wrap.current;
    if (!p || !el) return;
    const vp = rf.getViewport();
    const sx = p.x * vp.zoom + vp.x, sy = p.y * vp.zoom + vp.y;
    const w = el.clientWidth - rightInset, h = el.clientHeight;
    if (sx > 0 && sy > 0 && sx + p.w * vp.zoom < w && sy + p.h * vp.zoom < h) return;
    const zoom = Math.max(vp.zoom, 0.8);
    rf.setCenter(p.x + p.w / 2 + rightInset / 2 / zoom, p.y + p.h / 2, { zoom, duration: reduce ? 0 : 380 });
  }, [selected, ready, layout, rf, reduce, rightInset]);

  const tip = (kind: Hover['kind'], id: string, ev: { clientX: number; clientY: number }) => {
    if (!canHover) return;
    const r = wrap.current?.getBoundingClientRect();
    if (!r) return;
    setHover({ kind, id, x: ev.clientX - r.left, y: ev.clientY - r.top });
  };

  const onKeyDown = useCallback(
    (ev: KeyboardEvent<HTMLDivElement>) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>('.react-flow__node');
      const id = el?.dataset.id;
      if (ev.key === 'Escape') {
        onSelect(undefined);
        return;
      }
      if (!id || !byId.has(id)) return;
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        if (ev.shiftKey) onOpen(id);
        else onSelect(id);
      }
    },
    [byId, onOpen, onSelect],
  );

  const hoveredAdr = hover?.kind === 'node' ? byId.get(hover.id) : undefined;

  return (
    <div
      ref={wrap}
      className={cn('adr-net relative min-w-0 overflow-hidden', className)}
      onKeyDown={onKeyDown}
      onFocus={ev => {
        const id = (ev.target as HTMLElement).closest<HTMLElement>('.react-flow__node')?.dataset.id;
        if (id && byId.has(id)) setHover({ kind: 'node', id, x: -1, y: -1 });
      }}
      onBlur={() => setHover(h => (h && h.x === -1 ? undefined : h))}
      onPointerLeave={(ev: RPointerEvent) => ev.pointerType === 'mouse' && setHover(undefined)}
      data-testid="adr-network"
    >
      <ReactFlow<FlowNode, RelFlowEdge>
        nodes={nodes}
        edges={flowEdges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onInit={() => setReady(true)}
        onMoveStart={ev => {
          if (ev) userMoved.current = true;
        }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        nodesFocusable
        edgesFocusable={false}
        minZoom={0.15}
        maxZoom={2.2}
        zoomOnDoubleClick={false}
        ariaLabelConfig={ARIA}
        onNodeClick={(_, n) => n.type === 'adr' && onSelect(n.id === selected ? undefined : n.id)}
        onNodeDoubleClick={(_, n) => n.type === 'adr' && onOpen(n.id)}
        onPaneClick={() => onSelect(undefined)}
        onNodeMouseEnter={(ev, n) => n.type === 'adr' && tip('node', n.id, ev)}
        onNodeMouseMove={(ev, n) => n.type === 'adr' && tip('node', n.id, ev)}
        onNodeMouseLeave={() => setHover(undefined)}
        onEdgeMouseEnter={(ev, e) => tip('edge', e.id, ev)}
        onEdgeMouseMove={(ev, e) => tip('edge', e.id, ev)}
        onEdgeMouseLeave={() => setHover(undefined)}
        onEdgeClick={(_, e) => onSelect(e.source)}
        proOptions={{ hideAttribution: false }}
        className="!bg-transparent"
      >
        <Panel position="bottom-left" className="!m-2">
          <ZoomControls onFit={() => rf.fitBounds(boundsOf(layout), { padding: 0.08, duration: reduce ? 0 : 320 })} />
        </Panel>
      </ReactFlow>
      {hover && hover.x >= 0 && (hoveredAdr || hoverEdge) && (
        <div
          className="pointer-events-none absolute z-10 w-64 rounded-lg border border-line bg-surface/95 px-3 py-2 text-xs shadow-pop backdrop-blur-sm"
          style={{
            left: Math.min(hover.x + 14, (wrap.current?.clientWidth ?? 600) - 268),
            top: Math.min(hover.y + 14, (wrap.current?.clientHeight ?? 400) - 120),
          }}
          role="status"
        >
          {hoveredAdr ? <NodeTip a={hoveredAdr} edges={edges} /> : hoverEdge ? <EdgeTip e={hoverEdge} byId={byId} /> : null}
        </div>
      )}
    </div>
  );
}

function NodeTip({ a, edges }: { a: Adr; edges: NetEdge[] }) {
  const out = edges.filter(e => e.from === a.id);
  const inn = edges.filter(e => e.to === a.id);
  return (
    <>
      <div className="flex items-baseline gap-2">
        <span className="font-mono font-semibold text-ink-1">{a.id}</span>
        <span className="tabular text-ink-3">{a.day}</span>
      </div>
      <div className="mt-0.5 font-medium leading-snug text-ink-1"><RichTitle text={a.title} /></div>
      <div className="mt-1.5 flex gap-3 text-ink-2">
        <span>
          <span className="tabular font-semibold text-ink-1">{out.length}</span> 个指向
        </span>
        <span>
          <span className="tabular font-semibold text-ink-1">{inn.length}</span> 个被指向
        </span>
        <span>
          <span className="tabular font-semibold text-ink-1">{a.decisions.length}</span> 条决策
        </span>
      </div>
      <div className="mt-1 text-ink-3">单击查看详情，双击打开</div>
    </>
  );
}

function EdgeTip({ e, byId }: { e: NetEdge; byId: Map<string, Adr> }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-1 text-ink-1">
        <span className="font-mono font-semibold">{e.from}</span>
        <span className="font-medium">{verbsOf(e.types)}</span>
        <span className="font-mono font-semibold">{e.to}</span>
      </div>
      <div className="mt-0.5 truncate text-ink-3">{byId.get(e.to)?.title}</div>
      <ul className="mt-1.5 flex flex-col gap-1">
        {e.rels.slice(0, 3).map((r, i) => (
          <li key={i} className="leading-snug text-ink-2">
            <span className="font-medium text-ink-1">{RELATION[r.type]?.label ?? r.type}</span>
            {r.part && <span className="text-ink-2">（{r.part}）</span>}
            {r.text && <span className="line-clamp-2 text-ink-3">{mdToPlain(r.text, 140)}</span>}
          </li>
        ))}
        {e.rels.length > 3 && <li className="text-ink-3">另 {e.rels.length - 3} 条</li>}
      </ul>
    </>
  );
}

function ZoomControls({ onFit }: { onFit: () => void }) {
  const rf = useReactFlow();
  const btn = 'inline-flex size-8 items-center justify-center text-ink-2 hover:bg-wash hover:text-ink-1 max-md:size-10 [&_svg]:size-4';
  return (
    <div className="flex overflow-hidden rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.06)]" role="group" aria-label="缩放">
      <button type="button" className={btn} onClick={() => rf.zoomIn({ duration: 160 })} aria-label="放大">
        <Plus />
      </button>
      <button type="button" className={cn(btn, 'border-x border-line')} onClick={() => rf.zoomOut({ duration: 160 })} aria-label="缩小">
        <Minus />
      </button>
      <button type="button" className={btn} onClick={onFit} aria-label="适配视图">
        <Maximize />
      </button>
    </div>
  );
}
