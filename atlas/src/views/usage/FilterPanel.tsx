// The filters of 用量统计 on a phone: a panel from the bottom, with the times one under the other, each with where it begins, then the stretch before,
// the unit, the products, the kinds of session, the projects and the accounts, and two buttons that stay in sight. Each press has its effect at once. The
// ways out are the handle or the panel pulled down, a press beside it, 完成, Escape and Back; what becomes of the history is ./open.tsx.

import { Check } from 'lucide-react';
import { useRef, type ReactNode, type RefObject } from 'react';
import { customOf, pickedOf } from '@shared/usage/range';
import { hasAntigravity } from '@shared/usage/tally';
import { CLEARED, filtersOf, timesOf } from '@/board/usage-page';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { cn } from '@/lib/cn';
import { Compare, DIM, Ends, Products, Several, Sources, Units, type Choosing } from './choices';
import type { useView } from './open';

export function FilterPanel({ opener, now, panel, ...props }: Choosing & { now: number; panel: ReturnType<typeof useView>['panel']; opener: RefObject<HTMLElement | null> }) {
  const { tally, view, stretch: { clock }, change } = props, list = useRef<HTMLDivElement>(null), picked = pickedOf(view.range), none = filtersOf(view) === 0;
  return (
    <Sheet
      open={panel.open} onOpenChange={open => !open && panel.close()} title="筛选" mode="drawer" description={<span className="sr-only">管这一页上所有的数。选了就生效，“完成”只是收起。</span>}
      onOpenFocus={() => list.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })} onCloseFocus={() => opener.current?.focus({ preventScroll: true })}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" className={cn(FOOT, DIM)} aria-disabled={none} onClick={() => !none && change(CLEARED)}>清除全部筛选</Button>
          <Button variant="primary" size="lg" className={FOOT} onClick={panel.close}>完成</Button>
        </div>
      }
    >
      <h3 id="usage-times" className={HEADING}>时间</h3>
      <div ref={list} role="radiogroup" aria-labelledby="usage-times" className="-mx-2 mt-0.5">
        {timesOf(tally, view.range, now).map(({ value, label, note }) => {
          const on = value === picked;
          return (
            <button
              key={value} type="button" role="radio" aria-checked={on} onClick={() => change(v => ({ range: value === 'custom' ? customOf(v.range, clock) : value }))}
              className="grid min-h-11 w-full grid-cols-[1.25rem_auto_minmax(0,1fr)] items-center gap-3 rounded-lg px-2 text-left text-[15px] text-ink-1"
            >
              <Check aria-hidden strokeWidth={2.75} className={cn('size-[18px]', !on && 'invisible')} /><span className={cn('whitespace-nowrap', on && 'font-semibold')}>{label}</span><span className="tabular truncate text-right text-[13px] text-ink-2">{note}</span>
            </button>
          );
        })}
      </div>
      {picked === 'custom' && <Ends {...props} className="mb-3 mt-1" />}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1"><Compare {...props} className="px-4" /></div>
      <Part><Line word="单位"><Units {...props} /></Line></Part>
      {hasAntigravity(tally) && <Part><Line word="产品"><Products {...props} /></Line></Part>}
      <Part><Line word="来源"><Sources {...props} /></Line></Part>
      <Part><Many word="项目" /><Several of="projects" {...props} /></Part>
      <Part><Many word="账号" /><Several of="accounts" {...props} /></Part>
    </Sheet>
  );
}
const HEADING = 'text-[14px] font-semibold text-ink-1';
/** With larger letters its words go on in a second line. */
const FOOT = 'h-auto min-h-12 min-w-0 whitespace-normal px-2 py-1.5 leading-tight';
const Part = ({ children }: { children: ReactNode }) => <div className="mt-3 border-t border-line pt-3">{children}</div>;
const Line = ({ word, children }: { word: string; children: ReactNode }) => <div className="flex flex-wrap items-center justify-between gap-2"><h3 className={HEADING}>{word}</h3>{children}</div>;
const Many = ({ word }: { word: string }) => <><h3 className={HEADING}>{word}</h3><p className="mb-2 text-[12px] text-ink-2">都不选是全部{word}</p></>;
