// Entity page for kind 'record' (历史记录): metadata panel with how each field was read, the task
// context, the rendered document with its table of contents, and mentions
// (src/views/entity/RecordPage.tsx). A bare Doc without record fields falls back to the
// document page.

import type { HistoryRecord } from '@shared/model';
import { DocPage } from '@/views/entity/DocPage';
import { RecordPage } from '@/views/entity/RecordPage';
import type { EntityViewProps } from './types';

export default function RecordView({ entity }: EntityViewProps<'record'>) {
  if (!('recordKind' in entity)) return <DocPage doc={entity as never} />;
  return <RecordPage record={entity as HistoryRecord} />;
}
