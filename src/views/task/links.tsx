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
import { recordShortLabel, type ArtifactPin } from './model';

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
 * the commit the record names, else at the naming record's merge there (`pin`, marked "*", see
 * artifactPin), else at the head that was read, labelled "最新".
 */
export function ArtifactLink({
  repo, path, sha, pin, entity, className, showRepo = true,
}: { repo: string; path: string; sha?: string; pin?: ArtifactPin; entity?: EntityId; className?: string; showRepo?: boolean }) {
  const atlas = useAtlasAt();
  const at = sha ?? pin?.sha;
  const url = pathUrl(repo, at, path, atlas.repos, path.endsWith('/'));
  const head = atlas.repos.get(repo)?.head;
  const title = sha
    ? `GitHub @ ${sha}（记录写明）`
    : pin
      ? `GitHub @ ${shortSha(pin.sha)}（记录没有写提交，取${recordShortLabel(atlas.getAs(pin.record, 'record')) ?? '记录'}在 ${repo} 的合并${pin.pr ? ` ${pin.pr}` : ''}）`
      : `GitHub @ ${shortSha(head)}（记录没有写提交，取读取时的最新提交）`;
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
        title={title}
        data-testid="artifact-at"
      >
        @{at ? shortSha(at) : '最新'}
        {!sha && pin && <span className="font-sans">*</span>}
        <ExternalLink className="size-3" aria-hidden />
      </a>
    </span>
  );
}
