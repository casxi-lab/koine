// Scope controls of the dependency graph: versions, level, grouping, what to include, overlays,
// edge kinds, focus depth and view. Desktop: one row above the canvas (popovers for the long
// lists). Phones: the same controls stacked in a sheet (ScopeSheetBody).

import { Check, ChevronDown, ChevronsDownUp, ChevronsUpDown, Crosshair, Layers, LayoutList, Network, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { PROJECT } from '@shared/config';
import type { EntityId, Version } from '@shared/model';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { StateChip } from '@/views/asof-ui';
import { KIND_LINE, LINK_HINT, LINK_LABEL } from './legend-data';
import { isFinished, scopeVersions } from './model';
import { ALL_KINDS, depthLabel, type DirPref, type GraphScope, type Grouping, type Level, type LinkKind, type ViewMode } from './scope';

export interface ToolbarProps {
  scope: GraphScope;
  update: (patch: Partial<GraphScope>) => void;
}

/** Versions that have a stage plan with milestones (the graph can show them). */
export function useGraphVersions(): Version[] {
  const atlas = useAtlasAt();
  return scopeVersions(atlas, atlas.ofKind('version').filter(v => v.instantiated && v.milestones.length > 0).map(v => v.id));
}

export function ToggleChip({
  pressed, onChange, children, title, className, testId,
}: { pressed: boolean; onChange: (v: boolean) => void; children: ReactNode; title?: string; className?: string; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      title={title}
      onClick={() => onChange(!pressed)}
      data-testid={testId}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors max-md:h-11 max-md:px-3',
        pressed ? 'border-line-strong bg-surface text-ink-1 shadow-[0_1px_2px_rgb(0_0_0/0.05)]' : 'border-line bg-transparent text-ink-3 hover:text-ink-1',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-3.5 items-center justify-center rounded-[4px] border transition-colors',
          pressed ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line-strong',
        )}
      >
        {pressed && <Check className="size-2.5" strokeWidth={3.5} />}
      </span>
      {children}
    </button>
  );
}

function VersionList({ scope, update }: ToolbarProps) {
  const versions = useGraphVersions();
  const picked = new Set(scope.versions);
  const toggle = (id: EntityId) => {
    const next = picked.has(id) ? scope.versions.filter(v => v !== id) : [...scope.versions, id];
    if (next.length) update({ versions: versions.filter(v => next.includes(v.id)).map(v => v.id), focus: undefined, sel: undefined, collapsed: [] });
  };
  return (
    <ul className="flex flex-col gap-0.5" role="group" aria-label="版本">
      {versions.map(v => {
        const on = picked.has(v.id);
        const last = on && picked.size === 1;
        return (
          <li key={v.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={on}
              disabled={last}
              onClick={() => toggle(v.id)}
              data-testid="graph-version-option"
              data-version={v.id}
              className={cn(
                'flex min-h-11 w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-wash md:min-h-10',
                on && 'bg-wash',
                last && 'cursor-default',
              )}
              title={last ? '至少保留一个版本' : undefined}
            >
              <span aria-hidden className={cn('flex size-4 shrink-0 items-center justify-center rounded-[4px] border', on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line-strong')}>
                {on && <Check className="size-3" strokeWidth={3.5} />}
              </span>
              <ProjectStripe project={v.project} className="h-7" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[13px] font-medium text-ink-1">{v.title}</span>
                  <PhaseBadge phase={v.phase} size="sm" />
                </span>
                <span className="truncate text-[11px] text-ink-3">{v.theme ?? PROJECT[v.project]?.role}</span>
              </span>
              <ProgressBar counts={v.counts} size="sm" className="w-20 shrink-0" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function VersionPicker(p: ToolbarProps) {
  const atlas = useAtlasAt();
  const vs = p.scope.versions.map(id => atlas.getAs(id, 'version')).filter((v): v is Version => !!v);
  const first = vs[0];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-8 min-w-0 max-w-[16rem] shrink-0 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink-1 transition-colors hover:border-line-strong"
          data-testid="graph-version-picker"
        >
          <span className="text-ink-3">版本</span>
          {first && <ProjectStripe project={first.project} className="h-3.5" />}
          <span className="truncate font-medium">{first?.title ?? '—'}</span>
          {vs.length > 1 && <span className="tabular rounded bg-wash-strong px-1 text-[11px] text-ink-2">+{vs.length - 1}</span>}
          <ChevronDown className="size-3.5 shrink-0 text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[22rem] p-1.5">
        <div className="px-2 pb-1.5 pt-1 text-[11px] text-ink-3">可多选；跨版本、跨项目的依赖会连在一起。</div>
        <VersionList {...p} />
      </PopoverContent>
    </Popover>
  );
}

function KindToggles({ scope, update, stacked }: ToolbarProps & { stacked?: boolean }) {
  const on = new Set(scope.kinds);
  const set = (k: LinkKind, v: boolean) => update({ kinds: ALL_KINDS.filter(x => (x === k ? v : on.has(x))) });
  return (
    <div className={cn('flex gap-1.5', stacked ? 'flex-col items-stretch' : 'flex-wrap')}>
      {ALL_KINDS.map(k => (
        <ToggleChip key={k} pressed={on.has(k)} onChange={v => set(k, v)} title={LINK_HINT[k]} className={stacked ? 'justify-start' : undefined} testId={`graph-kind-${k}`}>
          <svg width="22" height="8" aria-hidden className="shrink-0">
            <line x1="1" y1="4" x2="21" y2="4" stroke="currentColor" strokeWidth="1.75" strokeDasharray={KIND_LINE[k]} strokeLinecap={k === 'handoff' ? 'round' : 'butt'} />
          </svg>
          {LINK_LABEL[k]}
        </ToggleChip>
      ))}
    </div>
  );
}

function CollapseActions({ scope, update }: ToolbarProps) {
  const atlas = useAtlasAt();
  if (scope.level !== 'task') return null;
  const ms = scopeVersions(atlas, scope.versions, scope.focus).flatMap(v => v.milestones);
  const finished = ms.filter(id => {
    const m = atlas.getAs(id, 'milestone');
    return isFinished(m?.work) || (!!m?.counts && m.counts.total > 0 && m.counts.complete === m.counts.total);
  });
  const btn = 'inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] text-ink-2 hover:bg-wash hover:text-ink-1 disabled:opacity-50 max-md:h-11';
  return (
    <div className="flex flex-wrap gap-1.5">
      <button type="button" className={btn} disabled={!finished.length} onClick={() => update({ collapsed: finished })}>
        <ChevronsDownUp className="size-3.5" /> 折叠已完成的里程碑
        <span className="tabular text-ink-3">{finished.length}</span>
      </button>
      <button type="button" className={btn} onClick={() => update({ collapsed: ms })}>
        <ChevronsDownUp className="size-3.5" /> 全部折叠
      </button>
      <button type="button" className={btn} disabled={!scope.collapsed.length} onClick={() => update({ collapsed: [] })}>
        <ChevronsUpDown className="size-3.5" /> 全部展开
      </button>
    </div>
  );
}

function DirControl({ scope, update, size = 'sm' }: ToolbarProps & { size?: 'sm' | 'md' }) {
  return (
    <SegmentedControl<DirPref>
      size={size}
      aria-label="布局方向"
      value={scope.dir}
      onChange={dir => update({ dir })}
      options={[
        { value: 'auto', label: '自动' },
        { value: 'right', label: '从左到右' },
        { value: 'down', label: '从上到下' },
      ]}
    />
  );
}

const DEPTHS = [1, 2, 3, Infinity];

function DepthControl({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-[12px] text-ink-3">{label}</span>
      <SegmentedControl<string>
        size="sm"
        aria-label={`${label}深度`}
        value={depthLabel(value)}
        onChange={v => onChange(v === '全部' ? Infinity : Number(v))}
        options={DEPTHS.map(d => ({ value: depthLabel(d), label: depthLabel(d) }))}
      />
    </span>
  );
}

function DepthSelect({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[13px] text-ink-3">
      {label}
      <select
        value={depthLabel(value)}
        onChange={e => onChange(e.target.value === '全部' ? Infinity : Number(e.target.value))}
        className="h-11 rounded-md border border-line bg-surface px-2 text-[14px] text-ink-1"
        aria-label={`${label}深度`}
      >
        {DEPTHS.map(d => (
          <option key={depthLabel(d)} value={depthLabel(d)}>{depthLabel(d)} 级</option>
        ))}
      </select>
    </label>
  );
}

export function FocusBar({ scope, update, className }: ToolbarProps & { className?: string }) {
  const atlas = useAtlasAt();
  const desktop = useIsDesktop();
  if (!scope.focus || atlas.get(scope.focus)?.kind === 'version') return null;
  const exit = (
    <button
      type="button"
      onClick={() => update({ focus: undefined })}
      className="ml-auto inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[12px] text-ink-2 hover:bg-wash hover:text-ink-1 max-md:h-11 max-md:px-3"
      data-testid="graph-unfocus"
    >
      <X className="size-3.5" /> 退出聚焦
    </button>
  );
  const chip = (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] text-ink-2">
      <Crosshair className="size-3.5 shrink-0 text-ink-1" />
      <span className="shrink-0">聚焦</span>
      <span className="flex min-w-0"><StateChip id={scope.focus} size="sm" statusIcon /></span>
    </span>
  );
  if (!desktop) {
    return (
      <div className={cn('flex min-w-0 flex-col gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5', className)} data-testid="graph-focus-bar">
        <div className="flex min-w-0 items-center gap-2">{chip}{exit}</div>
        <div className="flex items-center gap-4">
          <DepthSelect label="上游" value={scope.up} onChange={up => update({ up })} />
          <DepthSelect label="下游" value={scope.down} onChange={down => update({ down })} />
        </div>
      </div>
    );
  }
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-line bg-surface px-2.5 py-1.5', className)} data-testid="graph-focus-bar">
      {chip}
      <DepthControl label="上游" value={scope.up} onChange={up => update({ up })} />
      <DepthControl label="下游" value={scope.down} onChange={down => update({ down })} />
      {exit}
    </div>
  );
}

export function ViewToggle({ scope, update }: ToolbarProps) {
  return (
    <SegmentedControl<ViewMode>
      size="sm"
      aria-label="视图"
      value={scope.view}
      onChange={view => update({ view })}
      options={[
        { value: 'graph', label: <><Network /> 图</>, title: '图' },
        { value: 'table', label: <><LayoutList /> 表</>, title: '表' },
      ]}
    />
  );
}

export function LevelControl({ scope, update, size = 'sm' }: ToolbarProps & { size?: 'sm' | 'md' }) {
  return (
    <SegmentedControl<Level>
      size={size}
      aria-label="层级"
      value={scope.level}
      onChange={level => update({ level, sel: undefined })}
      options={[
        { value: 'ms', label: '里程碑' },
        { value: 'task', label: '任务' },
      ]}
    />
  );
}

function GroupControl({ scope, update, size = 'sm' }: ToolbarProps & { size?: 'sm' | 'md' }) {
  if (scope.level !== 'ms') return null;
  return (
    <SegmentedControl<Grouping>
      size={size}
      aria-label="分组"
      value={scope.group}
      onChange={group => update({ group })}
      options={[
        { value: 'none', label: '不分组' },
        { value: 'stream', label: '按主线' },
        { value: 'checkpoint', label: '按检查点' },
      ]}
    />
  );
}

function IncludeToggles({ scope, update, stacked }: ToolbarProps & { stacked?: boolean }) {
  const cls = stacked ? 'justify-start' : undefined;
  return (
    <>
      <ToggleChip pressed={scope.cross} onChange={cross => update({ cross })} title="显示通往其他项目或版本的依赖与前提" className={cls} testId="graph-toggle-cross">
        跨项目
      </ToggleChip>
      <ToggleChip pressed={scope.done} onChange={done => update({ done })} title="显示已完成与已取消的任务" className={cls} testId="graph-toggle-done">
        已完成
      </ToggleChip>
      <ToggleChip pressed={scope.reduce} onChange={reduce => update({ reduce })} title="隐藏可由更长路径推出的验收依赖（传递约简）" className={cls} testId="graph-toggle-reduce">
        精简
      </ToggleChip>
    </>
  );
}

function OverlayToggles({ scope, update, stacked }: ToolbarProps & { stacked?: boolean }) {
  const cls = stacked ? 'justify-start' : undefined;
  return (
    <>
      <ToggleChip pressed={scope.chain} onChange={chain => update({ chain })} title="高亮未完成任务的最长依赖链" className={cls} testId="graph-toggle-chain">
        关键链
      </ToggleChip>
      <ToggleChip pressed={scope.queue} onChange={queue => update({ queue })} title="推进队列位次与活动位" className={cls} testId="graph-toggle-queue">
        队列
      </ToggleChip>
    </>
  );
}

export function DesktopToolbar(p: ToolbarProps) {
  const { scope } = p;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" data-testid="graph-toolbar">
      <VersionPicker {...p} />
      <LevelControl {...p} />
      <GroupControl {...p} />
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <IncludeToggles {...p} />
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <OverlayToggles {...p} />
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 text-[13px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1"
            data-testid="graph-more"
          >
            <Layers className="size-3.5" />
            连线与布局
            <span className="tabular text-ink-3">{scope.kinds.length}/3</span>
            <ChevronDown className="size-3.5 text-ink-3" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-[22rem] flex-col gap-3">
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-ink-3">连线类型</div>
            <KindToggles {...p} stacked />
          </div>
          {scope.level === 'task' && (
            <div>
              <div className="mb-1.5 text-[11px] font-medium text-ink-3">里程碑折叠（也可点里程碑标题旁的按钮）</div>
              <CollapseActions {...p} />
            </div>
          )}
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-ink-3">布局方向</div>
            <DirControl {...p} />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** All controls stacked, for the phone sheet. */
export function ScopeSheetBody(p: ToolbarProps & { legend: ReactNode }) {
  const section = (title: string, children: ReactNode) => (
    <section className="flex flex-col gap-2">
      <h3 className="text-[12px] font-medium text-ink-3">{title}</h3>
      {children}
    </section>
  );
  return (
    <div className="flex flex-col gap-5 pb-2" data-testid="graph-scope-sheet">
      {section('视图', <div className="flex flex-wrap gap-2"><LevelControl {...p} size="md" /><ViewToggle {...p} /></div>)}
      {p.scope.level === 'ms' && section('分组', <GroupControl {...p} size="md" />)}
      {section('版本', <VersionList {...p} />)}
      {section('包含', <div className="grid grid-cols-2 gap-2"><IncludeToggles {...p} stacked /><OverlayToggles {...p} stacked /></div>)}
      {section('连线类型', <KindToggles {...p} stacked />)}
      {p.scope.level === 'task' && section('里程碑折叠', <CollapseActions {...p} />)}
      {section('布局方向', <DirControl {...p} size="md" />)}
      {section('图例', p.legend)}
    </div>
  );
}

/** Number of settings that differ from the defaults (badge on the phone's 范围 button). */
export function changedCount(s: GraphScope): number {
  let n = 0;
  if (s.versions.length !== 1 || s.versions[0] !== 'krepi@0.1') n++;
  if (!s.cross) n++;
  if (!s.done) n++;
  if (!s.reduce) n++;
  if (!s.chain) n++;
  if (!s.queue) n++;
  if (s.kinds.length !== 2 || !s.kinds.includes('depends') || !s.kinds.includes('prereq')) n++;
  if (s.group !== 'none') n++;
  if (s.collapsed.length) n++;
  if (s.dir !== 'auto') n++;
  return n;
}
