// Entity page for kind 'sample' (样件): the register row, its records, the source row and mentions
// (src/views/entity/RowKinds.tsx).

import { SamplePage } from '@/views/entity/RowKinds';
import type { EntityViewProps } from './types';

export default function SampleView({ entity }: EntityViewProps<'sample'>) {
  return <SamplePage sample={entity} />;
}
