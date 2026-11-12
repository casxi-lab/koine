// Data contract between the extractor (extractor/) and the site (src/).
//
// The extractor reads casxi-build and the component repositories at fixed commits and writes a
// bundle of JSON files (see Bundle). Every fact carries the source it was read from, so the site
// can link to the exact document, line and commit. Nothing in the bundle is hand-curated: the only
// configuration is presentation (project colours and order) in shared/config.ts.

/** Project keys. Frozen and archived predecessors are projects too, shown as frozen lanes or nodes. */
export type ProjectId =
  | 'krepi' | 'kalyx' | 'kosmo' | 'kyto'           // active projects with stage plans
  | 'system' | 'cas' | 'kyma'                      // frozen / archived (casxi-system, casxi-cas, kyma)
  | 'kamp' | 'krino' | 'kyklo'                     // repositories without plans (ADR-0029)
  | 'build';                                       // casxi-build itself (governance, maintenance)

export type Work = 'PLANNED' | 'IN PROGRESS' | 'BLOCKED' | 'COMPLETE' | 'CANCELLED';
export type Result = 'NOT RUN' | 'PASS' | 'FAILED' | 'QUALIFIED';

/** Derived display state of a version or other aggregate. */
export type Phase = 'done' | 'active' | 'planned' | 'future' | 'frozen';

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
  | 'finding' | 'owner-decision'      // 发现登记 rows (KD-, CD-, UD-, MD-) and 待负责人决定 rows (OD-…)
  | 'record'                          // progress/history/** record
  | 'doc'                             // any other Markdown document
  | 'pr' | 'commit' | 'tag'
  | 'stage'                           // R00–R06
  | 'capability' | 'interface'        // CAP-01–23, IF-01–…
  | 'scope-item'                      // target-scope entry (「名称」) not yet instantiated
  | 'sample';                         // kyto 样件登记 rows

/**
 * Entity identifiers (also the URL key after /e/):
 * - project `krepi`; version `krepi@0.1`; checkpoint `krepi@v0.1.0-dev.1`
 * - milestone `krepi/0.1/F00`; task `krepi/0.1/F00/T02`; criterion `krepi/0.1/F00/T02#D3`
 * - ADR `ADR-0036`; decision `ADR-0036#15` (decision numbers, or `ADR-0037#D1-a` for lettered items)
 * - finding `KD-72`; owner decision `OD-K05`
 * - record and doc: repository path in casxi-build, e.g. `progress/history/krepi/2026-11-11-f04-t08-start.md`
 * - pr `casxi-build#336`, `krepi#43`; commit `krepi@540baf6` (short SHA, 7); tag `tag:kalyx/v0.1.0`
 * - stage `R03`; capability `CAP-13`; interface `IF-12`
 * - scope item `scope:krepi:CM5 板级支持`; sample `sample:<project>:<n>`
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
  state: 'active' | 'planned' | 'frozen' | 'archived' | 'repo-only';
  repo?: { owner: string; name: string; visibility?: 'public' | 'private'; archived?: boolean };
  currentVersion?: EntityId;
  versions: EntityId[];     // in order
  frozenAt?: { day: Day; ref?: string; adr?: EntityId };  // e.g. casxi-cas f2d2fba, ADR-0024
  successor?: ProjectId;    // system→krepi, cas→kalyx, kyma→kyto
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
  checkpoints: EntityId[];
  milestones: EntityId[];
  scopeItems: EntityId[];    // target-scope items assigned to this version
  tag?: EntityId;            // release tag when it exists
  stages: string[];          // R stages served (from the R-phase mapping)
  /** Raw pairing/prerequisite cell of the version table, if any (kosmo 配对与外部前提, and the new column). */
  relationsCell?: Md;
  counts?: StatusCounts;     // tasks by state (instantiated versions)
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
  tagged?: { sha?: string; day?: Day };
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
}

export interface Budget {
  raw: Md;
  size?: 'S' | 'M' | 'L' | 'XL';
  prLimit?: number;            // the first "≤N PR" figure
  prLimitText?: string;        // e.g. "≤4 PR（kyto）"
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
  adrs: EntityId[];            // ADRs introduced or decided by the task's records
  findings: EntityId[];        // findings registered by the task's records or attributed to it as source
  artifacts: Artifact[];
  active?: boolean;            // currently in an active slot (下一步)
  activeLabel?: Md;            // the 下一步 item text
  cancelled?: { day?: Day; successor?: Md };
}

export interface Criterion extends EntityBase {
  kind: 'criterion';
  task: EntityId;
  key: string;                 // "D3"
  text: Md;
  denominator?: { total?: number; text?: Md; record?: EntityId };  // from the start record (分母清单)
  checked?: { batch?: number; record: EntityId; day?: Day; prs: EntityId[] };
  progress: { record: EntityId; batch?: number; done: number; total: number; day?: Day }[];
}

export interface Batch {
  n: number;
  record: EntityId;
  day?: Day;
  kind: 'batch' | 'close' | 'stop' | 'decision';
  checked: string[];             // criteria keys ticked in this batch
  unchecked?: number;            // "本批未勾选（第 n 次）"
  progress: Record<string, string>;  // criterion key → "8/16"
  prs: EntityId[];
  merges: EntityId[];            // merge commits in implementation repos
  closes: boolean;
  findings: EntityId[];          // registered in this batch
}

export interface Artifact {
  repo: string;
  path: string;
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
}

export interface Adr extends EntityBase {
  kind: 'adr';
  number: number;
  day?: Day;
  decidedDays?: { from: Day; to: Day };
  statusText: Md;                // 状态 bullet as written
  status: 'accepted' | 'proposed' | 'superseded' | 'partially-superseded' | 'redirect';
  projects: ProjectId[];
  header: { label: string; value: Md }[];   // all header bullets in order
  relations: AdrRelation[];      // outgoing, from front matter or parsed 关系
  inbound: AdrRelation[];        // computed inverse (other ADRs pointing here)
  laterChanges?: Md;             // 后续变更 bullet
  decisions: EntityId[];
  delivers: EntityId[];          // task criteria ids
  concludes: EntityId[];         // owner decisions concluded
  basis: EntityId[];             // records and proposals cited in 依据
  pr?: EntityId;                 // PR that added it
  amendedBy: EntityId[];         // later PRs that changed the file
  fromFrontMatter: boolean;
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
}

export interface Decision extends EntityBase {
  kind: 'decision';
  adr: EntityId;
  key: string;                   // "15", "D1-a"
  group?: string;                // H3 group heading
  tag?: string;                  // 负责人已定 / 推荐默认 / 规则推出 / 读法 …
  text: Md;
  anchor?: string;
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
  ownerTasks: EntityId[];        // tasks named in 建议归属 (or 归属任务 column)
  sourceTask?: EntityId;         // task whose record registered it (来源 column, record front matter, or PR branch)
  sourceRecord?: EntityId;
  addedIn?: { t: Time; commit: string; pr?: EntityId };
  removedIn?: { t: Time; commit: string; pr?: EntityId };   // row deleted from the page
  present: boolean;              // still on the status page at HEAD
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
  decidedBy?: EntityId[];        // ADRs or records
  addedIn?: { t: Time; commit: string; pr?: EntityId };
  removedIn?: { t: Time; commit: string; pr?: EntityId };
  present: boolean;
}

export type RecordKind =
  | 'start' | 'batch' | 'close' | 'stop' | 'decision' | 'plan-change' | 'owner-pause' | 'founding'
  | 'instantiation' | 'checkpoint' | 'sample' | 'maintenance' | 'review' | 'reply' | 'directive'
  | 'ledger' | 'evidence';

export interface HistoryRecord extends EntityBase {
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
  prs: EntityId[];                // implementation PRs named in the record
  merges: EntityId[];
  baseline: EntityId[];           // commits named as the baseline (start records)
  artifacts: Artifact[];
  adrs: EntityId[];               // ADRs introduced/decided here
  findings: EntityId[];           // findings registered here
  resolves: EntityId[];           // findings/owner decisions resolved here
  denominators?: Record<string, { total?: number; text?: Md }>;
  addedBy?: EntityId;             // casxi-build PR that added the file
  addedAt?: Time;
  amendedBy: EntityId[];
  fromFrontMatter: boolean;
  confidence: 'front-matter' | 'high' | 'medium' | 'low';
}

export type DocKind =
  | 'stage-plan' | 'project-plan' | 'target-scope' | 'roadmap' | 'status' | 'progress' | 'adr'
  | 'record' | 'proposal' | 'research' | 'architecture' | 'governance' | 'product' | 'template'
  | 'migration' | 'archive' | 'data' | 'readme' | 'other';

export interface Doc extends EntityBase {
  kind: 'doc' | 'record' | 'adr';
  path: string;
  docKind: DocKind;
  headings: { depth: number; text: string; anchor: string; line: number }[];
  bytes: number;
  lastChanged?: { t: Time; commit: string; pr?: EntityId };
  created?: { t: Time; commit: string; pr?: EntityId };
  frontMatter?: Record<string, unknown>;
  contentShard: string;           // file name under data/docs/ holding the text
}

export interface PullRequest extends EntityBase {
  kind: 'pr';
  repo: string;
  number: number;
  branch?: string;
  mergedAt?: Time;
  mergeCommit?: string;
  files?: string[];               // casxi-build: changed paths
  tasks: EntityId[];              // tasks inferred from branch, title, records
  records: EntityId[];            // history records added
  url: string;
}

export interface Commit extends EntityBase { kind: 'commit'; repo: string; sha: string; t?: Time; url: string }
export interface Tag extends EntityBase { kind: 'tag'; repo: string; name: string; sha: string; t?: Time; url: string }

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
}

export interface Capability extends EntityBase { kind: 'capability' | 'interface'; key: string; text: Md; group?: string }

export interface ScopeItem extends EntityBase {
  kind: 'scope-item';
  project: ProjectId;
  name: string;                    // 「名称」
  version?: EntityId;              // assigned version
  text: Md;
  prerequisites: Md[];
}

export interface Sample extends EntityBase {
  kind: 'sample';
  project: ProjectId;
  basis: Md; quantity: Md; state: Md; records: EntityId[];
}

export type Entity =
  | Project | Version | Checkpoint | Milestone | Task | Criterion | Adr | Decision | Finding
  | OwnerDecision | HistoryRecord | Doc | PullRequest | Commit | Tag | Stage | Capability | ScopeItem | Sample;

/**
 * Typed relation. `structured` is true when read from a table cell, a dependency column, front
 * matter or git; false when derived from prose (a mention of an ID in running text).
 */
export interface Edge {
  from: EntityId;
  to: EntityId;
  kind: EdgeKind;
  label?: Md;
  structured: boolean;
  src?: SourceRef;
}

export type EdgeKind =
  | 'depends'          // 验收依赖 (task → prerequisite task)
  | 'criterion-prereq' // 判据级前提 (a criterion of `from` waits on `to`)
  | 'handoff'          // `to` is named in from's 不含 cell (work handed to `to`)
  | 'takes-over'       // `from` 承接 part of `to`
  | 'cross-ref'        // other cross-project mention in a task row cell
  | 'pairs'            // version pairing (配对)
  | 'version-prereq'   // version-level prerequisite (前提, 锁定, 门在…之后)
  | 'locks'            // krepi locks a kalyx tag
  | 'sequence'         // successive versions of one project / frozen predecessor
  | 'adr'              // ADR relation; label holds the AdrRelationType
  | 'mentions';        // document mentions an entity (only the backlink index uses these)

/** One change event on the time axis. All are derived from git; none is hand-written. */
export interface ChangeEvent {
  id: string;
  t: Time;
  day: Day;
  commit: string;
  pr?: EntityId;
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

/** data/core.json */
export interface Core {
  schema: 1;
  generatedAt: Time;
  repos: RepoInfo[];
  entities: Entity[];               // everything except document text
  edges: Edge[];                    // all non-'mentions' edges
  diagnostics: Diagnostic[];
}

/** data/backlinks.json: entity → documents/entities mentioning it (with line numbers). */
export interface Backlinks {
  [target: EntityId]: { from: EntityId; line?: number }[];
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

/** data/search.json: prebuilt search documents (the site builds the index). */
export interface SearchDoc { id: EntityId; kind: EntityKind; title: string; project?: ProjectId; text: string }
