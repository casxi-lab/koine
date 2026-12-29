// 一共用了多少: a sentence, the cells, and one card with the two charts of the days beside what each project or each account used. A stretch of less than
// two days is drawn by the hour. What was used in the stretch before stands under three of the cells and as a line over the charts. The sums are
// shared/usage/tally.ts, the words src/board/usage-page.ts.

import { useMemo, useState, type CSSProperties } from 'react';
import { HOUR } from '@shared/usage/forecast';
import { daysOf, isTask, pick, sharesOf, totalsOf, type Day, type Entry, type Tally } from '@shared/usage/tally';
import { dayLabels, hourLabels } from '@/board/usage-chart';
import {
  accountsOf, amountText, asideAccounts, asideOf, asideText, daysNote, EARLY, earlyText, facingLine, having, KINDS, kindText, kindTotal, leadText, lineNotes, lineOf, opposedOf, overDays, overText, projectsOf, projectText, readDay, tilesOf, time, UNIT,
  type FactOf, type Kind, type NameOf, type Opposed, type Stretch, type View,
} from '@/board/usage-page';
import { takenTile } from '@/board/usage-steps';
import { Names } from '@/components/Names';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import type { Change } from './open';
import { CELL, HEAD, NumbersButton, Said, Tiles } from './parts';
import { LineKey, paled, Plot, Readout, type Cursor } from './Plot';

interface Props {
  tally: Tally; entries: readonly Entry[]; view: View; stretch: Stretch; factOf: FactOf; nameOf: NameOf; now: number; change: Change;
  /** What was used in the stretch before, where it stands against this one. */
  earlier?: readonly Entry[];
  /** In percent of a week: what was used of the weeks that are not counted here. */
  aside: readonly Entry[];
}

export function Totals(props: Props) {
  const { tally, entries, earlier, aside, view, stretch, factOf, nameOf, now } = props, { chosen, cells } = stretch, totals = totalsOf(tally, entries, view.unit), beside = asideText(tally, aside, nameOf);
  const taken = useMemo(() => takenTile(tally, factOf, view, now), [tally, factOf, view, now]), days = daysOf(tally, entries, cells, view.unit, projectsOf(tally));
  const tiles = tilesOf(tally, entries, view, chosen, totals, nameOf, earlier && totalsOf(tally, earlier, view.unit));
  return (
    <section aria-labelledby="usage-sum" className="grid min-w-0 gap-3">
      <h2 id="usage-sum" className="sr-only">一共用了多少</h2>
      <div className="grid gap-1">
        <p className="text-[15px] leading-relaxed text-ink-1" data-testid="usage-lead"><Said text={leadText(tally, view, totals, days, nameOf, now)} /></p>
        {beside && <p className="text-[13px] leading-relaxed text-ink-2" data-testid="usage-aside"><Said text={beside} /></p>}
      </div>
      <Tiles tiles={[...tiles, taken]} name="合计" className="grid-cols-2 max-lg:[&>li:first-child]:col-span-2 lg:grid-cols-5" />
      {cells.length > 0 && (totals.all || (earlier && earlier.length > 0)) && (
        <Card className="grid gap-x-8 gap-y-6 p-4 xl:grid-cols-2">
          <Days {...props} days={days} />
          <Shares {...props} />
        </Card>
      )}
    </section>
  );
}

// --- by day, or by hour -------------------------------------------------------------------------

type Against = Readonly<Record<Kind, Opposed>>;
function Days({ tally, view, stretch, days, earlier, change }: Props & { days: Day[] }) {
  const { unit } = view, { by, cells, chosen: { before }, clock } = stretch, phone = !useIsDesktop(), projects = projectsOf(tally), hourly = by === 'hour', each = hourly ? '每小时' : '每天';
  const [cursor, setCursor] = useState<Cursor & { kind: Kind }>(), [open, setOpen] = useState(false);
  const against = useMemo((): Against | undefined => {
    if (!earlier || !before) return undefined;
    const of = (task: boolean) => opposedOf(tally, earlier, before, cells, unit, e => isTask(e) === task);
    return { tasks: of(true), leads: of(false) };
  }, [tally, earlier, before, cells, unit]);
  // Side by side while a column is wide enough to be read, else one under the other.
  const stacked = days.length > (phone ? 7 : 21), single = days.length === 1;
  // Of each project what it used while its tasks were still done in its own session, then the rest.
  const fills = projects.flatMap(p => [paled(projectColor(p)), projectColor(p)]), lines = against && { tasks: lineOf(against.tasks), leads: lineOf(against.leads) };
  const highest = KINDS.flatMap(([kind]) => [...days.map(d => kindTotal(d, kind)), ...(lines?.[kind]?.map(v => v ?? 0) ?? [])]);
  const only = hourly || single ? undefined : (cell: number) => change({ range: days[cell].day });
  const read = (cell: number, kind: Kind) => readDay(tally, days[cell], kind, unit, by, against && facingLine(tally, against[kind], cell, by, unit, clock));
  const key = against && lineNotes(tally, stretch, against.tasks, by), over = against && overDays(stretch);
  return (
    <div className="min-w-0" data-testid="usage-days">
      <h3 className="text-sm font-semibold text-ink-1">{each}用了多少</h3>
      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">{daysNote(tally, stretch, days)}</p>
      <div className={cn('mt-3 grid gap-x-5 gap-y-4', !stacked && 'grid-cols-2')}>
        {KINDS.map(([kind, word]) => (
          <div key={kind} className="min-w-0">
            <p className="mb-1 text-[13px] text-ink-2"><b className="font-semibold text-ink-1">{word}</b> {kindText(days, kind, unit)}</p>
            <Plot
              name={`${word}${each}的用量`} unit={unit} high={phone ? 130 : 170} all={highest} fills={fills} line={lines?.[kind]}
              values={days.map(d => projects.flatMap(p => {
                const part = d[kind].find(x => x.project === p);
                return part ? [part.before, part.amount.total - part.before] : [0, 0];
              }))}
              along={f => (hourly ? hourLabels(f, cells, hour => time(tally.from + hour * HOUR).slice(-5)) : { labels: dayLabels(f, days.map(d => d.day)) })} read={cell => read(cell, kind)}
              cursor={cursor?.kind === kind ? cursor : undefined} onCursor={next => setCursor(next && { ...next, kind })} onPick={only}
            />
          </div>
        ))}
      </div>
      {key && <LineKey {...key}>{over && <span data-testid="usage-over">上月多出的 {over} 没有画：{KINDS.map(([kind, word]) => `${word} ${overText(stretch, against[kind], unit)}`).join('，')}，合计里有。</span>}</LineKey>}
      <Readout cursor={cursor && days[cursor.cell] && cursor} read={cell => read(cell, cursor!.kind)} hint="点一根，看各项目多少">
        {only && <Button size="sm" className="mt-1 justify-self-start max-md:h-11" onClick={() => only(cursor!.cell)}>只看这一天</Button>}
      </Readout>
      <NumbersButton open={open} onToggle={() => setOpen(!open)} />
      {open && <DayNumbers tally={tally} days={days} unit={unit} phone={phone} stretch={stretch} against={against} over={over} />}
    </div>
  );
}

interface NumbersProps { tally: Tally; days: Day[]; unit: View['unit']; phone: boolean; stretch: Stretch; against?: Against; over?: string }
/** What the charts read out, all of it: a table, and on a phone a line for each day, or hour, and kind of session. Of the hours those with something. */
function DayNumbers({ tally, days, unit, phone, stretch, against, over }: NumbersProps) {
  const { by, clock } = stretch, hourly = by === 'hour', used = projectsOf(tally).filter(p => days.some(d => KINDS.some(([k]) => d[k].some(x => x.project === p))));
  const rows = days.flatMap((d, cell) => {
    const when = hourly ? time(tally.from + d.from * HOUR) : d.day.slice(5);
    return KINDS.flatMap(([kind, word]) => (hourly && d[kind].length === 0 && !against?.[kind].course[cell] ? [] : [{
      d, kind, word, when, key: `${hourly ? when : d.day} ${kind}`, sum: kindText([d], kind, unit), early: earlyText(d, kind, unit), previous: against && facingLine(tally, against[kind], cell, by, unit, clock).value,
    }]));
  });
  const mixed = rows.some(r => r.early), beyond = against && over ? KINDS.map(([kind, word]) => ({ kind, word, value: overText(stretch, against[kind], unit) })) : [];
  if (phone) {
    return (
      <ul className="mt-1 divide-y divide-line text-[12px]" data-testid="usage-day-numbers">
        {rows.map(({ d, kind, word, when, key, sum, early, previous }) => (
          <li key={key} className="grid gap-0.5 py-2" data-row={key}>
            <p className="flex justify-between gap-3 text-[13px] text-ink-1"><span>{when} {word}</span><b className="tabular font-semibold" data-of="all">{sum}</b></p>
            {previous && <p className="flex justify-between gap-3 text-ink-2"><span>上一时段</span><span className="tabular" data-of="previous">{previous}</span></p>}
            {d[kind].length > 0 && <p className="flex flex-wrap gap-x-3 text-ink-2">{early && <span>{EARLY} <span className="tabular" data-of="before">{early}</span></span>}{d[kind].map(p => <span key={p.project}>{projectText(p.project)} <span className="tabular" data-of={p.project}>{amountText(p.amount, unit)}</span></span>)}</p>}
          </li>
        ))}
        {beyond.map(({ kind, word, value }) => <li key={kind} className="flex justify-between gap-3 py-2 text-ink-2" data-row={`over ${kind}`}><span>上月多出的 {over} {word}</span><span className="tabular" data-of="previous">{value}</span></li>)}
      </ul>
    );
  }
  const heads = [hourly ? '从几点起一小时' : '日期', '哪种会话', '合计', ...(against ? ['上一时段'] : []), ...(mixed ? [EARLY] : []), ...used.map(projectText)];
  return (
    <div tabIndex={0} role="region" aria-label={`${hourly ? '每小时' : '每天'}的数字`} className="scrollbar-thin mt-1 max-h-96 overflow-auto rounded-lg border border-line">
      <table className="w-full border-separate border-spacing-0 text-[12px]" data-testid="usage-day-numbers">
        <caption className="sr-only">{hourly ? '每小时' : '每天'}每个项目的{UNIT[unit].column}{hourly && '；没有用量的不列'}</caption>
        <thead><tr>{heads.map((h, i) => <th key={h} scope="col" className={cn(HEAD, 'sticky top-0 bg-wash whitespace-nowrap', i > 1 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ d, kind, word, when, key, sum, early, previous }) => (
            <tr key={key} data-row={key}>
              <th scope="row" className={cn(CELL, 'tabular text-left font-normal text-ink-2')}>{when}</th><td className={cn(CELL, 'text-ink-2')}>{word}</td>
              <td className={cn(CELL, 'tabular text-right font-semibold')} data-of="all">{sum}</td>
              {previous && <td className={cn(CELL, 'tabular text-right text-ink-2')} data-of="previous">{previous}</td>}
              {mixed && <td className={cn(CELL, 'tabular text-right', !early && 'text-ink-3')} data-of="before">{early ?? '—'}</td>}
              {used.map(p => {
                const part = d[kind].find(x => x.project === p);
                return <td key={p} className={cn(CELL, 'tabular text-right', !part && 'text-ink-3')} data-of={p}>{part ? amountText(part.amount, unit) : '—'}</td>;
              })}
            </tr>
          ))}
          {beyond.map(({ kind, word, value }) => (
            <tr key={kind} data-row={`over ${kind}`}>
              <th scope="row" className={cn(CELL, 'text-left font-normal text-ink-2')}>上月多出的 {over}</th><td className={cn(CELL, 'text-ink-2')}>{word}</td><td className={cn(CELL, 'text-right text-ink-3')}>—</td>
              <td className={cn(CELL, 'tabular text-right text-ink-2')} data-of="previous">{value}</td>{heads.length > 4 && <td className={CELL} colSpan={heads.length - 4} />}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- by project or by account -------------------------------------------------------------------

function Shares({ tally, view, stretch: { span }, nameOf, change }: Props) {
  const { by, unit } = view, project = by === 'project', word = project ? '项目' : '账号', of = project ? 'projects' : 'accounts', chosen = view[of];
  // The others stay in sight, beside those that are chosen.
  const entries = pick(tally, { ...view, ...span, ...having(of, []) }), known = new Set(pick(tally, { product: view.product, unit }).map(e => e.session[by])), beside = project ? undefined : asideAccounts(tally, asideOf(tally, { ...view, accounts: [] }, span), nameOf);
  const rows = sharesOf(tally, entries, unit, by, (project ? projectsOf : accountsOf)(tally).filter(k => known.has(k))).sort((a, b) => (b.all?.total ?? 0) - (a.all?.total ?? 0));
  const only = (key: string) => change(v => having(of, v[of].length === 1 && v[of][0] === key ? [] : [key]));
  const max = Math.max(...rows.map(r => r.all?.total ?? 0)), figure = 'tabular text-right';
  // Where this block is narrow the figures go under a name that leaves them no room, and the bar under both. It goes by the block's own width
  // in the reader's letters, not by the window's: with larger ones the figures would stand out of it.
  const row = 'flex flex-wrap items-center gap-x-2 @min-[30rem]:grid @min-[30rem]:grid-cols-[var(--name)_minmax(0,1fr)_5.25rem_5.25rem_5.25rem]';
  const figures = 'ml-auto grid min-w-0 grid-cols-[repeat(3,minmax(0,4.75rem))] gap-x-2 @min-[30rem]:contents';
  return (
    <div className="min-w-0" data-testid="usage-shares">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h3 className="text-sm font-semibold text-ink-1">哪个{word}用得多</h3><p className="mt-0.5 text-[12px] text-ink-2">点一行只看这个{word}，再点一下看全部</p></div>
        <SegmentedControl size="sm" aria-label="按项目还是按账号" value={by} onChange={v => change({ by: v })} options={[{ value: 'project', label: '按项目' }, { value: 'account', label: '按账号' }]} />
      </div>
      <div role="table" aria-label={`各${word}的${UNIT[unit].column}`} className="@container mt-2 text-[13px]" style={{ '--name': project ? '5.5rem' : '8.5rem' } as CSSProperties}>
        <div role="row" className={cn(row, 'py-1 text-[12px] font-medium text-ink-3')}>
          <span role="columnheader">{word}</span><span className="hidden @min-[30rem]:block" /><span className={figures}>{['合计', '任务会话', '项目会话'].map(h => <span key={h} role="columnheader" className="text-right">{h}</span>)}</span>
        </div>
        {rows.map(({ key, all, tasks, leads }) => {
          const on = chosen.includes(key), width = `${((all?.total ?? 0) / (max || 1)) * 100}%`;
          return (
            <div key={key} role="row" data-share={key} className={cn(row, 'relative min-h-12 gap-y-1 rounded-md py-1.5 hover:bg-wash @min-[30rem]:min-h-9 @min-[30rem]:py-0 pointer-coarse:@min-[30rem]:min-h-11', on && 'bg-wash-strong')}>
              <span role="rowheader" className="min-w-0 font-medium text-ink-1">
                <button type="button" aria-pressed={on} onClick={() => only(key)} className="flex w-full min-w-0 items-center gap-1.5 text-left leading-4 after:absolute after:inset-0 after:content-['']">
                  {project ? <><ProjectStripe project={key} className="h-3.5 self-center" /><span className="truncate">{projectText(key)}</span></> : <span className="min-w-0"><Names text={nameOf(key)} /></span>}
                </button>
              </span>
              <span className="order-last basis-full @min-[30rem]:order-none"><i aria-hidden data-bar className={cn('block h-1 rounded-r-[3px] @min-[30rem]:h-2', chosen.length > 0 && !on && 'opacity-40')} style={{ width, background: project ? projectColor(key) : 'var(--ink-2)' }} /></span>
              <span className={figures}>
                <b role="cell" className={cn(figure, 'font-semibold')} data-of="all">{amountText(all, unit)}</b>
                <span role="cell" className={cn(figure, 'text-ink-2')} data-of="tasks">{amountText(tasks, unit)}</span><span role="cell" className={cn(figure, 'text-ink-2')} data-of="leads">{amountText(leads, unit)}</span>
              </span>
            </div>
          );
        })}
      </div>
      {beside && <p className="mt-2 text-[12px] leading-relaxed text-ink-2" data-testid="usage-shares-aside"><Said text={beside} /></p>}
    </div>
  );
}
