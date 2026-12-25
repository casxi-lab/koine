// The right column of 会话与用量: how much of each account's weekly window is used, and whether the machine has room (the
// heavy-job slots, the queue, the memory). What was not read says 没有读数 and why, never 0.

import type { CSSProperties, ReactNode } from 'react';
import { span } from '@/board/alerts';
import { pressureText, usageLevel, usageNow, usageWhy, type AccountReading, type HeavyReading, type SessionsView } from '@/board/sessions';
import { Section } from '@/components/Layout';
import { projectLabel } from '@/components/ProjectBadge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';

const FILL = { fine: 'var(--ink-2)', short: 'var(--st-warning)', gone: 'var(--st-critical)' };
const NOTE = { fine: '', short: '，不多了', gone: '，快用完了' };

/** `now`: when what is shown is of; `clock`: the time, by which a reading of the usage gets old whatever keeps new ones away. */
export function Capacity({ view, now, clock, from, className }: { view: SessionsView; now: number; clock: number; from: number; className?: string }) {
  const count = (account: string) => [...view.yours, ...view.others].filter(r => r.account === account).length;
  return (
    <div className={cn('grid min-w-0 content-start gap-6 sm:grid-cols-2 lg:grid-cols-1', className)} style={{ '--from': from } as CSSProperties}>
      <Section title="每周额度" id="usage">
        <Card className="divide-y divide-line">
          {view.accounts.map(a => <Account key={a.name} account={usageNow(a, clock)} now={clock} sessions={view.unread.includes(a.name) ? undefined : count(a.name)} />)}
        </Card>
      </Section>
      <Section title="重任务与内存" id="heavy">
        <Card className="px-4 py-3">{view.heavy ? <Heavy heavy={view.heavy} now={now} /> : <p className="text-[13px] text-ink-2">没有读数</p>}</Card>
      </Section>
    </div>
  );
}

function Account({ account: a, now, sessions }: { account: AccountReading; now: number; sessions?: number }) {
  const level = a.week === null ? 'fine' : usageLevel(a.week);
  return (
    <div className="px-4 py-3" data-account={a.name}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-medium text-ink-1">{a.name}</span>
        <span className="tabular text-[13px] text-ink-1" data-cell="week">{a.week === null ? '没有读数' : `已用 ${a.week}%${NOTE[level]}`}</span>
      </div>
      {a.week !== null && (
        <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track">
          <span className="block h-full rounded-full" style={{ width: `${Math.min(100, a.week)}%`, background: FILL[level] }} />
        </div>
      )}
      <p className="mt-1.5 flex flex-wrap justify-between gap-x-2 text-[11px] text-ink-3">
        <span>{a.week === null ? usageWhy(a) : a.resets ? `${formatTime(a.resets)} 重置` : '重置时间没有读数'}</span>
        <span>{sessions === undefined ? '会话读不到' : `${sessions} 个会话`}{a.usageAt && now - Date.parse(a.usageAt) >= 60_000 && ` · ${span(now, a.usageAt)}前读的`}</span>
      </p>
    </div>
  );
}

const Line = ({ label, children, cell }: { label: string; children: ReactNode; cell: string }) => (
  <div className="flex items-baseline justify-between gap-3 py-1 text-[13px]">
    <dt className="shrink-0 text-ink-3">{label}</dt>
    <dd className="min-w-0 text-right text-ink-1 [overflow-wrap:anywhere]" data-cell={cell}>{children}</dd>
  </div>
);

function Heavy({ heavy: h, now }: { heavy: HeavyReading; now: number }) {
  const short = h.held.filter(x => x.slot.startsWith('s'));
  const long = h.held.filter(x => !x.slot.startsWith('s'));
  const name = (p: string | null) => (p ? projectLabel(p) : '别的');
  const waiting = new Map<string, number>();
  for (const q of h.queue) waiting.set(name(q.project), (waiting.get(name(q.project)) ?? 0) + 1);
  return (
    <>
      <dl>
        <Line label="重任务槽" cell="slots">{long.length} / {h.slots} 占着</Line>
        <Line label="短任务槽" cell="short">{short.length} / {h.short} 占着</Line>
        <Line label="排队" cell="queue">{h.queue.length === 0 ? '没有' : `${h.queue.length} 个：${[...waiting].map(([p, n]) => `${p}${n > 1 ? ` ${n}` : ''}`).join('、')}`}</Line>
        <Line label="内存" cell="memory">{pressureText(h.pressure)}{h.swapMiB !== null && `，交换区 ${(h.swapMiB / 1024).toFixed(1)} GB`}</Line>
      </dl>
      {h.held.length > 0 && (
        <ul className="mt-2 border-t border-line pt-2 text-[12px] text-ink-2">
          {h.held.map(x => (
            <li key={x.slot} className="flex justify-between gap-2 py-0.5">
              <span>{x.slot.startsWith('s') ? '短任务槽' : `槽 ${x.slot}`} · {name(x.project)}</span>
              <span className="tabular text-ink-3">{span(now, x.since)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
