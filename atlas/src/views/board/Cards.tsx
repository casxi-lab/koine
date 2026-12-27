// The tasks of one project in one column of the progress board, one under the other with a line between: the number and what
// of the budget is used, the title, the batch and the phase, the pull requests with their checks, whom it waits for, and
// which session works on it. In the table the column says what state a task is in; on a phone a label before each does, and
// whom it waits for stands behind the phase.
// The task's link covers its part; the links to GitHub and to the app stand above it. On a touch screen the hit area of
// those two is 44 px high and reaches over the lines around them, which lead nowhere else: in the table the line between
// them keeps the two apart, on a phone the space above the session and the one below it, which every card has.

import { Check, Circle, CircleDot, OctagonPause, User, type LucideIcon } from 'lucide-react';
import { memo, useState } from 'react';
import { Link } from 'react-router';
import { placeText, waitsFor } from '@/board/board';
import { firstOf, type Card as TaskCard, type Column } from '@/board/columns';
import type { SessionLine } from '@/board/sessions';
import { PullChecks } from '@/components/CiSquares';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';

const clock = (t: string) => formatTime(t).slice(-5);

/** The columns' names, on both sizes. */
export const NAME: Record<Column, string> = { start: '可开工', active: '进行中', yours: '等你', blocked: '阻塞', done: '今日完成' };
const ICON: Record<Column, { icon: LucideIcon; look: string }> = {
  start: { icon: Circle, look: 'text-ink-3' }, active: { icon: CircleDot, look: 'text-good' }, yours: { icon: User, look: 'text-warning' },
  blocked: { icon: OctagonPause, look: 'text-critical' }, done: { icon: Check, look: 'text-good' },
};

/** Beside the number in the table: the column says the rest. */
const mark = (column: Column) => ICON[column === 'yours' ? 'active' : column];

/** What the dot before a phase says, and its colour; the words beside it say the same. */
export const TONES = [['going', '在走', 'var(--st-good)'], ['you', '等你', 'var(--st-warning)'], ['else', '等别处', 'var(--axis)'], ['held', '阻塞', 'var(--st-critical)']] as const;
const toneOf = (c: TaskCard, column: Column) => (column === 'yours' ? 'you' : column === 'blocked' ? 'held' : c.on !== undefined ? 'else' : 'going');

export function Cards({ cards, column, phone }: { cards: TaskCard[]; column: Column; phone?: boolean }) {
  const [all, setAll] = useState(false);
  const first = firstOf(column, cards.length, !!phone);
  return (
    <>
      <ul className="min-w-0 divide-y divide-line">
        {(all ? cards : cards.slice(0, first)).map(c => (
          <li key={c.task} data-card={c.task} className={cn('relative min-w-0 hover:bg-wash', phone ? 'p-3.5' : 'px-2.5 py-2.5')}><Shown card={c} column={column} phone={phone} /></li>
        ))}
      </ul>
      {cards.length > first && (
        <Button variant="ghost" size="sm" className={cn(phone ? 'h-11 w-full justify-start rounded-none border-t border-line px-3.5' : 'mb-1.5 ml-0.5')} aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? '收起' : `另有 ${cards.length - first} 个${phone ? NAME[column] : ''}`}
        </Button>
      )}
    </>
  );
}

function State({ column }: { column: Column }) {
  const { icon: Icon, look } = ICON[column];
  return (
    <span data-cell="state" className="inline-flex h-5 shrink-0 items-center gap-1 rounded-md bg-wash px-1.5 text-[11px] font-medium text-ink-1">
      <Icon aria-hidden className={cn('size-3', look)} strokeWidth={2.5} />{NAME[column]}
    </span>
  );
}

/** The tasks are read anew with every event of the ledger, and most are as they were: those are not drawn again. */
const Shown = memo(function Shown({ card: c, column, phone }: { card: TaskCard; column: Column; phone?: boolean }) {
  const atlas = useAtlas();
  const title = <RichTitle text={c.title} />;
  const at = placeText(c);
  const tone = TONES.find(([key]) => key === toneOf(c, column))!;
  // On a phone the label says 等你 already, and whom else it waits for stands behind the phase.
  const waits = c.waits && !(phone && c.waits === '你') ? c.waits : undefined;
  const { icon: Mark, look } = mark(column);
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 leading-snug text-ink-3', phone ? 'gap-1.5 text-[12px]' : 'text-[11px]', !phone && c.session?.session?.href && 'pointer-coarse:pb-2')}>
      <p className="flex min-w-0 items-center gap-1.5">
        {phone && <State column={column} />}
        <span className="inline-flex min-w-0 items-center gap-1 rounded-md border border-line bg-wash px-1.5 font-mono text-[11px] leading-[18px] text-ink-1">
          {!phone && <Mark aria-hidden className={cn('size-3 shrink-0', look)} strokeWidth={2.5} />}
          <span className="truncate" data-cell="number">{c.number}</span>
        </span>
        {phone && c.closedAt ? <span className="tabular ml-auto shrink-0" data-cell="closed">{clock(c.closedAt)} 关闭</span>
          : c.budget && <span className="tabular ml-auto shrink-0" data-cell="budget">{c.budget}</span>}
      </p>
      <p className={cn('line-clamp-2 text-ink-1 [overflow-wrap:anywhere]', phone ? 'text-[14px]' : 'text-[13px]', column === 'done' || column === 'start' ? 'font-normal' : 'font-medium')} data-cell="title">
        {/* A task newer than the bundle has no page yet. */}
        {atlas.get(c.task) ? <Link to={entityHref(c.task)} className="text-inherit no-underline after:absolute after:inset-0 hover:underline">{title}</Link> : title}
      </p>
      {!phone && c.closedAt && (
        <p className="tabular flex items-center gap-1 text-ink-2" data-cell="closed"><Check aria-hidden className="size-3 text-good" strokeWidth={3} />{clock(c.closedAt)} 关闭</p>
      )}
      {phone && (at || waits) && (
        <p className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">
          {at && <span data-cell="phase">{at}</span>}{at && waits && ' · '}{waits && <span data-cell="waits" title={waitsFor(c.on ?? waits)}>{waitsFor(waits)}</span>}
        </p>
      )}
      {!phone && at && (
        <p className="flex min-w-0 items-baseline gap-1.5 text-ink-2">
          <span aria-hidden title={tone[1]} data-tone={tone[0]} className="size-1.5 shrink-0 -translate-y-px rounded-full" style={{ background: tone[2] }} />
          <span className="min-w-0" data-cell="phase">{at}</span>
        </p>
      )}
      {/* That a task has no pull request, as before its first, is no news. */}
      {c.pulls && c.pulls.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-0.5 pointer-coarse:gap-3.5" data-cell="ci">{c.pulls.map(p => <PullChecks key={p.label} pull={p} />)}</div>
      ) : c.unread && <p data-cell="ci">PR：没有读数</p>}
      {!phone && waits && (
        <p className="flex min-w-0 items-center text-ink-2" data-cell="waits" title={waitsFor(c.on ?? waits)}>
          {waits.startsWith('你') ? (
            <>在等<User aria-hidden className="mx-1 size-3 shrink-0 text-warning" strokeWidth={2.5} /><span className="truncate font-medium text-ink-1">{waits}</span></>
          ) : <span className="truncate">{waitsFor(waits)}</span>}
        </p>
      )}
      {c.session && <Session line={c.session} phone={phone} />}
    </div>
  );
}, (a, b) => a.column === b.column && a.phone === b.phone && JSON.stringify(a.card) === JSON.stringify(b.card));

/** `会话 Koine 0.4 A01/T02 等 2 个 · 账号 2 · north-2 · 忙 12 分钟`; where none has the task who leads the stage, `项目会话 Koine 0.4 · …`, or that there is none. */
function Session({ line: { kind, session: s, more, last }, phone }: { line: SessionLine; phone?: boolean }) {
  if (kind === 'unread') return <p data-cell="session" data-kind={kind}>会话：没有读数</p>;
  const name = s && (s.href ? (
    <a href={s.href} target="_blank" rel="noreferrer" title="在 App 打开"
      className={cn('relative z-10 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:content-[\'\']', phone ? 'pointer-coarse:after:-bottom-[15px] pointer-coarse:after:-top-3' : 'pointer-coarse:after:-inset-y-3.5')}>
      {s.name}
    </a>
  ) : <span className="text-ink-2">{s.name}</span>);
  return (
    <p className={cn('[overflow-wrap:anywhere]', phone && 'mt-1.5')} data-cell="session" data-kind={kind}>
      {kind === 'own' ? '会话 ' : s ? '项目会话 ' : '没有自己的会话'}
      {name}{more > 0 && ` 等 ${more + 1} 个`}
      {/* In a narrow column the account goes to the next line as a whole, and what follows with its own words. */}
      {s && <> · <span className="inline-block max-w-full">{s.account}</span> · <span className="inline-block max-w-full">{s.status}</span></>}{last && `（到 ${clock(last)}）`}
    </p>
  );
}
