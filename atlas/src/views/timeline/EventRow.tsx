// One change event: a dense row on desktop, a card on phones. Every entity is an EntityChip; the
// commit links to GitHub at that commit (the original change). An event of the live channel has no
// commit: it is marked, and names its event of the ledger or links to where GitHub has it.

import { ChevronDown, GitCommitHorizontal, History } from 'lucide-react';
import { memo, useState, type MouseEvent } from 'react';
import type { HappeningMark } from '@/board/happenings';
import { EntityChip } from '@/components/EntityChip';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceMark } from '@/components/SourceMark';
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
  const [unfolded, setUnfolded] = useState(false);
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
  const steps = e.live?.steps ?? [];
  const live = e.live && (
    <>
      <span className="inline-flex h-5 shrink-0 items-center rounded bg-wash-strong px-1.5 text-[10.5px] text-ink-2" title="来自实时通道，数据包里还没有" data-testid="event-live">
        实时
      </span>
      {steps.length > 1 && (
        <button
          type="button"
          aria-expanded={unfolded}
          onClick={() => setUnfolded(!unfolded)}
          className="relative inline-flex h-6 shrink-0 items-center gap-0.5 rounded-md px-1 text-[11px] text-ink-2 transition-colors hover:bg-wash-strong hover:text-ink-1 max-md:h-9 max-md:px-2 max-md:after:absolute max-md:after:-inset-y-1 max-md:after:inset-x-0 max-md:after:content-['']"
          data-testid="event-steps"
        >
          {steps.length} 步
          <ChevronDown className={cn('size-3', unfolded && 'rotate-180')} aria-hidden />
        </button>
      )}
      {e.live.seq !== undefined && <SourceMark entity={{ ledger: { seq: e.live.seq } }} />}
    </>
  );
  const chip = e.live?.link
    ? <GithubLink link={e.live.link} />
    : <StateChip id={e.entity} size="sm" showTitle={false} statusIcon={!e.live} className={desktop ? 'shrink-0' : 'mr-1.5 align-[1px]'} />;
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
          {chip}
          <span className="min-w-0 truncate text-[13px] text-ink-1" title={plainTitle(detail)}>
            <RichTitle text={detail} />
          </span>
        </span>
        <span className="flex shrink-0 items-center justify-end gap-2">
          <MarkPill e={e} />
          <Transition e={e} className="flex-nowrap" />
          {prChip && <EntityChip id={prChip} size="sm" showTitle={false} />}
          {live}
          {commit}
          {history}
        </span>
        {unfolded && <Steps steps={steps} className="col-span-full pb-1 pl-14" />}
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
        {chip}
        <RichTitle text={detail} />
      </p>
      {(prChip || live || (TRANSITION_KINDS.has(e.kind) && (e.from || e.to))) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <MarkPill e={e} />
          <Transition e={e} />
          {live}
          <span className="ml-auto flex shrink-0 items-center gap-0.5">{prChip && <EntityChip id={prChip} size="sm" showTitle={false} />}</span>
        </div>
      )}
      {unfolded && <Steps steps={steps} />}
    </div>
  );
});

/** Kinds whose from/to the Transition component draws. */
const TRANSITION_KINDS = new Set<FeedEvent['kind']>([
  'task-status', 'milestone-status', 'task-added', 'task-removed', 'finding-state', 'finding-removed', 'od-removed',
  'finding-added', 'od-added', 'checkpoint-tagged', 'tag',
]);

/** The phases of a batch one by one, the last first. */
function Steps({ steps, className }: { steps: NonNullable<HappeningMark['steps']>; className?: string }) {
  return (
    <ol className={cn('flex min-w-0 flex-col gap-1 text-xs text-ink-2', className)} data-testid="event-step-list">
      {steps.map(s => (
        <li key={s.seq} className="flex min-w-0 flex-wrap items-center gap-x-2">
          <time dateTime={s.t} className="tabular text-ink-3" title={s.t}>{timeOfDay(s.t)}</time>
          <span className="min-w-0 [overflow-wrap:anywhere]">{s.text}</span>
          <SourceMark entity={{ ledger: { seq: s.seq } }} />
        </li>
      ))}
    </ol>
  );
}

/** A pull request or a main that the bundle may not have yet, on GitHub. */
function GithubLink({ link }: { link: NonNullable<HappeningMark['link']> }) {
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noreferrer"
      className="relative mr-1.5 inline-flex h-5 shrink-0 items-center rounded-md border border-line bg-surface px-1.5 align-[1px] font-mono text-[11px] text-ink-1 no-underline hover:border-line-strong md:mr-0 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-['']"
      data-testid="event-github"
    >
      {link.label}
    </a>
  );
}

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
