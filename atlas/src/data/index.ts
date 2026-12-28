// Data layer entry point. Everything the site knows comes through here.

export type { Atlas, EntityOfKind } from './atlas';
export { isDoc } from './atlas';
export {
  ASOF_PARAM, atOrBefore, countsAt, countsOfTasksAt, dayOfTime, isDay, parseWorkResult, phaseAt, stateAt, statusAt,
  useAsOf, useCountsAt, usePhaseAt, useStatusAt, type AsOf, type StatusAt,
} from './asof';
export {
  atlasResource, backlinksResource, BundleGoneError, BundleMissingError, DATA_BASE, isSmallPage, loginHref, SessionExpiredError, shardResource,
  timelineResource, update, useResource, type Resource, type ResourceState,
} from './bundle';
export { getDocText, resolveDoc, sectionRange, sliceLines, stripFrontMatter, type LineRange } from './docs';
export {
  useAtlas, useAtlasState, useBacklinks, useChildren, useDocText, useEdges, useEntity, useTimeline, useWhole,
  type Loadable,
} from './hooks';
export { encodeEntityPath, entityHref, entityIdFromSplat, parseLines, usageHref, type HrefOptions } from './href';
export type { LivePhase, LiveState } from './live';
export { loadWhole, startLive, useLive, WithoutPart } from './live-site';
export { useFilter, useUi, type UiState } from './store';
