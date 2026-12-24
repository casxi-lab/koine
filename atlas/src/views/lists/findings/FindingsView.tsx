// /findings: the cross-project findings register (发现登记 of every status page, including rows
// later deleted from the page). One filter row scopes the two charts and the virtualized table;
// a row opens the finding in a sheet (full text, owner, source, history) without leaving the list.

import { ArrowUpRight, Lightbulb, ListFilter } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { Finding, FindingState } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KeyValue, PageHeader } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Sheet } from '@/components/ui/sheet';
import { entityHref, useAtlas } from '@/data';
import { useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { dayOf, formatTime, mdToPlain, plainTitle } from '@/lib/format';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { cellSrc } from '@/lib/ledger';
import { useIsDesktop } from '@/lib/media';
import { StateChip } from '@/views/asof-ui';
import { useAtlasAt } from '@/views/atlasAt';
import { findingAt } from '../asof';
import { ChipList, chipLabelIn, FINDING_STATE_ICON, FINDING_STATE_ORDER, FindingStateBadge, projectOptions, ShortDay, SourceLinks } from '../bits';
import { FilterBar, SearchField, type Choice, type Facet, type FacetOption } from '../filters';
import { cycleSort, useListParam, useResetParams, useSortParam, useStringParam, useUrlUpdate, writeParam, type SortState } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import { FindingsMatrix, FindingsTrend } from './FindingsCharts';
import { buildFindingRows, compareFindings, FINDING_SORT_KEYS, findingTrend, stateMatrix, type FindingRow, type FindingSortKey } from './model';

const DEFAULT_SORT: SortState<FindingSortKey> = { key: 'day', desc: true };
const FILTER_KEYS = ['q', 'p', 's', 'on', 'src', 'own'] as const;

const prLabel = (id?: string) => (id ? `#${id.split('#')[1]}` : undefined);

export default function FindingsView() {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [projects, setProjects] = useListParam('p');
  const [states, setStates] = useListParam('s');
  const [presence, setPresence] = useListParam('on');
  const [sources, setSources] = useListParam('src');
  const [owners, setOwners] = useListParam('own');
  const [sort, setSort] = useSortParam<FindingSortKey>(DEFAULT_SORT, FINDING_SORT_KEYS);
  const [sel, setSel] = useStringParam<string>('sel', '');
  const reset = useResetParams(FILTER_KEYS);

  const { asOf } = useAsOf();
  const all = useMemo(
    () => buildFindingRows(atlas.ofKind('finding').flatMap(f => (findingAt(f, asOf) ? [findingAt(f, asOf)!] : []))),
    [atlas, asOf],
  );
  const needle = q.trim().toLowerCase();

  const preds = useMemo(() => {
    const p = new Set(projects), s = new Set(states), src = new Set(sources), own = new Set(owners);
    return {
      q: (r: FindingRow) => !needle || needle.split(/\s+/).every(n => r.hay.includes(n)),
      p: (r: FindingRow) => !p.size || p.has(r.f.project),
      s: (r: FindingRow) => !s.size || s.has(r.f.state),
      on: (r: FindingRow) => !presence.length || presence.includes(r.f.present ? 'present' : 'deleted'),
      src: (r: FindingRow) => !src.size || (!!r.f.sourceTask && src.has(r.f.sourceTask)),
      own: (r: FindingRow) => !own.size || r.f.ownerTasks.some(t => own.has(t)),
    };
  }, [needle, projects, states, presence, sources, owners]);
  type K = keyof typeof preds;
  const passes = (r: FindingRow, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](r));

  const filtered = useMemo(() => {
    const out = all.filter(r => passes(r));
    const cmp = compareFindings(sort.key);
    out.sort((a, b) => (sort.desc ? -cmp(a, b) : cmp(a, b)));
    return out;
  }, [all, preds, sort]);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (r: FindingRow) => string[]) => {
      const m = new Map<string, number>();
      for (const r of all) if (passes(r, except)) for (const k of key(r)) m.set(k, (m.get(k) ?? 0) + 1);
      return m;
    };
    const pc = count('p', r => [r.f.project]);
    const sc = count('s', r => [r.f.state]);
    const oc = count('on', r => [r.f.present ? 'present' : 'deleted']);
    const srcC = count('src', r => (r.f.sourceTask ? [r.f.sourceTask] : []));
    const ownC = count('own', r => r.f.ownerTasks);
    const taskOptions = (ids: Iterable<string>, counts: Map<string, number>): FacetOption[] =>
      [...new Set(ids)]
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map(id => {
          const t = atlas.get(id);
          return { value: id, text: id, label: <span className="font-mono text-[12px]" title={t ? plainTitle(t.title) : undefined}>{id}</span>, count: counts.get(id) ?? 0 };
        });
    return [
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(all.map(r => r.f.project), pc) },
      {
        key: 's', label: '状态', value: states, onChange: setStates,
        options: FINDING_STATE_ORDER.filter(s => all.some(r => r.f.state === s)).map(s => {
          const Icon = FINDING_STATE_ICON[s];
          return { value: s, text: FINDING_STATE_LABEL[s], label: FINDING_STATE_LABEL[s], count: sc.get(s) ?? 0, icon: <Icon className="size-3.5 text-ink-3" /> };
        }),
      },
      {
        key: 'on', label: '状态页', value: presence, onChange: setPresence, single: true,
        options: [
          { value: 'present', text: '仍在状态页', label: '仍在状态页', count: oc.get('present') ?? 0 },
          { value: 'deleted', text: '已删除', label: '已从状态页删除', count: oc.get('deleted') ?? 0 },
        ],
      },
      { key: 'src', label: '来源任务', value: sources, onChange: setSources, searchable: true, options: taskOptions(all.flatMap(r => (r.f.sourceTask ? [r.f.sourceTask] : [])), srcC) },
      { key: 'own', label: '归属任务', value: owners, onChange: setOwners, searchable: true, options: taskOptions(all.flatMap(r => r.f.ownerTasks), ownC) },
    ];
  }, [atlas, all, preds, projects, states, presence, sources, owners]);

  const sortChoice: Choice<string> = {
    key: 'sort', label: '排序', icon: ListFilter,
    value: `${sort.desc ? '-' : ''}${sort.key}`,
    options: [
      { value: '-day', label: '日期 ↓' }, { value: 'day', label: '日期 ↑' },
      { value: 'number', label: '编号 ↑' }, { value: '-number', label: '编号 ↓' },
      { value: 'state', label: '状态' }, { value: 'source', label: '来源任务' },
    ],
    onChange: v => setSort({ key: v.replace(/^-/, '') as FindingSortKey, desc: v.startsWith('-') }),
  };

  const matrix = useMemo(() => stateMatrix(filtered), [filtered]);
  const lastDay = useMemo(() => asOf ?? dayOf(atlas.core.generatedAt), [atlas, asOf]);
  const trend = useMemo(() => findingTrend(filtered.map(r => r.f), lastDay), [filtered, lastDay]);
  const items = useMemo<ListItem<FindingRow>[]>(() => filtered.map(r => ({ type: 'row', key: r.id, row: r })), [filtered]);
  const columns = useFindingColumns();
  // The sheet shows the row as of the as-of day (state, history and removal cut there).
  const atlasAtDay = useAtlasAt();
  const selected = sel ? atlasAtDay.getAs(sel, 'finding') ?? atlas.getAs(sel, 'finding') : undefined;
  const openCount = filtered.filter(r => r.f.present && (r.f.state === 'open' || r.f.state === 'awaiting-owner')).length;

  const empty = (
    <EmptyState icon={Lightbulb} title="没有符合条件的发现" action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}>
      放宽项目、状态或任务条件，或换一个关键词。
    </EmptyState>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="发现"
        description="各状态页「发现登记」中的条目，以及后来从状态页删除的历史条目。来源任务取自来源列、状态说明或登记它的记录；归属任务取自建议归属。"
        eyebrow={
          <span className="tabular" data-testid="finding-count">
            显示 {filtered.length} / {all.length} 项 · 仍待处理 {openCount}
            {asOf && <span className="ml-1.5 rounded bg-wash px-1.5 py-0.5 text-ink-2">截至 {asOf}</span>}
          </span>
        }
        className="pb-1"
      />
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索编号、正文、任务" testId="finding-search" />}
        facets={facets}
        choices={desktop ? [] : [sortChoice]}
        onReset={reset}
        resultCount={filtered.length}
      />
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <FindingsMatrix
          matrix={matrix}
          picked={{ project: projects, state: states }}
          onPick={(p, ss) =>
            update(prm => {
              const same = projects.length === 1 && projects[0] === p && states.length > 0 && states.every(s => ss.includes(s as FindingState));
              writeParam(prm, 'p', same ? undefined : p);
              writeParam(prm, 's', same ? undefined : ss.join(','));
            })
          }
        />
        <FindingsTrend {...trend} />
      </div>
      {desktop ? (
        <VirtualTable
          ariaLabel="发现列表"
          testId="finding-table"
          columns={columns}
          items={items}
          rowHeight={60}
          sort={sort}
          onSort={c => setSort(cycleSort(sort, c.sortKey as FindingSortKey, DEFAULT_SORT, c.sortDescFirst))}
          onRowClick={r => setSel(r.id)}
          selectedKey={sel || undefined}
          rowClassName={r => (r.f.present ? undefined : 'text-ink-2')}
          empty={empty}
        />
      ) : (
        <VirtualList
          testId="finding-cards"
          ariaLabel="发现列表"
          items={items}
          gap={8}
          estimate={() => 150}
          renderRow={r => <FindingCard row={r} onOpen={() => setSel(r.id)} />}
          empty={empty}
        />
      )}
      <FindingSheet finding={selected} onClose={() => setSel('')} />
    </div>
  );
}

function useFindingColumns(): Column<FindingRow>[] {
  return useMemo<Column<FindingRow>[]>(
    () => [
      {
        id: 'number', header: '编号', width: '76px', min: 76, sortKey: 'number', sticky: true,
        cell: r => (
          <button type="button" data-row-link className="font-mono text-[12px] text-ink-1 hover:underline" aria-label={`查看 ${r.id}`}>
            {r.id}
          </button>
        ),
      },
      { id: 'day', header: '日期', width: '64px', min: 64, sortKey: 'day', sortDescFirst: true, cell: r => <ShortDay day={r.f.day} className="text-xs" /> },
      {
        id: 'state', header: '状态', width: '128px', min: 128, sortKey: 'state',
        cell: r => <FindingStateBadge state={r.f.state} deleted={!r.f.present} />,
      },
      { id: 'project', header: '项目', width: '80px', min: 80, cell: r => <ProjectBadge project={r.f.project} size="sm" /> },
      {
        id: 'source', header: '来源', title: '来源任务或 PR', width: '156px', min: 156, sortKey: 'source',
        // The project is a column of its own: the chip shows "0.1/F04/T08"; an id of another project
        // gives up its middle when the cell is narrow ("kyto/0.…E00/T01"), never its end. A source
        // that is only a PR (the 来源 column's `casxi-build#314`) links to the PR.
        cell: r => {
          if (r.f.sourceTask) {
            const label = chipLabelIn(r.f.sourceTask, r.f.project);
            return <StateChip id={r.f.sourceTask} size="sm" showTitle={false} statusIcon label={label} mono={label !== undefined} />;
          }
          if (r.f.sourcePr) return <SourcePr id={r.f.sourcePr} />;
          const text = r.f.sourceText ? mdToPlain(r.f.sourceText) : '';
          return <span className="truncate text-ink-3" title={text}>{text || '—'}</span>;
        },
      },
      {
        id: 'text', header: '发现', width: 'minmax(220px,1fr)', min: 220,
        cell: r => (
          <span className={cn('line-clamp-2 text-[12.5px] leading-[1.45]', r.f.present ? 'text-ink-1' : 'text-ink-2')} title={r.excerpt}>
            {r.excerpt}
          </span>
        ),
      },
      { id: 'owners', header: '建议归属', width: '184px', min: 184, cell: r => <ChipList ids={r.f.ownerTasks} max={1} statusIcon project={r.f.project} /> },
      {
        id: 'added', header: '登记', title: '登记的 PR', width: '64px', min: 64,
        cell: r => (r.f.addedIn?.pr ? <EntityLink id={r.f.addedIn.pr} className="tabular text-xs text-ink-2 no-underline hover:underline">{prLabel(r.f.addedIn.pr)}</EntityLink> : <span className="text-ink-3">—</span>),
      },
      {
        id: 'removed', header: '删除', title: '从状态页删除的 PR', width: '64px', min: 64,
        cell: r => (r.f.removedIn?.pr ? <EntityLink id={r.f.removedIn.pr} className="tabular text-xs text-ink-2 no-underline hover:underline">{prLabel(r.f.removedIn.pr)}</EntityLink> : <span className="text-ink-3">—</span>),
      },
    ],
    [],
  );
}

function FindingCard({ row: r, onOpen }: { row: FindingRow; onOpen: () => void }) {
  const f = r.f;
  return (
    <div
      className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 active:bg-wash"
      onClick={e => (e.target as HTMLElement).closest('a,button:not([data-card])') || onOpen()}
      data-testid="finding-card"
    >
      <div className="flex min-w-0 items-center gap-2">
        <button type="button" data-card data-row-link className="font-mono text-[12px] font-medium text-ink-1">
          {f.id}
        </button>
        <FindingStateBadge state={f.state} deleted={!f.present} />
        <span className="ml-auto">
          <ShortDay day={f.day} className="text-xs" />
        </span>
      </div>
      <p className={cn('line-clamp-3 text-[13px] leading-relaxed', f.present ? 'text-ink-1' : 'text-ink-2')}>{r.excerpt}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <ProjectBadge project={f.project} size="sm" />
        {f.sourceTask ? (
          <StateChip id={f.sourceTask} size="sm" showTitle={false} statusIcon />
        ) : (
          f.sourcePr && <SourcePr id={f.sourcePr} />
        )}
        {f.ownerTasks.length > 0 && <span className="text-xs text-ink-3">→</span>}
        <ChipList ids={f.ownerTasks} max={2} statusIcon emptyText="" wrap />
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------

export function FindingSheet({ finding: f, onClose }: { finding?: Finding; onClose: () => void }) {
  const { asOf } = useAtlasAt();
  return (
    <Sheet
      open={!!f}
      onOpenChange={o => o || onClose()}
      title={
        f ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono">{f.id}</span>
            <FindingStateBadge state={f.state} deleted={!f.present} size="md" />
          </span>
        ) : (
          '发现'
        )
      }
      description={f ? `${f.project} · ${f.day ?? '日期未知'}${f.version ? ` · ${f.version}` : ''}${asOf ? ` · 截至 ${asOf} 的状态` : ''}` : undefined}
    >
      {f && <FindingDetail f={f} />}
    </Sheet>
  );
}

/**
 * A source that is only a PR: casxi-build's registers name casxi-build PRs, so those show as "#341"
 * (as on the PR list), keeping the number however narrow the column; other repositories in full.
 */
function SourcePr({ id }: { id: string }) {
  const own = /^casxi-build#(\d+)$/.exec(id);
  return (
    <span className="min-w-0" data-testid="finding-source-pr">
      <EntityChip id={id} size="sm" label={own ? `#${own[1]}` : undefined} mono />
    </span>
  );
}

function FindingDetail({ f }: { f: Finding }) {
  const atlas = useAtlas();
  const items = [
    f.sourceTask && { key: 'src', label: '来源任务', value: <StateChip id={f.sourceTask} statusIcon /> },
    f.sourceRecord && { key: 'rec', label: '来源记录', value: <EntityChip id={f.sourceRecord} /> },
    f.sourcePr && { key: 'spr', label: '来源 PR', value: <EntityChip id={f.sourcePr} /> },
    f.ownerTasks.length > 0 && { key: 'own', label: '归属任务', value: <ChipList ids={f.ownerTasks} max={8} statusIcon showTitle wrap /> },
    f.sameAs?.length && { key: 'same', label: '同', value: <ChipList ids={f.sameAs} max={6} wrap /> },
    f.transferredTo && { key: 'tr', label: '登记为', value: <ChipList ids={[f.transferredTo, ...(f.transferredAlso ?? [])]} max={6} wrap /> },
    f.addedIn && { key: 'add', label: '登记于', value: <span className="flex flex-wrap items-center gap-1.5">{f.addedIn.pr && <EntityChip id={f.addedIn.pr} size="sm" />}<span className="tabular text-xs text-ink-3">{formatTime(f.addedIn.t)}</span></span> },
    f.removedIn && { key: 'rm', label: '删除于', value: <span className="flex flex-wrap items-center gap-1.5">{f.removedIn.pr && <EntityChip id={f.removedIn.pr} size="sm" />}<span className="tabular text-xs text-ink-3">{formatTime(f.removedIn.t)}</span></span> },
  ].filter(Boolean) as { key: string; label: string; value: React.ReactNode }[];
  return (
    <div className="flex flex-col gap-5 pb-4" data-testid="finding-sheet">
      <div className="flex flex-wrap items-center gap-2">
        <ProjectBadge project={f.project} />
        <Link to={entityHref(f.id)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          打开发现页 <ArrowUpRight />
        </Link>
        <SourceLinks src={f.src} />
      </div>
      <section>
        <h3 className="mb-1.5 text-xs font-medium text-ink-3">发现</h3>
        <MarkdownView text={f.text} docPath={cellSrc(f)?.path} sha={cellSrc(f)?.sha} className="text-[13.5px]" />
      </section>
      {f.owner && (
        <section>
          <h3 className="mb-1.5 text-xs font-medium text-ink-3">建议归属</h3>
          <MarkdownView text={f.owner} docPath={cellSrc(f)?.path} sha={cellSrc(f)?.sha} className="text-[13.5px]" />
        </section>
      )}
      {items.length > 0 && <KeyValue items={items} dense />}
      {f.stateHistory && f.stateHistory.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-medium text-ink-3">状态历史</h3>
          <ol className="relative flex flex-col gap-2.5 border-l border-line pl-4">
            {f.stateHistory.map((h, i) => (
              <li key={i} className="relative text-[13px]">
                <span aria-hidden className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-surface bg-ink-3" />
                <span className="font-medium text-ink-1">{h.state === 'deleted' ? '从状态页删除' : (FINDING_STATE_LABEL[h.state as FindingState] ?? h.state)}</span>
                <span className="tabular ml-2 text-xs text-ink-3">{formatTime(h.t)}</span>
                {h.pr && atlas.get(h.pr) && <EntityChip id={h.pr} size="sm" className="ml-2" />}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
