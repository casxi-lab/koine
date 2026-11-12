// Data layer entry point. Everything the site knows comes through here.

export type { Atlas, EntityOfKind } from './atlas';
export { isDoc } from './atlas';
export {
  atlasResource, backlinksResource, BundleMissingError, DATA_BASE, fetchJson, searchResource, shardResource,
  timelineResource, useResource, type Resource, type ResourceState,
} from './bundle';
export { getDocText, resolveDoc, sectionRange, sliceLines, stripFrontMatter, type LineRange } from './docs';
export {
  useAtlas, useAtlasState, useBacklinks, useChildren, useDocText, useEdges, useEntity, useSearchDocs, useTimeline,
  type Loadable,
} from './hooks';
export { encodeEntityPath, entityHref, entityIdFromSplat, parseLines, type HrefOptions } from './href';
export { useFilter, useUi, type UiState } from './store';
