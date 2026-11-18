// R00–R06 strip: one cell per cross-project stage, in order, with work state (icon + label),
// verification result, goal and the versions that carry it. A thin state bar on each cell reads as
// a left-to-right progress track (done → under way → not started); states are never colour alone.

import { Link } from 'react-router';
import type { Result, Work } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { RESULT_LABEL, StatusBadge } from '@/components/StatusBadge';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import type { stagesAt } from './model';
import { Reveal } from './motion';

const BAR: Record<Work, string> = {
  COMPLETE: 'var(--st-good)',
  'IN PROGRESS': 'var(--st-active)',
  BLOCKED: 'var(--st-critical)',
  PLANNED: 'var(--track)',
  CANCELLED: 'var(--track)',
};

export function StageStrip({ stages, className }: { stages: ReturnType<typeof stagesAt>; className?: string }) {
  return (
    <ol className={cn('grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4 xl:grid-cols-7', className)} aria-label="跨项目阶段">
      {stages.map(({ stage: s, work, result }, i) => (
        <Reveal key={s.id} as="li" index={i}>
          <div
            data-stage={s.key}
            className={cn(
              'group relative flex h-full min-w-0 flex-col gap-1.5 overflow-hidden rounded-xl border bg-surface p-3 pl-4 transition-colors hover:border-line-strong hover:bg-wash xl:pl-3 xl:pt-4',
              work === 'IN PROGRESS' ? 'border-good/50' : work === 'COMPLETE' ? 'border-good/30' : 'border-line',
            )}
          >
            <span
              aria-hidden
              className="absolute rounded-full max-xl:inset-y-2 max-xl:left-1.5 max-xl:w-[3px] xl:inset-x-2 xl:top-1.5 xl:h-[3px]"
              style={{ background: BAR[work] }}
            />
            <span className="flex min-w-0 items-center justify-between gap-2">
              {/* Stretched link: the whole cell opens the stage; the version chips sit above it. */}
              <Link
                to={entityHref(s.id)}
                className="font-mono text-[13px] font-semibold text-ink-1 no-underline after:absolute after:inset-0 after:content-['']"
              >
                {s.key}
                <span className="sr-only"> {s.title}</span>
              </Link>
              <StatusBadge work={work} size="sm" />
            </span>
            <span className="text-[13px] font-medium leading-snug text-ink-1">{s.title}</span>
            <span className="line-clamp-2 text-[11px] leading-snug text-ink-3">{mdToPlain(s.goal, 80)}</span>
            <span className="relative z-10 mt-auto flex min-w-0 flex-wrap items-center gap-1 pt-1">
              {result && result !== 'NOT RUN' && (
                <span className="text-[11px] text-ink-2">
                  结果 <span className="font-medium text-ink-1">{RESULT_LABEL[result as Result] ?? result}</span>
                </span>
              )}
              {s.versions.length === 0 && <span className="text-[11px] text-ink-3">无承载版本</span>}
              {s.versions.map(v => (
                <EntityChip key={v} id={v} size="sm" showTitle={false} />
              ))}
            </span>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
