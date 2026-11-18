// EntityList: a plain list of entities (whole row opens the entity). Rows are ≥44 px on phones;
// the id, title, project and state are always text, never colour alone.

import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Entity } from '@shared/model';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { displayId, looksLikeId, phaseOf, workOf } from '@/lib/entity';
import { KindIcon } from './KindIcon';
import { PhaseBadge } from './PhaseBadge';
import { ProjectBadge } from './ProjectBadge';
import { RichTitle } from './RichTitle';
import { StatusBadge, StatusIcon } from './StatusBadge';
import { EmptyState } from './ui/empty-state';

export interface EntityListProps {
  items: Entity[];
  /** Extra right-hand text (a day, a count). */
  meta?: (e: Entity) => ReactNode;
  /** Badges after the title (states other than work/phase). */
  badges?: (e: Entity) => ReactNode;
  /** Cap the number of rows rendered (the rest are counted). */
  limit?: number;
  empty?: ReactNode;
  className?: string;
}

export function EntityList({ items, meta, badges, limit = 300, empty, className }: EntityListProps) {
  if (items.length === 0) return <EmptyState title={empty ?? '没有符合条件的条目'} />;
  const shown = items.slice(0, limit);
  return (
    <div className={cn('overflow-hidden rounded-xl border border-line bg-surface', className)}>
      <ul className="divide-y divide-line">
        {shown.map(e => (
          <li key={e.id}>
            <EntityRow entity={e} meta={meta?.(e)} badges={badges?.(e)} />
          </li>
        ))}
      </ul>
      {items.length > shown.length && (
        <div className="border-t border-line px-4 py-2.5 text-xs text-ink-3">
          显示前 {shown.length} 项，共 {items.length} 项
        </div>
      )}
    </div>
  );
}

export function EntityRow({ entity: e, meta, badges }: { entity: Entity; meta?: ReactNode; badges?: ReactNode }) {
  const work = workOf(e);
  const phase = phaseOf(e);
  const id = displayId(e.id, e);
  return (
    <Link
      to={entityHref(e.id)}
      className="group flex min-h-12 min-w-0 items-center gap-3 px-4 py-2.5 no-underline transition-colors hover:bg-wash md:min-h-11"
      data-entity={e.id}
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
        {work ? <StatusIcon work={work} size={14} /> : <KindIcon kind={e.kind} className="size-4 text-ink-3" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:gap-3">
        <span className="flex min-w-0 items-center gap-2">
          <span className={cn('truncate text-[12px] text-ink-2 md:max-w-[22rem]', looksLikeId(id) && 'font-mono')}>{id}</span>
          {e.project && <ProjectBadge project={e.project} size="sm" className="md:hidden" />}
        </span>
        {e.title !== id && <RichTitle text={e.title} className="min-w-0 flex-1 truncate text-[13px] text-ink-1" />}
      </span>
      <span className="hidden shrink-0 items-center gap-2 md:flex">
        {badges}
        {work && <StatusBadge work={work} size="sm" />}
        {phase && <PhaseBadge phase={phase} size="sm" />}
        {e.project && <ProjectBadge project={e.project} size="sm" />}
      </span>
      {meta !== undefined && meta !== null && <span className="tabular shrink-0 text-xs text-ink-3">{meta}</span>}
      <ChevronRight className="size-4 shrink-0 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 max-md:opacity-60" />
    </Link>
  );
}
