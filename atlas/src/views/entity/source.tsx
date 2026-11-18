// Shared sections of the row-like entity pages (findings, owner decisions, decisions, stages,
// capabilities, scope items, samples): the source row in its document, and boxed lists of
// entity rows.

import { FileText, History } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Entity, EntityId } from '@shared/model';
import { SourceLink } from '@/components/SourceLink';
import { buttonVariants } from '@/components/ui/button';
import { entityHref, type Atlas } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { shortSha } from '@/lib/format';
import { SourceExcerpt } from '@/views/task/SourceExcerpt';
import { EntityLine } from './rows';
import { Muted, PageSection, Panel } from './ui';
import { VirtualRows } from './VirtualRows';

/**
 * True when the entity was read from the document text the bundle holds (same commit), so its
 * line numbers point into the in-site document. Rows deleted from a page keep the older commit.
 */
export function srcIsCurrent(atlas: Atlas, e: Entity): boolean {
  if (!e.src?.line) return false;
  const doc = atlas.docFor(e.id);
  if (!doc || doc.id === e.id) return false;
  return !doc.src?.sha || doc.src.sha === e.src.sha;
}

/** In-site document link for the header's 原文 button (only when the lines are current). */
export function headerDoc(atlas: Atlas, e: Entity): { id: EntityId; href?: { lines: { start: number; end?: number } } } | false {
  if (!srcIsCurrent(atlas, e)) return false;
  const doc = atlas.docFor(e.id)!;
  return { id: doc.id, href: { lines: { start: e.src!.line!, end: e.src!.endLine } } };
}

/** 原文: the entity's row in its document (excerpt, row read column by column), or — for rows no
 *  longer in the current document — the row at the commit it was last read from, on GitHub. */
export function SourceRowSection({
  entity: e, id = 'source', title = '原文', description, label,
}: { entity: Entity; id?: string; title?: string; description?: ReactNode; label?: ReactNode }) {
  const atlas = useAtlasAt();
  const doc = atlas.docFor(e.id);
  if (!e.src) return null;
  const current = srcIsCurrent(atlas, e);
  return (
    <PageSection id={id} title={title} description={description ?? (current ? '读取这一条的文档行（高亮），可在文档页看全文' : undefined)}>
      {current && e.src.line ? (
        <SourceExcerpt docId={doc!.id} line={e.src.line} endLine={e.src.endLine} label={label} />
      ) : (
        <Panel className="flex min-w-0 flex-col gap-2.5 px-4 py-3.5">
          <Muted className="flex items-start gap-2">
            <History className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              这一行已不在当前的 <span className="font-mono text-ink-2">{e.src.path}</span> 里；最后一次读到它是在提交{' '}
              <span className="font-mono text-ink-2">{shortSha(e.src.sha)}</span>
              {e.src.line ? `（第 ${e.src.line} 行）` : ''}。
            </span>
          </Muted>
          <div className="flex flex-wrap items-center gap-2">
            <SourceLink src={e.src} variant="button" label="在 GitHub 打开当时的这一行" />
            {doc && (
              <Link to={entityHref(doc.id, e.src.anchor ? { anchor: e.src.anchor } : {})} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'max-md:h-11')}>
                <FileText />
                当前文档
              </Link>
            )}
          </div>
        </Panel>
      )}
    </PageSection>
  );
}

/** A boxed list of entity rows (state icon, id, title, badges), virtualized when long. */
export function EntityRows({
  ids, badges, meta, empty, label, lineDoc, maxHeight,
}: {
  ids: EntityId[];
  badges?: (e: Entity) => ReactNode;
  meta?: (e: Entity) => ReactNode;
  empty?: ReactNode;
  label?: string;
  lineDoc?: (e: Entity) => EntityId | undefined;
  maxHeight?: string;
}) {
  const atlas = useAtlasAt();
  const items = [...new Set(ids)].map(id => atlas.get(id)).filter((e): e is Entity => !!e);
  // Not in the data at all, or (as of a past day) not listed yet on that day.
  const missing = [...new Set(ids)].filter(id => !atlas.get(id) && !atlas.absent.has(id));
  const notYet = [...new Set(ids)].filter(id => atlas.absent.has(id));
  if (items.length === 0 && missing.length === 0 && notYet.length === 0) return empty ? <Muted>{empty}</Muted> : null;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <VirtualRows
        items={items}
        getKey={e => e.id}
        estimate={44}
        threshold={30}
        maxHeight={maxHeight ?? '28rem'}
        label={label}
        className="divide-y divide-line"
        render={e => <EntityLine entity={e} badges={badges?.(e)} meta={meta?.(e)} lineDoc={lineDoc?.(e)} />}
      />
      {notYet.length > 0 && (
        <div className="border-t border-line px-4 py-2 text-xs text-ink-3 first:border-t-0">
          截至 {atlas.asOf} 尚未列入：<span className="font-mono">{notYet.join('、')}</span>
        </div>
      )}
      {missing.length > 0 && (
        <div className="border-t border-line px-4 py-2 text-xs text-ink-3 first:border-t-0">
          数据中没有：<span className="font-mono">{missing.join('、')}</span>
        </div>
      )}
    </div>
  );
}
