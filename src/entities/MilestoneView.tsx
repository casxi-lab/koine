// Entity page for kind 'milestone' (里程碑): counts, conditions, task table, milestone-level
// dependencies, records, status history and the plan section (src/views/task/MilestonePage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { MilestonePage } from '@/views/task/MilestonePage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function MilestoneView({ entity }: EntityViewProps<'milestone'>) {
  return <AsOfPage entity={entity}>{e => <MilestonePage milestone={e} />}</AsOfPage>;
}
