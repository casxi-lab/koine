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
 *   - open-ended version rows: `kyto@0.2+` (version "0.2 起"), `kalyx@1.0+` (version "1.0 之后");
 *   - floating kosmo versions keep their tentative number: `kosmo@0.6` (编程与证明版) and
 *     `kosmo@0.7` (结构化数学版), with `floating: true`;
 *   - frozen predecessors are projects without versions (`system`, `cas`, `kyma`).
 * - milestone `krepi/0.1/F00`; task `krepi/0.1/F00/T02`; criterion `krepi/0.1/F00/T02#D3`
 * - ADR `ADR-0036`; decision `ADR-0036#15` (decision numbers, or `ADR-0037#D1-a` for lettered items,
 *   `ADR-0025#①` for circled items); the ADR-0008 alias stub keeps its path as id
 * - finding `KD-72`; owner decision `OD-K05`
 * - record and doc: repository path in casxi-build, e.g. `progress/history/krepi/2026-11-11-f04-t08-start.md`
 * - pr `casxi-build#336`, `krepi#43`; commit `krepi@540baf6` (short SHA, 7; casxi-build commits
 *   without a PR are `casxi-build@<sha7>`); tag `tag:kalyx/v0.1.0` (`tag:<repo>/<name>`)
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
  /** 阶段门 of the krepi 阶段 table. */
  gate?: Md;
  /** Order not fixed (kosmo 编程与证明版 / 结构化数学版; their sequence edges are labelled 次序浮动). */
  floating?: boolean;
  /** 计划与状态 cell as written. */
  planCell?: Md;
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
  /** Earlier tags of the same name that were retracted (status page tag cell). */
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
  active?: boolean;            // currently in an active slot (下一步; computed per TS-17 when 下一步 is silent)
  activeLabel?: Md;            // the 下一步 item text
  /** Active slot computed per TS-17 from queue order, status and deps (cross-check of `active`). */
  activeComputed?: boolean;
  /** The 下一步 item that names this task. */
  next?: { ordinal: number; tags: string[]; budget?: Budget; used?: number };
  cancelled?: { day?: Day; successor?: Md };
  /** Text written before D1 in 完成判据 (krepi/0.1/V00/T08 reserved-row preamble). */
  criteriaLead?: Md;
  /** Finding events stated in the status note ("KD-129 新登记", "KD-103 改写", kosmo "建议归本任务的发现"). */
  findingEvents?: { finding: EntityId; event: 'registered' | 'deleted' | 'rewritten' | 'suggested' }[];
}

export interface Criterion extends EntityBase {
  kind: 'criterion';
  task: EntityId;
  key: string;                 // "D3"
  text: Md;
  denominator?: { total?: number; text?: Md; record?: EntityId };  // from the start record (分母清单)
  /**
   * The first tick. Batch criteria lines carry no `via`; ticks stated elsewhere say how they were read
   * (`section-line`: a per-section criteria line; `start-results`: results the start record already
   * obtained; `line-note`: a note on another record's criteria line; `close-summary`: the close
   * record's summary), with a confidence and, when the stating record is not `record`, `statedIn`.
   */
  checked?: {
    batch?: number; record: EntityId; day?: Day; prs: EntityId[];
    via?: 'record-line' | 'section-line' | 'start-results' | 'line-note' | 'close-summary';
    confidence?: 'high' | 'medium' | 'low';
    statedIn?: EntityId;
  };
  /** Counter progress per batch. When a record writes several counters for one criterion
   *  ("3/5、22/22、7/8"), done/total are their sums and `text` keeps the value as written. */
  progress: { record: EntityId; batch?: number; done: number; total: number; day?: Day; text?: string }[];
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
  /** The row vanished from every tracked page at this commit. */
  removed?: true;
}

/** The fields every document entity carries (Doc, and HistoryRecord / Adr in the bundle). */
export interface DocFields {
  path: string;
  docKind: DocKind;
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
  // Parser details (sources/adrs.ts):
  scheme?: 'prose' | 'numbered' | 'bold' | 'grouped' | 'circled' | 'd-items' | 'redirect';
  decisionCount?: number;        // top-level decisions
  statusHead?: string;           // status head as written ("已采纳")
  dateText?: Md;                 // 日期 bullet as written
  redirectTo?: EntityId;         // the alias stub's target (ADR-0009)
  publicWording?: boolean;       // 公开性 bullet present
  projectsFrom?: 'front-matter' | 'curated' | 'title' | 'title+body';
  baselines?: { repo: string; ref?: string; sha: string; primary: boolean; line: number }[];
  /** Plans and status pages the 状态 bullet names as authoritative ("以 [X] 为准"). */
  authorities?: { path: string; anchor?: string; line: number }[];
  basisDocs?: string[];          // other documents linked in 依据
  basisAdrs?: EntityId[];        // ADRs cited in 依据 (inputs, not relations)
  processRecords?: EntityId[];   // records the 状态 bullet names ("过程见 [记录]")
  ownerDecisions?: { n: number; text: Md; line: number }[];   // numbered 决定 n under 依据
  laterChangeEntries?: { day?: Day; adrs: EntityId[]; text: Md; line: number; from: 'bullet' | 'section' | 'paragraph' | 'refines-bullet' }[];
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
  source?: 'front-matter' | 'relations' | 'header' | 'title' | 'decision-title' | 'later-changes';
  structured?: boolean;          // read from front matter
  line?: number;                 // line of the clause (in notedIn's file for 'later-changes')
  noted?: boolean;               // the target's 后续变更 names the source
  notedIn?: EntityId;            // ADR whose note states it (source 'later-changes')
}

export interface Decision extends EntityBase {
  kind: 'decision';
  adr: EntityId;
  key: string;                   // "15", "D1-a"
  group?: string;                // H3 group heading
  tag?: string;                  // 负责人已定 / 推荐默认 / 规则推出 / 读法 …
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
  ownerTasks: EntityId[];        // tasks named in 建议归属 (or 归属任务 column)
  sourceTask?: EntityId;         // task whose record registered it (来源 column, record front matter, or PR branch)
  sourceRecord?: EntityId;
  addedIn?: { t: Time; commit: string; pr?: EntityId };
  removedIn?: { t: Time; commit: string; pr?: EntityId };   // row deleted from the page
  present: boolean;              // still on the status page at HEAD
  sameAs?: EntityId[];           // 同 KD-34
  transferredTo?: EntityId;      // 登记为 KD-72
  sourcePr?: EntityId;
  sourceBatch?: number;
  sourceText?: Md;               // 来源 cell as written
  resolvedTable?: boolean;       // row in `### 已处置`
  /** How sourceTask was found: 'status' (来源 column or prose), 'note' (a task's status note
   *  registers it), 'record' (the record that registered it), 'pr' (the PR that added the row). */
  sourceFrom?: 'status' | 'note' | 'record' | 'pr';
  stateHistory?: { t: Time; commit: string; pr?: EntityId; state: string }[];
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
  removedIn?: { t: Time; commit: string; pr?: EntityId };   // left the open table
  present: boolean;              // row in a register table at HEAD (open or 已决定)
  stateSource?: 'table' | 'decided-table' | 'prose' | 'history';
  decidedDay?: Day;
  decidedText?: Md;
  stateHistory?: { t: Time; commit: string; pr?: EntityId; state: string }[];
}

export type RecordKind =
  | 'start' | 'batch' | 'close' | 'stop' | 'decision' | 'plan-change' | 'owner-pause' | 'founding'
  | 'instantiation' | 'checkpoint' | 'sample' | 'maintenance' | 'review' | 'reply' | 'directive'
  | 'ledger' | 'evidence';

export type RecordField =
  | 'kind' | 'date' | 'task' | 'tasks' | 'batch' | 'criteria' | 'progress' | 'closes' | 'prs' | 'merges'
  | 'artifacts' | 'adrs' | 'findings' | 'resolves' | 'baseline' | 'denominators'
  | 'projects' | 'tag' | 'commit' | 'sample' | 'event';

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
  fieldConfidence?: Partial<Record<RecordField, 'front-matter' | 'high' | 'medium' | 'low'>>;
  /** Criteria ticks this record states outside its TS-09 criteria line (see Criterion.checked.via). */
  ticks?: {
    task: EntityId; keys: string[]; line: number; in: 'this' | 'start';
    from: 'section-line' | 'start-results' | 'line-note' | 'close-summary';
    confidence: 'high' | 'medium' | 'low';
  }[];
  /** Finding → task, when the record registers findings in per-task sections. */
  findingTasks?: Record<EntityId, EntityId>;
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

export type DocKind =
  | 'stage-plan' | 'project-plan' | 'target-scope' | 'roadmap' | 'status' | 'progress' | 'adr'
  | 'record' | 'proposal' | 'research' | 'architecture' | 'governance' | 'product' | 'template'
  | 'migration' | 'archive' | 'data' | 'readme' | 'other';

/** docs/proposals/* metadata (sources/records.ts). */
export interface ProposalInfo {
  id?: string;                    // CAS-CTX-001, SYS-WAIT-001
  version?: string;
  family: 'cas-record' | 'sys-feature' | 'comparison' | 'selection' | 'position' | 'plan-change' | 'other';
  task?: EntityId;
  tasks: EntityId[];
  batch?: number;
  criteria: string[];
  decidedBy?: EntityId[];         // ADRs that cite it in 依据
}

/**
 * Any Markdown document. In the bundle every Doc has kind 'doc': history records and ADR files are
 * HistoryRecord / Adr entities carrying DocFields ('record' and 'adr' stay in the union for parser
 * output before the join).
 */
export interface Doc extends EntityBase, DocFields {
  kind: 'doc' | 'record' | 'adr';
  proposal?: ProposalInfo;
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
  version?: EntityId;              // assigned version (only when exactly one)
  text: Md;
  prerequisites: Md[];
  versions?: EntityId[];           // every version it lands in
  code?: string;                   // kalyx, kosmo codes
  landing?: Md;                    // 落点 as written
  status?: Md;                     // 状态 as written (krepi, kyto)
  covers?: Md;                     // requirements covered
  domain?: string;                 // kosmo code domain
  instantiatedAs?: EntityId[];     // milestones/tasks that instantiate it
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
 * Typed relation. Directions:
 * - `sequence` runs from the earlier version (or frozen predecessor project, e.g. `system`) to the later one;
 * - `depends`, `criterion-prereq`, `version-prereq` and `locks` run from the waiting or locking side
 *   to its prerequisite (`criterion-prereq` starts at a criterion id or a task id);
 * - `handoff` runs from the task whose 不含 names `to`; `takes-over` from the task that 承接 `to`;
 * - `adr` runs from the ADR that states the relation (label = AdrRelationType) to its target;
 * - `delivers` ADR → criterion, `concludes` ADR → owner decision, `basis` ADR → record/proposal.
 * Edges are deduplicated on (from, to, kind, label for `adr`, aggregate); edges whose endpoints
 * are not entities (archived namespaces such as system/M17/T03) are dropped by the join.
 *
 * `structured` is true when read from a table cell, a dependency column, front
 * matter or git; false when derived from prose (a mention of an ID in running text).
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

/**
 * data/search.json: prebuilt search documents (the site builds the index in a worker). Criteria have no
 * document of their own (their text is folded into their task's); `project` is omitted for entities
 * (the site reads it from core.json); entity fields and document text share one document.
 */
export interface SearchDoc { id: EntityId; kind: EntityKind; title: string; project?: ProjectId; text: string }
