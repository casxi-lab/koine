// /adrs: architecture decision records. Three views of one filtered set (project, status, text):
// - 列表: a virtualized table (cards on phones) — number, title, date, status, projects, decision
//   and relation counts, the PR that added it and later amendments;
// - 关系网络: every ADR → ADR relation on a React Flow canvas with three layouts (dependency
//   layers, date × project swimlanes, circle), a weight legend that toggles relation classes,
//   selection with a detail panel (sheet on phones) and a "only its relations" focus;
// - 关系表: the network as a table (the accessible twin of the graph).
// View, layout, filters, selection and focus are URL state.

import { ArrowDownLeft, ArrowUpRight, Crosshair, List, ListFilter, Network, Scale, Table2, X } from 'lucide-react';
import { useCallback, useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Adr, AdrRelation } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader } from '@/components/Layout';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Sheet } from '@/components/ui/sheet';
import { entityHref, useAtlas } from '@/data';
import { useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { mdToPlain, plainTitle } from '@/lib/format';
import { ADR_STATUS_LABEL } from '@/lib/labels';
import { useIsDesktop } from '@/lib/media';
import { RELATION, RELATION_SOURCE_LABEL, WEIGHT_LABEL, type RelationWeight } from '@/views/entity/labels';
import { RichTitle } from '@/components/RichTitle';
import { Count, projectOptions, ShortDay, SourceLinks } from '../bits';
import { ChoiceMenu, FilterBar, SearchField, type Choice, type Facet } from '../filters';
import { cycleSort, useFlagParam, useListParam, useResetParams, useSortParam, useStringParam, useUrlUpdate, writeParam, type SortState } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import { AdrNetwork, WEIGHT_STROKE } from './AdrNetwork';
import {
  ADR_SORT_KEYS, buildAdrRows, buildNetEdges, compareAdrs, LAYOUT_HINT, LAYOUT_LABEL, LAYOUTS, verbsOf, WEIGHTS, weightOf,
  type AdrRow, type AdrSortKey, type LayoutMode,
} from './model';

type View = 'list' | 'graph' | 'relations';
const VIEWS: View[] = ['list', 'graph', 'relations'];
const DEFAULT_SORT: SortState<AdrSortKey> = { key: 'number', desc: true };
const FILTER_KEYS = ['q', 'p', 'st'] as const;
const PANEL_W = 340;

export default function AdrsView() {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const update = useUrlUpdate();
  const [view] = useStringParam<View>('view', 'list', VIEWS);
  const [q, setQ] = useStringParam<string>('q', '');
  const [projects, setProjects] = useListParam('p');
  const [statuses, setStatuses] = useListParam('st');
  const [sort, setSort] = useSortParam<AdrSortKey>(DEFAULT_SORT, ADR_SORT_KEYS);
  const [layout, setLayout] = useStringParam<LayoutMode>('lay', 'net', LAYOUTS);
  const [hiddenW, setHiddenW] = useListParam('hw');
  const [sel] = useStringParam<string>('sel', '');
  const [focus, setFocus] = useFlagParam('focus');
  const reset = useResetParams(FILTER_KEYS);

  const { asOf } = useAsOf();
  const all = useMemo(() => buildAdrRows(atlas).filter(r => !asOf || (!!r.a.day && r.a.day <= asOf)), [atlas, asOf]);
  const needle = q.trim().toLowerCase();
  const preds = useMemo(() => {
    const p = new Set(projects), s = new Set(statuses);
    return {
      q: (r: AdrRow) => !needle || needle.split(/\s+/).every(n => r.hay.includes(n)),
      p: (r: AdrRow) => !p.size || r.a.projects.some(x => p.has(x)),
      st: (r: AdrRow) => !s.size || s.has(r.a.status),
    };
  }, [needle, projects, statuses]);
  type K = keyof typeof preds;
  const passes = useCallback((r: AdrRow, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](r)), [preds]);
  const filtered = useMemo(() => {
    const out = all.filter(r => passes(r));
    const cmp = compareAdrs(sort.key);
    out.sort((a, b) => (sort.desc ? -cmp(a, b) : cmp(a, b)));
    return out;
  }, [all, passes, sort]);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, keys: (r: AdrRow) => string[]) => {
      const m = new Map<string, number>();
      for (const r of all) if (passes(r, except)) for (const k of keys(r)) m.set(k, (m.get(k) ?? 0) + 1);
      return m;
    };
    const pc = count('p', r => r.a.projects);
    const sc = count('st', r => [r.a.status]);
    return [
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(all.flatMap(r => r.a.projects), pc) },
      {
        key: 'st', label: '状态', value: statuses, onChange: setStatuses,
        options: (Object.keys(ADR_STATUS_LABEL) as Adr['status'][])
          .filter(s => all.some(r => r.a.status === s))
          .map(s => ({ value: s, text: ADR_STATUS_LABEL[s], label: ADR_STATUS_LABEL[s], count: sc.get(s) ?? 0 })),
      },
    ];
  }, [all, passes, projects, statuses, setProjects, setStatuses]);

  // Network: ADRs that are real decision records (not the alias stub), within the filters.
  const hidden = useMemo(() => new Set(hiddenW), [hiddenW]);
  const netAll = useMemo(() => filtered.map(r => r.a).filter(a => a.status !== 'redirect').sort((a, b) => a.number - b.number), [filtered]);
  const edgesAll = useMemo(() => buildNetEdges(netAll, hidden), [netAll, hidden]);
  const selAdr = sel ? atlas.getAs(sel, 'adr') : undefined;
  const focusIds = useMemo(() => {
    if (!focus || !selAdr) return undefined;
    const s = new Set([selAdr.id]);
    for (const e of edgesAll) {
      if (e.from === selAdr.id) s.add(e.to);
      if (e.to === selAdr.id) s.add(e.from);
    }
    return s;
  }, [focus, selAdr, edgesAll]);
  const netAdrs = useMemo(() => (focusIds ? netAll.filter(a => focusIds.has(a.id)) : netAll), [netAll, focusIds]);
  const netEdges = useMemo(() => (focusIds ? edgesAll.filter(e => focusIds.has(e.from) && focusIds.has(e.to)) : edgesAll), [edgesAll, focusIds]);
  const weightCounts = useMemo(() => {
    const m: Record<RelationWeight, number> = { changes: 0, adds: 0, context: 0 };
    for (const a of netAll) for (const r of a.relations) if (netAll.some(b => b.id === r.to)) m[weightOf(r.type)]++;
    return m;
  }, [netAll]);

  const select = useCallback((id?: string) => update(p => {
    writeParam(p, 'sel', id);
    if (!id) p.delete('focus');
  }), [update]);
  const open = useCallback((id: string) => navigate(entityHref(id)), [navigate]);

  const sortChoice: Choice<string> = {
    key: 'sort', label: '排序', icon: ListFilter,
    value: `${sort.desc ? '-' : ''}${sort.key}`,
    options: [
      { value: '-number', label: '编号 ↓' }, { value: 'number', label: '编号 ↑' },
      { value: '-day', label: '日期 ↓' }, { value: '-decisions', label: '决策数 ↓' },
      { value: '-relations', label: '关系数 ↓' }, { value: '-amended', label: '修订次数 ↓' },
    ],
    onChange: v => setSort({ key: v.replace(/^-/, '') as AdrSortKey, desc: v.startsWith('-') }),
  };

  const ids = new Set(all.map(r => r.id));
  const relCount = all.reduce((s, r) => s + r.a.relations.filter(x => ids.has(x.to)).length, 0);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="ADR"
        description="架构决策记录（docs/decisions/）。关系取自每份 ADR 的元数据、“关系”一节、页首与后续变更注记，箭头指向被作用的那份。"
        eyebrow={
          <span className="tabular" data-testid="adr-count">
            显示 {filtered.length} / {all.length} 份 · {relCount} 条关系
            {asOf && <span className="ml-1.5 rounded bg-wash px-1.5 py-0.5 text-ink-2">截至 {asOf}</span>}
          </span>
        }
        actions={
          <SegmentedControl
            aria-label="视图"
            value={view}
            onChange={v => update(p => writeParam(p, 'view', v, 'list'))}
            options={[
              { value: 'list', label: <><List />列表</> },
              { value: 'graph', label: <><Network />关系网络</> },
              { value: 'relations', label: <><Table2 />关系表</> },
            ]}
          />
        }
        className="pb-1"
      />
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索编号、标题、状态" testId="adr-search" />}
        facets={facets}
        choices={view === 'list' && !desktop ? [sortChoice] : []}
        extra={view === 'list' && desktop ? <ChoiceMenu choice={sortChoice} /> : undefined}
        onReset={reset}
        resultCount={filtered.length}
      />
      {view === 'list' && <AdrList rows={filtered} sort={sort} onSort={setSort} onReset={reset} onGraph={id => update(p => (p.set('view', 'graph'), p.set('sel', id)))} />}
      {view !== 'list' && (
        <div className="flex min-w-0 flex-col gap-2 md:flex-row md:flex-wrap md:items-center md:gap-3" data-testid="net-toolbar">
          {view === 'graph' && (
            <SegmentedControl
              aria-label="布局"
              value={layout}
              onChange={setLayout}
              className="self-start"
              options={LAYOUTS.map(l => ({ value: l, label: LAYOUT_LABEL[l], title: LAYOUT_HINT[l] }))}
            />
          )}
          <WeightLegend counts={weightCounts} hidden={hidden} onToggle={w => setHiddenW(hidden.has(w) ? hiddenW.filter(x => x !== w) : [...hiddenW, w])} />
        </div>
      )}
      {view === 'graph' &&
        (netAdrs.length === 0 ? (
          <EmptyState icon={Network} title="没有可画的 ADR" action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}>
            放宽项目、状态或关键词。
          </EmptyState>
        ) : (
          <div className="relative min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
            <AdrNetwork
              adrs={netAdrs}
              edges={netEdges}
              mode={layout}
              selected={selAdr?.id}
              onSelect={select}
              onOpen={open}
              rightInset={desktop && selAdr ? PANEL_W : 0}
              className={desktop ? 'h-[max(32rem,calc(100dvh-19rem))]' : 'h-[66dvh]'}
            />
            {desktop && selAdr && (
              <aside
                className="absolute inset-y-0 right-0 flex flex-col border-l border-line bg-surface/97 backdrop-blur-sm"
                style={{ width: PANEL_W }}
                aria-label={`${selAdr.id} 详情`}
                data-testid="adr-panel"
              >
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                  <span className="font-mono text-[13px] font-semibold">{selAdr.id}</span>
                  <button type="button" onClick={() => select(undefined)} className="inline-flex size-8 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1" aria-label="关闭详情">
                    <X className="size-4" />
                  </button>
                </div>
                <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-3">
                  <AdrDetail a={selAdr} visible={new Set(netAll.map(a => a.id))} hidden={hidden} focus={focus} onFocus={setFocus} />
                </div>
              </aside>
            )}
          </div>
        ))}
      {view === 'graph' && !desktop && (
        <Sheet open={!!selAdr} onOpenChange={o => o || select(undefined)} title={selAdr ? <span className="font-mono">{selAdr.id}</span> : 'ADR'}>
          {selAdr && <AdrDetail a={selAdr} visible={new Set(netAll.map(a => a.id))} hidden={hidden} focus={focus} onFocus={setFocus} />}
        </Sheet>
      )}
      {view === 'graph' && (
        <p className="text-xs leading-relaxed text-ink-3">
          {desktop ? '滚轮缩放、拖动平移；悬停查看关系的原文，单击选中，双击打开。' : '双指缩放、拖动平移；点一份 ADR 查看它的关系。'}
          {LAYOUT_LABEL[layout]}：{LAYOUT_HINT[layout]}。缩小时节点只显示编号，放大后显示标题。
        </p>
      )}
      {view === 'relations' && <RelationsTable adrs={netAll} hidden={hidden} />}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Legend (also the relation-class filter)

function WeightSample({ w, className }: { w: RelationWeight; className?: string }) {
  const s = WEIGHT_STROKE[w];
  return (
    <svg width="26" height="10" aria-hidden className={cn('shrink-0', className)}>
      <line x1="1" y1="5" x2="19" y2="5" stroke={w === 'changes' ? 'var(--ink-2)' : 'var(--ink-3)'} strokeWidth={s.w} strokeDasharray={s.dash} />
      <path d="M25,5L18,1.5L18,8.5Z" fill={w === 'changes' ? 'var(--ink-2)' : 'var(--ink-3)'} />
    </svg>
  );
}

function WeightLegend({ counts, hidden, onToggle }: { counts: Record<RelationWeight, number>; hidden: Set<string>; onToggle: (w: RelationWeight) => void }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5" role="group" aria-label="关系类别（图例，可切换显示）" data-testid="weight-legend">
      {WEIGHTS.map(w => {
        const on = !hidden.has(w);
        return (
          <button
            key={w}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(w)}
            title={WEIGHT_LABEL[w].hint}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-[12.5px] transition-colors max-md:h-10',
              on ? 'border-line bg-surface text-ink-1 hover:border-line-strong' : 'border-dashed border-line text-ink-3 line-through decoration-line-strong',
            )}
          >
            <WeightSample w={w} className={cn(!on && 'opacity-40')} />
            <span>{WEIGHT_LABEL[w].label}</span>
            <span className="tabular text-xs text-ink-3">{counts[w]}</span>
            <span className="hidden text-[11px] text-ink-3 2xl:inline">（{WEIGHT_LABEL[w].hint}）</span>
          </button>
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Detail (panel / sheet)

function RelGroup({ title, icon, rels, dir, visible, hidden }: { title: string; icon: ReactNode; rels: AdrRelation[]; dir: 'out' | 'in'; visible: Set<string>; hidden: Set<string> }) {
  const groups = useMemo(() => {
    const m = new Map<string, AdrRelation[]>();
    for (const r of rels) (m.get(r.type) ?? m.set(r.type, []).get(r.type)!).push(r);
    return [...m].sort((a, b) => (RELATION[a[0] as AdrRelation['type']]?.order ?? 99) - (RELATION[b[0] as AdrRelation['type']]?.order ?? 99));
  }, [rels]);
  if (!rels.length) return null;
  return (
    <section className="flex min-w-0 flex-col gap-1.5">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-ink-3">
        {icon}
        {title}
        <span className="tabular">{rels.length}</span>
      </h3>
      <ul className="flex min-w-0 flex-col gap-1.5">
        {groups.map(([type, rs]) => {
          const t = type as AdrRelation['type'];
          const label = dir === 'out' ? RELATION[t]?.label : RELATION[t]?.inLabel;
          const w = weightOf(t);
          return (
            <li key={type} className={cn('flex min-w-0 items-start gap-2 text-[13px]', hidden.has(w) && 'opacity-50')}>
              <span className="mt-0.5 flex w-[6.75rem] shrink-0 items-center gap-1 text-ink-2">
                <WeightSample w={w} className="w-5" />
                <span className="truncate">{label ?? type}</span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                {rs.map((r, i) => {
                  const other = dir === 'out' ? r.to : r.from;
                  return (
                    <span key={i} className="flex min-w-0 flex-wrap items-center gap-1">
                      <EntityChip id={other} size="sm" showTitle={false} className={cn(!visible.has(other) && 'opacity-60')} />
                      {r.part && <span className="min-w-0 text-xs text-ink-3">{r.part}</span>}
                    </span>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AdrDetail({ a, visible, hidden, focus, onFocus }: { a: Adr; visible: Set<string>; hidden: Set<string>; focus?: boolean; onFocus?: (v: boolean) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 pb-2 text-[13px]" data-testid="adr-detail">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="text-[15px] font-semibold leading-snug text-ink-1"><RichTitle text={a.title} /></div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
          <Badge size="sm" variant={a.status === 'accepted' ? 'outline' : 'dashed'}>{ADR_STATUS_LABEL[a.status]}</Badge>
          {a.day && <span className="tabular">{a.day}</span>}
          {a.projects.map(p => (
            <ProjectBadge key={p} project={p} size="sm" />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
          <span><span className="tabular font-semibold text-ink-1">{a.decisions.length}</span> 条决策</span>
          {a.pr && <span className="inline-flex items-center gap-1">由 <EntityChip id={a.pr} size="sm" showTitle={false} /> 加入</span>}
          {a.amendedBy.length > 0 && <span>后续修改 <span className="tabular font-semibold text-ink-1">{a.amendedBy.length}</span> 次</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Link to={entityHref(a.id)} className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'max-md:h-10')} data-testid="adr-open">
            打开 ADR <ArrowUpRight />
          </Link>
          <SourceLinks src={a.src} />
        </div>
        {onFocus && a.relations.length + a.inbound.length > 0 && (
          <Button variant={focus ? 'primary' : 'secondary'} size="sm" onClick={() => onFocus(!focus)} aria-pressed={!!focus} className="self-start max-md:h-10" data-testid="adr-focus">
            <Crosshair />
            {focus ? '显示全部 ADR' : '只看它的关系'}
          </Button>
        )}
      </div>
      <RelGroup title="它作用于" icon={<ArrowUpRight className="size-3.5" />} rels={a.relations} dir="out" visible={visible} hidden={hidden} />
      <RelGroup title="作用于它" icon={<ArrowDownLeft className="size-3.5" />} rels={a.inbound} dir="in" visible={visible} hidden={hidden} />
      {a.relations.length + a.inbound.length === 0 && <p className="text-xs text-ink-3">这份 ADR 没有记下与其他 ADR 的关系。</p>}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// List

function AdrList({
  rows, sort, onSort, onReset, onGraph,
}: { rows: AdrRow[]; sort: SortState<AdrSortKey>; onSort: (s: SortState<AdrSortKey>) => void; onReset: () => void; onGraph: (id: string) => void }) {
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const items = useMemo<ListItem<AdrRow>[]>(() => rows.map(r => ({ type: 'row', key: r.id, row: r })), [rows]);
  const columns = useMemo<Column<AdrRow>[]>(
    () => [
      {
        id: 'number', header: '编号', width: '96px', min: 96, sortKey: 'number', sortDescFirst: true, sticky: true,
        cell: r => (
          <EntityLink id={r.id} className="font-mono text-[12px] font-medium text-ink-1 no-underline hover:underline">
            <span data-row-link>{r.a.status === 'redirect' ? `${String(r.a.number).padStart(4, '0')}*` : r.id}</span>
          </EntityLink>
        ),
      },
      {
        id: 'title', header: '标题', width: 'minmax(240px,1fr)', min: 240,
        cell: r => (
          <span className={cn('min-w-0 truncate', r.a.status === 'redirect' ? 'text-ink-3' : 'text-ink-1')} title={plainTitle(r.a.title)}>
            <RichTitle text={r.a.title} />
          </span>
        ),
      },
      { id: 'day', header: '日期', width: '64px', min: 64, sortKey: 'day', sortDescFirst: true, cell: r => <ShortDay day={r.a.day} className="text-xs" /> },
      {
        id: 'status', header: '状态', width: '96px', min: 96,
        cell: r => <Badge size="sm" variant={r.a.status === 'accepted' ? 'outline' : 'dashed'}>{ADR_STATUS_LABEL[r.a.status]}</Badge>,
      },
      {
        id: 'projects', header: '项目', width: '200px', min: 180,
        cell: r => (
          <span className="flex min-w-0 items-center gap-1 overflow-hidden">
            {r.a.projects.slice(0, 2).map(p => (
              <ProjectBadge key={p} project={p} size="sm" className="shrink-0" />
            ))}
            {r.a.projects.length > 2 && <span className="tabular shrink-0 text-[11px] text-ink-3" title={r.a.projects.slice(2).join('、')}>+{r.a.projects.length - 2}</span>}
          </span>
        ),
      },
      { id: 'decisions', header: '决策', width: '56px', min: 56, align: 'right', sortKey: 'decisions', sortDescFirst: true, cell: r => <Count n={r.a.decisions.length} /> },
      {
        id: 'relations', header: '关系', title: '指向其他 ADR / 被指向', width: '84px', min: 84, align: 'right', sortKey: 'relations', sortDescFirst: true,
        cell: r => (
          <button
            type="button"
            onClick={() => onGraph(r.id)}
            disabled={r.a.status === 'redirect'}
            className="tabular inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs text-ink-2 hover:bg-wash hover:text-ink-1 disabled:pointer-events-none"
            title={`指向 ${r.out} · 被指向 ${r.in}；在关系网络中查看`}
            aria-label={`${r.id} 在关系网络中查看：指向 ${r.out}，被指向 ${r.in}`}
          >
            <ArrowUpRight className="size-3 text-ink-3" />
            {r.out}
            <ArrowDownLeft className="ml-0.5 size-3 text-ink-3" />
            {r.in}
          </button>
        ),
      },
      {
        id: 'pr', header: 'PR', title: '加入它的 PR', width: '64px', min: 64,
        cell: r => (r.a.pr ? <EntityLink id={r.a.pr} className="tabular text-xs text-ink-2 no-underline hover:underline">#{r.a.pr.split('#')[1]}</EntityLink> : <span className="text-ink-3">—</span>),
      },
      { id: 'amended', header: '修订', title: '后续修改它的 PR 数', width: '52px', min: 52, align: 'right', sortKey: 'amended', sortDescFirst: true, cell: r => <Count n={r.a.amendedBy.length} /> },
    ],
    [onGraph],
  );
  const empty = (
    <EmptyState icon={Scale} title="没有符合条件的 ADR" action={<Button variant="secondary" onClick={onReset}>清除筛选</Button>}>
      放宽项目或状态，或换一个关键词。
    </EmptyState>
  );
  if (desktop) {
    return (
      <VirtualTable
        ariaLabel="ADR 列表"
        testId="adr-table"
        columns={columns}
        items={items}
        sort={sort}
        onSort={c => onSort(cycleSort(sort, c.sortKey as AdrSortKey, DEFAULT_SORT, c.sortDescFirst))}
        rowHref={r => entityHref(r.id)}
        empty={empty}
      />
    );
  }
  return (
    <VirtualList
      testId="adr-cards"
      ariaLabel="ADR 列表"
      items={items}
      gap={8}
      estimate={() => 118}
      empty={empty}
      renderRow={r => (
        <div
          className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 active:bg-wash"
          onClick={e => (e.target as HTMLElement).closest('a,button') || navigate(entityHref(r.id))}
          data-testid="adr-card"
        >
          <div className="flex min-w-0 items-center gap-2">
            <EntityLink id={r.id} preview={false} className="font-mono text-[12.5px] font-semibold text-ink-1 no-underline">
              <span data-row-link>{r.a.status === 'redirect' ? `${String(r.a.number).padStart(4, '0')}*` : r.id}</span>
            </EntityLink>
            {r.a.status !== 'accepted' && <Badge size="sm" variant="dashed">{ADR_STATUS_LABEL[r.a.status]}</Badge>}
            <ShortDay day={r.a.day} className="ml-auto text-xs" />
          </div>
          <div className="line-clamp-2 text-[14px] font-medium leading-snug text-ink-1"><RichTitle text={r.a.title} /></div>
          <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-2">
            {r.a.projects.map(p => (
              <ProjectBadge key={p} project={p} size="sm" />
            ))}
            <span className="ml-auto inline-flex items-center gap-2">
              <span>{r.a.decisions.length} 条决策</span>
              {r.a.status !== 'redirect' && (
                <button type="button" onClick={() => onGraph(r.id)} className="inline-flex h-10 items-center gap-1 rounded-md px-2 hover:bg-wash" aria-label={`${r.id} 在关系网络中查看`}>
                  <Network className="size-3.5 text-ink-3" />
                  {r.out}/{r.in}
                </button>
              )}
            </span>
          </div>
        </div>
      )}
    />
  );
}

// ------------------------------------------------------------------------------------------------
// Relations table (table view of the network)

interface RelRow {
  key: string;
  r: AdrRelation;
}

function RelationsTable({ adrs, hidden }: { adrs: Adr[]; hidden: Set<string> }) {
  const desktop = useIsDesktop();
  const rows = useMemo<RelRow[]>(() => {
    const ids = new Set(adrs.map(a => a.id));
    const out: RelRow[] = [];
    for (const a of adrs)
      a.relations.forEach((r, i) => {
        if (ids.has(r.to) && !hidden.has(weightOf(r.type))) out.push({ key: `${a.id}>${r.to}#${i}`, r });
      });
    return out.sort((x, y) => Number(y.r.from.slice(4)) - Number(x.r.from.slice(4)) || Number(y.r.to.slice(4)) - Number(x.r.to.slice(4)));
  }, [adrs, hidden]);
  const items = useMemo<ListItem<RelRow>[]>(() => rows.map(x => ({ type: 'row', key: x.key, row: x })), [rows]);
  const columns = useMemo<Column<RelRow>[]>(
    () => [
      { id: 'from', header: 'ADR', width: '104px', min: 104, cell: x => <EntityChip id={x.r.from} size="sm" showTitle={false} /> },
      {
        id: 'type', header: '关系', width: '120px', min: 110,
        cell: x => (
          <span className="flex items-center gap-1.5 text-[12.5px] text-ink-1">
            <WeightSample w={weightOf(x.r.type)} className="w-5" />
            {RELATION[x.r.type]?.label ?? x.r.type}
          </span>
        ),
      },
      { id: 'to', header: '对象', width: '104px', min: 104, cell: x => <EntityChip id={x.r.to} size="sm" showTitle={false} /> },
      { id: 'part', header: '部分', width: '160px', min: 120, cell: x => <span className="truncate text-xs text-ink-2" title={x.r.part}>{x.r.part ?? '—'}</span> },
      {
        id: 'text', header: '原文', width: 'minmax(240px,1fr)', min: 240,
        cell: x => <span className="line-clamp-2 text-[12px] leading-snug text-ink-2" title={mdToPlain(x.r.text)}>{mdToPlain(x.r.text, 220) || '—'}</span>,
      },
      { id: 'source', header: '出处', width: '112px', min: 100, cell: x => <span className="truncate text-xs text-ink-3">{x.r.source ? RELATION_SOURCE_LABEL[x.r.source] ?? x.r.source : '—'}</span> },
    ],
    [],
  );
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="relations-view">
      <div className="text-xs text-ink-3" data-testid="relations-count">
        {rows.length} 条关系（{verbsOf([...new Set(rows.map(x => x.r.type))].sort((a, b) => (RELATION[a]?.order ?? 99) - (RELATION[b]?.order ?? 99)))}）
      </div>
      {desktop ? (
        <VirtualTable ariaLabel="ADR 关系表" testId="relations-table" columns={columns} items={items} rowHeight={52} />
      ) : (
        <VirtualList
          testId="relations-list"
          ariaLabel="ADR 关系表"
          items={items}
          gap={8}
          estimate={() => 104}
          renderRow={x => (
            <div className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface p-3">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[13px]">
                <EntityChip id={x.r.from} size="sm" showTitle={false} />
                <WeightSample w={weightOf(x.r.type)} className="w-5" />
                <span className="font-medium text-ink-1">{RELATION[x.r.type]?.label ?? x.r.type}</span>
                <EntityChip id={x.r.to} size="sm" showTitle={false} />
              </div>
              {x.r.part && <div className="text-xs text-ink-2">{x.r.part}</div>}
              {x.r.text && <div className="line-clamp-3 text-xs leading-relaxed text-ink-3">{mdToPlain(x.r.text, 240)}</div>}
            </div>
          )}
        />
      )}
    </div>
  );
}
