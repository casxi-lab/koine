// 状态史: every change of a status row (first appearance, work/result changes, note rewrites,
// removal) with the casxi-build PR and commit that made it. Newest first.

import { ArrowRight, ExternalLink } from 'lucide-react';
import type { StatusChange } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { formatTime, shortSha } from '@/lib/format';
import { commitUrl } from '@/lib/github';
import { Clamp, Muted, PageSection } from './ui';

export function StatusHistorySection({ history, notePath, id = 'history' }: { history: StatusChange[]; notePath?: string; id?: string }) {
  const atlas = useAtlasAt();
  const items = history.map((h, i) => ({ h, prev: i > 0 ? history[i - 1] : undefined, first: i === 0 })).reverse();
  return (
    <PageSection id={id} title="状态史" count={history.length} description={history.length ? '状态页这一行的每次变化（新的在上）' : undefined}>
      {history.length === 0 ? (
        <Muted>状态页上没有这一行的历史。</Muted>
      ) : (
        <ol className="relative flex flex-col">
          {items.map(({ h, prev, first }, i) => {
            const changed = !prev || prev.work !== h.work || prev.result !== h.result;
            return (
              <li key={`${h.commit}-${i}`} className="relative grid grid-cols-[0.75rem_minmax(0,1fr)] gap-x-3 pb-3 last:pb-0">
                {i < items.length - 1 && <span aria-hidden className="absolute bottom-0 left-[5.5px] top-3.5 w-px bg-line" />}
                <span
                  aria-hidden
                  className={cn('relative z-[1] mt-1.5 size-3 rounded-full border-2 bg-surface', i === 0 ? 'border-ink-1' : 'border-line-strong')}
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                    <span className="tabular text-ink-2">{formatTime(h.t)}</span>
                    {i === 0 && !h.removed && (
                      <Badge size="sm" variant="solid">
                        当前
                      </Badge>
                    )}
                    {h.removed ? (
                      <Badge size="sm" variant="dashed">
                        从状态页删除
                      </Badge>
                    ) : first ? (
                      <span className="text-ink-3">列入状态页</span>
                    ) : changed ? null : (
                      <span className="text-ink-3">说明改写</span>
                    )}
                    {h.work && changed && (
                      <span className="inline-flex items-center gap-1">
                        {prev?.work && prev.work !== h.work && (
                          <>
                            <StatusBadge work={prev.work} size="sm" className="opacity-70" />
                            <ArrowRight aria-hidden className="size-3 text-ink-3" />
                          </>
                        )}
                        <StatusBadge work={h.work} result={h.result} size="sm" showResult />
                      </span>
                    )}
                    <span className="ml-auto inline-flex items-center gap-1.5">
                      {h.pr && <EntityChip id={h.pr} size="sm" showTitle={false} />}
                      <a
                        href={commitUrl('casxi-build', h.commit, atlas.repos)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-6 items-center gap-0.5 font-mono text-[11px] text-ink-3 no-underline hover:text-ink-1"
                        title={`casxi-build 提交 ${h.commit}`}
                      >
                        {shortSha(h.commit)}
                        <ExternalLink className="size-3" aria-hidden />
                      </a>
                    </span>
                  </div>
                  {h.note && (
                    <Clamp lines={2} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
                      <MarkdownView text={h.note} inline docPath={notePath} />
                    </Clamp>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </PageSection>
  );
}
