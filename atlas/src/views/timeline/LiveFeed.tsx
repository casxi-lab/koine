// The event feed with what the live channel brings (koine/0.4/A01/T02 D2). It subscribes by itself, so that an event draws
// the list again and not the page: the histogram, the cards, the burn-up and the comparison are of the bundle alone.

import { useDeferredValue, useMemo } from 'react';
import type { ChangeEvent } from '@shared/model';
import { cutOff } from '@/board/alerts';
import { happenings } from '@/board/happenings';
import { useAtlas, useLive } from '@/data';
import { useNow } from '@/views/overview/states';
import { EventFeed, type EventFeedProps } from './EventFeed';
import { toFeed, type FeedEvent } from './events';

interface LiveFeedProps extends Omit<EventFeedProps, 'live'> {
  /** The bundle's timeline. */
  all: readonly ChangeEvent[];
  /** Whether the period shown goes up to now: on a past day nothing is added. */
  current: boolean;
  /** Whether an event is of the period and the projects shown. */
  has: (e: FeedEvent) => boolean;
}

export function LiveFeed({ all, current, has, ...feed }: LiveFeedProps) {
  const atlas = useAtlas();
  const channel = useDeferredValue(useLive());
  const now = useNow();
  const found = useMemo(() => (current ? happenings(atlas, all, channel, now) : undefined), [current, atlas, all, channel, now]);
  const live = useMemo(() => found?.events.map(e => toFeed(e, atlas)).filter(has), [found, atlas, has]);
  const cut = cutOff(channel, now);
  const notes = [
    ...(live?.length ? ['标“刚刚”的来自实时通道，数据包里还没有：上面的摘要、直方图与燃起图、比较都不算它们'] : []),
    ...(found?.moreEnded ? [`24 小时内结束的 PR 另有 ${found.moreEnded} 个没有列出`] : []),
    ...(found && cut ? [cut] : []),
    ...(found?.unseen ?? []),
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {notes.length > 0 && <p className="text-xs leading-relaxed text-ink-3" data-testid="feed-live-note">{notes.join('；')}。</p>}
      <EventFeed {...feed} live={live} />
    </div>
  );
}
