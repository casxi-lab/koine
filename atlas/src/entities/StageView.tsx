// Entity page for kind 'stage' (R stage): goal and boundaries, carrying versions, status history,
// the roadmap row and mentions (src/views/entity/RowKinds.tsx).

import { StagePage } from '@/views/entity/RowKinds';
import type { EntityViewProps } from './types';

export default function StageView({ entity }: EntityViewProps<'stage'>) {
  return <StagePage stage={entity} />;
}
