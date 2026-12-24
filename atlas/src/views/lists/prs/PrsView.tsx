// /prs: the open pull requests as they are now (./OpenPulls.tsx; not on a past day), then the merged
// ones of casxi-build and every component repository in one virtualized table (cards on phones).
// Filters (repository, project, date range, linked tasks), sort and text search are URL state; the
// open ones heed the first two. The merge-activity histogram above the table is scoped by the same
// filters except the date range, which its brush sets (drag a period, click a day).

import { BookText, ExternalLink, GitMerge, GitPullRequest, Link2, ListFilter } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router';
import type { Day, PullRequest } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader } from '@/components/Layout';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { dayOfTime, useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { dayOf, formatTime, plainTitle } from '@/lib/format';
import { useIsDesktop } from '@/lib/media';
import { RepoTag, repoProject } from '@/views/task/RepoTag';
import { ActivityHistogram } from '@/views/timeline/ActivityHistogram';
import { dayRange, fmtInt, mdw, rangeLabel } from '@/views/timeline/dates';
import { GROUP_COLOR, GROUP_HINT, GROUP_LABEL, groupOf, STACK, zeroGroups, type ProjectGroup } from '@/views/timeline/events';
import { RichTitle } from '@/components/RichTitle';
import { ChipList, projectOptions, projectRank, ShortDay } from '../bits';
import { ChartCard, DataTable, LegendKey } from '../charts/ChartCard';
import { DateRangeChips, DateRangeMenu, inRange, rangeText, type DayRange } from '../DateRange';
import { ChoiceMenu, FilterBar, SearchField, type Choice, type Facet, type Flag } from '../filters';
import { cycleSort, useFlagParam, useListParam, useResetParams, useSortParam, useStringParam, useUrlUpdate, writeParam, type SortState } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import { OpenPulls } from './OpenPulls';

type SortKey = 'merged' | 'number' | 'repo' | 'tasks' | 'records';
const SORT_KEYS: SortKey[] = ['merged', 'number', 'repo', 'tasks', 'records'];
const DEFAULT_SORT: SortState<SortKey> = { key: 'merged', desc: true };
const FILTER_KEYS = ['q', 'r', 'p', 'from', 'to', 'linked'] as const;
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

interface Row {
  id: string;
  pr: PullRequest;
  day?: Day;
  group: ProjectGroup;
  hay: string;
}

/** Repositories in the lane order of the projects they belong to (projectRank), then by name. */
const byRepo = (a: string, b: string) => projectRank(repoProject(a)) - projectRank(repoProject(b)) || a.localeCompare(b);

function compare(key: SortKey): (a: Row, b: Row) => number {
  const merged = (a: Row, b: Row) => (a.pr.mergedAt ?? '').localeCompare(b.pr.mergedAt ?? '');
  switch (key) {
    case 'merged': return merged;
    case 'number': return (a, b) => byRepo(a.pr.repo, b.pr.repo) || a.pr.number - b.pr.number;
    case 'repo': return (a, b) => byRepo(a.pr.repo, b.pr.repo) || merged(b, a);
    case 'tasks': return (a, b) => a.pr.tasks.length - b.pr.tasks.length || merged(a, b);
    case 'records': return (a, b) => a.pr.records.length - b.pr.records.length || merged(a, b);
  }
}

export default function PrsView() {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [repos, setRepos] = useListParam('r');
  const [projects, setProjects] = useListParam('p');
  const [fromRaw] = useStringParam<string>('from', '');
  const [toRaw] = useStringParam<string>('to', '');
  const [linked, setLinked] = useFlagParam('linked');
  const [sort, setSort] = useSortParam<SortKey>(DEFAULT_SORT, SORT_KEYS);
  const reset = useResetParams(FILTER_KEYS);
  const range: DayRange = useMemo(() => ({ from: isDay(fromRaw) ? fromRaw : undefined, to: isDay(toRaw) ? toRaw : undefined }), [fromRaw, toRaw]);
  const setRange = useCallback(
    (r: DayRange) =>
      update(p => {
        writeParam(p, 'from', r.from);
        writeParam(p, 'to', r.to);
      }),
    [update],
  );

  const { asOf } = useAsOf();
  const all = useMemo<Row[]>(
    () =>
      atlas.ofKind('pr').filter(pr => !asOf || (!!pr.mergedAt && dayOfTime(pr.mergedAt) <= asOf)).map(pr => ({
        id: pr.id,
        pr,
        day: pr.mergedAt ? dayOfTime(pr.mergedAt) : undefined,
        group: groupOf(pr.project ?? repoProject(pr.repo)),
        hay: `${pr.id} ${pr.title} ${pr.branch ?? ''} ${pr.tasks.join(' ')} ${pr.mergeCommit?.slice(0, 7) ?? ''}`.toLowerCase(),
      })),
    [atlas, asOf],
  );
  const lastDay = useMemo(() => asOf ?? dayOf(atlas.core.generatedAt), [atlas, asOf]);
  const firstDay = useMemo(() => all.reduce<Day>((m, r) => (r.day && r.day < m ? r.day : m), lastDay), [all, lastDay]);
  const days = useMemo(() => dayRange(firstDay, lastDay), [firstDay, lastDay]);

  const needle = q.trim().toLowerCase();
  const preds = useMemo(() => {
    const r = new Set(repos), p = new Set(projects);
    return {
      q: (x: Row) => !needle || needle.split(/\s+/).every(n => x.hay.includes(n)),
      r: (x: Row) => !r.size || r.has(x.pr.repo),
      p: (x: Row) => !p.size || (!!x.pr.project && p.has(x.pr.project)),
      range: (x: Row) => inRange(x.day, range),
      linked: (x: Row) => !linked || x.pr.tasks.length > 0,
    };
  }, [needle, repos, projects, range, linked]);
  type K = keyof typeof preds;
  const passes = useCallback((x: Row, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](x)), [preds]);

  const filtered = useMemo(() => {
    const out = all.filter(x => passes(x));
    const cmp = compare(sort.key);
    out.sort((a, b) => (sort.desc ? -cmp(a, b) : cmp(a, b)));
    return out;
  }, [all, passes, sort]);

  // Histogram: every filter but the range (the brush is the range).
  const counts = useMemo(() => {
    const m = new Map<Day, Record<ProjectGroup, number>>();
    for (const x of all) {
      if (!x.day || !passes(x, 'range')) continue;
      const r = m.get(x.day) ?? zeroGroups();
      r[x.group]++;
      m.set(x.day, r);
    }
    return m;
  }, [all, passes]);
  const groupTotals = useMemo(() => {
    const t = zeroGroups();
    for (const x of filtered) t[x.group]++;
    return t;
  }, [filtered]);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (x: Row) => string | undefined) => {
      const m = new Map<string, number>();
      for (const x of all) {
        const k = key(x);
        if (k && passes(x, except)) m.set(k, (m.get(k) ?? 0) + 1);
      }
      return m;
    };
    const rc = count('r', x => x.pr.repo);
    const pc = count('p', x => x.pr.project);
    const repoKeys = [...new Set(all.map(x => x.pr.repo))].sort(byRepo);
    return [
      {
        key: 'r', label: '仓库', value: repos, onChange: setRepos,
        options: repoKeys.map(r => ({ value: r, text: r, label: r, count: rc.get(r) ?? 0, icon: <RepoStripe repo={r} /> })),
      },
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(all.map(x => x.pr.project), pc) },
    ];
  }, [all, passes, repos, projects, setRepos, setProjects]);

  const flags: Flag[] = [
    {
      key: 'linked', label: '有关联任务', icon: Link2, value: linked, onChange: setLinked,
      count: all.filter(x => passes(x, 'linked') && x.pr.tasks.length > 0).length,
      title: '只看从分支、标题或记录推断出关联任务的 PR',
    },
  ];

  const sortChoice: Choice<string> = {
    key: 'sort', label: '排序', icon: ListFilter,
    value: `${sort.desc ? '-' : ''}${sort.key}`,
    options: [
      { value: '-merged', label: '合并时间 ↓' }, { value: 'merged', label: '合并时间 ↑' },
      { value: 'number', label: '仓库与编号' }, { value: 'repo', label: '仓库' },
      { value: '-tasks', label: '关联任务数 ↓' }, { value: '-records', label: '关联记录数 ↓' },
    ],
    onChange: v => setSort({ key: v.replace(/^-/, '') as SortKey, desc: v.startsWith('-') }),
  };

  const items = useMemo<ListItem<Row>[]>(() => filtered.map(x => ({ type: 'row', key: x.id, row: x })), [filtered]);
  const columns = usePrColumns();
  const buildCount = filtered.filter(x => x.pr.repo === 'casxi-build').length;
  const rText = rangeText(range, firstDay, lastDay);

  const empty = (
    <EmptyState icon={GitPullRequest} title="没有符合条件的 PR" action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}>
      放宽仓库、项目或时间范围，或换一个关键词。
    </EmptyState>
  );

  const selFrom = range.from ?? days[0];
  const selTo = range.to ?? days[days.length - 1];
  const visibleGroups = STACK.filter(g => [...counts.values()].some(r => r[g] > 0));

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="PR"
        description={asOf ? undefined : '开着的 PR 随 GitHub 与台账实时更新，已合并的在下面。'}
        eyebrow={
          <span className="tabular" data-testid="pr-count">
            已合并：显示 {filtered.length} / {all.length} 项 · casxi-build {buildCount} · 组件仓库 {filtered.length - buildCount}
            {asOf && <span className="ml-1.5 rounded bg-wash px-1.5 py-0.5 text-ink-2">截至 {asOf}</span>}
          </span>
        }
        className="pb-1"
      />
      {!asOf && <OpenPulls repos={repos} projects={projects} />}

      <div className="mt-2 min-w-0">
        <h2 className="text-[15px] font-semibold text-ink-1">已合并的 PR</h2>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-ink-2">
          casxi-build 与各组件仓库已合并的拉取请求。关联任务由分支名、标题与历史记录推断；casxi-build 的 PR 关联它新增的历史记录，组件仓库的 PR 关联提到它的记录。
        </p>
      </div>
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索标题、分支、编号、任务" testId="pr-search" />}
        facets={facets}
        flags={flags}
        choices={desktop ? [] : [sortChoice]}
        extra={desktop ? <ChoiceMenu choice={sortChoice} /> : undefined}
        leading={<DateRangeMenu value={range} onChange={setRange} min={firstDay} last={lastDay} label="合并时间" />}
        extraChips={rText ? [{ key: 'range', label: `合并时间：${rText}`, remove: () => setRange({}) }] : []}
        sheetLead={<DateRangeChips value={range} onChange={setRange} min={firstDay} last={lastDay} label="合并时间" />}
        onReset={reset}
        resultCount={filtered.length}
      />

      <ChartCard
        title="合并活动"
        description={
          <>
            每天合并的 PR 数，按项目分段。拖动选择时段，点一列只看那一天。
            {rText ? (
              <>
                {' '}当前：<span className="font-medium text-ink-1">{rangeLabel(selFrom, selTo)}</span>
              </>
            ) : null}
          </>
        }
        testId="pr-activity"
        actions={
          rText ? (
            <Button variant="ghost" size="sm" onClick={() => setRange({})}>
              全部时间
            </Button>
          ) : undefined
        }
        legend={visibleGroups
          .slice()
          .reverse()
          .map(g => (
            <span key={g} title={GROUP_HINT[g]}>
              <LegendKey kind="rect" color={GROUP_COLOR[g]} label={GROUP_LABEL[g]} value={groupTotals[g]} />
            </span>
          ))}
        table={
          <DataTable
            head={['日期', ...visibleGroups.slice().reverse().map(g => GROUP_LABEL[g]), '合计']}
            rows={days
              .filter(d => counts.has(d))
              .reverse()
              .map(d => {
                const r = counts.get(d)!;
                const vs = visibleGroups.slice().reverse().map(g => r[g]);
                return [mdw(d), ...vs, vs.reduce((a, b) => a + b, 0)];
              })}
          />
        }
      >
        <ActivityHistogram
          days={days}
          counts={counts}
          groups={new Set(STACK)}
          from={selFrom}
          to={selTo}
          compact={!desktop}
          onSelect={(f, t) => setRange(f === days[0] && t === days[days.length - 1] ? {} : { from: f, to: t })}
        />
      </ChartCard>

      {desktop ? (
        <VirtualTable
          ariaLabel="PR 列表"
          testId="pr-table"
          columns={columns}
          items={items}
          sort={sort}
          onSort={c => setSort(cycleSort(sort, c.sortKey as SortKey, DEFAULT_SORT, c.sortDescFirst))}
          rowHref={x => entityHref(x.id)}
          empty={empty}
        />
      ) : (
        <VirtualList
          testId="pr-cards"
          ariaLabel="PR 列表"
          items={items}
          gap={8}
          estimate={() => 124}
          renderRow={x => <PrCard row={x} onOpen={() => navigate(entityHref(x.id))} />}
          empty={empty}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {fmtInt(filtered.length)} 个 PR
      </span>
    </div>
  );
}

function RepoStripe({ repo }: { repo: string }) {
  return <span aria-hidden className="h-3 w-[3px] shrink-0 rounded-full" style={{ background: `var(--p-${repoProject(repo)}, var(--ink-3))` }} />;
}

function RecordsCell({ ids }: { ids: string[] }) {
  if (!ids.length) return <span className="text-ink-3">—</span>;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="tabular inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-ink-2 hover:bg-wash hover:text-ink-1 max-md:h-10"
          aria-label={`关联记录 ${ids.length} 项`}
        >
          <BookText className="size-3.5 text-ink-3" />
          {ids.length}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto max-w-[24rem] p-2">
        <div className="mb-1.5 px-1 text-xs text-ink-3">关联的历史记录</div>
        <div className="flex max-h-72 flex-col items-start gap-1 overflow-y-auto">
          {ids.map(id => (
            <EntityChip key={id} id={id} size="sm" className="max-w-full" />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function GithubLink({ pr, className }: { pr: PullRequest; className?: string }) {
  return (
    <Tooltip content="在 GitHub 打开">
      <a
        href={pr.url}
        target="_blank"
        rel="noreferrer"
        className={cn('inline-flex size-7 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-10', className)}
        aria-label={`在 GitHub 打开 ${pr.id}`}
      >
        <ExternalLink className="size-3.5" />
      </a>
    </Tooltip>
  );
}

function usePrColumns(): Column<Row>[] {
  return useMemo<Column<Row>[]>(
    () => [
      {
        // The repository is the next column: the cell shows the number ("#338"), never a cut-off id.
        id: 'number', header: 'PR', width: '76px', min: 76, sortKey: 'number', sticky: true,
        cell: x => (
          <EntityLink id={x.id} className="tabular truncate font-mono text-[12px] text-ink-1 no-underline hover:underline">
            <span data-row-link title={x.id}>
              <span aria-hidden>#{x.pr.number}</span>
              <span className="sr-only">{x.id}</span>
            </span>
          </EntityLink>
        ),
      },
      {
        id: 'title', header: '标题', width: 'minmax(220px,1fr)', min: 220,
        cell: x => (
          <span className="min-w-0 truncate text-ink-1" title={plainTitle(x.pr.title)}>
            <RichTitle text={x.pr.title} />
          </span>
        ),
      },
      { id: 'repo', header: '仓库', width: '116px', min: 116, sortKey: 'repo', cell: x => <RepoTag repo={x.pr.repo} /> },
      { id: 'project', header: '项目', width: '92px', min: 92, cell: x => (x.pr.project ? <ProjectBadge project={x.pr.project} size="sm" /> : <span className="text-ink-3">—</span>) },
      {
        id: 'merged', header: '合并', width: '64px', min: 64, sortKey: 'merged', sortDescFirst: true,
        cell: x => (
          <span title={formatTime(x.pr.mergedAt)}>
            <ShortDay day={x.day} className="text-xs" />
          </span>
        ),
      },
      {
        id: 'branch', header: '分支', width: 'minmax(120px,0.45fr)', min: 120,
        cell: x => (x.pr.branch ? <span className="truncate font-mono text-[11.5px] text-ink-2" title={x.pr.branch}>{x.pr.branch}</span> : <span className="text-ink-3">—</span>),
      },
      { id: 'tasks', header: '任务', title: '关联任务', width: '196px', min: 170, sortKey: 'tasks', sortDescFirst: true, cell: x => <ChipList ids={x.pr.tasks} max={1} statusIcon project={x.pr.project} /> },
      { id: 'records', header: '记录', title: '关联记录', width: '56px', min: 56, align: 'right', sortKey: 'records', sortDescFirst: true, cell: x => <RecordsCell ids={x.pr.records} /> },
      { id: 'gh', header: '', title: 'GitHub', width: '44px', min: 44, align: 'center', cell: x => <GithubLink pr={x.pr} /> },
    ],
    [],
  );
}

function PrCard({ row: x, onOpen }: { row: Row; onOpen: () => void }) {
  const pr = x.pr;
  return (
    <div
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 active:bg-wash"
      onClick={e => (e.target as HTMLElement).closest('a,button') || onOpen()}
      data-testid="pr-card"
    >
      <div className="flex min-w-0 items-center gap-2">
        <GitMerge className="size-3.5 shrink-0 text-ink-3" />
        <EntityLink id={pr.id} className="min-w-0 truncate font-mono text-[12px] text-ink-2 no-underline" preview={false}>
          <span data-row-link>{pr.id}</span>
        </EntityLink>
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <ShortDay day={x.day} className="text-xs" />
          <GithubLink pr={pr} className="-mr-2" />
        </span>
      </div>
      <div className="line-clamp-2 text-[14px] font-medium leading-snug text-ink-1"><RichTitle text={pr.title} /></div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <RepoTag repo={pr.repo} />
        {pr.project && pr.project !== repoProject(pr.repo) && <ProjectBadge project={pr.project} size="sm" />}
        <ChipList ids={pr.tasks} max={2} statusIcon emptyText="" wrap />
        {pr.records.length > 0 && <RecordsCell ids={pr.records} />}
      </div>
    </div>
  );
}
