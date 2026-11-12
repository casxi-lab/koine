// Hover tooltip of the graph canvas (pointer devices; touch uses the detail sheet). It enhances,
// never gates: everything here is also in the detail panel and the table view.

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Entity } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusBadge } from '@/components/StatusBadge';
import { useAtlasAt } from '@/views/atlasAt';
import { mdToPlain } from '@/lib/format';
import { RichTitle } from '@/components/RichTitle';
import { KIND_LINE, LINK_LABEL } from './legend-data';
import { shortId, type GEdge, type GNode, type GraphModel } from './model';
import { useGraphUi } from './store';

export function HoverTip({ model, container }: { model: GraphModel; container: RefObject<HTMLDivElement | null> }) {
  const hover = useGraphUi(s => s.hover);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const box = container.current?.getBoundingClientRect();
    const tip = ref.current?.getBoundingClientRect();
    if (!hover || !box) {
      setPos(null);
      return;
    }
    const w = tip?.width ?? 280;
    const h = tip?.height ?? 120;
    let left = hover.x - box.left + 16;
    let top = hover.y - box.top + 16;
    if (left + w > box.width - 8) left = Math.max(8, hover.x - box.left - w - 16);
    if (top + h > box.height - 8) top = Math.max(8, hover.y - box.top - h - 16);
    setPos({ left, top });
  }, [hover, container]);

  if (!hover) return null;
  const node = hover.kind === 'node' ? model.byId.get(hover.id) : undefined;
  const edge = hover.kind === 'edge' ? model.edges.find(e => e.id === hover.id) : undefined;
  if (!node && !edge) return null;
  return (
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none absolute z-20 w-max max-w-[300px] rounded-lg border border-line bg-surface px-3 py-2.5 text-[12px] text-ink-1 shadow-pop"
      style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
      data-testid="graph-tooltip"
    >
      {node ? <NodeTip model={model} node={node} /> : <EdgeTip model={model} edge={edge!} />}
    </div>
  );
}

function degree(model: GraphModel, id: string) {
  let up = 0, down = 0;
  for (const e of model.edges) {
    if (e.kind === 'handoff') continue;
    if (e.target === id) up++;
    if (e.source === id) down++;
  }
  return { up, down };
}

function NodeTip({ model, node }: { model: GraphModel; node: GNode }) {
  const atlas = useAtlasAt();
  if (node.stub && (node.members?.length ?? 0) > 1) {
    const v = atlas.getAs(node.version, 'version');
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <ProjectBadge project={node.project} size="sm" />
          <span className="font-medium">{v?.title} · {node.members!.length} 项（范围外）</span>
        </div>
        <ul className="flex flex-col gap-0.5 text-[11px] text-ink-2">
          {node.members!.slice(0, 6).map(id => (
            <li key={id} className="truncate"><span className="font-mono text-ink-1">{shortId(id)}</span> {atlas.get(id)?.title}</li>
          ))}
          {node.members!.length > 6 && <li className="text-ink-3">等 {node.members!.length} 项</li>}
        </ul>
        <div className="text-[10.5px] text-ink-3">单击查看详情</div>
      </div>
    );
  }
  const e: Entity | undefined = node.entity ? atlas.get(node.entity) : undefined;
  if (!e || (e.kind !== 'task' && e.kind !== 'milestone')) return null;
  const { up, down } = degree(model, node.id);
  const crit = e.kind === 'task' ? e.criteria.length : 0;
  const checked = e.kind === 'task' ? e.criteria.filter(c => atlas.getAs(c, 'criterion')?.checked).length : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1">
        <StatusBadge work={e.work} size="sm" />
        <ProjectBadge project={e.project} size="sm" />
        {e.kind === 'task' && e.queue !== undefined && <span className="tabular text-[11px] text-ink-2">队列 #{e.queue}</span>}
        {e.kind === 'task' && e.active && <span className="text-[11px] font-medium text-ink-1">· 活动位</span>}
      </div>
      <div className="leading-snug">
        <div className="font-medium"><RichTitle text={e.title} /></div>
        <div className="font-mono text-[11px] text-ink-3">{e.id}</div>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-2">
        {e.kind === 'task' && crit > 0 && (
          <span><b className="tabular font-semibold text-ink-1">{checked}/{crit}</b> 判据已勾选</span>
        )}
        {e.kind === 'milestone' && e.counts && (
          <span><b className="tabular font-semibold text-ink-1">{e.counts.complete}/{e.counts.total}</b> 任务已完成</span>
        )}
        <span><b className="tabular font-semibold text-ink-1">{up}</b> 上游</span>
        <span><b className="tabular font-semibold text-ink-1">{down}</b> 下游</span>
        {node.chain && <span>关键链第 <b className="tabular font-semibold text-ink-1">{node.chain.join('、')}</b> 级</span>}
      </div>
      <div className="text-[10.5px] text-ink-3">单击查看详情 · 双击聚焦</div>
    </div>
  );
}

function EdgeTip({ model, edge }: { model: GraphModel; edge: GEdge }) {
  const name = (id: string) => {
    const n = model.byId.get(id);
    return n?.entity ? (n.external ? n.entity : shortId(n.entity)) : id;
  };
  const shown = edge.rels.slice(0, 4);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <svg width="22" height="6" aria-hidden className="shrink-0">
          <line x1="1" y1="3" x2="21" y2="3" stroke="var(--ink-1)" strokeWidth="2" strokeDasharray={KIND_LINE[edge.kind]} strokeLinecap="round" />
        </svg>
        <span className="font-medium">{LINK_LABEL[edge.kind]}</span>
        {edge.count > 1 && <span className="tabular font-semibold">×{edge.count}</span>}
        {edge.chain && <span className="text-ink-2">· 关键链</span>}
        {edge.cross && <span className="text-ink-2">· 跨项目</span>}
      </div>
      <div className="font-mono text-[11px] text-ink-2">
        {name(edge.source)} → {name(edge.target)}
      </div>
      {(edge.count > 1 || edge.kind !== 'depends') && (
        <ul className="flex flex-col gap-0.5 text-[11px] text-ink-2">
          {shown.map((r, i) => (
            <li key={i} className="leading-snug">
              <span className="font-mono">{shortId(r.from)}{r.keys?.on ? ` ${r.keys.on}` : ''} → {shortId(r.to)}{r.keys?.waiting ? ` ${r.keys.waiting}` : ''}</span>
              {r.label && <span className="block text-ink-3">{mdToPlain(r.label, 90)}</span>}
            </li>
          ))}
          {edge.rels.length > shown.length && <li className="text-ink-3">等 {edge.rels.length} 项</li>}
        </ul>
      )}
      <div className="text-[10.5px] text-ink-3">单击查看全部关系</div>
    </div>
  );
}
