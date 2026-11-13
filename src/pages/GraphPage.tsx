// /graph — 依赖图: interactive layered dependency graph of milestones and tasks for one or more
// versions (ELK in a Web Worker, React Flow canvas). Scope lives in the URL (src/views/graph/scope.ts).

import { useMemo, useRef, useState } from 'react';
import { FileText, Network, SlidersHorizontal, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { EntityLink } from '@/components/EntityLink';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Sheet, SHEET_SNAP } from '@/components/ui/sheet';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { AsOfNote } from '@/views/asof-ui';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { CHAIN_PREFIX, DetailPanel, useWidePanel } from '@/views/graph/DetailPanel';
import { GraphCanvas } from '@/views/graph/GraphCanvas';
import { GraphSkeleton } from '@/views/graph/GraphSkeleton';
import { GraphTable } from '@/views/graph/GraphTable';
import { useLayout, type Direction, type LayoutResult } from '@/views/graph/layout';
import { Legend, MiniLegend } from '@/views/graph/Legend';
import { buildGraph, SIZES, type GraphModel } from '@/views/graph/model';
import { NeighborhoodGraph } from '@/views/graph/NeighborhoodGraph';
import { useGraphScope, type GraphScope } from '@/views/graph/scope';
import { changedCount, DesktopToolbar, FocusBar, ScopeSheetBody, ViewToggle } from '@/views/graph/Toolbar';

/** The parts of the scope that change the graph (selection, view and overlays do not). */
function modelKey(s: GraphScope) {
  return JSON.stringify([s.versions, s.level, s.cross, s.done, s.reduce, s.kinds, s.group, s.collapsed, s.focus, s.up, s.down]);
}

/** "kyma 0.1" for kyma@0.1. */
const versionName = (id: string) => id.replace('@', ' ');

export default function GraphPage() {
  // Dev-only harness for the embeddable component (e2e/graph.spec.ts): /graph?preview=hood&id=…
  const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  if (import.meta.env.DEV && params.get('preview') === 'hood') {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <h1 className="text-xl font-semibold">NeighborhoodGraph</h1>
        <NeighborhoodGraph id={params.get('id') ?? 'krepi/0.1/F04/T08'} depth={Number(params.get('depth') ?? 1)} height={Number(params.get('h') ?? 360)} />
      </div>
    );
  }
  return <GraphView />;
}

function GraphView() {
  const atlas = useAtlasAt();
  const [scope, update] = useGraphScope();
  const desktop = useIsDesktop();
  const wide = useWidePanel();
  const dir: Direction = scope.dir === 'right' ? 'RIGHT' : scope.dir === 'down' ? 'DOWN' : desktop ? 'RIGHT' : 'DOWN';
  const key = modelKey(scope);
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const model = useMemo(() => buildGraph(atlas, scopeRef.current), [atlas, key]);
  const lay = useLayout(model.nodes.length ? model : undefined, dir, SIZES);

  // Hold the last complete frame (model + its layout) while a new layout runs.
  const shown = useRef<{ model: GraphModel; layout: LayoutResult } | null>(null);
  if (lay.layout && !lay.stale) shown.current = { model, layout: lay.layout };
  const frame = model.nodes.length ? shown.current : null;
  const stale = !!frame && frame.model !== model;

  const [reveal, setReveal] = useState<{ id: string; nonce: number }>();
  const [legendOpen, setLegendOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const select = (sel?: string) => update({ sel });
  const locate = (sel?: string) => {
    update({ sel });
    if (sel && model.byId.has(sel)) setReveal({ id: sel, nonce: Date.now() });
  };
  // Beside the side panel the focused node stays selected; in the bottom drawer (narrow screens)
  // the details close, so the focused graph is what the reader sees.
  const focus = (id: string) => update({ focus: id, sel: wide ? model.nodeOf(id) ?? id : undefined, view: 'graph' });
  const toggleCollapse = (ms: string) =>
    update({ collapsed: scope.collapsed.includes(ms) ? scope.collapsed.filter(x => x !== ms) : [...scope.collapsed, ms], sel: undefined });

  const st = model.stats;
  // As of a past day: tasks of the versions in scope that were not on a status page yet.
  const notYet = useMemo(() => {
    if (!atlas.asOf) return 0;
    const vs = new Set(st.versions.map(v => v.id));
    let n = 0;
    for (const id of atlas.absent) {
      const t = atlas.latest.getAs(id, 'task');
      if (t && vs.has(t.version)) n++;
    }
    return n;
  }, [atlas, st.versions]);
  const versionsLabel = st.versions.map(v => v.title).join('、');
  const chains = scope.chain ? model.chains : [];

  const summary = (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-2" data-testid="graph-summary">
      <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        {st.versions.map(v => (
          <span key={v.id} className="inline-flex items-center gap-1">
            <EntityLink id={v.id} className="font-medium no-underline hover:underline">{v.title}</EntityLink>
            {v.plan && (
              <Link
                to={entityHref(v.plan)}
                className="inline-flex size-6 items-center justify-center rounded text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-8"
                title={`${v.title} 阶段计划原文`}
                aria-label={`${v.title} 阶段计划原文`}
              >
                <FileText className="size-3.5" />
              </Link>
            )}
          </span>
        ))}
      </span>
      {scope.level === 'ms' && <span><b className="tabular font-semibold text-ink-1">{st.milestones}</b> 里程碑</span>}
      <span data-testid="graph-task-count">
        <b className="tabular font-semibold text-ink-1">{st.tasks}</b> 任务
        {st.cancelled > 0 && <span className="text-ink-3">（另 {st.cancelled} 个已取消）</span>}
      </span>
      {st.hiddenDone > 0 && <span className="text-ink-3 max-md:hidden">（隐藏已完成 {st.hiddenDone}）</span>}
      <span>
        <b className="tabular font-semibold text-ink-1">{scope.reduce ? st.dependsShown : st.dependsAll}</b>
        {scope.reduce && st.dependsAll !== st.dependsShown && <span className="tabular text-ink-3">/{st.dependsAll}</span>} 验收依赖
      </span>
      {chains.map(c => (
        <button
          key={c.version}
          type="button"
          onClick={() => select(CHAIN_PREFIX + c.version)}
          // 44 px touch target on coarse pointers (an invisible hit area; ux-mobile-9).
          className="relative inline-flex items-center gap-1 rounded-md border border-ink-1/50 px-1.5 leading-6 text-ink-1 hover:bg-wash max-md:leading-8 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-[6px] pointer-coarse:after:content-['']"
          data-testid="graph-chain-chip"
        >
          关键链 <b className="tabular font-semibold">{c.tasks.length}</b> 级
          {chains.length > 1 && <span className="text-ink-3">· {atlas.getAs(c.version, 'version')?.project}</span>}
        </button>
      ))}
      {scope.queue && st.active.length > 0 && (
        <span><b className="tabular font-semibold text-ink-1">{st.active.length}</b> 活动位</span>
      )}
      {scope.cross && st.external > 0 && (
        <span className="max-md:hidden"><b className="tabular font-semibold text-ink-1">{st.external}</b> 范围外任务</span>
      )}
      {st.archived.count > 0 && (
        <span
          className="text-ink-3 max-md:hidden"
          title="这些版本已冻结或归档，其任务编号不再推进；关系仍可在任务页的原文中查看。"
          data-testid="graph-archived"
        >
          未画出与 {st.archived.versions.map(versionName).join('、')} 的 {st.archived.count} 条关系（已归档）
        </span>
      )}
    </div>
  );

  const legend = <Legend model={frame?.model ?? model} scope={scope} />;

  let body;
  if (!st.versions.length) {
    body = (
      <EmptyState icon={Network} title="没有可画的版本" className="m-4">
        URL 中的版本不存在或尚未实例化。
        <div className="mt-3">
          <Button size="sm" onClick={() => update({ versions: ['krepi@0.1'], focus: undefined, sel: undefined })}>回到 krepi 0.1</Button>
        </div>
      </EmptyState>
    );
  } else if (!model.nodes.length) {
    body = (
      <EmptyState icon={Network} title="这个范围内没有可显示的节点" className="m-4">
        {atlas.asOf && notYet > 0
          ? `截至 ${atlas.asOf}，所选版本的任务尚未列入状态页。`
          : scope.done ? '所选版本中没有任务。' : '所选版本的任务都已完成或取消。'}
        {!scope.done && (
          <div className="mt-3">
            <Button size="sm" onClick={() => update({ done: true })}>显示已完成</Button>
          </div>
        )}
      </EmptyState>
    );
  } else if (scope.view === 'table') {
    body = (
      <GraphTable
        model={model}
        selected={scope.sel}
        onSelect={select}
        onShow={id => {
          update({ view: 'graph', sel: id });
          setReveal({ id, nonce: Date.now() });
        }}
      />
    );
  } else if (lay.error && !frame) {
    body = (
      <EmptyState icon={TriangleAlert} title="布局失败" className="m-4">
        <span className="break-all font-mono text-[12px]">{lay.error.message}</span>
      </EmptyState>
    );
  } else if (!frame) {
    body = <GraphSkeleton dir={dir} />;
  } else {
    body = (
      <GraphCanvas
        model={frame.model}
        layout={frame.layout}
        dir={dir}
        stale={stale}
        chain={scope.chain}
        queue={scope.queue}
        selected={scope.sel}
        onSelect={select}
        onFocus={focus}
        onToggleCollapse={toggleCollapse}
        minimap={wide}
        fitKey={`${key}|${dir}`}
        reveal={reveal}
        rightInset={wide && scope.sel ? 400 : 0}
        drawer={!wide && scope.sel ? SHEET_SNAP[0] : 0}
        ariaLabel={`依赖图：${versionsLabel}`}
        overlay={
          <>
            {desktop && legendOpen && (
              <div className="pointer-events-none absolute left-3 top-3 z-10 flex max-h-[calc(100%-4.5rem)] flex-col items-start">
                <div className="pointer-events-auto flex max-h-full w-64 flex-col overflow-hidden rounded-xl border border-line bg-surface/95 shadow-pop backdrop-blur-sm">
                  <div className="flex h-9 shrink-0 items-center justify-between px-3 text-[12px] font-medium text-ink-2">
                    图例
                    <button type="button" onClick={() => setLegendOpen(false)} className="text-[11px] font-normal text-ink-3 hover:text-ink-1">收起</button>
                  </div>
                  <div className="scrollbar-thin min-h-0 overflow-y-auto border-t border-line px-3 pb-3 pt-2.5">{legend}</div>
                </div>
              </div>
            )}
            {desktop && (
              <div className={cn('pointer-events-none absolute bottom-3 left-[3.75rem] z-10 flex', wide ? 'right-[13.5rem]' : 'right-3')}>
                <div className="pointer-events-auto min-w-0 max-w-full">
                  <MiniLegend model={frame.model} scope={scope} open={legendOpen} onToggle={() => setLegendOpen(o => !o)} />
                </div>
              </div>
            )}
            {(stale || lay.running) && (
              <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] text-ink-2 shadow-pop" role="status" data-testid="graph-layout-busy">
                正在布局…
              </div>
            )}
            {model.focusMissing && (
              <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[12px] text-ink-2 shadow-pop" role="status">
                {scope.focus && atlas.absent.has(scope.focus) ? `截至 ${atlas.asOf}，焦点尚未列入状态页。` : '焦点不在当前视图中（可能已完成且被隐藏）。'}
                {!scope.done && <Button size="sm" variant="secondary" onClick={() => update({ done: true })}>显示已完成</Button>}
              </div>
            )}
          </>
        }
      />
    );
  }

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-3',
        // Full-height canvas: viewport minus the top bar and the page padding (phones: and the bottom navigation).
        'max-md:-mb-6 h-[calc(100dvh-var(--nav-h)-var(--bottom-nav-h)-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.25rem)]',
        'md:-mb-9 md:h-[calc(100dvh-var(--nav-h)-env(safe-area-inset-top)-2.25rem)]',
      )}
      data-testid="graph-page"
    >
      <header className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 md:text-2xl">依赖图</h1>
            <p className="mt-1 hidden max-w-3xl text-[13px] leading-relaxed text-ink-2 md:block">
              里程碑与任务的验收依赖，从左（前提）到右（等待它的任务）；横向只表示依赖先后，不是排期。悬停看相邻节点，单击看详情，双击聚焦。
            </p>
          </div>
          {desktop && <ViewToggle scope={scope} update={update} />}
          {!desktop && (
            <Button variant="secondary" size="md" className="h-11 shrink-0 px-3" onClick={() => setSheetOpen(true)} data-testid="graph-scope-button">
              <SlidersHorizontal />
              范围
              {changedCount(scope) > 0 && <span className="tabular rounded bg-ink-1 px-1 text-[11px] leading-4 text-surface">{changedCount(scope)}</span>}
            </Button>
          )}
        </div>
        {summary}
        <AsOfNote testId="graph-asof">
          <span className="max-md:hidden">
            节点状态、进度与关键链按当日的状态史，依赖关系取最新数据；活动位无法回溯，不显示。
            {notYet > 0 && `当日尚未列入的 ${notYet} 个任务不显示。`}
          </span>
          <span className="md:hidden">
            状态与关键链按当日，依赖取最新；不显示活动位{notYet > 0 && `与当日未列入的 ${notYet} 个任务`}。
          </span>
        </AsOfNote>
      </header>
      {desktop ? <DesktopToolbar scope={scope} update={update} /> : null}
      <FocusBar scope={scope} update={update} />
      <div
        className={cn(
          'relative min-h-0 flex-1 overflow-hidden bg-surface',
          'max-md:-mx-4 max-md:border-y max-md:border-line md:rounded-xl md:border md:border-line',
        )}
      >
        {body}
        <DetailPanel
          model={frame?.model ?? model}
          scope={scope}
          selected={scope.sel}
          onClose={() => select(undefined)}
          onSelect={locate}
          onFocus={focus}
          onToggleCollapse={toggleCollapse}
          onShowTasks={ms => update({ level: 'task', focus: ms, up: 1, down: 1, sel: undefined })}
        />
      </div>
      {!desktop && (
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="范围与显示" mode="drawer">
          <ScopeSheetBody scope={scope} update={update} legend={legend} />
        </Sheet>
      )}
    </div>
  );
}
