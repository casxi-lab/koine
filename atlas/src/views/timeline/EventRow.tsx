// One change event: a dense row on desktop, a card on phones. Every entity is an EntityChip; the
// commit links to GitHub at that commit (the original change).

import { GitCommitHorizontal, History } from 'lucide-react';
import { memo, type MouseEvent } from 'react';
import { EntityChip } from '@/components/EntityChip';
import { ProjectBadge } from '@/components/ProjectBadge';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { commitUrl } from '@/lib/github';
import { plainTitle, shortSha } from '@/lib/format';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { md, timeOfDay } from './dates';
import { KIND_META, eventDetail, isTaskClose, isTaskStart, type FeedEvent } from './events';

/** 开工 / 关闭 pill of a task event the timeline counts as the task's start or close. */
function MarkPill({ e }: { e: FeedEvent }) {
  const close = isTaskClose(e);
  const start = isTaskStart(e);
  if (!close && !start) return null;
  const label = close && start ? '开工并关闭' : close ? '关闭' : '开工';
  return (
    <span
      className="inline-flex h-5 shrink-0 items-center rounded border border-line px-1 text-[10.5px] text-ink-2"
      title={e.kind === 'task-added' ? `首次列入时已是这一状态，且同一提交加入了任务的记录：计为${label}` : `计为任务${label}`}
      data-testid="event-mark"
    >
      {label}
    </span>
  );
}
import { Transition } from './Transition';

export const EventRow = memo(function EventRow({
  e, withDate, desktop, onHistory,
}: { e: FeedEvent; withDate?: boolean; desktop: boolean; onHistory?: (id: string) => void }) {
  const atlas = useAtlas();
  const ent = atlas.get(e.entity);
  const meta = KIND_META[e.kind];
  const Icon = meta.icon;
  const detail = eventDetail(e, ent?.title);
  const prChip = e.pr && e.pr !== e.entity ? e.pr : undefined;
  const commit = e.commit ? <CommitLink repo={e.repo} sha={e.commit} /> : null;
  const history =
    onHistory && ent ? (
      <button
        type="button"
        onClick={() => onHistory(e.entity)}
        aria-label={`查看 ${e.entity} 的历史`}
        title="查看这个实体的全部历史"
        className="relative inline-flex size-6 shrink-0 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-wash-strong hover:text-ink-1 max-md:size-8 max-md:after:absolute max-md:after:-inset-1.5 max-md:after:content-[''] pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']"
        data-testid="event-history"
      >
        <History className="size-3.5" />
      </button>
    ) : null;
  // A click on the row outside its links and buttons opens the entity's history (whole card on phones).
  const open =
    onHistory && ent
      ? (ev: MouseEvent) => {
          if ((ev.target as HTMLElement).closest('a,button,input,[role="dialog"]')) return;
          if (window.getSelection()?.toString()) return;
          onHistory(e.entity);
        }
      : undefined;
  const when = (
    <time dateTime={e.t} className="tabular whitespace-nowrap text-xs text-ink-3" title={e.t}>
      {withDate && <span className="mr-1">{md(e.day)}</span>}
      {timeOfDay(e.t)}
    </time>
  );

  if (desktop) {
    return (
      <div
        onClick={open}
        className={cn(
          'grid min-h-11 min-w-0 items-center gap-x-3 border-b border-line px-4 py-1.5 transition-colors hover:bg-wash',
          open && 'cursor-pointer',
          withDate ? 'grid-cols-[6rem_6.5rem_7.75rem_minmax(0,1fr)_auto]' : 'grid-cols-[2.75rem_6.5rem_7.75rem_minmax(0,1fr)_auto]',
        )}
        data-testid="event-row"
        data-kind={e.kind}
        data-project={e.project}
      >
        {when}
        <span className="min-w-0">{e.project ? <ProjectBadge project={e.project} size="sm" /> : <span className="text-xs text-ink-3">—</span>}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-ink-2">
          <Icon className="size-3.5 shrink-0 text-ink-3" aria-hidden />
          <span className="truncate">{meta.label}</span>
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <StateChip id={e.entity} size="sm" showTitle={false} statusIcon className="shrink-0" />
          <span className="min-w-0 truncate text-[13px] text-ink-1" title={plainTitle(detail)}>
            <RichTitle text={detail} />
          </span>
        </span>
        <span className="flex shrink-0 items-center justify-end gap-2">
          <MarkPill e={e} />
          <Transition e={e} className="flex-nowrap" />
          {prChip && <EntityChip id={prChip} size="sm" showTitle={false} />}
          {commit}
          {history}
        </span>
      </div>
    );
  }

  return (
    <div
      onClick={open}
      className="flex min-w-0 flex-col gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 transition-colors active:bg-wash"
      data-testid="event-row"
      data-kind={e.kind}
        data-project={e.project}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink-2">
        <Icon className="size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="truncate">{meta.label}</span>
        <span className="text-ink-3">·</span>
        {when}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {e.project && <ProjectBadge project={e.project} size="sm" />}
          {history && <span className="-my-1.5 -mr-1.5">{history}</span>}
        </span>
      </div>
      <p className="line-clamp-2 min-w-0 text-[13px] leading-[1.6] text-ink-1 [overflow-wrap:anywhere]">
        <StateChip id={e.entity} showTitle={false} statusIcon size="sm" className="mr-1.5 align-[1px]" />
        <RichTitle text={detail} />
      </p>
      {(prChip || (TRANSITION_KINDS.has(e.kind) && (e.from || e.to))) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <MarkPill e={e} />
          <Transition e={e} />
          <span className="ml-auto flex shrink-0 items-center gap-0.5">{prChip && <EntityChip id={prChip} size="sm" showTitle={false} />}</span>
        </div>
      )}
    </div>
  );
});

/** Kinds whose from/to the Transition component draws. */
const TRANSITION_KINDS = new Set<FeedEvent['kind']>([
  'task-status', 'milestone-status', 'task-added', 'task-removed', 'finding-state', 'finding-removed', 'od-removed',
  'finding-added', 'od-added', 'checkpoint-tagged', 'tag',
]);

function CommitLink({ repo, sha }: { repo: string; sha: string }) {
  const atlas = useAtlas();
  return (
    <a
      href={commitUrl(repo, sha, atlas.repos)}
      target="_blank"
      rel="noreferrer"
      title={`在 GitHub 查看提交 ${repo}@${shortSha(sha)}`}
      aria-label={`在 GitHub 查看提交 ${shortSha(sha)}`}
      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1 font-mono text-[11px] text-ink-3 no-underline transition-colors hover:bg-wash-strong hover:text-ink-1 max-md:h-9 max-md:px-2"
    >
      <GitCommitHorizontal className="size-3.5" aria-hidden />
      {shortSha(sha)}
    </a>
  );
}
