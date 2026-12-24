// A task as a dot (src/board/dots.ts): one mark for each of the five states, told apart by shape as well as by colour,
// and in a batch filled like a clock by how far it has come. The milestone cards show a dot for each of their tasks.

import { Link } from 'react-router';
import type { Dot, DotState } from '@/board/dots';
import { entityHref } from '@/data';
import { cn } from '@/lib/cn';
import { plainTitle } from '@/lib/format';
import { useCanHover } from '@/lib/media';

/** The part of a circle from twelve o'clock on. */
function sector(fill: number): string {
  const a = 2 * Math.PI * fill;
  return `M7 7V2.75A4.25 4.25 0 ${fill > 0.5 ? 1 : 0} 1 ${(7 + 4.25 * Math.sin(a)).toFixed(2)} ${(7 - 4.25 * Math.cos(a)).toFixed(2)}Z`;
}

export function TaskMark({ state, fill, className }: { state: DotState; fill?: number; className?: string }) {
  return (
    <svg viewBox="0 0 14 14" className={cn('size-3.5 shrink-0', className)} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {state === 'planned' && <circle cx="7" cy="7" r="5.5" stroke="var(--ink-3)" />}
      {state === 'done' && (
        <>
          <circle cx="7" cy="7" r="6.5" fill="var(--st-good)" />
          <path d="M4.1 7.3 6.2 9.4 10 5.2" stroke="#fff" strokeWidth="1.6" />
        </>
      )}
      {state === 'going' && (
        <>
          <circle cx="7" cy="7" r="6.1" stroke="var(--st-active)" strokeWidth="1.4" />
          {fill === undefined || fill >= 1 ? <circle cx="7" cy="7" r={fill === undefined ? 1.8 : 4.25} fill="var(--st-active)" /> : <path d={sector(fill)} fill="var(--st-active)" />}
        </>
      )}
      {state === 'you' && (
        <>
          <circle cx="7" cy="7" r="6.75" fill="var(--ink-1)" />
          <path d="M7 3.7v3.7M7 10.1v.1" stroke="var(--surface)" strokeWidth="1.8" />
        </>
      )}
      {state === 'held' && (
        <>
          <rect x=".75" y=".75" width="12.5" height="12.5" rx="2.5" fill="var(--st-critical)" />
          <path d="M5.2 4.6v4.8M8.8 4.6v4.8" stroke="#fff" strokeWidth="1.8" />
        </>
      )}
    </svg>
  );
}

/** The dots of a card's tasks. With a mouse each opens its task; a finger would miss them, so there the card's own link takes the tap. */
export function TaskDots({ dots, className }: { dots: readonly Dot[]; className?: string }) {
  const links = useCanHover();
  return (
    <ul className={cn('flex min-w-0 flex-wrap gap-x-2.5 gap-y-1 text-[11px] leading-5 text-ink-2', className)}>
      {dots.map(d => {
        const quiet = d.state === 'done' || d.state === 'planned';
        const inner = (
          <>
            <TaskMark state={d.state} fill={d.fill} />
            <span className={cn('font-mono', quiet && 'text-ink-3')}>{d.short}</span>
            <span className={quiet ? 'sr-only' : 'font-medium text-ink-1'}>{d.text}</span>
          </>
        );
        const row = 'inline-flex items-center gap-1 whitespace-nowrap';
        return (
          <li key={d.id} className="flex" data-dot={d.id} data-state={d.state} data-phase={d.phase}>
            {links
              ? <Link to={entityHref(d.id)} title={`${plainTitle(d.title)}：${d.text}`} className={cn(row, 'relative z-10 text-inherit no-underline hover:underline')}>{inner}</Link>
              : <span className={row}>{inner}</span>}
          </li>
        );
      })}
    </ul>
  );
}

const LEGEND: { state: DotState; label: string; fill?: number }[] = [
  { state: 'planned', label: '未开工' }, { state: 'going', label: '进行中', fill: 3 / 8 }, { state: 'you', label: '等你' }, { state: 'held', label: '阻塞' }, { state: 'done', label: '完成' },
];

export function TaskLegend() {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-3" data-testid="task-legend">
      {LEGEND.map(l => <span key={l.state} className="inline-flex items-center gap-1"><TaskMark state={l.state} fill={l.fill} />{l.label}</span>)}
      <span>圈内填得越满，离这一批收尾越近</span>
    </span>
  );
}
