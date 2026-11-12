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
import { countsAt, countsOfTasksAt, dayOfTime, parseWorkResult, phaseAt, stateAt, statusAt } from '@/data/asof';
import { dayOf } from '@/lib/format';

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

/** Relative phrase of a timestamp ("刚刚", "3 小时前", "昨天", date). */
export function relativeTime(t: string | undefined, now = Date.now()): string {
  if (!t) return '—';
  const ms = now - Date.parse(t);
  if (Number.isNaN(ms)) return t;
  const min = Math.round(ms / 60000);
  if (min < 1) return '刚刚';
  if (min < 60) return `${min} 分钟前`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.round(h / 24);
  if (d === 1) return '昨天';
  if (d < 14) return `${d} 天前`;
  return dayOfTime(t);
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
  counts?: StatusCounts;
  phase: Phase;
}

export function versionState(v: Version, asOf: Day | undefined, burnup: Timeline['burnup'] | undefined): VersionState {
  if (!asOf) return { version: v, counts: v.counts, phase: v.phase };
  return { version: v, counts: countsAt(v, asOf, burnup), phase: phaseAt(v, asOf, burnup) };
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
  lastEvent?: ChangeEvent;
  /** Change events of the project in the 7-day window. */
  recent: number;
}

export function projectSummary(
  atlas: Atlas, p: Project, asOf: Day | undefined, timeline: Timeline, window: { from: Day; to: Day },
): ProjectSummary {
  const v = atlas.getAs(p.currentVersion, 'version');
  const checkpoints = checkpointStates(atlas, v, asOf);
  let lastEvent: ChangeEvent | undefined;
  let recent = 0;
  for (let i = timeline.events.length - 1; i >= 0; i--) {
    const e = timeline.events[i];
    if (e.project !== p.id) continue;
    if (e.day > window.to) continue;
    if (!lastEvent) lastEvent = e;
    if (e.day < window.from) break;
    recent++;
  }
  return {
    project: p,
    version: v ? versionState(v, asOf, timeline.burnup) : undefined,
    tasks: versionTasks(atlas, v, asOf),
    checkpoints,
    next: checkpoints.find(c => !c.tagged),
    plan: v?.plan ? atlas.docs.get(v.plan) : undefined,
    status: v?.statusPage ? atlas.docs.get(v.statusPage) : undefined,
    lastEvent,
    recent,
  };
}

export function activeProjects(atlas: Atlas): Project[] {
  return ACTIVE_PROJECTS.map(id => atlas.getAs(id, 'project')).filter((p): p is Project => !!p);
}

/** Frozen and archived predecessors, and repositories without plans. */
export function inactiveProjects(atlas: Atlas): { frozen: Project[]; repoOnly: Project[] } {
  const all = indexes(atlas).projects;
  return {
    frozen: all.filter(p => p.state === 'frozen' || p.state === 'archived'),
    repoOnly: all.filter(p => p.state === 'repo-only'),
  };
}

export function predecessorsOf(atlas: Atlas, project: ProjectId): Project[] {
  return indexes(atlas).projects.filter(p => p.successor === project);
}

// ------------------------------------------------------------------------------------------------
// The 7-day window

export type Group = 'krepi' | 'kosmo' | 'kalyx' | 'kyto' | 'other';
/** Stack order bottom → top (de-emphasis grey first), the same as the timeline histogram. */
export const STACK: Group[] = ['other', 'krepi', 'kosmo', 'kalyx', 'kyto'];
export const GROUP_LABEL: Record<Group, string> = { krepi: 'krepi', kosmo: 'kosmo', kalyx: 'kalyx', kyto: 'kyto', other: '其他' };
export const GROUP_COLOR: Record<Group, string> = {
  krepi: 'var(--p-krepi)', kosmo: 'var(--p-kosmo)', kalyx: 'var(--p-kalyx)', kyto: 'var(--p-kyto)', other: 'var(--ink-3)',
};
export const groupOf = (p?: string): Group =>
  p && (ACTIVE_PROJECTS as string[]).includes(p) ? (p as Group) : 'other';

export interface DayActivity {
  day: Day;
  counts: Record<Group, number>;
  total: number;
}

export interface WindowMetric {
  key: string;
  label: string;
  value: number;
  /** Timeline link with the matching kinds filter. */
  kinds?: string;
}

export interface RecentWindow {
  from: Day;
  to: Day;
  days: DayActivity[];
  events: ChangeEvent[];        // newest first
  metrics: WindowMetric[];
  highlights: ChangeEvent[];    // newest first
  prs: PullRequest[];           // merged in the window, newest first
}

const toWork = (e: ChangeEvent) => parseWorkResult(e.to).work;
const fromWork = (e: ChangeEvent) => parseWorkResult(e.from).work;

/** How much an event says about the week (0 = never a highlight). */
export function eventWeight(e: ChangeEvent): number {
  switch (e.kind) {
    case 'checkpoint-tagged': return 10;
    case 'version-instantiated': return 9;
    case 'tag': return 8;
    case 'milestone-status': return toWork(e) === 'COMPLETE' ? 8 : toWork(e) === 'BLOCKED' ? 5 : 0;
    case 'task-status': {
      const w = toWork(e);
      if (w === 'COMPLETE') return 7;
      if (w === 'BLOCKED') return 5;
      if (w === 'IN PROGRESS' && fromWork(e) === 'PLANNED') return 4;
      return 0;
    }
    case 'adr-added': return 6;
    case 'od-added': return 5;
    case 'od-removed': return 5;
    default: return 0;
  }
}

export function recentWindow(atlas: Atlas, timeline: Timeline, to: Day, days = 7): RecentWindow {
  const from = addDays(to, -(days - 1));
  const events: ChangeEvent[] = [];
  for (let i = timeline.events.length - 1; i >= 0; i--) {
    const e = timeline.events[i];
    if (e.day > to) continue;
    if (e.day < from) break;
    events.push(e);
  }
  const zero = (): Record<Group, number> => ({ other: 0, krepi: 0, kosmo: 0, kalyx: 0, kyto: 0 });
  const byDay = new Map<Day, DayActivity>(dayRange(from, to).map(d => [d, { day: d, counts: zero(), total: 0 }]));
  for (const e of events) {
    const a = byDay.get(e.day);
    if (!a) continue;
    a.counts[groupOf(e.project)]++;
    a.total++;
  }

  const uniq = (pred: (e: ChangeEvent) => boolean) => new Set(events.filter(pred).map(e => e.entity)).size;
  const prs = (atlas.ofKind('pr') as PullRequest[])
    .filter(p => p.mergedAt && dayOfTime(p.mergedAt) >= from && dayOfTime(p.mergedAt) <= to)
    .sort((a, b) => Date.parse(b.mergedAt!) - Date.parse(a.mergedAt!));
  const metrics: WindowMetric[] = [
    { key: 'closed', label: '任务关闭', value: uniq(e => e.kind === 'task-status' && toWork(e) === 'COMPLETE'), kinds: 'task-status' },
    { key: 'started', label: '任务开工', value: uniq(e => e.kind === 'task-status' && toWork(e) === 'IN PROGRESS' && fromWork(e) === 'PLANNED'), kinds: 'task-status' },
    { key: 'adrs', label: '新增 ADR', value: uniq(e => e.kind === 'adr-added'), kinds: 'adr-added' },
    { key: 'findings', label: '登记发现', value: uniq(e => e.kind === 'finding-added'), kinds: 'finding-added' },
    { key: 'records', label: '历史记录', value: uniq(e => e.kind === 'record-added'), kinds: 'record-added' },
    { key: 'prs', label: '合并 PR', value: prs.length },
  ];

  // Highlights: the weightiest events, one per entity, a tag only when no checkpoint names it.
  const taggedShas = new Set(events.filter(e => e.kind === 'checkpoint-tagged').map(e => e.to));
  const seen = new Set<string>();
  const ranked = events
    .map((e, i) => ({ e, w: eventWeight(e), i }))
    .filter(x => x.w > 0 && !(x.e.kind === 'tag' && x.e.to && taggedShas.has(x.e.to)))
    .sort((a, b) => b.w - a.w || a.i - b.i);
  const highlights: { e: ChangeEvent; i: number }[] = [];
  for (const x of ranked) {
    const key = `${x.e.entity}:${x.e.kind}`;
    if (seen.has(key)) continue;
    seen.add(key);
    highlights.push(x);
    if (highlights.length >= 10) break;
  }
  highlights.sort((a, b) => a.i - b.i);

  return { from, to, days: [...byDay.values()], events, metrics, highlights: highlights.map(x => x.e), prs };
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
  const i = (ACTIVE_PROJECTS as string[]).indexOf(p ?? '');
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
