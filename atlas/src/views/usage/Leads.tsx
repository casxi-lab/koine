// 项目会话: what each project's own sessions used along the time (src/board/usage-leads.ts), a line for each project on one scale under one of
// them all, by the hour or by the day; over that one, or over the only one, goes the line of the stretch before. One pointer reads all the
// lines at once. Of one project alone there are its whole figures and its sessions too. A line of 168 hours is a few paths, and the
// pointer draws none of them again.

import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { HOUR } from '@shared/usage/forecast';
import { cellsIn, courseOf, isTask, lanesOf, totalsOf, type Amount, type Cell, type Entry, type Lane, type Tally } from '@shared/usage/tally';
import { capsOf, cellAt, crossed, dayLabels, hourLabels, middleOf, pitchOf, placeOf, rowOf, type Frame, type Label } from '@/board/usage-chart';
import { beforeText, laneText, leadsText, leadsTitle, openedAt, readLanes, stepOf, wholeProject, wholeText } from '@/board/usage-leads';
import {
  amountText, detailTiles, EARLY, facingLine, forWhole, lineNotes, lineOf, onlyProject, opposedOf, overDays, overText, partText, projectsOf, projectText, time, UNIT, valueText, type NameOf, type Opposed, type Reading, type Stretch, type View,
} from '@/board/usage-page';
import { widthOf } from '@/board/quota-lanes';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { useWidth } from '@/views/overview/chart';
import { Beside, Models, Sessions, Tokens } from './Detail';
import type { Change } from './open';
import { CELL, HEAD, NumbersButton, Said, SplitKey, Tiles } from './parts';
import { frameOf, LineKey, MAIN, paled, Reader, Readout, Scale, scaleOf, shadeOf, Stairs, Text, type Cursor } from './Plot';

const ID = 'usage-leads';
/** `earlier`: what was used in the stretch before, where it stands against this one. */
interface Props { tally: Tally; entries: readonly Entry[]; earlier?: readonly Entry[]; view: View; stretch: Stretch; nameOf: NameOf; now: number; change: Change }

export function Leads({ tally, entries, earlier, view, stretch, nameOf, now, change }: Props) {
  const { range, unit } = view, project = onlyProject(view), { by, why } = stepOf(tally, stretch, view), clicked = useRef<string | undefined>(undefined);
  const { own, cells, lanes, course, against, beside } = useMemo(() => {
    const own = entries.filter(e => !isTask(e)), cells = cellsIn(tally, stretch.span, by), { before } = stretch.chosen;
    return {
      own, cells, beside: totalsOf(tally, own, unit).beside, lanes: lanesOf(tally, own, cells, unit, projectsOf(tally)), course: courseOf(tally, own, cells, unit),
      against: earlier && before && cells.length > 0 ? opposedOf(tally, earlier, before, cells, unit, e => !isTask(e)) : undefined,
    };
  }, [tally, entries, earlier, stretch, by, unit]);
  // What is above gets shorter or longer with the project: who chose it here goes on looking at this, and has the focus on the way back, or
  // again on the project he had, for what was pressed is gone.
  useEffect(() => {
    if (!clicked.current) return;
    const here = document.getElementById(ID);
    here?.scrollIntoView();
    here?.querySelector<HTMLElement>(project ? '[data-back]' : `[data-lane="${CSS.escape(clicked.current)}"] button`)?.focus({ preventScroll: true });
    clicked.current = undefined;
  }, [project]);
  const choose = (next: string | undefined) => { clicked.current = next ?? project; change({ projects: next === undefined ? [] : [next] }); };
  return (
    <Section
      id={ID} title={leadsTitle(lanes, view, beside)} description={lanes.length > 0 ? <span data-testid="usage-leads-said"><Said text={leadsText(tally, lanes, cells, course, view, nameOf, now, beside)} /></span> : undefined}
      actions={<>
        {view.projects.length > 0 && <Button size="sm" className="max-md:h-11" onClick={() => choose(undefined)} data-back>看全部项目</Button>}
        <SegmentedControl<'hour' | 'day'> size="sm" aria-label="按小时还是按天" value={by} onChange={step => change({ step })} options={[{ value: 'hour', label: '按小时', title: why, disabled: why !== undefined }, { value: 'day', label: '按天' }]} />
      </>}
    >
      {why && <p className="-mt-1 mb-3 text-[12px] text-ink-2" data-testid="usage-step-why">{why}</p>}
      <Card className="p-4">
        {lanes.length > 0 ? <Chart key={`${range} ${by}`} tally={tally} own={own} cells={cells} lanes={lanes} course={course} against={against} view={view} stretch={stretch} by={by} choose={choose} />
          : <p className="text-[13px] text-ink-2" data-testid="usage-no-leads"><Names text={`${leadsText(tally, lanes, cells, course, view, nameOf, now)}${(earlier && beforeText(tally, stretch, earlier, view, nameOf)) ?? ''}`} /></p>}
        {project && <Whole tally={tally} project={project} view={view} nameOf={nameOf} />}
      </Card>
    </Section>
  );
}

// --- the chart ----------------------------------------------------------------------------------

/** What is left when a part is taken away; of two sums of the same parts it may be some 10^-16. */
const less = (all = 0, part = 0): number => (all - part > 1e-9 ? all - part : 0);

interface Mark { x: number; label: Label }
interface PictureProps { f: Frame; paths: string[]; fills: readonly string[]; ticks?: ReturnType<typeof scaleOf>; caps?: ReturnType<typeof capsOf>; lines: readonly number[]; mark?: Mark; /** The stretch before. */ line?: readonly (number | undefined)[] }
const Picture = memo(function Picture({ f, paths, fills, ticks, caps = [], lines, mark, line }: PictureProps) {
  const base = f.top + f.high;
  return (
    <svg aria-hidden width={f.width} height={base + 1} className="block self-end overflow-visible">
      {ticks && <Scale f={f} ticks={ticks} />}
      {lines.map(x => <path key={x} d={`M${x},0V${base}`} stroke="var(--grid)" />)}
      {paths.map((d, i) => d && <path key={i} d={d} style={{ fill: fills[i] }} />)}
      <path d={`M${f.left},${base + 0.5}H${f.width}`} stroke="var(--axis)" />
      {line && <Stairs f={f} line={line} />}
      {caps.map(l => <Text key={l.x} label={l} y={l.y} strong />)}
      {mark && <><path d={`M${mark.x},0V${base}`} stroke="var(--ink-1)" strokeWidth={1.25} data-mark /><Text label={mark.label} y={10} strong /></>}
    </svg>
  );
});

interface ChartProps { tally: Tally; own: readonly Entry[]; cells: readonly Cell[]; lanes: readonly Lane[]; course: readonly (Amount | undefined)[]; against?: Opposed; view: View; stretch: Stretch; by: 'hour' | 'day'; choose: (project: string) => void }
function Chart({ tally, own, cells, lanes, course, against, view, stretch, by, choose }: ChartProps) {
  const [box, width] = useWidth<HTMLDivElement>(), phone = !useIsDesktop(), [held, setCursor] = useState<Cursor>(), [open, setOpen] = useState(false), { unit } = view, project = onlyProject(view);
  // The hours go on while it is open, and there may be fewer of them than there were.
  const cursor = held && cells[held.cell] && held;
  // One project is its own whole.
  const one = lanes.length === 1, early = lanes.some(l => (l.early?.total ?? 0) > 0), marks = by === 'hour' && lanes.some(l => openedAt(tally, l.project, cells)), research = own.some(e => e.session.work === 'research');
  const { all, axis, pictures, top } = useMemo(() => {
    const totals = course.map(a => a?.total ?? 0), line = against && lineOf(against), top = Math.max(0, ...lanes.flatMap(l => l.cells.map(a => a?.total ?? 0)));
    const all = frameOf({ width, top: one ? 34 : 20, high: phone ? 120 : 150, cells: cells.length }, line ? [...totals, ...line.map(v => v ?? 0)] : totals, unit, line !== undefined), thin: Frame = { ...all, top: marks ? 14 : 4, high: phone ? 30 : 34, max: top * 1.02 || 1 };
    const { labels, lines = [] }: { labels: Label[]; lines?: number[] } = by === 'hour' ? hourLabels(all, cells, hour => time(tally.from + hour * HOUR).slice(-5)) : { labels: dayLabels(all, cells.map(c => c.day)) };
    // By the day the pale part stands under the rest of the same column, and no line could part them: then the time is beside the name.
    const markOf = (project: string): Mark | undefined => {
      const opened = by === 'hour' ? openedAt(tally, project, cells) : undefined;
      if (!opened) return undefined;
      const x = placeOf(all, cells, opened.hour), text = `${opened.at.slice(-5)}${one ? ' 开出第一个任务会话' : ''}`;
      return { x, label: x + 5 + widthOf(text) > width ? { x: x - 5, text, at: 'end' } : { x: x + 5, text, at: 'start' } };
    };
    const big = { ticks: scaleOf(all, unit), caps: line ? [] : capsOf(all, totals, unit), lines, line };
    const pictures = lanes.map((l): PictureProps => {
      // The main session from the base line on, its agents on it; of both what was used before the first session for a task is pale.
      const values = cells.map((_, i) => { const a = l.cells[i], b = l.before[i]; return [b?.main ?? 0, less(a?.main, b?.main), b?.agents ?? 0, less(a?.agents, b?.agents)]; });
      const f = one ? all : thin, fills = (['main', 'agents'] as const).flatMap(tone => [paled(shadeOf(l.project, tone)), shadeOf(l.project, tone)]);
      const mark = markOf(l.project);
      return { ...(one ? { ...big, caps: big.caps.filter(c => !mark || !crossed(c, mark.x)) } : { lines }), f, paths: rowOf(f, values), fills, mark };
    });
    if (!one) pictures.unshift({
      ...big, f: all, paths: rowOf(all, cells.map((_, i) => lanes.flatMap(l => [l.before[i]?.total ?? 0, less(l.cells[i]?.total, l.before[i]?.total)]))),
      fills: lanes.flatMap(l => [paled(projectColor(l.project)), projectColor(l.project)]),
    });
    return { all, axis: labels, pictures, top };
  }, [tally, cells, lanes, course, against, unit, by, one, marks, phone, width]);
  const read = (cell: number) => readLanes(tally, cells[cell], cell, lanes, course, view, against && facingLine(tally, against, cell, by, unit, stretch.clock)), at = cursor?.cell;
  const key = against && lineNotes(tally, stretch, against, by), over = against && overDays(stretch);
  const sum = (of: 'main' | 'agents' | 'total') => lanes.reduce((n, l) => n + l.all[of], 0), whole: Amount = { main: sum('main'), agents: sum('agents'), total: sum('total'), unread: lanes.flatMap(l => l.all.unread) }, agents = partText(whole, view.source);
  // Where the lines are higher than the window it stands under them too.
  const when = <svg aria-hidden width={width} height={18} className="block overflow-visible">{width > 0 && axis.map(l => <Text key={`${l.x} ${l.text}`} label={l} y={12} />)}</svg>;
  return (
    <div data-testid="usage-lanes">
      <div className="relative">
        {/* Over the pictures of all the lines, and under their names, which on a phone stand among them. */}
        <Reader
          box={box} name="项目会话按时间的用量" cells={cells.length} cellAt={x => cellAt(all, x)} middle={cell => middleOf(all, cell)} read={read} cursor={cursor} onCursor={setCursor}
          className="absolute inset-y-0 left-0 right-0 md:left-[12.5rem]"
        >
          {at !== undefined && width > 0 && <i aria-hidden className="pointer-events-none absolute inset-y-0 bg-[color-mix(in_oklab,var(--ink-1)_8%,transparent)]" style={{ left: middleOf(all, at) - Math.max(2, pitchOf(all)) / 2, width: Math.max(2, pitchOf(all)) }} data-read-cell={at} />}
        </Reader>
        <div className="grid items-end gap-x-4 gap-y-0.5 md:grid-cols-[11.5rem_minmax(0,1fr)]">
          <span className="max-md:hidden" />{when}
          {!one && <Lined picture={pictures[0]} width={width}><Head name="合计" value={amountText(whole, unit)} note={agents ? `子代理 ${agents}` : ''} /></Lined>}
          {lanes.map((l, i) => (
            <Lined key={l.project} lane={l.project} picture={pictures[one ? 0 : i + 1]} width={width}>
              <Head project={l.project} name={projectText(l.project)} value={amountText(l.all, unit)} note={laneText(tally, own, l, cells, by, view.source)} onClick={project ? undefined : () => choose(l.project)} />
            </Lined>
          ))}
          {phone && !one && when}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2.5 text-[12px] text-ink-2">
        <SplitKey project={one ? lanes[0].project : undefined} />
        {early && <span className="inline-flex items-center gap-1 text-[11px]"><i aria-hidden className="size-2 rounded-[2px]" style={{ background: paled(one ? projectColor(lanes[0].project) : MAIN) }} />画淡：{by === 'hour' ? '还没有任务会话时' : '开出第一个任务会话之前的'}{research && '，立项研究不画淡'}</span>}
        {marks && <span className="inline-flex items-center gap-1.5 text-[11px]"><i aria-hidden className="h-3 w-[1.25px] bg-ink-1" />开出第一个任务会话</span>}
        {!one && <span>主会话靠底。合计按项目堆，有自己的刻度；下面各行用同一把尺{top > 0 && `，最高的一格 ${valueText(top, unit)}`}。</span>}
      </div>
      {key && <LineKey {...key}>{key.drawn && !one && '画在合计上。'}{over && <span data-testid="usage-over">上月多出的 {over} 没有画：{overText(stretch, against, unit)}，合计里有。</span>}</LineKey>}
      {/* The lines may be higher than a phone: what a finger asks for stands above the bottom of the window until its own place is in sight. */}
      <div className={cn(cursor?.by === 'touch' && 'sticky bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.5rem)] z-20 rounded-lg bg-surface shadow-pop')}><Readout cursor={cursor} read={read} hint="点图上任一处，看那时各用了多少" /></div>
      <NumbersButton open={open} onToggle={() => setOpen(!open)} />
      {open && <Numbers tally={tally} cells={cells} lanes={lanes} course={course} read={read} by={by} column={UNIT[unit].column} phone={phone} against={against} over={against && over !== undefined ? { days: over, value: overText(stretch, against, unit) } : undefined} />}
    </div>
  );
}

/** A line: its name beside its picture, or above it on a phone. */
const Lined = ({ picture, width, lane, children }: { picture: PictureProps; width: number; lane?: string; children: ReactNode }) => (
  <>
    <div className="relative z-10 min-w-0 self-center max-md:self-end" data-lane={lane ?? 'all'}>{children}</div>
    {width > 0 && <Picture {...picture} />}
  </>
);
function Head({ project, name, value, note, onClick }: { project?: string; name: string; value: string; note: string; onClick?: () => void }) {
  // Beside the picture what there is to know of it stands under the name; above it, on a phone, between the name and the figure, in as many lines as it needs.
  const look = 'flex w-full min-w-0 items-baseline gap-x-1.5 rounded-md px-1.5 text-left text-[13px] leading-5 max-md:py-1 md:flex-wrap md:py-1';
  const said = (
    <>
      {project && <ProjectStripe project={project} className="mt-[3px] h-3.5 self-start" />}<b className="shrink-0 font-semibold text-ink-1">{name}</b>
      <b className="tabular ml-auto shrink-0 font-semibold text-ink-1 max-md:order-last" data-of="all">{value}</b><span className="flex min-w-0 flex-wrap gap-x-1.5 text-[11px] text-ink-2 max-md:flex-1 md:basis-full" data-of="note">{note.split(' · ').map((word, i, all) => <span key={word} className="md:whitespace-nowrap">{word}{i < all.length - 1 && ' ·'}</span>)}</span>
    </>
  );
  return onClick ? <button type="button" onClick={onClick} title={`只看 ${name}`} className={cn(look, 'hover:bg-wash max-md:min-h-11')}>{said}</button> : <div className={cn(look, 'max-md:min-h-8')}>{said}</div>;
}

/** What the lines read out, all of it, but for the columns of which there is nothing. */
function Numbers({ tally, cells, lanes, course, read, by, column, phone, against, over }: {
  tally: Tally; cells: readonly Cell[]; lanes: readonly Lane[]; course: readonly (Amount | undefined)[]; read: (cell: number) => Reading; by: 'hour' | 'day'; column: string; phone: boolean;
  against?: Opposed; /** What the month before has more. */ over?: { days: string; value: string };
}) {
  const rows = cells.flatMap((c, i) => (course[i] || against?.course[i] ? [{ i, when: by === 'hour' ? time(tally.from + c.from * HOUR) : c.day.slice(5), lines: read(i).lines }] : []));
  if (phone) {
    return (
      <ul className="mt-1 divide-y divide-line text-[12px]" data-testid="usage-lane-numbers">
        {rows.map(({ i, when, lines: [all, ...rest] }) => (
          <li key={i} className="grid gap-0.5 py-2" data-row={i}>
            <p className="flex justify-between gap-3 text-[13px] text-ink-1"><span className="tabular">{when}{by === 'hour' && ' 起'}</span><b className="tabular font-semibold" data-of="all">{all.value}</b></p>
            {rest.length > 0 && <p className="flex flex-wrap gap-x-3 text-ink-2">{rest.map(l => <span key={l.key}>{l.label} <span className="tabular" data-of={l.key}>{l.value}</span></span>)}</p>}
          </li>
        ))}
        {over && <li className="flex justify-between gap-3 py-2 text-ink-2" data-row="over"><span>上月多出的 {over.days}</span><span className="tabular" data-of="previous">{over.value}</span></li>}
      </ul>
    );
  }
  const columns = [
    ['all', '合计'], ...(against ? [['previous', '上一时段']] : []), ...(rows.some(r => r.lines.some(l => l.key === 'before')) ? [['before', EARLY]] : []), ...(rows.some(r => r.lines.some(l => l.key === 'main')) ? [['main', '主会话'], ['agents', '子代理']] : []), ...(lanes.length > 1 ? lanes.map(l => [l.project, projectText(l.project)]) : []),
  ];
  return (
    <div tabIndex={0} role="region" aria-label="项目会话的数字" className="scrollbar-thin mt-1 max-h-96 overflow-auto rounded-lg border border-line">
      <table className="w-full border-separate border-spacing-0 text-[12px]" data-testid="usage-lane-numbers">
        <caption className="sr-only">项目会话按时间的{column}；没有用量的不列</caption>
        <thead><tr>{[['when', by === 'hour' ? '从几点起一小时' : '日期'], ...columns].map(([key, h], i) => <th key={key} scope="col" className={cn(HEAD, 'sticky top-0 bg-wash whitespace-nowrap', i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ i, when, lines }) => (
            <tr key={i} data-row={i}>
              <th scope="row" className={cn(CELL, 'tabular text-left font-normal text-ink-2')}>{when}</th>
              {columns.map(([key]) => {
                const value = lines.find(l => l.key === key)?.value;
                return <td key={key} className={cn(CELL, 'tabular text-right', key === 'all' && 'font-semibold', !value && 'text-ink-3')} data-of={key}>{value ?? '—'}</td>;
              })}
            </tr>
          ))}
          {over && (
            <tr data-row="over">
              <th scope="row" className={cn(CELL, 'text-left font-normal text-ink-2')}>上月多出的 {over.days}</th><td className={cn(CELL, 'text-right text-ink-3')}>—</td><td className={cn(CELL, 'tabular text-right')} data-of="previous">{over.value}</td>
              {columns.length > 2 && <td className={CELL} colSpan={columns.length - 2} />}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// --- one project --------------------------------------------------------------------------------

function Whole({ tally: all, project, view, nameOf }: { tally: Tally; project: string; view: View; nameOf: NameOf }) {
  const detail = useMemo(() => wholeProject(all, project), [all, project]);
  if (!detail) return null;
  const tally = forWhole(all, detail), { title, text } = wholeText(tally, project, detail, view);
  return (
    <div className="mt-5 border-t border-line pt-4" data-testid="usage-whole">
      <h3 className="text-sm font-semibold text-ink-1">{title}</h3>
      <p className="mb-3 mt-0.5 text-[12px] text-ink-2">{text}</p>
      <Tiles tiles={detailTiles(tally, detail, nameOf)} name={`${title}的合计`} className="grid-cols-2 lg:grid-cols-4" />
      <Beside tally={tally} detail={detail} unit={view.unit} nameOf={nameOf} of="这一段" />
      <div className="grid gap-x-8 xl:grid-cols-2"><div className="min-w-0"><Tokens detail={detail} /></div><div className="min-w-0"><Models detail={detail} /><Sessions tally={tally} detail={detail} unit={view.unit} nameOf={nameOf} of="这一段" /></div></div>
    </div>
  );
}
