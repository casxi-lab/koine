// /timeline — 时间线 (placeholder: the newest change events grouped by day). The timeline agent
// replaces it with period selection, the activity histogram, burn-up charts and A/B diffs.

import { useMemo } from 'react';
import type { ChangeEvent } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PageHeader, Section } from '@/components/Layout';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useTimeline } from '@/data';
import { EVENT_KIND_LABEL } from '@/lib/labels';

export default function TimelinePage() {
  const tl = useTimeline();
  const days = useMemo(() => {
    const by = new Map<string, ChangeEvent[]>();
    for (const e of [...tl.value.events].reverse().slice(0, 200)) {
      const a = by.get(e.day);
      if (a) a.push(e);
      else by.set(e.day, [e]);
    }
    return [...by.entries()];
  }, [tl.value.events]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="时间线"
        description="从 casxi-build 的提交历史重建的变化事件，最新的在前。"
        eyebrow={tl.status === 'ready' ? <span className="tabular">{tl.value.events.length} 个事件 · {tl.value.commits.length} 个提交</span> : undefined}
      />
      {tl.status === 'loading' && <Skeleton className="h-64 rounded-xl" />}
      {tl.status === 'error' && <EmptyState title="时间线数据未加载">{tl.error?.message}</EmptyState>}
      {tl.status === 'ready' && days.length === 0 && <EmptyState title="没有事件" />}
      {days.map(([day, events]) => (
        <Section key={day} title={<span className="tabular">{day}</span>} count={events.length}>
          <ol className="overflow-hidden rounded-xl border border-line bg-surface">
            {events.map(e => (
              <li key={e.id} className="flex min-w-0 flex-col gap-1.5 border-b border-line px-3.5 py-2.5 text-[13px] last:border-b-0 sm:flex-row sm:items-center sm:gap-3">
                <span className="flex min-w-0 shrink-0 items-center gap-2">
                  <Badge size="sm" variant="muted" className="shrink-0">
                    {EVENT_KIND_LABEL[e.kind] ?? e.kind}
                  </Badge>
                  <EntityChip id={e.entity} size="sm" statusIcon showTitle={false} />
                </span>
                <span className="min-w-0 flex-1 text-ink-2 [overflow-wrap:anywhere]">{e.title}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {e.from && e.to && (
                    <span className="font-mono text-[11px] text-ink-3">
                      {e.from} → {e.to}
                    </span>
                  )}
                  {e.project && <ProjectBadge project={e.project} size="sm" />}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      ))}
    </div>
  );
}
