// Legend of the graph: node states (icon + label), edge kinds (line pattern), cross-project hue
// (with the project's text label), critical chain, active slots and queue, aggregated widths.

import type { ReactNode } from 'react';
import { WORK_STYLE } from '@shared/config';
import type { ProjectId, Work } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { cn } from '@/lib/cn';
import { KIND_LINE, LINK_HINT, LINK_LABEL } from './legend-data';
import type { GraphModel } from './model';
import type { GraphScope, LinkKind } from './scope';

const WORKS: Work[] = ['COMPLETE', 'IN PROGRESS', 'BLOCKED', 'PLANNED', 'CANCELLED'];

function LineSample({ dash, color = 'var(--ink-2)', width = 1.75, flow }: { dash?: string; color?: string; width?: number; flow?: boolean }) {
  return (
    <svg width="30" height="10" aria-hidden className="shrink-0 overflow-visible">
      <line x1="1" y1="5" x2="23" y2="5" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap={dash?.startsWith('1.5') ? 'round' : 'butt'} />
      {flow && <line x1="1" y1="5" x2="23" y2="5" className="g-chain-flow" strokeWidth={1.25} />}
      <path d="M29,5 L22,1.6 L22,8.4 Z" fill={color} />
    </svg>
  );
}

function Row({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <li className={cn('flex min-w-0 items-center gap-2 text-[12px] leading-5 text-ink-2', className)} title={title}>
      {children}
    </li>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <div className="mb-1 text-[11px] font-medium text-ink-3">{children}</div>;
}

/** One-line legend under the canvas (states and edge kinds); the full legend opens from it. */
export function MiniLegend({ model, scope, open, onToggle }: { model: GraphModel; scope: GraphScope; open: boolean; onToggle: () => void }) {
  const kinds = (['depends', 'prereq', 'handoff'] as LinkKind[]).filter(k => scope.kinds.includes(k) && model.edges.some(e => e.kind === k));
  return (
    <div className="flex min-w-0 items-center gap-3 overflow-hidden rounded-lg border border-line bg-surface/95 py-1 pl-2.5 pr-1 text-[11.5px] text-ink-2 shadow-pop backdrop-blur-sm" data-testid="graph-mini-legend">
      <span className="flex shrink-0 items-center gap-2.5">
        {(['COMPLETE', 'IN PROGRESS', 'BLOCKED', 'PLANNED'] as Work[]).map(w => (
          <span key={w} className="inline-flex items-center gap-1"><StatusIcon work={w} size={11} />{WORK_STYLE[w].label}</span>
        ))}
      </span>
      <span aria-hidden className="h-4 w-px shrink-0 bg-line max-lg:hidden" />
      <span className="flex shrink-0 items-center gap-2.5 max-lg:hidden">
        {kinds.map(k => (
          <span key={k} className="inline-flex items-center gap-1">
            <LineSample dash={KIND_LINE[k]} color={k === 'handoff' ? 'var(--ink-3)' : 'var(--ink-2)'} width={1.5} />
            {LINK_LABEL[k]}
          </span>
        ))}
        {scope.chain && model.chains.length > 0 && (
          <span className="inline-flex items-center gap-1"><LineSample color="var(--ink-1)" width={2.6} flow />关键链</span>
        )}
      </span>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="ml-auto inline-flex h-7 shrink-0 items-center rounded-md px-2 font-medium text-ink-1 hover:bg-wash"
        data-testid="graph-legend-toggle"
      >
        {open ? '收起图例' : '完整图例'}
      </button>
    </div>
  );
}

export function Legend({ model, scope, className }: { model: GraphModel; scope: GraphScope; className?: string }) {
  const kinds = new Set(model.edges.map(e => e.kind));
  const shownKinds = (['depends', 'prereq', 'handoff'] as LinkKind[]).filter(k => scope.kinds.includes(k));
  const crossProjects = [...new Set(model.edges.filter(e => e.cross && e.colorProject).map(e => e.colorProject!))] as ProjectId[];
  const aggregated = model.edges.some(e => e.count > 1 && e.kind === 'depends');
  const maxCount = Math.max(1, ...model.edges.map(e => e.count));
  const works = WORKS.filter(w => w !== 'CANCELLED' || scope.done);
  return (
    <div className={cn('flex flex-col gap-3', className)} data-testid="graph-legend">
      <div>
        <Heading>状态</Heading>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          {works.map(w => (
            <Row key={w}>
              <StatusIcon work={w} size={12} />
              {WORK_STYLE[w].label}
            </Row>
          ))}
        </ul>
      </div>
      <div>
        <Heading>连线</Heading>
        <ul className="flex flex-col gap-0.5">
          {shownKinds.map(k => (
            <Row key={k} title={LINK_HINT[k]} className={cn(!kinds.has(k) && 'opacity-55')}>
              <LineSample dash={KIND_LINE[k]} color={k === 'handoff' ? 'var(--ink-3)' : 'var(--ink-2)'} />
              {LINK_LABEL[k]}
              {!kinds.has(k) && <span className="text-ink-3">（本视图无）</span>}
            </Row>
          ))}
          {crossProjects.map(p => (
            <Row key={p}>
              <LineSample color={`var(--p-${p})`} />
              <span className="flex min-w-0 items-center gap-1">
                跨项目 <ProjectBadge project={p} size="sm" />
              </span>
            </Row>
          ))}
          {aggregated && (
            <Row className="items-start">
              <svg width="30" height="16" aria-hidden className="mt-0.5 shrink-0">
                <line x1="1" y1="3" x2="29" y2="3" stroke="var(--ink-2)" strokeWidth={1.35} />
                <line x1="1" y1="8" x2="29" y2="8" stroke="var(--ink-2)" strokeWidth={3} />
                <line x1="1" y1="14" x2="29" y2="14" stroke="var(--ink-2)" strokeWidth={5.5} />
              </svg>
              <span>线宽 = 两里程碑间的任务级依赖数（1–{maxCount}）</span>
            </Row>
          )}
        </ul>
      </div>
      {(scope.chain && model.chains.length > 0) || scope.queue ? (
        <div>
          <Heading>叠加</Heading>
          <ul className="flex flex-col gap-0.5">
            {scope.chain && model.chains.map(c => (
              <Row key={c.version}>
                <LineSample color="var(--ink-1)" width={2.6} flow />
                关键链 <b className="tabular font-semibold text-ink-1">{c.tasks.length}</b> 级
                {model.chains.length > 1 && <span className="text-ink-3">（{c.version.replace('@', ' ')}）</span>}
              </Row>
            ))}
            {scope.queue && (
              <>
                <Row>
                  <span aria-hidden className="inline-flex h-3 w-[30px] shrink-0 items-center justify-center">
                    <span className="h-3 w-5 rounded-[4px] border border-line-strong bg-surface shadow-[0_0_0_2.5px_color-mix(in_oklab,var(--st-active)_60%,transparent)]" />
                  </span>
                  活动位
                </Row>
                <Row>
                  <span className="inline-flex w-[30px] shrink-0 justify-center">
                    <span className="rounded-[4px] bg-wash-strong px-1 font-mono text-[10px] leading-4 text-ink-2">#20</span>
                  </span>
                  推进队列位次
                </Row>
              </>
            )}
          </ul>
        </div>
      ) : null}
      {scope.reduce && model.stats.dependsAll > model.stats.dependsShown && (
        <p className="text-[11px] leading-snug text-ink-3">
          已精简：隐藏 <span className="tabular">{model.stats.dependsAll - model.stats.dependsShown}</span> 条可由更长路径推出的验收依赖。
        </p>
      )}
    </div>
  );
}
