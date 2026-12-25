// Entity page for kind 'version' (版本): phase, theme, tasks in progress, milestones, stage gate, contents,
// burn-up, checkpoints, target-scope items, relations, findings and recent changes
// (src/views/overview/VersionPage.tsx).

import { VersionPage } from '@/views/overview/VersionPage';
import type { EntityViewProps } from './types';

export default function VersionView({ entity }: EntityViewProps<'version'>) {
  return <VersionPage version={entity} />;
}
