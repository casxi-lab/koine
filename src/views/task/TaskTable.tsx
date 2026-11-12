// Task table of a milestone or checkpoint: state, queue, criteria progress, implementation PRs vs
// cap, findings, 活动位 and dates; each row opens the task. Sorting (and grouping by milestone on
// checkpoints) is kept in the URL. Wide screens get aligned columns, phones get two-line rows.

import { ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { WORK_STYLE } from '@shared/config';
import type { EntityId, Task, Work } from '@shared/model';
import { StatusIcon } from '@/components/StatusBadge';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { RichTitle } from '@/components/RichTitle';
import { ownedFindingIndex, shortWorkId, taskSummary, type TaskSummary } from './model';
import { PipMeter } from './ui';
import { useParamState } from './url-state';
import { VirtualList } from './VirtualList';

const SORTS = ['plan', 'queue', 'status'] as const;
type Sort = (typeof SORTS)[number];
const WORK_ORDER: Record<Work, number> = { 'IN PROGRESS': 0, BLOCKED: 1, PLANNED: 2, COMPLETE: 3, CANCELLED: 4 };

const GRID = 'md:grid md:grid-cols-[1rem_4.75rem_minmax(0,1fr)_2.75rem_6.5rem_6rem_2.5rem_6.25rem_1rem] md:items-center md:gap-2.5';

export function TaskTable({ tasks, relativeTo, groupable }: { tasks: EntityId[]; relativeTo: EntityId; groupable?: boolean }) {
  const atlas = useAtlasAt();
  const [sort, setSort] = useParamState<Sort>('sort', 'plan', SORTS);
  const [group, setGroup] = useParamState<'none' | 'milestone'>('group', 'none', ['none', 'milestone'] as const);
  const rows = useMemo(() => {
    const owned = ownedFindingIndex(atlas);
    return tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t).map(t => taskSummary(atlas, t, owned));
  }, [atlas, tasks]);
  const sorted = useMemo(() => {
    const xs = rows.map((r, i) => ({ r, i }));
    if (sort === 'queue') xs.sort((a, b) => (a.r.task.queue ?? 1e9) - (b.r.task.queue ?? 1e9) || a.i - b.i);
    if (sort === 'status') xs.sort((a, b) => WORK_ORDER[a.r.task.work] - WORK_ORDER[b.r.task.work] || a.i - b.i);
    return xs.map(x => x.r);
  }, [rows, sort]);
  const groups = useMemo(() => {
    if (!groupable || group !== 'milestone') return [{ key: '', items: sorted }];
    const m = new Map<string, TaskSummary[]>();
    for (const r of sorted) m.set(r.task.milestone, [...(m.get(r.task.milestone) ?? []), r]);
    return [...m.entries()].map(([key, items]) => ({ key, items }));
  }, [sorted, group, groupable]);

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          size="sm"
          aria-label="任务排序"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'plan', label: '计划次序' },
            { value: 'queue', label: '队列' },
            { value: 'status', label: '状态' },
          ]}
        />
        {groupable && (
          <SegmentedControl
            size="sm"
            aria-label="分组"
            value={group}
            onChange={setGroup}
            options={[
              { value: 'none', label: '不分组' },
              { value: 'milestone', label: '按里程碑' },
            ]}
          />
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className={cn('hidden border-b border-line bg-wash px-4 py-2 text-[11px] font-medium text-ink-3', GRID)}>
          <span>
            <span className="sr-only">状态</span>
          </span>
          <span>任务</span>
          <span>标题</span>
          <span className="text-right">队列</span>
          <span>判据</span>
          <span>实现 PR</span>
          <span className="text-right">发现</span>
          <span>开工 · 关闭</span>
          <span />
        </div>
        {groups.map(g => (
          <div key={g.key || 'all'}>
            {g.key && (
              <div className="flex items-center gap-2 border-b border-line bg-wash/60 px-4 py-1.5 text-xs">
                <Link to={entityHref(g.key)} className="font-mono text-ink-1 no-underline hover:underline">
                  {shortWorkId(g.key, relativeTo)}
                </Link>
                <span className="min-w-0 truncate text-ink-2">{atlas.get(g.key)?.title}</span>
                <span className="tabular ml-auto text-ink-3">{g.items.length}</span>
              </div>
            )}
            <VirtualList
              items={g.items}
              getKey={r => r.task.id}
              estimate={64}
              className="[&>li:last-child>a]:border-b-0"
              render={r => <TaskRow row={r} relativeTo={relativeTo} />}
            />
          </div>
        ))}
        {rows.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-ink-3">没有任务。</p>}
      </div>
    </div>
  );
}

function CriteriaCells({ ratios }: { ratios: TaskSummary['ratios'] }) {
  if (ratios.length === 0) return <span className="text-xs text-ink-3">—</span>;
  return (
    <span className="flex w-16 gap-[2px]" aria-hidden>
      {ratios.map((r, i) => (
        <span key={i} className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-track">
          {r.ratio > 0 && <span className="absolute inset-y-0 left-0" style={{ width: `${r.ratio * 100}%`, background: r.checked ? 'var(--st-good)' : 'var(--st-active)' }} />}
        </span>
      ))}
    </span>
  );
}

function TaskRow({ row: r, relativeTo }: { row: TaskSummary; relativeTo: EntityId }) {
  const t = r.task;
  const done = t.work === 'COMPLETE' || t.work === 'CANCELLED';
  return (
    <Link
      to={entityHref(t.id)}
      data-entity={t.id}
      className={cn(
        'group flex min-h-14 min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 text-ink-1 no-underline transition-colors hover:bg-wash md:min-h-11 md:px-4 md:py-2',
        t.active && 'bg-active/6',
        GRID,
      )}
    >
      {/* Phone: first line = state + id + title; wide: three columns. */}
      <span className="flex min-w-0 items-center gap-2 md:contents">
        <span className="flex shrink-0 items-center text-xs" title={WORK_STYLE[t.work].label}>
          <StatusIcon work={t.work} size={13} />
          <span className="sr-only">{WORK_STYLE[t.work].label}</span>
        </span>
        <span className="shrink-0 font-mono text-[12px] text-ink-2">{shortWorkId(t.id, relativeTo)}</span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          <span className="min-w-0 truncate text-[13px]"><RichTitle text={t.title} /></span>
          {t.active && <span className="shrink-0 rounded border border-good/40 bg-active/14 px-1 text-[10px] font-medium text-ink-1">活动位</span>}
        </span>
      </span>
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3 md:contents">
        <span className="tabular md:text-right">{t.queue !== undefined ? <><span className="md:hidden">队列 </span>#{t.queue}</> : '—'}</span>
        <span className="inline-flex items-center gap-1.5">
          <CriteriaCells ratios={r.ratios} />
          <span className="tabular text-ink-2">
            {r.criteria.checked}/{r.criteria.total}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="md:hidden">PR</span>
          <PipMeter used={r.budget.used} cap={r.budget.cap} done={done} compact />
          <span className="tabular text-ink-2">
            {r.budget.used}
            {r.budget.cap !== undefined && <span className="text-ink-3">/{r.budget.cap}</span>}
          </span>
        </span>
        <span className="tabular md:text-right">
          <span className="md:hidden">发现 </span>
          <span className={r.findings ? 'text-ink-2' : undefined}>{r.findings}</span>
        </span>
        {t.started ? (
          <span className="tabular text-[11px]">{`${t.started.slice(5)}${t.closed ? ` · ${t.closed.slice(5)}` : ' · …'}`}</span>
        ) : (
          <span className="text-[11px] max-md:hidden">—</span>
        )}
      </span>
      <ChevronRight className="hidden size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 md:block" aria-hidden />
    </Link>
  );
}
