// NeighborhoodGraph: the dependency neighbourhood of a task, milestone or version, for embedding in
// entity pages.
//   task       the task with its upstream / downstream within `depth` (task level, cross-project on)
//   milestone  the milestone's tasks with their upstream / downstream within `depth`
//   version    the version's milestones with aggregated dependencies (milestone level)
// Clicking a node opens its entity page; "在依赖图中打开" opens /graph with the same scope.
//
//   <NeighborhoodGraph id="krepi/0.1/F04/T08" depth={1} height={320} />

import { ArrowUpRight, Network } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import type { EntityId } from '@shared/model';
import { buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { plainTitle } from '@/lib/format';
import { useIsDesktop } from '@/lib/media';
import { GraphCanvas } from './GraphCanvas';
import { GraphSkeleton } from './GraphSkeleton';
import { useLayout } from './layout';
import { buildGraph, COMPACT_SIZES } from './model';
import { DEFAULT_SCOPE, graphHref, type GraphScope } from './scope';

export interface NeighborhoodGraphProps {
  id: EntityId;
  /** Upstream and downstream depth around a task or milestone (default 1). */
  depth?: number;
  /** Canvas height in px (default 320). */
  height?: number;
  className?: string;
}

export function NeighborhoodGraph({ id, depth = 1, height = 320, className }: NeighborhoodGraphProps) {
  const atlas = useAtlasAt();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const e = atlas.get(id);

  const scope = useMemo<GraphScope | undefined>(() => {
    if (!e) return undefined;
    if (e.kind === 'version') return { ...DEFAULT_SCOPE, versions: [e.id], level: 'ms', cross: false };
    if (e.kind === 'task' || e.kind === 'milestone') {
      return { ...DEFAULT_SCOPE, versions: [e.version], level: 'task', focus: e.id, up: depth, down: depth };
    }
    return undefined;
  }, [e, depth]);

  const model = useMemo(() => (scope ? buildGraph(atlas, scope, COMPACT_SIZES) : undefined), [atlas, scope]);
  const dir = desktop ? 'RIGHT' : 'DOWN';
  const lay = useLayout(model?.nodes.length ? model : undefined, dir, COMPACT_SIZES, true);

  if (!e || !scope || !model) {
    return (
      <EmptyState icon={Network} title="没有依赖图" className={className}>
        {atlas.asOf && atlas.absent.has(id) ? `截至 ${atlas.asOf}，它尚未列入状态页。` : '只有任务、里程碑和已实例化的版本有依赖图。'}
      </EmptyState>
    );
  }
  const href = graphHref({
    versions: scope.versions,
    level: scope.level,
    focus: scope.focus,
    up: scope.up,
    down: scope.down,
    sel: e.kind === 'version' ? undefined : model.nodeOf(e.id),
  });
  const leaves = model.nodes.filter(n => n.type !== 'group').length;
  const lonely = e.kind !== 'version' && model.edges.length === 0;

  const selected = e.kind === 'task' ? model.nodeOf(e.id) : undefined;
  return (
    <div className={cn('flex flex-col overflow-hidden rounded-xl border border-line bg-surface', className)} data-testid="neighborhood-graph">
      <div className="relative min-h-0" style={{ height: Math.max(160, height - 44) }}>
        {!model.nodes.length || lonely ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <Network className="size-5 text-ink-3" />
            <div className="text-[13px] font-medium text-ink-1">没有依赖关系</div>
            <p className="max-w-sm text-[12px] leading-relaxed text-ink-2">
              在验收依赖与判据级前提中，它既不等待其他任务，也没有任务等待它。
            </p>
          </div>
        ) : lay.layout && !lay.stale ? (
          <GraphCanvas
            model={model}
            layout={lay.layout}
            dir={dir}
            chain
            queue
            compact
            embedded
            selected={selected}
            onOpen={target => navigate(entityHref(target))}
            fitKey={`${id}|${depth}|${dir}`}
            ariaLabel={`${plainTitle(e.title)} 的依赖邻域`}
          />
        ) : lay.error ? (
          <div className="flex h-full items-center justify-center p-4 text-[12px] text-ink-3">布局失败：{lay.error.message}</div>
        ) : (
          <GraphSkeleton dir={dir} />
        )}
      </div>
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-t border-line px-3">
        <span className="truncate text-[12px] text-ink-3">
          {e.kind === 'version' ? `${leaves} 个里程碑 · 单击节点打开` : `上下游各 ${depth} 级 · ${leaves} 个节点 · 单击节点打开`}
        </span>
        <Link to={href} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'shrink-0')} data-testid="neighborhood-open-graph">
          在依赖图中打开 <ArrowUpRight />
        </Link>
      </div>
    </div>
  );
}

export default NeighborhoodGraph;
