// The rendered document of an entity page (ADR, record, document): a header bar with the path,
// size, history and the pinned GitHub link; the text with `?lines=a-b` highlighted and `#anchor`
// scrolled to; a table of contents (rail children on wide screens, a sheet on narrow ones).

import { ListTree } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Doc, Entity } from '@shared/model';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SourceLink } from '@/components/SourceLink';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { parseLines, useDocText } from '@/data';
import { cn } from '@/lib/cn';
import { formatBytes } from '@/lib/format';
import { useHashScroll, useJump, type NavSection } from './nav';
import { BreakPath, PageSection, Stamp } from './ui';

/** Headings of a document for the rail (h2, plus h3 when the document is not too long). */
export function docHeadings(doc: Doc | undefined): NonNullable<NavSection['children']> {
  if (!doc) return [];
  const h2 = doc.headings.filter(h => h.depth === 2);
  const h23 = doc.headings.filter(h => h.depth === 2 || h.depth === 3);
  const list = h23.length <= 28 ? h23 : h2.length <= 60 ? h2 : h2.slice(0, 60);
  return list.filter(h => h.anchor).map(h => ({ id: h.anchor, label: h.text.replace(/`/g, ''), depth: h.depth }));
}

export function DocBody({
  entity, doc, id = 'source', title = '原文', description, className,
}: { entity: Entity; doc: Doc; id?: string; title?: string; description?: React.ReactNode; className?: string }) {
  const text = useDocText(doc.id);
  const [params] = useSearchParams();
  const highlight = parseLines(params.get('lines'));
  const ready = text.value !== undefined;
  // Headings and #d15-style anchors: scroll once the text is there (highlight scrolls itself).
  useHashScroll(ready, !!highlight);
  const [tocOpen, setTocOpen] = useState(false);
  const toc = useMemo(() => doc.headings.filter(h => h.depth >= 2 && h.depth <= 3 && h.anchor), [doc.headings]);
  const jump = useJump();
  const sha = doc.src?.sha ?? entity.src?.sha;

  return (
    <PageSection
      id={id}
      title={title}
      description={description}
      className={className}
      actions={
        toc.length > 1 ? (
          <Button variant="secondary" size="sm" className="lg:hidden max-md:h-11" onClick={() => setTocOpen(true)}>
            <ListTree />
            目录
          </Button>
        ) : undefined
      }
    >
      <Card className="min-w-0 px-4 py-5 md:px-8 md:py-7">
        <div className="mb-5 flex flex-col gap-2 border-b border-line pb-3 text-xs text-ink-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
          <span className="min-w-0 font-mono text-ink-2 [overflow-wrap:anywhere]">
            <BreakPath path={doc.path} />
          </span>
          <span className="tabular">{formatBytes(doc.bytes)}</span>
          {doc.created && (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              创建 <Stamp t={doc.created.t} pr={doc.created.pr} />
            </span>
          )}
          {doc.lastChanged && doc.lastChanged.commit !== doc.created?.commit && (
            <span className="inline-flex flex-wrap items-center gap-1.5">
              最近修改 <Stamp t={doc.lastChanged.t} pr={doc.lastChanged.pr} />
            </span>
          )}
          {doc.src && (
            <SourceLink
              src={{ ...doc.src, line: highlight?.start, endLine: highlight?.end }}
              label={highlight ? '在 GitHub 打开这几行' : '在 GitHub 打开'}
              showRef
              className="sm:ml-auto"
            />
          )}
        </div>
        {text.status === 'loading' && <DocSkeleton />}
        {text.status === 'error' && <p className="text-[13px] text-ink-3">文档正文未加载：{text.error?.message}</p>}
        {ready && <MarkdownView text={text.value!} docPath={doc.path} sha={sha} headings={doc.headings} highlight={highlight} />}
        {text.status === 'ready' && !ready && <p className="text-[13px] text-ink-3">数据包中没有这份文档的正文。</p>}
      </Card>
      <Sheet open={tocOpen} onOpenChange={setTocOpen} title="目录" description={doc.title}>
        <nav aria-label="文档目录" className="flex flex-col pb-2">
          {toc.map(h => (
            <button
              key={`${h.line}-${h.anchor}`}
              type="button"
              onClick={() => {
                setTocOpen(false);
                // Let the drawer release the scroll lock before jumping.
                setTimeout(() => jump(h.anchor), 220);
              }}
              className={cn(
                'flex min-h-11 items-center border-b border-line text-left text-[14px] leading-snug text-ink-1 last:border-b-0',
                h.depth === 3 && 'pl-4 text-[13px] text-ink-2',
              )}
            >
              {h.text.replace(/`/g, '')}
            </button>
          ))}
        </nav>
      </Sheet>
    </PageSection>
  );
}

function DocSkeleton() {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true">
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}
