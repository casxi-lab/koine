// Lifecycle of a register row (finding, owner decision) or a file (ADR, record): steps from first
// appearance through state changes to removal, each with its time, PR and commit, and the time
// between steps, and (with `docPath`) a link to the document as it was at that commit. Horizontal
// on wide screens (steps evenly spaced; the gap label carries the duration), vertical on phones.

import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import type { EntityId, Time } from '@shared/model';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { pathUrl } from '@/lib/github';
import { CommitLink, Stamp } from './ui';

export interface LifeStep {
  key: string;
  title: ReactNode;
  t?: Time;
  pr?: EntityId;
  commit?: string;
  repo?: string;
  /** start: first appearance; change: state change; end: removed/closed; now: still current (no time). */
  tone: 'start' | 'change' | 'end' | 'now';
  note?: ReactNode;
}

const DAY_MS = 86_400_000;

export function gapLabel(a?: Time, b?: Time): string | undefined {
  if (!a || !b) return undefined;
  const ms = Date.parse(b) - Date.parse(a);
  if (!Number.isFinite(ms) || ms < 0) return undefined;
  if (ms < 3_600_000) return `${Math.max(1, Math.round(ms / 60_000))} 分钟后`;
  if (ms < DAY_MS) return `${Math.round(ms / 3_600_000)} 小时后`;
  return `${Math.round(ms / DAY_MS)} 天后`;
}

export function Lifecycle({
  steps, className, label = '生命周期', docPath, docLabel = '当时的状态页',
}: {
  steps: LifeStep[];
  className?: string;
  label?: string;
  /** casxi-build path of the page the row lives on, or the one it was on at a time: each step links it at the step's commit. */
  docPath?: string | ((t: Time | undefined) => string | undefined);
  docLabel?: string;
}) {
  const atlas = useAtlas();
  if (steps.length === 0) return null;
  return (
    <ol aria-label={label} className={cn('relative grid min-w-0 grid-cols-1 gap-0 md:auto-cols-fr md:grid-flow-col', className)}>
      {steps.map((s, i) => {
        const prev = steps[i - 1];
        const gap = prev ? gapLabel(prev.t, s.t) : undefined;
        const last = i === steps.length - 1;
        const page = typeof docPath === 'function' ? docPath(s.t) : docPath;
        return (
          <li key={s.key} className="relative grid min-w-0 grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0 md:grid-cols-1 md:gap-x-0 md:pb-0 md:pr-4">
            {/* Connector to the next step: vertical on phones, horizontal on wide screens. */}
            {!last && (
              <>
                <span aria-hidden className={cn('absolute bottom-0 left-[9.5px] top-5 w-px md:hidden', steps[i + 1].tone === 'now' ? 'border-l border-dashed border-line-strong' : 'bg-line-strong')} />
                <span
                  aria-hidden
                  className={cn('absolute left-5 right-0 top-[9.5px] hidden h-px md:block', steps[i + 1].tone === 'now' ? 'border-t border-dashed border-line-strong' : 'bg-line-strong')}
                />
                {gapLabel(s.t, steps[i + 1].t) && (
                  <span className="absolute left-[calc(50%+0.625rem)] top-[2px] hidden -translate-x-1/2 whitespace-nowrap bg-surface px-1.5 text-[11px] leading-4 text-ink-3 md:block">
                    {gapLabel(s.t, steps[i + 1].t)}
                  </span>
                )}
              </>
            )}
            <span className="relative z-[1] flex h-5 items-center md:mb-2">
              <Marker tone={s.tone} current={last} />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              {gap && <span className="text-[11px] text-ink-3 md:hidden">{gap}</span>}
              <div className="text-[13px] font-medium leading-snug text-ink-1">{s.title}</div>
              {(s.t || s.pr || s.commit) && (
                <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
                  <Stamp t={s.t} pr={s.pr} />
                  {s.commit && <CommitLink repo={s.repo ?? 'casxi-build'} sha={s.commit} />}
                  {s.commit && page && (s.repo ?? 'casxi-build') === 'casxi-build' && (
                    <a
                      href={pathUrl('casxi-build', s.commit, page, atlas.repos)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-5 items-center gap-1 rounded px-1 text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:h-8"
                      title={`${page} 在这次提交时的内容`}
                    >
                      <ExternalLink className="size-3" aria-hidden />
                      {docLabel}
                    </a>
                  )}
                </span>
              )}
              {s.note && <div className="text-xs leading-relaxed text-ink-2">{s.note}</div>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Marker({ tone, current }: { tone: LifeStep['tone']; current: boolean }) {
  if (tone === 'now') {
    return <span className="size-[19px] rounded-full border-2 border-dashed border-line-strong bg-surface" />;
  }
  if (tone === 'end') {
    return (
      <span className="flex size-[19px] items-center justify-center rounded-full border-2 border-ink-2 bg-surface">
        <span className="size-[7px] rounded-[2px] bg-ink-2" />
      </span>
    );
  }
  return (
    <span className={cn('flex size-[19px] items-center justify-center rounded-full border-2 bg-surface', current ? 'border-ink-1' : 'border-ink-3')}>
      <span className={cn('size-[7px] rounded-full', current ? 'bg-ink-1' : tone === 'start' ? 'bg-ink-3' : 'bg-ink-2')} />
    </span>
  );
}
