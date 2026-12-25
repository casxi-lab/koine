// Entity page for kind 'project' (项目): role, state, repository, freeze point and successor,
// tasks in progress, version track, current milestones, recent changes, ADRs, findings,
// owner decisions and PRs (src/views/overview/ProjectPage.tsx).

import { ProjectPage } from '@/views/overview/ProjectPage';
import type { EntityViewProps } from './types';

export default function ProjectView({ entity }: EntityViewProps<'project'>) {
  return <ProjectPage project={entity} />;
}
