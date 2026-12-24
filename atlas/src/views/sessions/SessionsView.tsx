// /sessions (会话与用量, koine/0.4/A03/T00): which sessions wait for the owner, what the others do, and how much of the
// weekly windows, the heavy-job slots and the memory is taken. All of it is of now and comes with the live channel
// (src/board/sessions.ts); a source that was not read says 没有读数.

import { MonitorOff, TriangleAlert } from 'lucide-react';
import { useDeferredValue, useEffect, useState, type ReactNode } from 'react';
import { sessionsOf, type SessionsView as View } from '@/board/sessions';
import { PageHeader, Section } from '@/components/Layout';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas, useLive } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { AsOfNote } from '@/views/asof-ui';
import { Capacity } from './Capacity';
import { SessionList, YourCards } from './SessionRows';

/** The time, read again every half minute. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export default function SessionsView() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  useEffect(() => {
    const prev = document.title;
    document.title = '会话与用量 · atlas';
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="min-w-0">
      <PageHeader title="会话与用量" description="哪些会话在等你，其余的在做什么，额度和机器还够不够。只能看；点一下到 App 里的那个会话。">
        <AsOfNote>这一页只有现在的情况，不随所选的日子变。</AsOfNote>
      </PageHeader>
      {live.phase === 'connecting' ? <Loading /> : <Body view={sessionsOf(atlas, live)} clock={now} />}
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" className="grid gap-3">
      {[0, 1, 2].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
    </div>
  );
}

function Body({ view, clock }: { view: View; clock: number }) {
  if (view.missing) return <EmptyState icon={MonitorOff} title="没有读数">{view.missing}</EmptyState>;
  // What is no longer followed is shown as of its last reading, its durations too.
  const now = view.stale?.at ? Date.parse(view.stale.at) : clock;
  const notes = !!view.stale || view.unread.length > 0;
  // The last row takes what the column on the right needs beyond the two lists, so that no gap opens between them.
  return (
    <div className={cn('grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-x-8', notes ? 'lg:grid-rows-[auto_auto_1fr]' : 'lg:grid-rows-[auto_1fr]')}>
      {notes && (
        <div className="grid gap-1.5 lg:col-span-2" data-testid="sessions-notes">
          {view.stale && <Warning>{view.stale.why}，下面是{view.stale.at ? ` ${formatTime(view.stale.at)} ` : '上次'}的样子。</Warning>}
          {view.unread.length > 0 && <Warning>{view.unread.join('、')} 的会话现在读不到，下面不全。</Warning>}
        </div>
      )}
      <Section title="等你处理" count={view.yours.length} className="lg:col-start-1" id="yours">
        {view.yours.length > 0 ? <YourCards rows={view.yours} now={now} /> : <p className="text-[13px] text-ink-2">现在没有会话在等你。</p>}
      </Section>
      <Capacity view={view} now={now} className="lg:col-start-2 lg:row-span-2 lg:row-start-[var(--from)]" from={notes ? 2 : 1} />
      <Section title="其余会话" count={view.others.length} className="lg:col-start-1" id="others">
        {view.others.length > 0 ? <SessionList rows={view.others} now={now} /> : <p className="text-[13px] text-ink-2">没有别的会话。</p>}
      </Section>
    </div>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-2 text-[13px] text-ink-1">
      <TriangleAlert aria-hidden className="mt-[3px] size-3.5 shrink-0" style={{ color: 'var(--st-warning)' }} />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
