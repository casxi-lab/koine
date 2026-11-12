// The roadmap canvas: React Flow with the custom card / stage nodes and road edges, a backdrop of
// lanes and rows under it, sticky lane headers, legend, zoom controls, minimap (desktop) and an
// edge tooltip. Pan with drag or scroll, zoom with pinch or ⌘/Ctrl + scroll.

import '@xyflow/react/dist/base.css';
import './roadmap.css';
import { MiniMap, Panel, ReactFlow, ReactFlowProvider, useReactFlow, useStore, type Viewport } from '@xyflow/react';
import { ArrowUpToLine, ChevronDown, Info, Maximize, Minus, Plus } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { useTheme } from '@/lib/theme';
import { EdgeNumber, EdgeSample } from './bits';
import { RoadmapContext, useRoadmap, type RoadmapContextValue } from './context';
import { G } from './geometry';
import { EDGE_GROUPS, GROUP_HINT, GROUP_LABEL, unitName, type EdgeGroup } from './model';
import { edgeTypes, minimapColor, nodeTypes, type CardNode, type RoadFlowEdge, type StageNode } from './nodes';
import { useFocusStore } from './state';

const HEADER_H = 52; // sticky lane header band (screen px)

export function RoadmapCanvas({ rightInset, fitKey }: { rightInset: number; fitKey?: string }) {
  return (
    <ReactFlowProvider>
      <CanvasInner rightInset={rightInset} fitKey={fitKey} />
    </ReactFlowProvider>
  );
}

function CanvasInner({ rightInset, fitKey }: { rightInset: number; fitKey?: string }) {
  const ctx = useRoadmap();
  const { model, layout, params } = ctx;
  const desktop = useIsDesktop();
  const theme = useTheme(s => s.theme);
  const reduce = useReducedMotion();
  const rf = useReactFlow();
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>();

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

  const initial = useCallback(
    (w: number): Viewport => {
      const zoom = Math.min(1, Math.max(0.3, (w - 24) / layout.width));
      return { x: Math.max((w - layout.width * zoom) / 2, 8), y: 0, zoom };
    },
    [layout.width],
  );
  const duration = reduce ? 0 : 320;

  /** Fit a flow-space rectangle into the visible area (left of the side panel, below the headers). */
  const fitRect = useCallback(
    (rect: { x: number; y: number; w: number; h: number }, maxZoom = 1) => {
      if (!size) return;
      const aw = Math.max(size.w - rightInset - 32, 120);
      const ah = Math.max(size.h - HEADER_H - 24, 120);
      const zoom = Math.min(maxZoom, Math.max(0.3, Math.min(aw / rect.w, ah / rect.h)));
      const x = 16 + (aw - rect.w * zoom) / 2 - rect.x * zoom;
      const y = HEADER_H + (ah - rect.h * zoom) / 2 - rect.y * zoom;
      void rf.setViewport({ x, y, zoom }, { duration });
    },
    [size, rightInset, rf, duration],
  );

  const reveal = useCallback(
    (cardId: string) => {
      const b = layout.cards.get(cardId);
      if (!b || !size) return;
      const { x, y, zoom } = rf.getViewport();
      const sx = b.x * zoom + x;
      const sy = b.y * zoom + y;
      const vw = size.w - rightInset;
      const visibleH = Math.min(b.h * zoom, size.h - HEADER_H - 16);
      const inside = sx >= 8 && sx + b.w * zoom <= vw - 8 && sy >= HEADER_H && sy + visibleH <= size.h - 8;
      if (inside) return;
      const z = Math.max(zoom, 0.6);
      const cx = b.x + b.w / 2 + rightInset / 2 / z;
      const cy = b.y + Math.min(b.h, (size.h - HEADER_H) / z - 40) / 2 - HEADER_H / 2 / z;
      void rf.setCenter(cx, cy, { zoom: z, duration });
    },
    [layout, size, rightInset, rf, duration],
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

  return (
    <RoadmapContext.Provider value={value}>
      <div
        ref={ref}
        className="rm-flow relative h-full w-full overflow-hidden rounded-xl border border-line bg-plane"
        data-testid="roadmap-canvas"
      >
        {size && (
          <>
            <Backdrop />
            <div className="absolute inset-0">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                defaultViewport={initial(size.w)}
                minZoom={0.25}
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
                colorMode={theme}
                attributionPosition="top-right"
                onPaneClick={() => {
                  if (params.sel || params.edge) ctx.update({ sel: null, edge: null });
                }}
                translateExtent={[
                  [-400, -300],
                  [layout.width + 400, layout.height + 400],
                ]}
                aria-label="版本路线图画布"
              >
                <Panel position="bottom-left" className="!m-3">
                  {desktop ? (
                    <LegendBar maxWidth={size.w - rightInset - (size.w - rightInset > 760 ? 280 : 90)} />
                  ) : (
                    <Legend />
                  )}
                </Panel>
                <Panel position="bottom-right" className="!m-3" style={{ right: rightInset }}>
                  <ZoomControls onFit={() => fitRect({ x: 0, y: 0, w: layout.width, h: layout.height }, 1)} onTop={() => void rf.setViewport(initial(size.w), { duration })} />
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
  const top = Math.max(8, y + (G.TOP - 52) * zoom);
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
          表格写明，参与排序
        </span>
        <span className="flex items-center gap-1.5">
          <EdgeSample group="crit" structured={0} />
          正文提及，不参与排序
        </span>
        <span>线宽表示任务级关系的条数；编号见连线表。</span>
        <span>「示意」：版本没有跨项目约束，所在层只是示意。</span>
      </div>
    </div>
  );
  if (inline) return body;
  return (
    <div className={cn('rounded-xl border border-line bg-surface/95 shadow-pop backdrop-blur-md', open ? 'w-64' : 'w-auto')} data-testid="roadmap-legend">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex h-9 w-full items-center gap-2 rounded-xl px-3 text-left text-xs font-medium text-ink-1 max-md:h-11"
      >
        图例
        <ChevronDown className={cn('ml-auto size-4 text-ink-3 transition-transform', !open && 'rotate-180')} />
      </button>
      {open && <div className="px-2 pb-2.5">{body}</div>}
    </div>
  );
}

/** Desktop legend: one row of toggles at the bottom of the canvas, explanations in a popover. */
function LegendBar({ maxWidth }: { maxWidth: number }) {
  const { model, params, toggleGroup } = useRoadmap();
  const counts = useMemo(() => {
    const m = new Map<EdgeGroup, number>();
    for (const e of model.edges) if (e.group === 'seq' || e.cross) m.set(e.group, (m.get(e.group) ?? 0) + 1);
    return m;
  }, [model]);
  return (
    <div
      className="flex flex-wrap items-center gap-0.5 rounded-xl border border-line bg-surface/95 p-1 shadow-pop backdrop-blur-md"
      style={{ maxWidth: Math.max(maxWidth, 240) }}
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
          <EdgeSample group="crit" structured={0} />
          点线：正文提及，不参与排序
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
  const ranking = e.dropped ? '已忽略：成环中最弱的一条' : e.constrains ? '参与排序' : e.group === 'seq' ? '次序浮动，不参与排序' : '不参与排序';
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
