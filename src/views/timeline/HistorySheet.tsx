// Side panel (desktop) / bottom sheet (phone) with one entity's history, opened from the feed
// (?focus=<id>), with links to the entity page, the source document in-site and on GitHub.

import { ArrowUpRight, FileText } from 'lucide-react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { KindIcon } from '@/components/KindIcon';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { StatusBadge } from '@/components/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { entityHref, isDoc, useAtlas } from '@/data';
import { displayId, workOf } from '@/lib/entity';
import { KIND_LABEL } from '@/lib/labels';
import { RichTitle } from '@/components/RichTitle';
import { EntityTimeline } from './EntityTimeline';

export function HistorySheet({ id, onClose }: { id?: EntityId; onClose: () => void }) {
  const atlas = useAtlas();
  const e = id ? atlas.get(id) : undefined;
  const doc = e && !isDoc(e) ? atlas.docFor(e.id) : undefined;
  const work = workOf(e);
  return (
    <Sheet
      open={!!e}
      onOpenChange={o => !o && onClose()}
      title={
        e ? (
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="break-all font-mono text-xs font-normal text-ink-3">{displayId(e.id, e)}</span>
            <span className="[overflow-wrap:anywhere]"><RichTitle text={e.title} /></span>
          </span>
        ) : (
          '历史'
        )
      }
      description={
        e ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <KindIcon kind={e.kind} className="size-3.5" />
            {KIND_LABEL[e.kind]} 的历史
            {e.project && <ProjectBadge project={e.project} size="sm" />}
            {work && <StatusBadge work={work} size="sm" />}
          </span>
        ) : undefined
      }
    >
      {e && (
        <div className="flex min-w-0 flex-col gap-4" data-testid="history-sheet">
          <div className="flex flex-wrap gap-2">
            <Link to={entityHref(e.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              打开实体页 <ArrowUpRight />
            </Link>
            {doc && e.src && (
              <Link
                to={entityHref(doc.id, e.src.line ? { lines: { start: e.src.line, end: e.src.endLine } } : { anchor: e.src.anchor })}
                className={buttonVariants({ variant: 'secondary', size: 'sm' })}
              >
                <FileText /> 原文
              </Link>
            )}
            <SourceLink src={e.src} variant="button" />
          </div>
          <EntityTimeline id={e.id} limit={30} />
        </div>
      )}
    </Sheet>
  );
}
