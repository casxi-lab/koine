// Data freshness of the bundle: the casxi-build commit everything was read at (link to it on
// GitHub, its time and how long ago), when the bundle was generated, and a popover with the head
// of every repository that was read. With an as-of day selected, it says which day is shown.

import { ChevronDown, Database, GitCommitHorizontal, History } from 'lucide-react';
import { useMemo } from 'react';
import type { RepoInfo } from '@shared/model';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime, shortSha } from '@/lib/format';
import { commitUrl } from '@/lib/github';
import { RepoTag } from '@/views/task/RepoTag';
import { relativeTime } from './model';

function CommitAnchor({ repo, className }: { repo: RepoInfo; className?: string }) {
  const atlas = useAtlas();
  return (
    <a
      href={commitUrl(repo.key, repo.head, atlas.repos)}
      target="_blank"
      rel="noreferrer"
      className={cn('font-mono text-ink-1 underline decoration-line-strong underline-offset-2 hover:decoration-ink-1', className)}
      title={`${repo.key} ${repo.ref} @ ${repo.head}`}
    >
      {shortSha(repo.head)}
    </a>
  );
}

export function Freshness({ asOf, className }: { asOf?: string; className?: string }) {
  const atlas = useAtlas();
  const build = atlas.repos.get('casxi-build');
  const repos = useMemo(
    () => [...atlas.core.repos].sort((a, b) => Date.parse(b.headTime ?? '') - Date.parse(a.headTime ?? '')),
    [atlas],
  );
  return (
    <div className={cn('flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-2', className)} data-testid="freshness">
      {build && (
        <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <GitCommitHorizontal className="size-3.5 shrink-0 text-ink-3" aria-hidden />
          <span className="text-ink-3">数据读自</span>
          <span className="font-medium text-ink-1">casxi-build</span>
          <CommitAnchor repo={build} />
          {build.headTime && (
            <time dateTime={build.headTime} className="tabular text-ink-2" title={formatTime(build.headTime)}>
              {formatTime(build.headTime)}
              <span className="text-ink-3">（{relativeTime(build.headTime)}）</span>
            </time>
          )}
        </span>
      )}
      <span className="inline-flex items-center gap-1.5">
        <Database className="size-3.5 shrink-0 text-ink-3" aria-hidden />
        <span className="text-ink-3">生成于</span>
        <time dateTime={atlas.core.generatedAt} className="tabular">{formatTime(atlas.core.generatedAt)}</time>
      </span>
      <Popover>
        <PopoverTrigger className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-ink-2 transition-colors hover:bg-wash hover:text-ink-1 max-md:min-h-11">
          {repos.length} 个仓库的提交
          <ChevronDown className="size-3.5" aria-hidden />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[22rem] p-0">
          <div className="border-b border-line px-3 py-2 text-[12px] text-ink-3">每个仓库读取的提交（按提交时间，新的在上）</div>
          <ul className="max-h-[60vh] overflow-y-auto py-1">
            {repos.map(r => (
              <li key={r.key} className="flex min-w-0 items-center gap-2 px-3 py-1.5 text-[12px]">
                <RepoTag repo={r.key} />
                <CommitAnchor repo={r} className="text-[11px]" />
                <span className="ml-auto shrink-0 tabular text-[11px] text-ink-3" title={r.headTime ? formatTime(r.headTime) : undefined}>
                  {relativeTime(r.headTime)}
                </span>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      {asOf && (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-wash px-1.5 py-0.5 text-ink-1">
          <History className="size-3.5 text-ink-3" aria-hidden />
          显示 {asOf} 结束时的状态
        </span>
      )}
    </div>
  );
}
