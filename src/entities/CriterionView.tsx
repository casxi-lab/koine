// Entity page for kind 'criterion' (判据): text, task context, the batch that ticked it, progress
// per batch, denominator, relations and backlinks (src/views/task/CriterionPage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { CriterionPage } from '@/views/task/CriterionPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function CriterionView({ entity }: EntityViewProps<'criterion'>) {
  return <AsOfPage entity={entity}>{e => <CriterionPage criterion={e} />}</AsOfPage>;
}
