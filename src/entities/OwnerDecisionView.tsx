// Entity page for kind 'owner-decision' (待负责人决定): question, recommendation, tasks, state and
// what decided it, lifecycle, source row and mentions (src/views/entity/OwnerDecisionPage.tsx).

import { OwnerDecisionPage } from '@/views/entity/OwnerDecisionPage';
import type { EntityViewProps } from './types';

export default function OwnerDecisionView({ entity }: EntityViewProps<'owner-decision'>) {
  return <OwnerDecisionPage od={entity} />;
}
