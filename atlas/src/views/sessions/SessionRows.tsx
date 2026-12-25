// The sessions of 会话与用量: a card for each that waits for the owner, which says in one sentence for what and
// shows the question it asks, and a list of the others. A tap anywhere on one opens the session in the app; the task's
// number leads to its page here.

import { ArrowUpRight } from 'lucide-react';
import { span } from '@/board/alerts';
import { waitedText, type Asked, type SessionRow } from '@/board/sessions';
import { EntityLink } from '@/components/EntityLink';
import { ProjectStripe } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';

const DOT: Record<SessionRow['status'], string> = {
  忙: 'var(--st-active)', 等输入: 'var(--st-warning)', 停着: 'var(--st-warning)', 出错停下: 'var(--st-critical)', 空闲: 'var(--track)', 没有读数: 'transparent',
};

/** What it does, and for how long: 空闲 50 分钟. */
function Status({ row: r, now }: { row: SessionRow; now: number }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-ink-1">
      <span aria-hidden className={cn('size-2 rounded-full', r.status === '没有读数' && 'border border-line-strong')} style={{ background: DOT[r.status] }} />
      <span data-cell="status">{r.status}</span>
      {r.since && <span className="tabular text-ink-3" data-cell="since">{span(now, r.since)}</span>}
    </span>
  );
}

/** The title, whose link and its focus ring cover what stands around it. A session the app was never connected to has none. */
function Title({ row: r }: { row: SessionRow }) {
  // A session's own name is no Markdown: `$PATH` in it is not a formula.
  const text = r.task ? <RichTitle text={r.title} /> : r.title;
  return r.href ? (
    <a
      href={r.href} target="_blank" rel="noreferrer" aria-label={`在 App 打开：${r.name ?? r.title}`}
      className="text-inherit no-underline after:absolute after:inset-0 after:rounded-xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:outline focus-visible:after:-outline-offset-2 focus-visible:after:outline-2 focus-visible:after:outline-ring"
    >
      {text}
    </a>
  ) : text;
}

/** The small print: the task's number with what the session's name adds to it, the account, the name to look for without a link. */
function Small({ row: r }: { row: SessionRow }) {
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
      {r.task ? (
        <EntityLink id={r.task} preview={false} className="relative z-10 font-mono text-ink-2 no-underline hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3 pointer-coarse:after:content-['']">
          {r.task}
        </EntityLink>
      ) : <span data-cell="no-task">不属于任务</span>}
      {r.note && <span className="min-w-0 text-ink-2 [overflow-wrap:anywhere]" data-cell="note">{r.note}</span>}
      <span data-cell="account">{r.account}</span>
      {!r.href && <span className="min-w-0 [overflow-wrap:anywhere]" data-cell="find">没有链接，在 App 里找{r.name ? `“${r.name}”` : '这个名字'}</span>}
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

export function YourCards({ rows, times }: { rows: SessionRow[]; times: { mac: number; ledger: number } }) {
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
            <p className={cn('text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]', r.href && 'line-clamp-2')}><Title row={r} /></p>
            {r.asks && <Questions asks={r.asks} />}
            <div className="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1">
              <Small row={r} />
              <span className="flex flex-wrap items-center gap-x-3 text-[12px]">
                {r.waited && <span className="tabular text-ink-1" data-cell="waited">{waitedText(r.waited, times)}</span>}
                {/* At a prompt the sentence above says it. */}
                {r.status !== '等输入' && <Status row={r} now={times.mac} />}
              </span>
            </div>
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
              {/* A name to look for in the app is there as a whole. */}
              <span className={cn('min-w-0 text-[13px] text-ink-1', r.href ? 'truncate' : '[overflow-wrap:anywhere]', r.leads && 'font-medium')}><Title row={r} /></span>
              <Status row={r} now={now} />
            </div>
            <div className="mt-1 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <Small row={r} />
              {r.waits && <span className="min-w-0 text-[12px] text-ink-2 [overflow-wrap:anywhere]" data-cell="waits">{r.waits}</span>}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
