// Links to repository files and commits named by records (artifacts), pinned to a commit.

import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import type { EntityId } from '@shared/model';
import { entityHref } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { shortSha } from '@/lib/format';
import { pathUrl } from '@/lib/github';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { RepoTag } from './RepoTag';
import { recordShortLabel } from './model';

/** A path with break opportunities after each "/" (long paths wrap at segments, not mid-name). */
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

/** Chip of a history record with a short label ("开工记录", "批 2 记录"). */
export function RecordChip({ id, className }: { id: EntityId; className?: string }) {
  const atlas = useAtlasAt();
  const label = recordShortLabel(atlas.getAs(id, 'record'));
  if (!label) return <EntityChip id={id} size="sm" showTitle={false} className={className} />;
  return (
    <EntityLink
      id={id}
      className={cn(
        'inline-flex max-w-full shrink-0 items-center gap-1 rounded-md border border-line bg-wash px-1.5 align-baseline text-[11px] leading-[18px] text-ink-1 no-underline transition-colors hover:border-line-strong hover:bg-wash-strong',
        className,
      )}
    >
      <KindIcon kind="record" className="size-2.5 shrink-0 text-ink-3" />
      <span className="truncate">{label}</span>
    </EntityLink>
  );
}

/**
 * A file in a repository: in-site document page for casxi-build files the bundle has, else GitHub at
 * the named commit (or the head that was read, labelled "最新").
 */
export function ArtifactLink({
  repo, path, sha, pin, entity, className, showRepo = true,
}: { repo: string; path: string; sha?: string; pin?: string; entity?: EntityId; className?: string; showRepo?: boolean }) {
  const atlas = useAtlasAt();
  const at = sha ?? pin;
  const url = pathUrl(repo, at, path, atlas.repos);
  const head = atlas.repos.get(repo)?.head;
  return (
    <span className={cn('min-w-0 max-w-full', className)}>
      {showRepo && <RepoTag repo={repo} className="mr-1.5 align-[1px]" />}
      {entity ? (
        <Link to={entityHref(entity)} className="min-w-0 font-mono text-[12px] text-ink-1 underline decoration-line-strong underline-offset-2 [overflow-wrap:anywhere] hover:decoration-ink-1">
          <BreakPath path={path} />
        </Link>
      ) : (
        <a href={url} target="_blank" rel="noreferrer" className="min-w-0 font-mono text-[12px] text-ink-1 underline decoration-line-strong underline-offset-2 [overflow-wrap:anywhere] hover:decoration-ink-1">
          <BreakPath path={path} />
        </a>
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="ml-1.5 inline-flex items-center gap-0.5 whitespace-nowrap font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1"
        title={sha ? `GitHub @ ${sha}（记录写明）` : pin ? `GitHub @ ${shortSha(pin)}（记录没有写提交，取本任务在 ${repo} 的最后一次合并）` : `GitHub @ ${shortSha(head)}（读取时的最新提交）`}
      >
        @{at ? shortSha(at) : '最新'}
        {!sha && pin && <span className="font-sans">*</span>}
        <ExternalLink className="size-3" aria-hidden />
      </a>
    </span>
  );
}
