// The sessions of 会话与用量: a card for each that waits for the owner, which says in one sentence for what and
// shows the question it asks, and a list of the others. A tap anywhere on one opens the session in the app; the task's
// number leads to its page here.

import { ArrowUpRight } from 'lucide-react';
import { span } from '@/board/alerts';
import type { Asked, SessionRow } from '@/board/sessions';
import { EntityLink } from '@/components/EntityLink';
import { ProjectStripe } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';

const DOT: Record<SessionRow['status'], string> = {
  忙: 'var(--st-active)', 等输入: 'var(--st-warning)', 停着: 'var(--st-warning)', 空闲: 'var(--track)', 没有读数: 'transparent',
};

function Status({ row: r }: { row: SessionRow }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-ink-1" data-cell="status">
      <span aria-hidden className={cn('size-2 rounded-full', r.status === '没有读数' && 'border border-line-strong')} style={{ background: DOT[r.status] }} />
      {r.status}
    </span>
  );
}

/** The title, whose link covers what stands around it. A session the app was never connected to has none. */
function Title({ row: r, className }: { row: SessionRow; className?: string }) {
  const text = <RichTitle text={r.title} />;
  return r.href ? (
    <a href={r.href} target="_blank" rel="noreferrer" className={cn('text-inherit no-underline after:absolute after:inset-0 hover:underline', className)} aria-label={`在 App 打开：${r.name ?? r.title}`}>
      {text}
    </a>
  ) : <span className={className}>{text}</span>;
}

/** The small print: the task's number, the account, since when. */
function Small({ row: r, now, lasting }: { row: SessionRow; now: number; lasting: string }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
      {r.task ? (
        <EntityLink id={r.task} preview={false} className="relative z-10 font-mono text-ink-2 no-underline hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-['']">
          {r.task}
        </EntityLink>
      ) : <span data-cell="no-task">不属于任务</span>}
      <span data-cell="account">{r.account}</span>
      {r.since && <span className="tabular" data-cell="since">{lasting} {span(now, r.since)}</span>}
      {!r.href && <span>在 App 里找（没有链接）</span>}
    </span>
  );
}

/** What the session asks, to be read; it is answered in the app. */
function Questions({ asks }: { asks: Asked[] }) {
  return (
    <div className="mt-1 grid gap-3 border-t border-line pt-2" data-cell="asks">
      {asks.map((q, i) => (
        <div key={i} className="min-w-0 text-[13px] leading-snug [overflow-wrap:anywhere]">
          <p className="whitespace-pre-line text-ink-1">{q.question}</p>
          <ul className="mt-1.5 grid gap-1">
            {q.options.map((o, j) => (
              <li key={j} className="rounded-md bg-wash px-2 py-1">
                <span className="font-medium text-ink-1">{o.label}</span>
                {o.description && <span className="block whitespace-pre-line text-[12px] text-ink-2">{o.description}</span>}
              </li>
            ))}
          </ul>
          {q.multi && <p className="mt-1 text-[11px] text-ink-3">可以多选</p>}
        </div>
      ))}
    </div>
  );
}

export function YourCards({ rows, now }: { rows: SessionRow[]; now: number }) {
  return (
    <ul className="grid min-w-0 gap-3 sm:grid-cols-2">
      {rows.map(r => (
        <li key={r.key} data-session={r.key} data-who="you" className={cn('min-w-0', r.asks && 'sm:col-span-2')}>
          <Card interactive={!!r.href} className="relative flex h-full flex-col gap-1 overflow-hidden py-3 pl-4 pr-3">
            <ProjectStripe project={r.project} className="absolute inset-y-0 left-0 rounded-none" />
            <div className="flex min-w-0 items-start justify-between gap-2">
              <p className="min-w-0 text-[14px] font-semibold leading-snug text-ink-1 [overflow-wrap:anywhere]" data-cell="waits">{r.waits}</p>
              {r.href && <ArrowUpRight aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />}
            </div>
            <p className="line-clamp-2 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]"><Title row={r} /></p>
            {r.asks && <Questions asks={r.asks} />}
            <div className="mt-auto pt-1"><Small row={r} now={now} lasting="等了" /></div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function SessionList({ rows, now }: { rows: SessionRow[]; now: number }) {
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-line">
        {rows.map(r => (
          <li key={r.key} data-session={r.key} data-who={r.who} className={cn('relative py-2.5 pl-4 pr-3', r.href && 'transition-colors hover:bg-wash')}>
            <ProjectStripe project={r.project} className="absolute inset-y-0 left-0 rounded-none" />
            <div className="flex min-w-0 items-baseline justify-between gap-3">
              <span className={cn('min-w-0 truncate text-[13px] text-ink-1', r.leads && 'font-medium')}><Title row={r} /></span>
              <Status row={r} />
            </div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <Small row={r} now={now} lasting="已" />
              {r.waits && <span className="max-w-full truncate text-[12px] text-ink-2" title={r.waits} data-cell="waits">{r.waits}</span>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
