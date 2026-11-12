// /decisions — placeholder list of owner decisions (待负责人决定, OD-…).

import type { Entity } from '@shared/model';
import { Badge } from '@/components/ui/badge';
import { ListPage } from './ListPage';

const badges = (e: Entity) =>
  e.kind === 'owner-decision' ? (
    <Badge size="sm" variant={e.state === 'open' ? 'outline' : 'muted'}>
      {e.state === 'open' ? '待决定' : '已决定'}
    </Badge>
  ) : null;

export default function DecisionsPage() {
  return (
    <ListPage
      view="decisions"
      title="待决事项"
      description="状态页「待负责人决定」中的事项及其结论。"
      kinds={['owner-decision']}
      badges={badges}
    />
  );
}
