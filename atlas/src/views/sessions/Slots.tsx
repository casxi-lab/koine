// The slots of the heavy jobs on 会话与用量, a card each with the project whose job is in it, the queue in a line under them, and
// the memory. What a job runs is not said. Without a reading it says so, never that a slot is free.

import { Cpu } from 'lucide-react';
import { span } from '@/board/alerts';
import { pressureText, type HeavyReading } from '@/board/sessions';
import { Section } from '@/components/Layout';
import { ProjectStripe, projectLabel } from '@/components/ProjectBadge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';

const nameOf = (project: string | null) => (project ? projectLabel(project) : '别的项目');

/** `now`: when what the Mac said is of. */
export function Slots({ heavy: h, now }: { heavy: HeavyReading | null; now: number }) {
  if (!h) return <Section title="重任务槽" id="heavy"><Card className="px-4 py-3 text-[13px] text-ink-2">没有读数</Card></Section>;
  const named = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
  // One that the numbers do not have, as after they were made smaller, is there while a job is in it.
  const slots = [...new Set([...named(h.slots, ''), ...named(h.short, 's'), ...h.held.map(x => x.slot)])];
  const free = slots.length - new Set(h.held.map(x => x.slot)).size;
  const memory = `内存${pressureText(h.pressure)}${h.swapMiB === null ? '' : `，交换区 ${(h.swapMiB / 1024).toFixed(1)} GB`}`;
  return (
    <Section title="重任务槽" id="heavy" description={<span data-cell="heavy">{slots.length - free} 格占着，{free} 格空 · {memory}</span>}>
      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {slots.map(slot => {
          const held = h.held.find(x => x.slot === slot);
          return (
            <li key={slot} data-slot={slot} className={cn('flex min-h-20 min-w-0 flex-col justify-between gap-1.5 rounded-xl border border-line px-3 py-2.5', held ? 'bg-surface' : 'border-dashed')}>
              <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-ink-2">
                <Cpu aria-hidden className="size-3.5 shrink-0" />{slot.startsWith('s') ? `短任务槽${h.short > 1 ? ` ${slot.slice(1)}` : ''}` : `槽 ${slot}`}
                {held && <span className="tabular ml-auto shrink-0 text-[11px] text-ink-3">{span(now, held.since)}</span>}
              </span>
              {held ? <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-semibold text-ink-1"><ProjectStripe project={held.project ?? undefined} className="h-3.5 self-center" /><span className="truncate">{nameOf(held.project)}</span></span> : <span className="text-[14px] text-ink-3">空</span>}
            </li>
          );
        })}
      </ul>
      <Card className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-3.5 py-2.5 text-[13px] text-ink-2" data-cell="queue">
        {h.queue.length === 0 ? '没有在排队的' : (
          <>
            <b className="font-semibold text-ink-1">排队 {h.queue.length}</b>
            {h.queue.map((q, i) => <span key={i}>{i + 1}. {nameOf(q.project)}{q.short ? '，短任务' : ''}，要 {q.need} 格，等了 {span(now, q.since)}</span>)}
          </>
        )}
      </Card>
    </Section>
  );
}
