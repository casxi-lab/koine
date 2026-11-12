// "在 GitHub 打开": the exact file, lines and commit a fact was read from.

import { ExternalLink } from 'lucide-react';
import type { SourceRef } from '@shared/model';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { shortSha } from '@/lib/format';
import { sourceUrl } from '@/lib/github';
import { buttonVariants } from './ui/button';

export function SourceLink({
  src, label = '在 GitHub 打开', variant = 'link', className, showRef,
}: { src?: SourceRef; label?: string; variant?: 'link' | 'button'; className?: string; showRef?: boolean }) {
  const atlas = useAtlas();
  if (!src) return null;
  const url = sourceUrl(src, atlas.repos);
  const where = `${src.repo}:${src.path}${src.line ? `#L${src.line}${src.endLine && src.endLine !== src.line ? `-L${src.endLine}` : ''}` : ''} @ ${shortSha(src.sha)}`;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title={where}
      className={cn(
        variant === 'button'
          ? buttonVariants({ variant: 'secondary', size: 'sm' })
          : 'inline-flex items-center gap-1 text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 hover:decoration-ink-1',
        className,
      )}
    >
      <ExternalLink className="size-3.5" />
      {label}
      {showRef && <span className="font-mono text-ink-3">{shortSha(src.sha)}</span>}
    </a>
  );
}
