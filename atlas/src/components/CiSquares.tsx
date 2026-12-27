// The checks of a pull request as small squares, one a check and 12 at most (squaresOf of src/board/github.ts), with how many
// passed and the names of those that failed. The four kinds differ in shape as well as in colour: full, half full, hollow,
// and struck through. The board and 待你决定 show a pull request with them.

import type { CSSProperties } from 'react';
import { checksText, failedText, passedOf, squaresOf, type PullLine, type Square } from '@/board/github';
import { cn } from '@/lib/cn';

const half = (c: string) => `linear-gradient(to top, ${c} 50%, transparent 50%)`;
const LOOK: Record<Square, CSSProperties> = {
  passed: { background: 'var(--st-good)' },
  running: { background: half('var(--ink-3)'), boxShadow: 'inset 0 0 0 1px var(--ink-3)' },
  cancelled: { boxShadow: 'inset 0 0 0 1px var(--ink-3)' },
  failed: { background: 'linear-gradient(to top right, var(--st-critical) 40%, var(--surface) 40% 60%, var(--st-critical) 60%)' },
};

/** What GitHub does not give reads as not read, never as passed. */
export function CiSquares({ ci, checks }: Pick<PullLine, 'ci' | 'checks'>) {
  if (!checks) return <span data-ci="unread">CI：没有读数</span>;
  if (checks.total === 0) return <span data-ci={ci.state}>{ci.text}</span>;
  return (
    <span data-ci={ci.state} className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 align-middle">
      <span role="img" aria-label={`CI，${checksText(checks)}`} className="inline-flex gap-px">
        {squaresOf(checks).map((k, i) => <i key={i} data-square={k} className="block h-2.5 w-1.5 rounded-[1.5px]" style={LOOK[k]} />)}
      </span>
      <span aria-hidden className="tabular">{passedOf(checks)}/{checks.total}</span>
      {checks.failures > 0 && <span aria-hidden className="font-medium text-critical-ink [overflow-wrap:anywhere]">{failedText(checks)} 没过</span>}
      {ci.state === 'unknown' && <span>{ci.text}</span>}
    </span>
  );
}

/** An open pull request with its checks; its hit area is 44 px high on a touch screen. */
export function PullChecks({ pull: p, className }: { pull: PullLine; className?: string }) {
  return (
    <span className={cn('inline-flex min-w-0 flex-wrap items-center gap-x-1.5', className)} data-pull={p.label}>
      <a href={p.href} target="_blank" rel="noreferrer" className="relative z-10 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3.5 pointer-coarse:after:content-['']">
        {p.label}
      </a>
      {p.draft && '（草稿）'}
      <CiSquares ci={p.ci} checks={p.checks} />
    </span>
  );
}
