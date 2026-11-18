// EntityLink: an entity reference as a plain text link (titles in lists, table cells), with the
// same hover preview as EntityChip. Without children it shows the title (math rendered).

import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { entityHref, useAtlas, type HrefOptions } from '@/data';
import { cn } from '@/lib/cn';
import { displayId } from '@/lib/entity';
import { useCanHover } from '@/lib/media';
import { EntityPreview } from './EntityChip';
import { RichTitle } from './RichTitle';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './ui/hover-card';

export function EntityLink({
  id, children, className, preview = true, href,
}: { id: EntityId; children?: ReactNode; className?: string; preview?: boolean; href?: HrefOptions }) {
  const atlas = useAtlas();
  const e = atlas.get(id);
  const canHover = useCanHover();
  const content = children ?? (e ? <RichTitle text={e.title} /> : displayId(id));
  if (!e) return <span className={cn('text-ink-2', className)}>{content}</span>;
  const link = (
    <Link
      to={entityHref(e.id, href)}
      className={cn('text-ink-1 underline decoration-line-strong underline-offset-2 hover:decoration-ink-1', className)}
    >
      {content}
    </Link>
  );
  if (!preview || !canHover) return link;
  return (
    <HoverCard openDelay={400} closeDelay={120}>
      <HoverCardTrigger asChild>{link}</HoverCardTrigger>
      <HoverCardContent side="bottom" align="start">
        <EntityPreview entity={e} />
      </HoverCardContent>
    </HoverCard>
  );
}
