// What one task used, beside the page, and all of the screen on a phone: its figures in every unit, its course by the hour, on which kind of token the
// money went, the models and the sessions. They are of the whole task, whatever the page's filters say; the ones before and after it are
// those of the table.

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { HOUR } from '@shared/usage/forecast';
import { cellsOf, courseOf, type Detail, type Tally } from '@shared/usage/tally';
import { hourLabels } from '@/board/usage-chart';
import {
  columnText, detailText, detailTiles, modelsText, nothingText, readCell, requestsText, sessionLines, taskDetail, time, tokenRows, tokensText, UNIT, valueText, type NameOf, type Row, type TaskFacts, type View,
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
import { address, useTask } from './open';
import { CELL, HEAD, NumbersButton, Said, SplitKey, StandingMark, Tiles } from './parts';
import { AGENTS, MAIN, Plot, Readout, type Cursor } from './Plot';

interface Props { tally: Tally; view: View; rows: readonly Row[]; factOf: (id: string) => TaskFacts; nameOf: NameOf }

export function TaskPanel(props: Props) {
  const { task } = props.view, { close } = useTask(), last = useRef(task), [cursor, setCursor] = useState<Cursor & { task: string }>();
  if (task) last.current = task;
  return (
    <Dialog open={task !== undefined} onOpenChange={open => !open && close()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          data-testid="usage-panel" aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full animate-slide-in flex-col bg-surface text-ink-1 shadow-pop outline-none md:w-[min(37rem,calc(100vw-4rem))] md:border-l md:border-line"
          // The first Escape puts a reading away, the next one the panel.
          onEscapeKeyDown={ev => { if (cursor?.task === task) { ev.preventDefault(); setCursor(undefined); } }}
          // Back to the line of the task; of one that is not among the first, to what opens the rest.
          onCloseAutoFocus={() => {
            const find = (what: string) => document.querySelector<HTMLElement>(what), line = find(`[data-open="${CSS.escape(last.current ?? '')}"]`);
            if (line) line.focus({ preventScroll: true });
            else (find('[data-more]') ?? find('[data-open]'))?.focus();
          }}
        >
          {task && <Panel {...props} key={task} task={task} cursor={cursor?.task === task ? cursor : undefined} onCursor={next => setCursor(next && { ...next, task })} />}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

function Panel({ tally, view, rows, factOf, nameOf, task, cursor, onCursor }: Props & { task: string; cursor: Cursor | undefined; onCursor: (next: Cursor | undefined) => void }) {
  const atlas = useAtlas(), facts = factOf(task), detail = useMemo(() => taskDetail(tally, task), [tally, task]);
  const at = rows.findIndex(r => r.task === task), filtered = view.range !== 'all' || view.account !== undefined;
  return (
    <>
      <Bar rows={rows} at={at} />
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 md:px-6">
        <DialogPrimitive.Title className="text-lg font-semibold leading-snug [overflow-wrap:anywhere]"><RichTitle text={facts.title} /></DialogPrimitive.Title>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-2">
          <ProjectBadge project={task.split('/')[0]} /><span className="font-mono">{facts.number}</span><StandingMark standing={facts.standing} />{facts.batches > 0 && <span>{facts.batches} 批</span>}
          {detail && <span className="min-w-0"><Names text={detail.accounts.map(nameOf).join('、')} whole /></span>}
        </p>
        {detail ? <Figures tally={tally} task={task} detail={detail} view={view} nameOf={nameOf} filtered={filtered} cursor={cursor} onCursor={onCursor} />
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

const Block = ({ title, note, children }: { title?: ReactNode; note?: ReactNode; children: ReactNode }) => (
  <section className="mt-5 border-t border-line pt-4">
    {title && <h3 className="flex flex-wrap items-center gap-x-3 text-sm font-semibold">{title}</h3>}{note && <p className="mt-0.5 text-[12px] text-ink-2">{note}</p>}{children}
  </section>
);

interface Shown { tally: Tally; task: string; detail: Detail; view: View; nameOf: NameOf; filtered: boolean; cursor: Cursor | undefined; onCursor: (next: Cursor | undefined) => void }

function Figures({ tally, task, detail, view, nameOf, filtered, cursor, onCursor }: Shown) {
  const { unit } = view;
  return (
    <>
      <p className="mt-3 text-[14px] leading-relaxed" data-testid="usage-task-said"><Said text={detailText(tally, task, detail)} />{filtered && <span className="text-ink-2"> 下面是整个任务的，不随时间与账号变。</span>}</p>
      <div className="mt-3"><Tiles tiles={detailTiles(tally, detail, nameOf)} name="这个任务的合计" className="grid-cols-2 sm:grid-cols-4" /></div>
      <Course tally={tally} detail={detail} unit={unit} cursor={cursor} onCursor={onCursor} />
      <Tokens detail={detail} />
      <Block title="模型与上下文">
        <dl className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-1.5 text-[13px]">
          <dt className="text-ink-3">按模型</dt><dd>{modelsText(detail)}</dd>
          <dt className="text-ink-3">请求数</dt><dd>{requestsText(detail.requests)}</dd>
          <dt className="text-ink-3">最大上下文</dt><dd>主会话最大到 {valueText(detail.context, 'output')} token</dd>
        </dl>
      </Block>
      <Block title={`开过 ${detail.sessions.length} 个会话`} note={unit === 'cost' ? undefined : `右边是${UNIT[unit].column}`}>
        <ul className="mt-1 divide-y divide-line text-[13px]">
          {sessionLines(tally, detail, unit, nameOf).map(s => (
            <li key={s.key} className="flex min-w-0 items-baseline justify-between gap-3 py-2" data-session-line={s.key}>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5"><span className="font-medium">{s.name}{s.note && <span className="font-normal text-ink-2">（{s.note}）</span>}</span><Names text={s.account} whole /><span className="tabular text-[12px] text-ink-2">{s.when}</span></span>
              <b className="tabular shrink-0 font-semibold">{s.value}</b>
            </li>
          ))}
        </ul>
      </Block>
    </>
  );
}

function Course({ tally, detail, unit, cursor, onCursor }: Pick<Shown, 'tally' | 'detail' | 'cursor' | 'onCursor'> & { unit: View['unit'] }) {
  const phone = !useIsDesktop(), [open, setOpen] = useState(false);
  // By the hour as long as a column is wide enough to be read.
  const hours = cellsOf(tally, detail.entries, 'hour'), hourly = hours.length <= (phone ? 72 : 120), cells = hourly ? hours : cellsOf(tally, detail.entries, 'day');
  const course = courseOf(tally, detail.entries, cells, unit), read = (cell: number) => readCell(tally, cells[cell], course[cell], unit), word = hourly ? '按小时的走势' : '按天的走势';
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
              const { lines } = read(i);
              return [<tr key={c.from} data-row={i}><th scope="row" className={cn(CELL, 'tabular text-left font-normal text-ink-2')}>{hourly ? time(tally.from + c.from * HOUR) : c.day.slice(5)}</th>{lines.map(l => <td key={l.key} className={cn(CELL, 'tabular text-right', l.key === 'all' && 'font-semibold')} data-of={l.key}>{l.value}</td>)}</tr>];
            })}
          </tbody>
        </table>
      )}
    </Block>
  );
}

/** Four steps of the ink, the kind that costs the most by the token first. */
const SHADE = ['var(--ink-1)', 'color-mix(in oklab, var(--ink-1) 72%, var(--surface))', 'color-mix(in oklab, var(--ink-1) 46%, var(--surface))', 'color-mix(in oklab, var(--ink-1) 30%, var(--surface))'];
function Tokens({ detail }: { detail: Detail }) {
  const rows = tokenRows(detail);
  return (
    <Block title="钱花在哪种 token 上" note={tokensText(detail)}>
      <span aria-hidden className="mt-2.5 flex h-2.5 gap-0.5 overflow-hidden rounded-[3px]">{rows.map((r, i) => r.part > 0 && <i key={r.word} style={{ width: `${r.part * 100}%`, background: SHADE[i] }} />)}</span>
      <table className="mt-1.5 w-full border-separate border-spacing-0 text-[13px]" data-testid="usage-tokens">
        <caption className="sr-only">每种 token 的数量与折算金额</caption>
        <thead><tr>{['种类', '数量', columnText('amount', 'cost'), '占'].map((h, i) => <th key={h} scope="col" className={cn(HEAD, 'px-0', i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.word}>
              <th scope="row" className={cn(CELL, 'px-0 text-left font-normal')}><span className="inline-flex items-center gap-1.5"><i aria-hidden className="size-2.5 rounded-[3px]" style={{ background: SHADE[i] }} />{r.word}</span></th>
              {[r.tokens, r.cost, r.share].map((v, k) => <td key={k} className={cn(CELL, 'tabular px-0 text-right')}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Block>
  );
}
