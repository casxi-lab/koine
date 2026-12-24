// Derived state of the overview, project and version pages. Pure functions over the atlas, the
// timeline and the global "as of" point: nothing here is hand-written, every value comes from the
// bundle. With `asOf` set, work states come from status histories, version counts from the
// burn-up series and register states from state histories (src/data/asof.ts); the 下一步 slots
// are only known for the latest state, so at a past day the in-progress tasks stand in for them.

import { ACTIVE_PROJECTS } from '@shared/config';
import type {
  Budget, ChangeEvent, Checkpoint, Day, Doc, EntityId, Finding, Md, OwnerDecision, Phase, Project, ProjectId,
  PullRequest, Stage, StatusCounts, Task, Timeline, Version, Work,
} from '@shared/model';
import type { Atlas } from '@/data';
import { countsAt, countsOfTasksAt, dayOfTime, historyPhaseAt, phaseAt, stateAt, statusAt } from '@/data/asof';
import { versionFromTasks } from './versionAt';
import { projectFirstDay } from '@/views/roadmap/stateView';
import { dayOf, relativeAt } from '@/lib/format';
import {
  buildFeed, GROUP_COLOR, GROUP_LABEL, isTaskClose, isTaskStart, METRICS, STACK, zeroGroups, type FeedEvent, type MetricKey, type ProjectGroup,
} from '@/views/timeline/events';

// ------------------------------------------------------------------------------------------------
// Days

export const today = (): Day => dayOf(new Date());

export function addDays(day: Day, n: number): Day {
  return new Date(Date.parse(`${day}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

export function dayRange(from: Day, to: Day): Day[] {
  const out: Day[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** "11-12" */
export const shortDay = (d: Day) => d.slice(5);

const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
export const weekday = (d: Day) => WEEKDAY[new Date(`${d}T12:00:00Z`).getUTCDay()];

/**
 * The day the overview counts back from: the as-of day when one is selected, else today or the
 * last event day, whichever is later (the same reference the timeline page uses).
 */
export function referenceDay(timeline: Timeline, asOf?: Day): Day {
  const last = timeline.events.length ? timeline.events[timeline.events.length - 1].day : undefined;
  const now = today();
  const max = last && last > now ? last : now;
  return asOf && asOf < max ? asOf : max;
}

/**
 * Relative phrase of a timestamp ("刚刚", "3 小时前", "昨天", date) measured from now; with an
 * as-of day, by calendar days from that day (relativeAt in src/lib/format.ts).
 */
export function relativeTime(t: string | undefined, asOf?: Day, now = Date.now()): string {
  return relativeAt(t, asOf, now);
}

// ------------------------------------------------------------------------------------------------
// Tasks in slots

export interface SlotTask {
  task: Task;
  /** Work state at the point. */
  work: Work;
  /** Position in 下一步 (1-based). */
  ordinal?: number;
  /** 下一步 text without the leading "`id`（tags）：" and the trailing budget clause. */
  text?: Md;
  /** 下一步 tags worth showing (not "活动", not the queue position, no IDs). */
  tags: string[];
  budget?: Budget;
  used?: number;
}

/** The 下一步 item text without its id/tags prefix and budget clause (they are shown separately). */
export function slotText(label?: Md): Md | undefined {
  if (!label) return undefined;
  let s = label.replace(/^\s*`[^`]+`\s*（[^）]*）\s*[：:]\s*/, '');
  s = s.replace(/[；;]\s*预算[^；;]*$/, '');
  s = s.replace(/[。.]\s*$/, '').trim();
  return s || undefined;
}

export function slotTags(tags: string[] | undefined): string[] {
  return (tags ?? []).filter(t => t !== '活动' && !/^第 ?\d+ ?位$/.test(t) && !t.includes('`') && t.length <= 16);
}

export function toSlot(t: Task, work: Work): SlotTask {
  return {
    task: t,
    work,
    ordinal: t.next?.ordinal,
    text: slotText(t.activeLabel) ?? (work === 'BLOCKED' ? t.note : undefined),
    tags: slotTags(t.next?.tags),
    budget: t.next?.budget ?? (t.budget?.raw ? t.budget : undefined),
    used: t.next?.used,
  };
}

// ------------------------------------------------------------------------------------------------
// Indexes built once per atlas

export interface Indexes {
  tasksByVersion: Map<EntityId, Task[]>;
  projects: Project[];
}

const indexCache = new WeakMap<Atlas, Indexes>();

export function indexes(atlas: Atlas): Indexes {
  let ix = indexCache.get(atlas);
  if (ix) return ix;
  const tasksByVersion = new Map<EntityId, Task[]>();
  for (const t of atlas.ofKind('task')) {
    const a = tasksByVersion.get(t.version);
    if (a) a.push(t);
    else tasksByVersion.set(t.version, [t]);
  }
  ix = { tasksByVersion, projects: atlas.ofKind('project') };
  indexCache.set(atlas, ix);
  return ix;
}

// ------------------------------------------------------------------------------------------------
// Versions at a point

export interface VersionState {
  version: Version;
  /** Task counts (cancelled rows left out). */
  counts?: StatusCounts;
  phase: Phase;
  /** Rows marked CANCELLED at the point (shown beside the counts, e.g. frozen cas 0.5). */
  cancelled: number;
}

/**
 * Counts and phase of a version at the point. Counts come from the burn-up series, or, for versions
 * without one, from their tasks' status histories (versionAt.ts). The phase of a frozen or archived
 * version comes from Version.phaseHistory (cas 0.5 on 2026-11-04: 进行中, 81/94; kyma 0.1 before
 * 2026-11-08: future, it had no rows yet); without a history, from its project's freeze day and its
 * tasks. Live versions take the phase of their counts.
 */
export function versionState(v: Version, asOf: Day | undefined, burnup: Timeline['burnup'] | undefined, atlas?: Atlas): VersionState {
  const tasks = atlas ? (indexes(atlas).tasksByVersion.get(v.id) ?? []) : [];
  const project = atlas?.getAs(v.project, 'project');
  const fromTasks = versionFromTasks(v, project, tasks, asOf);
  const series = !!burnup?.[v.id]?.length;
  if (!asOf) return { version: v, counts: v.counts, phase: v.phase, cancelled: v.cancelled ?? fromTasks.cancelled };
  const hist = historyPhaseAt(v, asOf);
  const counts = series ? countsAt(v, asOf, burnup) : atlas && tasks.length ? fromTasks.counts : countsAt(v, asOf, burnup);
  const phase = hist ?? (v.phase === 'frozen' || (!series && atlas && tasks.length) ? fromTasks.phase : phaseAt(v, asOf, burnup));
  return { version: v, counts: phase === 'future' ? undefined : counts, phase, cancelled: fromTasks.cancelled };
}

/** A frozen version's cancelled rows are part of its outcome (cas 0.5: 81 complete, 60 cancelled of 141); a live version's left its scope and are only noted. */
export const cancelledIn = (s: Pick<VersionState, 'phase' | 'cancelled'>): number => (s.phase === 'frozen' ? s.cancelled : 0);

/** What stands beside the number of tasks in progress: how many are blocked, of those (`begun`) and besides. */
export function blockedNote(blocked: readonly EntityId[], begun: readonly EntityId[]): string {
  const among = blocked.filter(id => begun.includes(id)).length;
  const besides = blocked.length - among;
  return [among > 0 && `其中阻塞 ${among}`, besides > 0 && `另有阻塞 ${besides}`].filter(Boolean).join('，') || '没有阻塞';
}

type Burnup = Timeline['burnup'][string];
const COUNTED = ['total', 'complete', 'inProgress', 'blocked'] as const;

/** The burn-up, which ends with the bundle, taken to `day`, today, with the counts `now` where they are not the bundle's `then` any more: a page has one number of completed tasks. */
export function burnupNow(points: Burnup, then: StatusCounts | undefined, now: StatusCounts | undefined, day: Day): Burnup {
  if (!then || !now || points.length === 0 || COUNTED.every(k => now[k] === then[k])) return points;
  const { total, complete, inProgress, blocked } = now;
  return [...points.filter(p => p.day < day), { day, total, complete, inProgress, blocked }];
}

/** Work state of a task at the point; undefined when the row did not exist then. */
export function workAt(t: Task, asOf: Day | undefined): Work | undefined {
  if (!asOf) return t.work;
  const s = statusAt(t, asOf);
  return s?.exists ? s.work : undefined;
}

export interface VersionTasks {
  /** Tasks in a 下一步 slot (latest state), or in progress at a past point. */
  slots: SlotTask[];
  blocked: SlotTask[];
  inProgress: SlotTask[];
}

export function versionTasks(atlas: Atlas, v: Version | undefined, asOf: Day | undefined): VersionTasks {
  if (!v) return { slots: [], blocked: [], inProgress: [] };
  const tasks = indexes(atlas).tasksByVersion.get(v.id) ?? [];
  const slots: SlotTask[] = [];
  const blocked: SlotTask[] = [];
  const inProgress: SlotTask[] = [];
  for (const t of tasks) {
    const w = workAt(t, asOf);
    if (!w) continue;
    if (w === 'BLOCKED') blocked.push(toSlot(t, w));
    if (w === 'IN PROGRESS') inProgress.push(toSlot(t, w));
    if (!asOf ? t.active && w !== 'BLOCKED' : w === 'IN PROGRESS') slots.push(toSlot(t, w));
  }
  const byOrder = (a: SlotTask, b: SlotTask) =>
    (a.ordinal ?? 99) - (b.ordinal ?? 99) || (a.task.queue ?? 999) - (b.task.queue ?? 999) || a.task.id.localeCompare(b.task.id);
  slots.sort(byOrder);
  blocked.sort(byOrder);
  inProgress.sort(byOrder);
  return { slots, blocked, inProgress };
}

export interface CheckpointState {
  checkpoint: Checkpoint;
  counts?: StatusCounts;
  /** Tagged at or before the point. */
  tagged: boolean;
}

export function checkpointStates(atlas: Atlas, v: Version | undefined, asOf: Day | undefined): CheckpointState[] {
  if (!v) return [];
  return v.checkpoints
    .map(id => atlas.getAs(id, 'checkpoint'))
    .filter((c): c is Checkpoint => !!c)
    .sort((a, b) => a.order - b.order)
    .map(c => {
      const tasks = c.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
      return {
        checkpoint: c,
        counts: asOf ? countsOfTasksAt(tasks, asOf) : c.counts,
        tagged: !!c.tagged && (!asOf || (!!c.tagged.day && c.tagged.day <= asOf)),
      };
    });
}

// ------------------------------------------------------------------------------------------------
// Project summaries (overview cards)

export interface ProjectSummary {
  project: Project;
  version?: VersionState;
  tasks: VersionTasks;
  checkpoints: CheckpointState[];
  next?: CheckpointState;
  plan?: Doc;
  status?: Doc;
  /** The newest feed event of the project at or before the window's end. */
  lastEvent?: FeedEvent;
  /** Feed events of the project in the 7-day window (the timeline's count for ?proj=<project>). */
  recent: number;
}

export function projectSummary(
  atlas: Atlas, p: Project, asOf: Day | undefined, timeline: Timeline, window: { from: Day; to: Day; test?: (e: FeedEvent) => boolean },
): ProjectSummary {
  const v = atlas.getAs(p.currentVersion, 'version');
  const checkpoints = checkpointStates(atlas, v, asOf);
  const feed = feedOf(timeline, atlas);
  let lastEvent: FeedEvent | undefined;
  let recent = 0;
  for (let i = feed.length - 1; i >= 0; i--) {
    const e = feed[i];
    if (e.project !== p.id) continue;
    if (e.day > window.to) continue;
    if (!lastEvent) lastEvent = e;
    if (e.day < window.from) break;
    if (!window.test || window.test(e)) recent++;
  }
  return {
    project: p,
    version: v ? versionState(v, asOf, timeline.burnup, atlas) : undefined,
    tasks: versionTasks(atlas, v, asOf),
    checkpoints,
    next: checkpoints.find(c => !c.tagged),
    plan: v?.plan ? atlas.docs.get(v.plan) : undefined,
    status: v?.statusPage ? atlas.docs.get(v.statusPage) : undefined,
    lastEvent,
    recent,
  };
}

/** The summary with its states read from `at`, the same atlas with the ledger's laid over it (src/board/live-atlas.ts); its changes stay the timeline's. */
export function withStates(s: ProjectSummary, at: Atlas): ProjectSummary {
  const v = at.getAs(s.version?.version.id, 'version');
  if (!v) return s;
  const checkpoints = checkpointStates(at, v, undefined);
  return { ...s, version: versionState(v, undefined, undefined, at), tasks: versionTasks(at, v, undefined), checkpoints, next: checkpoints.find(c => !c.tagged) };
}

export function activeProjects(atlas: Atlas): Project[] {
  return ACTIVE_PROJECTS.map(id => atlas.getAs(id, 'project')).filter((p): p is Project => !!p);
}

/** Sum of task counts; missing counts (versions without tasks at the point) add nothing. */
export const sumCounts = (cs: (StatusCounts | undefined)[]): StatusCounts =>
  cs.reduce<StatusCounts>(
    (a, c) => (c ? {
      total: a.total + c.total, complete: a.complete + c.complete, inProgress: a.inProgress + c.inProgress,
      blocked: a.blocked + c.blocked, planned: a.planned + c.planned,
    } : a),
    { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 },
  );

export interface TotalProgress {
  /** Task counts of the counted versions, summed (cancelled rows left out). */
  counts: StatusCounts;
  /** The counted versions: those with at least one task that is not cancelled at the point. */
  versions: Version[];
  /** The projects of the counted versions. */
  projects: Project[];
}

/**
 * Tasks of every version of the active projects at the point (the overview's 总计完成): closed,
 * current and later versions alike; frozen, archived and repo-only projects are not active. Each
 * version is counted by versionState, as the current versions are for 当前版本完成, so with an
 * as-of day the counts come from the same burn-up series and status histories.
 */
export function totalProgress(atlas: Atlas, asOf: Day | undefined, burnup: Timeline['burnup'] | undefined): TotalProgress {
  const counted: StatusCounts[] = [];
  const versions: Version[] = [];
  const projects: Project[] = [];
  for (const p of activeProjects(atlas)) {
    const before = versions.length;
    for (const id of p.versions) {
      const v = atlas.getAs(id, 'version');
      const c = v ? versionState(v, asOf, burnup, atlas).counts : undefined;
      if (!v || !c?.total) continue;
      counted.push(c);
      versions.push(v);
    }
    if (versions.length > before) projects.push(p);
  }
  return { counts: sumCounts(counted), versions, projects };
}

/** Frozen and archived predecessors, and repositories without plans. */
export function inactiveProjects(atlas: Atlas): { frozen: Project[]; repoOnly: Project[] } {
  const all = indexes(atlas).projects;
  return {
    frozen: all.filter(p => p.state === 'frozen' || p.state === 'archived'),
    repoOnly: all.filter(p => p.state === 'repo-only'),
  };
}

/**
 * A frozen or archived project at a point: frozen from its freeze day on; before that, the phase of
 * its version then (`exists` false when none of its task rows existed yet, e.g. kyma before
 * 2026-11-08). Projects without versions (casxi-system) only say they were not frozen yet.
 */
export interface PredecessorAt {
  exists: boolean;
  frozen: boolean;
  phase?: Phase;
}

export function predecessorAt(atlas: Atlas, p: Project, asOf: Day | undefined, burnup: Timeline['burnup'] | undefined): PredecessorAt {
  if (!asOf || !p.frozenAt || p.frozenAt.day <= asOf) return { exists: true, frozen: true };
  const states = p.versions
    .map(id => atlas.getAs(id, 'version'))
    .filter((v): v is Version => !!v)
    .map(v => versionState(v, asOf, burnup, atlas));
  const live = states.find(s => s.phase !== 'future');
  if (states.length && !live) return { exists: false, frozen: false };
  // A predecessor without versions (casxi-system) exists from the first day any source names it.
  if (!states.length) {
    const first = projectFirstDay(atlas, p.id);
    if (first && asOf < first) return { exists: false, frozen: false };
  }
  return { exists: true, frozen: false, phase: live?.phase };
}

export function predecessorsOf(atlas: Atlas, project: ProjectId): Project[] {
  return indexes(atlas).projects.filter(p => p.successor === project);
}

// ------------------------------------------------------------------------------------------------
// The 7-day window
//
// Built on the timeline page's feed (bundle events plus casxi-build PR merges) and its metric
// predicates, so every count here equals the count the timeline shows for the same 7-day period.

export type Group = ProjectGroup;
export { GROUP_COLOR, GROUP_LABEL, STACK };
export const groupOf = (p?: string): Group => (p && ACTIVE_PROJECTS.includes(p) ? p : 'other');

const feedCache = new WeakMap<Timeline, { atlas: Atlas; feed: FeedEvent[] }>();

/** The timeline feed of a loaded timeline (cached per timeline and atlas). */
export function feedOf(timeline: Timeline, atlas: Atlas): FeedEvent[] {
  const c = feedCache.get(timeline);
  if (c && c.atlas === atlas) return c.feed;
  const feed = buildFeed(timeline, atlas);
  feedCache.set(timeline, { atlas, feed });
  return feed;
}

export interface DayActivity {
  day: Day;
  counts: Record<Group, number>;
  total: number;
}

export interface WindowMetric {
  key: MetricKey;
  label: string;
  value: number;
}

export interface RecentWindow {
  from: Day;
  to: Day;
  days: DayActivity[];
  events: FeedEvent[];          // newest first
  metrics: WindowMetric[];
  highlights: FeedEvent[];      // newest first
  prs: PullRequest[];           // merged in the window, newest first
  byProject: Record<Group, number>;
}

/** How much an event says about the week (0 = never a highlight). */
export function eventWeight(e: FeedEvent): number {
  switch (e.kind) {
    case 'checkpoint-tagged': return 10;
    case 'version-instantiated': return 9;
    case 'tag': return 8;
    case 'milestone-status': return e.toWork === 'COMPLETE' ? 8 : e.toWork === 'BLOCKED' ? 5 : 0;
    // Starts and closes as the timeline counts them (ChangeEvent.marks), rows listed already
    // started or closed together with a record of the task included.
    case 'task-status':
    case 'task-added': {
      if (isTaskClose(e)) return 7;
      if (e.kind === 'task-status' && e.toWork === 'BLOCKED') return 5;
      if (isTaskStart(e)) return 4;
      return 0;
    }
    case 'adr-added': return 6;
    case 'od-added': return 5;
    case 'od-removed': return 5;
    default: return 0;
  }
}

/** Overview metrics, in display order (labels as on the timeline's summary cards). */
const WINDOW_METRICS: { key: MetricKey; label: string }[] = [
  { key: 'task-started', label: '任务开工' },
  { key: 'task-closed', label: '任务关闭' },
  { key: 'adr-added', label: '新增 ADR' },
  { key: 'finding-added', label: '登记发现' },
  { key: 'od-removed', label: '待决结案' },
  { key: 'records', label: '历史记录' },
  { key: 'pr-build', label: 'casxi-build PR' },
  { key: 'pr-component', label: '组件 PR' },
];

export function recentWindow(atlas: Atlas, timeline: Timeline, to: Day, days = 7): RecentWindow {
  return periodWindow(atlas, timeline, addDays(to, -(days - 1)), to);
}

/**
 * The window of a period (the 变化 sections' period, src/views/overview/period.ts): the days from
 * `from` to `to`, and the feed events in it (`test` narrows a casxi-build PR range to its merge times).
 */
export function periodWindow(atlas: Atlas, timeline: Timeline, from: Day, to: Day, test?: (e: FeedEvent) => boolean): RecentWindow {
  const feed = feedOf(timeline, atlas);
  const events: FeedEvent[] = [];
  for (let i = feed.length - 1; i >= 0; i--) {
    const e = feed[i];
    if (e.day > to) continue;
    if (e.day < from) break;
    if (!test || test(e)) events.push(e);
  }
  const zero = zeroGroups;
  const byDay = new Map<Day, DayActivity>(dayRange(from, to).map(d => [d, { day: d, counts: zero(), total: 0 }]));
  const byProject = zero();
  for (const e of events) {
    const a = byDay.get(e.day);
    if (!a) continue;
    a.counts[e.group]++;
    a.total++;
    byProject[e.group]++;
  }

  const metrics: WindowMetric[] = WINDOW_METRICS.map(m => ({
    key: m.key, label: m.label, value: events.reduce((n, e) => n + (METRICS[m.key].test(e) ? 1 : 0), 0),
  }));
  const prs = events
    .filter(e => e.kind === 'build-pr' || e.kind === 'component-pr')
    .map(e => (e.pr ? atlas.getAs(e.pr, 'pr') : undefined))
    .filter((p): p is PullRequest => !!p);

  // Highlights: the weightiest events, one per entity and kind, a tag only when no checkpoint names it.
  const taggedShas = new Set(events.filter(e => e.kind === 'checkpoint-tagged').map(e => e.to));
  const seen = new Set<string>();
  const ranked = events
    .map((e, i) => ({ e, w: eventWeight(e), i }))
    .filter(x => x.w > 0 && !(x.e.kind === 'tag' && x.e.to && taggedShas.has(x.e.to)))
    .sort((a, b) => b.w - a.w || a.i - b.i);
  // At most 3 per kind (and per task/milestone transition target), so one busy kind (e.g. a day of
  // instantiations) does not crowd out closes and blocks.
  const perKind = new Map<string, number>();
  const highlights: { e: FeedEvent; i: number }[] = [];
  for (const x of ranked) {
    const key = `${x.e.entity}:${x.e.kind}`;
    const kindKey = `${x.e.kind}:${x.e.toWork ?? ''}`;
    if (seen.has(key) || (perKind.get(kindKey) ?? 0) >= 3) continue;
    seen.add(key);
    perKind.set(kindKey, (perKind.get(kindKey) ?? 0) + 1);
    highlights.push(x);
    if (highlights.length >= 10) break;
  }
  highlights.sort((a, b) => a.i - b.i);

  return { from, to, days: [...byDay.values()], events, metrics, highlights: highlights.map(x => x.e), prs, byProject };
}

// ------------------------------------------------------------------------------------------------
// Registers at a point

const OPEN_FINDING = new Set(['open', 'awaiting-owner']);

export function openOwnerDecisions(atlas: Atlas, asOf: Day | undefined): OwnerDecision[] {
  const all = atlas.ofKind('owner-decision');
  const open = asOf ? all.filter(o => stateAt(o, asOf) === 'open') : all.filter(o => o.state === 'open' && o.present);
  return open.sort((a, b) => projectOrder(a.project) - projectOrder(b.project) || a.number.localeCompare(b.number, 'en', { numeric: true }));
}

export function openFindings(atlas: Atlas, asOf: Day | undefined): Finding[] {
  const all = atlas.ofKind('finding');
  return asOf
    ? all.filter(f => OPEN_FINDING.has(stateAt(f, asOf) ?? ''))
    : all.filter(f => f.present && OPEN_FINDING.has(f.state));
}

export function findingState(f: Finding, asOf: Day | undefined): string | undefined {
  return asOf ? stateAt(f, asOf) : f.state;
}

export function projectOrder(p?: string): number {
  const i = ACTIVE_PROJECTS.indexOf(p ?? '');
  return i < 0 ? 9 : i;
}

export function mergedPrs(atlas: Atlas, asOf: Day | undefined, limit = 8, project?: ProjectId): PullRequest[] {
  return (atlas.ofKind('pr') as PullRequest[])
    .filter(p => p.mergedAt && (!asOf || dayOfTime(p.mergedAt) <= asOf) && (!project || p.project === project))
    .sort((a, b) => Date.parse(b.mergedAt!) - Date.parse(a.mergedAt!))
    .slice(0, limit);
}

export function stagesAt(atlas: Atlas, asOf: Day | undefined): { stage: Stage; work: Work; result?: string }[] {
  return atlas
    .ofKind('stage')
    .slice()
    .sort((a, b) => a.key.localeCompare(b.key))
    .map(s => {
      if (!asOf) return { stage: s, work: s.work, result: s.result };
      const st = statusAt(s, asOf);
      return { stage: s, work: st?.work ?? 'PLANNED', result: st?.result };
    });
}

/** Events of a project (or touching a version's entities), newest first. */
export function projectEvents(timeline: Timeline, project: ProjectId, asOf: Day | undefined, limit = 40): ChangeEvent[] {
  const out: ChangeEvent[] = [];
  for (let i = timeline.events.length - 1; i >= 0 && out.length < limit; i--) {
    const e = timeline.events[i];
    if (e.project !== project) continue;
    if (asOf && e.day > asOf) continue;
    out.push(e);
  }
  return out;
}

/** Events about a version: its own events and those of its milestones, tasks and checkpoints. */
export function versionEvents(timeline: Timeline, v: Version, asOf: Day | undefined, limit = 30): ChangeEvent[] {
  const prefix = `${v.project}/${v.version}/`;
  const cps = new Set(v.checkpoints);
  const out: ChangeEvent[] = [];
  for (let i = timeline.events.length - 1; i >= 0 && out.length < limit; i--) {
    const e = timeline.events[i];
    if (asOf && e.day > asOf) continue;
    if (e.entity === v.id || e.entity.startsWith(prefix) || cps.has(e.entity) || (v.tag && e.entity === v.tag)) out.push(e);
  }
  return out;
}
