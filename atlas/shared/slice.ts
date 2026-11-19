// JSON output of the slice command (`npm run slice -- <task-id> --json`, slice/main.ts): the
// mandatory layer of one task's context, read from an existing bundle (core.json and the text
// shards under docs/); the extractor is not run. A run on a task writes one Slice on standard
// output; an argument that is not a task of the bundle writes no JSON (exit code 1, one line on
// standard error).
//
// The mandatory layer is a list of segments. Each is a run of consecutive lines of one document,
// as written, with its source. Segments come in the order of SegmentKind and, within a kind, in
// the order given there; this is also the order in which they are kept when the layer is over the
// cap (Slice.cap): the segments before the first one that does not fit are kept whole, that one is
// cut after its last whole line within the cap (or dropped when not even its first line fits),
// and every later segment is dropped.

import type { Day, EntityId, RecordKind } from './model.ts';

/**
 * The kinds of segment, in output (and truncation) order:
 * - `task-row`: the task's row in its stage plan (`Task.src`).
 * - `shared-criteria`: each shared-criteria block of that plan's 共用判据 section that the row names
 *   (`共用判据 XX`, `CP-n`, ranges such as `CP-1–CP-4` expanded), in the order the row names them.
 *   A block is a paragraph opening `**XX：` with what follows it up to the next block or the end of
 *   the section (blank lines at its end left out), or a one-line list item opening
 *   `- **共用判据 XX（` or `- **CP-…`.
 * - `status-row`: the task's row on its version's status page (the first table row whose first cell
 *   is the task id).
 * - `record`: the task's last three records (`Task.records`, oldest first): each its TS-09 criteria
 *   line, else its first H1.
 * - `owner-decision`: every owner-decision row on a status page (open table or 已决定) whose tasks
 *   include the task, in bundle order.
 * - `finding`: every finding row on a status page (the register or 已处置) the task owns, in bundle
 *   order: by the 承接任务 column in a table whose last column it is, else by `Finding.ownerTasks`
 *   (tasks named in 建议归属, except those read as declining it).
 * - `dependency`: for each task of `Task.deps` (milestones and ranges expanded), in that order, its
 *   plan row, its status row and one line per record (as for `record`, every record).
 */
export type SegmentKind =
  | 'task-row' | 'shared-criteria' | 'status-row' | 'record' | 'owner-decision' | 'finding' | 'dependency';

/** What a dependency segment is: the dependency's plan row, status row or a line of one record. */
export type DependencyPart = 'row' | 'status' | 'record';

/** One segment of the mandatory layer. */
export interface SliceSegment {
  kind: SegmentKind;
  /**
   * What the lines are: the task id for `task-row` and `status-row`; the block's code (`AT`,
   * `CP-1`) for `shared-criteria`; the record id for `record`; the owner decision or finding id;
   * for `dependency`, the record id of a `record` part, else the dependency's task id.
   */
  id: string;
  /** `dependency` segments: the task depended on, and which of its lines these are. */
  dependency?: EntityId;
  part?: DependencyPart;
  /** `record` segments and `dependency` record parts: the record's kind, day and file size in
   *  bytes. Not counted in the layer's bytes. */
  record?: { kind: RecordKind; day?: Day; bytes: number };
  /** `finding` segments: how the task's ownership was read (`column`: the 承接任务 column;
   *  `owner-tasks`: `Finding.ownerTasks`). */
  via?: 'column' | 'owner-tasks';
  /** Source: repository key, path where the file is now (an archived file's archive path), the
   *  commit the bundle read (the head of that repository; a worktree bundle's HEAD), and the first
   *  and last line (1-based) of the whole segment. */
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
}
