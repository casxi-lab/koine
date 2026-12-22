// The old reading (koine/0.3/A02/T01 D3): every function of the extractor that derives a fact from the wording of a page, in
// one module. This file is its only entry: the rest of atlas/ imports nothing else of this directory.
//
// - `records.ts`: a history record without front matter, field by field.
// - `timeline.ts`: the tasks an H1 names, and the project and tasks a PR's title and branch name.
// - `artifacts.ts`: the artifacts a record names without saying its work made them.
// - `join.ts`: the criterion a counter belongs to, and the budget a task used.
//
// The functions were moved here with their bodies unchanged, and no rule is added to them: a record that is misread gets
// front matter, one without keeps its reading.

export { confirmCandidates } from './artifacts.ts';
export { assignCounters, budgetUse, type Denominators } from './join.ts';
export { dedupeFindingActs, expandCriteria, inferRecordSeries, RecordReader, workIdsIn } from './records.ts';
export { branchProject, inferPrTasks, parseRecordHead, PROJECT_TOKENS, titleProject } from './timeline.ts';
