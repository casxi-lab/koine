// JSON output of the slice command (`npm run slice -- <task-id> --json`, slice/main.ts): the
// context one task needs, read from an existing bundle (core.json and the text shards under docs/)
// and, for what the bundle does not hold, from the repositories through read-only git; the
// extractor is not run. A run on a task writes one Slice on standard output; an argument that is
// not a task of the bundle writes no JSON (exit code 1, one line on standard error).
//
// The mandatory layer is a list of segments. Each is a run of consecutive lines of one document,
// as written, with its source. Segments come in the order of SegmentKind and, within a kind, in
// the order given there; this is also the order in which they are kept when the layer is over the
// cap (Slice.cap): the segments before the first one that does not fit are kept whole, that one is
// cut after its last whole line within the cap (or dropped when not even its first line fits),
// and every later segment is dropped. The pointer layer (Slice.pointers) lists the ADRs,
// architecture and research documents and contracts that the segments cite, without their text,
// and the context entries and component sections that could not be read. Slice.components lists
// the components the task names and how many sections were taken of each.
//
// Lifecycles (koine's docs/governance/documents.md#生命周期, as the bundle's documents carry them):
// a context entry that names a frozen or archived document (pinned to a commit or not) is not
// expanded but listed as a pointer; a segment or pointer of a legacy document names its successors,
// and a pointer to a frozen or archived document says so.

import type { ComponentRef, Day, EntityId, Lifecycle, RecordKind } from './model.ts';

/**
 * The kinds of segment, in output (and truncation) order:
 * - `task-row`: the task's row in its stage plan (`Task.src`).
 * - `shared-criteria`: each shared-criteria block of that plan's 共用判据 section that the row names
 *   (`共用判据 XX`, `CP-n`, ranges such as `CP-1–CP-4` expanded), in the order the row names them.
 *   A block is a paragraph opening `**XX：` with what follows it up to the next block or the end of
 *   the section (blank lines at its end left out), or a one-line list item opening
 *   `- **共用判据 XX（` or `- **CP-…`. A row on a milestone page of a plan split by milestone
 *   (ADR-0066) names the blocks of the version's plan, the index page.
 * - `status-row`: the task's row on its version's status page (the first table row whose first cell
 *   is the task id); on a status page split by milestone (ADR-0066), on the task's milestone page.
 * - `record`: the task's last three records (`Task.records`, oldest first): each its TS-09 criteria
 *   line, else its first H1; a single record (ADR-0083) its first H1 (its start part) and, once
 *   completed, its criteria line (its close part), two segments.
 * - `owner-decision`: every owner-decision row on a status page (open table or 已决定) whose tasks
 *   include the task, in bundle order.
 * - `finding`: every finding row on a status page (the register or 已处置) the task owns
 *   (`Finding.ownerTasks`), in bundle order: by the 承接任务 column in a table that has it
 *   (`Finding.assignees`), else by the tasks named in 建议归属, except those read as declining it.
 * - `component`: sections of the contract-type documents of the components the task names
 *   (`Task.components`, in that order), one section (`Section`) per segment, read through git at
 *   the commit the bundle read (`Section.src.sha`). Of each component: by heading, every level-2
 *   section whose heading text, trimmed, is one that COMPONENT_HEADINGS (slice/main.ts) lists for
 *   its file's kind (none for `docs/architecture.md`); then by anchor, every section of level 2 or
 *   lower that a reference of the task writes with `#anchor` (TaskRefs.anchors of
 *   extractor/component-refs.ts). Neither takes a section inside one already taken, nor one a
 *   `context` segment kept whole within the cap gives (the same repository and path: the whole
 *   file, or the same anchor; at any commit; an entry that names lines gives none). Within a
 *   component, those by heading come first, then those by anchor, each in file order (contract,
 *   requirements, specification, proof, architecture) and by line. Before all of them come the
 *   sections that a `context` segment cut or dropped by the cap gives (koine 0.1's DD-109), taken by
 *   `context`, in the order of the key (a whole file's sections that would be taken by heading or
 *   anchor, by line); as these can only push later `context` segments out of the cap, the layer is
 *   recomputed until the segments kept whole stay the same. A section git cannot give is a
 *   `component` pointer instead.
 * - `dependency`: for each task of `Task.deps` (milestones and ranges expanded), in that order, its
 *   plan row, its status row and one line per record (as for `record`, every record).
 * - `prerequisite`: each row of a prerequisite table (T06 of koine's docs/governance/metadata.md,
 *   ADR-0079 decision 8) in which the task or one of its criteria (`Task.criteria`) waits: the row's
 *   line, once however many of them wait in it and however many prerequisites it names, in the order
 *   of the rows (by path, then line). A row is read from the bundle's edges, not from the page: the
 *   source lines of the `criterion-prereq` (前提) and `locks` (锁定) edges the extractor reads from a
 *   prerequisite table (structured, not `declared`) that start at the task or one of its criteria
 *   (SlicePrerequisite). A prerequisite clause of the task's own row (declared or prose) is in its
 *   `task-row` segment; the lines of what is waited on (its plan row, status row, records) are not
 *   taken (a task waited on that is also a dependency has them in `dependency`), nor the rows in
 *   which other tasks wait on this one.
 * - `context`: each entry of the `context` key of the task's latest start record (or single record), in the order
 *   written, that could be read: the whole file, with `#anchor` the section from the heading with
 *   that anchor up to the next heading of the same or a higher level, or with `:<line>` or
 *   `:<first>–<last>` those lines of the file at the commit the entry names (SliceContext). An
 *   entry that could not be read, or that names a frozen or archived document, is a `context`
 *   pointer instead.
 */
export type SegmentKind =
  | 'task-row' | 'shared-criteria' | 'status-row' | 'record' | 'owner-decision' | 'finding' | 'component'
  | 'dependency' | 'prerequisite' | 'context';

/**
 * How a `component` segment's section was taken: by its heading, or by an anchor a reference writes;
 * `context`: a section that a context segment cut or dropped by the cap gives (by its anchor, or of
 * its whole file), taken back ahead of the others.
 */
export type SectionTake = 'heading' | 'anchor' | 'context';

/** What a dependency segment is: the dependency's plan row, status row or a line of one record. */
export type DependencyPart = 'row' | 'status' | 'record';

/**
 * What a `prerequisite` segment's row says, as the bundle's edges read it (in kyto 0.1's variant of
 * the table, a cell written 同上 as the row above's): the task and its criteria that wait in the
 * row, in the order of Task.criteria (the task first), each once; what they wait on or lock (the
 * edges' ends: a task, milestone or criterion of this or another project, a checkpoint
 * `<project>@<tag>` (the version `<project>@<x.y>` when the tag has no checkpoint), an entry reference
 * `scope:<project>:<name>`), each once, in the order first met; and the row's
 * relation, `criterion-prereq` for 前提 and `locks` for 锁定. Not counted in the layer's bytes.
 */
export interface SlicePrerequisite {
  waiting: EntityId[];
  on: EntityId[];
  relation: 'criterion-prereq' | 'locks';
}

/** One segment of the mandatory layer. */
export interface SliceSegment {
  kind: SegmentKind;
  /**
   * What the lines are: the task id for `task-row` and `status-row`; the block's code (`AT`,
   * `CP-1`) for `shared-criteria`; the record id for `record`; the owner decision or finding id;
   * for `dependency`, the record id of a `record` part, else the dependency's task id; for
   * `prerequisite`, the first of the task's ids that wait in the row (`SlicePrerequisite.waiting`); for
   * `context`, the entry as written (`plans/koine.md#任务行与执行`, `krepi@e099b40:docs/x.md`); for
   * `component`, the section id (`section:krepi:docs/domains/memory/page-tables/contract.md#entry-points`).
   */
  id: string;
  /** `dependency` segments: the task depended on, and which of its lines these are. */
  dependency?: EntityId;
  part?: DependencyPart;
  /** `prerequisite` segments: who waits in the row, on what, and the relation. */
  prerequisite?: SlicePrerequisite;
  /** `record` segments and `dependency` record parts: the record's kind, day and file size in
   *  bytes, and for a single record's two segments the part each quotes. Not counted in the layer's bytes. */
  record?: { kind: RecordKind; day?: Day; bytes: number; part?: 'start' | 'close' };
  /** `finding` segments: how the task's ownership was read (`column`: the 承接任务 column,
   *  `Finding.assignees`; `owner-tasks`: the tasks 建议归属 names). */
  via?: 'column' | 'owner-tasks';
  /** `context` segments: where the text was read (`bundle`: the bundle's text shard; `git`: the
   *  repository's file at `sha`). */
  read?: 'bundle' | 'git';
  /** `context` segments: the entry's anchor, when it names a section; `component` segments: the
   *  section's anchor. */
  anchor?: string;
  /** `component` segments: the component the section is of, and how it was taken (`context`: given
   *  by a context segment cut or dropped by the cap). */
  component?: EntityId;
  take?: SectionTake;
  /** A legacy document's lifecycle and the successors its front matter names (`context` segments). */
  lifecycle?: Lifecycle;
  successor?: string[];
  /** Source: repository key, path where the file is now (an archived file's archive path), the
   *  commit read (the head the bundle read for that repository, a worktree bundle's HEAD; for a
   *  `context` entry that names a commit, `<repository>@<commit>:<path>` and koine's
   *  `koine@<commit>:<path>:<lines>`, that commit), and the first and last line (1-based) of the
   *  whole segment (for an entry that names lines, those). */
  repo: string;
  path: string;
  sha: string;
  line: number;
  endLine: number;
  /** UTF-8 bytes of the whole segment's lines, each with its newline. */
  bytes: number;
  /** Absent when the segment is kept whole; `truncated` when only its first lines are kept, up to
   *  `keptEndLine`; `dropped` when none are. */
  cut?: 'truncated' | 'dropped';
  /** Bytes kept: `bytes` when whole, 0 when dropped. */
  keptBytes: number;
  /** Last line kept of a truncated segment. */
  keptEndLine?: number;
  /** The kept lines, each followed by a newline (`keptBytes` bytes); empty when dropped. */
  text: string;
}

/** Why a context entry was not expanded, or a pointer's size is unknown. */
export type NoteReason =
  | 'repository-unreadable'  // no git checkout of the repository, or the bundle did not read it
  | 'commit-missing'         // the commit does not resolve in the checkout
  | 'file-missing'           // the path is not a file at that commit
  | 'anchor-not-found'       // no heading of the file has the anchor (context entries only)
  | 'lines-missing'          // the file at that commit is shorter than the section, or than the lines a context entry names
  | 'lifecycle';             // the file is frozen or archived: the default reading does not expand it

export interface SliceNote {
  reason: NoteReason;
  /** One sentence, as the text output prints it. */
  text: string;
}

/**
 * How the `context` key was read:
 * - `expanded`: the latest start record (a single record counts as one) has the key; every entry is a `context` segment or, when
 *   it could not be read, a `context` pointer.
 * - `skipped`: the bundle's start-record template (templates/task-start.md) has no `context` key in
 *   its front matter, so the bundle was read at a commit before the key existed; nothing is read.
 * - `no-start-record`: the task has no start record.
 * - `no-context`: its latest start record has no `context` key.
 */
export type ContextState = 'expanded' | 'skipped' | 'no-start-record' | 'no-context';

export interface SliceContext {
  state: ContextState;
  /** The start record read (`expanded`, `no-context`). */
  record?: EntityId;
  /** `expanded`: the number of entries, and of those expanded into segments. */
  entries?: number;
  expanded?: number;
  /** One sentence, as the text output prints it. */
  text: string;
}

/**
 * The kinds of pointer, in output order:
 * - `adr`: an ADR the segments name (`ADR-NNNN`) or link to, or whose file a koine segment cites
 *   in backticks pinned to a commit (`koine@<commit>:<path>` or `casxi-build@<commit>:<path>`, lines
 *   or an anchor after it).
 * - `architecture`, `research`: a koine document under docs/architecture/ or docs/research/ (an
 *   archived one by its original path) that a koine segment links to or names as a backticked path,
 *   pinned to a commit or not. A pinned citation is read as the same path is: at the head the bundle
 *   read.
 * - `contract`: a `contract.md` below a directory of krepi, kalyx, kosmo or kyto, named as
 *   `repository@commit:path`, by a GitHub file link, or as a backticked path on a plan or status
 *   page (read at the head the bundle read for the page's project).
 * - `component`: a section a `component` segment would hold that git could not give (`note` says
 *   why), in the order of those segments.
 * - `context`: a context entry that could not be read or names a frozen or archived document
 *   (`note` says why).
 * Files that a context entry names are not listed as `adr`, `architecture`, `research` or
 * `contract` pointers.
 */
export type PointerKind = 'adr' | 'architecture' | 'research' | 'contract' | 'component' | 'context';

/** One pointer: a file the slice cites, with its title and size but not its text. */
export interface SlicePointer {
  kind: PointerKind;
  /**
   * The ADR id; the document id (its original path); for a contract, `repository@commit:path`
   * (the full commit when it resolved, else as written; `repository:path` when the bundle did not
   * read the repository, so there is no head to read it at); for `component`, the section id; for
   * `context`, the entry as written.
   */
  id: string;
  /** The ADR's or document's title, a contract's first H1, a section's heading text; absent when
   *  the file was not read. */
  title?: string;
  /** Repository key, path where the file is now, and the commit (absent when it did not resolve). */
  repo: string;
  path: string;
  sha?: string;
  /** The file's size in bytes, a section's own bytes (from the bundle); absent when unknown (`note`
   *  says why). */
  bytes?: number;
  /** `component` pointers: the component the section is of, and how it was taken. */
  component?: EntityId;
  take?: SectionTake;
  /** The document's lifecycle when it is legacy, frozen or archived, and a legacy one's successors. */
  lifecycle?: Lifecycle;
  successor?: string[];
  /** Why the size is unknown, or why a context entry was not expanded. */
  note?: SliceNote;
}

/** One component the task names (Task.components) and the sections the slice took of it. */
export interface SliceComponent {
  component: EntityId;
  /** Where the task names it (TaskComponent.refs). */
  refs: ComponentRef[];
  /** Sections taken: its `component` segments and pointers. */
  sections: number;
}

/** The JSON object a successful run writes. */
export interface Slice {
  /** The task id as given, and its title. */
  task: EntityId;
  title: string;
  /** The cap in bytes (a constant of the command). */
  cap: number;
  /** Bytes of the whole layer: the sum of the segments' `bytes`. */
  bytes: number;
  /** Bytes kept: the sum of the segments' `keptBytes`, at most `cap`. */
  keptBytes: number;
  /** Whether a segment was cut or dropped (`bytes` is over `cap`). */
  truncated: boolean;
  /** Every segment in order, the cut and dropped ones included. */
  segments: SliceSegment[];
  /** How the `context` key was read. */
  context: SliceContext;
  /** The components the task names, in the order of Task.components (empty when it names none). */
  components: SliceComponent[];
  /** The pointer layer: what every segment (before the cap) cites, by kind, each once, in the
   *  order first cited. */
  pointers: SlicePointer[];
}
