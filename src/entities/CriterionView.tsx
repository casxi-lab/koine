// Entity page for kind 'criterion' (判据): text, task context, the batch that ticked it, progress
// per batch, denominator, relations and backlinks (src/views/task/CriterionPage.tsx).

import { CriterionPage } from '@/views/task/CriterionPage';
import type { EntityViewProps } from './types';

export default function CriterionView({ entity }: EntityViewProps<'criterion'>) {
  return <CriterionPage criterion={entity} />;
}
