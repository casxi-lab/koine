// Building blocks of the entity pages (ADR, decision, finding, owner decision, record, document,
// PR and the small kinds): sections with anchors, dense facts, clamped text, copy-link buttons,
// time stamps with their PR and commit, and repository labels.

import { Check, ExternalLink, Link2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import type { EntityId, Time } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { Tooltip } from '@/components/ui/tooltip';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { formatTime, shortSha } from '@/lib/format';
import { commitUrl } from '@/lib/github';
import { projectColor } from '@/lib/tokens';
import { StateChip } from '@/views/asof-ui';

/** Expands a small text control's hit area to ≥44 px tall without changing its layout. */
// Invisible hit area around small text controls: 12 px above and below with a mouse, 14 px on
// touch screens so a 16 px line reaches 44 px.
export const HIT = "relative after:absolute after:-inset-x-1.5 after:-inset-y-3 pointer-coarse:after:-inset-y-3.5 after:content-['']";

/** scroll-margin that clears the top bar (and the section strip below lg). */
export const SCROLL_MT = 'scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]';

// ------------------------------------------------------------------------------------------------
// Sections

export function PageSection({
  id, title, count, description, actions, children, className,
}: {
  id: string;
  title: ReactNode;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn('min-w-0', SCROLL_MT, className)}>
      <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="flex items-center gap-2 text-[15px] font-semibold text-ink-1">
            {title}
            {count !== undefined && <span className="tabular text-xs font-normal text-ink-3">{count}</span>}
          </h2>
          {description && <div className="mt-0.5 text-[13px] leading-relaxed text-ink-2">{description}</div>}
        </div>
        {actions && <div className="flex min-w-0 max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** A labelled group inside a section ("修订 3"). */
export function SubHead({ children, count, className }: { children: ReactNode; count?: number; className?: string }) {
  return (
    <div className={cn('mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-3', className)}>
      {children}
      {count !== undefined && <span className="tabular font-normal">{count}</span>}
    </div>
  );
}

export function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[13px] leading-relaxed text-ink-3', className)}>{children}</p>;
}

/** Card-like surface used for metadata panels. */
export function Panel({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'aside' }) {
  return <As className={cn('min-w-0 rounded-xl border border-line bg-surface', className)}>{children}</As>;
}

// ------------------------------------------------------------------------------------------------
// Facts

export interface FactItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** Span both columns of the grid. */
  wide?: boolean;
  hint?: string;
}

/**
 * Dense label/value grid (metadata panels). Two columns of facts on wide panels, one on phones;
 * labels stay in muted ink, values in primary ink.
 */
export function FactGrid({ items, className, columns = 2 }: { items: FactItem[]; className?: string; columns?: 1 | 2 }) {
  const shown = items.filter(i => i.value !== null && i.value !== undefined && i.value !== false && i.value !== '');
  if (shown.length === 0) return null;
  // Rows of the two-column layout (a wide item takes a row of its own), so the last row drops its rule.
  const rowOf: number[] = [];
  let row = 0;
  let col = 0;
  for (const it of shown) {
    if (it.wide && col > 0) {
      row++;
      col = 0;
    }
    rowOf.push(row);
    if (it.wide || col === 1) {
      row++;
      col = 0;
    } else {
      col = 1;
    }
  }
  const lastRow = rowOf[rowOf.length - 1];
  return (
    <dl className={cn('grid min-w-0 grid-cols-1 gap-x-6', columns === 2 && 'md:grid-cols-2', className)}>
      {shown.map((it, i) => (
        <div
          key={it.key}
          className={cn(
            'grid min-w-0 grid-cols-[5.25rem_minmax(0,1fr)] items-baseline gap-2.5 border-b border-line py-2.5 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-3',
            it.wide && 'md:col-span-2',
            i === shown.length - 1 && 'border-b-0',
            columns === 2 && rowOf[i] === lastRow && 'md:border-b-0',
          )}
        >
          <dt className="text-xs text-ink-3" title={it.hint}>
            {it.label}
          </dt>
          <dd className="min-w-0 text-[13px] leading-relaxed text-ink-1 [overflow-wrap:anywhere] [&>*]:max-w-full">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Small label + value pair for header strips. */
export function Fact({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-xs', className)}>
      <span className="shrink-0 text-ink-3">{label}</span>
      <span className="min-w-0 text-ink-1">{children}</span>
    </span>
  );
}

/** Wrapped list of entity chips (deduplicated, in order). */
export function ChipRow({
  ids, statusIcon = true, showTitle, empty, max = 80, className,
}: { ids: EntityId[]; statusIcon?: boolean; showTitle?: boolean; empty?: ReactNode; max?: number; className?: string }) {
  const uniq = [...new Set(ids)];
  if (uniq.length === 0) return empty ? <span className="text-[13px] text-ink-3">{empty}</span> : null;
  const shown = uniq.slice(0, max);
  return (
    <span className={cn('flex min-w-0 flex-wrap gap-1', className)}>
      {shown.map(id => (
        <StateChip key={id} id={id} size="sm" statusIcon={statusIcon} showTitle={showTitle} />
      ))}
      {uniq.length > shown.length && <span className="text-xs text-ink-3">等 {uniq.length} 项</span>}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// Clamp

/** Clamp content to `lines` lines; a 展开 / 收起 toggle appears only when it overflows. */
export function Clamp({
  lines = 4, children, className, contentClassName, defaultOpen = false,
}: { lines?: number; children: ReactNode; className?: string; contentClassName?: string; defaultOpen?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    // Measured by the ResizeObserver (its first call comes after layout), not synchronously here:
    // a read in the layout effect would force a layout per clamp while a page mounts.
    const check = () => setOver(el.scrollHeight > el.clientHeight + 2);
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, children]);
  return (
    <div className={cn('min-w-0', className)}>
      <div
        ref={ref}
        className={cn(contentClassName, !open && over && 'clamp-fade')}
        style={open ? undefined : { display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {children}
      </div>
      {(over || open) && (
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className={cn(HIT, 'mt-1 text-xs font-medium text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1')}
        >
          {open ? '收起' : '展开'}
        </button>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Copy link

/** Copy the page URL with `#anchor` (deep link to a decision or section). */
export function CopyLinkButton({ anchor, label = '复制链接', className }: { anchor: string; label?: string; className?: string }) {
  const location = useLocation();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1400);
    return () => clearTimeout(t);
  }, [done]);
  const copy = async () => {
    const url = `${window.location.origin}${location.pathname}${location.search}#${encodeURIComponent(anchor)}`;
    try {
      await navigator.clipboard.writeText(url);
      setDone(true);
    } catch {
      // Clipboard denied (insecure context): put the anchor in the address bar instead.
      window.history.replaceState(window.history.state, '', `${location.pathname}${location.search}#${encodeURIComponent(anchor)}`);
      setDone(true);
    }
  };
  return (
    <Tooltip content={done ? '已复制' : label}>
      <button
        type="button"
        onClick={copy}
        aria-label={`${label}：#${anchor}`}
        className={cn(
          'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-wash hover:text-ink-1 max-md:size-11',
          className,
        )}
      >
        {done ? <Check className="size-3.5" aria-hidden /> : <Link2 className="size-3.5" aria-hidden />}
        <span className="sr-only" aria-live="polite">
          {done ? '已复制' : ''}
        </span>
      </button>
    </Tooltip>
  );
}

// ------------------------------------------------------------------------------------------------
// Time stamps, commits, repositories

/** "2026-11-10 16:38 · casxi-build#295 · 6572deb↗" — when, by which PR, at which commit. */
export function Stamp({
  t, pr, commit, repo = 'casxi-build', className, showTime = true,
}: { t?: Time; pr?: EntityId; commit?: string; repo?: string; className?: string; showTime?: boolean }) {
  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs', className)}>
      {showTime && t && <span className="tabular text-ink-2">{formatTime(t)}</span>}
      {pr && <EntityChip id={pr} size="sm" showTitle={false} />}
      {commit && <CommitLink repo={repo} sha={commit} />}
    </span>
  );
}

export function CommitLink({ repo, sha, className }: { repo: string; sha: string; className?: string }) {
  const atlas = useAtlasAt();
  const full = /^[0-9a-f]{40}$/.test(sha);
  return (
    <a
      href={commitUrl(repo, sha, atlas.repos)}
      target="_blank"
      rel="noreferrer"
      className={cn('inline-flex min-h-6 items-center gap-0.5 font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1', className)}
      title={`${repo} 提交 ${sha}${full ? '' : '（短 SHA，按写明的取）'}`}
    >
      {shortSha(sha)}
      <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}

const REPO_PROJECT: Record<string, string> = { 'casxi-build': 'build', 'casxi-system': 'system', 'casxi-cas': 'cas' };
export const repoProject = (repo: string) => REPO_PROJECT[repo] ?? repo;

/** Repository label: the owning project's hue stripe + the repository name (never hue alone). */
export function RepoTag({ repo, className }: { repo: string; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center gap-1 rounded border border-line bg-surface pl-1 pr-1.5 text-[11px] text-ink-2', className)}>
      <span aria-hidden className="h-2.5 w-[3px] rounded-full" style={{ background: projectColor(repoProject(repo)) }} />
      {repo}
    </span>
  );
}

/** A path with break opportunities after each "/" (long paths wrap at segments). */
export function BreakPath({ path }: { path: string }) {
  const parts = path.split('/');
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && (
            <>
              /<wbr />
            </>
          )}
        </span>
      ))}
    </>
  );
}

/** Small count pill used in tab and filter labels. */
export function CountPill({ n, className }: { n: number; className?: string }) {
  return <span className={cn('tabular rounded bg-wash-strong px-1 text-[11px] font-normal leading-4 text-ink-2', className)}>{n}</span>;
}
