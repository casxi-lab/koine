// Source excerpt of one fact in a casxi-build document, built on the generic excerpt logic
// (sectionRange + sliceLines + MarkdownView with the fact's lines highlighted), with two
// additions for table rows: the excerpt sits in its own scroll box that scrolls to the
// highlighted row (never the page), and a row can be read transposed ("逐列": header → cell).

import { FileText, Rows3, TableProperties } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SourceLink } from '@/components/SourceLink';
import { buttonVariants } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import { entityHref, sectionRange, sliceLines, useAtlas, useDocText } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { splitRow, tableHeaderOf } from './model';
import { Clamp } from './ui';

export interface SourceExcerptProps {
  docId: EntityId;
  line: number;
  endLine?: number;
  /** Shown above the excerpt (e.g. "计划行"). */
  label?: ReactNode;
  defaultMode?: 'section' | 'row';
  className?: string;
  /** Max height of the scroll box (CSS length). */
  maxHeight?: string;
}

export function SourceExcerpt({ docId, line, endLine = line, label, defaultMode, className, maxHeight = '30rem' }: SourceExcerptProps) {
  const atlas = useAtlasAt();
  const doc = atlas.docs.get(docId) ?? atlas.docFor(docId);
  const text = useDocText(doc?.id ?? docId);
  const lines = { start: line, end: endLine };
  const body = text.value;
  const range = useMemo(() => (body ? sectionRange(body, doc?.headings, line, endLine) : undefined), [body, doc?.headings, line, endLine]);
  const row = useMemo(() => {
    if (!body) return undefined;
    const src = body.split(/\r?\n/)[line - 1] ?? '';
    if (!src.trim().startsWith('|')) return undefined;
    const head = tableHeaderOf(body, line);
    const cells = splitRow(src);
    if (!head || head.length === 0) return undefined;
    return { cells: head.map((h, i) => ({ head: h, cell: cells[i] ?? '' })), long: src.length > 480 };
  }, [body, line]);
  const [picked, setMode] = useState<'section' | 'row' | undefined>(defaultMode);
  // Long rows (plan rows carry every criterion) read better transposed; short ones in their table.
  const mode = picked ?? (row?.long ? 'row' : 'section');
  const effective = mode === 'row' && !row ? 'section' : mode;
  const box = useRef<HTMLDivElement>(null);

  // Scroll the box (not the page) so the highlighted block sits near the top third. Not where it moved because the page went over
  // to new data: the reader stays where they are.
  const data = useAtlas(), seen = useRef(data), ready = !!body;
  useEffect(() => {
    const moved = seen.current !== data;
    seen.current = data;
    if (moved || effective !== 'section' || !ready) return;
    const raf = requestAnimationFrame(() => {
      const el = box.current;
      const hl = el?.querySelector<HTMLElement>('.md-hl');
      if (!el || !hl) return;
      const top = hl.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop;
      el.scrollTop = Math.max(0, top - el.clientHeight / 4);
    });
    return () => cancelAnimationFrame(raf);
  }, [effective, ready, doc?.id, line, data]);

  if (!doc) return <p className="text-[13px] text-ink-3">数据包中没有这份文档。</p>;
  const src = doc.src ? { ...doc.src, path: doc.path, line, endLine } : undefined;

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
        {label && <span className="text-[13px] font-medium text-ink-1">{label}</span>}
        <Link to={entityHref(doc.id, { lines })} className="min-w-0 break-all font-mono text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
          {doc.path}
        </Link>
        <span className="tabular text-xs text-ink-3">
          第 {line}
          {endLine !== line ? `–${endLine}` : ''} 行
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          {row && (
            <SegmentedControl
              size="sm"
              aria-label="原文视图"
              value={effective}
              onChange={setMode}
              options={[
                { value: 'row', label: <><Rows3 />逐列</>, title: '逐列阅读本行' },
                { value: 'section', label: <><TableProperties />本节</>, title: '本节原文（高亮本行）' },
              ]}
            />
          )}
          <Link to={entityHref(doc.id, { lines })} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'max-md:size-11 max-md:px-0')} title="在文档页打开">
            <FileText />
            <span className="max-md:hidden">文档页</span>
          </Link>
          {src && <SourceLink src={src} label="GitHub" className="max-md:min-h-11" />}
        </span>
      </div>
      <div
        ref={box}
        className="scrollbar-thin min-w-0 overflow-auto rounded-xl border border-line bg-surface px-4 py-3.5 md:px-5"
        style={effective === 'section' ? { maxHeight } : undefined}
        tabIndex={0}
        aria-label={`${doc.path} 第 ${line} 行附近的原文`}
      >
        {text.status === 'loading' && (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
        )}
        {text.status === 'error' && <p className="text-[13px] text-ink-3">文档正文未加载：{text.error?.message}</p>}
        {body !== undefined && effective === 'section' && range && (
          <MarkdownView
            text={sliceLines(body, range)}
            lineOffset={range.start - 1}
            docPath={doc.path}
            sha={doc.src?.sha}
            headings={doc.headings}
            highlight={lines}
            scrollToHighlight={false}
            className="text-[13px]"
          />
        )}
        {body !== undefined && effective === 'row' && row && (
          <div className="md">
          <dl
            className="md-hl flex flex-col divide-y divide-line rounded-md py-1 pl-3 pr-1"
            data-line={line}
            style={{ background: 'color-mix(in oklab, var(--st-warning) 7%, transparent)' }}
          >
            {row.cells.map((r, i) => (
              <div key={i} className="grid gap-1 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-xs font-medium text-ink-3">
                  <MarkdownView text={r.head} inline linkRefs={false} />
                </dt>
                <dd className="min-w-0 text-[13px] leading-relaxed text-ink-1">
                  {r.cell ? (
                    <Clamp lines={8}>
                      <MarkdownView text={r.cell} inline docPath={doc.path} sha={doc.src?.sha} />
                    </Clamp>
                  ) : (
                    <span className="text-ink-3">—</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          </div>
        )}
        {text.status === 'ready' && body === undefined && <p className="text-[13px] text-ink-3">数据包中没有这份文档的正文。</p>}
      </div>
    </div>
  );
}
