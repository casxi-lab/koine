// Entity page for kind 'checkpoint' (检查点): tag state, content and receipt, queue positions and
// tasks (src/views/task/CheckpointPage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { CheckpointPage } from '@/views/task/CheckpointPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function CheckpointView({ entity }: EntityViewProps<'checkpoint'>) {
  return <AsOfPage entity={entity}>{e => <CheckpointPage checkpoint={e} />}</AsOfPage>;
}
