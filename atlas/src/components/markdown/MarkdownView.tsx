// MarkdownView: renders casxi-build Markdown in-site.
//
// - The parse layer's syntax (parse/syntax.ts: GFM tables, task lists, `$…$` math), math typeset by
//   rehype-katex; `<br>` in cells is a line break
//   while raw HTML stays disabled (it renders as text).
// - Heading ids equal GitHub's anchors (the Doc's heading list when given, else github-slugger).
// - Relative links to .md files → in-site routes (/e/<path>#anchor) resolved against `docPath`;
//   other relative files → GitHub at the pinned commit; external links open in a new tab.
// - Entity references in text (and inline code that is exactly an ID) become EntityChips; a ledger reference
//   (`台账#<seq>`, a pinned line of the export) links to its line on the `ledger` branch when the bundle read one.
// - The switched projects (koine/0.3/A05/T02 D3; src/lib/ledger.ts): a link naming a finding into the register of a
//   switched project's pointer page goes to the finding's entry; on a closed koine stage's page the rows of the
//   findings the ledger imported are marked 在台账.
// - Block elements carry data-line / data-line-end (source lines); `highlight` marks a line range
//   and scrolls it into view.
// - Tables size their columns to the content, scroll sideways in their own box, pin a narrow
//   first column on wide screens and clamp very long cells (展开本行 / 全部展开); see table.tsx.
// - `inline` renders a table cell or short snippet without block wrappers, in the surrounding type.
// - Size, leading and ink utilities in `className` win over the `.md` rules (they sit in the
//   components cascade layer, src/index.css and markdown.css).

import 'katex/dist/katex.min.css';
import './markdown.css';
import { memo, useDeferredValue, useEffect, useMemo, useRef, type ComponentProps, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import { Link, useLocation } from 'react-router';
import rehypeKatex from 'rehype-katex';
import type { Doc } from '@shared/model';
import { entityHref, statusAt, stripFrontMatter, useAtlas, useUi, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { pathUrl } from '@/lib/github';
import { findingRelink, inLedgerMark, ledgerRefHref } from '@/lib/ledger';
import { scanRefs } from '@shared/ids';
import { EntityChip } from '../EntityChip';
import { rehypeLines, remarkBr, remarkEntityRefs, remarkHeadingIds, remarkLinks, remarkRowMarks, type LinkTarget } from './plugins';
import { MdTable, MdTd, MdTr } from './table';
import { remarkSyntax } from '../../../parse/syntax.ts';

export interface MarkdownViewProps {
  text: string;
  /** casxi-build path of the document the text comes from (relative links resolve against it). */
  docPath?: string;
  /** Repository key and commit of the document (for links to non-Markdown files). */
  repo?: string;
  sha?: string;
  /** Line number in the source document of the line before `text` (for section excerpts). */
  lineOffset?: number;
  /** Source lines to highlight (document line numbers). */
  highlight?: { start: number; end?: number };
  /** Scroll the first highlighted block into view after rendering (default: when highlighting). */
  scrollToHighlight?: boolean;
  /** Authoritative heading anchors (from the extracted Doc). */
  headings?: Doc['headings'];
  /** Render as inline content (table cells, short snippets). */
  inline?: boolean;
  /** Turn entity references into chips (default true). */
  linkRefs?: boolean;
  className?: string;
}

const isExternal = (url: string) => /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//');

function normalizePath(p: string): string {
  const out: string[] = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') out.pop();
    else out.push(seg);
  }
  return out.join('/') + (p.endsWith('/') ? '/' : '');
}

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function makeLinkRewriter(atlas: Atlas, docPath: string | undefined, repo: string, sha: string | undefined) {
  return (url: string, text?: string): LinkTarget | undefined => {
    if (!url || isExternal(url)) return undefined;
    const hashAt = url.indexOf('#');
    const pathPart = hashAt >= 0 ? url.slice(0, hashAt) : url;
    const anchor = hashAt >= 0 ? safeDecode(url.slice(hashAt + 1)) : undefined;
    let target: string;
    if (!pathPart) {
      if (!docPath) return undefined;
      target = docPath;
    } else if (pathPart.startsWith('/')) {
      target = normalizePath(safeDecode(pathPart.slice(1)));
    } else {
      const dir = docPath ? docPath.split('/').slice(0, -1).join('/') : '';
      target = normalizePath(safeDecode(dir ? `${dir}/${pathPart}` : pathPart));
    }
    if (/\.md$/i.test(target)) {
      // A link naming a finding into the register of a switched project's pointer page goes to the finding's entry.
      const finding = text ? scanRefs(text).find(r => r.kind === 'finding' && atlas.byId.has(r.id))?.id : undefined;
      const relinked = findingRelink(target, anchor, finding, atlas.core.ledger);
      if (relinked) return { href: entityHref(relinked), internal: true };
      const id = atlas.entityByPath.get(target)?.id ?? target;
      return { href: entityHref(id, { anchor: anchor || undefined }), internal: true };
    }
    const dir = target.endsWith('/') || !/\.[A-Za-z0-9]+$/.test(target.split('/').pop() ?? '');
    let href = pathUrl(repo, sha, target, atlas.repos, dir);
    if (anchor) href += `#${encodeURIComponent(anchor)}`;
    return { href, internal: false };
  };
}

type AnyProps = ComponentProps<'a'> & { node?: unknown; 'data-internal'?: string };

function HeadingAnchor({ id }: { id?: string }) {
  const location = useLocation();
  if (!id) return null;
  return (
    <Link className="md-anchor" to={{ pathname: location.pathname, search: location.search, hash: `#${encodeURIComponent(id)}` }} aria-label="本节链接">
      #
    </Link>
  );
}

function heading(Tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') {
  return function H({ node: _node, children, ...props }: ComponentProps<'h1'> & { node?: unknown }) {
    return (
      <Tag {...props}>
        {children}
        <HeadingAnchor id={props.id} />
      </Tag>
    );
  };
}

const BLOCK_COMPONENTS: Components = {
  a({ node: _node, href = '', children, ...props }: AnyProps) {
    const internal = props['data-internal'] === '1' || href.startsWith('/e/');
    delete props['data-internal'];
    if (internal) {
      return (
        <Link to={href} {...props}>
          {children}
        </Link>
      );
    }
    if (href.startsWith('#')) return <a href={href} {...props}>{children}</a>;
    return (
      <a href={href} target="_blank" rel="noreferrer" {...props}>
        {children}
      </a>
    );
  },
  table: MdTable as Components['table'],
  tr: MdTr as Components['tr'],
  td: MdTd as Components['td'],
  input({ node: _node, ...props }) {
    return <input {...props} disabled />;
  },
  h1: heading('h1'),
  h2: heading('h2'),
  h3: heading('h3'),
  h4: heading('h4'),
  h5: heading('h5'),
  h6: heading('h6'),
};

function EntityRef(props: Record<string, unknown>) {
  const id = String(props['data-id'] ?? '');
  const label = String(props['data-label'] ?? id);
  const code = props['data-code'] === '1';
  // Under a past as-of day the state icon is that day's (when the entity has a status history).
  const atlas = useAtlas();
  const asOf = useUi(s => s.asOf);
  const at = asOf ? statusAt(atlas.get(id), asOf) : undefined;
  const work = at?.exists ? at.work : undefined;
  return (
    <EntityChip
      id={id}
      label={code ? undefined : label}
      showTitle={false}
      statusIcon={!at || !!work}
      work={work}
      result={work ? at?.result : undefined}
      size="sm"
      className={code ? '' : 'font-normal'}
    />
  );
}

const REF_COMPONENTS = { 'entity-ref': EntityRef } as unknown as Components;

const INLINE_COMPONENTS: Components = {
  ...BLOCK_COMPONENTS,
  p({ node: _node, ...props }) {
    return <span {...props} />;
  },
};

export const MarkdownView = memo(function MarkdownView({
  text, docPath, repo = 'casxi-build', sha, lineOffset = 0, highlight, scrollToHighlight, headings, inline,
  linkRefs = true, className,
}: MarkdownViewProps) {
  const atlas = useAtlas();
  const ref = useRef<HTMLDivElement>(null);
  const body = useMemo(() => (lineOffset === 0 ? stripFrontMatter(text).body : text), [text, lineOffset]);
  const hl = highlight ? { start: highlight.start, end: highlight.end ?? highlight.start } : undefined;
  const hlKey = hl ? `${hl.start}-${hl.end}` : '';

  const remarkPlugins = useMemo(() => {
    const anchors = headings?.length ? new Map(headings.map(h => [h.line, h.anchor])) : undefined;
    const rewrite = makeLinkRewriter(atlas, docPath, repo, sha ?? atlas.repos.get(repo)?.head);
    const resolve = (id: string) => atlas.byId.has(id) || atlas.docs.has(id);
    const ledgerHref = (id: string) => ledgerRefHref(id, atlas.core.ledger, atlas.repos);
    // A closed koine stage's page: the rows of the findings the ledger imported are marked 在台账 (OD-D248 question 6).
    const mark = (cell: string) => {
      const id = inLedgerMark(docPath, cell, atlas.core.ledger);
      return id && atlas.byId.has(id) ? { href: entityHref(id), label: '在台账' } : undefined;
    };
    return [
      ...remarkSyntax,
      remarkBr,
      [remarkHeadingIds, { lineOffset, anchors }],
      [remarkLinks, { rewrite }],
      ...(atlas.core.ledger?.closedStageFindings ? [[remarkRowMarks, { mark }]] : []),
      ...(linkRefs ? [[remarkEntityRefs, { resolve, ledgerHref }]] : []),
    ] as NonNullable<ComponentProps<typeof Markdown>['remarkPlugins']>;
  }, [atlas, docPath, repo, sha, lineOffset, headings, linkRefs]);

  const rehypePlugins = useMemo(
    () =>
      [[rehypeLines, { lineOffset, highlight: hlKey ? hl : undefined }], [rehypeKatex, { strict: 'ignore' }]] as NonNullable<
        ComponentProps<typeof Markdown>['rehypePlugins']
      >,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lineOffset, hlKey],
  );

  const components = useMemo(() => ({ ...(inline ? INLINE_COMPONENTS : BLOCK_COMPONENTS), ...REF_COMPONENTS }), [inline]);

  const shouldScroll = scrollToHighlight ?? !!hl;
  const seen = useRef(atlas);
  useEffect(() => {
    // Lines that moved because the page went over to new data are not lines the reader asked for.
    const moved = seen.current !== atlas;
    seen.current = atlas;
    if (moved || !shouldScroll || !hlKey) return;
    const raf = requestAnimationFrame(() => {
      const el = ref.current?.querySelector<HTMLElement>('.md-hl');
      if (el) scrollIntoNearest(el);
    });
    return () => cancelAnimationFrame(raf);
  }, [shouldScroll, hlKey, docPath, atlas]);

  const latest = useMemo(() => ({
    atlas, of: `${docPath} ${hlKey}`,
    md: (
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {body}
      </Markdown>
    ),
  }), [atlas, docPath, hlKey, remarkPlugins, rehypePlugins, components, body]);
  // Each new data gives all links and references anew, in a long document hundreds of milliseconds of work: what the reader has
  // in front of them stays until React has made that in pieces. What the reader opens is drawn at once.
  const last = useDeferredValue(latest);
  const md: ReactNode = last.atlas !== atlas && last.of === latest.of ? last.md : latest.md;
  if (inline) {
    return (
      <span ref={ref as unknown as React.Ref<HTMLSpanElement>} className={cn('md md-inline', className)}>
        {md}
      </span>
    );
  }
  return (
    <div ref={ref} className={cn('md', className)}>
      {md}
    </div>
  );
});

/** Scroll the nearest scrollable ancestor (or the window) so `el` sits in the upper third. */
function scrollIntoNearest(el: HTMLElement) {
  let p: HTMLElement | null = el.parentElement;
  while (p && p !== document.body) {
    const s = getComputedStyle(p);
    if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) {
      const top = el.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop;
      p.scrollTo({ top: Math.max(0, top - p.clientHeight / 3) });
      return;
    }
    p = p.parentElement;
  }
  const top = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, top - window.innerHeight / 3) });
}
