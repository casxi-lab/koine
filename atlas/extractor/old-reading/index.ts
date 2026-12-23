// The old reading (koine/0.3/A02/T01 D3): the functions of the extractor that derive a fact from the wording of a page, in
// one module. Target scopes have none. This file is its only entry; the rest of atlas/ imports nothing else of
// this directory (tests/old-reading/module.test.ts).
//
// - `records.ts`: a history record without front matter, field by field, and its task's series.
// - `timeline.ts`: the tasks an H1 names, the project and tasks a PR's title and branch name, and the state a finding's
//   建议归属 words.
// - `artifacts.ts`: the artifacts a record names without saying its work made them.
// - `join.ts`: the criterion a counter belongs to, the budget a task used, the PRs a status note names, who decided an
//   owner decision, and the last open row of one.
// - `adrs.ts`: the relations, delivered criteria, concluded owner decisions and projects of an ADR without front matter.
// - `references.ts`: the bare references of a page of the archive or a record without front matter.
// - `plans.ts`: the criterion prerequisite table of a stage plan written without its 关系 column.
// - `status.ts`: the 下一步 list, the owner decisions, the findings' states, tasks and sources, and the findings a note names,
//   of a status page.
// - `slots.ts`: the active slots of a stage from its status page.
// - `overview.ts`: the sentences of the progress overview before its table had the columns for them.
// - `permit.ts`: whether a page may be read so, for which reason, and the count of the calls.
//
// The functions were moved here with their bodies unchanged, and no rule is added to them: a record that is misread gets
// front matter, and what has none keeps its reading. progress/data/koine-0.3/a02-t01-old-reading.tsv lists them with the
// SHA-256 of each file here, and tests/old-reading/module.test.ts fails when one differs (atlas/README.md, Use). Each is
// called with the Permit (or the Permits, one per file read) that OldReading.permit gave for what it reads. Two lines were
// added before the module was closed, so that a reading stays what it was: mergeHits of records.ts leaves out the merge of
// a homelab-build pull request, which the shared scanner no longer reads as koine's build#N (koine/0.3/A02/T01 batch 2),
// and pageRefs of references.ts still reads the repository of “仓库 的 main@…”, which the scanner no longer does (batch 4).

import { readAdrText as readAdrTextOf } from './adrs.ts';
import { confirmCandidates as confirmCandidatesOf } from './artifacts.ts';
import {
  assignCounters as assignCountersOf, budgetUse as budgetUseOf, fillFromRow as fillFromRowOf, judgeDecider as judgeDeciderOf, noteOwners as noteOwnersOf,
  recordStatesDecider as recordStatesDeciderOf,
} from './join.ts';
import { frozenSentences as frozenSentencesOf, projectSentences as projectSentencesOf } from './overview.ts';
import type { Permit } from './permit.ts';
import { criterionPrereqTable as criterionPrereqTableOf } from './plans.ts';
import { dedupeFindingActs as dedupeFindingActsOf, inferRecordSeries as inferRecordSeriesOf, readRecordText as readRecordTextOf } from './records.ts';
import { pageRefs as pageRefsOf } from './references.ts';
import { pageSlots as pageSlotsOf } from './slots.ts';
import {
  findingEventsOf as findingEventsOfOf, findingIntroSources as findingIntroSourcesOf, inheritSameAs as inheritSameAsOf, introSources as introSourcesOf,
  ownerTaskSplit as ownerTaskSplitOf, parseNext as parseNextOf, parseOwnerDecisions as parseOwnerDecisionsOf, proseSource as proseSourceOf,
  proseState as proseStateOf, sameAsOf as sameAsOfOf, transferredToOf as transferredToOfOf,
} from './status.ts';
import {
  branchProject as branchProjectOf, inferPrTasks as inferPrTasksOf, parseRecordHead as parseRecordHeadOf, proseFindingState as proseFindingStateOf,
  slugProject as slugProjectOf, titleProject as titleProjectOf,
} from './timeline.ts';

export { OldReading, oldReading, Permit, type OldReadingCount, type OldReason, type Place } from './permit.ts';
export type { DeciderEvidence, Denominators } from './join.ts';
export type { PageTask } from './slots.ts';
export type { SourceHint } from './status.ts';

/** `f` called with the leave to read: every permit counts one call of it. */
const through = <A extends unknown[], R>(name: string, f: (...args: A) => R) => (permit: Permit | readonly Permit[], ...args: A): R => {
  for (const p of 'reason' in permit ? [permit] : permit) p.count(name);
  return f(...args);
};

export const readRecordText = through('readRecordText', readRecordTextOf);
export const inferRecordSeries = through('inferRecordSeries', inferRecordSeriesOf);
export const dedupeFindingActs = through('dedupeFindingActs', dedupeFindingActsOf);
export const confirmCandidates = through('confirmCandidates', confirmCandidatesOf);
export const assignCounters = through('assignCounters', assignCountersOf);
export const budgetUse = through('budgetUse', budgetUseOf);
export const parseRecordHead = through('parseRecordHead', parseRecordHeadOf);
export const branchProject = through('branchProject', branchProjectOf);
export const titleProject = through('titleProject', titleProjectOf);
export const inferPrTasks = through('inferPrTasks', inferPrTasksOf);
export const readAdrText = through('readAdrText', readAdrTextOf);
export const pageRefs = through('pageRefs', pageRefsOf);
export const criterionPrereqTable = through('criterionPrereqTable', criterionPrereqTableOf);
export const slugProject = through('slugProject', slugProjectOf);
export const proseFindingState = through('proseFindingState', proseFindingStateOf);
export const noteOwners = through('noteOwners', noteOwnersOf);
export const recordStatesDecider = through('recordStatesDecider', recordStatesDeciderOf);
export const judgeDecider = through('judgeDecider', judgeDeciderOf);
export const fillFromRow = through('fillFromRow', fillFromRowOf);
export const findingEventsOf = through('findingEventsOf', findingEventsOfOf);
export const parseNext = through('parseNext', parseNextOf);
export const parseOwnerDecisions = through('parseOwnerDecisions', parseOwnerDecisionsOf);
export const proseState = through('proseState', proseStateOf);
export const sameAsOf = through('sameAsOf', sameAsOfOf);
export const transferredToOf = through('transferredToOf', transferredToOfOf);
export const inheritSameAs: <F extends Parameters<typeof inheritSameAsOf>[0][number]>(permit: Permit | readonly Permit[], findings: F[]) => void = through('inheritSameAs', inheritSameAsOf);
export const introSources = through('introSources', introSourcesOf);
export const findingIntroSources = through('findingIntroSources', findingIntroSourcesOf);
export const ownerTaskSplit = through('ownerTaskSplit', ownerTaskSplitOf);
export const proseSource = through('proseSource', proseSourceOf);
export const pageSlots = through('pageSlots', pageSlotsOf);
export const projectSentences = through('projectSentences', projectSentencesOf);
export const frozenSentences = through('frozenSentences', frozenSentencesOf);
