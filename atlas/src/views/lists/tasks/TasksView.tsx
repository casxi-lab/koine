// /tasks: every task of every stage plan in one virtualized table (desktop) or card list (phone),
// with filters (project, version, work state, active slot, blocked, waiting on dependencies, open
// findings), text search, sort and grouping (version / milestone / work state / checkpoint). All
// view state is in the URL. Work state follows the global as-of day (statusHistory), like the rest
// of the site.
//
// `blocked=1` is exactly the tasks whose state is BLOCKED (the overview's 阻塞 tile leads to the board, and on a
// past day to the same tasks by `w`); `wait=1` adds the unfinished tasks whose 验收依赖 are not all complete. Cancelled rows stay in
// the list (struck through) and the count says how many of the shown rows they are, since the
// progress figures elsewhere leave them out.

import { Columns3, GitPullRequest, Group, Hourglass, Lightbulb, ListFilter, OctagonPause, Zap } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { StatusCounts, Task, Work } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader } from '@/components/Layout';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar, ProgressLegend } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RESULT_LABEL, StatusBadge, StatusIcon } from '@/components/StatusBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { plainTitle } from '@/lib/format';
import { Count, CriteriaMeter, projectOptions, ShortDay } from '../bits';
import { ChoiceMenu, FilterBar, SearchField, type Choice, type Facet, type Flag } from '../filters';
import { cycleSort, useFlagParam, useListParam, useResetParams, useSortParam, useStringParam, type SortState } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import {
  buildTaskRows, checkpointOrder, compareTasks, TASK_GROUP_LABEL, TASK_GROUPS, TASK_SORT_KEYS, TASK_SORT_LABEL, WORK_ORDER, workLabel,
  type TaskGroup, type TaskRow, type TaskSortKey,
} from './model';

const DEFAULT_SORT: SortState<TaskSortKey> = { key: 'plan', desc: false };
const DEFAULT_HIDDEN = ['version', 'milestone'];
const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every(x => b.includes(x));
const FILTER_KEYS = ['q', 'p', 'v', 'w', 'active', 'blocked', 'wait', 'of'] as const;

function countsOf(rows: TaskRow[]): StatusCounts {
  const c: StatusCounts = { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 };
  for (const r of rows) {
    if (r.work === 'CANCELLED') continue;
    c.total++;
    if (r.work === 'COMPLETE') c.complete++;
    else if (r.work === 'IN PROGRESS') c.inProgress++;
    else if (r.work === 'BLOCKED') c.blocked++;
    else c.planned++;
  }
  return c;
}

const shortTag = (tag: string) => tag.replace(/^v\d+\.\d+\.\d+-/, '');

export default function TasksView() {
  const atlas = useAtlas();
  const { asOf } = useAsOf();
  const desktop = useIsDesktop();
  const navigate = useNavigate();

  const [q, setQ] = useStringParam<string>('q', '');
  const [projects, setProjects] = useListParam('p');
  const [versions, setVersions] = useListParam('v');
  const [works, setWorks] = useListParam('w');
  const [activeOnly, setActiveOnly] = useFlagParam('active');
  const [blockedOnly, setBlockedOnly] = useFlagParam('blocked');
  const [waitingOnly, setWaitingOnly] = useFlagParam('wait');
  const [openFindingsOnly, setOpenFindingsOnly] = useFlagParam('of');
  const [sort, setSort] = useSortParam<TaskSortKey>(DEFAULT_SORT, TASK_SORT_KEYS);
  const [group, setGroup] = useStringParam<TaskGroup>('group', 'none', TASK_GROUPS);
  // Hidden columns: version and milestone are in the id, so they start hidden ("hide=-" shows all).
  const [hideRaw, setHideRaw] = useListParam('hide');
  const hidden = hideRaw.length === 0 ? DEFAULT_HIDDEN : hideRaw.filter(h => h !== '-');
  const setHidden = (v: string[]) => setHideRaw(sameSet(v, DEFAULT_HIDDEN) ? [] : v.length ? v : ['-']);
  const reset = useResetParams(FILTER_KEYS);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  const all = useMemo(() => buildTaskRows(atlas, asOf), [atlas, asOf]);
  const existing = useMemo(() => all.filter(r => r.exists), [all]);
  const cpOrder = useMemo(() => checkpointOrder(atlas), [atlas]);

  // Each predicate separately, so facet counts can leave their own facet out.
  const needle = q.trim().toLowerCase();
  const preds = useMemo(() => {
    const pSet = new Set(projects), vSet = new Set(versions), wSet = new Set(works);
    return {
      q: (r: TaskRow) => !needle || needle.split(/\s+/).every(n => r.hay.includes(n)),
      p: (r: TaskRow) => pSet.size === 0 || pSet.has(r.t.project),
      v: (r: TaskRow) => vSet.size === 0 || vSet.has(r.t.version),
      w: (r: TaskRow) => wSet.size === 0 || wSet.has(r.work),
      active: (r: TaskRow) => !activeOnly || !!r.t.active,
      blocked: (r: TaskRow) => !blockedOnly || r.work === 'BLOCKED',
      wait: (r: TaskRow) => !waitingOnly || r.unmetDeps.length > 0,
      of: (r: TaskRow) => !openFindingsOnly || r.openFindings > 0,
    };
  }, [needle, projects, versions, works, activeOnly, blockedOnly, waitingOnly, openFindingsOnly]);
  const passes = useCallback(
    (r: TaskRow, except?: keyof typeof preds) => (Object.keys(preds) as (keyof typeof preds)[]).every(k => k === except || preds[k](r)),
    [preds],
  );

  const filtered = useMemo(() => {
    const out = existing.filter(r => passes(r));
    const cmp = compareTasks(sort.key, cpOrder);
    out.sort((a, b) => (sort.desc ? -cmp(a, b) : cmp(a, b)));
    return out;
  }, [existing, passes, sort, cpOrder]);

  // Facets ----------------------------------------------------------------------------------------
  const facets: Facet[] = useMemo(() => {
    const countBy = (except: keyof typeof preds, key: (r: TaskRow) => string) => {
      const m = new Map<string, number>();
      for (const r of existing) if (passes(r, except)) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
      return m;
    };
    const pCounts = countBy('p', r => r.t.project);
    const vCounts = countBy('v', r => r.t.version);
    const wCounts = countBy('w', r => r.work);
    const versionIds = [...new Set(existing.filter(r => !projects.length || projects.includes(r.t.project)).map(r => r.t.version))];
    versionIds.sort((a, b) => (all.find(r => r.t.version === a)?.order ?? 0) - (all.find(r => r.t.version === b)?.order ?? 0));
    return [
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(existing.map(r => r.t.project), pCounts) },
      {
        key: 'v', label: '版本', value: versions, onChange: setVersions,
        options: versionIds.map(id => {
          const v = atlas.getAs(id, 'version');
          const text = v ? `${v.project} ${v.version}` : id;
          return { value: id, text, label: text, count: vCounts.get(id) ?? 0 };
        }),
      },
      {
        key: 'w', label: '工作状态', value: works, onChange: setWorks,
        options: WORK_ORDER.map(w => ({ value: w, text: workLabel(w), label: workLabel(w), count: wCounts.get(w) ?? 0, icon: <StatusIcon work={w} size={12} /> })),
      },
    ];
  }, [atlas, all, existing, passes, projects, versions, works, setProjects, setVersions, setWorks]);

  const FLAG_TEST: Record<'active' | 'blocked' | 'wait' | 'of', (r: TaskRow) => boolean> = {
    active: r => !!r.t.active,
    blocked: r => r.work === 'BLOCKED',
    wait: r => r.unmetDeps.length > 0,
    of: r => r.openFindings > 0,
  };
  const flagCount = (k: keyof typeof FLAG_TEST) => existing.filter(r => passes(r, k) && FLAG_TEST[k](r)).length;
  const flags: Flag[] = [
    { key: 'active', label: '活动位', icon: Zap, value: activeOnly, onChange: setActiveOnly, count: flagCount('active'), title: '只看在活动位的任务（下一步）' },
    { key: 'blocked', label: '阻塞', icon: OctagonPause, value: blockedOnly, onChange: setBlockedOnly, count: flagCount('blocked'), title: '工作状态为阻塞（BLOCKED）的任务' },
    { key: 'wait', label: '待依赖', icon: Hourglass, value: waitingOnly, onChange: setWaitingOnly, count: flagCount('wait'), title: '尚未完成，且验收依赖中还有未完成的任务' },
    { key: 'of', label: '有未处置发现', icon: Lightbulb, value: openFindingsOnly, onChange: setOpenFindingsOnly, count: flagCount('of'), title: '关联的发现（来源或建议归属）中仍有未处置或等负责人的' },
  ];

  const sortChoice: Choice<string> = {
    key: 'sort', label: '排序', icon: ListFilter,
    value: `${sort.desc ? '-' : ''}${sort.key}`,
    options: TASK_SORT_KEYS.filter(k => k !== 'project').flatMap(k =>
      k === 'plan' ? [{ value: 'plan', label: TASK_SORT_LABEL.plan }] : [{ value: k, label: `${TASK_SORT_LABEL[k]} ↑` }, { value: `-${k}`, label: `${TASK_SORT_LABEL[k]} ↓` }],
    ),
    onChange: v => setSort({ key: v.replace(/^-/, '') as TaskSortKey, desc: v.startsWith('-') }),
  };
  const groupChoice: Choice<string> = {
    key: 'group', label: '分组', icon: Group, value: group,
    options: TASK_GROUPS.map(g => ({ value: g, label: TASK_GROUP_LABEL[g] })),
    onChange: v => {
      setCollapsed(new Set());
      setGroup(v as TaskGroup);
    },
  };

  // Items (rows + group headers) --------------------------------------------------------------------
  const items = useMemo<ListItem<TaskRow>[]>(() => {
    if (group === 'none') return filtered.map(r => ({ type: 'row', key: r.id, row: r }));
    const keyOf = (r: TaskRow) =>
      group === 'version' ? r.t.version : group === 'milestone' ? r.t.milestone : group === 'work' ? r.work : (r.t.checkpoint ?? '');
    const groups = new Map<string, TaskRow[]>();
    for (const r of filtered) {
      const k = keyOf(r);
      const g = groups.get(k);
      if (g) g.push(r);
      else groups.set(k, [r]);
    }
    const rank = (k: string, rows: TaskRow[]) =>
      group === 'work' ? WORK_ORDER.indexOf(k as Work) : group === 'checkpoint' ? (k ? (cpOrder.get(k) ?? 1e5) : 1e6) : Math.min(...rows.map(r => r.order));
    const ordered = [...groups].sort((a, b) => rank(a[0], a[1]) - rank(b[0], b[1]));
    const out: ListItem<TaskRow>[] = [];
    for (const [k, rows] of ordered) {
      const isCollapsed = collapsed.has(k);
      out.push({
        type: 'group',
        key: `g:${k}`,
        header: <GroupHeader group={group} id={k} />,
        count: rows.length,
        aside: group !== 'work' ? <ProgressBar counts={countsOf(rows)} size="sm" className="w-36 max-md:w-24" /> : undefined,
        collapsed: isCollapsed,
        onToggle: () =>
          setCollapsed(s => {
            const n = new Set(s);
            if (n.has(k)) n.delete(k);
            else n.add(k);
            return n;
          }),
      });
      if (!isCollapsed) for (const r of rows) out.push({ type: 'row', key: r.id, row: r });
    }
    return out;
  }, [filtered, group, collapsed, cpOrder]);

  const counts = useMemo(() => countsOf(filtered), [filtered]);
  const cancelledShown = filtered.length - counts.total;
  const columns = useTaskColumns();
  const visibleColumns = columns.filter(c => !hidden.includes(c.id));

  const empty = (
    <EmptyState
      icon={ListFilter}
      title="没有符合条件的任务"
      action={
        <Button variant="secondary" onClick={reset}>
          清除筛选
        </Button>
      }
    >
      {asOf ? `截至 ${asOf} 的计划中，没有满足这些条件的任务。` : '换一个关键词，或放宽项目、版本与状态条件。'}
    </EmptyState>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="任务"
        description="各项目阶段计划中的全部任务。状态取自状态页，判据进度取自历史记录的勾选，发现按来源与建议归属关联。"
        eyebrow={
          <>
            <span className="tabular" data-testid="task-count">
              显示 {filtered.length} / {existing.length} 项
              {cancelledShown > 0 && <span className="text-ink-3">（含已取消 {cancelledShown}）</span>}
            </span>
            {asOf && <span className="rounded bg-wash px-1.5 py-0.5 text-ink-2">截至 {asOf} 的状态</span>}
            {blockedOnly && (
              <span className="text-ink-2" data-testid="blocked-scope">
                阻塞：{versions.length ? `所选 ${versions.length} 个版本` : '全部版本'}中工作状态为 BLOCKED 的任务{asOf ? '（按当日状态）' : ''}
              </span>
            )}
          </>
        }
        actions={
          <Link to="/graph" className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:hidden')}>
            在依赖图中查看
          </Link>
        }
        className="pb-1"
      />
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索编号、标题、交付物" testId="task-search" />}
        facets={facets}
        flags={flags}
        choices={desktop ? [] : [groupChoice, sortChoice]}
        onReset={reset}
        resultCount={filtered.length}
      />
      <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-center md:gap-4">
        {filtered.length > 0 && (
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
            <ProgressBar counts={counts} className="min-w-0 flex-1 sm:max-w-sm" />
            <ProgressLegend />
          </div>
        )}
        {desktop && (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <ChoiceMenu choice={groupChoice} />
            <ChoiceMenu choice={sortChoice} />
            <ColumnPicker columns={columns} hidden={hidden} onChange={setHidden} />
          </div>
        )}
      </div>
      {desktop ? (
        <VirtualTable
          ariaLabel="任务列表"
          testId="task-table"
          columns={visibleColumns}
          items={items}
          sort={sort}
          onSort={c => setSort(cycleSort(sort, c.sortKey as TaskSortKey, DEFAULT_SORT, c.sortDescFirst))}
          rowHref={r => entityHref(r.id)}
          rowClassName={r => (r.work === 'CANCELLED' ? 'text-ink-3' : undefined)}
          empty={empty}
        />
      ) : (
        <VirtualList
          testId="task-cards"
          ariaLabel="任务列表"
          items={items}
          gap={8}
          estimate={it => (it.type === 'group' ? 48 : 132)}
          renderRow={r => <TaskCard row={r} onOpen={() => navigate(entityHref(r.id))} />}
          empty={empty}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {filtered.length} 项任务
      </span>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

function GroupHeader({ group, id }: { group: TaskGroup; id: string }) {
  const atlas = useAtlas();
  if (group === 'work') return <StatusBadge work={id as Work} size="sm" />;
  if (!id) return <span className="text-ink-2">无检查点</span>;
  const e = atlas.get(id);
  if (group === 'version' && e?.kind === 'version') {
    return (
      <>
        <ProjectBadge project={e.project} size="sm" />
        <EntityLink id={id} className="font-semibold no-underline hover:underline">
          {e.version}
        </EntityLink>
        <span className="hidden min-w-0 truncate font-normal text-ink-2 sm:inline">{e.title !== id ? e.title : ''}</span>
        <PhaseBadge phase={e.phase} size="sm" />
      </>
    );
  }
  if (group === 'milestone' && e?.kind === 'milestone') {
    return (
      <>
        <StateChip id={id} size="sm" showTitle={false} statusIcon />
        <span className="min-w-0 truncate font-normal text-ink-1"><RichTitle text={e.title} /></span>
      </>
    );
  }
  return <EntityChip id={id} size="sm" />;
}

function useTaskColumns(): Column<TaskRow>[] {
  const atlas = useAtlas();
  return useMemo<Column<TaskRow>[]>(
    () => [
      {
        id: 'id', header: '编号', width: '168px', min: 168, sortKey: 'id', sticky: true,
        cell: r => <EntityChip id={r.id} size="sm" showTitle={false} className="max-w-full" />,
      },
      {
        id: 'title', header: '标题', width: 'minmax(160px,1fr)', min: 160, sortKey: 'title',
        cell: r => (
          <span className="flex min-w-0 items-center gap-1.5">
            <span className={cn('min-w-0 truncate', r.work === 'CANCELLED' ? 'text-ink-3 line-through decoration-line-strong' : 'text-ink-1')} title={plainTitle(r.t.title)}>
              <RichTitle text={r.t.title} />
            </span>
            {r.differs && <span className="shrink-0 rounded bg-wash px-1 text-[10px] text-ink-2" title="此时的状态与当前不同">变</span>}
          </span>
        ),
      },
      { id: 'project', header: '项目', width: '84px', min: 84, cell: r => <ProjectBadge project={r.t.project} size="sm" /> },
      {
        id: 'version', header: '版本', width: '52px', min: 52,
        cell: r => {
          const v = atlas.getAs(r.t.version, 'version');
          return <EntityLink id={r.t.version} className="tabular text-ink-2 no-underline hover:text-ink-1 hover:underline">{v?.version ?? r.t.version}</EntityLink>;
        },
      },
      {
        id: 'milestone', header: '里程碑', width: '56px', min: 56,
        cell: r => {
          const m = atlas.getAs(r.t.milestone, 'milestone');
          return <EntityLink id={r.t.milestone} className="font-mono text-[12px] text-ink-2 no-underline hover:text-ink-1 hover:underline">{m ? `${m.stream}${m.number}` : r.t.milestone.split('/').pop()}</EntityLink>;
        },
      },
      { id: 'work', header: '工作', title: '工作状态', width: '84px', min: 84, sortKey: 'work', cell: r => <StatusBadge work={r.work} size="sm" /> },
      {
        id: 'result', header: '结果', title: '验证结果', width: '60px', min: 60, sortKey: 'result',
        cell: r => <span className={cn('text-xs', r.result === 'NOT RUN' ? 'text-ink-3' : 'font-medium text-ink-1')}>{RESULT_LABEL[r.result]}</span>,
      },
      {
        id: 'queue', header: '队列', title: '推进队列位次', width: '46px', min: 46, align: 'right', sortKey: 'queue',
        cell: r => (r.t.queue !== undefined ? <span className="tabular text-xs text-ink-2">#{r.t.queue}</span> : <span className="text-ink-3">—</span>),
      },
      {
        id: 'active', header: '活动', title: '活动位（下一步）', width: '48px', min: 48, align: 'center', sortKey: 'active', sortDescFirst: true,
        cell: r => (r.t.active ? <ActivePill task={r.t} /> : <span className="text-ink-3">—</span>),
      },
      {
        id: 'checkpoint', header: '检查点', width: '80px', min: 80, sortKey: 'checkpoint',
        cell: r => {
          if (!r.t.checkpoint) return <span className="text-ink-3">—</span>;
          const c = atlas.getAs(r.t.checkpoint, 'checkpoint');
          return (
            <EntityLink id={r.t.checkpoint} className="truncate font-mono text-[11.5px] text-ink-2 no-underline hover:text-ink-1 hover:underline">
              {c ? shortTag(c.tag) : r.t.checkpoint}
            </EntityLink>
          );
        },
      },
      { id: 'criteria', header: '判据', title: '完成判据（已勾选 / 全部）', width: '96px', min: 96, sortKey: 'criteria', sortDescFirst: true, cell: r => <CriteriaMeter done={r.crit.done} total={r.crit.total} /> },
      {
        id: 'prs', header: 'PR', width: '48px', min: 48, align: 'right', sortKey: 'prs', sortDescFirst: true,
        cell: r =>
          r.t.prs.length ? (
            <Tooltip content={<span className="flex flex-col font-mono">{r.t.prs.slice(0, 12).map(p => <span key={p}>{p}</span>)}{r.t.prs.length > 12 && <span>…</span>}</span>}>
              <span tabIndex={0}><Count n={r.t.prs.length} icon={GitPullRequest} title="PR" /></span>
            </Tooltip>
          ) : (
            <Count n={0} />
          ),
      },
      {
        id: 'findings', header: '发现', title: '关联发现（未处置的加粗）', width: '52px', min: 52, align: 'right', sortKey: 'findings', sortDescFirst: true,
        cell: r =>
          r.findings.length ? (
            <span className="tabular inline-flex items-center gap-1 text-xs" title={`关联发现 ${r.findings.length} 项，未处置 ${r.openFindings} 项`}>
              {r.openFindings > 0 && <span className="font-semibold text-ink-1">{r.openFindings}</span>}
              {r.openFindings > 0 && <span className="text-ink-3">/</span>}
              <span className="text-ink-2">{r.findings.length}</span>
            </span>
          ) : (
            <Count n={0} />
          ),
      },
      { id: 'started', header: '开工', width: '56px', min: 56, sortKey: 'started', sortDescFirst: true, cell: r => <ShortDay day={r.t.started} className="text-xs" /> },
      { id: 'closed', header: '关闭', width: '56px', min: 56, sortKey: 'closed', sortDescFirst: true, cell: r => <ShortDay day={r.t.closed} className="text-xs" /> },
    ],
    [atlas],
  );
}

function ActivePill({ task, label = false }: { task: Task; label?: boolean }) {
  return (
    <Tooltip content={task.activeLabel ? <span className="line-clamp-4">{task.activeLabel.replace(/`/g, '')}</span> : '在活动位'}>
      <span
        tabIndex={0}
        className="inline-flex h-5 items-center gap-0.5 rounded-md border border-good/40 bg-active/14 px-1 text-[11px] font-medium text-ink-1"
        aria-label="在活动位"
      >
        <Zap className="size-3 text-good-ink" />
        {label && '活动'}
      </span>
    </Tooltip>
  );
}

function ColumnPicker({ columns, hidden, onChange }: { columns: Column<TaskRow>[]; hidden: string[]; onChange: (v: string[]) => void }) {
  const toggleable = columns.filter(c => c.id !== 'id' && c.id !== 'title');
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors [&_svg]:size-3.5',
            hidden.length ? 'border-ink-1/35 bg-wash-strong text-ink-1' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
          )}
          aria-label="选择显示的列"
        >
          <Columns3 />列{hidden.length > 0 && <span className="tabular text-xs text-ink-3">隐藏 {hidden.length}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1.5">
        {toggleable.map(c => {
          const on = !hidden.includes(c.id);
          return (
            <label key={c.id} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] hover:bg-wash">
              <input
                type="checkbox"
                checked={on}
                onChange={() => onChange(on ? [...hidden, c.id] : hidden.filter(h => h !== c.id))}
                className="size-4 accent-[var(--ink-1)]"
              />
              {c.title ?? (typeof c.header === 'string' ? c.header : c.id)}
            </label>
          );
        })}
        {hidden.length > 0 && (
          <div className="mt-1 border-t border-line pt-1.5 text-right">
            <Button variant="ghost" size="sm" onClick={() => onChange([])}>
              显示全部列
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// ------------------------------------------------------------------------------------------------
// Phone card

function TaskCard({ row: r, onOpen }: { row: TaskRow; onOpen: () => void }) {
  const atlas = useAtlas();
  const t = r.t;
  const v = atlas.getAs(t.version, 'version');
  const m = atlas.getAs(t.milestone, 'milestone');
  const cp = t.checkpoint ? atlas.getAs(t.checkpoint, 'checkpoint') : undefined;
  return (
    <div
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 transition-colors active:bg-wash"
      onClick={e => {
        if ((e.target as HTMLElement).closest('a,button')) return;
        onOpen();
      }}
      data-testid="task-card"
    >
      <div className="flex min-w-0 items-center gap-2">
        <StatusIcon work={r.work} size={14} />
        <EntityChip id={t.id} size="sm" showTitle={false} className="min-w-0" />
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {t.queue !== undefined && <span className="tabular text-xs text-ink-3">#{t.queue}</span>}
          {t.active && <ActivePill task={t} label />}
        </span>
      </div>
      <div className={cn('line-clamp-2 text-[14px] font-medium leading-snug', r.work === 'CANCELLED' ? 'text-ink-3 line-through' : 'text-ink-1')}><RichTitle text={t.title} /></div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <ProjectBadge project={t.project} size="sm" />
        <StatusBadge work={r.work} size="sm" />
        <span className="font-mono text-[11px] text-ink-2">
          {v?.version}
          {m && ` · ${m.stream}${m.number}`}
        </span>
        {cp && <span className="font-mono text-[11px] text-ink-3">{shortTag(cp.tag)}</span>}
      </div>
      <div className="flex min-w-0 items-center gap-3 text-xs text-ink-2">
        <CriteriaMeter done={r.crit.done} total={r.crit.total} />
        {t.prs.length > 0 && <Count n={t.prs.length} icon={GitPullRequest} title="PR" />}
        {r.findings.length > 0 && (
          <span className="inline-flex items-center gap-1">
            <Lightbulb className="size-3.5 text-ink-3" />
            <span className={cn('tabular', r.openFindings && 'font-semibold text-ink-1')}>{r.openFindings || r.findings.length}</span>
            {r.openFindings > 0 && <span className="text-ink-3">未处置</span>}
          </span>
        )}
        {(t.started || t.closed) && (
          <span className="ml-auto flex items-center gap-1 text-ink-3">
            <ShortDay day={t.started} className="text-xs text-ink-3" />→<ShortDay day={t.closed} className="text-xs text-ink-3" />
          </span>
        )}
      </div>
    </div>
  );
}

