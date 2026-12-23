// JSON output of the candidates command (`npm run candidates -- four-kinds --json`,
// candidates/main.ts): the values a backfill writes, each with the reading it rests on. Everything
// is read from an existing bundle (core.json and the text shards); the command also asks the local
// checkouts, read-only, which repository has a snapshot commit. The extractor is not run. A run on
// the same bundle and checkouts writes the same bytes: no time, rows in a fixed order.

/** The subcommands. */
export type CandidateKind = 'four-kinds';

/**
 * - `mechanical`: the candidate follows from the reading alone and can be written as it is.
 * - `needs-owner`: the reading cannot decide; the candidate is `?`, or has `?` where it cannot
 *   decide (a baseline item `?@<commit>`), and the basis says why.
 */
export type CandidateStatus = 'mechanical' | 'needs-owner';

export interface CandidateRow {
  /** A koine path (an archived file by its original path). */
  target: string;
  /** `kind`, `date`, `baseline` or `codes`. */
  field: string;
  /** The value as front matter writes it (`[AP01, AP02]`). */
  candidate: string;
  /** What the candidate rests on, in one line. */
  basis: string;
  /** The koine file the basis is in: the document itself or the category table. */
  path: string;
  /** Its first line the basis cites. */
  line?: number;
  status: CandidateStatus;
}

/** The whole answer: the subcommand, the heads the bundle read and the rows. */
export interface Candidates {
  kind: CandidateKind;
  repos: { key: string; head: string }[];
  rows: CandidateRow[];
}
