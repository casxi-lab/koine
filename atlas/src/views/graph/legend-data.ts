// Labels and line patterns of the graph's edge kinds (legend, tooltips, detail panel).

import type { EdgeKind } from '@shared/model';
import type { LinkKind } from './scope';

export const LINK_LABEL: Record<LinkKind, string> = {
  depends: '验收依赖',
  prereq: '判据级前提',
  handoff: '移交与引用',
};

export const LINK_HINT: Record<LinkKind, string> = {
  depends: '任务行“验收依赖”列：右侧任务等左侧任务完成',
  prereq: '完成判据中写明的前提（常跨项目），不计入链深',
  handoff: '“不含”列移交的工作、承接与任务行中的跨项目引用',
};

/** Legend line samples (same patterns as the edges). */
export const KIND_LINE: Record<LinkKind, string | undefined> = {
  depends: undefined,
  prereq: '6 4',
  handoff: '1.5 4.5',
};

export const REL_LABEL: Partial<Record<EdgeKind, string>> = {
  depends: '验收依赖',
  'criterion-prereq': '判据级前提',
  handoff: '移交（不含列）',
  'takes-over': '承接',
  'cross-ref': '跨项目引用',
};
