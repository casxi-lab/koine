// The parts of the project and version pages that follow the ledger while the page is open (koine/0.4/A01/T00 D3): the
// tasks in progress, the ring and the version track. Each takes its states by itself (states.ts). Without the ledger
// and on a past day they show the bundle's: the 下一步 slots and the blocked tasks of the version.

import { useMemo, type ReactNode } from 'react';
import { ACTIVE_PROJECTS } from '@shared/config';
import type { EntityId, Version } from '@shared/model';
import { ProgressRing } from '@/components/ProgressRing';
import { Skeleton } from '@/components/ui/skeleton';
import { noteOf } from '@/board/alerts';
import { entityHref } from '@/data';
import { PageSection } from '@/views/task/ui';
import { TimelineLink } from './events';
import { LiveRows, Unswitched } from './LiveRows';
import { versionTasks, type SlotTask, type VersionState, type VersionTasks } from './model';
import { SlotList } from './SlotList';
import { projectNow, useNow, useStates, withCounts, type CardLive, type States } from './states';
import { VersionTrack, type TrackNode } from './VersionTrack';

/** The ring of a page's header. */
export function LiveRing({ state, cancelled = 0 }: { state: VersionState; cancelled?: number }) {
  const { counts } = withCounts(state, useStates().at);
  if (!counts || counts.total + cancelled === 0) return null;
  return <ProgressRing counts={counts} cancelled={cancelled} size={72} stroke={6} className="shrink-0" />;
}

/** The track with the versions' counts as they are now. */
export function LiveTrack({ nodes }: { nodes: TrackNode[] }) {
  const { at } = useStates();
  const shown = useMemo(() => nodes.map(n => (n.version ? { ...n, version: withCounts(n.version, at) } : n)), [nodes, at]);
  return <VersionTrack nodes={shown} />;
}

/** What the live channel says of a version: its project's, with the version's own rows; the pull requests of no row stand by the version the project is at. */
export function versionNow({ atlas, live }: Pick<States, 'atlas' | 'live'>, v: Version): CardLive | undefined {
  const now = projectNow(atlas, live, v.project);
  if (!now || now === 'loading') return now;
  const current = atlas.getAs(v.project, 'project')?.currentVersion === v.id;
  return { rows: now.rows?.filter(r => r.task.startsWith(`${v.project}/${v.version}/`)) ?? null, rest: current ? now.rest : [], loose: current ? now.loose : [] };
}

/** The tasks in progress `said` tells of; of a project that is not switched the bundle's. undefined: nothing is said, or the project is frozen. */
export function begunOf(said: CardLive | undefined, v: Version, tasks: VersionTasks): EntityId[] | undefined {
  if (!said || said === 'loading') return undefined;
  if (said.rows) return said.rows.map(r => r.task);
  return ACTIVE_PROJECTS.includes(v.project) ? tasks.inProgress.map(t => t.task.id) : undefined;
}

function Box({ label, slots, children }: { label: string; slots: SlotTask[]; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-2">
      <div className="flex items-center gap-1.5 pt-1 text-[12px] font-medium text-ink-2">{label} <span className="tabular text-ink-3">{slots.length}</span></div>
      {children}
    </div>
  );
}

/** 进行中: the rows of the version; with `whole` all of its project's. */
export function GoingSection({ version: v, whole }: { version: Version; whole?: boolean }) {
  const { atlas, asOf, live, at } = useStates();
  const now = useNow();
  const tasks = useMemo(() => versionTasks(at, v, asOf), [at, v, asOf]);
  const said = whole ? projectNow(atlas, live, v.project) : versionNow({ atlas, live }, v);
  const begun = begunOf(said, v, tasks);
  if (said && said !== 'loading' && begun) {
    // One in progress has its row.
    const blocked = tasks.blocked.filter(b => !begun.includes(b.task.id));
    const note = live && noteOf(live, now);
    return (
      <PageSection
        id="slots"
        title={<>进行中 <span className="tabular text-xs font-normal text-ink-3">{begun.length}</span>{note && <span className="text-xs font-normal text-ink-2">{note}</span>}</>}
        description={whole ? '这个项目已开工、还没关闭的任务' : '这一版已开工、还没关闭的任务'}
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="min-w-0 rounded-xl border border-line bg-surface px-4 py-2" data-testid={said.rows ? 'live-rows' : 'unswitched'}>
            <LiveRows board={said}><Unswitched slots={tasks.inProgress} /></LiveRows>
          </div>
          {blocked.length > 0 && <Box label="阻塞" slots={blocked}><SlotList slots={blocked} showStatus /></Box>}
        </div>
      </PageSection>
    );
  }
  if (said === 'loading') {
    return (
      <PageSection id="slots" title="进行中">
        <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3" aria-busy="true">{[0, 1, 2].map(i => <Skeleton key={i} className="h-11" />)}</div>
      </PageSection>
    );
  }
  const status = whole || !v.statusPage ? undefined : atlas.docs.get(v.statusPage);
  const old = (
    <div className="grid min-w-0 items-start gap-3 md:grid-cols-2 [&:not(:last-child)]:mb-3">
      <Box label="活动位" slots={tasks.slots}><SlotList slots={tasks.slots} empty="没有占活动位的任务。" /></Box>
      <Box label="阻塞" slots={tasks.blocked}><SlotList slots={tasks.blocked} showStatus empty="没有阻塞的任务。" /></Box>
    </div>
  );
  return (
    <PageSection
      id="slots"
      title={asOf ? '当日进行中与阻塞' : '活动位与阻塞'}
      description={asOf ? '按状态史' : '阶段状态页「下一步」中占活动位的任务，以及记 BLOCKED 的任务'}
      actions={status ? <TimelineLink to={entityHref(status.id, { anchor: status.headings.find(h => h.text === '下一步')?.anchor })}>下一步原文</TimelineLink> : undefined}
    >
      {said ? <LiveRows board={said}>{old}</LiveRows> : old}
    </PageSection>
  );
}
