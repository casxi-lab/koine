// Entity page for kind 'commit' (提交): repository, SHA, PR, what a casxi-build commit changed, the
// batches and records naming it and mentions (src/views/entity/GitKinds.tsx).

import { CommitPage } from '@/views/entity/GitKinds';
import type { EntityViewProps } from './types';

export default function CommitView({ entity }: EntityViewProps<'commit'>) {
  return <CommitPage commit={entity} />;
}
