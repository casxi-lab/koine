// Entity page for kind 'finding' (发现): state and lifecycle, the text, 建议归属 with the owner
// tasks, the source, the status-page row and mentions (src/views/entity/FindingPage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { FindingPage } from '@/views/entity/FindingPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function FindingView({ entity }: EntityViewProps<'finding'>) {
  return <AsOfPage entity={entity}>{e => <FindingPage finding={e} />}</AsOfPage>;
}
