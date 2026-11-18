// Entity page for kind 'owner-decision' (待负责人决定): question, recommendation, tasks, state and
// what decided it, lifecycle, source row and mentions (src/views/entity/OwnerDecisionPage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { OwnerDecisionPage } from '@/views/entity/OwnerDecisionPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function OwnerDecisionView({ entity }: EntityViewProps<'owner-decision'>) {
  return <AsOfPage entity={entity}>{e => <OwnerDecisionPage od={e} />}</AsOfPage>;
}
