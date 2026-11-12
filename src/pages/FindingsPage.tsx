// /findings — placeholder list of findings registers (KD-, CD-, UD-, MD-).

import type { Entity } from '@shared/model';
import { Badge } from '@/components/ui/badge';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { ListPage } from './ListPage';

const badges = (e: Entity) =>
  e.kind === 'finding' ? (
    <Badge size="sm" variant={e.state === 'open' ? 'outline' : 'muted'}>
      {FINDING_STATE_LABEL[e.state]}
    </Badge>
  ) : null;

const meta = (e: Entity) => (e.kind === 'finding' ? e.day ?? null : null);

export default function FindingsPage() {
  return (
    <ListPage
      view="findings"
      title="发现"
      description="各状态页「发现登记」中的条目，以及已从状态页删除的历史条目。"
      kinds={['finding']}
      badges={badges}
      meta={meta}
    />
  );
}
