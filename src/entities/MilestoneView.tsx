// Entity page for kind 'milestone' (里程碑): counts, conditions, task table, milestone-level
// dependencies, records, status history and the plan section (src/views/task/MilestonePage.tsx).

import { MilestonePage } from '@/views/task/MilestonePage';
import type { EntityViewProps } from './types';

export default function MilestoneView({ entity }: EntityViewProps<'milestone'>) {
  return <MilestonePage milestone={entity} />;
}
