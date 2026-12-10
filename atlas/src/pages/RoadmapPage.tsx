// /roadmap — 版本路线图: every version of every project, ranked by dependency (not schedule), with
// pairings and cross-project prerequisites, checkpoint segments, frozen predecessors and R-stage
// tracks. Canvas (desktop default) or rank list (phone default); all view state is in the URL.
// The change layer badges versions and checkpoints with what changed in a period (default the
// last 7 days; the timeline's period parameters) and can show only the changed ones.
// Target-scope prerequisites between future versions are drawn as 示意 (目标全集前提, legend toggle;
// they rank only with ?scoperank=1). On phones the canvas summary is a snap-point drawer that opens
// low without an overlay, so the selected card stays in view above it.

import { Info, List, Network, Search, Settings2, Spline, TriangleAlert, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ACTIVE_PROJECTS, isFrozen, projectState, PROJECTS } from '@shared/config';
import { PageHeader } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Sheet, SHEET_SNAP } from '@/components/ui/sheet';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { useIsDesktop, useMediaQuery } from '@/lib/media';
import { useStateView } from '@/views/roadmap/asOf';
import { cardSearchText } from '@/views/roadmap/bits';
import { ChangeControl } from '@/views/roadmap/changeUi';
import { RoadmapContext, type RoadmapContextValue } from '@/views/roadmap/context';
import { DroppedNotice, EdgeList } from '@/views/roadmap/EdgeList';
import { layoutRoadmap } from '@/views/roadmap/geometry';
import { buildRoadmap, type EdgeGroup, type RoadmapModel } from '@/views/roadmap/model';
import { useChangeLayer } from '@/views/roadmap/period';
import { Legend, RoadmapCanvas } from '@/views/roadmap/RoadmapCanvas';
import { RoadmapList } from '@/views/roadmap/RoadmapList';
import { computeFocus, groupsParam, searchCards, useFocusStore, useRoadmapParams, type RoadmapParams } from '@/views/roadmap/state';
import { SelectionSummary, summaryTitle } from '@/views/roadmap/Summary';
import { AsOfNote } from '@/views/asof-ui';

const PANEL_W = 400;

export default function RoadmapPage() {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  // The inline side panel needs room beside the canvas; narrower screens use the sheet.
  const wide = useMediaQuery('(min-width: 1180px)');
  const [params, update] = useRoadmapParams();
  const view = useStateView();
  const { future, frozen, repos, segments, scopeRank } = params.options;
  const model = useMemo(
    () => buildRoadmap(atlas, { future, frozen, repos, segments, scopeRank }),
    [atlas, future, frozen, repos, segments, scopeRank],
  );
  const showStages = params.stages && desktop;
  const layout = useMemo(() => layoutRoadmap(model, { stages: showStages, groups: params.groups }), [model, showStages, params.groups]);
  const [fitKey, setFitKey] = useState<string>();

  const corpus = useMemo(() => new Map(model.cards.map(c => [c.id, cardSearchText(atlas, c)])), [atlas, model]);
  const matches = useMemo(() => searchCards(model, params.q, id => corpus.get(id) ?? ''), [model, params.q, corpus]);
  const changes = useChangeLayer(model, params.changes);

  const select = useCallback((id?: string) => update({ sel: id ?? null, edge: null, panel: null }), [update]);
  const pinEdge = useCallback((id?: string) => update({ edge: id ?? null }), [update]);
  const showEdges = useCallback(
    (open: boolean, id?: string) => update(open ? { panel: 'edges', edge: id ?? null, sel: null } : { panel: null, edge: null }),
    [update],
  );
  const toggleGroup = useCallback(
    (g: EdgeGroup) => {
      const next = new Set(params.groups);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      update({ edges: groupsParam(next) });
    },
    [params.groups, update],
  );

  const ctx = useMemo<RoadmapContextValue>(
    () => ({ atlas, model, layout, view, params, update, select, pinEdge, showEdges, toggleGroup, changes }),
    [atlas, model, layout, view, params, update, select, pinEdge, showEdges, toggleGroup, changes],
  );

  // Esc closes the panel / clears the selection (dialogs handle their own Esc).
  useEffect(() => {
    if (!params.sel && !params.edge && !params.edgesPanel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest('[role="dialog"]')) return;
      update({ sel: null, edge: null, panel: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [params.sel, params.edge, params.edgesPanel, update]);

  const graph = params.view === 'graph';
  const panelOpen = !!params.sel || params.edgesPanel;
  const inlinePanel = graph && wide;
  const rightInset = inlinePanel && panelOpen ? PANEL_W : 0;
  const closePanel = () => update({ sel: null, edge: null, panel: null });

  return (
    <RoadmapContext.Provider value={ctx}>
      <FocusSync model={model} params={params} matches={matches} />
      <div
        className={cn(
          'mx-auto flex w-full min-w-0 max-w-[1800px] flex-col gap-3',
          graph &&
            'h-[calc(100dvh-var(--nav-h)-4.5rem)] min-h-[560px] max-md:h-[calc(100dvh-var(--nav-h)-var(--bottom-nav-h)-env(safe-area-inset-bottom)-2.75rem)] max-md:min-h-[480px]',
        )}
      >
        {graph && desktop ? (
          // Canvas on desktop: title and caveat on one line, so the canvas gets the height.
          <header className="flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-xl font-semibold leading-tight tracking-[-0.01em] text-ink-1 md:text-2xl">版本路线图</h1>
            <p
              className="inline-flex min-w-0 items-center gap-1.5 text-[13px] text-ink-2"
              title="泳道是项目，纵向只表示依赖先后，不是排期。配对的版本同层，等待的一方在前提之下；标「示意」的版本没有跨项目约束，所在层只是示意。"
            >
              <Info className="size-3.5 shrink-0 text-ink-3" />
              泳道是项目；纵向只表示依赖先后，不是排期；配对的版本同层。
            </p>
          </header>
        ) : (
          <PageHeader
            className="pb-0"
            title="版本路线图"
            description={
              <span className="inline-flex items-start gap-1.5">
                <Info className="mt-[3px] size-3.5 shrink-0 text-ink-3" />
                <span className="max-md:hidden">
                  泳道是项目，纵向只表示依赖先后，不是排期。配对的版本同层，等待的一方在前提之下；标「示意」的版本没有跨项目约束，所在层只是示意。
                </span>
                <span className="md:hidden">纵向只表示依赖先后，不是排期；配对的版本同层。</span>
              </span>
            }
          />
        )}
        <Toolbar model={model} matches={matches} onSubmitSearch={() => setFitKey(k => `${(Number(k) || 0) + 1}`)} />
        <AsOfNote testId="roadmap-asof">状态与进度按当日的状态史；版本结构与依赖关系取最新数据；活动位无法回溯，不显示。</AsOfNote>
        {graph ? (
          <div className="relative min-h-0 flex-1">
            <RoadmapCanvas rightInset={rightInset} fitKey={fitKey} drawer={!desktop && panelOpen ? SHEET_SNAP[0] : 0} />
            <AnimatePresence>
              {inlinePanel && panelOpen && (
                <motion.aside
                  key={params.edgesPanel ? 'edges' : 'sel'}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
                  className="absolute inset-y-px right-px z-20 flex flex-col overflow-hidden rounded-r-[11px] border-l border-line bg-surface shadow-pop"
                  style={{ width: PANEL_W - 1 }}
                  aria-label={params.edgesPanel ? '连线表' : '版本摘要'}
                  data-testid="roadmap-panel"
                >
                  <PanelHeader title={params.edgesPanel ? '跨项目连线' : summaryTitle(params.sel!, ctx)} onClose={closePanel} />
                  <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-4">
                    {params.edgesPanel ? <EdgeList /> : <SelectionSummary id={params.sel!} />}
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <RoadmapList />
        )}
      </div>
      {!inlinePanel && (
        // On the phone canvas the drawer opens at its low snap point without an overlay, so the
        // selected card stays visible above it and the canvas can still be panned.
        <Sheet
          open={panelOpen}
          onOpenChange={o => !o && closePanel()}
          snap={graph}
          title={params.edgesPanel ? '跨项目连线' : params.sel ? summaryTitle(params.sel, ctx) : '摘要'}
          description={params.edgesPanel ? '编号与画布一致；点按一行可在画布上定位。' : undefined}
        >
          {params.edgesPanel ? <EdgeList /> : params.sel ? <SelectionSummary id={params.sel} /> : null}
        </Sheet>
      )}
    </RoadmapContext.Provider>
  );
}

/** Keeps the focus store's derived sets (hover / selection / search emphasis) in sync; only this
 *  component re-renders on hover. */
function FocusSync({ model, params, matches }: { model: RoadmapModel; params: RoadmapParams; matches: Set<string> | undefined }) {
  const hover = useFocusStore(s => s.hover);
  const setDerived = useFocusStore(s => s.setDerived);
  const setHover = useFocusStore(s => s.setHover);
  const { groups, sel, edge } = params;
  useEffect(() => {
    setDerived(computeFocus(model, groups, hover, sel, edge), matches);
  }, [model, groups, hover, sel, edge, matches, setDerived]);
  useEffect(() => () => setHover(undefined), [model, setHover]);
  return null;
}

function PanelHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line px-4 py-3">
      <h2 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink-1">{title}</h2>
      <Button variant="ghost" size="icon" aria-label="关闭" onClick={onClose} className="size-8">
        <X />
      </Button>
    </div>
  );
}

function Toolbar({ model, matches, onSubmitSearch }: { model: RoadmapModel; matches?: Set<string>; onSubmitSearch: () => void }) {
  const [params, update] = useRoadmapParams();
  const desktop = useIsDesktop();
  const [q, setQ] = useState(params.q);
  useEffect(() => setQ(params.q), [params.q]);
  const crossEdges = model.edges.filter(e => e.cross && params.groups.has(e.group)).length;
  const size = desktop ? 'md' : 'lg';
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" role="toolbar" aria-label="路线图工具">
      <div className="relative min-w-0 flex-1 basis-[calc(100%-4rem)] max-md:order-[-2] sm:basis-56 md:max-w-80 md:flex-none md:basis-72">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
        <Input
          value={q}
          onChange={e => {
            setQ(e.target.value);
            update({ q: e.target.value || null });
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') onSubmitSearch();
            if (e.key === 'Escape' && q) {
              e.preventDefault();
              setQ('');
              update({ q: null });
            }
          }}
          placeholder="搜索：CM5、R03、HIL…"
          aria-label="搜索版本"
          className="pl-8 pr-20"
          data-testid="roadmap-search"
        />
        {params.q && (
          <span className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
            <span className="text-[11px] text-ink-3 tabular" data-testid="roadmap-match-count">
              {matches?.size ?? 0} 个
            </span>
            <button
              type="button"
              className="flex size-8 items-center justify-center rounded text-ink-3 hover:bg-wash hover:text-ink-1"
              aria-label="清除搜索"
              onClick={() => update({ q: null })}
            >
              <X className="size-3.5" />
            </button>
          </span>
        )}
      </div>
      <SegmentedControl
        aria-label="视图"
        value={params.view}
        onChange={v => update({ view: v })}
        options={[
          { value: 'graph', label: <><Network />画布</> },
          { value: 'list', label: <><List />列表</> },
        ]}
      />
      <Options />
      <ChangeControl />
      <Button
        variant={params.edgesPanel ? 'subtle' : 'secondary'}
        size={size}
        onClick={() => update(params.edgesPanel ? { panel: null, edge: null } : { panel: 'edges', sel: null })}
        aria-pressed={params.edgesPanel}
        data-testid="roadmap-edges-button"
      >
        <Spline />
        {desktop ? '连线表' : '连线'}
        <span className="text-xs text-ink-3 tabular">{crossEdges}</span>
      </Button>
      {model.dropped.length > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="secondary" size={size} className="border-warning/60" data-testid="roadmap-cycle-chip">
              <TriangleAlert className="text-warning" />
              {model.dropped.length} 条约束成环
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-96 p-0">
            <DroppedNotice className="border-0 bg-transparent" />
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

/** The labels of the projects `pick` takes, in their order (shared/config.ts PROJECTS), joined. */
const labelsOf = (pick: (project: string) => boolean) => PROJECTS.filter(s => pick(s.id)).map(s => s.label).join('、');

function Options() {
  const [params, update] = useRoadmapParams();
  const desktop = useIsDesktop();
  const o = params.options;
  const rows: [key: string, label: string, hint: string, on: boolean, fallback: boolean][] = [
    ['future', '显示未实例化版本', '版本表中还没有阶段计划的版本', o.future, true],
    ['frozen', '显示冻结项目', `${labelsOf(p => isFrozen(p))} 在后继项目泳道的顶层`, o.frozen, true],
    ['seg', '按检查点分段', '已实例化版本按检查点分段，连线接到所在检查点', o.segments, true],
    ['repos', '显示只建仓的项目', `${labelsOf(p => projectState(p) === 'repo-only' && !ACTIVE_PROJECTS.includes(p))}（ADR-0029，没有计划）`, o.repos, false],
    ['scoperank', '目标全集前提参与排序', '试看：远期条目之间的前提也参与分层（最弱的约束，成环时先忽略）；默认只画线（示意）', !!o.scopeRank, false],
    ['stages', '显示 R 阶段轨道', '画布左侧的 R00–R06 轨道（桌面）', params.stages, true],
  ];
  const changed = rows.some(([, , , on, fb]) => on !== fb);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size={desktop ? 'md' : 'touch'}
          data-testid="roadmap-options"
          className={cn(changed && 'ring-1 ring-ink-1/40')}
          aria-label="选项"
          title="选项"
        >
          <Settings2 />
          {desktop && '选项'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="max-h-[70dvh] w-80 overflow-y-auto" align="start">
        <div className="flex flex-col gap-1">
          {rows.map(([key, label, hint, on, fallback]) => (
            <button
              key={key}
              type="button"
              role="switch"
              aria-checked={on}
              onClick={() => update({ [key]: !on === fallback ? null : !on ? '1' : '0' })}
              className="flex min-h-11 items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-wash"
              data-testid={`option-${key}`}
            >
              <span aria-hidden className={cn('mt-0.5 flex h-5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors', on ? 'bg-ink-1' : 'bg-wash-strong')}>
                <span className={cn('size-4 rounded-full bg-surface shadow-sm transition-transform', on && 'translate-x-3')} />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[13px] font-medium text-ink-1">{label}</span>
                <span className="text-[11px] leading-snug text-ink-3">{hint}</span>
              </span>
            </button>
          ))}
          {(!desktop || params.view === 'list') && (
            <div className="mt-1 border-t border-line pt-2">
              <div className="px-2 pb-1 text-[11px] font-medium text-ink-3">连线种类</div>
              <Legend inline />
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
