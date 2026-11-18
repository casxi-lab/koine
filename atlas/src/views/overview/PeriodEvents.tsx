// The 变化 list of a project or version page: the period controls (the timeline's, in the URL), then
// the newest events of the period, with a link to the rest on /timeline.

import { Link } from 'react-router';
import { Skeleton } from '@/components/ui/skeleton';
import { Muted } from '@/views/task/ui';
import type { FeedEvent } from '@/views/timeline/events';
import { EventLine } from './events';
import type { PagePeriod } from './period';
import { PeriodPicker } from './PeriodPicker';

const LIMIT = 14;

export function PeriodEvents({ period, events, loading, empty, more }: { period: PagePeriod; events: FeedEvent[]; loading: boolean; empty: string; more: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-3" data-testid="period-events">
      <PeriodPicker period={period} className="rounded-xl border border-line bg-surface px-3.5 py-3 md:px-4" />
      {loading ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : events.length === 0 ? (
        <Muted>{empty}</Muted>
      ) : (
        <>
          <ul className="overflow-hidden rounded-xl border border-line bg-surface">
            {events.slice(0, LIMIT).map(e => (
              <li key={e.id} className="border-b border-line px-3.5 py-2 last:border-b-0 max-md:py-2.5 md:px-4">
                <EventLine event={e} />
              </li>
            ))}
          </ul>
          {events.length > LIMIT && (
            <Link to={more} className="self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1 max-md:py-3">
              另有 {events.length - LIMIT} 项，在时间线中查看
            </Link>
          )}
        </>
      )}
    </div>
  );
}
