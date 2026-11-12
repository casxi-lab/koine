// Table view of the graph (the accessible twin of the canvas): every drawn node with its state,
// queue position, up/downstream counts and chain position. Virtualized; rows are ≥44 px.

import { useVirtualizer } from '@tanstack/react-virtual';
import { Network } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { Entity } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { StatusBadge, StatusIcon } from '@/components/StatusBadge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { shortId, type GNode, type GraphModel } from './model';

type Sort = 'plan' | 'queue' | 'chain' | 'up' | 'down';

interface Row {
  node: GNode;
  entity: Entity & { kind: 'task' | 'milestone' };
  up: number;
  down: number;
  order: number;
}

export function GraphTable({
  model, selected, onSelect, onShow,
}: { model: GraphModel; selected?: string; onSelect: (id?: string) => void; onShow: (id: string) => void }) {
  const atlas = useAtlasAt();
  const desktop = useIsDesktop();
  const [sort, setSort] = useState<Sort>('plan');
  const rows = useMemo(() => {
    const up = new Map<string, number>();
    const down = new Map<string, number>();
    for (const e of model.edges) {
      if (e.kind === 'handoff') continue;
      up.set(e.target, (up.get(e.target) ?? 0) + 1);
      down.set(e.source, (down.get(e.source) ?? 0) + 1);
    }
    const out: Row[] = [];
    model.nodes.forEach((n, i) => {
      if (n.type === 'group' || !n.entity || n.stub) return;
      const e = atlas.get(n.entity);
      if (!e || (e.kind !== 'task' && e.kind !== 'milestone')) return;
      out.push({ node: n, entity: e, up: up.get(n.id) ?? 0, down: down.get(n.id) ?? 0, order: i });
    });
    const q = (r: Row) => (r.entity.kind === 'task' ? r.entity.queue ?? 9999 : 9999);
    const c = (r: Row) => r.node.chain?.[0] ?? 9999;
    const by: Record<Sort, (a: Row, b: Row) => number> = {
      plan: (a, b) => Number(a.node.external) - Number(b.node.external) || a.order - b.order,
      queue: (a, b) => q(a) - q(b) || a.order - b.order,
      chain: (a, b) => c(a) - c(b) || a.order - b.order,
      up: (a, b) => b.up - a.up || a.order - b.order,
      down: (a, b) => b.down - a.down || a.order - b.order,
    };
    return out.sort(by[sort]);
  }, [model, atlas, sort]);

  const external = useMemo(() => [...new Set(model.nodes.flatMap(n => (n.stub ? n.members ?? [] : [])))], [model]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rowH = desktop ? 46 : 64;
  const v = useVirtualizer({ count: rows.length, getScrollElement: () => scrollRef.current, estimateSize: () => rowH, overscan: 10 });

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="graph-table">
      <div className="flex min-w-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <span className="text-[12px] text-ink-3">排序</span>
        <SegmentedControl<Sort>
          size="sm"
          aria-label="排序"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'plan', label: '计划顺序' },
            { value: 'queue', label: '队列' },
            { value: 'chain', label: '关键链' },
            { value: 'up', label: '上游多' },
            { value: 'down', label: '下游多' },
          ]}
        />
        <span className="tabular ml-auto text-[12px] text-ink-3">{rows.length} 行</span>
      </div>
      {desktop && (
        <div className="grid grid-cols-[minmax(0,1fr)_7rem_4rem_4rem_4rem_4.5rem_5.5rem] items-center gap-3 border-b border-line bg-wash px-4 py-1.5 text-[11px] font-medium text-ink-3" role="row">
          <span role="columnheader">节点</span>
          <span role="columnheader">状态</span>
          <span role="columnheader" className="text-right">队列</span>
          <span role="columnheader" className="text-right">上游</span>
          <span role="columnheader" className="text-right">下游</span>
          <span role="columnheader" className="text-right">关键链</span>
          <span role="columnheader" className="sr-only">操作</span>
        </div>
      )}
      <div ref={scrollRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto" role="table" aria-label="依赖图表格">
        <div style={{ height: v.getTotalSize(), position: 'relative' }} role="rowgroup">
          {v.getVirtualItems().map(item => {
            const r = rows[item.index];
            const e = r.entity;
            const sel = selected === r.node.id;
            const queue = e.kind === 'task' ? e.queue : undefined;
            return (
              <div
                key={r.node.id}
                role="row"
                aria-selected={sel}
                className={cn(
                  'absolute inset-x-0 flex cursor-pointer items-center border-b border-line px-4 transition-colors hover:bg-wash',
                  sel && 'bg-wash-strong',
                )}
                style={{ height: item.size, transform: `translateY(${item.start}px)` }}
                onClick={() => onSelect(sel ? undefined : r.node.id)}
                data-entity={e.id}
              >
                {desktop ? (
                  <div className="grid w-full grid-cols-[minmax(0,1fr)_7rem_4rem_4rem_4rem_4.5rem_5.5rem] items-center gap-3">
                    <span className="flex min-w-0 items-center gap-2" role="cell">
                      <StatusIcon work={e.work} size={13} />
                      <span className="shrink-0 font-mono text-[12px] text-ink-2">{r.node.external ? e.id : shortId(e.id)}</span>
                      <EntityLink id={e.id} className="min-w-0 truncate text-[13px] no-underline hover:underline"><RichTitle text={e.title} /></EntityLink>
                    </span>
                    <span role="cell"><StatusBadge work={e.work} size="sm" /></span>
                    <span role="cell" className="tabular text-right font-mono text-[12px] text-ink-2">{queue !== undefined ? `#${queue}` : '—'}</span>
                    <span role="cell" className="tabular text-right text-[12px] text-ink-1">{r.up}</span>
                    <span role="cell" className="tabular text-right text-[12px] text-ink-1">{r.down}</span>
                    <span role="cell" className="tabular text-right text-[12px] text-ink-1">{r.node.chain ? r.node.chain.join('、') : '—'}</span>
                    <span role="cell" className="flex justify-end">
                      <ShowButton onClick={() => onShow(r.node.id)} />
                    </span>
                  </div>
                ) : (
                  <div className="flex w-full min-w-0 items-center gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5" role="cell">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <StatusIcon work={e.work} size={13} />
                        <span className="shrink-0 font-mono text-[12px] text-ink-2">{shortId(e.id)}</span>
                        <span className="min-w-0 truncate text-[13px] text-ink-1"><RichTitle text={e.title} /></span>
                      </span>
                      <span className="tabular flex flex-wrap items-center gap-x-2 text-[11px] text-ink-3">
                        {queue !== undefined && <span>队列 #{queue}</span>}
                        <span>上游 {r.up}</span>
                        <span>下游 {r.down}</span>
                        {r.node.chain && <span className="text-ink-1">关键链 {r.node.chain.join('、')}</span>}
                      </span>
                    </div>
                    <ShowButton onClick={() => onShow(r.node.id)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {rows.length === 0 && <div className="p-6 text-center text-[13px] text-ink-3">当前范围没有节点。</div>}
      </div>
      {external.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 border-t border-line px-4 py-2 text-[11px] text-ink-3">
          <span>另有 <span className="tabular text-ink-1">{external.length}</span> 个范围外任务经跨项目连线相连：</span>
          {external.slice(0, desktop ? 8 : 3).map(id => (
            <StateChip key={id} id={id} size="sm" showTitle={false} statusIcon />
          ))}
          {external.length > (desktop ? 8 : 3) && <span>等</span>}
        </div>
      )}
    </div>
  );
}

function ShowButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={ev => {
        ev.stopPropagation();
        onClick();
      }}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-[12px] text-ink-2 hover:bg-wash-strong hover:text-ink-1 max-md:h-11"
      title="在图中查看"
    >
      <Network className="size-3.5" />
      <span className="max-md:sr-only">在图中</span>
    </button>
  );
}
