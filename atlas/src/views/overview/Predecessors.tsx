// Frozen and archived predecessors (casxi-system, casxi-cas, kyma) with their freeze point and
// successor, and the repositories that exist without a plan (ADR-0029).

import { Archive, ArrowRight, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { PROJECT } from '@shared/config';
import { useMemo } from 'react';
import type { Day, Project } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProjectBadge } from '@/components/ProjectBadge';
import { entityHref, useAtlas, useTimeline } from '@/data';
import { predecessorAt } from './model';
import { projectFirstDay } from '@/views/roadmap/stateView';
import { cn } from '@/lib/cn';
import { commitUrl } from '@/lib/github';

export const PROJECT_STATE_LABEL: Record<Project['state'], string> = {
  active: '活跃',
  planned: '计划中',
  frozen: '已冻结',
  archived: '已归档',
  'repo-only': '只建仓',
};

export function ProjectStateBadge({ state, size = 'sm' }: { state: Project['state']; size?: 'sm' | 'md' }) {
  if (state === 'frozen') return <PhaseBadge phase="frozen" size={size} />;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-surface font-medium leading-none',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        state === 'archived' ? 'hatch border-line text-ink-2' : state === 'repo-only' ? 'border-dashed border-line-strong text-ink-2' : 'border-line text-ink-1',
      )}
    >
      {state === 'archived' && <Archive className="size-3 text-ink-3" aria-hidden />}
      {PROJECT_STATE_LABEL[state]}
    </span>
  );
}

/** The freeze point: day, commit (chip when it is an entity, else a GitHub link) and ADR. */
export function FrozenAt({ project: p, className }: { project: Project; className?: string }) {
  const atlas = useAtlas();
  if (!p.frozenAt) return null;
  const repoKey = p.repo?.name;
  const commitId = repoKey && p.frozenAt.ref ? `${repoKey}@${p.frozenAt.ref}` : undefined;
  return (
    <span className={cn('flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-ink-2', className)}>
      <span className="tabular">{p.frozenAt.day}</span>
      {p.frozenAt.ref &&
        (commitId && atlas.get(commitId) ? (
          <EntityChip id={commitId} size="sm" showTitle={false} />
        ) : repoKey ? (
          <a
            href={commitUrl(repoKey, p.frozenAt.ref, atlas.repos)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 font-mono text-[11px] text-ink-2 underline decoration-line-strong underline-offset-2"
          >
            {p.frozenAt.ref}
            <ExternalLink className="size-3" aria-hidden />
          </a>
        ) : (
          <span className="font-mono text-[11px]">{p.frozenAt.ref}</span>
        ))}
      {p.frozenAt.adr && <EntityChip id={p.frozenAt.adr} size="sm" showTitle={false} />}
    </span>
  );
}

/**
 * The frozen and archived predecessors. With an as-of day, a project that did not exist yet is left
 * out, and one that was not frozen yet shows its phase then, with the freeze day as a later event.
 */
export function Predecessors({ frozen, repoOnly, asOf }: { frozen: Project[]; repoOnly: Project[]; asOf?: Day }) {
  const atlas = useAtlas();
  const tl = useTimeline();
  const burnup = tl.value.burnup;
  const shown = useMemo(
    () => frozen.map(p => ({ p, at: predecessorAt(atlas, p, asOf, burnup), first: projectFirstDay(atlas, p.id) })),
    [atlas, frozen, asOf, burnup],
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(({ p, at, first }) => (
          <div
            key={p.id}
            className={cn(
              'relative flex min-w-0 flex-col gap-2 rounded-xl border bg-surface p-3.5',
              at.frozen && 'hatch border-line',
              !at.exists ? 'border-dashed border-line-strong bg-transparent' : 'border-line',
            )}
            data-frozen={p.id}
            data-frozen-at={!at.exists ? 'absent' : at.frozen ? 'yes' : 'not-yet'}
          >
            <div className="flex min-w-0 items-center justify-between gap-2">
              <Link to={entityHref(p.id)} className={cn('min-w-0 truncate text-[14px] font-semibold no-underline hover:underline', at.exists ? 'text-ink-1' : 'text-ink-2')}>
                {PROJECT[p.id]?.label ?? p.title}
              </Link>
              {!at.exists ? (
                <span className="inline-flex h-5 items-center rounded-md border border-dashed border-line-strong px-1.5 text-[11px] text-ink-2">尚未立项</span>
              ) : at.frozen ? (
                <ProjectStateBadge state={p.state} />
              ) : at.phase ? (
                <PhaseBadge phase={at.phase} size="sm" />
              ) : (
                <span className="inline-flex h-5 items-center rounded-md border border-line px-1.5 text-[11px] text-ink-1">尚未冻结</span>
              )}
            </div>
            <div className="text-[12px] leading-snug text-ink-2">{p.role}</div>
            {!at.exists ? (
              <div className="text-[12px] text-ink-3">当日还没有任何来源提到它{first ? `；首见于 ${first}` : ''}</div>
            ) : at.frozen ? (
              <FrozenAt project={p} />
            ) : (
              <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                <span>当日尚未{p.state === 'archived' ? '归档' : '冻结'}，后于</span>
                <FrozenAt project={p} />
              </div>
            )}
            {p.successor && (
              <div className="mt-auto flex items-center gap-1.5 border-t border-line pt-2 text-[12px] text-ink-3">
                <span>由</span>
                <ArrowRight className="size-3" aria-hidden />
                <Link to={entityHref(p.successor)} className="no-underline">
                  <ProjectBadge project={p.successor} size="sm" />
                </Link>
                <span>接替</span>
              </div>
            )}
          </div>
        ))}
      </div>
      {repoOnly.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-3">
          <span className="inline-flex items-center gap-1">
            只建仓、没有计划
            {atlas.get('ADR-0029') && <EntityChip id="ADR-0029" size="sm" showTitle={false} />}
          </span>
          {repoOnly.map(p => (
            <Link key={p.id} to={entityHref(p.id)} className="inline-flex min-h-8 items-center gap-1.5 no-underline max-md:min-h-11">
              <ProjectBadge project={p.id} size="sm" />
              <span className="text-ink-2">{p.role}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
