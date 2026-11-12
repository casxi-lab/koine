// Entity page for kind 'pr' (PR): repository, branch, merge, files changed (casxi-build), what the
// merge changed, tasks, batches, records and mentions (src/views/entity/PrPage.tsx).

import { PrPage } from '@/views/entity/PrPage';
import type { EntityViewProps } from './types';

export default function PrView({ entity }: EntityViewProps<'pr'>) {
  return <PrPage pr={entity} />;
}
