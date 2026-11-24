// Kind → entity view. Each view is its own lazy chunk, so a kind-specific page (e.g. a version
// view with a dependency graph) loads its libraries only when such an entity is opened. Kinds
// without a page of their own (the components and sections of the implementation repositories'
// contract-type documents) use the generic page.

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { Entity, EntityKind } from '@shared/model';

export type EntityView = ComponentType<{ entity: Entity }>;

// Views are typed by their own kind (EntityViewProps<'task'>); the page passes the matching entity.
const view = (load: () => Promise<{ default: ComponentType<never> }>): LazyExoticComponent<EntityView> =>
  lazy(load as () => Promise<{ default: EntityView }>);

export const ENTITY_VIEWS: Record<EntityKind, LazyExoticComponent<EntityView>> = {
  project: view(() => import('./ProjectView')),
  version: view(() => import('./VersionView')),
  checkpoint: view(() => import('./CheckpointView')),
  milestone: view(() => import('./MilestoneView')),
  task: view(() => import('./TaskView')),
  criterion: view(() => import('./CriterionView')),
  adr: view(() => import('./AdrView')),
  decision: view(() => import('./DecisionView')),
  finding: view(() => import('./FindingView')),
  'owner-decision': view(() => import('./OwnerDecisionView')),
  record: view(() => import('./RecordView')),
  doc: view(() => import('./DocView')),
  pr: view(() => import('./PrView')),
  commit: view(() => import('./CommitView')),
  tag: view(() => import('./TagView')),
  stage: view(() => import('./StageView')),
  capability: view(() => import('./CapabilityView')),
  interface: view(() => import('./CapabilityView')),
  'scope-item': view(() => import('./ScopeItemView')),
  sample: view(() => import('./SampleView')),
  component: view(() => import('./GenericEntityView').then(m => ({ default: m.GenericEntityView }))),
  section: view(() => import('./GenericEntityView').then(m => ({ default: m.GenericEntityView }))),
};
