// 一共用了多少: a sentence, the cells, and one card with the two charts of the days beside what each project or each account used. The sums are
// shared/usage/tally.ts, the words src/board/usage-page.ts.

import { useState } from 'react';
import { daysOf, pick, sharesOf, totalsOf, type Day, type Entry, type Tally } from '@shared/usage/tally';
import { dayLabels } from '@/board/usage-chart';
import { accountsOf, amountText, daysNote, KINDS, kindText, kindTotal, leadText, projectsOf, projectText, readDay, tilesOf, UNIT, type Kind, type NameOf, type View } from '@/board/usage-page';
import { Names } from '@/components/Names';
import { ProjectStripe } from '@/components/ProjectBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { CELL, HEAD, NumbersButton, Said, Tiles } from './parts';
import { paleOf, Plot, Readout, type Cursor } from './Plot';

interface Props { tally: Tally; entries: readonly Entry[]; view: View; nameOf: NameOf; now: number; change: (next: Partial<View>) => void }

export function Totals(props: Props) {
  const { tally, entries, view, nameOf, now } = props, totals = totalsOf(tally, entries, view.unit);
  const days = daysOf(tally, entries, view.range, view.unit, projectsOf(tally));
  return (
    <section aria-labelledby="usage-sum" className="grid min-w-0 gap-3">
      <h2 id="usage-sum" className="sr-only">一共用了多少</h2>
      <p className="text-[15px] leading-relaxed text-ink-1" data-testid="usage-lead"><Said text={leadText(tally, view, totals, days, nameOf, now)} /></p>
      <Tiles tiles={tilesOf(tally, entries, view, totals, nameOf)} name="合计" className="grid-cols-2 lg:grid-cols-4" />
      {totals.all && (
        <Card className="grid gap-x-8 gap-y-6 p-4 xl:grid-cols-2">
          <Days {...props} days={days} />
          <Shares {...props} />
        </Card>
      )}
    </section>
  );
}

// --- by day -------------------------------------------------------------------------------------

function Days({ tally, view, days, change }: Props & { days: Day[] }) {
  const { unit } = view, phone = !useIsDesktop(), projects = projectsOf(tally);
  const [cursor, setCursor] = useState<Cursor & { kind: Kind }>(), [open, setOpen] = useState(false);
  // Side by side while a column is wide enough to be read, else one under the other.
  const stacked = days.length > (phone ? 7 : 21), single = days.length === 1;
  // Of each project what it used while its tasks were still done in its own session, then the rest.
  const fills = projects.flatMap(p => [paleOf(p), projectColor(p)]), totals = KINDS.flatMap(([kind]) => days.map(d => kindTotal(d, kind)));
  const only = (cell: number) => change({ range: days[cell].day });
  return (
    <div className="min-w-0" data-testid="usage-days">
      <h3 className="text-sm font-semibold text-ink-1">每天用了多少</h3>
      <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">{daysNote(tally, view, days)}</p>
      <div className={cn('mt-3 grid gap-x-5 gap-y-4', !stacked && 'grid-cols-2')}>
        {KINDS.map(([kind, word]) => (
          <div key={kind} className="min-w-0">
            <p className="mb-1 text-[13px] text-ink-2"><b className="font-semibold text-ink-1">{word}</b> {kindText(days, kind, unit)}</p>
            <Plot
              name={`${word}每天的用量`} unit={unit} high={phone ? 130 : 170} all={totals} fills={fills}
              values={days.map(d => projects.flatMap(p => {
                const part = d[kind].find(x => x.project === p);
                return part ? [part.before, part.amount.total - part.before] : [0, 0];
              }))}
              along={f => ({ labels: dayLabels(f, days.map(d => d.day)) })} read={cell => readDay(tally, days[cell], kind, unit)}
              cursor={cursor?.kind === kind ? cursor : undefined} onCursor={next => setCursor(next && { ...next, kind })} onPick={single ? undefined : only}
            />
          </div>
        ))}
      </div>
      <Readout cursor={cursor && days[cursor.cell] && cursor} read={cell => readDay(tally, days[cell], cursor!.kind, unit)} hint="点一根，看各项目多少">
        {!single && <Button size="sm" className="mt-1 justify-self-start max-md:h-11" onClick={() => only(cursor!.cell)}>只看这一天</Button>}
      </Readout>
      <NumbersButton open={open} onToggle={() => setOpen(!open)} />
      {open && <DayNumbers tally={tally} days={days} unit={unit} phone={phone} />}
    </div>
  );
}

/** What the charts read out, all of it: a table, and on a phone a line for each day and kind of session. */
function DayNumbers({ tally, days, unit, phone }: { tally: Tally; days: Day[]; unit: View['unit']; phone: boolean }) {
  const used = projectsOf(tally).filter(p => days.some(d => KINDS.some(([k]) => d[k].some(x => x.project === p))));
  const rows = days.flatMap(d => KINDS.map(([kind, word]) => ({ d, kind, word, key: `${d.day} ${kind}`, sum: kindText([d], kind, unit) })));
  if (phone) {
    return (
      <ul className="mt-1 divide-y divide-line text-[12px]" data-testid="usage-day-numbers">
        {rows.map(({ d, kind, word, key, sum }) => (
          <li key={key} className="grid gap-0.5 py-2" data-row={key}>
            <p className="flex justify-between gap-3 text-[13px] text-ink-1"><span>{d.day.slice(5)} {word}</span><b className="tabular font-semibold" data-of="all">{sum}</b></p>
            {d[kind].length > 0 && <p className="flex flex-wrap gap-x-3 text-ink-2">{d[kind].map(p => <span key={p.project}>{projectText(p.project)} <span className="tabular" data-of={p.project}>{amountText(p.amount, unit)}</span></span>)}</p>}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div tabIndex={0} role="region" aria-label="每天的数字" className="scrollbar-thin mt-1 max-h-96 overflow-auto rounded-lg border border-line">
      <table className="w-full border-separate border-spacing-0 text-[12px]" data-testid="usage-day-numbers">
        <caption className="sr-only">每天每个项目的{UNIT[unit].column}</caption>
        <thead><tr>{['日期', '哪种会话', '合计', ...used.map(projectText)].map((h, i) => <th key={h} scope="col" className={cn(HEAD, 'sticky top-0 bg-wash whitespace-nowrap', i > 1 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(({ d, kind, word, key, sum }) => (
            <tr key={key} data-row={key}>
              <th scope="row" className={cn(CELL, 'text-left font-normal text-ink-2')}>{d.day.slice(5)}</th><td className={cn(CELL, 'text-ink-2')}>{word}</td>
              <td className={cn(CELL, 'tabular text-right font-semibold')} data-of="all">{sum}</td>
              {used.map(p => {
                const part = d[kind].find(x => x.project === p);
                return <td key={p} className={cn(CELL, 'tabular text-right', !part && 'text-ink-3')} data-of={p}>{part ? amountText(part.amount, unit) : '—'}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- by project or by account -------------------------------------------------------------------

function Shares({ tally, view, nameOf, change }: Props) {
  const { by, unit } = view, project = by === 'project', word = project ? '项目' : '账号', phone = !useIsDesktop(), chosen = view[by];
  // The others stay in sight, beside the one that is chosen.
  const entries = pick(tally, { range: view.range, ...(project ? { account: view.account } : { project: view.project }) }), known = new Set(tally.report.sessions.map(s => s[by]));
  const rows = sharesOf(tally, entries, unit, by, (project ? projectsOf : accountsOf)(tally).filter(k => known.has(k))).sort((a, b) => (b.all?.total ?? 0) - (a.all?.total ?? 0));
  const only = (key: string | undefined) => change(project ? { project: key } : { account: key });
  const max = Math.max(...rows.map(r => r.all?.total ?? 0)), figure = 'tabular text-right';
  const grid = cn('grid items-center gap-x-2', phone ? 'grid-cols-[minmax(0,1fr)_4.75rem_4.75rem_4.75rem]' : project ? 'grid-cols-[5.5rem_minmax(0,1fr)_5.25rem_5.25rem_5.25rem]' : 'grid-cols-[8.5rem_minmax(0,1fr)_5.25rem_5.25rem_5.25rem]');
  return (
    <div className="min-w-0" data-testid="usage-shares">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h3 className="text-sm font-semibold text-ink-1">哪个{word}用得多</h3><p className="mt-0.5 text-[12px] text-ink-2">点一行只看这个{word}，再点一下看全部</p></div>
        <SegmentedControl size="sm" aria-label="按项目还是按账号" value={by} onChange={v => change({ by: v })} options={[{ value: 'project', label: '按项目' }, { value: 'account', label: '按账号' }]} />
      </div>
      <div role="table" aria-label={`各${word}的${UNIT[unit].column}`} className="mt-2 text-[13px]">
        <div role="row" className={cn(grid, 'py-1 text-[12px] font-medium text-ink-3')}>
          <span role="columnheader">{word}</span>{!phone && <span />}{['合计', '任务会话', '项目会话'].map(h => <span key={h} role="columnheader" className="text-right">{h}</span>)}
        </div>
        {rows.map(({ key, all, tasks, leads }) => {
          const on = chosen === key, width = `${((all?.total ?? 0) / (max || 1)) * 100}%`;
          const bar = <i aria-hidden className={cn('block h-2 rounded-r-[3px]', phone && 'absolute bottom-1 left-0 h-1', chosen && !on && 'opacity-40')} style={{ width, background: project ? projectColor(key) : 'var(--ink-2)' }} />;
          return (
            <div key={key} role="row" data-share={key} className={cn(grid, 'relative h-9 rounded-md hover:bg-wash md:pointer-coarse:h-11 max-md:h-12 max-md:pb-2', on && 'bg-wash-strong')}>
              <span role="rowheader" className="min-w-0 font-medium text-ink-1">
                <button type="button" aria-pressed={on} onClick={() => only(on ? undefined : key)} className="flex w-full min-w-0 items-center gap-1.5 text-left leading-4 after:absolute after:inset-0 after:content-['']">
                  {project ? <><ProjectStripe project={key} className="h-3.5 self-center" /><span className="truncate">{projectText(key)}</span></> : <span className="min-w-0"><Names text={nameOf(key)} /></span>}
                </button>
                {phone && bar}
              </span>
              {!phone && <span>{bar}</span>}
              <b role="cell" className={cn(figure, 'font-semibold')} data-of="all">{amountText(all, unit)}</b>
              <span role="cell" className={cn(figure, 'text-ink-2')} data-of="tasks">{amountText(tasks, unit)}</span><span role="cell" className={cn(figure, 'text-ink-2')} data-of="leads">{amountText(leads, unit)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
