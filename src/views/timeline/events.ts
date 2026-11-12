// Feed events: the bundle's change events plus casxi-build PR merges (from PR entities), with the
// derived fields the timeline views filter and draw by (time in ms, project group, parsed states,
// a search haystack). Metric definitions for the summary cards live here too.

import {
  ArrowRightLeft, CircleMinus, CirclePlus, FileDiff, FilePen, Flag, GitBranchPlus, GitMerge, GitPullRequest, Lightbulb,
  LightbulbOff, MessageCircleQuestionMark, MessageSquareOff, Milestone, Scale, ScrollText, Tag, type LucideIcon,
} from 'lucide-react';
import { ACTIVE_PROJECTS } from '@shared/config';
import type { ChangeEvent, Day, PullRequest, Result, Timeline, Work } from '@shared/model';
import type { Atlas } from '@/data';
import { dayOfTime, parseWorkResult } from '@/data/asof';
import { EVENT_KIND_LABEL } from '@/lib/labels';
import { plainTitle } from '@/lib/format';

export type FeedKind = ChangeEvent['kind'] | 'build-pr';

/** Project groups of the activity histogram and the project filter (4 active + everything else). */
export type ProjectGroup = 'krepi' | 'kosmo' | 'kalyx' | 'kyto' | 'other';
export const GROUPS: ProjectGroup[] = ['krepi', 'kosmo', 'kalyx', 'kyto', 'other'];
/** Stack order bottom → top (grey "other" first: validated adjacent pairs, see ActivityHistogram). */
export const STACK: ProjectGroup[] = ['other', 'krepi', 'kosmo', 'kalyx', 'kyto'];
export const GROUP_LABEL: Record<ProjectGroup, string> = {
  krepi: 'krepi', kosmo: 'kosmo', kalyx: 'kalyx', kyto: 'kyto', other: '其他',
};
export const GROUP_HINT: Record<ProjectGroup, string> = {
  krepi: '内核与系统', kosmo: '桌面环境与 GUI 框架', kalyx: 'CAS 库', kyto: '硬件',
  other: '冻结前身（casxi-system、casxi-cas、kyma）、casxi-build 与只建仓的仓库',
};
/** Mark colour of a group (CSS expression). "Other" is the de-emphasis grey. */
export const GROUP_COLOR: Record<ProjectGroup, string> = {
  krepi: 'var(--p-krepi)', kosmo: 'var(--p-kosmo)', kalyx: 'var(--p-kalyx)', kyto: 'var(--p-kyto)', other: 'var(--ink-3)',
};

export function groupOf(project?: string): ProjectGroup {
  return project && (ACTIVE_PROJECTS as string[]).includes(project) ? (project as ProjectGroup) : 'other';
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
}

export interface KindMeta {
  label: string;
  icon: LucideIcon;
  category: KindCategory;
}

export type KindCategory = 'work' | 'registers' | 'decisions' | 'records' | 'code';
export const CATEGORY_LABEL: Record<KindCategory, string> = {
  work: '任务与里程碑',
  registers: '发现与待决事项',
  decisions: 'ADR 与计划',
  records: '历史记录',
  code: 'PR 与标签',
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
};

/** Kinds in display order (filters, "group by kind"). */
export const KIND_ORDER: FeedKind[] = [
  'task-status', 'milestone-status', 'task-added', 'task-removed',
  'finding-added', 'finding-removed', 'finding-state', 'od-added', 'od-removed',
  'adr-added', 'adr-amended', 'plan-changed', 'version-instantiated',
  'record-added',
  'build-pr', 'component-pr', 'tag', 'checkpoint-tagged',
];

export const STATUS_KINDS = new Set<FeedKind>(['task-status', 'milestone-status', 'task-added', 'task-removed']);

/** Repository whose commit an event comes from (component PRs and tags; casxi-build otherwise). */
function repoOf(e: ChangeEvent): string {
  if (e.kind === 'component-pr' && e.pr) return e.pr.split('#')[0];
  if (e.kind === 'tag' && e.entity.startsWith('tag:')) return e.entity.slice(4).split('/')[0];
  return 'casxi-build';
}

/** Build the feed (oldest first, like the bundle). */
export function buildFeed(timeline: Timeline, atlas: Atlas): FeedEvent[] {
  const out: FeedEvent[] = [];
  for (const e of timeline.events) {
    const from = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.from) : {};
    const to = STATUS_KINDS.has(e.kind) ? parseWorkResult(e.to) : {};
    const ent = atlas.get(e.entity);
    out.push({
      ...e,
      ms: Date.parse(e.t),
      group: groupOf(e.project),
      fromWork: from.work, fromResult: from.result, toWork: to.work, toResult: to.result,
      hay: `${e.title} ${e.entity} ${ent?.title ?? ''} ${e.note ?? ''} ${e.pr ?? ''} ${e.project ?? ''}`.toLowerCase(),
      repo: repoOf(e),
    });
  }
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

const started = (e: FeedEvent) =>
  e.kind === 'task-status' && e.fromWork === 'PLANNED' && (e.toWork === 'IN PROGRESS' || e.toWork === 'COMPLETE' || e.toWork === 'BLOCKED');
const closed = (e: FeedEvent) => e.kind === 'task-status' && e.toWork === 'COMPLETE' && e.fromWork !== 'COMPLETE';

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
  for (const d of days) m.set(d, { krepi: 0, kosmo: 0, kalyx: 0, kyto: 0, other: 0 });
  for (const e of events) {
    if (!groups.has(e.group)) continue;
    const r = m.get(e.day);
    if (r) r[e.group]++;
  }
  return m;
}

export const sumGroups = (r: Record<ProjectGroup, number>) => r.krepi + r.kosmo + r.kalyx + r.kyto + r.other;

