// ELK layered layout of a graph model, computed in a Web Worker (elkjs' GWT build runs in
// elk-worker.min.js; the main thread only posts the graph). Results are cached per graph shape and
// direction, so toggling back to an earlier scope is instant.
//
// Coordinates come back absolute (elk.json.shapeCoords / edgeCoords = ROOT): React Flow draws
// every node, groups included, at its root position and edges along ELK's orthogonal routes.

import ELK, { type ElkExtendedEdge, type ElkNode } from 'elkjs/lib/elk-api';
import elkWorkerUrl from 'elkjs/lib/elk-worker.min.js?url';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GraphModel, GNode, NodeSizes } from './model';

export type Direction = 'RIGHT' | 'DOWN';

export interface Point { x: number; y: number }
export interface Box { x: number; y: number; width: number; height: number }

export interface LayoutResult {
  key: string;
  nodes: Map<string, Box>;
  /** Orthogonal route of each laid-out edge (start, bends, end). */
  routes: Map<string, Point[]>;
  width: number;
  height: number;
  ms: number;
}

type ElkInstance = InstanceType<typeof ELK>;
let elk: ElkInstance | undefined;
function engine(): ElkInstance {
  // Classic worker: elk-worker.min.js is a plain script that installs its own message handler.
  elk ??= new ELK({ workerFactory: () => new Worker(elkWorkerUrl, { name: 'elk-layout' }) });
  return elk;
}

const CACHE_LIMIT = 32;
const cache = new Map<string, LayoutResult>();
const inflight = new Map<string, Promise<LayoutResult>>();

function remember(r: LayoutResult) {
  cache.delete(r.key);
  cache.set(r.key, r);
  while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value!);
}

function rootOptions(dir: Direction, partitioned: boolean, compact: boolean): Record<string, string> {
  const between = compact ? 36 : dir === 'RIGHT' ? 48 : 40;
  return {
    'elk.algorithm': 'layered',
    'elk.direction': dir,
    'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
    'elk.edgeRouting': 'ORTHOGONAL',
    'elk.layered.spacing.nodeNodeBetweenLayers': String(between),
    'elk.layered.spacing.edgeNodeBetweenLayers': '14',
    'elk.layered.spacing.edgeEdgeBetweenLayers': '8',
    'elk.spacing.nodeNode': compact ? '12' : '14',
    'elk.spacing.edgeNode': '12',
    'elk.spacing.edgeEdge': '6',
    'elk.spacing.componentComponent': '28',
    'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
    'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
    'elk.layered.cycleBreaking.strategy': 'DEPTH_FIRST',
    'elk.separateConnectedComponents': 'true',
    'elk.json.shapeCoords': 'ROOT',
    'elk.json.edgeCoords': 'ROOT',
    ...(partitioned ? { 'elk.partitioning.activate': 'true' } : {}),
  };
}

function groupOptions(n: GNode, sizes: NodeSizes): Record<string, string> {
  const top = sizes.groupHeader + 8;
  const o: Record<string, string> = { 'elk.padding': `[top=${top},left=12,bottom=12,right=12]` };
  if (n.partition !== undefined) o['elk.partitioning.partition'] = String(n.partition);
  return o;
}

/** Stable description of what the layout depends on (cache key). */
export function layoutKey(model: GraphModel, dir: Direction, compact: boolean): string {
  const n = model.nodes.map(x => `${x.id}|${x.parent ?? ''}|${x.width}x${x.height}|${x.partition ?? ''}`).join(';');
  const e = model.edges.filter(x => x.layout).map(x => x.id).join(';');
  return `${dir}${compact ? 'c' : ''}#${n}#${e}`;
}

function toElk(model: GraphModel, dir: Direction, sizes: NodeSizes, compact: boolean): ElkNode {
  const elkNodes = new Map<string, ElkNode>();
  for (const n of model.nodes) {
    elkNodes.set(n.id, n.type === 'group'
      ? { id: n.id, children: [], layoutOptions: groupOptions(n, sizes) }
      : { id: n.id, width: n.width, height: n.height });
  }
  const roots: ElkNode[] = [];
  for (const n of model.nodes) {
    const en = elkNodes.get(n.id)!;
    const parent = n.parent ? elkNodes.get(n.parent) : undefined;
    if (parent) parent.children!.push(en);
    else roots.push(en);
  }
  // Groups with partitions only partition at the root level.
  const partitioned = model.nodes.some(n => n.partition !== undefined && !n.parent);
  const edges: ElkExtendedEdge[] = model.edges
    .filter(e => e.layout)
    .map(e => ({ id: e.id, sources: [e.source], targets: [e.target] }));
  const graph: ElkNode = { id: 'root', layoutOptions: rootOptions(dir, partitioned, compact), children: roots, edges };
  if (import.meta.env.DEV) (globalThis as { __graphElk?: unknown }).__graphElk = graph;
  return graph;
}

function collect(result: ElkNode, key: string, ms: number): LayoutResult {
  const nodes = new Map<string, Box>();
  const walk = (n: ElkNode) => {
    for (const c of n.children ?? []) {
      nodes.set(c.id, { x: c.x ?? 0, y: c.y ?? 0, width: c.width ?? 0, height: c.height ?? 0 });
      walk(c);
    }
  };
  walk(result);
  const routes = new Map<string, Point[]>();
  const walkEdges = (n: ElkNode) => {
    for (const e of (n.edges ?? []) as ElkExtendedEdge[]) {
      const pts: Point[] = [];
      for (const sec of e.sections ?? []) {
        if (!pts.length) pts.push(sec.startPoint);
        pts.push(...(sec.bendPoints ?? []), sec.endPoint);
      }
      if (pts.length >= 2) routes.set(e.id, pts);
    }
    for (const c of n.children ?? []) walkEdges(c);
  };
  walkEdges(result);
  return { key, nodes, routes, width: result.width ?? 0, height: result.height ?? 0, ms };
}

export function runLayout(model: GraphModel, dir: Direction, sizes: NodeSizes, compact = false): Promise<LayoutResult> {
  const key = layoutKey(model, dir, compact);
  const hit = cache.get(key);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(key);
  if (pending) return pending;
  const t0 = performance.now();
  const p = engine()
    .layout(toElk(model, dir, sizes, compact))
    .then(r => {
      const out = collect(r, key, Math.round(performance.now() - t0));
      remember(out);
      return out;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export interface LayoutState {
  layout?: LayoutResult;
  /** The shown layout is older than the model (a new one is being computed). */
  stale: boolean;
  running: boolean;
  error?: Error;
}

/**
 * Layout of a model. While a new layout runs, the previous one stays (the canvas keeps its frame,
 * dimmed); a cached layout is returned in the same render.
 */
export function useLayout(model: GraphModel | undefined, dir: Direction, sizes: NodeSizes, compact = false): LayoutState {
  const key = useMemo(() => (model ? layoutKey(model, dir, compact) : ''), [model, dir, compact]);
  const [state, setState] = useState<{ key: string; layout?: LayoutResult; error?: Error }>({ key: '' });
  const shown = useRef<LayoutResult | undefined>(undefined);
  const cached = key ? cache.get(key) : undefined;

  useEffect(() => {
    if (!model || !key || cache.has(key)) return;
    let alive = true;
    runLayout(model, dir, sizes, compact).then(
      layout => alive && setState({ key, layout }),
      (error: unknown) => alive && setState({ key, error: error instanceof Error ? error : new Error(String(error)) }),
    );
    return () => {
      alive = false;
    };
  }, [model, key, dir, sizes, compact]);

  let out: LayoutState;
  if (cached) out = { layout: cached, stale: false, running: false };
  else if (state.key === key && state.layout) out = { layout: state.layout, stale: false, running: false };
  else if (state.key === key && state.error) out = { layout: shown.current, stale: !!shown.current, running: false, error: state.error };
  else out = { layout: shown.current, stale: !!shown.current, running: !!model };

  useEffect(() => {
    if (out.layout && !out.stale) shown.current = out.layout;
  });
  return out;
}
