// What the filters of 用量统计 are made of, for the card of a wide window (./Filters.tsx) and for the panel of a phone (./FilterPanel.tsx): one step
// back and on, 对比上一时段 with the reason why not, the products, the kinds of session, the projects and the accounts, of each of which several can be
// chosen, the two ends of 自定义, and the unit. What cannot be pressed now keeps the focus and says why: it is `aria-disabled`, not `disabled`.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { customOf, endOf, endsOf, rangeOf, stepOf, wordsOf, type Range } from '@shared/usage/range';
import { hasAntigravity, type Tally, type Unit } from '@shared/usage/tally';
import { accountsOf, having, havingProduct, noBefore, noEnds, PRODUCT, PRODUCTS, projectsOf, projectText, SOURCE, SOURCES, toggled, UNIT, type NameOf, type Stretch, type View } from '@/board/usage-page';
import { Names } from '@/components/Names';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { dayOf } from '@/lib/format';
import type { Change } from './open';

export interface Choosing { tally: Tally; view: View; stretch: Stretch; nameOf: NameOf; was?: Range; change: Change }

export const DIM = 'aria-disabled:cursor-default aria-disabled:opacity-45';
/** One step back or on; where there is none it says why. */
export function Arrow({ on, view, stretch: { clock }, was, change }: { on: 1 | -1 } & Pick<Choosing, 'view' | 'stretch' | 'was' | 'change'>) {
  const to = stepOf(view.range, on, clock, was), word = on < 0 ? '往前一段' : '往后一段';
  // It goes on from what is chosen by then, so that two presses at once are two steps.
  return (
    <Button
      size="icon" className={cn('size-8 max-md:size-11', DIM)} aria-label={word} aria-disabled={!to} title={to ? `${word}：${wordsOf(to.range, clock).text}` : on < 0 ? '更早没有数' : '已经到现在'}
      onClick={() => change((now, from) => stepOf(now.range, on, clock, from) ?? {})}
    >{on < 0 ? <ChevronLeft /> : <ChevronRight />}</Button>
  );
}

/** The switch, and beside it, for a finger too, why it is of no use now. `word`: what a narrow row has room for; `told`: what says there why not. */
export function Compare({ view: { compare }, stretch: { chosen }, change, word, className, told }: Pick<Choosing, 'view' | 'stretch' | 'change'> & { word?: string; className?: string; told?: string }) {
  const why = noBefore(chosen), on = compare && !why, own = useId(), id = told ?? own;
  return (
    <>
      <button
        type="button" aria-pressed={on} aria-disabled={why !== undefined} aria-label={word && '对比上一时段'} aria-describedby={why && id} onClick={() => !why && change(v => ({ compare: !v.compare }))}
        className={cn('h-8 shrink-0 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium max-md:h-11', DIM, on ? CHOSEN : 'border-line-strong text-ink-2', !why && !on && 'hover:bg-wash hover:text-ink-1', className)}
      >{word ?? '对比上一时段'}</button>
      {why && !told && <span id={id} className="text-[12px] text-ink-2" data-testid="usage-no-compare">{why}</span>}
    </>
  );
}
/** Beside the hue of a project it is the line around it and the weight of the letters that say it. */
const CHOSEN = 'border-ink-1 bg-wash-strong text-ink-1 shadow-[inset_0_0_0_1px_var(--ink-1)]';

export const Units = ({ view, change }: Pick<Choosing, 'view' | 'change'>) => (
  <SegmentedControl<Unit>
    size="sm" aria-label="单位" value={view.unit} onChange={unit => change({ unit })}
    options={(Object.keys(UNIT) as Unit[]).map(u => ({ value: u, label: UNIT[u].word, title: UNIT[u].title }))}
  />
);
export const Sources = ({ view, change }: Pick<Choosing, 'view' | 'change'>) => (
  <SegmentedControl size="sm" aria-label="来源" value={view.source} onChange={source => change({ source })} options={SOURCES.map(s => ({ value: s, label: SOURCE[s] }))} />
);
/** The accounts of the one that is not chosen are chosen no more. */
export const Products = ({ tally, view, change }: Pick<Choosing, 'tally' | 'view' | 'change'>) => (
  <SegmentedControl size="sm" aria-label="产品" value={view.product} onChange={product => change(v => havingProduct(tally, product, v))} options={PRODUCTS.map(p => ({ value: p, label: PRODUCT[p] }))} />
);

/** Several of one kind; none chosen is all of them. An account has no hue of its own: those are the projects'. The accounts of the two products stand apart: in
 * the card of a wide window by a line between them, for each says in its own name whose it is, and in the panel of a phone each under its word. */
export function Several({ of, tally, view, nameOf, change }: Pick<Choosing, 'tally' | 'view' | 'nameOf' | 'change'> & { of: 'projects' | 'accounts' }) {
  const projects = of === 'projects', listOf = (v: View) => (projects ? projectsOf(tally) : accountsOf(tally, v.product)), row = 'flex min-w-0 flex-wrap gap-1.5 max-md:gap-2';
  const pills = (all: readonly string[]) => all.map(x => {
    const on = view[of].includes(x);
    return (
      <button
        key={x} type="button" aria-pressed={on} data-choose={x} onClick={() => change(v => having(of, toggled(listOf(v), v[of], x)))}
        className={cn('inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-left text-[13px] max-md:min-h-11 max-md:px-3.5 max-md:text-[14px] pointer-coarse:min-h-11', on ? cn('font-medium', CHOSEN) : 'border-line-strong text-ink-1 hover:bg-wash')}
      >
        {projects ? <><ProjectStripe project={x} className="h-3.5 self-center" /><span>{projectText(x)}</span></> : <span className="min-w-0"><Names text={nameOf(x)} /></span>}
      </button>
    );
  });
  const name = projects ? '项目，可以选几个' : '账号，可以选几个';
  if (projects || !hasAntigravity(tally)) return <div role="group" aria-label={name} className={row}>{pills(listOf(view))}</div>;
  return (
    // Where the second ones go on a line of their own, the line before them is outside of what is cut off here, which leaves room for the ring of the focus.
    <div role="group" aria-label={name} className="flex min-w-0 flex-wrap gap-x-6 gap-y-1.5 max-md:grid max-md:gap-y-3 md:[clip-path:inset(-0.5rem)]">
      {(['claude', 'antigravity'] as const).filter(p => view.product === 'all' || view.product === p).map(p => (
        <div key={p} role="group" aria-label={PRODUCT[p]} className={cn(row, 'relative md:[&+&]:before:absolute md:[&+&]:before:inset-y-0 md:[&+&]:before:-left-3 md:[&+&]:before:border-l md:[&+&]:before:border-line-strong')}><span aria-hidden className="basis-full text-[12px] text-ink-2 md:hidden">{PRODUCT[p]}</span>{pills(accountsOf(tally, p))}</div>
      ))}
    </div>
  );
}

const FIELD = 'h-8 rounded-md border border-line bg-surface px-2 text-[13px] text-ink-1 max-md:h-11 max-md:text-[16px]';
/** The second one left out: up to now. */
interface Written { from: string; to?: string }
/** What is in the fields, while that is no stretch, or not yet the one on the page: the stretch that is chosen with it, and the one that was on
 * the page as it was written. */
interface Draft extends Written { on: Range; seen: Range }
/**
 * From which hour to which, or up to now, in the hours of Los Angeles. What is no such time, or does not begin before it ends, is said and
 * changes nothing. What is typed into a date is one step of the history however many times it is a day on the way.
 */
export function Ends({ view: { range }, stretch: { clock }, change, className }: Pick<Choosing, 'view' | 'stretch' | 'change'> & { className?: string }) {
  const [draft, setDraft] = useState<Draft>(), typing = useRef(false), id = useId();
  // What was being written while something else was chosen is gone.
  useEffect(() => setDraft(d => (d?.on === range ? { ...d, seen: range } : undefined)), [range]);
  // Back may come before the page has drawn what was written; then the stretch on it stays the same, and only this tells.
  useEffect(() => {
    const gone = () => {
      typing.current = false;
      setDraft(undefined);
    };
    window.addEventListener('popstate', gone);
    return () => window.removeEventListener('popstate', gone);
  }, []);
  const chosen = (of: Range): Written => endsOf(customOf(of, clock))!, { from, to }: Written = draft && [draft.on, draft.seen].includes(range) ? draft : chosen(range), why = noEnds(from, to, clock);
  /** Whether it was taken. The address may be ahead of what is on the page (./open.tsx), so that it is what `edit` goes by. */
  const put = (edit: (ends: Written) => Written, replace = false): boolean => {
    let taken = false;
    change(({ range: now }) => {
      const next = edit(draft?.on === now ? draft : chosen(now)), made = noEnds(next.from, next.to, clock) ? undefined : rangeOf(next.from, next.to);
      taken = made !== undefined;
      setDraft({ ...next, on: made ?? now, seen: range });
      return made ? { range: made } : {};
    }, { replace });
    return taken;
  };
  const end = (word: string, value: string, set: (edit: (stamp: string) => string, replace?: boolean) => boolean, hours: readonly number[]) => {
    const [day, hour] = value.split('T');
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5 max-md:flex">
        <input
          type="date" aria-label={`${word}的日期`} aria-describedby={why && id} aria-invalid={why !== undefined} value={day} min={dayOf(new Date(clock.zero))} className={cn(FIELD, 'min-w-0 max-md:flex-1')}
          onFocus={() => { typing.current = false; }} onChange={({ target: { value: next } }) => { if (set(s => `${next}T${s.split('T')[1]}`, typing.current)) typing.current = true; }}
        />
        <select aria-label={`${word}的钟点`} value={hour} onChange={({ target: { value: next } }) => set(s => `${s.split('T')[0]}T${next}`)} className={cn(FIELD, 'tabular')}>
          {hours.map(h => String(h).padStart(2, '0')).map(h => <option key={h} value={h}>{h}:00</option>)}
        </select>
      </span>
    );
  };
  return (
    <div role="group" aria-label="自定义的起止" className={cn('flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-ink-2', className)} data-testid="usage-ends">
      <Row word="起">{end('起', from, (edit, replace) => put(ends => ({ ...ends, from: edit(ends.from) }), replace), HOURS)}</Row>
      <Row word="止">
        {to !== undefined && end('止', to, (edit, replace) => put(ends => ({ ...ends, to: edit(ends.to ?? to) }), replace), HOURS.map(h => h + 1))}
        <Button size="sm" className={cn('max-md:h-11', to === undefined && CHOSEN)} aria-pressed={to === undefined} onClick={() => put(ends => ({ from: ends.from, to: ends.to === undefined ? endOf(clock) : undefined }))}>到现在</Button>
      </Row>
      {why && <p id={id} role="alert" className="basis-full text-[12px] text-ink-1">{why}，数还是原来那一段的。</p>}
    </div>
  );
}
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const Row = ({ word, children }: { word: string; children: ReactNode }) => <span className="inline-flex min-w-0 flex-wrap items-center gap-1.5 max-md:flex max-md:basis-full max-md:flex-nowrap"><span className="shrink-0">{word}</span>{children}</span>;
