// Entity page for kind 'record' (历史记录): metadata panel with how each field was read, the task
// context, the rendered document with its table of contents, and mentions
// (src/views/entity/RecordPage.tsx). A bare Doc without record fields falls back to the
// document page.
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import type { HistoryRecord } from '@shared/model';
import { DocPage } from '@/views/entity/DocPage';
import { RecordPage } from '@/views/entity/RecordPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function RecordView({ entity }: EntityViewProps<'record'>) {
  if (!('recordKind' in entity)) return <AsOfPage entity={entity}>{e => <DocPage doc={e as never} />}</AsOfPage>;
  return <AsOfPage entity={entity as HistoryRecord}>{e => <RecordPage record={e} />}</AsOfPage>;
}
