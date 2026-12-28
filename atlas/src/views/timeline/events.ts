// Feed events: the bundle's change events plus casxi-build PR merges (from PR entities), with the
// derived fields the timeline views filter and draw by (time in ms, project group, parsed states,
// a search haystack). What the live channel brings before the bundle has it (src/board/happenings.ts) gets the
// same fields and has `live`; no count takes it in. Metric definitions for the summary cards live here too.

import {
  ArrowRightLeft, CircleMinus, CirclePause, CirclePlus, CircleX, FileDiff, FilePen, Flag, GitBranchPlus, GitMerge, GitPullRequest,
  GitPullRequestClosed, Hourglass, Layers, Lightbulb, LightbulbOff, ListChecks, MessageCircleQuestionMark, MessageSquareOff, Milestone, Scale,
  ScrollText, Signature, StepForward, Tag, type LucideIcon,
} from 'lucide-react';
import { ACTIVE_PROJECTS, isFrozen, onProjectsConfigured, PROJECT, PROJECTS } from '@shared/config';
import type { ChangeEvent, Day, ProjectId, PullRequest, Result, Timeline, Work } from '@shared/model';
import type { Atlas } from '@/data';
// Relative, not '@/…': tests/site loads this module without the site's path aliases.
import type { HappeningKind, HappeningMark } from '../../board/happenings';
import { dayOfTime, parseWorkResult } from '../../data/asof';
import { EVENT_KIND_LABEL } from '../../lib/labels';
import { plainTitle } from '../../lib/format';

export type FeedKind = ChangeEvent['kind'] | 'build-pr' | HappeningKind;

/**
 * Project groups of the activity histogram and the project filter: the founded projects (shared/config.ts
 * ACTIVE_PROJECTS, in lane order) and 'other' for everything else. The tables below are rebuilt in place each time
 * the projects are configured from a bundle (onProjectsConfigured).
 */
export type ProjectGroup = ProjectId | 'other';
export const GROUPS: ProjectGroup[] = [];
/** Stack order bottom → top (grey "other" first: validated adjacent pairs, see ActivityHistogram). */
export const STACK: ProjectGroup[] = [];
/** A group's label and hint: the project's (its style's label and role); "other" names what it holds. */
export const GROUP_LABEL: Record<ProjectGroup, string> = {};
export const GROUP_HINT: Record<ProjectGroup, string> = {};
/** Mark colour of a group (CSS expression). "Other" is the de-emphasis grey. */
export const GROUP_COLOR: Record<ProjectGroup, string> = {};

onProjectsConfigured(() => {
  GROUPS.splice(0, GROUPS.length, ...ACTIVE_PROJECTS, 'other');
  STACK.splice(0, STACK.length, 'other', ...ACTIVE_PROJECTS);
  for (const t of [GROUP_LABEL, GROUP_HINT, GROUP_COLOR]) for (const k of Object.keys(t)) delete t[k];
  for (const p of ACTIVE_PROJECTS) {
    GROUP_LABEL[p] = PROJECT[p].label;
    GROUP_HINT[p] = PROJECT[p].role;
    GROUP_COLOR[p] = `var(--p-${p})`;
  }
  // The frozen predecessors, the coordination repository and the repository-only projects, by their labels.
  const predecessors = PROJECTS.filter(s => isFrozen(s.id)).map(s => s.label);
  GROUP_LABEL.other = '其他';
  GROUP_HINT.other = `${predecessors.length ? `冻结前身（${predecessors.join('、')}）、` : ''}casxi-build 与只建仓的仓库`;
  GROUP_COLOR.other = 'var(--ink-3)';
});

/** Each group at zero, in stack order: the rows of the per-day counts. */
export const zeroGroups = (): Record<ProjectGroup, number> => Object.fromEntries(STACK.map(g => [g, 0]));

export function groupOf(project?: string): ProjectGroup {
  return project && ACTIVE_PROJECTS.includes(project) ? project : 'other';
}

export interface FeedEvent extends Omit<ChangeEvent, 'kind'> {
  kind: FeedKind;
  ms: number;
  group: ProjectGroup;
  /** Parsed work/result of from/to (status kinds). */
  fromWork?: Work;
  fromResult?: Result;
  toWork?: Work;
  toResult?: Result;
  /** Lower-cased text the feed search matches. */
  hay: string;
  /** Repository of the commit (casxi-build unless a component event). */
  repo: string;
  /** Of an event of the live channel, which has no commit. */
  live?: HappeningMark;
}

export interface KindMeta {
  label: string;
  icon: LucideIcon;
  category: KindCategory;
}

export type KindCategory = 'work' | 'registers' | 'decisions' | 'records' | 'code' | 'live';
export const CATEGORY_LABEL: Record<KindCategory, string> = {
  work: '任务与里程碑',
  registers: '发现与待决事项',
  decisions: 'ADR 与计划',
  records: '历史记录',
  code: 'PR 与标签',
  live: '实时通道',
};

export const KIND_META: Record<FeedKind, KindMeta> = {
  'task-status': { label: EVENT_KIND_LABEL['task-status'], icon: ArrowRightLeft, category: 'work' },
  'milestone-status': { label: EVENT_KIND_LABEL['milestone-status'], icon: Flag, category: 'work' },
  'task-added': { label: EVENT_KIND_LABEL['task-added'], icon: CirclePlus, category: 'work' },
  'task-removed': { label: EVENT_KIND_LABEL['task-removed'], icon: CircleMinus, category: 'work' },
  'finding-added': { label: EVENT_KIND_LABEL['finding-added'], icon: Lightbulb, category: 'registers' },
  'finding-removed': { label: EVENT_KIND_LABEL['finding-removed'], icon: LightbulbOff, category: 'registers' },
  'finding-state': { label: EVENT_KIND_LABEL['finding-state'], icon: Lightbulb, category: 'registers' },
  'od-added': { label: EVENT_KIND_LABEL['od-added'], icon: MessageCircleQuestionMark, category: 'registers' },
  'od-removed': { label: EVENT_KIND_LABEL['od-removed'], icon: MessageSquareOff, category: 'registers' },
  'adr-added': { label: EVENT_KIND_LABEL['adr-added'], icon: Scale, category: 'decisions' },
  'adr-amended': { label: EVENT_KIND_LABEL['adr-amended'], icon: FilePen, category: 'decisions' },
  'plan-changed': { label: EVENT_KIND_LABEL['plan-changed'], icon: FileDiff, category: 'decisions' },
  'version-instantiated': { label: EVENT_KIND_LABEL['version-instantiated'], icon: GitBranchPlus, category: 'decisions' },
  'record-added': { label: EVENT_KIND_LABEL['record-added'], icon: ScrollText, category: 'records' },
  'build-pr': { label: 'casxi-build PR', icon: GitMerge, category: 'code' },
  'component-pr': { label: EVENT_KIND_LABEL['component-pr'], icon: GitPullRequest, category: 'code' },
  tag: { label: EVENT_KIND_LABEL.tag, icon: Tag, category: 'code' },
  'checkpoint-tagged': { label: EVENT_KIND_LABEL['checkpoint-tagged'], icon: Milestone, category: 'code' },
  'batch-open': { label: '开批', icon: Layers, category: 'live' },
  'batch-phase': { label: '换阶段', icon: StepForward, category: 'live' },
  'task-halt': { label: '停下或恢复', icon: CirclePause, category: 'live' },
  'task-wait': { label: '等待', icon: Hourglass, category: 'live' },
  'claim-reject': { label: '宣称被驳回', icon: CircleX, category: 'live' },
  'owner-command': { label: '推进命令', icon: Signature, category: 'live' },
  ci: { label: 'CI', icon: ListChecks, category: 'live' },
  'pr-ended': { label: 'PR 结束', icon: GitPullRequestClosed, category: 'live' },
};

/** Kinds in display order (filters, "group by kind"). */
export const KIND_ORDER: FeedKind[] = [
  'task-status', 'milestone-status', 'task-added', 'task-removed',
  'finding-added', 'finding-removed', 'finding-state', 'od-added', 'od-removed',
  'adr-added', 'adr-amended', 'plan-changed', 'version-instantiated',
  'record-added',
  'build-pr', 'component-pr', 'tag', 'checkpoint-tagged',
  'batch-open', 'batch-phase', 'task-halt', 'task-wait', 'claim-reject', 'owner-command', 'ci', 'pr-ended',
];

export const STATUS_KINDS = new Set<FeedKind>(['task-status', 'milestone-status', 'task-added', 'task-removed']);

/** Repository whose commit an event comes from (component PRs and tags; casxi-build otherwise). */
function repoOf(e: Pick<FeedEvent, 'kind' | 'pr' | 'entity'>): string {
  if (e.kind === 'component-pr' && e.pr) return e.pr.split('#')[0];
  if (e.kind === 'tag' && e.entity.startsWith('tag:')) return e.entity.slice(4).split('/')[0];
  return 'casxi-build';
}

/** An event with the fields the feed draws and filters by. */
export function toFeed(e: Omit<ChangeEvent, 'kind'> & Pick<FeedEvent, 'kind' | 'live'>, atlas: Atlas): FeedEvent {
  const from = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.from) : {};
  const to = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.to) : {};
  const ent = atlas.get(e.entity);
  return {
    ...e,
    ms: Date.parse(e.t),
    group: groupOf(e.project),
    fromWork: from.work, fromResult: from.result, toWork: to.work, toResult: to.result,
    hay: `${e.title} ${e.entity} ${ent?.title ?? ''} ${e.note ?? ''} ${e.pr ?? ''} ${e.project ?? ''} ${e.live?.link?.label ?? ''}`.toLowerCase(),
    repo: repoOf(e),
  };
}

/** Build the feed (oldest first, like the bundle). */
export function buildFeed(timeline: Timeline, atlas: Atlas): FeedEvent[] {
  const out: FeedEvent[] = timeline.events.map(e => toFeed(e, atlas));
  for (const pr of atlas.ofKind('pr') as PullRequest[]) {
    if (pr.repo !== 'casxi-build' || !pr.mergedAt) continue;
    out.push({
      id: `merge:${pr.id}`,
      t: pr.mergedAt,
      day: dayOfTime(pr.mergedAt),
      commit: pr.mergeCommit ?? '',
      pr: pr.id,
      project: pr.project,
      kind: 'build-pr',
      entity: pr.id,
      title: `${pr.id}：${plainTitle(pr.title)}`,
      ms: Date.parse(pr.mergedAt),
      group: groupOf(pr.project),
      hay: `${pr.id} ${pr.title} ${pr.branch ?? ''} ${pr.tasks.join(' ')} ${pr.project ?? ''}`.toLowerCase(),
      repo: 'casxi-build',
    });
  }
  out.sort((a, b) => a.ms - b.ms || a.id.localeCompare(b.id));
  return out;
}

/** The part of an event title after its "<id>：" prefix (the id is shown as a chip already). */
export function eventDetail(e: FeedEvent, entityTitle?: string): string {
  if ((STATUS_KINDS.has(e.kind) && e.kind !== 'task-removed') || e.kind === 'finding-state') return entityTitle ?? e.title;
  const i = e.title.indexOf('：');
  if (i >= 0 && i < 60) return e.title.slice(i + 1).trim() || e.title;
  return e.title;
}

// ------------------------------------------------------------------------------------------------
// Summary metrics: each is a predicate over feed events; a card filters the feed by it.

export type MetricKey =
  | 'task-started' | 'task-closed' | 'transitions'
  | 'adr-added' | 'adr-amended'
  | 'finding-added' | 'finding-removed'
  | 'od-added' | 'od-removed'
  | 'records'
  | 'pr-build' | 'pr-component'
  | 'versions' | 'tags';

export interface Metric {
  key: MetricKey;
  label: string;
  /** Longer label for the active-filter pill. */
  long: string;
  test: (e: FeedEvent) => boolean;
}

/**
 * A task's start and close are the events the extractor marks (ChangeEvent.marks): the first change
 * to IN PROGRESS or COMPLETE (BLOCKED once a start record exists), the first change to COMPLETE, and
 * rows first listed already started or closed in the same commit as a record of the task (同日补登).
 * A status change that is not the first (a reopen, a pause of a task that never started) and rows
 * listed without a record (history imports, renumberings) are not starts or closes.
 */
export const isTaskStart = (e: Pick<ChangeEvent, 'marks'>) => !!e.marks?.includes('task-started');
export const isTaskClose = (e: Pick<ChangeEvent, 'marks'>) => !!e.marks?.includes('task-closed');
const started = (e: FeedEvent) => isTaskStart(e);
const closed = (e: FeedEvent) => isTaskClose(e);

/** Tasks (ChangeEvent.subject, else entity) whose start or close mark falls after day `lo` and by
 *  day `hi` (the compare view's (A, B]). */
export function taskMarksBetween(
  events: Pick<ChangeEvent, 'marks' | 'day' | 'entity' | 'subject'>[], lo: Day, hi: Day,
): { started: Set<string>; closed: Set<string> } {
  const started = new Set<string>();
  const closed = new Set<string>();
  for (const e of events) {
    if (!e.marks?.length || e.day <= lo || e.day > hi) continue;
    const id = e.subject ?? e.entity;
    if (isTaskStart(e)) started.add(id);
    if (isTaskClose(e)) closed.add(id);
  }
  return { started, closed };
}

export type CompareChange = 'added' | 'removed' | 'started' | 'closed' | 'blocked' | 'resumed' | 'cancelled' | 'result' | 'other' | 'same';

/**
 * How a task's row changed between the end of day A and the end of day B. A row first listed in
 * between already closed (or started) counts as 关闭 (开工) when the timeline marks it so (a record
 * of the task came with it), and as 新增 otherwise (history imports, renumberings).
 */
export function compareChange(
  a: { exists: boolean; work?: Work; result?: Result }, b: { exists: boolean; work?: Work; result?: Result },
  marks?: { started: boolean; closed: boolean },
): CompareChange {
  if (!a.exists && b.exists) {
    if (marks?.closed && b.work === 'COMPLETE') return 'closed';
    if (marks?.started && b.work !== 'PLANNED') return 'started';
    return 'added';
  }
  if (a.exists && !b.exists) return 'removed';
  if (!a.exists && !b.exists) return 'same';
  if (a.work === b.work) return a.result === b.result ? 'same' : 'result';
  if (b.work === 'COMPLETE') return 'closed';
  if (b.work === 'CANCELLED') return 'cancelled';
  if (b.work === 'BLOCKED') return 'blocked';
  if (a.work === 'BLOCKED' && b.work === 'IN PROGRESS') return 'resumed';
  if (a.work === 'PLANNED' && b.work === 'IN PROGRESS') return 'started';
  return 'other';
}

export const METRICS: Record<MetricKey, Metric> = {
  'task-started': { key: 'task-started', label: '开工', long: '任务开工', test: started },
  'task-closed': { key: 'task-closed', label: '关闭', long: '任务关闭', test: closed },
  transitions: {
    key: 'transitions', label: '状态变化', long: '任务与里程碑状态变化',
    test: e => (e.kind === 'task-status' || e.kind === 'milestone-status') && !!e.from && !!e.to,
  },
  'adr-added': { key: 'adr-added', label: '新增', long: '新增 ADR', test: e => e.kind === 'adr-added' },
  'adr-amended': { key: 'adr-amended', label: '修订', long: '修订 ADR', test: e => e.kind === 'adr-amended' },
  'finding-added': { key: 'finding-added', label: '登记', long: '登记发现', test: e => e.kind === 'finding-added' },
  'finding-removed': { key: 'finding-removed', label: '移除', long: '移除发现', test: e => e.kind === 'finding-removed' },
  'od-added': { key: 'od-added', label: '新增', long: '新增待负责人决定', test: e => e.kind === 'od-added' },
  'od-removed': { key: 'od-removed', label: '结案', long: '待负责人决定结案（移出待决表）', test: e => e.kind === 'od-removed' },
  records: { key: 'records', label: '新增', long: '新增历史记录', test: e => e.kind === 'record-added' },
  'pr-build': { key: 'pr-build', label: 'casxi-build', long: '合并的 casxi-build PR', test: e => e.kind === 'build-pr' },
  'pr-component': { key: 'pr-component', label: '组件仓库', long: '合并的组件仓库 PR', test: e => e.kind === 'component-pr' },
  versions: { key: 'versions', label: '实例化', long: '版本实例化', test: e => e.kind === 'version-instantiated' },
  tags: { key: 'tags', label: '标签', long: '标签与检查点', test: e => e.kind === 'tag' || e.kind === 'checkpoint-tagged' },
};

export const isMetric = (s: string | null): s is MetricKey => !!s && s in METRICS;

/** Summary cards: a title and the metrics it holds (a card with two metrics shows both halves). */
export const CARDS: { key: string; title: string; metrics: MetricKey[]; wide?: boolean }[] = [
  { key: 'tasks', title: '任务', metrics: ['task-started', 'task-closed', 'transitions'], wide: true },
  { key: 'adrs', title: 'ADR', metrics: ['adr-added', 'adr-amended'] },
  { key: 'findings', title: '发现', metrics: ['finding-added', 'finding-removed'] },
  { key: 'ods', title: '待负责人决定', metrics: ['od-added', 'od-removed'] },
  { key: 'records', title: '历史记录', metrics: ['records'] },
  { key: 'prs', title: '合并的 PR', metrics: ['pr-build', 'pr-component'], wide: true },
  { key: 'versions', title: '版本', metrics: ['versions'] },
  { key: 'tags', title: '标签', metrics: ['tags'] },
];

/** Count of events per day per group (histogram). */
export function dailyCounts(events: FeedEvent[], days: Day[], groups: Set<ProjectGroup>): Map<Day, Record<ProjectGroup, number>> {
  const m = new Map<Day, Record<ProjectGroup, number>>();
  for (const d of days) m.set(d, zeroGroups());
  for (const e of events) {
    if (!groups.has(e.group)) continue;
    const r = m.get(e.day);
    if (r) r[e.group]++;
  }
  return m;
}

/** The events of a day's counts, every group summed. */
export const sumGroups = (r: Record<ProjectGroup, number>) => GROUPS.reduce((n, g) => n + (r[g] ?? 0), 0);

