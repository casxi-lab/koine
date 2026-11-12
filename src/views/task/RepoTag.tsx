// Repository label: the owning project's hue stripe + the repository name (identity never by hue alone).

import { cn } from '@/lib/cn';
import { projectColor } from '@/lib/tokens';

const REPO_PROJECT: Record<string, string> = { 'casxi-build': 'build', 'casxi-system': 'system', 'casxi-cas': 'cas' };

export const repoProject = (repo: string) => REPO_PROJECT[repo] ?? repo;

export function RepoTag({ repo, className }: { repo: string; className?: string }) {
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center gap-1 rounded border border-line bg-surface pl-1 pr-1.5 text-[11px] text-ink-2', className)}>
      <span aria-hidden className="h-2.5 w-[3px] rounded-full" style={{ background: projectColor(repoProject(repo)) }} />
      {repo}
    </span>
  );
}
