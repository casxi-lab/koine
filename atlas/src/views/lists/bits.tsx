// Small display pieces shared by the list pages: compact dates, counters, the criteria meter,
// "原文" links (in-site document view at the source lines + GitHub), state badges of findings and
// owner decisions, stat tiles and project facet options.

import {
  ArrowRightLeft, BookOpenText, Check, ChevronDown, ChevronUp, Circle, CircleHelp, Clock, ExternalLink, GitMerge, Hourglass, Trash2, type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { isFrozen, PROJECT } from '@shared/config';
import type { Day, EntityId, FindingState, SourceRef } from '@shared/model';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Card } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas, type Atlas } from '@/data';
import { cn } from '@/lib/cn';
import { relativeDay } from '@/lib/format';
import { sourceUrl } from '@/lib/github';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { projectColor } from '@/lib/tokens';
import { StateChip } from '@/views/asof-ui';
import { HIT } from '@/views/task/ui';
import type { FacetOption } from './filters';

// ------------------------------------------------------------------------------------------------
// Dates and numbers

/** "11-07" (the year is the same for the whole project so far); full day in the tooltip. */
export function ShortDay({ day, className, relative }: { day?: Day; className?: string; relative?: boolean }) {
  if (!day) return <span className={cn('text-ink-3', className)}>—</span>;
  const rel = relative ? relativeDay(day) : undefined;
  return (
    <time dateTime={day} title={day} className={cn('tabular whitespace-nowrap text-ink-2', className)}>
      {rel && rel !== day ? rel : day.slice(5)}
    </time>
  );
}

export function Count({ n, icon: Icon, title, strong, className }: { n: number; icon?: LucideIcon; title?: string; strong?: boolean; className?: string }) {
  if (!n) return <span className={cn('text-ink-3', className)} aria-label={title ? `${title} 0` : '0'}>—</span>;
  return (
    <span className={cn('tabular inline-flex items-center gap-1', strong ? 'font-semibold text-ink-1' : 'text-ink-2', className)} title={title}>
      {Icon && <Icon className="size-3.5 text-ink-3" />}
      {n}
    </span>
  );
}

/** Ticked criteria of a task: a short meter plus "3/6" (the label carries the value). */
export function CriteriaMeter({ done, total, className, wide }: { done: number; total: number; className?: string; wide?: boolean }) {
  if (!total) return <span className="text-ink-3">—</span>;
  const pct = Math.round((done / total) * 100);
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2', className)} role="img" aria-label={`判据已勾选 ${done} / ${total}`} title={`判据已勾选 ${done} / ${total}（${pct}%）`}>
      <span className={cn('relative h-1.5 shrink-0 overflow-hidden rounded-full bg-track', wide ? 'w-20' : 'w-11')}>
        <span className="absolute inset-y-0 left-0 rounded-full bg-good transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </span>
      <span className="tabular text-xs text-ink-2">
        <span className={cn(done === total ? 'font-semibold text-ink-1' : 'text-ink-1')}>{done}</span>/{total}
      </span>
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// Original document

/** In-site document route of a source reference (the file's entity, lines highlighted). */
export function docHref(atlas: Atlas, src: SourceRef | undefined): string | undefined {
  if (!src || src.repo !== 'casxi-build') return undefined;
  const target = atlas.entityByPath.get(src.path) ?? atlas.docByPath.get(src.path);
  if (!target) return undefined;
  return entityHref(target.id, src.line ? { lines: { start: src.line, end: src.endLine } } : src.anchor ? { anchor: src.anchor } : {});
}

/** "原文" (in-site, highlighted) and GitHub icon links of a fact's source. */
export function SourceLinks({ src, className, compact, label = '原文' }: { src?: SourceRef; className?: string; compact?: boolean; label?: string }) {
  const atlas = useAtlas();
  if (!src) return null;
  const inSite = docHref(atlas, src);
  const gh = sourceUrl(src, atlas.repos);
  const where = `${src.path}${src.line ? `:${src.line}` : ''}`;
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-0.5', className)}>
      {inSite && (
        <Tooltip content={`站内阅读 ${where}`}>
          <Link
            to={inSite}
            className={cn(
              'inline-flex items-center gap-1 rounded-md text-ink-2 no-underline hover:bg-wash hover:text-ink-1',
              compact ? 'size-7 justify-center max-md:size-10' : 'h-7 px-1.5 text-xs max-md:h-10 max-md:px-2.5',
            )}
            aria-label={`${label}：${where}`}
          >
            <BookOpenText className="size-3.5" />
            {!compact && label}
          </Link>
        </Tooltip>
      )}
      <Tooltip content={`在 GitHub 打开 ${where}`}>
        <a
          href={gh}
          target="_blank"
          rel="noreferrer"
          className={cn(
            'inline-flex items-center gap-1 rounded-md text-ink-2 no-underline hover:bg-wash hover:text-ink-1',
            compact ? 'size-7 justify-center max-md:size-10' : 'h-7 px-1.5 text-xs max-md:h-10 max-md:px-2.5',
          )}
          aria-label={`在 GitHub 打开 ${where}`}
        >
          <ExternalLink className="size-3.5" />
          {!compact && 'GitHub'}
        </a>
      </Tooltip>
    </span>
  );
}

// ------------------------------------------------------------------------------------------------
// States (neutral ink + distinct icon; status colours stay reserved for work state)

export const FINDING_STATE_ICON: Record<FindingState, LucideIcon> = {
  open: Circle,
  'awaiting-owner': Hourglass,
  deferred: Clock,
  absorbed: GitMerge,
  resolved: Check,
  transferred: ArrowRightLeft,
  unknown: CircleHelp,
};

/** Order of finding states from "needs attention" to "settled". */
export const FINDING_STATE_ORDER: FindingState[] = ['open', 'awaiting-owner', 'deferred', 'absorbed', 'transferred', 'resolved', 'unknown'];

/** Unsettled states (still need work or a decision). */
export const FINDING_UNSETTLED = new Set<FindingState>(['open', 'awaiting-owner', 'deferred']);

export function FindingStateBadge({ state, deleted, size = 'sm', className }: { state: FindingState; deleted?: boolean; size?: 'sm' | 'md'; className?: string }) {
  const Icon = FINDING_STATE_ICON[state] ?? CircleHelp;
  const open = state === 'open' || state === 'awaiting-owner';
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border font-medium leading-none',
          size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
          open ? 'border-line-strong bg-surface text-ink-1' : 'border-line bg-wash text-ink-2',
        )}
        title={FINDING_STATE_LABEL[state]}
      >
        <Icon className={cn('shrink-0', size === 'sm' ? 'size-3' : 'size-3.5', open ? 'text-ink-1' : 'text-ink-3')} strokeWidth={state === 'resolved' ? 3 : 2.25} />
        {FINDING_STATE_LABEL[state]}
      </span>
      {deleted && (
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-dashed border-line-strong font-medium leading-none text-ink-3',
            size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
          )}
          title="此行已从状态页删除"
        >
          <Trash2 className="size-3" />
          已删除
        </span>
      )}
    </span>
  );
}

/** A state in a word with its icon; `on`: something is still to be done. */
/** One line that opens. */
export function Fold({ name, title, note, children }: { name: string; title: string; note: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Card data-fold={name}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex min-h-12 w-full min-w-0 items-center gap-3 px-4 py-2 text-left">
        <span className="min-w-0 flex-1"><span className="text-[13px] font-medium text-ink-1">{title}</span> <span className="text-[12px] text-ink-3">{note}</span></span>
        <Chevron aria-hidden className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && <div className="border-t border-line">{children}</div>}
    </Card>
  );
}

export function WordBadge({ icon, on, size = 'sm', children }: { icon: ReactNode; on: boolean; size?: 'sm' | 'md'; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border font-medium leading-none',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        on ? 'border-line-strong bg-surface text-ink-1' : 'border-line bg-wash text-ink-2',
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function OdStateBadge({ state, size }: { state: 'open' | 'decided'; size?: 'sm' | 'md' }) {
  const open = state === 'open';
  return (
    <WordBadge on={open} size={size} icon={open ? <Hourglass className="size-3 shrink-0" /> : <Check className="size-3 shrink-0 text-ink-3" strokeWidth={3} />}>
      {open ? '待决定' : '已决定'}
    </WordBadge>
  );
}

// ------------------------------------------------------------------------------------------------
// What the cards of 决定清单 (./decisions/DecisionsView.tsx) and of 命令 (../commands/) are made of

/**
 * The first line of a card: the number, which leads to its page, the state, the project, and on the right the days
 * (`children`). `label`: the number as it is written, where the page has another id. What the bundle does not have yet has no page.
 */
export function CardHead({ id, label = id, state, project, children }: { id: EntityId; label?: string; state: ReactNode; project?: string; children?: ReactNode }) {
  const known = !!useAtlas().get(id);
  const number = 'font-mono text-[12.5px] font-semibold text-ink-1';
  return (
    <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
      {known ? <Link to={entityHref(id)} className={cn(HIT, number, 'no-underline hover:underline')}>{label}</Link> : <span className={number}>{label}</span>}
      {state}
      <ProjectBadge project={project} size="sm" />
      {children && <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-3">{children}</span>}
    </header>
  );
}

/** `登记 12-28`, on the right of a card's first line; `more`: after another one. */
export function CardDay({ word, day, more }: { word: string; day: Day; more?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1" title={`${word}于 ${day}`}>
      {more && '· '}{word} <ShortDay day={day} className="text-xs" />
    </span>
  );
}

/** The tasks a card is about, each with its state. */
export function CardTasks({ ids }: { ids: EntityId[] }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      <span className="w-14 shrink-0 text-ink-3">任务</span>
      {ids.map(t => (
        <StateChip key={t} id={t} size="sm" statusIcon showTitle={false} />
      ))}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Stat tiles

export function StatTile({
  label, value, sub, className, testId, onClick, active,
}: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string; testId?: string; onClick?: () => void; active?: boolean }) {
  const body = (
    <>
      <span className="text-xs text-ink-3">{label}</span>
      <span className="text-[22px] font-semibold leading-tight tracking-[-0.01em] text-ink-1">{value}</span>
      {sub && <span className="min-w-0 truncate text-xs text-ink-2">{sub}</span>}
    </>
  );
  const cls = cn(
    'flex min-w-0 flex-col gap-0.5 rounded-xl border bg-surface px-3.5 py-3 text-left',
    active ? 'border-ink-1/40 shadow-[0_0_0_1px_var(--line-strong)]' : 'border-line',
    className,
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={active} className={cn(cls, 'transition-colors hover:border-line-strong')} data-testid={testId}>
        {body}
      </button>
    );
  }
  return (
    <div className={cls} data-testid={testId}>
      {body}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Projects

/** A project's place in lists: its lane, a frozen or archived project after the project of its lane; unknown last. */
export const projectRank = (p?: string) => (p ? (PROJECT[p]?.lane ?? 9) * 10 + (isFrozen(p) ? 5 : 0) : 99);
export const byProject = (a?: string, b?: string) => projectRank(a) - projectRank(b) || (a ?? '').localeCompare(b ?? '');

/** Facet options for the projects present in `values` (with counts), in lane order. */
export function projectOptions(values: (string | undefined)[], counts?: Map<string, number>): FacetOption[] {
  const seen = new Map<string, number>();
  for (const v of values) if (v) seen.set(v, (seen.get(v) ?? 0) + 1);
  return [...seen.keys()].sort(byProject).map(p => ({
    value: p,
    text: PROJECT[p]?.label ?? p,
    label: PROJECT[p]?.label ?? p,
    count: counts ? (counts.get(p) ?? 0) : seen.get(p),
    icon: <span aria-hidden className="h-3 w-[3px] shrink-0 rounded-full" style={{ background: projectColor(p) }} />,
  }));
}

export function ProjectCell({ project }: { project?: string }) {
  if (!project) return <span className="text-ink-3">—</span>;
  return <ProjectBadge project={project} size="sm" />;
}

/** Ids that resolve to entities first (stable), then unresolved ones. */
export function resolvedFirst(atlas: Atlas, ids: EntityId[]): EntityId[] {
  return [...ids].sort((a, b) => Number(!atlas.get(a)) - Number(!atlas.get(b)));
}

// ------------------------------------------------------------------------------------------------
// Ids in narrow cells

/**
 * A work id without its project, for rows that show the project in a column of their own
 * ("krepi/0.1/F04/T08" → "0.1/F04/T08"): narrow cells keep the distinguishing end of the id
 * instead of cutting it off. Other ids are returned as they are.
 */
export function idInProject(id: EntityId, project?: string): string {
  return project && /^[a-z]+\/\d/.test(id) && id.startsWith(`${project}/`) ? id.slice(project.length + 1) : id;
}

/**
 * Where the distinguishing end of an id starts, for ids whose chip shows the id itself: the
 * milestone of a work id ("krepi/0.1/F04/T08#D3" → "F04/T08#D3", also "0.1/F04/T08"), the number
 * of a pull request ("casxi-build#338" → "#338"). 0: no such split.
 */
export function idTailStart(id: string): number {
  const w = /^(?:[a-z]+\/)?\d+\.\d+\+?\/(?=[A-Z]\d{2}(?:[/#]|$))/.exec(id);
  if (w) return w[0].length;
  const pr = /^[a-z][a-z0-9-]*(?=#\d+$)/.exec(id);
  return pr ? pr[0].length : 0;
}

/**
 * An id on one line that, when its cell is too narrow, gives up the middle of the id and never
 * its distinguishing end: "kyto/0.…E00/T01", "casxi-b…#338".
 */
export function MiddleId({ id }: { id: string }) {
  const cut = idTailStart(id);
  if (cut <= 0) return <>{id}</>;
  return (
    <span className="flex min-w-0" data-middle-id>
      <span className="min-w-0 truncate">{id.slice(0, cut)}</span>
      <span className="shrink-0">{id.slice(cut)}</span>
    </span>
  );
}

/**
 * Chip label of an id in a row of `project` (undefined: the chip's own label): work ids of the
 * row's project without the project, other work ids and pull requests shortened in the middle when
 * the cell is narrow.
 */
export function chipLabelIn(id: EntityId, project?: string): ReactNode | undefined {
  const rel = idInProject(id, project);
  return idTailStart(rel) > 0 ? <MiddleId id={rel} /> : undefined;
}

// ------------------------------------------------------------------------------------------------
// Chip lists in table cells (one line; the rest behind "+n")

export function ChipList({
  ids, max = 2, size = 'sm', statusIcon, showTitle = false, wrap, className, emptyText = '—', project,
}: {
  ids: EntityId[];
  max?: number;
  size?: 'sm' | 'md';
  statusIcon?: boolean;
  showTitle?: boolean;
  wrap?: boolean;
  className?: string;
  emptyText?: string;
  /** The row's project: one-line cells show its work ids without the project ("0.1/F04/T08"). */
  project?: string;
}) {
  if (ids.length === 0) return <span className="text-ink-3">{emptyText}</span>;
  const unique = ids.length > 1 ? [...new Set(ids)] : ids;
  const shown = unique.slice(0, max);
  const rest = unique.slice(max);
  return (
    <span className={cn('flex min-w-0 items-center gap-1', wrap ? 'flex-wrap' : 'overflow-hidden', className)}>
      {shown.map(id => {
        // One-line cells: ids give up their middle, never their end (wrapped lists show them whole).
        const label = wrap || showTitle ? undefined : chipLabelIn(id, project);
        return (
          <StateChip
            key={id}
            id={id}
            size={size}
            statusIcon={statusIcon}
            showTitle={showTitle}
            label={label}
            mono={label !== undefined}
            className="min-w-0"
          />
        );
      })}
      {rest.length > 0 && <MoreChips ids={rest} statusIcon={statusIcon} />}
    </span>
  );
}

function MoreChips({ ids, statusIcon }: { ids: EntityId[]; statusIcon?: boolean }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="tabular inline-flex h-5 shrink-0 items-center rounded-md border border-line px-1.5 text-[11px] text-ink-2 hover:bg-wash hover:text-ink-1 max-md:h-8"
          aria-label={`另外 ${ids.length} 项`}
        >
          +{ids.length}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto max-w-80 p-2">
        <div className="flex max-h-72 flex-col items-start gap-1 overflow-y-auto">
          {ids.map(id => (
            <StateChip key={id} id={id} size="sm" statusIcon={statusIcon} />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
