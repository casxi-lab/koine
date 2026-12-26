// One change event as a line: kind icon, the entity as a chip, and a short phrase (state changes
// as "进行中 → 已完成" with status icons). Shared by the overview highlights, the project page and
// the version page.

import {
  ArrowRight, CirclePlus, FileDiff, FilePen, GitBranchPlus, GitMerge, GitPullRequest, Lightbulb, LightbulbOff,
  MessageCircleQuestionMark, MessageSquareOff, Milestone, Scale, ScrollText, Tag, Trash2, type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router';
import { WORK_STYLE } from '@shared/config';
import type { ChangeEvent, Work } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { ProjectBadge } from '@/components/ProjectBadge';
import { StatusIcon } from '@/components/StatusBadge';
import { useAtlas } from '@/data';
import { parseWorkResult, useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { formatTime, mdToPlain } from '@/lib/format';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { KIND_META, type FeedKind } from '@/views/timeline/events';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { relativeTime } from './model';

/** A bundle change event, or a timeline feed event (which adds casxi-build PR merges). */
export type AnyEvent = Omit<ChangeEvent, 'kind'> & { kind: FeedKind };

/** Those of the bundle's events: what the live channel brings is on the timeline alone. */
export const EVENT_ICON: Partial<Record<FeedKind, LucideIcon>> = {
  'task-status': ArrowRight,
  'milestone-status': ArrowRight,
  'task-added': CirclePlus,
  'task-removed': Trash2,
  'finding-added': Lightbulb,
  'finding-removed': LightbulbOff,
  'finding-state': Lightbulb,
  'od-added': MessageCircleQuestionMark,
  'od-removed': MessageSquareOff,
  'adr-added': Scale,
  'adr-amended': FilePen,
  'record-added': ScrollText,
  'plan-changed': FileDiff,
  'version-instantiated': GitBranchPlus,
  'checkpoint-tagged': Milestone,
  'component-pr': GitPullRequest,
  'build-pr': GitMerge,
  tag: Tag,
};

export const eventKindLabel = (k: FeedKind) => (k === 'build-pr' ? '合并 casxi-build PR' : KIND_META[k].label);

function Transition({ from, to }: { from?: Work; to?: Work }) {
  if (!to) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-ink-2">
      {from && (
        <>
          <StatusIcon work={from} size={11} />
          <span className="max-sm:hidden">{WORK_STYLE[from]?.label}</span>
          <ArrowRight aria-label="变为" className="size-3 text-ink-3" />
        </>
      )}
      <StatusIcon work={to} size={11} />
      <span className="font-medium text-ink-1">{WORK_STYLE[to]?.label}</span>
    </span>
  );
}

/** Text after "：" in an event title (the extractor writes "<what>：<detail>"). */
function detail(title: string): string {
  const i = title.indexOf('：');
  return i >= 0 ? title.slice(i + 1) : title;
}

export function EventPhrase({ event: e }: { event: AnyEvent }) {
  const atlas = useAtlas();
  const ent = atlas.get(e.entity);
  switch (e.kind) {
    case 'task-status':
    case 'milestone-status': {
      const f = parseWorkResult(e.from).work;
      const t = parseWorkResult(e.to).work;
      return (
        <>
          <StateChip id={e.entity} statusIcon size="sm" showTitle={false} className="shrink-0" />
          {e.kind === 'milestone-status' && !e.from ? <span className="text-ink-2">新增里程碑</span> : <Transition from={f} to={t} />}
          {ent && <span className="min-w-0 truncate text-ink-2 max-sm:hidden"><RichTitle text={ent.title} /></span>}
        </>
      );
    }
    case 'task-added': {
      const t = parseWorkResult(e.to).work;
      return (
        <>
          <StateChip id={e.entity} statusIcon size="sm" showTitle={false} className="shrink-0" />
          <span className="shrink-0 text-ink-2">列入</span>
          {t && t !== 'PLANNED' && <Transition to={t} />}
          {ent && <span className="min-w-0 truncate text-ink-2 max-sm:hidden"><RichTitle text={ent.title} /></span>}
        </>
      );
    }
    case 'finding-state':
      return (
        <>
          <EntityChip id={e.entity} size="sm" showTitle={false} className="shrink-0" />
          <span className="shrink-0 text-ink-2">
            {FINDING_STATE_LABEL[e.from as keyof typeof FINDING_STATE_LABEL] ?? e.from} → {FINDING_STATE_LABEL[e.to as keyof typeof FINDING_STATE_LABEL] ?? e.to}
          </span>
          {ent && <span className="min-w-0 truncate text-ink-3"><RichTitle text={ent.title} /></span>}
        </>
      );
    case 'record-added':
      return (
        <>
          <span className="shrink-0 text-ink-3">记录</span>
          <EntityLink id={e.entity} className="min-w-0 truncate no-underline hover:underline">
            {ent?.title ?? detail(e.title)}
          </EntityLink>
        </>
      );
    case 'plan-changed':
    case 'version-instantiated':
      return (
        <>
          <EntityChip id={e.entity} size="sm" showTitle={false} className="shrink-0" />
          <span className="min-w-0 truncate text-ink-2">{e.kind === 'version-instantiated' ? '实例化' : `计划变更：${detail(e.title)}`}</span>
        </>
      );
    case 'checkpoint-tagged':
    case 'tag':
      return (
        <>
          <EntityChip id={e.entity} size="sm" showTitle={false} className="shrink-0" />
          <span className="shrink-0 text-ink-2">打标签</span>
          {e.to && <span className="shrink-0 font-mono text-[11px] text-ink-3 max-sm:hidden">{e.to}</span>}
        </>
      );
    default:
      return (
        <>
          <EntityChip id={e.entity} size="sm" showTitle={false} className="shrink-0" />
          <span className="min-w-0 truncate text-ink-2">{ent && ent.kind !== 'pr' ? ent.title : mdToPlain(detail(e.title), 120)}</span>
        </>
      );
  }
}

export function EventLine({
  event: e, showProject, time = 'relative', className,
}: { event: AnyEvent; showProject?: boolean; time?: 'relative' | 'clock' | 'none'; className?: string }) {
  const Icon = EVENT_ICON[e.kind] ?? ArrowRight;
  const { asOf } = useAsOf();
  return (
    <div className={cn('flex min-w-0 items-center gap-2 text-[13px]', className)} data-event={e.id}>
      <Icon aria-label={eventKindLabel(e.kind)} role="img" className="size-3.5 shrink-0 text-ink-3" />
      <span className="flex min-w-0 flex-1 items-center gap-1.5 max-sm:flex-wrap max-sm:gap-y-1">
        <EventPhrase event={e} />
      </span>
      {showProject && e.project && <ProjectBadge project={e.project} size="sm" className="shrink-0 max-sm:hidden" />}
      {e.pr && e.pr !== e.entity && (
        <span className="shrink-0 max-md:hidden">
          <EntityChip id={e.pr} size="sm" showTitle={false} preview={false} className="text-ink-3" />
        </span>
      )}
      {time !== 'none' && (
        <time dateTime={e.t} title={formatTime(e.t)} className="tabular w-[4.5rem] shrink-0 text-right text-[11px] text-ink-3">
          {time === 'clock' ? formatTime(e.t).slice(11) : relativeTime(e.t, asOf)}
        </time>
      )}
    </div>
  );
}

export function TimelineLink({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) {
  return (
    <Link to={to} className={cn('inline-flex min-h-9 items-center gap-1 text-xs text-ink-2 no-underline hover:text-ink-1 max-md:min-h-11', className)}>
      {children}
      <ArrowRight className="size-3.5" />
    </Link>
  );
}

/**
 * A single event as a compact two-line block for narrow places (project cards): the kind icon and
 * the phrase (wrapping), then the time and the PR.
 */
export function LastChange({ event: e, className }: { event: AnyEvent; className?: string }) {
  const Icon = EVENT_ICON[e.kind] ?? ArrowRight;
  const { asOf } = useAsOf();
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)} data-event={e.id}>
      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] [&>*:last-child]:max-w-full">
        <Icon aria-label={eventKindLabel(e.kind)} role="img" className="size-3.5 shrink-0 text-ink-3" />
        <EventPhrase event={e} />
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
        <time dateTime={e.t} title={formatTime(e.t)} className="tabular">
          {relativeTime(e.t, asOf)}
        </time>
        {e.pr && e.pr !== e.entity && <EntityChip id={e.pr} size="sm" showTitle={false} preview={false} />}
      </div>
    </div>
  );
}
