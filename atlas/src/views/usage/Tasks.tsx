// 每个任务用了多少: a table of the tasks that used something in what is chosen, the first few of them until the reader asks for the rest; where it
// has no room each task is a line of its own, and its order is a choice. Above it what they used in each stage (./Steps.tsx). What a
// task did opens in ./TaskPanel.tsx.

import { ArrowDown, ArrowUp, ChevronDown, ChevronUp } from 'lucide-react';
import type { Entry, Tally } from '@shared/usage/tally';
import { activeText, amountText, apartText, BARE, columnText, HALF, inState, isHalf, partText, SORTS, sortedBy, STATE_FILTER, STATES, tableNotes, tableText, withoutText, type FactOf, type NameOf, type Row, type SortKey, type StateFilter, type View } from '@/board/usage-page';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Choice } from '@/components/ui/choice';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { useKept } from '@/lib/kept';
import { useIsDesktop, useMediaQuery } from '@/lib/media';
import { Said, SplitBar, SplitKey, StandingMark } from './parts';
import { TaskLink, type Change } from './open';
import { Stages } from './Steps';

interface Props {
  tally: Tally;
  /** In the table's order; of every state, then of the one that is chosen. */
  all: Row[];
  rows: Row[];
  /** In percent of a week: what was used of the weeks that are not counted here. */
  aside: readonly Entry[];
  view: View;
  factOf: FactOf;
  nameOf: NameOf;
  now: number;
  change: Change;
}

export function Tasks({ tally, all, rows, aside, view, factOf, nameOf, now, change }: Props) {
  const wide = useMediaQuery('(min-width: 1400px)'), beside = useMediaQuery('(min-width: 900px)'), first = useIsDesktop() ? 12 : 6, [open, setOpen] = useKept(false, 'usage-tasks');
  const shown = open ? rows : rows.slice(0, first), max = Math.max(0, ...rows.map(r => r.amount.total)), { sort } = view, said = tableText(tally, rows, view, nameOf, now), apart = apartText(tally, all, aside, view, factOf);
  const Chevron = open ? ChevronUp : ChevronDown, Arrow = sort.desc ? ArrowDown : ArrowUp;
  const controls = all.length > 0 && (
    <>
      <SegmentedControl<StateFilter> size="sm" aria-label="状态" value={view.state} onChange={v => change({ state: v })} options={STATES.map(s => ({ value: s, label: `${STATE_FILTER[s]} ${inState(all, s).length}` }))} />
      {!wide && (
        <span className="flex min-w-0 items-center gap-1.5">
          <Choice name="排序" value={sort.key} options={SORTS.map(k => ({ value: k, label: columnText(k, view.unit) }))} onChange={v => change({ sort: sortedBy(sort, v as SortKey) })} className="max-md:w-40" />
          <Button size="icon" className="size-8 max-md:size-12" aria-label={sort.desc ? '现在从大到小，点一下反过来' : '现在从小到大，点一下反过来'} onClick={() => change({ sort: { ...sort, desc: !sort.desc } })}><Arrow /></Button>
        </span>
      )}
    </>
  );
  return (
    <Section
      id="usage-tasks" title="每个任务用了多少" count={rows.length > 0 ? rows.length : undefined} description={rows.length > 0 && said ? <Said text={said} /> : undefined}
      actions={beside && controls}
    >
      {/* Beside the title they would leave it no room. */}
      {!beside && controls && <div className="-mt-1 mb-3 flex flex-wrap items-center gap-2">{controls}</div>}
      <Stages tally={tally} rows={rows} view={view} nameOf={nameOf} />
      {rows.length === 0 ? <Card className="px-4 py-3.5 text-[13px] text-ink-2" data-testid="usage-no-tasks"><Names text={`${said}${apart ?? ''}`} /></Card> : (
        <Card className="overflow-hidden">
          {wide ? <Table rows={shown} max={max} view={view} nameOf={nameOf} change={change} /> : <ul className="divide-y divide-line" data-testid="usage-tasks">{shown.map(r => <Line key={r.task} row={r} max={max} view={view} nameOf={nameOf} />)}</ul>}
          {rows.length > first && (
            <button type="button" data-more aria-expanded={open} onClick={() => setOpen(!open)} className="flex h-11 w-full items-center justify-between border-t border-line px-4 text-[13px] text-ink-1 hover:bg-wash">
              {open ? `只看前 ${first} 个` : `另有 ${rows.length - first} 个`}<Chevron aria-hidden className="size-4 text-ink-3" />
            </button>
          )}
        </Card>
      )}
      {rows.length > 0 && <p className="mt-2 text-[12px] leading-relaxed text-ink-2" data-testid="usage-table-notes">{[...(apart ? [apart] : []), ...tableNotes(tally, rows, view)].join('')}</p>}
    </Section>
  );
}

const NUMBERS: readonly SortKey[] = ['agents', 'batches', 'hours'];
const agentsText = ({ amount }: Row, { source }: View): string => partText(amount, source) ?? '—';
const batchText = ({ batches }: Row): string => (batches > 0 ? String(batches) : '—');

/** That the figure is not all of it. */
function Without({ row, nameOf }: { row: Row; nameOf: NameOf }) {
  const text = withoutText(row.amount, nameOf);
  return text ? <span className="block text-[12px] text-ink-2" data-of="without"><Names text={text} /></span> : null;
}

/** The whole line opens the task for a mouse; the link in it does for the keyboard. */
function Table({ rows, max, view, nameOf, change }: { rows: Row[]; max: number } & Pick<Props, 'view' | 'nameOf' | 'change'>) {
  const { sort, unit } = view, cell = 'border-t border-line px-2.5 py-2 align-middle first:pl-4 last:pr-4';
  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]" data-testid="usage-tasks">
      <caption className="sr-only">每个任务用了多少；点表头换次序，点一行看细的</caption>
      {/* Each word of the head, with the arrow of the order, fits in its column on one line, at 1400 px too. */}
      <colgroup>{['24.5%', '8%', '10%', '12.5%', '21.5%', '10%', '5.5%', '8%'].map((width, i) => <col key={i} style={{ width }} />)}</colgroup>
      <thead>
        <tr className="bg-wash">
          {SORTS.map(key => {
            const on = sort.key === key, Arrow = sort.desc ? ChevronDown : ChevronUp;
            return (
              <th key={key} scope="col" aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'} className={cn('px-2.5 py-1 text-left text-[12px] font-medium first:pl-4 last:pr-4', NUMBERS.includes(key) && 'text-right')}>
                <span className="inline-flex max-w-full items-center gap-2 whitespace-nowrap">
                  <button type="button" data-sort={key} onClick={() => change({ sort: sortedBy(sort, key) })} className={cn('inline-flex h-7 items-center gap-0.5 rounded hover:text-ink-1', on ? 'font-semibold text-ink-1' : 'text-ink-3')}>{columnText(key, unit)}{on && <Arrow aria-hidden className="size-3" />}</button>
                  {key === 'amount' && <SplitKey />}
                </span>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.task} data-task={r.task} className={cn('cursor-pointer hover:bg-wash', view.task === r.task && 'bg-wash-strong')} onClick={ev => !(ev.target as Element).closest('a') && ev.currentTarget.querySelector('a')?.click()}>
            <th scope="row" className={cn(cell, 'text-left font-normal')}>
              <TaskLink task={r.task} className="block text-ink-1 no-underline [overflow-wrap:anywhere] hover:underline"><RichTitle text={r.title} /></TaskLink><span className="font-mono text-[11px] text-ink-3">{r.number}</span>{isHalf(r.head) && <span className="ml-2 text-[11px] text-ink-2" data-half>{HALF}</span>}{r.bare && <span className="ml-2 text-[11px] text-ink-2" data-bare>{BARE}</span>}
            </th>
            <td className={cell}><span className="inline-flex items-center gap-1.5"><ProjectStripe project={r.project} className="h-3.5 self-center" />{projectLabel(r.project)}</span></td>
            <td className={cell}><StandingMark standing={r.standing} /></td>
            <td className={cn(cell, 'text-[12px] text-ink-2')}>{r.accounts.map(a => <span key={a} className="block"><Names text={nameOf(a)} /></span>)}</td>
            <td className={cell}>
              <span className="grid grid-cols-[minmax(0,1fr)_5.25rem] items-center gap-2"><SplitBar {...r.amount} max={max} /><b className="tabular whitespace-nowrap text-right font-semibold" data-of="amount">{amountText(r.amount, unit)}</b></span>
              <Without row={r} nameOf={nameOf} />
            </td>
            <td className={cn(cell, 'tabular text-right')} data-of="agents">{agentsText(r, view)}</td><td className={cn(cell, 'tabular text-right')} data-of="batches">{batchText(r)}</td><td className={cn(cell, 'tabular text-right')} data-of="hours">{activeText(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The same in two lines and a bar. The whole of it is the link. */
function Line({ row: r, max, view, nameOf }: { row: Row; max: number } & Pick<Props, 'view' | 'nameOf'>) {
  return (
    <li data-task={r.task} className={cn('relative grid min-w-0 gap-1.5 px-4 py-3 hover:bg-wash', view.task === r.task && 'bg-wash-strong')}>
      <div className="flex min-w-0 items-start justify-between gap-3 text-[14px] leading-snug text-ink-1">
        <TaskLink task={r.task} className="min-w-0 no-underline [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-['']"><RichTitle text={r.title} /></TaskLink><b className="tabular shrink-0 font-semibold" data-of="amount">{amountText(r.amount, view.unit)}</b>
      </div>
      <SplitBar {...r.amount} max={max} />
      <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-ink-2">
        <span className="inline-flex items-center gap-1.5 font-medium text-ink-1"><ProjectStripe project={r.project} className="h-3 self-center" />{projectLabel(r.project)}</span><span className="font-mono text-[11px]">{r.number}</span>
        <StandingMark standing={r.standing} />{isHalf(r.head) && <span data-half>{HALF}</span>}{r.bare && <span data-bare>{BARE}</span>}{view.source === 'all' && <span>子代理 <span data-of="agents">{agentsText(r, view)}</span></span>}{r.batches > 0 && <span><span data-of="batches">{r.batches}</span> 批</span>}{!r.bare && <span><span data-of="hours">{activeText(r)}</span> 小时</span>}
        <span className="min-w-0"><Names text={r.accounts.map(nameOf).join('、')} whole /></span><Without row={r} nameOf={nameOf} />
      </p>
    </li>
  );
}
