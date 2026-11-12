// Compact entity rows for lists inside entity pages: state icon (or kind icon), id, title, extra
// badges and an optional link to the source line in the in-site document view. Whole row ≥44 px on
// phones; the title link carries the hover preview.

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Entity, EntityId } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { StatusIcon } from '@/components/StatusBadge';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { displayId, workOf } from '@/lib/entity';
import { plainTitle } from '@/lib/format';
import { RichTitle } from '@/components/RichTitle';

export function EntityLine({
  entity: e, badges, meta, lineDoc, className, indent,
}: { entity: Entity; badges?: ReactNode; meta?: ReactNode; lineDoc?: EntityId; className?: string; indent?: boolean }) {
  const work = workOf(e);
  // Scope items are named, not numbered: their display id is the 「name」 the title repeats.
  const named = e.kind === 'scope-item' && !(e as { code?: string }).code;
  const id = named ? '' : displayId(e.id, e);
  const line = e.src?.line;
  return (
    <div className={cn('flex min-h-11 min-w-0 items-center gap-2.5 px-3.5 py-2 md:min-h-10 md:px-4', indent && 'pl-8 md:pl-10', className)}>
      <span className="flex size-4 shrink-0 items-center justify-center">
        {work ? <StatusIcon work={work} size={13} /> : <KindIcon kind={e.kind} className="size-3.5 text-ink-3" />}
      </span>
      <EntityLink id={e.id} className="flex min-w-0 flex-1 items-baseline gap-2 no-underline hover:underline">
        {id && <span className="shrink-0 font-mono text-[12px] text-ink-2">{id}</span>}
        {e.title !== id && <span className="min-w-0 truncate text-[13px] text-ink-1">{named ? `「${plainTitle(e.title)}」` : <RichTitle text={e.title} />}</span>}
      </EntityLink>
      {badges && <span className="flex shrink-0 items-center gap-1.5 max-sm:hidden">{badges}</span>}
      {meta !== undefined && meta !== null && <span className="tabular shrink-0 text-xs text-ink-3">{meta}</span>}
      {lineDoc && line && (
        <Link
          to={entityHref(lineDoc, { lines: { start: line, end: e.src?.endLine } })}
          className="tabular inline-flex h-7 shrink-0 items-center rounded px-1 font-mono text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:h-9"
          title={`在文档中高亮第 ${line} 行`}
        >
          L{line}
        </Link>
      )}
    </div>
  );
}
