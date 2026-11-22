// JSON output of the candidates command (`npm run candidates -- <four-kinds|assignees> --json`,
// candidates/main.ts): the values a backfill writes, each with the reading it rests on. Everything
// is read from an existing bundle (core.json and the text shards); `four-kinds` also asks the local
// checkouts, read-only, which repository has a snapshot commit. The extractor is not run. A run on
// the same bundle and checkouts writes the same bytes: no time, rows in a fixed order.

/** The subcommands. */
export type CandidateKind = 'four-kinds' | 'assignees';

/**
 * - `mechanical`: the candidate follows from the reading alone. A four-kinds value can be written
 *   as it is. An assignees value on a page without the 承接任务 column is what the extractor's
 *   reading of 建议归属 (ownerTaskSplit) gives: a task it names is an inference that can take a
 *   task the cell names for another reason, so koine/0.1/C00/T02 checks each row before writing
 *   it (its D2).
 * - `needs-owner`: the reading cannot decide; the candidate is `?`, or has `?` where it cannot
 *   decide (a baseline item `?@<commit>`), and the basis says why.
 * - `matches`, `differs`: a findings row of a page with the 承接任务 column; `written` is the cell
 *   as written, `candidate` what 建议归属 gives by the reading of the pages without the column.
 */
export type CandidateStatus = 'mechanical' | 'needs-owner' | 'matches' | 'differs';

export interface CandidateRow {
  /** A koine path (an archived file by its original path) or a finding id (`KD-72`). */
  target: string;
  /** `kind`, `date`, `baseline` or `codes` (four-kinds); `承接任务` (assignees). */
  field: string;
  /** The value as front matter or the 承接任务 cell writes it (`[AP01, AP02]`, `` `krepi/0.1/F02/T00` ``, `—`). */
  candidate: string;
  /** What the candidate rests on, in one line. */
  basis: string;
  /** The koine file the basis is in: the document itself, the category table, the status page. */
  path: string;
  /** Its first line the basis cites. */
  line?: number;
  status: CandidateStatus;
  /** The 承接任务 cell as written, on a page that has the column. */
  written?: string;
}

/** The whole answer: the subcommand, the heads the bundle read, the page asked for and the rows. */
export interface Candidates {
  kind: CandidateKind;
  repos: { key: string; head: string }[];
  /** `--page`, as the status page's path. */
  page?: string;
  rows: CandidateRow[];
}
