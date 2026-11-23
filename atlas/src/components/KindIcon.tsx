import {
  Boxes, ClipboardList, Component, Cpu, FileText, Flag, GitBranch, GitCommitHorizontal, GitPullRequest, Gavel, Layers, Lightbulb,
  ListChecks, MessageCircleQuestionMark, Milestone, Pilcrow, Plug, Puzzle, Scale, ScrollText, Tag, Target, type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import type { EntityKind } from '@shared/model';
import { KIND_LABEL } from '@/lib/labels';

export const KIND_ICON: Record<EntityKind, LucideIcon> = {
  project: Boxes,
  version: GitBranch,
  checkpoint: Milestone,
  milestone: Flag,
  task: ClipboardList,
  criterion: ListChecks,
  adr: Scale,
  decision: Gavel,
  finding: Lightbulb,
  'owner-decision': MessageCircleQuestionMark,
  record: ScrollText,
  doc: FileText,
  pr: GitPullRequest,
  commit: GitCommitHorizontal,
  tag: Tag,
  stage: Layers,
  capability: Puzzle,
  interface: Plug,
  'scope-item': Target,
  sample: Cpu,
  component: Component,
  section: Pilcrow,
};

export function KindIcon({ kind, title, ...props }: { kind: EntityKind; title?: string } & LucideProps) {
  const Icon = KIND_ICON[kind] ?? FileText;
  return <Icon aria-label={title ?? KIND_LABEL[kind]} role="img" {...props} />;
}
