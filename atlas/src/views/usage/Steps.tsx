// By batch and by phase (src/board/usage-steps.ts): above the table what all its tasks used in each stage, and beside a task each of its
// batches and phases, and how it stands beside the tasks of its project that are done.

import { useMemo } from 'react';
import type { Detail, Tally } from '@shared/usage/tally';
import { axisOf } from '@/board/usage-chart';
import type { FactOf, NameOf, Row, View } from '@/board/usage-page';
import { noBatchText, partsOf, partsText, peersOf, readDot, stagesOf, VAGUE } from '@/board/usage-steps';
import { Names } from '@/components/Names';
import { Card } from '@/components/ui/card';
import { useWidth } from '@/views/overview/chart';
import { Block } from './Detail';
import { hatched, Said, SplitBar } from './parts';
import { Reader, Readout, Text, type Cursor } from './Plot';

/** Steps of the ink, no two beside each other alike; what is of no phase that anybody can name is hatched. */
const ink = (part: number): string => `color-mix(in oklab, var(--ink-1) ${part}%, var(--surface))`;
const STAGE: Readonly<Record<string, string>> = { before: ink(24), [VAGUE]: hatched(ink(60)), implementing: ink(100), review: ink(66), merging: ink(48), recording: ink(32) };

export function Stages({ tally, rows, view, nameOf }: { tally: Tally; rows: readonly Row[]; view: View; nameOf: NameOf }) {
  const stages = useMemo(() => stagesOf(tally, rows, view, nameOf), [tally, rows, view, nameOf]);
  if (!stages) return null;
  const { lines, text } = stages;
  return (
    <Card className="mb-3 px-4 py-3" data-testid="usage-stages">
      <h3 className="text-[13px] font-semibold text-ink-1">这些任务合起来，花在哪个阶段</h3>
      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2"><Names text={text} /></p>
      {lines.some(l => l.part > 0) && <span aria-hidden className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[3px]">{lines.map(l => l.part > 0 && <i key={l.key} className="min-w-0.5" style={{ flex: `${l.part} 0 0`, background: STAGE[l.key] }} />)}</span>}
      {lines.length > 0 && (
        <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px] sm:grid-cols-3 xl:grid-cols-6">
          {lines.map(l => (
            <li key={l.key} data-stage={l.key} className="flex min-w-0 items-start gap-1.5">
              <i aria-hidden className="mt-1 size-2.5 shrink-0 rounded-[3px] border border-line" style={{ background: STAGE[l.key] }} />
              <span className="min-w-0"><span className="block text-ink-2">{l.word}</span><b className="tabular font-semibold text-ink-1" data-of="share">{l.share}</b> <span className="tabular whitespace-nowrap text-ink-2" data-of="value">{l.value}</span></span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface Shown { tally: Tally; task: string; detail: Detail; factOf: FactOf; view: View; nameOf: NameOf }

export function Batches({ tally, task, detail, factOf, view: { unit, range, account }, nameOf }: Shown) {
  const why = noBatchText(tally, task, factOf(task));
  if (why) return <Block title="每一批、每个阶段用了多少"><p className="mt-1 text-[13px] text-ink-2" data-testid="usage-no-batches">{why}</p></Block>;
  return ([['batch', '每一批用了多少'], ['phase', '每个阶段用了多少']] as const).map(([by, title]) => {
    const lines = partsOf(tally, detail, unit, by), max = Math.max(...lines.map(l => l.amount.total));
    return (
      <Block key={by} title={title} note={<Names text={partsText(lines, range !== 'all' || account !== undefined, nameOf)} />}>
        <ul className="@container mt-2 grid gap-1.5 text-[13px]" data-parts={by}>
          {lines.map(l => (
            <li key={l.key} data-part={l.key} className="grid grid-cols-[minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 @xs:grid-cols-[8rem_minmax(0,1fr)_auto_3.5rem]">
              <span className="col-span-full text-ink-2 @xs:col-span-1">{l.word}</span><SplitBar {...l.amount} max={max} vague={by === 'phase' && l.key === VAGUE} />
              <b className="tabular min-w-[3.75rem] whitespace-nowrap text-right font-semibold" data-of="value">{l.value}</b><span className="tabular whitespace-nowrap text-right text-[12px] text-ink-2" data-of="share">{l.share}</span>
            </li>
          ))}
        </ul>
      </Block>
    );
  });
}

const DOTS = 48, BASE = 60;
/** One axis, a dot for each task; the arrow keys go from one to the next. */
export function Peers({ tally, task, detail, factOf, view: { unit }, nameOf, cursor, onCursor }: Shown & { cursor: Cursor | undefined; onCursor: (next: Cursor | undefined) => void }) {
  const [box, width] = useWidth<HTMLDivElement>(), { text, note, dots, me, median } = useMemo(() => peersOf(tally, task, detail, factOf, unit, nameOf), [tally, task, detail, factOf, unit, nameOf]);
  const title = '和同项目做完的任务比', said = <span data-testid="usage-peers"><Said text={text} /></span>;
  if (dots.length === 0) return <Block title={title}><p className="mt-1 text-[13px] text-ink-2">{said}</p></Block>;
  const axis = axisOf(width, dots.map(d => d.total), me, median, unit), place = (i: number) => axis.at(dots[i].total), read = (i: number) => readDot(dots[i], unit);
  const nearest = (x: number) => dots.reduce((best, _, i) => (Math.abs(place(i) - x) < Math.abs(place(best) - x) ? i : best), 0), at = cursor && Math.min(cursor.cell, dots.length - 1);
  return (
    <Block title={title}>
      <p className="mt-1 text-[13px] leading-relaxed">{said}</p>
      <Reader name={title} each="一个一个" box={box} cells={dots.length} cellAt={nearest} middle={place} read={read} cursor={cursor} onCursor={onCursor} className="relative mt-2" style={{ height: BASE + 20 }}>
        {width > 0 && (
          <svg aria-hidden width={width} height={BASE + 20} className="block overflow-visible">
            <path d={`M0,${BASE + 0.5}H${width}`} stroke="var(--axis)" />
            {axis.ticks.map(l => <Text key={l.text} label={l} y={BASE + 16} />)}
            <path d={`M${axis.at(median)},34V${BASE}`} stroke="var(--ink-2)" strokeWidth={1.5} data-median />
            <Text label={axis.median} y={28} /><Text label={axis.me} y={11} strong />
            {dots.map((d, i) => !d.own && <circle key={d.task} cx={place(i)} cy={DOTS} r={5} fill="var(--surface)" stroke="var(--ink-3)" strokeWidth={1.5} data-dot={d.task} />)}
            {dots.map((d, i) => d.own && <circle key={d.task} cx={place(i)} cy={DOTS} r={6.5} fill="var(--ink-1)" stroke="var(--surface)" strokeWidth={2} data-dot={d.task} data-own />)}
            {at !== undefined && <circle cx={place(at)} cy={DOTS} r={10} fill="none" stroke="var(--ink-1)" strokeWidth={1.5} />}
          </svg>
        )}
      </Reader>
      <Readout cursor={cursor} read={i => read(Math.min(i, dots.length - 1))} hint="点一个点，看是哪个任务" />
      <p className="mt-1.5 text-[12px] text-ink-2">{note}</p>
    </Block>
  );
}
