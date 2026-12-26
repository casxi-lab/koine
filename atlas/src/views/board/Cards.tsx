// The cards of one project in one column of the progress board, the first three shown: the task by its title, then in small
// print its number, batch and phase, its pull requests with their checks, whom it waits for, and which session works on it.
// The task's link covers the card; the links to GitHub and to the app stand above it. On a touch screen the hit area of
// those two is 44 px high and reaches over the lines around them, which lead nowhere else: the line between them keeps
// the two apart.

import { Fragment, memo, useState } from 'react';
import { Link } from 'react-router';
import { waitsFor } from '@/board/board';
import type { Card as TaskCard, Column, SessionLine } from '@/board/columns';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { Pull } from '@/views/overview/LiveRows';

const FIRST = 3;
const clock = (t: string) => formatTime(t).slice(-5);

/** The two columns to be seen at a glance; the word over the cards says the same. */
export const EDGE: Partial<Record<Column, string>> = { yours: 'var(--st-warning)', blocked: 'var(--st-critical)' };

export function Cards({ cards, column }: { cards: TaskCard[]; column: Column }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="grid min-w-0 gap-2">
        {(all ? cards : cards.slice(0, FIRST)).map(c => <li key={c.task} data-card={c.task} className="min-w-0"><Shown card={c} column={column} /></li>)}
      </ul>
      {cards.length > FIRST && (
        <Button variant="ghost" size="sm" className="mt-1 max-md:h-11" aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? '收起' : `另有 ${cards.length - FIRST} 个`}
        </Button>
      )}
    </>
  );
}

/** The cards are made anew with every event of the ledger, and most are as they were: those are not drawn again. */
const Shown = memo(function Shown({ card: c, column }: { card: TaskCard; column: Column }) {
  const atlas = useAtlas();
  const title = <RichTitle text={c.title} />;
  const batch = c.batch !== undefined && `第 ${c.batch}${c.batches !== undefined ? `/${c.batches}` : ''} 批`;
  const at = [batch, c.phase].filter(Boolean).join(' · ');
  return (
    <Card interactive className={cn('relative flex flex-col gap-1 overflow-hidden rounded-lg py-2 pl-3 pr-2 text-[11px] leading-snug text-ink-3 pointer-coarse:text-[12px]', c.session?.session?.href && 'pointer-coarse:pb-3.5')}>
      {EDGE[column] && <span aria-hidden className="absolute inset-y-0 left-0 w-[3px]" style={{ background: EDGE[column] }} />}
      <p className="line-clamp-2 text-[13px] text-ink-1 [overflow-wrap:anywhere]" data-cell="title">
        {/* A task newer than the bundle has no page yet. */}
        {atlas.get(c.task) ? <Link to={entityHref(c.task)} className="text-inherit no-underline after:absolute after:inset-0 hover:underline">{title}</Link> : title}
      </p>
      <p className="flex min-w-0 flex-wrap gap-x-2">
        <span className="font-mono" data-cell="number">{c.number}</span>
        {c.closedAt && <span className="tabular" data-cell="closed">{clock(c.closedAt)} 关闭</span>}
        {at && <span className="text-ink-2" data-cell="phase">{at}</span>}
      </p>
      {/* That a task has no pull request, as before its first, is no news. */}
      {c.pulls && c.pulls.length > 0 ? (
        <p data-cell="ci">{c.pulls.map((p, i) => <Fragment key={p.label}>{i > 0 && '，'}<Pull pull={p} /></Fragment>)}</p>
      ) : c.unread && <p data-cell="ci">PR：没有读数</p>}
      {c.waits && (
        <p className="min-w-0" data-cell="waits" title={waitsFor(c.on ?? c.waits)}>
          <span className={cn('inline-block max-w-full truncate align-top', column === 'yours' ? 'rounded bg-ink-1 px-1.5 py-0.5 font-medium text-surface' : 'text-ink-2')}>{waitsFor(c.waits)}</span>
        </p>
      )}
      {c.session && <Session line={c.session} />}
    </Card>
  );
}, (a, b) => a.column === b.column && JSON.stringify(a.card) === JSON.stringify(b.card));

/** `会话 Koine 0.4 A01/T02 等 2 个 · 账号 2 · 忙`, or that none has the task, and then who leads the stage. */
function Session({ line: { kind, session: s, more, last } }: { line: SessionLine }) {
  if (kind === 'unread') return <p data-cell="session" data-kind={kind}>会话：没有读数</p>;
  const name = s && (s.href ? (
    <a href={s.href} target="_blank" rel="noreferrer" title="在 App 打开"
      className="relative z-10 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3.5 pointer-coarse:after:content-['']">
      {s.name}
    </a>
  ) : <span className="text-ink-2">{s.name}</span>);
  return (
    <p className="[overflow-wrap:anywhere]" data-cell="session" data-kind={kind}>
      {kind === 'own' ? '会话 ' : `没有自己的会话${s ? '，项目会话 ' : ''}`}
      {name}{more > 0 && ` 等 ${more + 1} 个`}{s && ` · ${s.account} · ${s.status}`}{last && `（到 ${clock(last)}）`}
    </p>
  );
}
