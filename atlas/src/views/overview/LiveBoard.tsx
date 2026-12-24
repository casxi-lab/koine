// The parts of the overview that follow the ledger while the page is open (koine/0.4/A01/T00): 异常条 and 待你决定 on top,
// and the project cards with their rows. They subscribe to the live channel by themselves, so that an event draws them
// again and not the page around them, and take each answer deferred: the reader's scrolling goes first. On a past day
// the page leaves the first two out, and the cards are the day's.

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Day, ProjectId } from '@shared/model';
import { alertsOf } from '@/board/alerts';
import { board } from '@/board/board';
import { liveAtlas } from '@/board/live-atlas';
import { useAtlas, useLive, type LiveState } from '@/data';
import { failingUpdates, type AtlasStatus } from '@/data/pusher';
import { formatTime } from '@/lib/format';
import { AlertStrip } from './AlertStrip';
import { Asks } from './Asks';
import { withStates, type ProjectSummary } from './model';
import { Reveal } from './motion';
import type { PagePeriod } from './period';
import { ProjectCard, type CardLive } from './ProjectCard';

/** The time, read again every half minute while `on`; then it stands still, as what is shown does. */
function useNow(on: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const read = () => setNow(Date.now());
    read();
    const timer = window.setInterval(read, 30_000);
    return () => window.clearInterval(timer);
  }, [on]);
  return now;
}

/** How current the board is, when it is not: from when it is, or that there is no ledger to read. */
function noteOf(live: LiveState, now: number): string | undefined {
  if (live.phase === 'connecting') return undefined;
  if (!live.projection) return '读不到台账，只列数据包里还开着的决定';
  if (live.phase !== 'retrying' && live.phase !== 'expired') return undefined;
  const [day, time] = formatTime(new Date(live.since ?? now).toISOString()).split(' ');
  const today = formatTime(new Date().toISOString()).startsWith(day);
  return `${live.phase === 'expired' ? '登录过期，' : ''}已中断，照 ${today ? '' : `${day} `}${time} 的数据`;
}

export function LiveTop() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow(live.phase !== 'expired');
  if (live.phase === 'connecting') {
    return (
      <>
        <p data-testid="alerts" className="text-[12px] text-ink-3">正在读台账…</p>
        <Asks empty="" now={now} />
      </>
    );
  }
  return (
    <>
      <AlertStrip {...alertsOf(atlas, live, failingUpdates(live.topics.status as AtlasStatus | undefined), now)} />
      <Asks asks={board(atlas, live).asks} note={noteOf(live, now)} empty={live.projection ? '现在没有要你做的事。' : '没有还开着的决定。'} now={now} />
    </>
  );
}

export function LiveCards({ summaries, asOf, period }: { summaries: ProjectSummary[]; asOf?: Day; period: PagePeriod }) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const at = asOf ? atlas : liveAtlas(atlas, live);
  const shown = useMemo(() => (at === atlas ? summaries : summaries.map(s => withStates(s, at))), [summaries, atlas, at]);
  const liveOf = (p: ProjectId): CardLive | undefined => {
    if (asOf) return undefined;
    if (live.phase === 'connecting') return atlas.core.ledger?.switched.some(s => s.project === p) ? 'loading' : undefined;
    return live.projection ? board(atlas, live).projects.get(p) ?? 'unswitched' : undefined;
  };
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      {shown.map((s, i) => (
        <Reveal key={s.project.id} index={i} className="h-full">
          <ProjectCard summary={s} asOf={asOf} period={period} live={liveOf(s.project.id)} />
        </Reveal>
      ))}
    </div>
  );
}
