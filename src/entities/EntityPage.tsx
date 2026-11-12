// /e/<entity id>: resolves the id from the splat (each segment percent-decoded) and dispatches on
// the entity's kind to src/entities/<Kind>View.tsx.

import { SearchX } from 'lucide-react';
import { Suspense, useEffect } from 'react';
import { useParams } from 'react-router';
import { kindOfId } from '@shared/ids';
import type { EntityKind } from '@shared/model';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { entityIdFromSplat, useAtlas, useUi } from '@/data';
import { KIND_LABEL } from '@/lib/labels';
import { PageSkeleton } from '@/shell/DataGate';
import { plainTitle } from '@/lib/format';
import { ENTITY_VIEWS } from './views';

export default function EntityPage() {
  const params = useParams();
  const id = entityIdFromSplat(params['*']);
  const atlas = useAtlas();
  const entity = atlas.get(id);
  const pushRecent = useUi(s => s.pushRecent);
  const setPaletteOpen = useUi(s => s.setPaletteOpen);

  useEffect(() => {
    if (entity) pushRecent(entity.id);
  }, [entity, pushRecent]);

  useEffect(() => {
    const prev = document.title;
    document.title = entity ? `${plainTitle(entity.title)} · casξ atlas` : 'casξ atlas';
    return () => {
      document.title = prev;
    };
  }, [entity]);

  if (!entity) {
    const kind = kindOfId(id) as EntityKind;
    return (
      <EmptyState
        icon={SearchX}
        title="数据中没有这个实体"
        titleAs="h1"
        className="mt-6"
        action={
          <Button onClick={() => setPaletteOpen(true)} variant="secondary">
            搜索
          </Button>
        }
      >
        <span className="flex flex-col items-center gap-1">
          <span className="break-all font-mono text-xs text-ink-1">{id || '（空）'}</span>
          <span>
            按编号格式应是{KIND_LABEL[kind] ?? '实体'}。它可能已被删除、改名，或尚未被提取器识别。
          </span>
        </span>
      </EmptyState>
    );
  }

  const View = ENTITY_VIEWS[entity.kind];
  return (
    <Suspense fallback={<PageSkeleton />}>
      <View key={entity.id} entity={entity} />
    </Suspense>
  );
}
