// The parts of the overview that follow the ledger while the page is open (koine/0.4/A01/T00): 异常条 and 待你决定 on top,
// and the project cards with their rows. They subscribe to the live channel by themselves, so that an event draws them
// again and not the page around them, and take each answer deferred: the reader's scrolling goes first. On a past day
// the page leaves the first two out, and the cards are the day's.

import { useDeferredValue, useMemo } from 'react';
import type { Day } from '@shared/model';
import { alertsOf, noteOf } from '@/board/alerts';
import { board } from '@/board/board';
import { liveAtlas } from '@/board/live-atlas';
import { useAtlas, useLive } from '@/data';
import { failingUpdates, type AtlasStatus } from '@/data/pusher';
import { AlertStrip } from './AlertStrip';
import { Asks } from './Asks';
import { withStates, type ProjectSummary } from './model';
import { Reveal } from './motion';
import type { PagePeriod } from './period';
import { ProjectCard } from './ProjectCard';
import { projectNow, useNow } from './states';

export function LiveTop() {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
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
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      {shown.map((s, i) => (
        <Reveal key={s.project.id} index={i} className="h-full">
          <ProjectCard summary={s} asOf={asOf} period={period} live={projectNow(atlas, asOf ? null : live, s.project.id)} />
        </Reveal>
      ))}
    </div>
  );
}
