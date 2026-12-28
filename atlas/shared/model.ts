// Data contract between the extractor (extractor/) and the site (src/).
//
// The extractor reads casxi-build and the component repositories at fixed commits and writes a
// bundle of JSON files (see Bundle). Every fact carries the source it was read from, so the site
// can link to the exact document, line and commit. Nothing in the bundle is hand-curated: the only
// configuration is presentation (project colours and order) in shared/config.ts.
//
// Conventions (the integrator's join, extractor/join.ts, guarantees them in the bundle):
// - One entity per id. A history record is one HistoryRecord whose id is its repository path; an
//   ADR is one Adr whose id is `ADR-NNNN`. Both carry the Doc fields of their file (DocFields:
//   path, docKind, headings, bytes, created, lastChanged, frontMatter, contentShard), so the site
//   treats them as documents too and links an ADR's file path to /e/ADR-NNNN. The ADR-0008 alias
//   stub (docs/decisions/0008-native-runtime-providers.md, status 'redirect', redirectTo ADR-0009)
//   keeps its path as its id. Doc entities proper (kind 'doc') are every other Markdown file,
//   proposals included (with `proposal`).
// - `contentShard` is the shard name WITHOUT ".json"; the text is in data/docs/<shard>.json under
//   the entity id (so an ADR's text is keyed `ADR-NNNN`, a record's by its path).
// - Optional fields are left out when unknown (never null); lists are present and may be empty.
//
// "Component" has two meanings here. The component repositories are the implementation and frozen
// repositories other than casxi-build (krepi, kalyx, …, casxi-system: extractor/sources/components.ts,
// COMPONENT_KEYS, the `component-pr` events and the PRs and tags read from them). The entity kind
// 'component' (Component) is one directory of contract-type documents inside one of the public
// implementation repositories (PUBLIC_REPOS, extractor/lib/repos.ts), or such a repository's
// architecture document (extractor/sources/contracts.ts); its headings are Section entities.

import type { IdKeys } from './ids.ts';

/**
 * A project key: a key of the project key table (koine's docs/governance/metadata.md#项目键表) at the commit read, but
 * those that are not projects (extractor/lib/projects.ts). Not enumerated here: a project founded by its row of the
 * table is one with no change to the model. Frozen and archived predecessors are projects too, shown as frozen lanes
 * or nodes; `build` is koine itself (governance, maintenance).
 */
export type ProjectId = string;

export type Work = 'PLANNED' | 'IN PROGRESS' | 'BLOCKED' | 'COMPLETE' | 'CANCELLED';
export type Result = 'NOT RUN' | 'PASS' | 'FAILED' | 'QUALIFIED';

/** Derived display state of a version or other aggregate. */
export type Phase = 'done' | 'active' | 'planned' | 'future' | 'frozen';

/** How sure a derived link is: 'high' (a structured source or two independent ones agree),
 *  'medium' (one prose source states it), 'low' (inferred; show it as such). */
export type Confidence = 'high' | 'medium' | 'low';

/** State of a project (Project.state). */
export type ProjectState = 'active' | 'planned' | 'frozen' | 'archived' | 'repo-only';

/** Markdown source text of a cell or section (inline or block). `<br>` is kept as written. */
export type Md = string;

/** ISO 8601 timestamp with offset, e.g. "2026-11-11T20:07:51-08:00". */
export type Time = string;
/** Calendar day "YYYY-MM-DD" (America/Los_Angeles, the project's time zone). */
export type Day = string;

/** Where a fact was read. `repo` is a repository key from Bundle.repos. Lines are 1-based. */
export interface SourceRef {
  repo: string;
  path: string;
  sha: string;          // commit the file was read at (full SHA)
  line?: number;
  endLine?: number;
  anchor?: string;      // heading anchor (GitHub slug) when the fact is a section
}

export type EntityKind =
  | 'project' | 'version' | 'checkpoint' | 'milestone' | 'task' | 'criterion'
  | 'adr' | 'decision'                // ADR and one numbered decision inside it
  | 'finding' | 'owner-decision'      // 发现登记 rows (KD-, CD-, UD-, MD-, DD-) and 待负责人决定 rows (OD-…)
  | 'record'                          // progress/history/** record
  | 'doc'                             // any other Markdown document
  | 'pr' | 'commit' | 'tag'
  | 'stage'                           // R00–R06
  | 'capability' | 'interface'        // CAP-01–23, IF-01–…
  | 'scope-item'                      // target-scope entry (「名称」) not yet instantiated
  | 'sample'                          // kyto 样件登记 rows
  | 'component' | 'section';          // contract-type documents of the public implementation repositories and their headings

/**
 * Entity identifiers (also the URL key after /e/):
 * - project `krepi`; version `krepi@0.1`; checkpoint `krepi@v0.1.0-dev.1`
 *   - open-ended version rows: `kyto@0.2+` (version "0.2 起"), `kalyx@1.0+` (version "1.0 之后");
 *   - floating kosmo versions keep their tentative number: `kosmo@0.6` (编程与证明版) and
 *     `kosmo@0.7` (结构化数学版), with `floating: true`;
 *   - frozen predecessors are projects without versions (`system`, `cas`, `kyma`).
 * - milestone `krepi/0.1/F00`; task `krepi/0.1/F00/T02`; criterion `krepi/0.1/F00/T02#D3`
 * - ADR `ADR-0036`; decision `ADR-0036#15` (decision numbers, or `ADR-0037#D1-a` for lettered items,
 *   `ADR-0025#①` for circled items); the ADR-0008 alias stub keeps its path as id
 * - finding `KD-72`; owner decision `OD-K05`
 * - record and doc: repository path in casxi-build, e.g. `progress/history/krepi/2026-11-11-f04-t08-start.md`;
 *   a file moved to casxi-build's archive directory keeps its original path as id (`path` is where
 *   it is: `archive/<id>`; extractor/lib/archive.ts)
 * - pr `casxi-build#336`, `krepi#43`; commit `krepi@540baf6` (short SHA, 7; casxi-build commits
 *   without a PR are `casxi-build@<sha7>`); tag `tag:kalyx/v0.1.0` (`tag:<repo>/<name>`)
 * - stage `R03`; capability `CAP-13`; interface `IF-12`
 * - scope item `scope:krepi:CM5 板级支持`; sample `sample:<project>:<n>`
 * - component `component:<repo>/<name>` (`component:krepi/page-tables`, `component:kosmo/architecture`);
 *   section `section:<repo>:<path>#<anchor>` (`section:krepi:docs/domains/memory/page-tables/contract.md#entry-points`)
 */
export type EntityId = string;

export interface EntityBase {
  id: EntityId;
  kind: EntityKind;
  title: string;           // short display title (plain text)
  project?: ProjectId;
  summary?: Md;            // one-paragraph description when the source has one
  src?: SourceRef;
}

export interface Project extends EntityBase {
  kind: 'project';
  project: ProjectId;
  displayName: string;      // e.g. "casξ · krepi"
  role: string;             // e.g. "内核与系统"
  /** Projects of progress/README.md's 已启动项目 table: from their versions, 'active' once one is
   *  active or done (the join); frozen, archived and repo-only ones from its 状态 (T16), before that
   *  column from the README's freeze lines. */
  state: ProjectState;
  /**
   * The state progress/README.md's 工作状态 gives when it differs from `state` (kosmo: 'planned'
   * there, 'active' from its versions). The project's `src` is that README row; the drift is also
   * reported as the error readme-state-stale (extractor/sources/stage-pages.ts checkOverview). Absent when the two agree.
   */
  readmeState?: ProjectState;
  repo?: { owner: string; name: string; archived?: boolean };
  currentVersion?: EntityId;
  versions: EntityId[];     // in order
  frozenAt?: { day: Day; ref?: string; adr?: EntityId };  // e.g. casxi-cas f2d2fba, ADR-0024
  successor?: ProjectId;    // system→krepi, cas→kalyx, kyma→kyto
  /**
   * The 日期 of its row of progress/README.md's project table (T16) once the table has the header of
   * the migration (ADR-0079 decision 12): the day the project entered the state of its row (立项, 建仓,
   * 并入 or 冻结), whatever the state. Absent under the header before the migration. A frozen or
   * archived project's day is also `frozenAt.day`, as before.
   */
  stateDay?: Day;
  /** The 仓库 cell of that row (T16): its repository keys, in order; absent under the header before the migration. */
  repos?: string[];
}

export interface Version extends EntityBase {
  kind: 'version';
  project: ProjectId;
  version: string;           // "0.1", "0.2", "1.0", "0.2 起"
  order: number;             // position within the project
  theme?: Md;                // 主题
  contents?: Md;             // 内容 / 要点
  phase: Phase;
  instantiated: boolean;     // has a stage plan (plans/<p>-<v>.md)
  plan?: EntityId;           // doc id of the stage plan
  statusPage?: EntityId;     // doc id of the status page
  /**
   * The current stage of a switched project (the ledger effectivity table's 阶段, 状态 台账): its
   * status page is a pointer page and its status rows, decisions and findings are read from the export
   * (koine/0.3/A05/T02 D3).
   */
  ledger?: LedgerSource;
  /**
   * Whether the findings register of its status page has the 承接任务 column (koine's
   * docs/governance/metadata.md#计划与状态页的表); absent without a page or a register. With the
   * column the reserved task is runnable by that column only (Task.reserved).
   */
  assigneeColumn?: boolean;
  checkpoints: EntityId[];
  milestones: EntityId[];
  scopeItems: EntityId[];    // target-scope items assigned to this version
  /** Target-scope codes under the items (krepi, ScopeItem.level 'code') landing in this version. */
  scopeCodes?: EntityId[];
  tag?: EntityId;            // release tag when it exists
  stages: string[];          // R stages served (from the R-phase mapping)
  /** Raw pairing/prerequisite cell of the version table, if any (kosmo 配对与外部前提, and the new column). */
  relationsCell?: Md;
  counts?: StatusCounts;     // tasks by state (instantiated versions)
  /** 阶段门 of the krepi 阶段 table. */
  gate?: Md;
  /** Order not fixed (kosmo 编程与证明版 / 结构化数学版; their sequence edges are labelled 次序浮动). */
  floating?: boolean;
  /** 计划与状态 cell as written. */
  planCell?: Md;
  /** CANCELLED tasks (not in `counts`; frozen cas 0.5: 81 complete of 81 counted, 60 cancelled). */
  cancelled?: number;
  /**
   * Frozen and archived versions: the phase from the day its tasks were first listed, one entry per
   * change, oldest first (cas 0.5: 'active' from 2026-10-14, 'frozen' from 2026-11-05; kyma 0.1:
   * 'planned' from 2026-11-08, 'frozen' from 2026-11-10). Derived from the daily task counts
   * (Timeline.burnup) as for live versions, until the project's freeze day (Project.frozenAt).
   * Before the first entry the version had no status rows (did not exist yet).
   */
  phaseHistory?: { day: Day; phase: Phase }[];
  /**
   * The plan changes of its queue that are no tasks (T04, ADR-0079 decision 7): the items of the list
   * before the queue table that start with `P<n>：`, then the rows of the table whose 位次 is `P<n>`
   * (the writing before the migration; text from 目标), as written. Absent when there are none.
   */
  queueChanges?: { key: string; text: Md; src?: SourceRef }[];
  /**
   * The one row of the `## 活动位数` section of its status page (T54, ADR-0079 decision 2): the number
   * of active slots, the decision that set it (none for "—") and the day it took effect; of a switched
   * project's stage the row of T60, with its seq. Absent
   * without the section; the active slots then take the initial value.
   */
  activeSlots?: { count: number; decision?: EntityId; day?: Day; seq?: number };
}

export interface StatusCounts {
  total: number;
  complete: number;
  inProgress: number;
  blocked: number;
  planned: number;
}

export interface Checkpoint extends EntityBase {
  kind: 'checkpoint';
  project: ProjectId;
  version: EntityId;
  tag: string;                // "v0.1.0-dev.1"
  order: number;
  tasks: EntityId[];
  queueRange?: string;        // as written, e.g. "#1–#25"
  content?: Md;
  receipt?: Md;               // 收据 cell on the status page when tagged
  /** Set when the status page says the tag exists. `sha` is the full SHA when the component tag
   *  resolves, else as written; `entity` is the Tag entity (`tag:<repo>/<tag>`) when it exists. */
  tagged?: { sha?: string; day?: Day; tagObject?: string; entity?: EntityId };
  /** Earlier tags of the same name that were retracted: the commits other checkpoint records of the tag name (`tag`, `commit`); `text` is empty since. */
  retracted?: { sha?: string; tagObject?: string; text: Md }[];
  /** Records the 收据 cell links. */
  receiptRecords?: EntityId[];
  counts?: StatusCounts;
}

export interface Milestone extends EntityBase {
  kind: 'milestone';
  project: ProjectId;
  version: EntityId;
  stream: string;              // F, V, P, E, M, H
  number: string;              // "00"
  outcome: Md;                 // 成果
  closeCondition: Md;          // 关闭条件
  exitCondition?: Md;          // **退出条件：**
  closesRequirements?: Md;     // **关闭的需求：**
  intro?: Md;
  tasks: EntityId[];           // in plan row order
  work: Work;
  result: Result;
  note?: Md;                   // status page 说明
  counts?: StatusCounts;
  statusHistory: StatusChange[];
  records?: EntityId[];        // history records naming the milestone (start, plan change, close), chronological
}

export interface Budget {
  raw: Md;
  size?: 'S' | 'M' | 'L' | 'XL';
  prLimit?: number;            // the limit of a budget in PR or atlas/ 的 PR
  prLimitText?: string;        // e.g. "≤4 PR（kyto）"
  /** The limit of a budget in 批: koine counts the tasks that change only koine in batches (ADR-0054 decision 8). */
  batchLimit?: number;
  /**
   * The first clause of the cell as T02 has it, `<规模>，<上限> <单位>` (ADR-0079 decisions 10, 11): the
   * scale and the unit, values the spec enumerates (T02's 预算 column, value type 预算单位); the limit as
   * written, `≤N` (`atMost`) or `N`; the composition in the brackets right after the unit. What follows in the
   * clause ("，ADR PR 不计") is in `raw` only. The one reading of the cell: `size`, `prLimit` and `batchLimit` are
   * its scale and limit, and all are absent when the first clause is not written so. A closed stage's plan writes
   * `<规模>；`, read as the same (extractor/lib/legacy.ts).
   */
  head?: { size: string; limit: number; atMost: boolean; unit: string; composition?: Md };
}

export interface Task extends EntityBase {
  kind: 'task';
  project: ProjectId;
  version: EntityId;
  milestone: EntityId;
  stream: string;
  deliverable: Md;             // 交付物
  deps: EntityId[];            // 验收依赖, expanded (milestone references and ranges expanded to tasks)
  depsRaw: Md;
  depsNote?: Md;               // prose after "—（…）"
  criteria: EntityId[];        // criterion ids in order (D1…Dn)
  excludes: Md;                // 不含
  budget: Budget;
  queue?: number;              // position in 推进队列
  queueLabel?: Md;             // 目标 cell of the queue
  /** 线 cell of the queue where the queue has that column and the cell is not `—` (koine: A, G/C; in 0.3 A1, A2, G/C). */
  queueLine?: string;
  /** 预留 cell of the queue where the queue has that column (T04, ADR-0079 decision 9): true for 是, false for —. */
  queueReserved?: boolean;
  checkpoint?: EntityId;
  work: Work;
  result: Result;
  note?: Md;                   // status page 说明
  statusHistory: StatusChange[];
  started?: Day;               // from the start record, else first IN PROGRESS
  closed?: Day;                // from the close record, else first COMPLETE
  records: EntityId[];         // history records about this task, chronological
  batches: Batch[];
  prs: EntityId[];             // implementation and casxi-build PRs, chronological
  adrs: EntityId[];            // ADRs the task introduced or decided (see adrLinks); not ADRs it only cites
  /**
   * How each of `adrs` is the task's: 'record' (one of its own records introduces it, `adrs`) or
   * 'delivers' (the ADR's 交付 names the task's criteria). `record`: the record. 'same-pr' is only in
   * bundles written before koine/0.3/A02/T01.
   */
  adrLinks?: { adr: EntityId; via: ('record' | 'delivers' | 'same-pr')[]; record?: EntityId }[];
  /**
   * Budget use (join.ts taskBudget). `scope`: which PRs the budget counts, by the unit of its cell: 'build'
   * casxi-build PRs (unit 批, the PR that added the record of each batch; unit `atlas/ 的 PR`, the
   * batches' koine PRs, the one that added the record with them where it changes atlas/), 'components'
   * implementation-repository PRs (unit PR). `used`/`prs`: the merged PRs the batches' records count (`budget_prs`, else the
   * batches' PRs in that scope); a budget in PR that counts koine's too says less here than was used. `stated`: `budget_used`
   * of the latest record that writes it, which wins where it is present, with the cell's limit. Of a task whose records have no
   * front matter, as their text says; only there is the scope 'with-build', both.
   */
  budgetUse?: {
    scope: 'components' | 'with-build' | 'build'; used: number; prs: EntityId[];
    stated?: { used: number; limit?: number; text: Md; record: EntityId };
  };
  findings: EntityId[];        // findings registered by the task's records or attributed to it as source
  artifacts: Artifact[];
  active?: boolean;            // currently in an active slot (下一步; computed per TS-17 when 下一步 is silent)
  activeLabel?: Md;            // the 下一步 item text
  /** Active slot computed per TS-17 from queue order, status and deps (cross-check of `active`). */
  activeComputed?: boolean;
  /** The 下一步 item that names this task. */
  next?: { ordinal: number; tags: string[]; budget?: Budget; used?: number };
  cancelled?: { day?: Day; successor?: Md };
  /** Text written before D1 in 完成判据 (krepi/0.1/V00/T08 reserved-row preamble). */
  criteriaLead?: Md;
  /**
   * The task is a reserved row: 是 in the 预留 column of its stage plan's queue (T04). `runnable`: a finding it
   * handles is open, which a PLANNED reserved row needs to take a slot. Where its version's status
   * page has the 承接任务 column (Version.assigneeColumn), an OPEN row of that page names it in the
   * column; elsewhere an open finding of any page names it in 建议归属 (Finding.ownerTasks).
   */
  reserved?: { runnable: boolean };
  /** Finding events stated in the status note ("KD-129 新登记", "KD-103 改写", kosmo "建议归本任务的发现"). */
  findingEvents?: { finding: EntityId; event: 'registered' | 'deleted' | 'rewritten' | 'suggested' }[];
  /**
   * The components (Component) the task names, in order of first mention: its row (交付物, then
   * D1…Dn; not 不含), then each of its own records (HistoryRecord.task is the task) in order — the
   * record's `artifacts`, its text, its `context` key. Absent when it names none (extractor/component-refs.ts).
   */
  components?: TaskComponent[];
  /**
   * A task of a switched project (Version.ledger): the ledger's start (T56 `start`: 待证 `pending`,
   * 生效 `effective`), its slot (T56 `slot`, when the export writes tasks.tsv), what it waits for (`wait`, `wait_on`, `until`) and the seq of the last
   * event its row rests on (the source mark `台账#seq`, ADR-0076 decision 15).
   */
  ledger?: LedgerMark & { start?: 'pending' | 'effective'; slot?: boolean; wait?: { reason: string; on?: string; until?: string } };
}

/**
 * Where a fact of a switched project comes from (koine/0.3/A05/T02 D3; ADR-0076 decision 15: each fact
 * names its source, `台账#seq` or a commit): the seq of the last ledger event it rests on, when the
 * export gives one. Only on the entities of a project the ledger effectivity table (台账生效表) gives as
 * switched (状态 台账); the others carry their commit in `src`.
 */
export interface LedgerMark {
  seq?: number;
}

/**
 * The export a switched project's stage is read from (koine/0.3/A05/T02 D3; Version.ledger): the
 * `ledger` branch commit and the stage's directory on it (`snapshot/<project>-<stage>`), and the
 * rendered page when the export has one (a stage the export has not written yet reads its tasks as
 * PLANNED, NOT RUN).
 */
export interface LedgerSource {
  sha: string;
  dir: string;
  page?: string;
}

/**
 * The ledger the extractor read (Core.ledger; koine/0.3/A05/T02 D3), absent when no project is
 * switched: the `ledger` branch commit and its HEAD.json, where each exported seq is (the events files
 * and the seqs each holds, oldest first: the line of seq s in a file is s − first + 1), the switched
 * projects with the stage read, and the findings of closed koine stages the export holds (T61 `stage`
 * before the current one; the site marks their rows on the closed pages, OD-D248 question 6).
 */
export interface LedgerInfo {
  ref: string;
  sha: string;
  seq: number;
  reconciledThrough?: string;
  exportedAt?: string;
  files: { file: string; first: number; last: number }[];
  /** `since`: the stage it switched at (the cutover's); its status pages from there to `stage` are pointer pages. */
  switched: { project: ProjectId; stage: string; dir: string; since?: string }[];
  closedStageFindings?: Record<EntityId, string>;
}

/**
 * What the periodic review of the ledger read whose diagnostics the bundle has (Core.ledgerReview; the result file
 * `npm run sync -- --ledger-review` was given, ledger/review/file.ts): main's commit, the `ledger` branch's commit, its
 * last seq and its committer time. `failed`: the review did not run to its end, and `ledger-review-failed` says why.
 */
export interface LedgerReview {
  main?: string;
  ledger?: string;
  seq?: number;
  exportedAt?: Time;
  failed?: true;
}

/** One component a task names (Task.components). */
export interface TaskComponent {
  component: EntityId;
  /** Where the task names it: one entry per source, cell or record, and form, at its first line. */
  refs: ComponentRef[];
}

/**
 * How a task names a component. `form`: 'at' `<repo>@<commit>:<path>`; 'url' a GitHub file or
 * directory link into the repository at a commit; 'artifact' an entry of the record's `artifacts`;
 * 'context' an entry of the record's `context` key. A name (`<name> 组件`) and a path without a
 * commit name none.
 */
export interface ComponentRef {
  source: 'row' | 'record' | 'context';
  /** source 'row': the cell, `deliverable` or a criterion key (`D3`). */
  cell?: string;
  /** source 'record' and 'context': the record. */
  record?: EntityId;
  form: 'at' | 'url' | 'artifact' | 'context';
  /** Line of the record's file (source 'record', forms 'at' and 'url'). */
  line?: number;
}

export interface Criterion extends EntityBase {
  kind: 'criterion';
  task: EntityId;
  key: string;                 // "D3"
  text: Md;
  denominator?: { total?: number; text?: Md; record?: EntityId };  // from the start record (分母清单)
  /**
   * The first tick; of a criterion a plan change reopened (HistoryRecord.criteriaReopened), the last
   * one of a later batch. A start record's `criteria_checked` is batch 0. Ticks of batches carry no
   * `via`; the others say how they were read, with a confidence: `criteria-others` the
   * `criteria_others` of a record of other tasks, `record-line` the criteria another record of the
   * task ticks without a batch number, and of a record without front matter `section-line` (a
   * per-section criteria line), `start-results` (results the start record already obtained),
   * `line-note` (a note on another record's criteria line) and `close-summary` (the close record's
   * summary); when the stating record is not `record`, `statedIn` is it.
   */
  checked?: {
    batch?: number; record: EntityId; day?: Day; prs: EntityId[];
    via?: 'criteria-others' | 'record-line' | 'section-line' | 'start-results' | 'line-note' | 'close-summary';
    confidence?: Confidence;
    statedIn?: EntityId;
  };
  /**
   * Counter progress per batch: a record's `criteria_progress`, each counter the criterion's it is
   * written under (of a record without front matter, the criterion whose 分母清单 names its total).
   * When a record writes several counters for one criterion ("7/28、1/4"), done/total are the one
   * whose total is the denominator's (else the first; never a sum) and `text` keeps them all as
   * written; `confidence` 'low' when the value fits no figure of the denominator (show the text, no meter).
   */
  progress: { record: EntityId; batch?: number; done: number; total: number; day?: Day; text?: string; confidence?: 'low' }[];
  /**
   * A criterion of a switched project's task whose last claim in the ledger is pending (待证: a
   * `claim.propose` not yet confirmed) or rejected (驳回: `claim.reject`, with its reason), and that
   * event's seq and record (koine/0.3/A05/T02 D3; ADR-0076 decision 15). A confirmed claim is `checked`.
   */
  ledger?: { state: 'pending' | 'rejected'; seq: number; record?: string; reason?: string };
}

export interface Batch {
  n: number;
  record: EntityId;
  day?: Day;
  /** A single record (`single`, ADR-0083) is its task's batch 1 and its close: `close`. */
  kind: 'batch' | 'close' | 'stop' | 'decision';
  checked: string[];             // criteria keys ticked in this batch
  unchecked?: number;            // "本批未勾选（第 n 次）"
  progress: Record<string, string>;  // criterion key → "8/16"
  /**
   * The PRs of its record (`prs`); of a task whose budget counts batches, the casxi-build PR that added the record comes
   * first, where it is the batch (docs/governance/metadata.md, 本记录所在的 PR 是否计入预算).
   */
  prs: EntityId[];
  /**
   * Merge commits (`krepi@0f2fc85`) of this batch's own PRs, in merge order: those its record names
   * (`merges`), never another PR's; a merged PR of the batch whose merge the record does not name
   * gains it from git.
   */
  merges: EntityId[];
  closes: boolean;
  findings: EntityId[];          // registered in this batch (its record is the findings' sourceRecord)
}

/**
 * A file a task's record names as produced or changed. Checked against git (extractor/artifacts.ts):
 * the path exists at `sha`; without `sha` it exists at the record's last merge in `repo` (the site
 * links it there), or at the head when the record merged nothing there.
 */
export interface Artifact {
  repo: string;
  path: string;                  // repository-relative; a directory ends with `/`
  /** Commit the file is linked at: the one the record writes, the record's merge, or (for a deleted file) the last commit that has it. */
  sha?: string;
  role?: string;                 // e.g. "contract", "proposal", "ADR", "data"
  record?: EntityId;             // record that names it
}

export interface StatusChange {
  t: Time;
  commit: string;                // casxi-build commit (full SHA)
  pr?: EntityId;
  work?: Work;
  result?: Result;
  note?: Md;
  /** The row vanished from every tracked page at this commit. */
  removed?: true;
}

/**
 * The lifecycle of a koine file (koine's docs/governance/documents.md#生命周期): `archived` in the
 * archive directory, `frozen` on the frozen list, else the `lifecycle` field of a research,
 * architecture, governance or product document, else its category's default.
 */
export type Lifecycle = 'active' | 'reference' | 'legacy' | 'frozen' | 'archived';

/**
 * The lifecycles the default reading leaves out (documents.md#生命周期, 切片与搜索): a slice lists
 * such a document as a pointer instead of expanding it, and search returns it only when asked to.
 */
export const HIDDEN_LIFECYCLES: ReadonlySet<Lifecycle> = new Set<Lifecycle>(['frozen', 'archived']);

/** The fields every document entity carries (Doc, and HistoryRecord / Adr in the bundle). */
export interface DocFields {
  path: string;
  docKind: DocKind;
  /**
   * Category key of the category table of koine's docs/governance/documents.md (by the original
   * path); absent when the commit read has no such table or the path matches no row or several.
   */
  category?: string;
  /** Lifecycle (see Lifecycle); absent when the commit read has no category table or frozen list. */
  lifecycle?: Lifecycle;
  /** A legacy document's successors, as its front matter `successor` names them. */
  successor?: string[];
  headings: { depth: number; text: string; anchor: string; line: number }[];
  bytes: number;
  lastChanged?: { t: Time; commit: string; pr?: EntityId };
  created?: { t: Time; commit: string; pr?: EntityId };
  frontMatter?: Record<string, unknown>;
  contentShard: string;           // shard name under data/docs/, without ".json"
}

export interface Adr extends EntityBase, Partial<DocFields> {
  kind: 'adr';
  number: number;
  day?: Day;
  statusText: Md;                // 状态 bullet as written
  status: 'accepted' | 'proposed' | 'superseded' | 'partially-superseded' | 'redirect';
  projects: ProjectId[];
  header: { label: string; value: Md }[];   // all header bullets in order
  relations: AdrRelation[];      // outgoing, from front matter (without one, the old reading of 关系)
  inbound: AdrRelation[];        // computed inverse (other ADRs pointing here)
  laterChanges?: Md;             // 后续变更 bullet and section, as written
  decisions: EntityId[];
  delivers: EntityId[];          // task criteria ids
  /** Owner decisions concluded; the inverse of OwnerDecision.decidedBy (the join keeps both sides
   *  equal), how each was read in `concludesLinks`. */
  concludes: EntityId[];
  /** One per `concludes` entry, in the same order: the evidence for the pair, shared with the
   *  OD's decidedByLinks entry for this ADR. */
  concludesLinks?: { od: EntityId; via: DeciderVia[]; confidence: Confidence }[];
  basis: EntityId[];             // records and proposals cited in 依据
  pr?: EntityId;                 // PR that added it
  amendedBy: EntityId[];         // later PRs that changed the file
  fromFrontMatter: boolean;
  // Parser details (sources/adrs.ts):
  scheme?: 'prose' | 'numbered' | 'bold' | 'grouped' | 'circled' | 'd-items' | 'redirect';
  decisionCount?: number;        // top-level decisions
  dateText?: Md;                 // 日期 bullet as written
  redirectTo?: EntityId;         // the alias stub's target (ADR-0009)
  projectsFrom?: 'front-matter' | 'curated' | 'title' | 'title+body';
  baselines?: { repo: string; ref?: string; sha: string; primary: boolean; line: number }[];
  /** The pages the 状态 bullet links but ADRs and history records: the plans, status pages and rules of the decision. */
  authorities?: { path: string; anchor?: string; line: number }[];
  basisDocs?: string[];          // other documents linked in 依据 (in-page "#anchor" links are not documents)
  basisAdrs?: EntityId[];        // ADRs cited in 依据 (inputs, not relations)
  processRecords?: EntityId[];   // history records the 状态 bullet links, not in `basis`
  ownerDecisions?: { n: number; text: Md; line: number }[];   // numbered 决定 n under 依据
}

export type AdrRelationType =
  | 'revises' | 'reinterprets' | 'supersedes' | 'partially-supersedes' | 'supplements' | 'refines'
  | 'extends' | 'generalizes' | 'implements' | 'within' | 'applies' | 'consistent-with' | 'overlaps'
  | 'related' | 'keeps';

export interface AdrRelation {
  type: AdrRelationType;
  verb?: string;                 // the Chinese verb as written (修订, 补充, …)
  from: EntityId;
  to: EntityId;                  // ADR id
  part?: string;                 // "决策 3 P2"
  text?: Md;                     // the clause
  parts?: string[];              // every part phrase (part = them joined by "；")
  decisions?: string[];          // keys of the source ADR's own decisions that carry it
  source?: 'front-matter' | 'relations' | 'header' | 'title' | 'decision-title';
  structured?: boolean;          // read from front matter
  line?: number;                 // line of the clause, or the end of the front matter
  noted?: boolean;               // the target's 后续变更 names the source
}

export interface Decision extends EntityBase {
  kind: 'decision';
  adr: EntityId;
  key: string;                   // "15", "D1-a"
  group?: string;                // H3 group heading
  tag?: string;                  // 负责人已定 / 规则推出 / 设计定 / 推荐默认, the first its title's note writes
  text: Md;
  anchor?: string;
  scheme?: 'prose' | 'numbered' | 'bold' | 'grouped' | 'circled' | 'd-items';
  number?: number;
  parent?: string;               // "D1" for "D1-a"
  aliases?: string[];            // "G5、G6" → G5, G6
  note?: string;                 // title parenthetical as written
  steps?: { n: number; line: number; anchor: string }[];
  truncated?: boolean;           // text cut at 6000 characters (full text in the document)
}

export type FindingState = 'open' | 'absorbed' | 'resolved' | 'transferred' | 'deferred' | 'awaiting-owner' | 'unknown';

export interface Finding extends EntityBase {
  kind: 'finding';
  project: ProjectId;
  version?: EntityId;
  number: string;                // "KD-72"
  day?: Day;
  text: Md;                      // 发现
  owner: Md;                     // 建议归属
  state: FindingState;
  stateSource: 'column' | 'prose' | 'deleted' | 'none';
  /** The tasks that handle it: its 承接任务 cell where the table has that column (`assignees`), else the
   *  tasks named in 建议归属 except `rejectedBy`. */
  ownerTasks: EntityId[];
  /** The 承接任务 cell's tasks, in a table that has the column ([] for "—", and for a cell that is not
   *  "—" or backticked task ids separated by "、": the error finding-assignee-format of the stage checks). */
  assignees?: EntityId[];
  /** Tasks 建议归属 names only to say they did not take it: "开工时拒绝", "开工时不纳入", "不承接",
   *  "`X` 不改 …", a superseded "原建议 X" (KD-61: F02/T00, F02/T04, F03/T07, F03/T08, F03/T09, F04/T08). */
  rejectedBy?: EntityId[];
  /** `stateSource` 'prose' read from "同 KD-34": the finding whose state this one repeats. */
  stateFrom?: EntityId;
  sourceTask?: EntityId;         // task whose record registered it (来源 column, record front matter, or PR branch)
  sourceRecord?: EntityId;
  addedIn?: { t: Time; commit: string; pr?: EntityId };
  removedIn?: { t: Time; commit: string; pr?: EntityId };   // row deleted from the page
  present: boolean;              // still on the status page at HEAD
  sameAs?: EntityId[];           // 同 KD-34
  transferredTo?: EntityId;      // 登记为 KD-72
  /** The other numbers it was transferred to, when more than one project took it (T61 `to_id`). */
  transferredAlso?: EntityId[];
  sourcePr?: EntityId;
  /** The `batch` of the record of `sourceTask` whose front matter registers it (`findings`). */
  sourceBatch?: number;
  sourceText?: Md;               // 来源 cell as written
  resolvedTable?: boolean;       // row in `### 已处置`
  /** How sourceTask was found: 'status' (来源 column or prose), 'note' (a task's status note
   *  registers it), 'record' (the record that registered it), 'pr' (the PR that added the row). */
  sourceFrom?: 'status' | 'note' | 'record' | 'pr';
  stateHistory?: { t: Time; commit: string; pr?: EntityId; state: string }[];
  /** A finding of a switched project (koine/0.3/A05/T02 D3): T61's `seq` and `pending` (a disposition claimed, not yet confirmed: 待证). */
  ledger?: LedgerMark & { pending?: string };
}

export interface OwnerDecision extends EntityBase {
  kind: 'owner-decision';
  project: ProjectId;
  number: string;                // "OD-K05"
  question: Md;
  concerns: Md;
  tasks: EntityId[];
  recommendation?: Md;
  state: 'open' | 'decided';
  /** ADRs, records and documents that decided it. An ADR is here exactly when the OD is in its
   *  Adr.concludes; how each entry was read is in `decidedByLinks`. */
  decidedBy?: EntityId[];
  /** One per `decidedBy` entry, in the same order (see DeciderVia). */
  decidedByLinks?: { id: EntityId; via: DeciderVia[]; confidence: Confidence }[];
  addedIn?: { t: Time; commit: string; pr?: EntityId };
  removedIn?: { t: Time; commit: string; pr?: EntityId };   // left the open table
  present: boolean;              // row in a register table at HEAD (open or 已决定)
  /** 'stated': no register holds it; a data file, or the front matter of a record or an ADR, says it was decided. */
  stateSource?: 'table' | 'decided-table' | 'prose' | 'history' | 'stated';
  decidedDay?: Day;
  decidedText?: Md;
  stateHistory?: { t: Time; commit: string; pr?: EntityId; state: string }[];
  /** Decided ODs: the last version of the row in the open table (git history), where `question`,
   *  `concerns`, `tasks` and `recommendation` were read when the current page no longer has them. */
  fromRow?: SourceRef;
  /**
   * A decision of a switched project (koine/0.3/A05/T02 D3): T57's `seq`, who answered it (`decision.answer`'s
   * `answered_by`), and the stage (`x.y`) whose register holds it, from the place of whose status page its cells' links
   * are written (koine/0.4/A05/T04; an older bundle has no `stage`).
   */
  ledger?: LedgerMark & { answeredBy?: string; stage?: string };
}

/**
 * Evidence that an ADR, record or document decided an owner decision (OwnerDecision.decidedByLinks,
 * Adr.concludesLinks):
 * - 'front-matter': the ADR's YAML `concludes` lists it;
 * - 'adr-text': the ADR's own text concludes it ("对 OD-K14 作出结论", "结案 OD-K03",
 *   "OD-K06、OD-K09、OD-K10 按决策 14 结案", "OD-U01、OD-U04、OD-U05 由决定 5 回答");
 * - 'adr-mentions': the ADR names the OD elsewhere, with no phrase read as concluding it;
 * - 'register': the status page says so: a `### 已决定` row (结论, 记入), or the 待负责人决定
 *   intro clause naming one ADR, pairing them "分别", or linking where the deletion is noted;
 * - 'record': a record the PR that removed the row added says so: for an ADR, one clause names
 *   both with 作出结论 / 结案 / 决定 / 回答 ("OD-K12 已由 ADR-0020 作出结论"); a record that resolves the OD;
 * - 'same-pr': added by the PR that removed the row (with 'adr-mentions', or a record that only
 *   names the OD).
 * An ADR is a decider only with one of 'front-matter', 'adr-text', 'register', 'record', or with
 * 'adr-mentions' + 'same-pr' when nothing else names an ADR; an ADR the page names only in a list
 * of several ADRs for several ODs (no "分别") needs 'adr-mentions' or 'record' too. Confidence:
 * 'high' for 'front-matter', 'adr-text', a `### 已决定` row, or two of 'register', 'record' and
 * 'adr-mentions' (such a listed clause does not count as 'register' here); 'medium' for one of
 * 'register' or 'record'; 'low' otherwise (the 'same-pr' fallback, a record that only names the OD).
 */
export type DeciderVia = 'front-matter' | 'adr-text' | 'adr-mentions' | 'register' | 'record' | 'same-pr';

export type RecordKind =
  | 'start' | 'batch' | 'close' | 'stop' | 'decision' | 'plan-change' | 'single' | 'owner-pause' | 'founding'
  | 'instantiation' | 'checkpoint' | 'sample' | 'maintenance' | 'review' | 'reply' | 'directive' | 'step' | 'integration'
  | 'ledger' | 'evidence';

export type RecordField =
  | 'kind' | 'date' | 'task' | 'tasks' | 'batch' | 'criteria' | 'progress' | 'closes' | 'prs' | 'merges'
  | 'artifacts' | 'adrs' | 'findings' | 'resolves' | 'baseline' | 'denominators'
  | 'projects' | 'tag' | 'commit' | 'sample' | 'event';

/**
 * A history record. One with front matter (`fromFrontMatter`) is read from it only: a field below is what
 * its key says, and a key it does not write is none (ADR-0081 decision 1), but the reading aids marked
 * "text", which are shown as written and which nothing is derived from. A frozen record without front
 * matter has the old reading's fields (extractor/old-reading/).
 */
export interface HistoryRecord extends EntityBase, Partial<DocFields> {
  kind: 'record';
  project?: ProjectId;
  dir: string;                    // directory under progress/history
  day?: Day;
  dayEnd?: Day;
  recordKind: RecordKind;
  task?: EntityId;                // primary task (or milestone)
  tasks: EntityId[];              // all tasks named in the header
  batch?: number;
  checked: string[];
  unchecked?: number;
  progress: Record<string, string>;
  closes: boolean;
  /** The PRs of its work: `prs`. A frozen record without front matter has every PR it names. */
  prs: EntityId[];
  /**
   * Text: PRs the record names with their repository or links, none of them its own (`prs`, `budgetPrs`,
   * `addedBy`): baselines, rebases, citations, other batches' PRs.
   */
  mentionedPrs?: EntityId[];
  merges: EntityId[];
  /** Commits named as the baseline: a start record's, or (front matter `baseline`, ADR-0081 decision 6) the commits a batch, close, stop, decision, plan-change or review record's readings, changes or reviews rest on. */
  baseline: EntityId[];
  artifacts: Artifact[];
  /** ADRs introduced or decided here (`adrs`), not plain citations. */
  adrs: EntityId[];
  /** Text: the other ADRs the record names or links (依据, 性质, running text). */
  citedAdrs?: EntityId[];
  findings: EntityId[];           // findings registered here (their Finding.sourceRecord is this record)
  resolves: EntityId[];           // findings/owner decisions resolved here
  /** `denominators`; `counts` (the figures of a 分母清单 item) are the old reading's, of a record without front matter. */
  denominators?: Record<string, { total?: number; text?: Md; counts?: number[] }>;
  // The keys of ADR-0081 (S01 of the 0.3 target scope) that no field above holds, read from the front
  // matter as written (koine's docs/governance/metadata.md#历史记录). A key the record does not write
  // is absent: none, never 0 or an empty list, and nothing of it is inferred from the text (ADR-0081
  // decision 1; the readings that switch to the fields are koine/0.3/A02/T01's). A value of the wrong
  // shape is not read, the whole key, and nothing here reports it: the gate does (extractor/record-gate.ts),
  // only on a record whose file name's day is SPEC_GATE_FROM or later: `spec-record-value` checks all
  // of its NEW_KEYS when a commit adds or changes any line of the record, `spec-record-declaration`
  // checks artifact_rows and artifact_sha256 (and DD-206 the findings of absorbs, rejects and defers)
  // when a commit adds or changes a line of that key; an older record's value is dropped without a
  // diagnostic.
  /**
   * `criteria_reopened` of a plan change: the criteria of a task it reopens, whose ticks count again only when a batch after
   * `afterBatch` makes them (docs/governance/metadata.md#计划变更的判据重开).
   */
  criteriaReopened?: { task: EntityId; afterBatch: number; criteria: string[] }[];
  /** `criteria_others`: the criteria of other tasks the record ticks, as criterion references (`<task>#Dn`; decision 9). */
  criteriaOthers?: EntityId[];
  /** `budget_used`: the task's budget used after this batch, in the unit of its budget cell's first clause (decision 10). */
  budgetUsed?: number;
  /** `budget_prs`: the PRs of this batch that count against the budget (decision 11; `koine#n` as `casxi-build#n`). */
  budgetPrs?: EntityId[];
  /** `gate_runs_used`: the task's full gate runs used after this batch (decision 12). */
  gateRunsUsed?: number;
  /** `artifact_rows`: path of a data file of `artifacts` → its number of data rows (decision 13). */
  artifactRows?: Record<string, number>;
  /** `artifact_sha256`: path of a data file of `artifacts` → the SHA-256 of the whole file (decision 13). */
  artifactSha256?: Record<string, string>;
  /** `absorbs`, `rejects`, `defers`: the findings absorbed, rejected or deferred (decision 14). */
  absorbs?: EntityId[];
  rejects?: EntityId[];
  defers?: EntityId[];
  /** `batches`: batch number → the criterion keys that batch is to tick, `[]` for a batch that ticks none (decision 15). */
  batchPlan?: Record<string, string[]>;
  /** `review_limits`: batch number → the review rounds (`role: review`) that batch may have (koine/0.4/A01/T01 D3; no key of ADR-0081). */
  reviewLimits?: Record<string, number>;
  /** `reviews`: one item per review report (decision 16). */
  reviews?: RecordReview[];
  /** `result`: the verification result of a close (or single) record (decision 17). */
  result?: Result;
  /** `answers`: the numbers of the owner's answers the record rests on (decision 18; ADR-0122). */
  answers?: string[];
  /** `commands`: the numbers of the owner's signed commands that led to it (ADR-0122). */
  commands?: string[];
  /** Counters of the criteria line that the text ties to no criterion ("…，冻结句清单完成 9/93");
   *  the join moves those whose total is exactly one criterion's denominator into `progress`. */
  looseProgress?: string[];
  /** The record's own statement of PR budget use: "预算：M（≤2 PR），用 2 个", "这是预算 3 个 PR 中的
   *  第 2 个", "合计按 1 个 PR 计，已用完" (see Task.budgetUse). */
  budgetStated?: { used: number; limit?: number; text: Md };
  addedBy?: EntityId;             // casxi-build PR that added the file
  addedAt?: Time;
  amendedBy: EntityId[];
  fromFrontMatter: boolean;
  confidence: 'front-matter' | 'high' | 'medium' | 'low';
  fieldConfidence?: Partial<Record<RecordField, 'front-matter' | 'high' | 'medium' | 'low'>>;
  /** Criteria ticks this record states outside its TS-09 criteria line (see Criterion.checked.via). */
  ticks?: {
    task: EntityId; keys: string[]; line: number; in: 'this' | 'start';
    from: 'section-line' | 'start-results' | 'line-note' | 'close-summary';
    confidence: Confidence;
  }[];
  /** Finding → task, when the record registers findings in per-task sections. */
  findingTasks?: Record<EntityId, EntityId>;
  /** Start records: the entries of the front matter `context` key, in the order written. */
  context?: ContextEntry[];
  fileDay?: Day;                  // date in the file name
  slug?: string;                  // file name without the date and .md
  nature?: string;                // first clause of 性质 / 类型
  criteriaLine?: number;          // line of the TS-09 criteria line
  criteriaState?: 'checked' | 'unchecked' | 'unchecked-uncounted';
  projects?: ProjectId[];         // founding / instantiation
  tag?: string;                   // checkpoint: `<repo>@<tag>`
  commit?: EntityId;              // checkpoint: tagged commit
  sample?: string;                // sample: model as written
  event?: 'ordered' | 'arrived' | 'unboxed';
  addedCommit?: string;           // casxi-build commit that added the file (full SHA)
}

/**
 * One item of a record's `reviews` key (ADR-0081 decision 16), as written: `commit` and `pr` with
 * `koine` named `casxi-build`, as everywhere in the bundle; `draftSha256` is `draft_sha256`.
 */
export interface RecordReview {
  round: number;
  role: string;
  lens?: string;
  commit?: EntityId;
  draftSha256?: string;
  verdict: string;
  sha256: string;
  pr?: EntityId;
}

/**
 * One entry of a start record's `context` key (the 上下文条目 of koine's docs/governance/metadata.md):
 * a koine path, or `<repository>@<commit>:<path>` (koine's own files pinned this way as
 * `koine@<commit>:<path>` or `casxi-build@<commit>:<path>`), followed by `#` and a heading anchor, or
 * by `:<line>` or `:<first>–<last>` (`-` too) instead. A leading `./` of the path is dropped.
 */
export interface ContextEntry {
  /** The entry as written. */
  entry: string;
  /** Repository key (koine is `casxi-build`). */
  repo: string;
  /** The commit the entry names. */
  rev?: string;
  path: string;
  anchor?: string;
  /** The lines the entry names instead of an anchor (the same line twice for one line). */
  line?: number;
  endLine?: number;
}

/**
 * The front matter fields of a research, architecture, governance or product document (koine's
 * docs/governance/metadata.md#研究架构治理与产品), as written; a `koine@` commit of `baseline` is
 * named under the repository key `casxi-build`, as everywhere in the bundle.
 */
export interface DocMetadata {
  kind?: string;
  date?: Day;
  baseline?: EntityId[];
  codes?: string[];
  lifecycle?: string;
  successor?: string[];
  projects?: string[];
}

export type DocKind =
  | 'stage-plan' | 'project-plan' | 'target-scope' | 'roadmap' | 'status' | 'progress' | 'adr'
  | 'record' | 'proposal' | 'research' | 'architecture' | 'governance' | 'product' | 'template'
  | 'migration' | 'archive' | 'data' | 'readme' | 'other';

/**
 * docs/proposals/* metadata (sources/records.ts): `task`, `batch`, `criteria` and `decided_by` of its front matter
 * (koine's docs/governance/metadata.md, 提案), none when it does not write them; `tasks` is its one task. The id is its
 * title's, else its front matter's, and the family its file name's (cas-*.md) or its id's (SYS-…).
 */
export interface ProposalInfo {
  id?: string;                    // CAS-CTX-001, SYS-WAIT-001
  family: 'cas-record' | 'sys-feature' | 'other';
  task?: EntityId;
  tasks: EntityId[];
  batch?: number;
  criteria: string[];
  decidedBy?: EntityId[];         // decided_by
}

/**
 * Any Markdown document. In the bundle every Doc has kind 'doc': history records and ADR files are
 * HistoryRecord / Adr entities carrying DocFields ('record' and 'adr' stay in the union for parser
 * output before the join).
 */
export interface Doc extends EntityBase, DocFields {
  kind: 'doc' | 'record' | 'adr';
  proposal?: ProposalInfo;
  /** Research, architecture, governance and product documents with front matter: its fields. */
  fields?: DocMetadata;
}

export interface PullRequest extends EntityBase {
  kind: 'pr';
  repo: string;
  number: number;
  branch?: string;
  /**
   * The merge commit's committer time, the only merge time git has. A pull request merged by the merge
   * queue has its merge commit made when the queue builds its group, so this is when it entered the
   * queue, some minutes before GitHub's merge time; its Los Angeles day (the day the timeline files it
   * under) can be the day before (DD-349).
   */
  mergedAt?: Time;
  mergeCommit?: string;
  files?: string[];               // casxi-build: changed paths
  tasks: EntityId[];              // tasks inferred from branch, title, records
  records: EntityId[];            // casxi-build: history records added; components: records naming the PR
  url: string;
  /** Where the title came from: first merge-body line, squash subject, oldest branch commit (empty body). */
  titleFrom?: 'body' | 'subject' | 'branch-commit' | 'branch';
}

export interface Commit extends EntityBase { kind: 'commit'; repo: string; sha: string; t?: Time; url: string; pr?: EntityId }
export interface Tag extends EntityBase {
  kind: 'tag'; repo: string; name: string; sha: string; t?: Time; url: string;
  annotated?: boolean;
  object?: string;                // tag object SHA (annotated tags)
  onMain?: boolean;               // tagged commit reachable from the head that was read
}

export interface Stage extends EntityBase {
  kind: 'stage';
  key: string;                    // "R03"
  goal: Md;                       // 交付目标
  start: Md;                      // 仓库启动/依赖
  acceptance: Md;                 // 验收边界
  work: Work;
  result: Result;
  evidence: Md;
  versions: EntityId[];           // versions that carry it
  legacyKey?: string;             // M00–M06 on the earliest progress/README.md versions
  resultText?: Md;
  statusHistory?: StatusChange[];
}

export interface Capability extends EntityBase {
  kind: 'capability' | 'interface'; key: string; text: Md; group?: string;
  /** Capabilities: 验收落点与归属 / 依赖与验收落点; interfaces: 最迟确定阶段. */
  acceptance?: Md;
}

export interface ScopeItem extends EntityBase {
  kind: 'scope-item';
  project: ProjectId;
  name: string;                    // 「名称」
  /** The version it belongs to: krepi's entries the version of their page (ADR-0052 decision 10); else its only version. */
  version?: EntityId;
  text: Md;
  prerequisites: Md[];
  versions?: EntityId[];           // every version it lands in
  code?: string;                   // kalyx, kosmo, koine, kyto and krepi codes
  landing?: Md;                    // 落点 as written
  status?: Md;                     // 状态 as written (krepi, kyto)
  covers?: Md;                     // requirements covered
  domain?: string;                 // code domain (kosmo, kyto, krepi)
  instantiatedAs?: EntityId[];     // milestones/tasks that instantiate it
  /**
   * 'code': a code under the items (krepi since ADR-0052: 「名称」 items carry codes, listed in
   * plans/krepi-target-codes.md). Top-level entries (items, and the kalyx, kosmo, koine and kyto
   * codes) have none.
   */
  level?: 'code';
  /** krepi codes: the items they hang on (所挂条目). */
  items?: EntityId[];
  /** krepi codes: 所挂条目 as written when it names no item ("每版例行（证明工程与声明）"). */
  attachedText?: Md;
  /** krepi codes: 验证等级 (A0–A4, ADR-0019 tiers). */
  assurance?: string;
  /** krepi, kosmo and kyto codes: the research section that defines the code (the link of the code cell). */
  research?: { path: string; anchor?: string };
  /** krepi's and kyto's entries: every code they carry, in any part (their 代码 cell). */
  codes?: EntityId[];
  /** krepi items: the 代码 cell by part (本版, 先行部分 and 余部 in a version; 浮动, 待定, 不排 in none). */
  codeParts?: ScopeCodePart[];
  /**
   * The three cells and the entry references as the spec's 三格的文法 writes them (koine/0.3/A02/T00 D1;
   * docs/governance/metadata.md): a cell written so, as a whole, is read into its field here; a cell that
   * is not leaves its field out (OD-D319 question 4). `versions`, `instantiatedAs` and `prerequisites` above
   * are given by these cells only (koine/0.3/A02/T01).
   */
  cells?: ScopeCells;
}

export interface ScopeCodePart {
  label: string;
  version?: EntityId;
  codes: EntityId[];
}

/** The cells of a target-scope entry read by 三格的文法; each field present only where its cell is written as the grammar says. */
export interface ScopeCells {
  /** The code catalogue's 落点 (L01–L06); kalyx's 整体落点 row (L09): its version and the code's notes. */
  landing?: LandingPart[];
  /** 各部分的落点 of the code's split row (L07, L08). */
  split?: LandingPart[];
  /**
   * A code's versions: the union of its split parts' where it has a split row, else its landing's. A split row
   * not written so gives none (not the landing's, which lists a subset: krepi's the versions its scale counts).
   * krepi's entries: the version of their page, then those of their code segments; kyto's entries: their lines'.
   */
  versions?: EntityId[];
  /** krepi's entry tables (L10): the 代码 cell by segment. */
  segments?: CodeSegment[];
  /** kyto's entry table (L11): the 落点 cell by line, 横握, 翻盖, 共用 in the order written. */
  lines?: { line: string; parts: LandingPart[] }[];
  /** kyto's entry table (L11): the codes of its 代码 cell. */
  codes?: EntityId[];
  /** 状态 (L10, L11): the instantiation state. */
  state?: string;
  /** 前提 (L11) and 前提与待决定 (L10), by clause. */
  prerequisites?: PrerequisiteClause[];
  /** krepi's code catalogue (L01): 所挂条目 when it is entry references. */
  attached?: EntryRef[];
  /** The entry cell (L10): the former names its “（原名「X」）” registers. */
  aliases?: string[];
}

/** One item of a landing: a version, a range, “之后”, “起”, a landing word, a version with a position word, 并入 or “—”. */
export interface LandingItem {
  kind: 'version' | 'range' | 'after' | 'from' | 'word' | 'position' | 'merged' | 'none';
  /** As written. */
  text: string;
  /**
   * The version rows it lands in, in the version table's order: a version, a version with a position word; a
   * range and “起” expanded over the table (“之后” rows left out); “x.y 之后” its row when the table has one.
   * None for a landing word, 并入, “—”, and a version the table has no row for.
   */
  versions: EntityId[];
  /** The landing word, or the position word after the version. */
  word?: string;
  /** 并入: the codes merged into. */
  merged?: EntityId[];
}

/** One part of a landing cell (“（线 ）头：部分名（括注）”); a cell without parts is one part without a name. */
export interface LandingPart {
  /** kyto's line the part starts with. */
  line?: string;
  items: LandingItem[];
  /** The part name, its notes removed. */
  name?: string;
  /** The versions of its items. */
  versions: EntityId[];
  /** Instantiation ids of its notes, ranges expanded. */
  instantiatedAs?: EntityId[];
  /** 前提： of its notes: a code or an entry reference. */
  prerequisites?: CellRef[];
  /** krepi's split codes: the attached entries, each with its relative position. */
  entries?: EntryRef[];
  /** krepi: marked 〔表外〕. */
  outside?: true;
}

/** An entry reference, “项目（ 目标全集）（ 版本）「名称」”, names written together sharing the prefix. */
export interface EntryRef {
  project: ProjectId;
  /** Written with 目标全集. */
  scope?: true;
  /** The version written: where it belonged when written, not checked. */
  version?: string;
  names: string[];
  /** `scope:<project>:<name>` of each name. */
  ids: EntityId[];
  /** The part after it (“的翻盖部分”: 翻盖). */
  part?: string;
  /** The relative position after it (本版, 先行, 余部, 浮动, 待定; OD-D552). */
  position?: string;
}

/** A reference written in a cell, with the entities it names (none for a path, link or pinned citation). */
export interface CellRef {
  text: string;
  ids: EntityId[];
}

/** One clause of a prerequisite cell. */
export interface PrerequisiteClause {
  /** The label it starts with (“第一段：”). */
  label?: string;
  text: string;
  /**
   * Its references: after 前提： a prerequisite, after 见 a reference to see; an entry reference or work id
   * without a relation word a mention (no relation), one followed by 以本条目为前提 a reverse prerequisite.
   */
  refs: (CellRef & { relation: '前提' | '见' | '反向' | '提及' })[];
  /** krepi's 前提与待决定: a decision still to take (“…时问：”, “…之内问：”, “要不要提问由…决定”). */
  pending?: true;
}

/** A segment of krepi's entry table 代码 cell: “段头：…”, its parts ；-separated. */
export interface CodeSegment {
  /** 本版, 先行部分, 余部 or a landing word. */
  head: string;
  parts: {
    /** The landing item the codes are in brackets after. */
    item?: LandingItem;
    /** The page's version for 本版, else the item's versions. */
    versions: EntityId[];
    /**
     * The codes, each with the brackets after it: its part name in this segment, its instantiation ids where a
     * bracket is those (each 、-separated piece an instantiation id, ranges expanded), or both, the part name's
     * bracket first (OD-D363).
     */
    codes: { code: EntityId; part?: string; instantiatedAs?: EntityId[]; outside?: true }[];
  }[];
}

export interface Sample extends EntityBase {
  kind: 'sample';
  project: ProjectId;
  basis: Md; quantity: Md; state: Md; records: EntityId[];
}

/**
 * The kinds of contract-type documents: a file named `contract.md`, `requirements.md`,
 * `specification.md` or `proof.md` anywhere in an implementation repository, and the repository's
 * `docs/architecture.md`.
 */
export type ContractDoc = 'contract' | 'requirements' | 'specification' | 'proof' | 'architecture';

/**
 * A component of a public implementation repository (extractor/lib/repos.ts), read at the head the
 * extractor reads there (not a component repository; see the note at the top): the directory that
 * holds one or more of the four file names (`docs/domains/memory/page-tables`, named by its last
 * segment), or the repository-level component `architecture`, the file `docs/architecture.md`.
 * Within one repository a later component (by path) whose name an earlier one has is named by its
 * path instead (warning `component-name-duplicate`). The text is not in the bundle: read it at
 * `src.sha` through git.
 */
export interface Component extends EntityBase {
  kind: 'component';
  project: ProjectId;
  repo: string;
  name: string;
  /** The directory, or `docs/architecture.md` for `architecture`. */
  path: string;
  /** krepi: the domain, for a directory `docs/domains/<domain>/<component>`. */
  domain?: string;
  /** Its files, in the order contract, requirements, specification, proof, architecture. */
  documents: ComponentFile[];
  /** Its sections (Section ids), file by file in `documents` order, each file's by line. */
  sections: EntityId[];
}

export interface ComponentFile {
  path: string;
  doc: ContractDoc;
  bytes: number;
  sha256: string;
}

/**
 * A section of a contract-type document: an ATX heading of any level with the lines it governs,
 * from the heading line to the line before the next ATX heading of the same or a higher level, else
 * to the last line (as the slice command reads a heading anchor where every heading of the file is
 * an ATX line; sources/contracts.ts). `title` is the heading's plain text;
 * `bytes` the UTF-8 bytes of those lines, each with its newline; `src` the repository, path, the head
 * read, the lines and the anchor (GitHub's, `-1`, `-2` for repeats).
 */
export interface Section extends EntityBase {
  kind: 'section';
  project: ProjectId;
  component: EntityId;
  doc: ContractDoc;
  depth: number;
  anchor: string;
  line: number;
  endLine: number;
  bytes: number;
  src: SourceRef;
}

export type Entity =
  | Project | Version | Checkpoint | Milestone | Task | Criterion | Adr | Decision | Finding
  | OwnerDecision | HistoryRecord | Doc | PullRequest | Commit | Tag | Stage | Capability | ScopeItem | Sample
  | Component | Section;

/**
 * Typed relation. Directions:
 * - `sequence` runs from the earlier version (or frozen predecessor project, e.g. `system`) to the later one;
 * - `depends`, `criterion-prereq`, `version-prereq` and `locks` run from the waiting or locking side
 *   to its prerequisite (`criterion-prereq` starts at a criterion id or a task id);
 * - `handoff` runs from the task whose 不含 names `to`;
 * - `cross-ref` runs from the mentioning task (or scope item) to the mentioned id; with `supplies`
 *   from the supplier to the consumer;
 * - `targetScope` `version-prereq` runs from the waiting scope item to its prerequisite (scope item,
 *   task or milestone); its version summary goes from the waiting item's last version to the
 *   prerequisite's first (an item may land in several versions);
 * - `adr` runs from the ADR that states the relation (label = AdrRelationType) to its target;
 * - `delivers` ADR → criterion, `concludes` ADR → owner decision, `basis` ADR → record/proposal.
 * Edges are deduplicated on (from, to, kind, label for `adr`, aggregate, targetScope), so a target-scope
 * version summary never merges with a task-level one; edges whose endpoints are not entities
 * (archived namespaces such as system/M17/T03) are dropped by the join. `concludes` edges follow
 * Adr.concludes (structured only from front matter or a `### 已决定` row; how each was read in
 * Adr.concludesLinks).
 *
 * `structured` is true when read from a table cell, a dependency column, front
 * matter or git, or from a clause written in a fixed grammar (the 配对与外部前提 cell, the prerequisite
 * clauses of the target scopes); false for a mention of an ID in running text (`cross-ref`).
 * What a task or criterion waits on or locks comes from the prerequisite tables only (T06, T07 of
 * docs/governance/metadata.md; koine/0.3/A02/T01), whatever its row says of an ID it names.
 * Cross-project edges of plans archived with their project (kyma 0.1) into live projects are not
 * emitted: the archived ids are void.
 */
export interface Edge {
  from: EntityId;
  to: EntityId;
  kind: EdgeKind;
  label?: Md;
  structured: boolean;
  src?: SourceRef;
  /** Derived version-level summary of `count` task/criterion-level edges of this kind between two
   *  versions of different projects (`structured` of them from tables); label "判据级前提 ×15（表格 4）". */
  aggregate?: { count: number; structured: number };
  /** `version-prereq` from a timing clause of the 配对与外部前提 cell: `X 期间` ('during'), `X 后段`
   *  ('late': the later part of X, i.e. its last checkpoint), `X 门前后` ('around': around X's gate).
   *  They say when the version runs, not what it waits for (concurrency, not a prerequisite). */
  timing?: 'during' | 'late' | 'around';
  /** `cross-ref` read from a 消费方 table (kosmo 0.1 跨项目时点): `from` (the table's own landing task,
   *  criterion or version) supplies `to` (the consumer); the label says what and by when. Not a
   *  prerequisite of the consumer. */
  supplies?: true;
  /** Read from a target-scope document (plans/<p>-target-scope.md: 前提 cells, the krepi 跨项目条目
   *  table), or a version summary of such edges: planned intent for versions not yet instantiated. */
  targetScope?: true;
  /** 未满足时 of the prerequisite table (T06) row the edge is read from, as written: what the plan says
   *  happens while the prerequisite is not met (no fact is read from it). */
  unmet?: Md;
  /** The krepi 跨项目条目 table (T36): the entry references of the row's krepi 落点 cell written as 三格的文法
   *  writes them (koine/0.3/A02/T00 D1): the edge starts at one of them. */
  entries?: EntryRef[];
}

export type EdgeKind =
  | 'depends'          // 验收依赖 (task → prerequisite task)
  | 'criterion-prereq' // 判据级前提 (a criterion of `from` waits on `to`)
  | 'handoff'          // `to` is named in from's 不含 cell (work handed to `to`)
  | 'cross-ref'        // other cross-project mention in a task row cell
  | 'pairs'            // version pairing (配对)
  | 'version-prereq'   // version-level prerequisite (前提, 锁定, 门在…之后); with `timing` a timing clause
                       // (期间, 后段, 门前后); with `targetScope` a target-scope 前提 between scope items
  | 'locks'            // krepi locks a kalyx tag
  | 'sequence'         // successive versions of one project / frozen predecessor
  | 'adr'              // ADR relation; label holds the AdrRelationType
  | 'delivers'         // ADR delivers a task criterion (交付 … D3–D5)
  | 'concludes'        // ADR concludes an owner decision (结案 OD-K03)
  | 'basis'            // ADR cites a record or proposal in 依据
  | 'mentions';        // document mentions an entity (only the backlink index uses these)

/** One change event on the time axis. All are derived from git; none is hand-written. */
export interface ChangeEvent {
  id: string;
  t: Time;
  day: Day;
  commit: string;
  pr?: EntityId;
  /** The original id when `entity` is a stand-in (an archived-namespace id shown as its frozen version or project). */
  subject?: EntityId;
  project?: ProjectId;
  kind:
    | 'task-status' | 'milestone-status' | 'task-added' | 'task-removed'
    | 'finding-added' | 'finding-removed' | 'finding-state'
    | 'od-added' | 'od-removed'
    | 'adr-added' | 'adr-amended'
    | 'record-added'
    | 'plan-changed' | 'version-instantiated' | 'checkpoint-tagged'
    | 'component-pr' | 'tag';
  entity: EntityId;
  from?: string;
  to?: string;
  title: string;
  /** Why a row vanished (renumbering hint, id-migration plan), or other context. */
  note?: Md;
  /**
   * Task events that are the task's start or close (the 开工 / 关闭 counts): 'task-started' on the
   * first change to IN PROGRESS or COMPLETE (to BLOCKED when a start record of the task was added by
   * then; an owner pause of a task that never started is not a start), 'task-closed' on the first
   * change to COMPLETE. A row first listed already IN PROGRESS or COMPLETE (同日补登) counts when a
   * record of the task was added in the same commit; rows listed without one (history imports,
   * renumberings) do not.
   */
  marks?: ('task-started' | 'task-closed')[];
}

export interface Diagnostic {
  level: 'error' | 'warning' | 'info';
  code: string;                    // stable code, e.g. "table-header-drift"
  message: string;
  src?: SourceRef;
}

export interface RepoInfo {
  key: string;                     // "casxi-build", "krepi", …
  owner: string;
  name: string;
  visibility?: 'public' | 'private';
  head: string;                    // full SHA read
  headTime?: Time;
  ref: string;                     // ref that was read, e.g. "origin/main"
  url: string;                     // https://github.com/<owner>/<name>
}

/**
 * The keys of the table spec a bundle carries (Core.ids): those of the identifier grammar (shared/ids.ts IdKeys), and
 * the founded projects of the project key table (主线字母 not "—", OD-D356), in its order (extractor/lib/projects.ts),
 * from which the site configures the projects it draws (shared/config.ts configureProjects). A bundle written before
 * koine/0.3/A02/T02 has no `founded`: the site then draws the projects with a style of their own as founded.
 */
export interface BundleIds extends IdKeys {
  founded?: ProjectId[];
}

/** data/core.json */
export interface Core {
  schema: 1;
  generatedAt: Time;
  repos: RepoInfo[];
  entities: Entity[];               // everything except document text
  edges: Edge[];                    // all non-'mentions' edges
  diagnostics: Diagnostic[];
  /** The repository keys, finding prefixes, decision letters and staged projects of the table spec at the
   *  commit read (shared/ids.ts `configureIds`), and its founded projects; absent when the commit's metadata.md gives
   *  no key tables. */
  ids?: BundleIds;
  /** The ledger export read for the switched projects (koine/0.3/A05/T02 D3); absent when none is switched. */
  ledger?: LedgerInfo;
  /** The periodic review of the ledger whose diagnostics are among `diagnostics`; absent when the run was given none. */
  ledgerReview?: LedgerReview;
  /** Where the values come from; absent from a bundle extracted before koine/0.3/A02/T01 batch 3, of which nothing follows. */
  origins?: Origins;
  /** Only in docs/board.json (extractor/board-file.ts): the task counts, summed, of the versions of the projects in progress that are not among its entities. */
  others?: StatusCounts;
}

/**
 * Where a value comes from (koine/0.3/A02/T01 D4): a front matter field (`field`), a column or a fixed cell of a table, a data
 * file or a place the rules fix, as a heading, a numbered item or a labelled line (`column`), the ledger export or its events
 * (`ledger`), computed from other values, from git or a path, an initial one too (`derived`), or read from wording by the old
 * reading (`old`; extractor/old-reading/).
 */
export type Origin = 'field' | 'column' | 'ledger' | 'derived' | 'old';

/**
 * The origins of the values (shared/origins.ts reads them, and says in `FIELDS` what each field is). A field `default` does not
 * name for the kind has none: a text shown as written (`text`), or what the entity is and how it was read.
 */
export interface Origins {
  /** The value fields of each kind, with the origin a value has unless `except` lists it. */
  default: Partial<Record<EntityKind, Record<string, Origin>>>;
  /** The kinds of edges, likewise; an aggregate (`Edge.aggregate`) is `derived`. */
  edges: Partial<Record<EdgeKind, Origin>>;
  /** The fields of each kind that hold a text as written: its source is the entity's `src`. Absent before batch 4. */
  text?: Partial<Record<EntityKind, string[]>>;
  /** The values whose origin is another: the ids with the same fields together; an edge is `<kind> <from> → <to>`, its field `edge`. */
  except: { fields: Record<string, Origin>; ids: string[] }[];
  /** The calls of the old reading, by function, reason and, for `not-switched`, project (the counts of the info `old-reading`). */
  old: { name: string; reason: string; project?: string; calls: number; files: number }[];
}

/** data/backlinks.json: entity → documents/entities mentioning it (with line numbers). Scope items,
 *  which have no id in prose, are mentioned by their 「名称」 (not on their own row). A document
 *  that links to another at a koine commit (`koine@<commit>:<path>`, a GitHub link at a commit)
 *  carries that commit as written (`commit`). */
export interface Backlinks {
  [target: EntityId]: { from: EntityId; line?: number; commit?: string }[];
}

/** data/timeline.json */
export interface Timeline {
  commits: { sha: string; t: Time; pr?: EntityId; title: string }[];   // casxi-build first-parent, oldest first
  events: ChangeEvent[];                                              // oldest first
  /** Daily cumulative task counts per version, for burn-up charts. */
  burnup: Record<EntityId, { day: Day; total: number; complete: number; inProgress: number; blocked: number }[]>;
}

/** data/docs/<shard>.json: document text, keyed by doc id. */
export interface DocShard { [docId: EntityId]: string }

/**
 * A prebuilt search document, in a search shard (data/docs/search-<name>.json, a JSON array; the site
 * builds the index in a worker). Criteria have no document of their own (their text is folded into
 * their task's), nor have sections (their titles are folded into their component's); `project` is
 * omitted for entities (the site reads it from core.json); entity fields and document text share one
 * document. A bundle written before the shards has them all in data/search.json, an array.
 */
export interface SearchDoc { id: EntityId; kind: EntityKind; title: string; project?: ProjectId; text: string }

/** One search shard in data/search.json (extractor/search-shards.ts); `bytes` and `sha256` as in manifest.json. */
export interface SearchShardEntry {
  /** Path in the bundle: `docs/search-<name>.json`. */
  file: string;
  /** Its group: a stage (`koine@0.3`), `adr-NN`, `pr`, `nostage` or `other`. */
  group: string;
  /** Of a group split by kind: the kind. */
  kind?: EntityKind;
  /** Of a kind split by hash: [i, k]. */
  part?: [number, number];
  /** Of a stage's group: the stage's phase. */
  phase?: Exclude<Phase, 'future'>;
  docs: number;
  bytes: number;
  sha256: string;
}

/** data/search.json: the search shards, in the order the site fetches them, and their byte limit. */
export interface SearchManifest { schema: 1; limit: number; shards: SearchShardEntry[] }
