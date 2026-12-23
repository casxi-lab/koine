// /docs: the casxi-build documents. 目录 is the file tree (directories with file counts, total size
// and last change; files with their kind, size, last change and the PR behind it); 历史记录 lists the
// history records grouped by project and month. Both open the in-site document view; every row
// also links to the file on GitHub. Tab, filters and folded directories are URL state.

import { BookOpenText, ChevronRight, ExternalLink, FileText, Folder, FolderOpen, History, ListFilter, Scale } from 'lucide-react';
import { useCallback, useMemo, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import type { DocKind, RecordKind } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader } from '@/components/Layout';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { dayOfTime } from '@/data/asof';
import { cn } from '@/lib/cn';
import { formatBytes, formatTime, plainTitle } from '@/lib/format';
import { pathUrl } from '@/lib/github';
import { DOC_KIND_LABEL, RECORD_KIND_LABEL } from '@/lib/labels';
import { useIsDesktop } from '@/lib/media';
import { fmtInt } from '@/views/timeline/dates';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { AsOfNote } from '@/views/asof-ui';
import { projectOptions, ShortDay } from '../bits';
import { FilterBar, SearchField, type Facet, type FacetOption } from '../filters';
import { useListParam, useResetParams, useStringParam, useUrlUpdate } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import {
  allDirs, buildRecordRows, buildTree, DOC_KIND_ORDER, flattenTree, HISTORY_DIR, isHistoryRecord, recordGroups, recordProject,
  type DirItem, type FileItem, type RecordRow, type TreeItem,
} from './model';

type Tab = 'tree' | 'records';
const FILTER_KEYS = ['q', 'k', 'p', 'rk'] as const;

const monthLabel = (m: string) => (m ? `${m.slice(0, 4)} 年 ${Number(m.slice(5, 7))} 月` : '日期未知');
const prShort = (id?: string) => (id ? `#${id.split('#')[1]}` : undefined);

export default function DocsView() {
  const atlas = useAtlas();
  const [tab, setTab] = useStringParam<Tab>('tab', 'tree', ['tree', 'records']);
  const tree = useMemo(() => buildTree(atlas), [atlas]);
  const records = useMemo(() => buildRecordRows(atlas), [atlas]);
  const docCount = useMemo(() => [...atlas.docs.values()].filter(d => !isHistoryRecord(d)).length, [atlas]);
  const adrFiles = useMemo(() => [...atlas.docs.values()].filter(d => d.docKind === 'adr').length, [atlas]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="文档"
        description="casxi-build 中的全部 Markdown 文件：计划、状态页、ADR、提案、调研、治理与模板，以及 progress/history 下的历史记录。点开即在站内阅读，每行也可在 GitHub 打开。"
        eyebrow={
          <span className="tabular" data-testid="doc-count">
            {fmtInt(docCount)} 份文档（其中 ADR {adrFiles} 份）· {fmtInt(records.length)} 份历史记录 · {formatBytes(tree.bytes)}
          </span>
        }
        className="pb-1"
      />
      <AsOfNote>文档目录与历史记录按最新数据显示，不随日期回溯。</AsOfNote>
      <SegmentedControl
        aria-label="视图"
        value={tab}
        onChange={setTab}
        className="self-start"
        options={[
          { value: 'tree', label: <><Folder />目录 <span className="tabular text-ink-3">{docCount}</span></> },
          { value: 'records', label: <><History />历史记录 <span className="tabular text-ink-3">{records.length}</span></> },
        ]}
      />
      {tab === 'tree' ? <TreeTab tree={tree} onRecords={() => setTab('records')} /> : <RecordsTab rows={records} />}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Tree

function TreeTab({ tree, onRecords }: { tree: ReturnType<typeof buildTree>; onRecords: () => void }) {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [kinds, setKinds] = useListParam('k');
  const [foldRaw, setFold] = useListParam('fold');
  const reset = useResetParams(FILTER_KEYS);
  const folded = useMemo(() => new Set(foldRaw), [foldRaw]);
  const head = atlas.repos.get('casxi-build')?.head;

  const needle = q.trim().toLowerCase();
  const kindSet = useMemo(() => new Set(kinds), [kinds]);
  const match = useMemo(() => {
    if (!needle && !kindSet.size) return undefined;
    return (f: FileItem) => (!kindSet.size || kindSet.has(f.doc.docKind)) && (!needle || needle.split(/\s+/).every(n => f.hay.includes(n)));
  }, [needle, kindSet]);
  const { items: tItems, files } = useMemo(() => flattenTree(tree, folded, match), [tree, folded, match]);

  const facets: Facet[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of atlas.docs.values()) {
      if (isHistoryRecord(d)) continue;
      if (needle && !`${d.path} ${d.title}`.toLowerCase().includes(needle)) continue;
      counts.set(d.docKind, (counts.get(d.docKind) ?? 0) + 1);
    }
    return [
      {
        key: 'k', label: '类型', value: kinds, onChange: setKinds,
        options: DOC_KIND_ORDER.filter(k => k !== 'record' && [...atlas.docs.values()].some(d => d.docKind === k)).map(k => ({
          value: k, text: DOC_KIND_LABEL[k], label: DOC_KIND_LABEL[k], count: counts.get(k) ?? 0,
        })),
      },
    ];
  }, [atlas, needle, kinds, setKinds]);

  const toggle = useCallback(
    (d: DirItem) => {
      if (d.records !== undefined) return onRecords();
      setFold(folded.has(d.path) ? foldRaw.filter(p => p !== d.path) : [...foldRaw, d.path]);
    },
    [folded, foldRaw, setFold, onRecords],
  );
  const dirs = useMemo(() => allDirs(tree).filter(p => p !== HISTORY_DIR), [tree]);
  const allFolded = dirs.every(d => folded.has(d));

  const items = useMemo<ListItem<TreeItem>[]>(() => tItems.map(it => ({ type: 'row', key: it.key, row: it })), [tItems]);
  const columns = useTreeColumns(folded, toggle, head);
  const open = (it: TreeItem, e?: MouseEvent) => {
    if (it.type === 'dir') return toggle(it);
    const href = entityHref(it.id);
    if (e && (e.metaKey || e.ctrlKey)) window.open(href, '_blank', 'noopener');
    else navigate(href);
  };

  const empty = (
    <EmptyState icon={FileText} title="没有符合条件的文档" action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}>
      换一个关键词，或放宽类型条件。历史记录在“历史记录”页签中。
    </EmptyState>
  );

  return (
    <>
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="筛选标题或路径" testId="doc-search" />}
        facets={facets}
        onReset={reset}
        resultCount={files}
        extra={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update(p => (allFolded ? p.delete('fold') : p.set('fold', dirs.join(','))))}
            disabled={!!match}
          >
            {allFolded ? '全部展开' : '全部折叠'}
          </Button>
        }
      />
      <div className="-mt-1 text-xs text-ink-3" aria-live="polite">
        {match ? `匹配 ${files} 份文档` : `${dirs.length} 个目录`}
      </div>
      {desktop ? (
        <VirtualTable
          ariaLabel="文档目录"
          testId="doc-tree"
          columns={columns}
          items={items}
          rowHeight={40}
          onRowClick={it => open(it)}
          rowClassName={it => (it.type === 'dir' ? 'bg-wash/50 font-medium' : undefined)}
          empty={empty}
        />
      ) : (
        <VirtualList
          testId="doc-tree"
          ariaLabel="文档目录"
          items={items}
          estimate={it => (it.type === 'row' && it.row.type === 'dir' ? 48 : 68)}
          renderRow={it => <TreeRowPhone it={it} folded={folded} onOpen={() => open(it)} />}
          empty={empty}
          className="overflow-hidden rounded-xl border border-line bg-surface"
        />
      )}
    </>
  );
}

function Indent({ depth }: { depth: number }) {
  return <span aria-hidden className="shrink-0" style={{ width: depth * 18 }} />;
}

function DirLabel({ d, folded, onToggle }: { d: DirItem; folded: boolean; onToggle: () => void }) {
  const history = d.records !== undefined;
  const Icon = history ? History : folded ? Folder : FolderOpen;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Indent depth={d.depth} />
      <button
        type="button"
        data-row-link
        onClick={e => (e.stopPropagation(), onToggle())}
        aria-expanded={history ? undefined : !folded}
        aria-label={history ? `打开历史记录（${d.records} 份）` : `${folded ? '展开' : '折叠'} ${d.path}`}
        className="-ml-1 inline-flex size-7 shrink-0 items-center justify-center rounded hover:bg-wash max-md:size-10"
      >
        <ChevronRight className={cn('size-4 text-ink-3 transition-transform duration-150', !history && !folded && 'rotate-90')} />
      </button>
      <Icon className="size-4 shrink-0 text-ink-3" />
      <span className="truncate font-mono text-[12.5px] text-ink-1">{d.name}/</span>
      <span className="tabular shrink-0 text-xs font-normal text-ink-3">{history ? `${fmtInt(d.records!)} 份历史记录 →` : `${d.files} 个文件`}</span>
    </span>
  );
}

function FileLabel({ f }: { f: FileItem }) {
  const isAdr = f.entity.kind === 'adr';
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Indent depth={f.depth} />
      <span aria-hidden className="w-6 shrink-0" />
      {isAdr ? <Scale className="size-4 shrink-0 text-ink-3" /> : <FileText className="size-4 shrink-0 text-ink-3" />}
      <EntityLink id={f.id} className="min-w-0 truncate text-ink-1 no-underline hover:underline">
        <span data-row-link>{isAdr ? `${f.entity.id}：${f.entity.title}` : f.doc.title}</span>
      </EntityLink>
      <span className="min-w-0 shrink-[2] truncate font-mono text-[11px] text-ink-3" title={f.doc.path}>
        {f.name}
      </span>
    </span>
  );
}

function KindBadge({ kind, proposalId }: { kind: DocKind; proposalId?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1">
      <Badge size="sm" variant={kind === 'stage-plan' || kind === 'status' || kind === 'adr' ? 'solid' : 'outline'}>
        {DOC_KIND_LABEL[kind]}
      </Badge>
      {proposalId && <span className="truncate font-mono text-[10.5px] text-ink-3">{proposalId}</span>}
    </span>
  );
}

function GhLink({ path, dir, sha }: { path: string; dir?: boolean; sha?: string }) {
  const atlas = useAtlas();
  return (
    <Tooltip content="在 GitHub 打开">
      <a
        href={pathUrl('casxi-build', sha, path, atlas.repos, dir)}
        target="_blank"
        rel="noreferrer"
        onClick={e => e.stopPropagation()}
        className="inline-flex size-7 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-10"
        aria-label={`在 GitHub 打开 ${path}`}
      >
        <ExternalLink className="size-3.5" />
      </a>
    </Tooltip>
  );
}

function LastChange({ last }: { last?: { t: string; pr?: string } }) {
  if (!last) return <span className="text-ink-3">—</span>;
  return (
    <span title={formatTime(last.t)}>
      <ShortDay day={dayOfTime(last.t)} className="text-xs" relative />
    </span>
  );
}

function useTreeColumns(folded: Set<string>, toggle: (d: DirItem) => void, head?: string): Column<TreeItem>[] {
  return useMemo<Column<TreeItem>[]>(
    () => [
      {
        id: 'name', header: '名称', width: 'minmax(320px,1fr)', min: 320,
        cell: it => (it.type === 'dir' ? <DirLabel d={it} folded={folded.has(it.path)} onToggle={() => toggle(it)} /> : <FileLabel f={it} />),
      },
      {
        id: 'kind', header: '类型', width: '150px', min: 130,
        cell: it => (it.type === 'file' ? <KindBadge kind={it.doc.docKind} proposalId={it.doc.proposal?.id} /> : null),
      },
      {
        id: 'size', header: '大小', width: '80px', min: 80, align: 'right',
        cell: it => <span className={cn('tabular text-xs', it.type === 'dir' ? 'text-ink-3' : 'text-ink-2')}>{formatBytes(it.type === 'dir' ? it.bytes : it.doc.bytes ?? 0)}</span>,
      },
      { id: 'last', header: '最近修改', width: '84px', min: 84, cell: it => <LastChange last={it.type === 'dir' ? it.last : it.doc.lastChanged} /> },
      {
        id: 'pr', header: 'PR', title: '最近修改它的 PR', width: '72px', min: 72,
        cell: it => {
          const pr = it.type === 'dir' ? it.last?.pr : it.doc.lastChanged?.pr;
          return pr ? (
            <EntityLink id={pr} className="tabular text-xs text-ink-2 no-underline hover:underline">
              {prShort(pr)}
            </EntityLink>
          ) : (
            <span className="text-ink-3">—</span>
          );
        },
      },
      { id: 'gh', header: '', title: 'GitHub', width: '44px', min: 44, align: 'center', cell: it => <GhLink path={it.type === 'dir' ? it.path : it.doc.path} dir={it.type === 'dir'} sha={head} /> },
    ],
    [folded, toggle, head],
  );
}

function TreeRowPhone({ it, folded, onOpen }: { it: TreeItem; folded: Set<string>; onOpen: () => void }) {
  if (it.type === 'dir') {
    return (
      <div
        className="flex min-h-12 min-w-0 cursor-pointer items-center gap-2 border-b border-line bg-wash/60 px-3 pr-2 text-[13px] font-medium"
        onClick={e => (e.target as HTMLElement).closest('a,button') || onOpen()}
      >
        <DirLabel d={{ ...it, depth: Math.min(it.depth, 3) }} folded={folded.has(it.path)} onToggle={onOpen} />
      </div>
    );
  }
  const f = it;
  const isAdr = f.entity.kind === 'adr';
  return (
    <div
      className="flex min-w-0 cursor-pointer items-start gap-2 border-b border-line px-3 py-2.5 active:bg-wash"
      style={{ paddingLeft: 12 + Math.min(f.depth, 3) * 12 + 20 }}
      onClick={e => (e.target as HTMLElement).closest('a,button') || onOpen()}
      data-testid="doc-row"
    >
      {isAdr ? <Scale className="mt-0.5 size-4 shrink-0 text-ink-3" /> : <FileText className="mt-0.5 size-4 shrink-0 text-ink-3" />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <EntityLink id={f.id} className="line-clamp-2 text-[13.5px] leading-snug text-ink-1 no-underline" preview={false}>
          <span data-row-link>{isAdr ? `${f.entity.id}：${f.entity.title}` : f.doc.title}</span>
        </EntityLink>
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-3">
          <KindBadge kind={f.doc.docKind} proposalId={f.doc.proposal?.id} />
          <span className="tabular">{formatBytes(f.doc.bytes ?? 0)}</span>
          <LastChange last={f.doc.lastChanged} />
          <span className="min-w-0 truncate font-mono text-[11px]">{f.name}</span>
        </span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// History records

// A single record (ADR-0083) is its task's batch 1 and its close: after close (koine/0.3/A05/T07 D5, 0.3's DD-421).
const RECORD_KIND_ORDER: RecordKind[] = [
  'start', 'step', 'batch', 'close', 'single', 'integration', 'stop', 'decision', 'plan-change', 'instantiation', 'founding', 'checkpoint',
  'owner-pause', 'directive', 'reply', 'review', 'sample', 'maintenance', 'ledger', 'evidence',
];

/**
 * The options of the records list's 记录类型 filter: the kinds of `rows` in RECORD_KIND_ORDER, each labelled by
 * RECORD_KIND_LABEL with its count in `counts` (the rows that pass the other filters).
 */
export function recordKindOptions(rows: readonly RecordRow[], counts: ReadonlyMap<string, number>): FacetOption[] {
  return RECORD_KIND_ORDER.filter(k => rows.some(x => x.r.recordKind === k)).map(k => ({ value: k, text: RECORD_KIND_LABEL[k], label: RECORD_KIND_LABEL[k], count: counts.get(k) ?? 0 }));
}

function RecordsTab({ rows }: { rows: RecordRow[] }) {
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [projects, setProjects] = useListParam('p');
  const [kinds, setKinds] = useListParam('rk');
  const [foldRaw, setFold] = useListParam('rfold');
  const reset = useResetParams(FILTER_KEYS);
  const needle = q.trim().toLowerCase();

  const preds = useMemo(() => {
    const p = new Set(projects), k = new Set(kinds);
    return {
      q: (x: RecordRow) => !needle || needle.split(/\s+/).every(n => x.hay.includes(n)),
      p: (x: RecordRow) => !p.size || p.has(recordProject(x.r)),
      rk: (x: RecordRow) => !k.size || k.has(x.r.recordKind),
    };
  }, [needle, projects, kinds]);
  type K = keyof typeof preds;
  const passes = (x: RecordRow, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](x));
  const filtered = useMemo(() => rows.filter(x => passes(x)), [rows, preds]);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (x: RecordRow) => string) => {
      const m = new Map<string, number>();
      for (const x of rows) if (passes(x, except)) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
      return m;
    };
    const pc = count('p', x => recordProject(x.r));
    const kc = count('rk', x => x.r.recordKind);
    return [
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(rows.map(x => recordProject(x.r)), pc) },
      {
        key: 'rk', label: '记录类型', value: kinds, onChange: setKinds,
        options: recordKindOptions(rows, kc),
      },
    ];
  }, [rows, preds, projects, kinds, setProjects, setKinds]);

  const folded = useMemo(() => new Set(foldRaw), [foldRaw]);
  const groups = useMemo(() => recordGroups(filtered), [filtered]);
  const items = useMemo<ListItem<RecordRow>[]>(() => {
    const out: ListItem<RecordRow>[] = [];
    for (const [k, list] of groups) {
      const [p, m] = k.split('|');
      const isFolded = folded.has(k);
      const kindsIn = new Map<string, number>();
      for (const x of list) kindsIn.set(x.r.recordKind, (kindsIn.get(x.r.recordKind) ?? 0) + 1);
      out.push({
        type: 'group',
        key: `g:${k}`,
        header: (
          <>
            <ProjectBadge project={p} size="sm" />
            <span className="tabular">{monthLabel(m)}</span>
          </>
        ),
        count: list.length,
        aside: (
          <span className="hidden min-w-0 truncate text-xs font-normal text-ink-3 sm:inline">
            {[...kindsIn]
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(([kk, n]) => `${RECORD_KIND_LABEL[kk as RecordKind] ?? kk} ${n}`)
              .join(' · ')}
          </span>
        ),
        collapsed: isFolded,
        onToggle: () => setFold(isFolded ? foldRaw.filter(x => x !== k) : [...foldRaw, k]),
      });
      if (!isFolded) for (const x of list) out.push({ type: 'row', key: x.id, row: x });
    }
    return out;
  }, [groups, folded, foldRaw, setFold]);

  const columns = useRecordColumns();
  const empty = (
    <EmptyState icon={History} title="没有符合条件的历史记录" action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}>
      换一个关键词，或放宽项目与记录类型。
    </EmptyState>
  );

  return (
    <>
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="筛选标题、路径、任务" testId="record-search" />}
        facets={facets}
        onReset={reset}
        resultCount={filtered.length}
        extra={
          <span className="inline-flex items-center gap-1 text-xs text-ink-3">
            <ListFilter className="size-3.5" />
            按项目与月份分组，新的在前
          </span>
        }
      />
      <div className="-mt-1 text-xs text-ink-3" aria-live="polite" data-testid="record-count">
        显示 {filtered.length} / {rows.length} 份历史记录
      </div>
      {desktop ? (
        <VirtualTable
          ariaLabel="历史记录"
          testId="record-table"
          columns={columns}
          items={items}
          rowHref={x => entityHref(x.id)}
          empty={empty}
        />
      ) : (
        <VirtualList
          testId="record-list"
          ariaLabel="历史记录"
          items={items}
          estimate={it => (it.type === 'group' ? 48 : 84)}
          renderRow={x => <RecordRowPhone x={x} onOpen={() => navigate(entityHref(x.id))} />}
          empty={empty}
        />
      )}
    </>
  );
}

function RecordKindBadge({ kind }: { kind: RecordKind }) {
  const strong = kind === 'start' || kind === 'close' || kind === 'batch' || kind === 'plan-change' || kind === 'decision';
  return (
    <Badge size="sm" variant={strong ? 'solid' : 'outline'} className="shrink-0">
      {RECORD_KIND_LABEL[kind] ?? kind}
    </Badge>
  );
}

function useRecordColumns(): Column<RecordRow>[] {
  return useMemo<Column<RecordRow>[]>(
    () => [
      { id: 'day', header: '日期', width: '72px', min: 72, cell: x => <ShortDay day={x.day} className="text-xs" /> },
      { id: 'kind', header: '类型', width: '92px', min: 92, cell: x => <RecordKindBadge kind={x.r.recordKind} /> },
      {
        id: 'title', header: '标题', width: 'minmax(260px,1fr)', min: 260,
        cell: x => (
          <EntityLink id={x.id} className="min-w-0 truncate text-ink-1 no-underline hover:underline">
            <span data-row-link title={plainTitle(x.r.title)}>{x.title}</span>
          </EntityLink>
        ),
      },
      {
        id: 'task', header: '任务', width: '196px', min: 170,
        cell: x => (x.r.task ? <StateChip id={x.r.task} size="sm" statusIcon showTitle={false} /> : <span className="text-ink-3">—</span>),
      },
      {
        id: 'batch', header: '批', title: '批次', width: '44px', min: 44, align: 'right',
        cell: x => (x.r.batch !== undefined ? <span className="tabular text-xs text-ink-2">{x.r.batch}</span> : <span className="text-ink-3">—</span>),
      },
      {
        id: 'pr', header: 'PR', title: '加入它的 PR', width: '76px', min: 76,
        cell: x => {
          const pr = x.r.addedBy ?? x.r.created?.pr;
          return pr ? <EntityLink id={pr} className="tabular text-xs text-ink-2 no-underline hover:underline">{prShort(pr)}</EntityLink> : <span className="text-ink-3">—</span>;
        },
      },
      {
        id: 'read', header: '', title: '站内阅读', width: '44px', min: 44, align: 'center',
        cell: x => (
          <Tooltip content="站内阅读">
            <EntityLink id={x.id} preview={false} className="inline-flex size-7 items-center justify-center rounded-md text-ink-3 no-underline hover:bg-wash hover:text-ink-1">
              <BookOpenText className="size-3.5" />
            </EntityLink>
          </Tooltip>
        ),
      },
      { id: 'gh', header: '', title: 'GitHub', width: '44px', min: 44, align: 'center', cell: x => <GhLink path={x.r.path ?? x.id} /> },
    ],
    [],
  );
}

function RecordRowPhone({ x, onOpen }: { x: RecordRow; onOpen: () => void }) {
  return (
    <div
      className="flex min-w-0 cursor-pointer flex-col gap-1.5 border-b border-line px-1 py-2.5 active:bg-wash"
      onClick={e => (e.target as HTMLElement).closest('a,button') || onOpen()}
      data-testid="record-row"
    >
      <div className="flex min-w-0 items-center gap-2">
        <RecordKindBadge kind={x.r.recordKind} />
        <ShortDay day={x.day} className="text-xs" />
        {x.r.batch !== undefined && <span className="text-xs text-ink-3">批 {x.r.batch}</span>}
        {x.r.task && <StateChip id={x.r.task} size="sm" statusIcon showTitle={false} className="ml-auto min-w-0" />}
      </div>
      <EntityLink id={x.id} preview={false} className="line-clamp-2 text-[13.5px] leading-snug text-ink-1 no-underline">
        <span data-row-link><RichTitle text={x.title} /></span>
      </EntityLink>
    </div>
  );
}
