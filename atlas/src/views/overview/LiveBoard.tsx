// The parts of the overview that follow the ledger while the page is open (koine/0.4/A01/T00, koine/0.4/A01/T03 D1, D2): what is
// wrong, 合计, 待你决定, 现在在做的 and a card for each project, in this order. One component subscribes to the live channel, so
// that an event draws them again and not the page around them, and all of them read one count of the progress board's columns
// (src/board/columns.ts): no two of their numbers can part. The answer is taken deferred: the reader's scrolling goes first.
// On a past day only the figures and the cards of that day are drawn, and that the rest is of now alone.

import { useDeferredValue, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Day } from '@shared/model';
import { alertsOf, cutOff } from '@/board/alerts';
import { columnsOf } from '@/board/columns';
import { liveAtlas } from '@/board/live-atlas';
import { nextText, nowOf } from '@/board/now';
import { partOf } from '@/board/todo';
import { sessionsOf, timesOf } from '@/board/sessions';
import { sumCounts, totalsOf } from '@/board/totals';
import { Section } from '@/components/Layout';
import { ProgressLegend } from '@/components/ProgressBar';
import { useAtlas, useLive } from '@/data';
import { failingUpdates, type AtlasStatus } from '@/data/pusher';
import { ACTIVE_PROJECTS, PROJECT } from '@shared/config';
import { AlertStrip, quietText, useAlerts } from './AlertStrip';
import { Freshness } from './Freshness';
import { LiveAsks } from './LiveAsks';
import { withStates, type ProjectSummary, type TotalProgress } from './model';
import { Reveal } from './motion';
import { NowTable } from './NowTable';
import type { PagePeriod } from './period';
import { ProjectCard, type CardNow } from './ProjectCard';
import { useNow } from './states';
import { cellsAt, cellsNow, Totals, type Cell, type Found } from './Totals';

/** `findings`: how many the bundle has open, and how many of them were registered of late. */
interface Parts<Of> { summaries: ProjectSummary[]; period: PagePeriod; findings: Of }

const Figures = ({ cells, note, children }: { cells: Cell[]; note?: string; children: ReactNode }) => (
  <Section title="合计" description={note}><Totals cells={cells} />{children}</Section>
);

const Cards = ({ children }: { children: ReactNode }) => (
  <Section title="项目" description={`${ACTIVE_PROJECTS.map(p => PROJECT[p].label).join('、')} 的当前版本`} actions={<ProgressLegend className="max-sm:hidden" />}>
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">{children}</div>
  </Section>
);

/** `findings` undefined: the page has only the little a phone begins with. */
export function LiveOverview({ summaries, period, findings }: Parts<Found | undefined>) {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const now = useNow();
  const whole = findings !== undefined, reading = live.phase === 'connecting';
  const at = liveAtlas(atlas, live);
  const lanes = useMemo(() => columnsOf(atlas, live, now), [atlas, live, now]);
  const totals = useMemo(() => totalsOf(atlas, live, lanes, whole), [atlas, live, lanes, whole]);
  const rows = useMemo(() => nowOf(atlas, live, lanes), [atlas, live, lanes]);
  const shown = useMemo(() => (at === atlas ? summaries : summaries.map(s => withStates(s, at))), [summaries, atlas, at]);
  const alerts = useAlerts(handoffs => alertsOf(atlas, live, failingUpdates(live.topics.status as AtlasStatus | undefined), now, handoffs));
  const view = sessionsOf(atlas, live);
  const until: CardNow['until'] = id => nextText(atlas, live, id);
  return (
    <>
      {!reading && <AlertStrip {...alerts} />}
      <Figures cells={cellsNow(totals, { reading, findings, times: timesOf(view, now), partly: partOf(view) !== undefined })} note={cutOff(live, now)}>
        <Freshness className="mt-1.5" said={reading ? '正在读台账…' : quietText(alerts)} />
      </Figures>
      <LiveAsks live={live} now={now} start={totals.start} />
      <NowTable now={rows} clock={live.heard ?? now} reading={reading} note={live.projection || reading ? undefined : '读不到台账，下面照数据包里的状态，看不到阶段'} />
      <Cards>
        {shown.map((s, i) => (
          <Reveal key={s.project.id} index={i} className="h-full">
            <ProjectCard summary={s} period={period} now={{ at, lane: lanes.find(l => l.project === s.project.id), until, reading }} brief={!whole} />
          </Reveal>
        ))}
      </Cards>
    </>
  );
}

/** The figures and the cards as they were at the end of a past day. */
export function DayOverview({ summaries, period, asOf, total, findings }: Parts<Found> & { asOf: Day; total: TotalProgress }) {
  const of = (count: (s: ProjectSummary) => number) => summaries.reduce((n, s) => n + count(s), 0);
  const versions = summaries.flatMap(s => (s.version ? [s.version] : []));
  const cells = cellsAt({
    current: { counts: sumCounts(versions.map(v => v.counts)), versions: versions.map(v => v.version.id) }, all: { counts: total.counts, versions: total.versions.map(v => v.id) },
    going: of(s => s.tasks.inProgress.length), blocked: of(s => s.tasks.blocked.length), findings,
  });
  return (
    <>
      <Figures cells={cells}><Freshness className="mt-1.5" asOf={asOf} /></Figures>
      <p data-testid="only-now" className="rounded-xl border border-dashed border-line-strong px-4 py-3 text-[13px] leading-relaxed text-ink-2">
        待你决定、现在在做的：只有现在的情况。那天还开着的决定在
        <Link to="/decisions/list?st=open" className="text-ink-1 underline decoration-line-strong underline-offset-2 max-md:inline-block max-md:py-3">决定清单</Link>。
      </p>
      <Cards>
        {summaries.map((s, i) => (
          <Reveal key={s.project.id} index={i} className="h-full"><ProjectCard summary={s} period={period} /></Reveal>
        ))}
      </Cards>
    </>
  );
}
