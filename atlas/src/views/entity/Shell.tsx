// Page frame of the entity pages: header, a sticky section strip (narrow) or rail (wide), the
// main column and an optional summary card under the rail.

import { ChevronRight, FileText } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Entity, EntityId, EntityKind, ProjectId } from '@shared/model';
import { KindIcon } from '@/components/KindIcon';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { SourceMark } from '@/components/SourceMark';
import { RichTitle } from '@/components/RichTitle';
import { buttonVariants } from '@/components/ui/button';
import { entityHref, useAtlas, type Atlas, type HrefOptions } from '@/data';
import { cn } from '@/lib/cn';
import { KIND_LABEL } from '@/lib/labels';
import { AsOfNote, StateChip } from '@/views/asof-ui';
import { SectionRail, SectionStrip, useJump, useScrollSpy, type NavSection } from './nav';

/** What most entity pages show under a past as-of day: documents and git facts do not change. */
const LATEST_NOTE = '这一页按最新数据显示（文档、合并与登记行不随日期回溯）；其中任务与里程碑的状态图标按当日。';

export function EntityShell({
  header, sections, aside, children, asOfNote = LATEST_NOTE,
}: {
  header: ReactNode;
  sections: NavSection[];
  aside?: ReactNode;
  children: ReactNode;
  /** What the page shows under a past as-of day (a small note under the header). */
  asOfNote?: ReactNode;
}) {
  const ids = useMemo(() => sections.flatMap(s => [s.id, ...(s.children ?? []).map(c => c.id)]), [sections]);
  const active = useScrollSpy(ids);
  const jump = useJump();
  // 宽版 (?wide=1, offered by DocBody when a document's tables are wider than the column): the rail
  // gives its width to the main column and the section strip stays on wide screens too.
  const [params] = useSearchParams();
  const wide = params.get('wide') === '1';
  return (
    <div className="flex min-w-0 flex-col gap-5" data-strip-wide={wide ? '' : undefined}>
      {header}
      <AsOfNote>{asOfNote}</AsOfNote>
      {sections.length > 1 && <SectionStrip sections={sections} active={active} onJump={jump} className={wide ? undefined : 'lg:hidden'} />}
      <div className={cn('grid min-w-0 gap-10 xl:gap-12', !wide && 'lg:grid-cols-[minmax(0,1fr)_13.5rem]')} data-layout={wide ? 'wide' : 'rail'}>
        <div className="flex min-w-0 flex-col gap-12">{children}</div>
        <aside className={wide ? 'hidden' : 'max-lg:hidden'} aria-label="本页导航">
          <div className="sticky top-[calc(var(--nav-h)+1.5rem)] flex max-h-[calc(100dvh-var(--nav-h)-3rem)] flex-col gap-5">
            {aside && <div className="shrink-0">{aside}</div>}
            <SectionRail sections={sections} active={active} onJump={jump} className="min-h-0" />
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Ancestors in the containment tree (without the project, which the project badge names). */
export function ancestors(atlas: Atlas, id: EntityId): Entity[] {
  const out: Entity[] = [];
  for (let p = atlas.parentOf.get(id), guard = 0; p && guard < 6; p = atlas.parentOf.get(p), guard++) {
    const e = atlas.get(p);
    if (e) out.unshift(e);
  }
  return out.filter(e => e.kind !== 'project');
}

export const actionBtn = cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'max-md:h-11 max-md:px-3');

export function EntityHeader({
  entity: e, kind, projects, kicker, title, badges, lead, actions, chain, children, doc,
}: {
  entity: Entity;
  kind?: EntityKind;
  /** Projects to badge (defaults to the entity's project). */
  projects?: (ProjectId | string)[];
  /** Short identifier shown above the title ("ADR-0036", "KD-72"). */
  kicker?: ReactNode;
  title?: ReactNode;
  badges?: ReactNode;
  lead?: ReactNode;
  actions?: ReactNode;
  /** Containment chain to show in the eyebrow (defaults to the atlas ancestors). */
  chain?: EntityId[];
  children?: ReactNode;
  /** In-site document link for the 原文 button (`false` to hide it). */
  doc?: { id: EntityId; href?: HrefOptions } | false;
}) {
  const atlas = useAtlas();
  const k = kind ?? e.kind;
  const long = (typeof title === 'string' ? title : e.title).length > 44;
  const ps = projects ?? (e.project ? [e.project] : []);
  const links = chain ?? ancestors(atlas, e.id).map(a => a.id);
  const docLink = doc === false ? undefined : doc ?? (e.src && atlas.docFor(e.id) && atlas.docFor(e.id)!.id !== e.id
    ? { id: atlas.docFor(e.id)!.id, href: e.src.line ? { lines: { start: e.src.line, end: e.src.endLine } } : undefined }
    : undefined);
  return (
    <header className="flex min-w-0 flex-col gap-3.5">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-ink-3">
        <span className="inline-flex items-center gap-1">
          <KindIcon kind={k} className="size-3.5" />
          {KIND_LABEL[k]}
        </span>
        {ps.map(p => (
          <ProjectBadge key={p} project={p} size="sm" />
        ))}
        {links.map(id => (
          <span key={id} className="inline-flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3 text-ink-3" aria-hidden />
            <StateChip id={id} size="sm" statusIcon />
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          {kicker && <div className="mb-1 font-mono text-[13px] font-medium text-ink-2">{kicker}</div>}
          <h1
            className={cn(
              'font-semibold leading-tight tracking-[-0.01em] text-ink-1 [overflow-wrap:anywhere]',
              long ? 'text-lg leading-snug md:text-xl' : 'text-xl md:text-2xl',
            )}
          >
            {title ?? <RichTitle text={e.title} />}
          </h1>
          {lead && <div className="mt-2 max-w-3xl text-[13px] leading-relaxed text-ink-2">{lead}</div>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
          {docLink && (
            <Link to={entityHref(docLink.id, docLink.href)} className={actionBtn}>
              <FileText />
              原文
            </Link>
          )}
          <SourceMark entity={e as { src?: Entity['src']; ledger?: { seq?: number } }} />
          <SourceLink src={e.src} variant="button" label="GitHub" className="max-md:h-11 max-md:px-3" />
        </div>
      </div>
      {badges && <div className="flex min-w-0 flex-wrap items-center gap-1.5">{badges}</div>}
      {children}
    </header>
  );
}

/** Header button that jumps to a section of the same page (the document, usually). */
export function JumpButton({ to, label }: { to: string; label: string }) {
  const jump = useJump();
  return (
    <a
      href={`#${to}`}
      onClick={e => {
        e.preventDefault();
        jump(to);
      }}
      className={actionBtn}
    >
      <FileText />
      {label}
    </a>
  );
}

/** Compact summary card under the rail (wide screens). */
export function AsideCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-2.5 rounded-xl border border-line bg-surface px-3 py-3 text-xs', className)}>{children}</div>;
}

/** Badges at the top of the summary card (natural width, wrapping). */
export function AsideBadges({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-wrap items-center gap-1.5">{children}</div>;
}

export function AsideRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 text-ink-3">
      <span className="shrink-0">{label}</span>
      <span className="min-w-0 truncate text-right text-ink-1">{children}</span>
    </div>
  );
}
