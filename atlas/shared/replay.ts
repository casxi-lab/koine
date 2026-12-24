// JSON output of the replay command (`npm run replay -- --work <dir> --json`, replay/main.ts): how
// well the slice command, run on the bundle of the commit just before each start record was added,
// covers the documents that start record cites. The tasks are those of the projects replayed
// (replayProjects) that have both a start and a close record at the replay commit C; the documents are
// those their start records cite (ReplayPair), each pair judged against the task's slice at S.
// Nothing in it depends on the time or the machine: the same C and the same pinned commits give
// the same JSON, byte for byte. With `--active <project>` the command writes a ReplayActive instead:
// the must-read of each entry in an active slot at C.

import type { EntityId } from './model.ts';
import type { PointerKind, SegmentKind } from './slice.ts';

/**
 * A project whose tasks are replayed: a founded project of the project key table of koine's
 * docs/governance/metadata.md at C (replay/main.ts replayProjects), in the table's order in the output.
 */
export type ReplayProject = string;

/**
 * A repository the run read: its key and the commit (C for koine, the pinned head for the others).
 * The revision as given is not written, so the same commits written otherwise give the same JSON.
 */
export interface ReplayRepo {
  key: string;
  head: string;
}

/**
 * How a start record cites a document:
 * - `text`: a koine document, anywhere in the record (front matter and code blocks included): an
 *   inline link resolved from the record's directory, a backticked `.md` path (a `:<line>` suffix
 *   allowed; a bare file name when exactly one `.md` file at C has it), or `ADR-NNNN`; and, when
 *   the document is neither cited so nor a `context` entry, a koine file pinned to a commit
 *   (DD-144): `koine@<commit>:<path>` or `casxi-build@<commit>:<path>` (not after a letter, a
 *   number or `_`; a `:<line>`, `:<first>–<last>` or `#<anchor>` after the path), or a GitHub
 *   `blob` or `raw` link into koine at a commit (not a branch or a tag); any type of file, the path
 *   at C or its archive path, whatever the commit written.
 * - `context`: a koine file named by an entry of the front matter's `context` key (anchor dropped;
 *   also an entry pinned to a commit, `koine@<commit>:<path>:<lines>` or `casxi-build@…`, its
 *   lines dropped, the path at C or its archive path) and not cited in the text.
 * - `commit`: a file of a public implementation repository (PUBLIC_REPOS, extractor/lib/repos.ts)
 *   written `<repository>@<commit>:<path>`, or a GitHub `blob` link into one of them (the revision
 *   of the link is the commit).
 * - `backtick`: in a record of the project of one of these repositories, outside its front matter and
 *   code blocks, a backticked `.md` path with a `/` that is not a koine file at C (by its path or its
 *   archive path), read as a file of the project's repository at the commit the record's
 *   `baseline` names for it.
 */
export type CitationForm = 'text' | 'context' | 'commit' | 'backtick';

/**
 * - `counted`: the document existed before the start and is neither of the two below; the recall's
 *   denominator.
 * - `own`: the task's product: a record whose `task` is the task, or a document that did not exist
 *   before the start (a koine document at neither its path nor its archive path at S; an
 *   implementation repository's file not at the commit named).
 * - `routine`: a koine document of the routine reading at S (ROUTINE_FILES and ROUTINE_DIRS of
 *   replay/main.ts, the project's plans and the stage's plan and status page).
 * - `unreadable`: an implementation repository's file whose commit is not reachable from the head
 *   read for that repository, or that has no commit (the record's `baseline` names none); left out
 *   of the recall and reported apart.
 */
export type PairStatus = 'counted' | 'own' | 'routine' | 'unreadable';

/**
 * How the task's slice at S covers a counted pair (by file, anchors and sections not compared):
 * - `segment`: a kept or truncated segment (not a dropped one) is of the file.
 * - `pointer`: otherwise, a pointer names it (`adr`, `architecture`, `research` by original path;
 *   `contract`, `component` by repository and path).
 * - `named`: otherwise, the text of a kept segment cites it in a form of `text` (koine documents,
 *   resolved at S) or `commit` (any repository), but it is not a pointer.
 * - `uncovered`: none of these.
 */
export type Coverage = 'segment' | 'pointer' | 'named' | 'uncovered';

/** One (task, document) pair. */
export interface ReplayPair {
  task: EntityId;
  /** `casxi-build` for a koine document (by its original path), else the key of an implementation repository. */
  repo: string;
  path: string;
  form: CitationForm;
  /** The commit as written (`commit` and `backtick` forms; absent when the baseline names none). */
  commit?: string;
  status: PairStatus;
  /** Counted pairs: the coverage, and the kind of the first segment of the file or of the pointer. */
  coverage?: Coverage;
  kind?: SegmentKind | PointerKind;
  /** Counted pairs: covered in reading B (a segment, or a pointer cited outside code blocks). */
  coveredB?: boolean;
  /** Counted koine pairs: the kinds of the kept segments whose text cites the document, sorted. */
  namedBy?: SegmentKind[];
}

/** Pairs by status. */
export interface PairCounts {
  counted: number;
  own: number;
  routine: number;
  unreadable: number;
}

/** Counted pairs by coverage. */
export interface CoverageCounts {
  segment: number;
  pointer: number;
  named: number;
  uncovered: number;
}

/** One replayed task. */
export interface ReplayTask {
  task: EntityId;
  project: ReplayProject;
  /** The start record (the first by path) at C, and the number of the task's records there. */
  start: string;
  records: number;
  /** A: the oldest commit of C's history that adds the start record; S: A's first parent. */
  added: string;
  s: string;
  /** The slice at S: Slice.bytes, Slice.keptBytes and Slice.truncated. */
  bytes: number;
  keptBytes: number;
  truncated: boolean;
  /** Bytes at S of the routine documents, and the must-read: keptBytes plus routineBytes. */
  routineBytes: number;
  mustRead: number;
  pairs: PairCounts;
  coverage: CoverageCounts;
  /** Counted pairs covered in reading B. */
  coveredB: number;
}

/** A task left out: no commit adds its start record, A has no parent, or S's bundle has no such task. */
export interface ReplayExcluded {
  task: EntityId;
  project: ReplayProject;
  start: string;
  added?: string;
  s?: string;
  /** One sentence: why (for the last case, the slice command's message). */
  reason: string;
}

/** Covered of counted, and the percentage rounded to two decimals (null when nothing is counted). */
export interface Share {
  covered: number;
  counted: number;
  percent: number | null;
}

/** Median (the mean of the middle two for an even count) and maximum; null when there is nothing. */
export interface Spread {
  median: number | null;
  max: number | null;
}

/** The figures of one project, or of the five together (`total`). */
export interface ReplayStats {
  project: ReplayProject | 'total';
  tasks: number;
  excluded: number;
  pairs: PairCounts;
  coverage: CoverageCounts;
  /** Reading A: segment or pointer; reading B: ReplayPair.coveredB. */
  recall: Share;
  recallB: Share;
  /** Reading A over the koine documents and over the implementation repositories' files. */
  koine: Share;
  repos: Share;
  /** Over the tasks: Slice.bytes, Slice.keptBytes, the truncated slices and the must-read (with the
   *  first task of the largest). */
  bytes: Spread;
  keptBytes: Spread;
  truncated: number;
  mustRead: Spread & { task?: EntityId };
}

/** One active entry (`--active <project>`): the task's slice at C and its must-read. */
export interface ActiveTask {
  task: EntityId;
  /** Its place in the stage plan's 推进队列, and its status at C. */
  queue: number;
  work: string;
  /** The slice at C: Slice.bytes, Slice.keptBytes and Slice.truncated. */
  bytes: number;
  keptBytes: number;
  truncated: boolean;
  /** Bytes at C of the routine documents, and the must-read: keptBytes plus routineBytes. */
  routineBytes: number;
  mustRead: number;
}

/**
 * The JSON object a successful run with `--active <project>` writes: the entries of the project's
 * current stage (Project.currentVersion) that the extractor puts in an active slot by TS-17 over
 * the 推进队列 (Task.activeComputed) in the bundle of C, each sliced at C, by queue.
 */
export interface ReplayActive {
  /** koine at C, then the other repositories pinned (as Replay.repos). */
  repos: ReplayRepo[];
  unread: string[];
  project: ReplayProject;
  /** The current stage; absent when the project has none at C. */
  version?: EntityId;
  tasks: ActiveTask[];
  /** Over the entries, with the first entry of the largest. */
  mustRead: Spread & { task?: EntityId };
}

/** The JSON object a successful run writes. */
export interface Replay {
  /** koine at C, then the other repositories pinned for every bundle (in the extractor's order). */
  repos: ReplayRepo[];
  /** Repositories with no checkout or no head: not pinned, so the bundles do not read them. */
  unread: string[];
  /** The projects in ReplayProject order (each also when it has no task), and all of them together. */
  projects: ReplayStats[];
  total: ReplayStats;
  /** The two summary values: the five projects' recall (reading A) and krepi's largest must-read. */
  summary: { recall: Share; krepiMustRead: { max: number | null; task?: EntityId } };
  /** By task id. */
  tasks: ReplayTask[];
  excluded: ReplayExcluded[];
  /** By task, then repository (koine first) and path. */
  pairs: ReplayPair[];
}
