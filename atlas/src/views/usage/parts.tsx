// Small pieces of 用量统计: a sentence with its figures set off, a warning, a choice, the bar of a main session and its agents,
// the mark of how a task stands, the cells of figures, and the button under a chart that opens its numbers.

import { ChevronDown, ChevronUp, Circle, CircleHelp, TriangleAlert, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { STANDING, type Standing, type Tile } from '@/board/usage-page';
import { Names } from '@/components/Names';
import { StatusIcon } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { AGENTS, MAIN, shadeOf } from './Plot';

const FIGURE = /(\$[\d,.]+|[\d.]+%(?: 以上)?|[\d,.]+ (?:万|亿|个号)|[\d,]+(?= 输出 token))/;
export const Said = ({ text }: { text: string }) => <>{text.split(FIGURE).map((p, i) => (i % 2 === 1 ? <b key={i} className="tabular font-semibold">{p}</b> : <Names key={i} text={p} />))}</>;

export const Warning = ({ children }: { children: ReactNode }) => (
  <p className="flex min-w-0 items-start gap-2 text-[13px] text-ink-1">
    <TriangleAlert aria-hidden className="mt-[3px] size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} /><span className="min-w-0">{children}</span>
  </p>
);

/** A word and what is chosen, as one control; the system's own list opens on it. */
export function Choice({ name, value, options, onChange, className }: {
  name: string; value: string; options: readonly { value: string; label: string }[]; onChange: (value: string) => void; className?: string;
}) {
  return (
    <label className={cn('relative flex h-8 min-w-0 items-center gap-1.5 rounded-md border border-line bg-surface pl-2.5 text-[13px] hover:bg-wash focus-within:outline-2 focus-within:outline-ring md:pointer-coarse:h-11 max-md:h-12 max-md:flex-col max-md:items-start max-md:gap-0 max-md:pt-1', className)}>
      <span className="shrink-0 text-ink-3 max-md:text-[11px] max-md:leading-4">{name}</span>
      <select aria-label={name} value={value} onChange={ev => onChange(ev.target.value)} className="h-full min-w-0 max-w-full cursor-pointer appearance-none truncate bg-transparent pr-7 font-medium text-ink-1 outline-none max-md:absolute max-md:inset-0 max-md:w-full max-md:pl-2.5 max-md:pt-4">
        {options.map(o => <option key={o.value} value={o.value} className="bg-surface">{o.label}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-3.5 text-ink-3 max-md:bottom-2" />
    </label>
  );
}

/** Of what nobody can say which phase it was. */
export const hatched = (color: string): string => `repeating-linear-gradient(135deg, ${color} 0 2px, transparent 2px 4.5px)`;
/** As wide as `max` allows; the main session first. The figures stand beside it. */
export function SplitBar({ main, agents, max, vague }: { main: number; agents: number; max: number; vague?: boolean }) {
  const part = (v: number, color: string) => v > 0 && <i className="h-full last:rounded-r-[3px]" style={{ width: `${(v / max) * 100}%`, background: vague ? hatched(color) : color }} />;
  return <span aria-hidden className="flex h-2 min-w-0 gap-px">{max > 0 && <>{part(main, MAIN)}{part(agents, AGENTS)}</>}</span>;
}
/** In the ink, or in the hue of the one project it is of. */
export const SplitKey = ({ project }: { project?: string }) => (
  <span className="inline-flex items-center gap-2.5 text-[11px] font-normal text-ink-2">
    {([['主会话', 'main'], ['子代理', 'agents']] as const).map(([word, tone]) => <span key={word} className="inline-flex items-center gap-1"><i aria-hidden className="size-2 rounded-[2px]" style={{ background: shadeOf(project, tone) }} />{word}</span>)}
  </span>
);

const MARK: Readonly<Record<Standing, ReactNode>> = {
  yours: <User aria-hidden className="size-3.5 shrink-0 text-warning" strokeWidth={2.5} />,
  active: <StatusIcon work="IN PROGRESS" />, blocked: <StatusIcon work="BLOCKED" />, done: <StatusIcon work="COMPLETE" />, cancelled: <StatusIcon work="CANCELLED" />,
  late: <Circle aria-hidden className="size-3.5 shrink-0 text-ink-3" />, fresh: <Circle aria-hidden className="size-3.5 shrink-0 text-ink-3" />,
  unknown: <CircleHelp aria-hidden className="size-3.5 shrink-0 text-ink-3" />,
};
export const StandingMark = ({ standing }: { standing: Standing }) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap" data-standing={standing}>{MARK[standing]}{STANDING[standing]}</span>;

/** Each cell has a line above it and before it, of which the outermost are cut off: no line is left over in a last row that is not full. */
export const Tiles = ({ tiles, name, className }: { tiles: readonly Tile[]; name: string; className?: string }) => (
  <div className="overflow-hidden rounded-xl border border-line bg-surface">
    {/* `className` has the columns alone: a margin here would show the lines that are cut off. */}
    <ul aria-label={name} className={cn('-ml-px -mt-px grid', className)}>
      {tiles.map(t => (
        <li key={t.key} data-tile={t.key} className="flex min-w-0 flex-col gap-0.5 border-l border-t border-line px-3.5 py-3">
          <span className="text-[12px] text-ink-2">{t.word}</span>
          <b className="tabular text-xl font-semibold leading-tight text-ink-1">{t.value}</b>
          {t.note && <span className="text-[12px] leading-snug text-ink-2"><Names text={t.note} /></span>}
          {t.change && (
            // More is neither good nor bad: an arrow, and the word for who does not see it.
            <span className="mt-0.5 text-[12px] leading-snug text-ink-1" data-of="change">
              {t.change.up !== undefined && <><span aria-hidden>{t.change.up ? '↑' : '↓'} </span><span className="sr-only">{t.change.up ? '多了 ' : '少了 '}</span></>}{t.change.text}
            </span>
          )}
        </li>
      ))}
    </ul>
  </div>
);

export function NumbersButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return <Button variant="ghost" size="sm" className="-ml-2.5 mt-2 max-md:h-11" aria-expanded={open} onClick={onToggle}>{open ? '收起数字' : '看数字'}<Chevron /></Button>;
}
export const HEAD = 'border-b border-line px-2 py-1.5 text-left text-[12px] font-medium text-ink-3', CELL = 'border-b border-line px-2 py-1.5 whitespace-nowrap';
