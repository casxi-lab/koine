// Entity page for kind 'finding' (发现): state and lifecycle, the text, 建议归属 with the owner
// tasks, the source, the status-page row and mentions (src/views/entity/FindingPage.tsx).

import { FindingPage } from '@/views/entity/FindingPage';
import type { EntityViewProps } from './types';

export default function FindingView({ entity }: EntityViewProps<'finding'>) {
  return <FindingPage finding={entity} />;
}
