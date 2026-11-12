// Entity page for kind 'checkpoint' (检查点): tag state, content and receipt, queue positions and
// tasks (src/views/task/CheckpointPage.tsx).

import { CheckpointPage } from '@/views/task/CheckpointPage';
import type { EntityViewProps } from './types';

export default function CheckpointView({ entity }: EntityViewProps<'checkpoint'>) {
  return <CheckpointPage checkpoint={entity} />;
}
