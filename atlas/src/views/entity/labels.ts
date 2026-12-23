// Display vocabulary of the entity pages (ADR relations, decision tags, record confidence).
// Presentation only: every value shown comes from the bundle.

import {
  BookOpen, Compass, PencilRuler, ThumbsUp, UserRoundCheck, Workflow, type LucideIcon,
} from 'lucide-react';
import type { AdrRelationType, HistoryRecord, ProposalInfo, RecordField } from '@shared/model';

/** How strongly a relation changes its target: drives the line style in the relation graph. */
export type RelationWeight = 'changes' | 'adds' | 'context';

export const RELATION: Record<AdrRelationType, { label: string; inLabel: string; weight: RelationWeight; order: number }> = {
  supersedes: { label: '取代', inLabel: '被取代', weight: 'changes', order: 0 },
  'partially-supersedes': { label: '部分取代', inLabel: '被部分取代', weight: 'changes', order: 1 },
  revises: { label: '修订', inLabel: '被修订', weight: 'changes', order: 2 },
  reinterprets: { label: '改读', inLabel: '被改读', weight: 'changes', order: 3 },
  supplements: { label: '补充', inLabel: '被补充', weight: 'adds', order: 4 },
  refines: { label: '细化', inLabel: '被细化', weight: 'adds', order: 5 },
  extends: { label: '扩展', inLabel: '被扩展', weight: 'adds', order: 6 },
  generalizes: { label: '推广', inLabel: '被推广', weight: 'adds', order: 7 },
  implements: { label: '实施', inLabel: '被实施', weight: 'adds', order: 8 },
  applies: { label: '应用', inLabel: '被应用', weight: 'adds', order: 9 },
  keeps: { label: '保留', inLabel: '被保留', weight: 'context', order: 10 },
  within: { label: '在其框架内', inLabel: '框架内的 ADR', weight: 'context', order: 11 },
  'consistent-with': { label: '与之一致', inLabel: '与之一致', weight: 'context', order: 12 },
  overlaps: { label: '与之重叠', inLabel: '与之重叠', weight: 'context', order: 13 },
  related: { label: '相关', inLabel: '相关', weight: 'context', order: 14 },
};

export const WEIGHT_LABEL: Record<RelationWeight, { label: string; hint: string }> = {
  changes: { label: '改变对方', hint: '取代、部分取代、修订、改读' },
  adds: { label: '补充对方', hint: '补充、细化、扩展、推广、实施、应用' },
  context: { label: '背景与一致', hint: '在其框架内、保留、一致、重叠、相关' },
};

export const RELATION_SOURCE_LABEL: Record<string, string> = {
  'front-matter': '元数据',
  relations: '“关系”一节',
  header: '页首',
  title: '标题',
  'decision-title': '决策标题',
  'later-changes': '“后续变更”注记',
};

/** Decision tags as written in casxi-build (标“负责人已定”…). Unknown tags fall back to a plain badge. */
export const DECISION_TAG: Record<string, { icon: LucideIcon; strong?: boolean; hint: string }> = {
  负责人已定: { icon: UserRoundCheck, strong: true, hint: '直接来自负责人的决定' },
  推荐默认: { icon: ThumbsUp, hint: '负责人接受的推荐默认' },
  规则推出: { icon: Workflow, hint: '由决定按规则或先例推出' },
  读法: { icon: BookOpen, hint: '对既有条文的读法' },
  设计定: { icon: PencilRuler, hint: '设计中确定，随 ADR 审阅' },
};
export const DECISION_TAG_ORDER = ['负责人已定', '推荐默认', '规则推出', '设计定', '读法'];
export const FallbackTagIcon = Compass;

export const CONFIDENCE_LABEL: Record<HistoryRecord['confidence'], string> = {
  'front-matter': '元数据',
  high: '高',
  medium: '中',
  low: '低',
};

export const RECORD_FIELD_LABEL: Record<RecordField, string> = {
  kind: '类型',
  date: '日期',
  task: '任务',
  tasks: '涉及任务',
  batch: '批次',
  criteria: '勾选判据',
  progress: '计数进度',
  closes: '关闭',
  prs: '本记录的 PR',
  merges: '合并提交',
  artifacts: '产物',
  adrs: '引入或决定的 ADR',
  findings: '登记发现',
  resolves: '处置',
  baseline: '基线',
  denominators: '分母',
  projects: '项目',
  tag: '标签',
  commit: '提交',
  sample: '样件',
  event: '事件',
};

export const PROPOSAL_FAMILY_LABEL: Record<ProposalInfo['family'], string> = {
  'cas-record': 'CAS 记录',
  'sys-feature': '系统功能提案',
  comparison: '比较',
  selection: '选型',
  position: '立场',
  'plan-change': '计划变更',
  other: '其他',
};

export const SAMPLE_EVENT_LABEL: Record<NonNullable<HistoryRecord['event']>, string> = {
  ordered: '下单',
  arrived: '到货',
  unboxed: '开箱',
};

export const STATE_SOURCE_LABEL: Record<string, string> = {
  column: '状态列',
  prose: '正文推断',
  deleted: '行已删除',
  none: '未写明（按默认为未处置）',
  table: '待决定表',
  'decided-table': '已决定表',
  history: '历史',
  stated: '数据文件、记录头或 ADR 头',
};

export const SOURCE_FROM_LABEL: Record<string, string> = {
  status: '状态页的来源列或正文',
  note: '任务的状态说明',
  record: '登记它的历史记录',
  pr: '加入这一行的 PR',
};
