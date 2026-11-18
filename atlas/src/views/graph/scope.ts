// URL state of the dependency graph (/graph?…). Every choice the reader makes lives in the search
// params so a view can be shared; parameters equal to their default are left out of the URL.
//
//   v=krepi@0.1,kalyx@0.2   versions in scope (default krepi@0.1)
//   level=task              任务 level (default: 里程碑 level, the overview)
//   dir=right|down          layout direction (default: right on desktop, down on phones)
//   x=0                     hide cross-project edges and external nodes
//   done=0                  hide completed and cancelled work
//   chain=0, queue=0        hide the critical-chain and queue overlays
//   reduce=0                draw every dependency (default: transitive reduction)
//   edges=depends,prereq,handoff   edge kinds drawn (default depends,prereq)
//   group=stream|checkpoint grouping at milestone level
//   c=krepi/0.1/F00,…       milestones collapsed at task level
//   focus=<id>&up=2&down=2  focus on a task or milestone with upstream/downstream depth ('all' = ∞)
//   sel=<id>                node whose details are open
//   view=table              table instead of the canvas

import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { EntityId } from '@shared/model';

export type Level = 'task' | 'ms';
export type Grouping = 'none' | 'stream' | 'checkpoint';
export type LinkKind = 'depends' | 'prereq' | 'handoff';
export type ViewMode = 'graph' | 'table';
export type DirPref = 'auto' | 'right' | 'down';

export interface GraphScope {
  versions: EntityId[];
  level: Level;
  cross: boolean;
  done: boolean;
  chain: boolean;
  queue: boolean;
  reduce: boolean;
  kinds: LinkKind[];
  group: Grouping;
  collapsed: EntityId[];
  focus?: EntityId;
  /** Upstream / downstream depth around the focus (Infinity = all). */
  up: number;
  down: number;
  sel?: EntityId;
  view: ViewMode;
  dir: DirPref;
}

export const DEFAULT_VERSIONS: EntityId[] = ['krepi@0.1'];
export const DEFAULT_KINDS: LinkKind[] = ['depends', 'prereq'];
export const ALL_KINDS: LinkKind[] = ['depends', 'prereq', 'handoff'];
export const DEFAULT_DEPTH = 2;

export const DEFAULT_SCOPE: GraphScope = {
  versions: DEFAULT_VERSIONS,
  level: 'ms',
  cross: true,
  done: true,
  chain: true,
  queue: true,
  reduce: true,
  kinds: DEFAULT_KINDS,
  group: 'none',
  collapsed: [],
  up: DEFAULT_DEPTH,
  down: DEFAULT_DEPTH,
  view: 'graph',
  dir: 'auto',
};

const list = (v: string | null) => (v ? v.split(',').map(s => s.trim()).filter(Boolean) : undefined);
const flag = (v: string | null, fallback: boolean) => (v === '0' ? false : v === '1' ? true : fallback);
const depth = (v: string | null, fallback: number) => {
  if (v === 'all') return Infinity;
  const n = v ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 50 ? n : fallback;
};

export function parseScope(p: URLSearchParams): GraphScope {
  const kinds = list(p.get('edges'))?.filter((k): k is LinkKind => (ALL_KINDS as string[]).includes(k));
  const group = p.get('group');
  return {
    versions: list(p.get('v')) ?? DEFAULT_VERSIONS,
    level: p.get('level') === 'task' ? 'task' : 'ms',
    cross: flag(p.get('x'), DEFAULT_SCOPE.cross),
    done: flag(p.get('done'), DEFAULT_SCOPE.done),
    chain: flag(p.get('chain'), DEFAULT_SCOPE.chain),
    queue: flag(p.get('queue'), DEFAULT_SCOPE.queue),
    reduce: flag(p.get('reduce'), DEFAULT_SCOPE.reduce),
    kinds: kinds ?? DEFAULT_KINDS,
    group: group === 'stream' || group === 'checkpoint' ? group : 'none',
    collapsed: list(p.get('c')) ?? [],
    focus: p.get('focus') || undefined,
    up: depth(p.get('up'), DEFAULT_DEPTH),
    down: depth(p.get('down'), DEFAULT_DEPTH),
    sel: p.get('sel') || undefined,
    view: p.get('view') === 'table' ? 'table' : 'graph',
    dir: p.get('dir') === 'right' ? 'right' : p.get('dir') === 'down' ? 'down' : 'auto',
  };
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const depthText = (n: number) => (n === Infinity ? 'all' : String(n));

/** Search params of a scope (defaults omitted). Unknown params of `base` are kept. */
export function scopeParams(s: GraphScope, base?: URLSearchParams): URLSearchParams {
  const p = new URLSearchParams(base);
  const set = (k: string, v: string | undefined) => (v === undefined ? p.delete(k) : p.set(k, v));
  set('v', sameList(s.versions, DEFAULT_VERSIONS) ? undefined : s.versions.join(','));
  set('level', s.level === 'task' ? 'task' : undefined);
  set('x', s.cross === DEFAULT_SCOPE.cross ? undefined : s.cross ? '1' : '0');
  set('done', s.done === DEFAULT_SCOPE.done ? undefined : s.done ? '1' : '0');
  set('chain', s.chain === DEFAULT_SCOPE.chain ? undefined : s.chain ? '1' : '0');
  set('queue', s.queue === DEFAULT_SCOPE.queue ? undefined : s.queue ? '1' : '0');
  set('reduce', s.reduce === DEFAULT_SCOPE.reduce ? undefined : s.reduce ? '1' : '0');
  const kinds = ALL_KINDS.filter(k => s.kinds.includes(k));
  set('edges', sameList(kinds, DEFAULT_KINDS) ? undefined : kinds.join(',') || 'none');
  set('group', s.group === 'none' ? undefined : s.group);
  set('c', s.collapsed.length ? s.collapsed.join(',') : undefined);
  set('focus', s.focus);
  set('up', s.focus && s.up !== DEFAULT_DEPTH ? depthText(s.up) : undefined);
  set('down', s.focus && s.down !== DEFAULT_DEPTH ? depthText(s.down) : undefined);
  set('sel', s.sel);
  set('view', s.view === 'table' ? 'table' : undefined);
  set('dir', s.dir === 'auto' ? undefined : s.dir);
  return p;
}

/** In-site link to the graph with a scope (e.g. from an entity page). */
export function graphHref(s: Partial<GraphScope>): string {
  const q = scopeParams({ ...DEFAULT_SCOPE, ...s }).toString();
  return q ? `/graph?${q}` : '/graph';
}

/** Changes that deserve their own history entry (back returns to the previous view). */
const PUSH_KEYS: (keyof GraphScope)[] = ['versions', 'level', 'focus', 'view', 'group', 'dir'];

export function useGraphScope(): [GraphScope, (patch: Partial<GraphScope>) => void] {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const scope = useMemo(() => parseScope(params), [key]);
  const update = useCallback(
    (patch: Partial<GraphScope>) => {
      setParams(
        prev => scopeParams({ ...parseScope(prev), ...patch }, prev),
        { replace: !PUSH_KEYS.some(k => k in patch), preventScrollReset: true },
      );
    },
    [setParams],
  );
  return [scope, update];
}

export const depthLabel = (n: number) => (n === Infinity ? '全部' : String(n));
