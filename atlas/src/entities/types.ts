import type { EntityKind } from '@shared/model';
import type { EntityOfKind } from '@/data';

/**
 * Props of a per-kind entity view (src/entities/<Kind>View.tsx). The entity page resolves the id
 * and passes the canonical entity; for 'adr', 'record' and 'doc' it may be the bare Doc when the
 * bundle has no richer entity for the file.
 */
export interface EntityViewProps<K extends EntityKind = EntityKind> {
  entity: EntityOfKind<K>;
}
