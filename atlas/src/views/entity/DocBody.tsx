// The rendered document of an entity page (ADR, record, document): a header bar with the path,
// size, history and the pinned GitHub link; the text with `?lines=a-b` highlighted and `#anchor`
// scrolled to; a table of contents (rail children on wide screens, a sheet on narrow ones, opened
// from the section actions or a floating button while the document is on screen).
//
// Long documents render progressively in chunks cut at headings (docChunks.ts): the chunks up to
// the `#anchor` or `?lines=` target first, the rest one per idle slot, each skipped by the browser
// while off screen (content-visibility, src/index.css) except the target's chunk, laid out at once
// so that the scroll to the target lands on it. Documents whose tables are wider than the
// column offer 宽版 (`?wide=1`): the page drops its right rail so the tables get its width.

import { ListTree, Maximize2, Minimize2 } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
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
import { useMediaQuery } from '@/lib/media';
import { chunkClasses, chunkOf, docChunks, type DocChunk } from './docChunks';
import { hashId, useProgressiveCount } from './progressive';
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
  const [params, setParams] = useSearchParams();
  const highlight = useMemo(() => parseLines(params.get('lines')), [params]);
  const ready = text.value !== undefined;
  // Headings and #d15-style anchors: scroll once the text is there (highlight scrolls itself).
  useHashScroll(ready, !!highlight);
  const [tocOpen, setTocOpen] = useState(false);
  const toc = useMemo(() => doc.headings.filter(h => h.depth >= 2 && h.depth <= 3 && h.anchor), [doc.headings]);
  const jump = useJump();
  const sha = doc.src?.sha ?? entity.src?.sha;
  // The rail (and so 宽版) exists from lg; below it the strip and the 目录 sheet stand in.
  const desktop = useMediaQuery('(min-width: 1024px)');
  const cardRef = useRef<HTMLDivElement>(null);
  const wideTables = useWideTables(cardRef, ready);
  const wide = params.get('wide') === '1';
  const setWide = (on: boolean) => {
    // The column changes width and every block reflows: keep the block at the top of the screen
    // where it was (the browser's own scroll anchoring loses it in the long, partly skipped text).
    const keep = topBlock(cardRef.current);
    setParams(p => {
      const n = new URLSearchParams(p);
      if (on) n.set('wide', '1');
      else n.delete('wide');
      return n;
    }, { replace: true, preventScrollReset: true });
    if (keep) {
      const restore = () => {
        if (!keep.el.isConnected) return;
        const d = keep.el.getBoundingClientRect().top - keep.top;
        if (Math.abs(d) > 1) window.scrollBy(0, d);
      };
      requestAnimationFrame(() => requestAnimationFrame(restore));
      for (const ms of [150, 400]) window.setTimeout(restore, ms);
    }
  };
  const onScreen = useOnScreen(cardRef);

  return (
    <PageSection
      id={id}
      title={title}
      description={description}
      className={className}
      actions={
        <>
          {desktop && (wideTables > 0 || wide) && (
            <Button
              variant="secondary"
              size="sm"
              aria-pressed={wide}
              onClick={() => setWide(!wide)}
              title={wide ? '恢复右侧导航栏' : `${wideTables} 张表格宽于正文栏：收起右侧导航栏，让表格用满页面宽度`}
              data-testid="doc-wide"
            >
              {wide ? <Minimize2 /> : <Maximize2 />}
              {wide ? '标准宽度' : '宽版'}
            </Button>
          )}
          {toc.length > 1 && (
            <Button variant="secondary" size="sm" className="lg:hidden max-md:h-11" onClick={() => setTocOpen(true)}>
              <ListTree />
              目录
            </Button>
          )}
        </>
      }
    >
      <Card ref={cardRef} className="min-w-0 px-4 py-5 md:px-8 md:py-7">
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
        {ready && <ChunkedMarkdown text={text.value!} doc={doc} sha={sha} highlight={highlight} />}
        {text.status === 'ready' && !ready && <p className="text-[13px] text-ink-3">数据包中没有这份文档的正文。</p>}
      </Card>
      {toc.length > 1 && !desktop && onScreen && !tocOpen && (
        <Button
          variant="secondary"
          size="touch"
          aria-label="打开文档目录"
          onClick={() => setTocOpen(true)}
          className="fixed bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.75rem)] right-4 z-20 rounded-full shadow-pop md:bottom-6"
          data-testid="doc-toc-fab"
        >
          <ListTree />
        </Button>
      )}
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

/**
 * Number of rendered tables wider than the document column. Read from the width the table sets for
 * itself (`--md-tw`, table.tsx) against the column, so no table is laid out to measure it (off-screen
 * chunks stay skipped); counted after the text settles and when the column changes width.
 */
function useWideTables(ref: React.RefObject<HTMLElement | null>, ready: boolean): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const box = ref.current;
    if (!ready || !box) return;
    let raf = 0;
    const count = () => {
      const width = box.querySelector<HTMLElement>('.md')?.clientWidth ?? 0;
      if (!width) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      let k = 0;
      for (const t of box.querySelectorAll<HTMLElement>('table.md-t')) {
        const tw = parseFloat(t.style.getPropertyValue('--md-tw'));
        if (tw * rem > width + 8) k++;
      }
      setN(k);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(count);
    };
    // Again as the chunks of a long document mount, and whenever the column changes width.
    const timers = [400, 1500, 4000].map(ms => window.setTimeout(schedule, ms));
    let boxWidth = -1;
    const ro = new ResizeObserver(entries => {
      const w = Math.round(entries[entries.length - 1].contentRect.width);
      if (w !== boxWidth) {
        boxWidth = w;
        schedule();
      }
    });
    ro.observe(box);
    return () => {
      timers.forEach(t => window.clearTimeout(t));
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [ref, ready]);
  return n;
}

/** The first block of the document whose bottom is below the sticky bars, with its viewport top. */
function topBlock(box: HTMLElement | null): { el: Element; top: number } | undefined {
  if (!box) return undefined;
  const line = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 56) + 8;
  for (const el of box.querySelectorAll('.md > *')) {
    const r = el.getBoundingClientRect();
    if (r.bottom > line) return { el, top: r.top };
  }
  return undefined;
}

/** Whether any part of the element is on screen. */
function useOnScreen(ref: React.RefObject<HTMLElement | null>): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '-25% 0px -25% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return on;
}

// ------------------------------------------------------------------------------------------------
// Progressive rendering of long documents

const splitText = (s: string) => s.split(/\r?\n/);

/** The line a URL hash points at (a heading of the document), undefined when it names none. */
function hashLine(doc: Doc, hash: string): number | undefined {
  const id = hashId(hash);
  return id ? doc.headings.find(h => h.anchor === id)?.line : undefined;
}

function ChunkedMarkdown({ text, doc, sha, highlight }: { text: string; doc: Doc; sha?: string; highlight?: { start: number; end?: number } }) {
  const location = useLocation();
  const lines = useMemo(() => splitText(text), [text]);
  const chunks = useMemo(() => docChunks(lines, doc.headings), [lines, doc.headings]);
  const hashTarget = location.hash ? hashLine(doc, location.hash) : undefined;
  const target = highlight?.start ?? hashTarget;
  // First pass: every chunk up to the jump target (a hash that names no heading renders all).
  const first = useMemo(() => {
    if (chunks.length <= 1) return chunks.length;
    if (location.hash && hashTarget === undefined && !highlight) return chunks.length;
    return target !== undefined ? chunkOf(chunks, target) + 1 : 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chunks]);
  const count = useProgressiveCount(chunks.length, first);
  // The jump target's chunk is laid out even off screen, so the scroll to it lands (chunkClasses).
  const classes = useMemo(() => chunkClasses(chunks, target), [chunks, target]);

  if (chunks.length <= 1) {
    return <MarkdownView text={text} docPath={doc.path} sha={sha} headings={doc.headings} highlight={highlight} />;
  }
  const rest = chunks.slice(count).reduce((n, c) => n + c.chars, 0);
  return (
    <div className="md-chunks" data-chunks={chunks.length} data-rendered={count}>
      {chunks.slice(0, count).map((c, i) => (
        <Chunk key={c.start} lines={lines} chunk={c} doc={doc} sha={sha} className={classes[i]} highlight={highlight && highlight.start <= c.end && (highlight.end ?? highlight.start) >= c.start ? highlight : undefined} />
      ))}
      {/* Room for the chunks still to come, so the scrollbar does not jump as they mount. */}
      {rest > 0 && <div aria-hidden style={{ height: Math.min(200_000, Math.round(rest / 9)) }} />}
    </div>
  );
}

const Chunk = memo(function Chunk({ lines, chunk, doc, sha, className, highlight }: { lines: string[]; chunk: DocChunk; doc: Doc; sha?: string; className: string; highlight?: { start: number; end?: number } }) {
  const text = useMemo(() => lines.slice(chunk.start - 1, chunk.end).join('\n'), [lines, chunk]);
  return (
    <MarkdownView
      text={text}
      lineOffset={chunk.start - 1}
      docPath={doc.path}
      sha={sha}
      headings={doc.headings}
      highlight={highlight}
      className={className}
    />
  );
});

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
