// Edge list (the table view of the canvas): every cross-project edge with its number, ends, kind,
// label, ranking role and source document; aggregated edges expand to their task-level rows. An
// edge opened from the canvas that the table does not list (a version sequence) is shown above it.

import { TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import { EntityChip } from '@/components/EntityChip';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { EdgeNumber, SourceRefLinks } from './bits';
import { useRoadmap } from './context';
import { GROUP_LABEL, unitEntity, unitName, type RoadEdge } from './model';
import { AgainstNote, EdgeItems, RankFlag } from './Summary';
import { useFocusStore } from './state';

const DIRECTION: Record<RoadEdge['group'], [string, string]> = {
  seq: ['前序', '后继'],
  pair: ['配对', '配对'],
  prereq: ['前提', '等待方'],
  lock: ['被锁定', '锁定方'],
  crit: ['前提', '等待方'],
  scope: ['前提', '等待方'],
  handoff: ['移交方', '接手方'],
  ref: ['被引用', '引用方'],
};

export function EdgeList() {
  const { model, params } = useRoadmap();
  const [project, setProject] = useState<string>('all');
  const list = useMemo(
    () =>
      model.edges
        .filter(e => e.cross && params.groups.has(e.group))
        .filter(e => project === 'all' || model.cardById.get(e.fromCard)?.project === project || model.cardById.get(e.toCard)?.project === project)
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0)),
    [model, params.groups, project],
  );
  const hiddenGroups = model.edges.filter(e => e.cross && !params.groups.has(e.group)).length;
  // An opened edge the table does not list (a version sequence, opened from the canvas): shown on
  // its own above it, so opening it says what it is.
  const opened = params.edge ? model.edgeById.get(params.edge) : undefined;
  const local = opened && !opened.cross ? opened : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="roadmap-edge-list">
      <div className="scrollbar-thin -mx-1 overflow-x-auto px-1 pb-0.5">
        <SegmentedControl
          size="sm"
          aria-label="按项目筛选"
          value={project}
          onChange={setProject}
          options={[{ value: 'all', label: '全部' }, ...ACTIVE_PROJECTS.map(p => ({ value: p, label: PROJECT[p].label }))]}
        />
      </div>
      {local && (
        <div className="flex min-w-0 flex-col gap-1.5" data-testid="roadmap-edge-opened">
          <p className="text-[11px] text-ink-3">选中的连线：{GROUP_LABEL[local.group]}（没有编号，不在下表中）</p>
          <ol className="flex flex-col gap-2">
            <EdgeRow edge={local} pinned />
          </ol>
        </div>
      )}
      {model.dropped.length > 0 && <DroppedNotice />}
      <p className="text-[11px] text-ink-3">
        {list.length} 条{hiddenGroups > 0 ? `；另有 ${hiddenGroups} 条属于图例中关闭的种类` : ''}。箭头从前提指向等待的一方。
      </p>
      <ol className="flex flex-col gap-2">
        {list.map(e => (
          <EdgeRow key={e.id} edge={e} pinned={params.edge === e.id} />
        ))}
      </ol>
      {list.length === 0 && <p className="text-xs text-ink-3">没有符合条件的连线。</p>}
    </div>
  );
}

function EdgeRow({ edge: e, pinned }: { edge: RoadEdge; pinned: boolean }) {
  const ctx = useRoadmap();
  const { model, atlas } = ctx;
  const setHover = useFocusStore(s => s.setHover);
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (pinned) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [pinned]);
  const [tailCap, headCap] = e.supplies ? ['供给方', '消费方'] : DIRECTION[e.group];
  return (
    <li
      ref={ref}
      className={cn(
        'flex min-w-0 flex-col gap-1.5 rounded-lg border bg-surface px-3 py-2.5 transition-colors',
        pinned ? 'border-ink-1/60 ring-1 ring-ink-1/40' : 'border-line hover:border-line-strong',
      )}
      onPointerEnter={() => setHover({ kind: 'edge', id: e.id })}
      onPointerLeave={() => setHover(undefined)}
      data-testid="roadmap-edge-row"
      data-edge={e.id}
    >
      <button
        type="button"
        className="flex min-w-0 items-center gap-1.5 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ink-1 max-md:min-h-9"
        onClick={() => ctx.pinEdge(pinned ? undefined : e.id)}
        aria-pressed={pinned}
        title="在图上定位"
      >
        <EdgeNumber edge={e} />
        <span className="min-w-0 truncate text-xs font-semibold text-ink-1">
          {e.group === 'prereq' || e.group === 'lock' ? GROUP_LABEL[e.group] + (e.count > 1 ? ` ×${e.count}` : '') : e.label}
        </span>
        <span className="ml-auto shrink-0">
          <RankFlag edge={e} />
        </span>
      </button>
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-[11px]">
        <span className="text-ink-3">{tailCap}</span>
        <span className="flex min-w-0 items-center">
          <EntityChip id={unitEntity(model, e.from)} size="sm" label={unitName(model, e.from, atlas)} />
        </span>
        <span className="text-ink-3">{headCap}</span>
        <span className="flex min-w-0 items-center">
          <EntityChip id={unitEntity(model, e.to)} size="sm" label={unitName(model, e.to, atlas)} />
        </span>
      </div>
      {(e.group === 'prereq' || e.group === 'lock' || e.group === 'pair' || (e.group === 'scope' && e.count === 1)) && e.text && (
        <p className="text-xs leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{e.text}</p>
      )}
      {e.against && <AgainstNote />}
      {e.dropped && (
        <p className="flex items-start gap-1 text-[11px] leading-relaxed text-ink-2">
          <TriangleAlert className="mt-0.5 size-3 shrink-0 text-warning" />
          {e.dropped}
        </p>
      )}
      <EdgeItems edge={e} />
      <SourceRefLinks atlas={atlas} src={e.src} />
    </li>
  );
}

/** Constraints dropped to break a cycle (with the cycle they were part of). */
export function DroppedNotice({ className }: { className?: string }) {
  const { model, atlas } = useRoadmap();
  const name = (u: string) => unitName(model, u, atlas);
  return (
    <div className={cn('flex flex-col gap-1.5 rounded-lg border border-warning/50 bg-warning/8 px-3 py-2 text-xs leading-relaxed', className)} data-testid="roadmap-dropped">
      <div className="flex items-center gap-1.5 font-medium text-ink-1">
        <TriangleAlert className="size-3.5 text-warning" />
        有 {model.dropped.length} 条排序约束成环，已忽略
      </div>
      <ul className="flex flex-col gap-1 text-ink-2">
        {model.dropped.map(d => (
          <li key={d.key}>
            {d.edge?.number !== undefined && <span className="font-semibold tabular text-ink-1">#{d.edge.number} </span>}
            {name(d.from)} → {name(d.to)}
            {d.edge ? `（${d.edge.group === 'crit' ? d.edge.label : GROUP_LABEL[d.edge.group]}）` : ''}：{d.reason}
            {d.cycle.length > 0 && (
              <span className="text-ink-3">
                {' '}环中另有：
                {d.cycle.map(c => `${name(c.from)} → ${name(c.to)}${c.edge ? `（${c.edge.group === 'crit' ? c.edge.label : GROUP_LABEL[c.edge.group]}）` : ''}`).join('；')}
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
