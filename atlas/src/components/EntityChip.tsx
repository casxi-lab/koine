// EntityChip: the inline reference to any entity (kind icon + id + short title). On devices that
// hover, a hover card previews the entity; a tap or click opens the entity page. On touch screens
// the chip keeps its size but its hit area is at least 44 px tall.

import { ArrowUpRight } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Entity, EntityId, EntityKind, Result, Work } from '@shared/model';
import { kindOfId } from '@shared/ids';
import { entityHref, useAtlas, useUi } from '@/data';
import { cn } from '@/lib/cn';
import { countsOf, displayId, idIsTitle, looksLikeId, phaseOf, previewText, workOf } from '@/lib/entity';
import { plainTitle } from '@/lib/format';
import { KIND_LABEL } from '@/lib/labels';
import { useCanHover } from '@/lib/media';
import { KindIcon } from './KindIcon';
import { PhaseBadge } from './PhaseBadge';
import { ProgressBar } from './ProgressBar';
import { ProjectBadge } from './ProjectBadge';
import { RichTitle } from './RichTitle';
import { StatusBadge, StatusIcon } from './StatusBadge';
import { buttonVariants } from './ui/button';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './ui/hover-card';

export interface EntityChipProps {
  id: EntityId;
  /** Replace the visible text (e.g. the raw text of a range end in a document); set in the UI font. */
  label?: ReactNode;
  /** Set a custom `label` in the id typeface (when the label is itself an identifier, "F01/T03"). */
  mono?: boolean;
  /** Show the short title after the id (default: yes, unless the id already says it). */
  showTitle?: boolean;
  /** Show the work-state icon instead of the kind icon for tasks and milestones. */
  statusIcon?: boolean;
  /**
   * Work state to show instead of the entity's current one (as-of views pass the state on the
   * selected day). Implies the state icon; the preview shows it next to the current state.
   */
  work?: Work;
  /** Result to show with `work` in the preview. */
  result?: Result;
  size?: 'sm' | 'md';
  /** Disable the hover preview (inside hover cards, dense graphs). */
  preview?: boolean;
  className?: string;
}

export const EntityChip = memo(function EntityChip({
  id, label, mono, showTitle, statusIcon, work: workAt, result: resultAt, size = 'md', preview = true, className,
}: EntityChipProps) {
  const atlas = useAtlas();
  const e = atlas.get(id);
  const canHover = useCanHover();
  const kind = (e?.kind ?? kindOfId(id)) as EntityKind;
  const shown = label ?? displayId(id, e);
  // Bare ids are set in the mono face; custom labels and readable stand-ins ("ADR-0027 决策 2") are not.
  const idFace = label === undefined ? looksLikeId(String(shown)) : !!mono;
  const withTitle = label === undefined && (showTitle ?? true) && !!e && !idIsTitle(id, e);
  const work = workAt ?? workOf(e);
  const stateIcon = (statusIcon || workAt !== undefined) && work;

  if (!e) {
    return (
      <span
        className={cn(
          'inline-flex min-w-0 max-w-full items-center gap-1 rounded-md border border-dashed border-line-strong px-1.5 align-baseline text-ink-2',
          size === 'sm' ? 'text-[11px] leading-[18px]' : 'text-[12px] leading-5',
          idFace && 'font-mono',
          className,
        )}
        title="未在数据中找到此引用"
      >
        <KindIcon kind={kind} className="size-3 shrink-0 text-ink-3" />
        <span className="truncate">{shown}</span>
      </span>
    );
  }

  const chip = (
    <Link
      to={entityHref(e.id)}
      className={cn(
        'group/chip relative inline-flex min-w-0 max-w-full items-center gap-1 rounded-md border border-line bg-wash px-1.5 align-baseline no-underline',
        'text-ink-1 transition-colors hover:border-line-strong hover:bg-wash-strong',
        // Touch screens: an invisible hit area at least 44 px tall (the chip is 20–22 px; the
        // pseudo-element is placed from the padding box, inside the 1 px border).
        'pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-[13px]',
        size === 'sm' ? 'text-[11px] leading-[18px]' : 'text-[12px] leading-5',
        className,
      )}
      data-entity={e.id}
      data-work={stateIcon ? work : undefined}
    >
      {stateIcon ? (
        <StatusIcon work={work} size={size === 'sm' ? 10 : 11} />
      ) : (
        <KindIcon kind={kind} className={cn('shrink-0 text-ink-3', size === 'sm' ? 'size-2.5' : 'size-3')} />
      )}
      {/* In a narrow row the title gives way first, then the id. */}
      <span className={cn('min-w-0 truncate', withTitle && '[flex-shrink:0.001]', idFace && 'font-mono')}>{shown}</span>
      {withTitle && <span className="min-w-0 truncate text-ink-2 [max-width:16em]">{plainTitle(e.title)}</span>}
    </Link>
  );

  if (!preview || !canHover) return chip;
  return (
    <HoverCard openDelay={350} closeDelay={120}>
      <HoverCardTrigger asChild>{chip}</HoverCardTrigger>
      <HoverCardContent side="bottom" align="start">
        <EntityPreview entity={e} work={workAt} result={resultAt} />
      </HoverCardContent>
    </HoverCard>
  );
});

/**
 * Compact preview of an entity (hover cards, sheets on touch). `work` / `result` show a past state
 * (as-of views) labelled with the as-of day, followed by the current state when it differs.
 */
export function EntityPreview({
  entity: e, hideOpen, work: workAt, result: resultAt,
}: { entity: Entity; hideOpen?: boolean; work?: Work; result?: Result }) {
  const atlas = useAtlas();
  const asOf = useUi(s => s.asOf);
  const current = workOf(e);
  const work = workAt ?? current;
  const phase = phaseOf(e);
  const counts = countsOf(e);
  const text = previewText(e);
  const parents: Entity[] = [];
  for (let p = atlas.parentOf.get(e.id), guard = 0; p && guard < 4; p = atlas.parentOf.get(p), guard++) {
    const pe = atlas.get(p);
    if (pe) parents.push(pe);
  }
  const deps = e.kind === 'task' ? e.deps : undefined;
  return (
    <div className="flex flex-col gap-2.5 text-[13px]" data-testid="entity-preview">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <KindIcon kind={e.kind} className="size-3.5" />
        <span>{KIND_LABEL[e.kind]}</span>
        {e.project && <ProjectBadge project={e.project} size="sm" />}
        {workAt && asOf && <span>截至 {asOf}</span>}
        {work && <StatusBadge work={work} result={resultAt} showResult={!!workAt} size="sm" />}
        {workAt && current && current !== workAt && (
          <span className="inline-flex items-center gap-1.5">
            现在 <StatusBadge work={current} size="sm" />
          </span>
        )}
        {phase && <PhaseBadge phase={phase} size="sm" />}
      </div>
      <div>
        <div className="font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]">
          <RichTitle text={e.title} />
        </div>
        <div className="mt-0.5 break-all font-mono text-[11px] text-ink-3">{e.id}</div>
      </div>
      {text && <p className="line-clamp-4 leading-relaxed text-ink-2">{text}</p>}
      {counts && <ProgressBar counts={counts} size="sm" />}
      {(parents.length > 0 || (deps && deps.length > 0)) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {parents.length > 0 && (
            <>
              <dt className="text-ink-3">属于</dt>
              <dd className="flex min-w-0 flex-wrap gap-1">
                {parents.slice(0, 2).map(p => (
                  <EntityChip key={p.id} id={p.id} size="sm" preview={false} showTitle={false} />
                ))}
              </dd>
            </>
          )}
          {deps && deps.length > 0 && (
            <>
              <dt className="text-ink-3">验收依赖</dt>
              <dd className="flex min-w-0 flex-wrap gap-1">
                {deps.slice(0, 4).map(d => (
                  <EntityChip key={d} id={d} size="sm" preview={false} showTitle={false} statusIcon />
                ))}
                {deps.length > 4 && <span className="text-ink-3">等 {deps.length} 项</span>}
              </dd>
            </>
          )}
        </dl>
      )}
      {!hideOpen && (
        <div className="flex justify-end pt-0.5">
          <Link to={entityHref(e.id)} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            打开 <ArrowUpRight />
          </Link>
        </div>
      )}
    </div>
  );
}
