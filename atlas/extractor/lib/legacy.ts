// The table of old writings: what history, frozen and archived material and the pages of closed
// stages write outside the table spec (lib/spec.ts). The spec writes only the present
// (docs/governance/metadata.md#表类型: frozen and archived material is not bound by it), so these are
// read first as the spec says and, when that does not recognise them, by this table. Each entry
// names its table type and the pages it is read on; current pages (the current stage's plan and
// status page and the other current pages of the spec's summary table) never use it.
//
// The entries are every header of those types that the spec does not give and a reader of the type
// took, on koine's first-parent history (the versions of progress/, archive/progress/, plans/ and
// archive/plans/): the timeline replays the status pages, a head that predates the spec is read as
// history (lib/spec.ts), and a parser can be given a version in history (its `legacy` option).
//
// Keeping it: when a change of the spec renames or replaces a header that history (or frozen,
// archived or closed material) still writes the old way, add the old header here in the same
// change, or the readers of that history no longer find those tables. A head that predates the
// spec is read with the spec of the main head at the time of the run, so this table also has to
// cover every header such a head writes that the current spec does not give.
//
// Closed stages: the plan of a stage whose version comes before the project's current one (the version
// table and progress/README.md, sources/plans.ts) is read with this table too, as the frozen plans of
// plans/archive/ are (koine/0.3/A01/T00 batch 2; batch 1 review L1).

/** An old header of a table type. */
export interface LegacyHeader {
  /** The table type (T08 and T09 share a header: an entry of T08 is one of both). */
  type: string;
  header: readonly string[];
  /** The index in `header` of each of the type's columns, by position (-1: the header has none);
   *  without it, the same positions. */
  columns?: readonly number[];
  /** Columns the type does not have, by the name the reader gives them. */
  extra?: Readonly<Record<string, number>>;
  /** Where it is read. */
  pages: string;
}

export const LEGACY_HEADERS: readonly LegacyHeader[] = [
  {
    type: 'T01', header: ['ID', '成果名称', '范围与关闭边界'],
    pages: 'the milestone tables of the archived System plan (archive/plans/archive/system.md; sources/system.ts, koine/0.3/A01/T02 batch 3)',
  },
  { type: 'T08', header: ['ID', '工作状态', '验证结果', '当前范围与缺口'], pages: 'the frozen CAS and System status pages (archive/progress/archive/) and their history' },
  { type: 'T08', header: ['ID', '工作状态', '验证结果', '判据与证据'], pages: 'the frozen System status page and its history' },
  { type: 'T08', header: ['Task ID', '工作状态', '验证结果', '证据与边界'], pages: 'the frozen CAS and System status pages and their history' },
  {
    type: 'T08', header: ['引用', 'Linear 显示名', '工作状态', '验证结果与验收条件'], columns: [0, 2, 3, -1], extra: { name: 1 },
    pages: 'the System status page in history (the result cell goes on with the note)',
  },
  { type: 'T17', header: ['阶段', '工作状态', '验证结果', '实际记录'], pages: 'progress/README.md in history' },
  {
    type: 'T02', header: ['Task ID', '成果', '验收依赖', '必须验证的行为'], columns: [0, 1, 2, 3, -1, -1],
    pages: 'the frozen CAS stage plans (archive/plans/archive/cas-*.md): 成果 is the deliverable, 必须验证的行为 the criteria',
  },
  {
    type: 'T18', header: ['版本', '主题', '内容', '计划与状态'], columns: [0, 1, 2, -1, -1, -1, 3],
    pages: 'the delivery plans of kalyx, kyto and kyma before the 配对与外部前提 column (history; the archived kyma plan)',
  },
  {
    type: 'T18', header: ['阶段', '主题', '对应跨项目阶段', '阶段门', '计划与状态'], columns: [0, 1, -1, 2, 3, -1, 4],
    pages: "krepi's delivery plan before the 配对与外部前提 column (history)",
  },
  {
    type: 'L10', header: ['条目', '内容', '覆盖需求', '承接的旧任务', '前提与待决定', '状态'], columns: [0, 1, -1, 2, 3, 4, 5],
    pages: "krepi's target scope before its 代码 column (history)",
  },
  {
    type: 'L11', header: ['条目', '内容', '需求编号', '前提与最早承接时点', '状态'], columns: [0, 1, -1, 2, 3, -1, 4],
    pages: "kyto's target scope before its 代码 and 落点 columns (history)",
  },
  { type: 'T12', header: ['编号', '待决定事项', '涉及任务', '决定前的处理'], pages: 'the frozen System status page, and the stage status pages in history (krepi 0.1, kalyx 0.1)' },
  {
    type: 'T14', header: ['编号', '日期', '发现', '建议归属'], columns: [0, 1, -1, -1, 2, 3, -1],
    pages: 'the early findings registers: the frozen System status page, kalyx and the other stage pages in history',
  },
  {
    type: 'T14', header: ['编号', '日期', '状态', '来源', '发现', '建议归属'], columns: [0, 1, 2, 3, 4, 5, -1],
    pages: 'the closed kalyx 0.1 status page, and the registers before the 承接任务 column in history',
  },
];

/**
 * 发现状态 values that only the old registers wrote, as they spelled them: AWAITING-OWNER is no value of the spec, so a
 * current page that writes it has an entry in the wrong table (sources/stage-pages.ts, 0.2's DD-169); the reader of the
 * status pages takes it as awaiting-owner on a page it reads with the old headers, a closed stage's (lib/vocab.ts
 * legacyFindingStates). The timeline does not: no version of a page has it (0.3's DD-267 (b)).
 */
export const LEGACY_FINDING_STATES: readonly { value: string; state: 'awaiting-owner' }[] = [
  { value: 'AWAITING-OWNER', state: 'awaiting-owner' }, { value: 'AWAITING_OWNER', state: 'awaiting-owner' },
  { value: 'AWAITING OWNER', state: 'awaiting-owner' },
];

/**
 * A 预算 cell (T02) of a closed stage's plan, or of one in history, as T02 writes it now: those plans were written before
 * ADR-0079 decision 10 and are not rewritten, and separate the scale (one of `scales`) from the limit with "；"
 * ("M；≤3 PR；…").
 */
export const budgetCell = (raw: string, scales: readonly string[]): string => {
  const cell = raw.trim(), scale = scales.find(x => cell.startsWith(`${x}；`));
  return scale === undefined ? cell : `${scale}，${cell.slice(scale.length + 1).trim()}`;
};

/**
 * Decision numbers outside the project key table: the frozen projects' old numbers, read only in
 * their archived material (`archive/` and the history of the pages archived there). A number
 * without a letter elsewhere (krepi's numbers before its migration, in ADRs, research and plans) is
 * no project's.
 */
export const LEGACY_DECISION_LETTERS: readonly { letter: string; project: 'kyma' | 'system'; pages: string }[] = [
  { letter: 'E', project: 'kyma', pages: 'the archived kyma status page and its history (OD-E…)' },
  { letter: '', project: 'system', pages: 'the archived System status page and its history (OD-NN)' },
];

/**
 * The archived and frozen projects whose old writings stay read (lib/projects.ts): rows of the project key table whose
 * 主线字母 is "—", so not founded. `streams`: the stream letters of the stage IDs their history writes, read as staged
 * IDs (shared/ids.ts); `stages`: it had stage plans (the timeline's burn-up). Their status pages, stage plans and
 * record directories keep their paths in history (progress/projects/<p>…, plans/<p>-<x.y>.md, progress/history/<p>/).
 */
export const LEGACY_PROJECTS: readonly { project: string; streams?: string; stages: boolean; pages: string }[] = [
  { project: 'kyma', streams: 'EMHF', stages: true, pages: 'kyma 0.1 (archive/plans/archive/kyma-0.1.md) and the IDs its history writes (kyma/0.1/E00/T00), merged into kyto (ADR-0036)' },
  { project: 'cas', stages: true, pages: 'CAS 0.5 (archive/plans/archive/cas-0.5.md), frozen; its IDs are cas/<x.y>/<M><nn> and cas/<M><nn> (shared/ids.ts)' },
  { project: 'system', stages: false, pages: 'System (archive/plans/archive/system.md), frozen; its IDs are system/<M><nn> (shared/ids.ts)' },
];
