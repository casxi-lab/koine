// The filters of 用量统计, over everything under them: the time and the stretch before it, the unit of every figure, the product, the kind of session, the projects
// and the accounts. They stand in the address (./open.tsx, src/board/usage-page.ts). In a wide window all of them are laid out in one card; on
// a phone a line has the way to them, the steps back and on and what is chosen, and the rest is a panel from the bottom (./FilterPanel.tsx).

import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { customOf, pickedOf, wordsOf } from '@shared/usage/range';
import { hasAntigravity } from '@shared/usage/tally';
import { CLEARED, filtersOf, noBefore, PRODUCT, projectText, SOURCE, timesOf, type View } from '@/board/usage-page';
import { Names } from '@/components/Names';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { Arrow, Compare, DIM, Ends, Products, Several, Sources, Units, type Choosing } from './choices';
import { FilterPanel } from './FilterPanel';
import type { useView } from './open';

interface Props extends Choosing { now: number; panel: ReturnType<typeof useView>['panel'] }
/** Where the chosen stretch begins before the report does. */
const early = ({ tally, stretch: { chosen } }: Choosing): string | undefined => (chosen.from < 0 ? `数从 ${tally.days[0].slice(5)} 起` : undefined);

export function Filters(props: Props) {
  const desktop = useIsDesktop(), { panel } = props;
  // A phone that is turned has all of it in sight.
  useEffect(() => { if (desktop && panel.open) panel.close(); }, [desktop, panel]);
  return <div role="group" aria-label="筛选，管下面所有的数" data-testid="usage-filters">{desktop ? <Bar {...props} /> : <Narrow {...props} />}</div>;
}

function Bar(props: Props) {
  const { tally, view, stretch: { chosen, clock }, now, change } = props, picked = pickedOf(view.range), times = timesOf(tally, view.range, now), before = early(props), none = filtersOf(view) === 0;
  return (
    <Card className="grid gap-2.5 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <SegmentedControl
          size="sm" aria-label="时间" value={picked} options={times.map(({ value, label, note }) => ({ value, label, title: note }))}
          onChange={time => change(v => ({ range: time === 'custom' ? customOf(v.range, clock) : time }))}
        />
        <span className="inline-flex items-center gap-1.5">
          {chosen.time !== 'all' && <><Arrow on={-1} {...props} /><Arrow on={1} {...props} /></>}
          <span className={cn('tabular whitespace-nowrap text-[13px] font-medium text-ink-1', chosen.time !== 'all' && 'ml-1')} data-testid="usage-stretch">{wordsOf(view.range, clock).text}</span>
          {before && <span className="whitespace-nowrap text-[12px] text-ink-2" data-testid="usage-early">{before}</span>}
        </span>
        <span className="inline-flex items-center gap-2"><Compare {...props} /></span>
        {/* Where it has no room beside the time it is a line of its own, as those below. */}
        <span className="flex items-center gap-2 max-xl:basis-full xl:ml-auto"><span className="shrink-0 text-[12px] text-ink-2 xl:hidden">单位</span><Units {...props} /></span>
      </div>
      {picked === 'custom' && <Ends {...props} />}
      <div className="flex flex-wrap items-start gap-x-5 gap-y-2.5 border-t border-line pt-2.5">
        {hasAntigravity(tally) && <Named word="产品"><Products {...props} /></Named>}
        <Named word="来源"><Sources {...props} /></Named>
        <Named word="项目"><Several of="projects" {...props} /></Named>
        <Named word="账号"><Several of="accounts" {...props} /></Named>
        <Button variant="ghost" size="sm" className={cn('ml-auto', DIM)} aria-disabled={none} onClick={() => !none && change(CLEARED)}>清除全部筛选</Button>
      </div>
    </Card>
  );
}
const Named = ({ word, children }: { word: string; children: ReactNode }) => <div className="flex min-w-0 items-start gap-2"><span className="shrink-0 text-[12px] leading-8 text-ink-2">{word}</span>{children}</div>;

function Narrow(props: Props) {
  const { view, stretch: { chosen, clock }, nameOf, change, panel } = props, button = useRef<HTMLButtonElement>(null), n = filtersOf(view), [first, second] = wordsOf(view.range, clock).lines;
  const under = [early(props), noBefore(chosen)].filter(Boolean).join('；'), steps = chosen.time !== 'all', years = steps && /\d{4}-/.test(first + second);
  return (
    <>
      {/* On a narrow phone the stretch goes under the buttons, in one line: between the two arrows its ends with their hours have no room, and with
        * their years on no phone. */}
      <Card className="flex flex-wrap items-center gap-1.5 p-1.5">
        <Button ref={button} className="h-11 px-3" aria-label={n > 0 ? `筛选，选了 ${n} 样` : '筛选'} aria-haspopup="dialog" aria-expanded={panel.open} onClick={panel.show}>
          <SlidersHorizontal aria-hidden />筛选{n > 0 && <span className="tabular inline-flex size-5 items-center justify-center rounded-full bg-ink-1 text-[11px] font-semibold leading-none text-surface">{n}</span>}
        </Button>
        {steps && <Arrow on={-1} {...props} />}
        <span className={cn('tabular flex-1 whitespace-nowrap text-center text-[12px] leading-[1.35] text-ink-1 [&>*]:block', steps && (years ? 'max-[480px]:order-last max-[480px]:basis-full max-[480px]:[&>*]:inline' : 'max-[400px]:order-last max-[400px]:basis-full max-[400px]:[&>*]:inline'))} data-testid="usage-stretch">
          <span className="font-medium">{first}</span> <span className="text-ink-2">{second}</span>
        </span>
        {steps && <Arrow on={1} {...props} />}
        <Compare {...props} word="对比" told="usage-under" className={years ? 'max-[480px]:ml-auto' : 'max-[400px]:ml-auto'} />
      </Card>
      {under && <p id="usage-under" className="mt-1.5 px-1 text-[12px] text-ink-2" data-testid="usage-under">{under}</p>}
      {n > 0 && (
        <ul aria-label="选了的筛选" className="mt-2 flex flex-wrap gap-2">
          {view.product !== 'all' && <Chosen change={change} opener={button} word={`只算 ${PRODUCT[view.product]}`} without={() => ({ product: 'all' })} />}
          {view.source !== 'all' && <Chosen change={change} opener={button} word={`只算${SOURCE[view.source]}`} without={() => ({ source: 'all' })} />}
          {view.projects.map(p => <Chosen key={p} change={change} opener={button} word={projectText(p)} project={p} without={v => ({ projects: v.projects.filter(x => x !== p) })} />)}
          {view.accounts.map(a => <Chosen key={a} change={change} opener={button} word={nameOf(a)} without={v => ({ accounts: v.accounts.filter(x => x !== a) })} />)}
        </ul>
      )}
      <FilterPanel {...props} opener={button} />
    </>
  );
}
interface ChosenProps extends Pick<Choosing, 'change'> { word: string; project?: string; without: (view: View) => Partial<View>; opener: RefObject<HTMLButtonElement | null> }
/** A filter that is set, and a press away from being so no more. The focus goes on to the next one before it is gone, or after the last one to the way to all of them. */
const Chosen = ({ word, project, without, change, opener }: ChosenProps) => (
  <li className="min-w-0">
    <button
      type="button" aria-label={`去掉：${word}`}
      onClick={ev => { (ev.currentTarget.parentElement?.nextElementSibling?.querySelector('button') ?? opener.current)?.focus(); change(without); }}
      className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-line-strong bg-surface py-1 pl-3.5 pr-2.5 text-left text-[13px] text-ink-1 hover:bg-wash"
    >
      {project && <ProjectStripe project={project} className="h-3.5 self-center" />}<span className="min-w-0"><Names text={word} /></span><X aria-hidden className="size-3.5 shrink-0 text-ink-3" />
    </button>
  </li>
);
