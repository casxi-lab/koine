// What one task used, beside the page, and all of the screen on a phone: its figures in every unit, its course by the hour, its batches and
// phases (./Steps.tsx), the tasks it can be compared with, on which kind of token the money went, the models and the sessions (./Detail.tsx). They are of the whole task, whatever the page's filters say; the ones before and after it are
// those of the table.

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { HOUR } from '@shared/usage/forecast';
import { cellsOf, courseOf, type Detail, type Tally } from '@shared/usage/tally';
import { hourLabels } from '@/board/usage-chart';
import {
  bareText, detailText, detailTiles, forWhole, HALF, headText, isPart, noWeekText, nothingText, readCell, taskDetail, time, uncut, UNIT, weekText, type FactOf, type NameOf, type Row, type View,
} from '@/board/usage-page';
import { EntityLink } from '@/components/EntityLink';
import { Names } from '@/components/Names';
import { ProjectBadge } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogOverlay, DialogPortal } from '@/components/ui/dialog';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { Beside, Block, Models, Sessions, Tokens } from './Detail';
import { address, useTask } from './open';
import { CELL, HEAD, NumbersButton, Said, SplitKey, StandingMark, Tiles } from './parts';
import { AGENTS, MAIN, Plot, Readout, type Cursor } from './Plot';
import { Batches, Peers } from './Steps';

interface Props { tally: Tally; view: View; rows: readonly Row[]; factOf: FactOf; nameOf: NameOf }
/** What is read, and of which of the panel's charts. */
type Read = Cursor & { of: 'course' | 'peers' };

export function TaskPanel(props: Props) {
  const { task } = props.view, { close, here } = useTask(), last = useRef({ task, here }), [cursor, setCursor] = useState<Read & { task: string }>();
  if (task) last.current = { task, here };
  return (
    <Dialog open={task !== undefined} onOpenChange={open => !open && close()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-testid="usage-panel" aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full animate-slide-in flex-col bg-surface text-ink-1 shadow-pop outline-none md:w-[min(37rem,calc(100vw-4rem))] md:border-l md:border-line"
          // The first Escape puts a reading away, the next one the panel.
          onEscapeKeyDown={ev => { if (cursor?.task === task) { ev.preventDefault(); setCursor(undefined); } }}
          // Back to the line of the task; of one that is not among the first, to what opens the rest. Who came by a link from another page
          // has not seen the list yet, and stays where he is.
          onCloseAutoFocus={() => {
            const find = (what: string) => document.querySelector<HTMLElement>(what), line = find(`[data-open="${CSS.escape(last.current.task ?? '')}"]`);
            if (line) line.focus({ preventScroll: true });
            else (find('[data-more]') ?? find('[data-open]'))?.focus({ preventScroll: !last.current.here });
          }}
        >
          {task && <Panel {...props} key={task} task={task} cursor={cursor?.task === task ? cursor : undefined} onCursor={next => setCursor(next && { ...next, task })} />}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

function Panel({ tally: all, view, rows, factOf, nameOf, task, cursor, onCursor }: Props & { task: string; cursor: Read | undefined; onCursor: (next: Read | undefined) => void }) {
  const atlas = useAtlas(), facts = factOf(task), detail = useMemo(() => taskDetail(all, task), [all, task]), tally = useMemo(() => (detail ? forWhole(all, detail) : all), [all, detail]);
  const at = rows.findIndex(r => r.task === task), half = headText(tally, task), marks = [half && HALF, detail && bareText(detail)].filter(Boolean);
  return (
    <>
      <Bar rows={rows} at={at} />
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 md:px-6">
        <DialogPrimitive.Title className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]"><RichTitle text={facts.title} /></DialogPrimitive.Title>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-2">
          <ProjectBadge project={task.split('/')[0]} /><span className="font-mono">{facts.number}</span><StandingMark standing={facts.standing} />{facts.batches > 0 && <span>{facts.batches} 批</span>}{marks.map(m => <span key={m} className="rounded-md border border-line px-1.5 leading-5">{m}</span>)}
          {detail && <span className="min-w-0"><Names text={detail.accounts.map(nameOf).join('、')} whole /></span>}
        </p>
        {detail ? <Figures tally={tally} task={task} detail={detail} half={half} view={view} factOf={factOf} nameOf={nameOf} cursor={cursor} onCursor={onCursor} />
          : <p className="mt-4 text-[14px] leading-relaxed" data-testid="usage-nothing">{nothingText(tally, atlas, task)}</p>}
        {atlas.get(task) && <Block><EntityLink id={task} preview={false} className={cn(buttonVariants({ size: 'sm' }), 'no-underline max-md:h-11')}>看任务页</EntityLink></Block>}
      </div>
    </>
  );
}

function Bar({ rows, at }: { rows: readonly Row[]; at: number }) {
  const { go } = useTask(), step = (word: string, by: 1 | -1, icon: ReactNode) => (
    // Not `disabled`: the one that was just pressed would lose the focus at the end of the list. From the task that the address has: one that is
    // pressed again before the next task is drawn is a step of its own.
    <Button
      variant="ghost" size="touch" aria-label={word} aria-disabled={!rows[at + by]} className="aria-disabled:opacity-35"
      onClick={() => { const now = rows.findIndex(r => r.task === address().get('task')), to = now < 0 ? undefined : rows[now + by]; if (to) go(to.task); }}
    >{icon}</Button>
  );
  return (
    <div className="flex h-14 shrink-0 items-center gap-1 border-b border-line px-2 pt-[env(safe-area-inset-top)] max-md:h-[calc(3.5rem+env(safe-area-inset-top))]">
      {at >= 0 && <>{step('上一个', -1, <ChevronUp />)}{step('下一个', 1, <ChevronDown />)}<span className="tabular ml-1 text-[13px] text-ink-2">第 {at + 1} 个，共 {rows.length} 个</span></>}
      <DialogPrimitive.Close className={cn(buttonVariants({ variant: 'ghost', size: 'touch' }), 'ml-auto')} aria-label="关闭"><X /></DialogPrimitive.Close>
    </div>
  );
}

interface Shown { tally: Tally; task: string; detail: Detail; /** Why it is not all of the task. */ half: string; view: View; factOf: FactOf; nameOf: NameOf; cursor: Read | undefined; onCursor: (next: Read | undefined) => void }

function Figures({ half, cursor, onCursor, ...shown }: Shown) {
  const { tally, task, detail, view, nameOf } = shown, { unit } = view, none = noWeekText(tally, detail, unit), part = weekText(tally, detail, unit), of = '这个任务';
  const reads = (of: Read['of']) => ({ cursor: cursor?.of === of ? cursor : undefined, onCursor: (next: Cursor | undefined) => onCursor(next && { ...next, of }) });
  return (
    <>
      <p className="mt-3 text-[14px] leading-relaxed" data-testid="usage-task-said"><Said text={detailText(tally, task, detail)} />{isPart(view) && <span className="text-ink-2"> 下面是整个任务的，{uncut(tally)}。</span>}</p>
      {half && <p className="mt-1 text-[13px] leading-relaxed text-ink-2" data-testid="usage-half">{half}</p>}
      <div className="mt-3"><Tiles tiles={detailTiles(tally, detail, nameOf)} name="这个任务的合计" className="grid-cols-2 sm:grid-cols-4" /></div>
      <Beside tally={tally} detail={detail} unit={unit} nameOf={nameOf} of={of} />
      {(none ?? part) && <p className="mt-2 text-[12px] leading-relaxed text-ink-2" data-testid="usage-task-week">{none ?? part}</p>}
      {none === undefined && (
        <>
          <Course tally={tally} detail={detail} unit={unit} {...reads('course')} />
          <Batches {...shown} />
          <Peers {...shown} {...reads('peers')} />
        </>
      )}
      <Tokens detail={detail} />
      <Models detail={detail} />
      <Sessions tally={tally} detail={detail} unit={unit} nameOf={nameOf} of={of} />
    </>
  );
}

function Course({ tally, detail: { entries: all }, unit, cursor, onCursor }: Pick<Shown, 'tally' | 'detail'> & { unit: View['unit']; cursor: Cursor | undefined; onCursor: (next: Cursor | undefined) => void }) {
  const phone = !useIsDesktop(), [open, setOpen] = useState(false);
  // By the hour as long as a column is wide enough to be read.
  const entries = all.filter(e => unit !== 'week' || e.quota === tally.quota), hours = cellsOf(tally, entries, 'hour'), hourly = hours.length <= (phone ? 72 : 120), cells = hourly ? hours : cellsOf(tally, entries, 'day');
  const course = courseOf(tally, entries, cells, unit), read = (cell: number) => readCell(tally, cells[cell], course[cell], unit), word = hourly ? '按小时的走势' : '按天的走势';
  return (
    <Block title={<>{word}<SplitKey /></>} note={hourly ? undefined : '做得久，一根是一天'}>
      <div className="mt-2" />
      <Plot
        name={word} unit={unit} high={phone ? 130 : 150} fills={[MAIN, AGENTS]} values={course.map(a => [a?.main ?? 0, a?.agents ?? 0])}
        along={f => hourLabels(f, cells, hour => time(tally.from + hour * HOUR).slice(-5))} read={read} cursor={cursor && cells[cursor.cell] && cursor} onCursor={onCursor}
      />
      <Readout cursor={cursor && cells[cursor.cell] && cursor} read={read} hint="点一根，看那时用了多少" />
      <NumbersButton open={open} onToggle={() => setOpen(!open)} />
      {open && (
        <table className="mt-1 w-full border-separate border-spacing-0 text-[12px]" data-testid="usage-course-numbers">
          <caption className="sr-only">{word}，{UNIT[unit].column}；没有用量的不列</caption>
          <thead><tr>{[hourly ? '从几点起一小时' : '日期', '合计', '主会话', '子代理'].map((h, i) => <th key={h} scope="col" className={cn(HEAD, i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
          <tbody>
            {cells.flatMap((c, i) => {
              if (!course[i]) return [];
              const { lines } = read(i), value = (of: string) => lines.find(l => l.key === of)?.value ?? '—';
              return [<tr key={c.from} data-row={i}><th scope="row" className={cn(CELL, 'tabular text-left font-normal text-ink-2')}>{hourly ? time(tally.from + c.from * HOUR) : c.day.slice(5)}</th>{['all', 'main', 'agents'].map(of => <td key={of} className={cn(CELL, 'tabular text-right', of === 'all' && 'font-semibold')} data-of={of}>{value(of)}</td>)}</tr>];
            })}
          </tbody>
        </table>
      )}
    </Block>
  );
}
