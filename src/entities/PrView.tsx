// Entity page for kind 'pr' (PR): repository, branch, merge, files changed (casxi-build), what the
// merge changed, tasks, batches, records and mentions (src/views/entity/PrPage.tsx).
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import { PrPage } from '@/views/entity/PrPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function PrView({ entity }: EntityViewProps<'pr'>) {
  return <AsOfPage entity={entity}>{e => <PrPage pr={e} />}</AsOfPage>;
}
