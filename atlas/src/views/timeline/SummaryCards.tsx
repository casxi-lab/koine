// Range summary: what happened in the selected period, as stat tiles. Each value is a toggle that
// filters the event feed by its metric (one at a time; again to clear).

import { Check, ClipboardList, GitBranchPlus, GitMerge, Lightbulb, MessageCircleQuestionMark, Scale, ScrollText, Tag, type LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { fmtInt } from './dates';
import { CARDS, METRICS, type FeedEvent, type MetricKey } from './events';

const CARD_ICON: Record<string, LucideIcon> = {
  tasks: ClipboardList, adrs: Scale, findings: Lightbulb, ods: MessageCircleQuestionMark, records: ScrollText,
  prs: GitMerge, versions: GitBranchPlus, tags: Tag,
};

export function metricCounts(events: FeedEvent[]): Record<MetricKey, number> {
  const c = Object.fromEntries(Object.keys(METRICS).map(k => [k, 0])) as Record<MetricKey, number>;
  for (const e of events) for (const m of Object.values(METRICS)) if (m.test(e)) c[m.key]++;
  return c;
}

export function SummaryCards({
  events, metric, onMetric,
}: { events: FeedEvent[]; metric?: MetricKey; onMetric: (m?: MetricKey) => void }) {
  const counts = useMemo(() => metricCounts(events), [events]);
  return (
    <section aria-label="时段摘要" className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-5" data-testid="summary-cards">
      {CARDS.map(card => {
        const Icon = CARD_ICON[card.key];
        return (
          <div key={card.key} className={cn('flex min-w-0 flex-col rounded-xl border border-line bg-surface p-1.5', card.wide && 'col-span-2')}>
            <div className="flex items-center gap-1.5 px-2 pt-1 text-xs text-ink-3 md:pb-0.5 md:pt-1.5">
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{card.title}</span>
            </div>
            <div className="flex min-w-0 gap-1">
              {card.metrics.map(k => {
                const m = METRICS[k];
                const on = metric === k;
                const n = counts[k];
                return (
                  <motion.button
                    key={k}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    aria-pressed={on}
                    title={`${m.long}：${n}（点击筛选事件）`}
                    onClick={() => onMetric(on ? undefined : k)}
                    data-testid={`metric-${k}`}
                    className={cn(
                      'group relative flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center rounded-lg px-2 py-1 text-left transition-colors md:min-h-14 md:py-1.5',
                      on ? 'bg-wash-strong shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--ink-1)_45%,transparent)]' : 'hover:bg-wash',
                    )}
                  >
                    <span className={cn('text-[19px] font-semibold leading-tight tracking-[-0.01em] md:text-[22px]', n ? 'text-ink-1' : 'text-ink-3')}>{fmtInt(n)}</span>
                    <span className="flex max-w-full items-center gap-1 text-xs text-ink-2">
                      <span className="truncate">{m.label}</span>
                      {on && <Check className="size-3.5 shrink-0 text-ink-1" strokeWidth={3} />}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
