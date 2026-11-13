// React Flow node renderers: task, milestone (milestone level and collapsed milestones), and group
// frames (milestone compounds, versions, out-of-scope versions, streams, checkpoint lanes).
//
// State is shown by icon + border + label (StatusIcon / StatusBadge), project identity by the hue
// stripe beside a text label, selection by a neutral ink ring. At low zoom the canvas carries the
// class `g-zfar` and nodes swap to a large-id variant (CSS in graph.css).

import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { ChevronsDownUp, ChevronsUpDown, Crosshair, Tag } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import type { Milestone, Task, Work } from '@shared/model';
import { ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { KindIcon } from '@/components/KindIcon';
import { type Atlas } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { projectColor } from '@/lib/tokens';
import { RichTitle } from '@/components/RichTitle';
import { shortId, type GNode } from './model';
import { useGraphDisplay, useNodeEmphasis } from './store';

export type GraphNodeData = { g: GNode };
export type TaskFlowNode = Node<GraphNodeData, 'task'>;
export type MilestoneFlowNode = Node<GraphNodeData, 'milestone'>;
export type GroupFlowNode = Node<GraphNodeData, 'frame'>;

/** Border and fill of a work state (shared by task and milestone nodes). */
export const WORK_FRAME: Record<Work, string> = {
  COMPLETE: 'border-good/45 bg-[color-mix(in_oklab,var(--st-good)_6%,var(--surface))]',
  'IN PROGRESS': 'border-good/75 bg-[color-mix(in_oklab,var(--st-active)_16%,var(--surface))]',
  BLOCKED: 'border-critical/70 bg-[color-mix(in_oklab,var(--st-critical)_7%,var(--surface))]',
  PLANNED: 'border-line-strong bg-surface',
  CANCELLED: 'border-dashed border-line-strong bg-plane',
};

function Handles() {
  const { dir } = useGraphDisplay();
  const [tp, sp] = dir === 'RIGHT' ? [Position.Left, Position.Right] : [Position.Top, Position.Bottom];
  return (
    <>
      <Handle type="target" position={tp} isConnectable={false} className="g-handle" />
      <Handle type="source" position={sp} isConnectable={false} className="g-handle" />
    </>
  );
}

function ringClass(selected: boolean, active: boolean) {
  if (selected && active) return 'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink-1),0_0_0_7px_color-mix(in_oklab,var(--st-active)_55%,transparent)]';
  if (selected) return 'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink-1)]';
  if (active) return 'shadow-[0_0_0_3px_color-mix(in_oklab,var(--st-active)_60%,transparent)]';
  return 'shadow-[0_1px_2px_rgb(0_0_0/0.04)]';
}

function Pill({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn('inline-flex h-[18px] shrink-0 items-center rounded-[5px] px-1 text-[10.5px] font-medium leading-none tabular', className)}
    >
      {children}
    </span>
  );
}

export function ChainPill({ pos }: { pos: number[] }) {
  return (
    <Pill className="border border-ink-1/70 text-ink-1" title={`关键链第 ${pos.join('、')} 级`}>
      链 {pos.join('·')}
    </Pill>
  );
}

function criteriaDone(atlas: Atlas, t: Task) {
  let done = 0;
  for (const c of t.criteria) if (atlas.getAs(c, 'criterion')?.checked) done++;
  return done;
}

export const TaskNode = memo(function TaskNode({ id, data }: NodeProps<TaskFlowNode>) {
  const atlas = useAtlasAt();
  const d = useGraphDisplay();
  const emphasis = useNodeEmphasis(id);
  const g = data.g;
  const t = atlas.getAs(g.entity, 'task');
  if (!t) return null;
  const selected = d.selected === id;
  const active = d.queue && !!t.active;
  const total = t.criteria.length;
  const done = criteriaDone(atlas, t);
  const showMeter = total > 0 && done > 0 && t.work !== 'COMPLETE';
  const finished = t.work === 'COMPLETE' || t.work === 'CANCELLED';
  return (
    <div className="relative h-full w-full" data-testid="graph-task" data-entity={t.id} data-work={t.work}>
      <div
        className={cn(
          'g-node relative flex h-full w-full overflow-hidden rounded-[10px] border transition-[opacity,box-shadow] duration-200',
          WORK_FRAME[t.work],
          g.external && 'bg-plane',
          ringClass(selected, active),
          emphasis === 'off' && 'opacity-[0.28]',
        )}
      >
        <Handles />
        <span aria-hidden className="w-[3px] shrink-0" style={{ background: projectColor(t.project) }} />
        <div className="g-near flex min-w-0 flex-1 flex-col justify-center gap-1 py-1.5 pl-2 pr-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <StatusIcon work={t.work} size={13} />
            <span className={cn('truncate font-mono text-[11.5px] font-medium', finished ? 'text-ink-2' : 'text-ink-1')}>
              {g.external ? t.id : shortId(t.id)}
            </span>
            <span className="flex-1" />
            {d.chain && g.chain && <ChainPill pos={g.chain} />}
            {d.queue && t.queue !== undefined && (
              <Pill className="bg-wash-strong text-ink-2" title={`推进队列第 ${t.queue} 位`}>#{t.queue}</Pill>
            )}
          </div>
          <div className={cn('truncate text-[12px] leading-tight', finished ? 'text-ink-2' : 'text-ink-1')}><RichTitle text={t.title} /></div>
        </div>
        <div className="g-far absolute inset-0 hidden items-center gap-2 pl-3 pr-2">
          <StatusIcon work={t.work} size={26} />
          <span className="g-far-task-id shrink-0 font-mono font-semibold leading-none text-ink-1">{shortId(t.id).split('/').pop()}</span>
          {d.queue && t.queue !== undefined && <span className="g-far-task-queue ml-auto min-w-0 truncate font-mono text-ink-2">#{t.queue}</span>}
        </div>
        {showMeter && (
          <span aria-hidden className="absolute inset-x-[3px] bottom-0 h-[3px] bg-track/70">
            <span className="block h-full bg-good" style={{ width: `${(done / total) * 100}%` }} />
          </span>
        )}
      </div>
      {active && (
        <span
          className={cn(
            'g-near absolute right-2 top-0 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border border-good/60 bg-surface px-1.5 text-[10px] font-medium leading-4 text-ink-1',
            emphasis === 'off' && 'opacity-[0.28]',
          )}
        >
          <span className="relative inline-flex size-1.5">
            <span aria-hidden className="motion-pulse absolute inset-0 animate-pulse-ring rounded-full [--pulse-spread:3px]" />
            <span className="relative size-1.5 rounded-full bg-good" />
          </span>
          活动位
        </span>
      )}
      {g.focus === 'seed' && (
        <span className="absolute left-2 top-0 inline-flex -translate-y-1/2 items-center gap-0.5 rounded-full border border-ink-1/60 bg-surface px-1.5 text-[10px] font-medium leading-4 text-ink-1">
          <Crosshair className="size-2.5" /> 焦点
        </span>
      )}
    </div>
  );
});

function milestoneActive(atlas: Atlas, m: Milestone) {
  return m.tasks.filter(id => atlas.getAs(id, 'task')?.active).length;
}

export const MilestoneNode = memo(function MilestoneNode({ id, data }: NodeProps<MilestoneFlowNode>) {
  const atlas = useAtlasAt();
  const d = useGraphDisplay();
  const emphasis = useNodeEmphasis(id);
  const g = data.g;
  const m = atlas.getAs(g.entity, 'milestone');
  if (!m) return null;
  const selected = d.selected === id;
  const activeN = d.queue ? milestoneActive(atlas, m) : 0;
  const finished = m.work === 'COMPLETE' || m.work === 'CANCELLED';
  const blocked = m.counts?.blocked ?? 0;
  return (
    <div
      className={cn(
        'g-node relative flex h-full w-full overflow-hidden rounded-xl border transition-[opacity,box-shadow] duration-200',
        WORK_FRAME[m.work],
        g.external && 'bg-plane',
        ringClass(selected, activeN > 0),
        emphasis === 'off' && 'opacity-[0.28]',
      )}
      data-testid="graph-milestone"
      data-entity={m.id}
    >
      <Handles />
      <span aria-hidden className="w-[3px] shrink-0" style={{ background: projectColor(m.project) }} />
      <div className="g-near flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2">
        <ProgressRing counts={m.counts} size={d.compact ? 40 : 46} stroke={d.compact ? 4 : 5} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className={cn('shrink-0 font-mono text-[12px] font-semibold', finished ? 'text-ink-2' : 'text-ink-1')}>
              {g.external ? m.id : shortId(m.id)}
            </span>
            <StatusIcon work={m.work} size={12} />
            <span className="flex-1" />
            {d.chain && g.chain && <ChainPill pos={g.chain.length > 2 ? [g.chain[0], g.chain[g.chain.length - 1]] : g.chain} />}
          </div>
          <div className={cn('line-clamp-2 text-[12px] leading-snug', finished ? 'text-ink-2' : 'text-ink-1')}><RichTitle text={m.title} /></div>
          <div className="flex min-w-0 items-center gap-1.5 text-[10.5px] text-ink-3">
            <span className="tabular">{m.counts?.total ?? m.tasks.length} 任务</span>
            {blocked > 0 && <span className="tabular">· {blocked} 阻塞</span>}
            {activeN > 0 && <span className="tabular text-ink-1">· {activeN} 活动位</span>}
            {g.collapsed && <span>· 已折叠</span>}
          </div>
        </div>
      </div>
      <div className="g-far absolute inset-0 hidden items-center gap-3 pl-3 pr-2">
        <ProgressRing counts={m.counts} size={68} stroke={9} center="none" />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="flex items-center gap-2">
            <span className="g-far-ms-id truncate font-mono font-semibold leading-none text-ink-1">{shortId(m.id)}</span>
            <StatusIcon work={m.work} size={24} />
          </span>
          <span className="g-far-ms-count tabular leading-none text-ink-2">{m.counts?.complete ?? 0}/{m.counts?.total ?? m.tasks.length}</span>
        </span>
      </div>
      {g.collapsed && d.onToggleCollapse && (
        <button
          type="button"
          className="g-near nodrag nopan absolute bottom-1 right-1 inline-flex size-7 items-center justify-center rounded-md text-ink-3 hover:bg-wash-strong hover:text-ink-1"
          aria-label={`展开 ${shortId(m.id)}`}
          title="展开为任务"
          onClick={e => {
            e.stopPropagation();
            d.onToggleCollapse?.(m.id);
          }}
        >
          <ChevronsUpDown className="size-3.5" />
        </button>
      )}
    </div>
  );
});

export const GroupNode = memo(function GroupNode({ data, width }: NodeProps<GroupFlowNode>) {
  const g = data.g;
  switch (g.groupKind) {
    case 'milestone':
      return <MilestoneGroup g={g} narrow={(width ?? 999) < 330} />;
    case 'version':
      return <VersionGroup g={g} />;
    case 'checkpoint':
      return <CheckpointGroup g={g} />;
    default:
      return <StreamGroup g={g} />;
  }
});

function GroupFrame({ className, children, header, testId }: { className?: string; children?: ReactNode; header: ReactNode; testId?: string }) {
  const { compact } = useGraphDisplay();
  return (
    <div className={cn('g-group relative h-full w-full rounded-2xl border', className)} data-testid={testId}>
      <Handles />
      <div
        data-group-header
        className={cn('g-group-header flex min-w-0 items-center gap-2 overflow-hidden px-3', compact ? 'h-[38px]' : 'h-[42px]')}
      >
        {header}
      </div>
      {children}
    </div>
  );
}

function MilestoneGroup({ g, narrow }: { g: GNode; narrow?: boolean }) {
  const atlas = useAtlasAt();
  const d = useGraphDisplay();
  const emphasis = useNodeEmphasis(g.id);
  const m = atlas.getAs(g.entity, 'milestone');
  if (!m) return null;
  const selected = d.selected === m.id;
  return (
    <GroupFrame
      testId="graph-group"
      // Dimming is instant: the frames lie under the edges, and an opacity transition would give
      // each overlapping edge a compositing layer of its own in WebKit (e2e/canvas-layers.spec.ts).
      className={cn(
        'bg-[color-mix(in_oklab,var(--ink-1)_2.5%,transparent)]',
        m.work === 'COMPLETE' ? 'border-good/35' : 'border-line',
        selected && 'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink-1)]',
        emphasis === 'off' && 'opacity-60',
      )}
      header={
        <>
          <span aria-hidden className="h-4 w-[3px] shrink-0 rounded-full" style={{ background: projectColor(m.project) }} />
          <span className="g-label flex min-w-0 items-center gap-1.5">
            <StatusIcon work={m.work} size={12} />
            <span className="shrink-0 font-mono text-[12px] font-semibold text-ink-1">{shortId(m.id)}</span>
            <span className="truncate text-[12.5px] font-medium text-ink-1"><RichTitle text={m.title} /></span>
          </span>
          <span className="flex-1" />
          {narrow ? (
            <span className="g-near tabular shrink-0 text-[11px] text-ink-2" title={m.counts ? `已完成 ${m.counts.complete} / 共 ${m.counts.total}` : undefined}>
              <b className="font-semibold text-ink-1">{m.counts?.complete ?? 0}</b>/{m.counts?.total ?? m.tasks.length}
            </span>
          ) : (
            <ProgressBar counts={m.counts} size="sm" className="g-near w-24 shrink-0" />
          )}
          {d.onToggleCollapse && (
            <button
              type="button"
              className="g-near nodrag nopan inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-wash-strong hover:text-ink-1"
              aria-label={`折叠 ${shortId(m.id)}`}
              title="折叠为一个节点"
              onClick={e => {
                e.stopPropagation();
                d.onToggleCollapse?.(m.id);
              }}
            >
              <ChevronsDownUp className="size-3.5" />
            </button>
          )}
        </>
      }
    />
  );
}

function VersionGroup({ g }: { g: GNode }) {
  const atlas = useAtlasAt();
  const v = atlas.getAs(g.entity, 'version');
  return (
    <GroupFrame
      className="border-line-strong bg-transparent"
      header={
        <>
          <ProjectBadge project={g.project} />
          <span className="g-label truncate text-[13px] font-semibold text-ink-1">{v?.title ?? g.label}</span>
          {v?.theme && <span className="g-near truncate text-[12px] text-ink-3">{v.theme}</span>}
          <span className="flex-1" />
          <ProgressBar counts={v?.counts} size="sm" className="g-near w-28 shrink-0" />
        </>
      }
    />
  );
}

function StreamGroup({ g }: { g: GNode }) {
  return (
    <GroupFrame
      className="border-line bg-[color-mix(in_oklab,var(--ink-1)_2%,transparent)]"
      header={
        <>
          <span aria-hidden className="h-4 w-[3px] shrink-0 rounded-full" style={{ background: projectColor(g.project) }} />
          <span className="g-label truncate text-[13px] font-semibold text-ink-1">{g.label}</span>
          {g.sublabel && <span className="g-near truncate text-[12px] text-ink-3">{g.sublabel}</span>}
        </>
      }
    />
  );
}

function CheckpointGroup({ g }: { g: GNode }) {
  const atlas = useAtlasAt();
  const cp = atlas.getAs(g.entity, 'checkpoint');
  return (
    <GroupFrame
      className="border-line bg-[color-mix(in_oklab,var(--ink-1)_2%,transparent)]"
      header={
        <>
          <KindIcon kind="checkpoint" className="size-3.5 shrink-0 text-ink-3" />
          <span className="g-label truncate font-mono text-[12.5px] font-semibold text-ink-1">{g.label}</span>
          {g.sublabel && <span className="g-near truncate text-[12px] text-ink-3">{g.sublabel}</span>}
          {cp?.tagged && (
            <Badge size="sm" className="g-near shrink-0 border-good/40 text-ink-1">
              <Tag /> 已打标签
            </Badge>
          )}
          <span className="flex-1" />
          <ProgressBar counts={cp?.counts} size="sm" className="g-near w-24 shrink-0" />
        </>
      }
    />
  );
}

export type StubFlowNode = Node<GraphNodeData, 'stub'>;

/** Stand-in for out-of-scope tasks or milestones of one version: the other project's stripe and label. */
export const StubNode = memo(function StubNode({ id, data }: NodeProps<StubFlowNode>) {
  const atlas = useAtlasAt();
  const d = useGraphDisplay();
  const emphasis = useNodeEmphasis(id);
  const g = data.g;
  const members = (g.members ?? []).map(m => atlas.get(m)).filter((e): e is Task | Milestone => !!e && (e.kind === 'task' || e.kind === 'milestone'));
  const first = members[0];
  if (!first) return null;
  const v = atlas.getAs(g.version, 'version');
  const selected = d.selected === id;
  const single = members.length === 1;
  return (
    <div
      className={cn(
        'g-node relative flex h-full w-full overflow-hidden rounded-lg border border-line bg-plane transition-[opacity,box-shadow] duration-200',
        ringClass(selected, false),
        emphasis === 'off' && 'opacity-[0.28]',
      )}
      data-testid="graph-stub"
      data-entity={first.id}
    >
      <Handles />
      <span aria-hidden className="w-[3px] shrink-0" style={{ background: projectColor(g.project) }} />
      <div className="g-near flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {single && <StatusIcon work={first.work} size={11} />}
          <span className="shrink-0 text-[10.5px] font-medium text-ink-2">{v?.title ?? g.project}</span>
          <span className="truncate font-mono text-[11px] font-medium text-ink-1">
            {single ? shortId(first.id) : `${members.length} 项`}
          </span>
        </div>
        <div className="truncate text-[11px] leading-tight text-ink-2">
          {single ? first.title : members.map(m => shortId(m.id)).join('、')}
        </div>
      </div>
      <div className="g-far absolute inset-0 hidden items-center gap-2 pl-3 pr-2">
        <span className="g-far-stub truncate font-semibold leading-none text-ink-2">{g.project}{single ? '' : ` ×${members.length}`}</span>
      </div>
    </div>
  );
});

export const NODE_TYPES = { task: TaskNode, milestone: MilestoneNode, frame: GroupNode, stub: StubNode };
