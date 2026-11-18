// "from → to" of a change: work states as StatusBadges (icon + label), register states as
// outline badges, tags as short SHAs. Text only — never colour alone.

import { ArrowRight } from 'lucide-react';
import type { FindingState, Result, Work } from '@shared/model';
import { StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import type { FeedEvent } from './events';

const Arrow = () => <ArrowRight aria-label="变为" className="size-3 shrink-0 text-ink-3" />;

export function WorkBadge({ work, result, missing }: { work?: Work; result?: Result; missing?: string }) {
  if (!work) {
    return (
      <Badge size="sm" variant="dashed" className="text-[11px] font-normal text-ink-3">
        {missing ?? '—'}
      </Badge>
    );
  }
  return <StatusBadge work={work} result={result} size="sm" showResult />;
}

const stateLabel = (s?: string) => (s ? FINDING_STATE_LABEL[s as FindingState] ?? (s === 'deleted' ? '已移出' : s) : '—');

export function Transition({ e, className }: { e: FeedEvent; className?: string }) {
  const wrap = (children: React.ReactNode) => (
    <span className={cn('inline-flex min-w-0 max-w-full flex-wrap items-center gap-1', className)}>{children}</span>
  );
  switch (e.kind) {
    case 'task-status':
    case 'milestone-status':
      if (!e.from)
        return wrap(
          <>
            <Badge size="sm" variant="dashed" className="text-[11px] font-normal text-ink-3">新增</Badge>
            <Arrow />
            <WorkBadge work={e.toWork} result={e.toResult} />
          </>,
        );
      return wrap(
        <>
          <WorkBadge work={e.fromWork} result={e.fromResult} />
          <Arrow />
          <WorkBadge work={e.toWork} result={e.toResult} />
        </>,
      );
    case 'task-added':
      return wrap(
        <>
          <Badge size="sm" variant="dashed" className="text-[11px] font-normal text-ink-3">新增</Badge>
          <Arrow />
          <WorkBadge work={e.toWork} result={e.toResult} />
        </>,
      );
    case 'task-removed':
      return wrap(
        <>
          <WorkBadge work={e.fromWork} result={e.fromResult} />
          <Arrow />
          <Badge size="sm" variant="dashed" className="text-[11px] font-normal text-ink-3">已删除</Badge>
        </>,
      );
    case 'finding-state':
    case 'finding-removed':
    case 'od-removed':
      return wrap(
        <>
          <Badge size="sm" className="text-[11px]">{stateLabel(e.from)}</Badge>
          <Arrow />
          <Badge size="sm" variant={e.kind === 'finding-state' ? 'outline' : 'dashed'} className="text-[11px]">
            {e.kind === 'finding-state' ? stateLabel(e.to) : e.kind === 'od-removed' ? '移出待决表' : '已删除'}
          </Badge>
        </>,
      );
    case 'finding-added':
    case 'od-added':
      return e.to ? wrap(<Badge size="sm" className="text-[11px]">{stateLabel(e.to)}</Badge>) : null;
    case 'checkpoint-tagged':
      return wrap(
        <>
          <Badge size="sm" variant="dashed" className="text-[11px] font-normal">{e.from ?? '未打'}</Badge>
          <Arrow />
          <Badge size="sm" className="font-mono text-[11px]">{e.to}</Badge>
        </>,
      );
    case 'tag':
      return e.to ? wrap(<Badge size="sm" className="font-mono text-[11px]">{e.to}</Badge>) : null;
    default:
      return null;
  }
}
