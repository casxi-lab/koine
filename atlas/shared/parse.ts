// Data shape of the parse layer (atlas/parse/): the syntax facts of every file of a koine working
// tree. The parse layer is the one place that reads Markdown and YAML syntax; see atlas/README.md,
// "Parse layer", for the commands and how the working tree is read.
//
// Line numbers are 1-based lines of the file as written (a front matter block included). "raw"
// strings are sliced from the file, so backticks, `<br>`, `$…$` and link markup stay as written;
// "plain" and "text" strings are the rendered text (markup dropped, `<br>` a newline). Every value is
// plain JSON.

/** Bump when any parse result below changes for the same file content (it keys the cache). */
export const PARSE_VERSION = 2;

/**
 * markdown: a `.md` file. tsv: a `.tsv` file at the top level or under `progress/data/`. other:
 * every other file (its content is hashed, not parsed).
 */
export type ParsedKind = 'markdown' | 'tsv' | 'other';

/** The YAML front matter block (lines 1..endLine), read as YAML 1.2 (core schema). */
export interface ParsedFrontMatter {
  /** Line of the closing `---`; absent when the block is not terminated. */
  endLine?: number;
  /** The mapping; absent when the block does not parse to a mapping. */
  data?: Record<string, unknown>;
  /** Why the block was rejected (parse error, not a mapping, unterminated). */
  error?: string;
  /** Line of the first parse error, when known. */
  errorLine?: number;
  /** Features the metadata rules forbid but YAML accepts: `anchor`, `alias`, `tag …`, `comment`. */
  warnings?: string[];
  /** Top-level keys whose value is a date written without quotes (YAML 1.1 reads it as a date, 1.2 as a string). */
  dates?: string[];
}

/** A heading (ATX or setext, also inside block quotes and list items), in document order. */
export interface ParsedHeading {
  depth: number;
  /** Plain heading text: what GitHub renders and slugs. */
  text: string;
  /** Heading content as written, without the `#` marks or the setext underline. */
  raw: string;
  line: number;
  endLine: number;
  /** GitHub's anchor (github-slugger), `-1`, `-2` … for repeats within the file. */
  anchor: string;
  /** A setext heading (text over a `===` or `---` line); false for ATX. */
  setext: boolean;
}

/**
 * A section: a heading of the top level of the document (not inside a container) and the lines up
 * to the next such heading of the same or a higher level, trailing blank lines excluded.
 */
export interface ParsedSection {
  /** Index of its heading in `headings`. */
  heading: number;
  line: number;
  endLine: number;
  /** Index of the enclosing section in `sections`; absent at the top. */
  parent?: number;
}

export interface ParsedCell {
  /** The cell as written, trimmed, without the separating pipes (escaped `\|` kept as written). */
  raw: string;
  /** Rendered text of the cell (an escaped pipe is `|`). */
  plain: string;
}

export interface ParsedRow {
  line: number;
  /** Cells as GFM splits the row: a short row has fewer cells than the header, a long row more. */
  cells: ParsedCell[];
}

/** A GFM table (also inside containers). */
export interface ParsedTable {
  line: number;
  endLine: number;
  /** Index of the innermost section that contains the table; absent before the first heading. */
  section?: number;
  header: ParsedRow;
  rows: ParsedRow[];
}

/**
 * A link: an inline link, an autolink (GFM's literal autolinks included: `a@b.c` is
 * `mailto:a@b.c`), or a reference link resolved through its definition, in document order.
 */
export interface ParsedLink {
  url: string;
  /** Plain link text. */
  text: string;
  /** The whole link as written. */
  raw: string;
  title?: string;
  line: number;
}

/** An item of a list at the top level of the document, or of a list nested in such an item. */
export interface ParsedListItem {
  line: number;
  endLine: number;
  /** Item text as written, without the marker (and task box); continuation lines dedented. */
  raw: string;
  /** Plain text (blocks joined by newlines). */
  text: string;
  /** The marker as written: `-`, `*`, `1.`, `2)`. */
  marker: string;
  ordered: boolean;
  /** Number of an ordered item (list start + index). */
  number?: number;
  /** Task-list state (`- [x]`), when present. */
  checked?: boolean;
  /** 0 for items of a top-level list, 1 for their sub-items, … */
  depth: number;
}

export interface MarkdownFacts {
  kind: 'markdown';
  frontMatter?: ParsedFrontMatter;
  headings: ParsedHeading[];
  sections: ParsedSection[];
  tables: ParsedTable[];
  links: ParsedLink[];
  listItems: ParsedListItem[];
}

export interface TsvRow {
  line: number;
  /** Fields split on tabs, as written. */
  cells: string[];
}

/** A TSV file: its first line is the header; blank lines are not rows. */
export interface TsvFacts {
  kind: 'tsv';
  header: string[];
  rows: TsvRow[];
}

export interface OtherFacts {
  kind: 'other';
}

/** What the parse layer reads from a file's content alone (cached by blob). */
export type FileFacts = MarkdownFacts | TsvFacts | OtherFacts;

/** One file of the working tree. */
export type ParsedFile = FileFacts & {
  /** Path from the top of the working tree, `/`-separated. */
  path: string;
  /** Git blob id (SHA-1) of the content read. */
  blob: string;
  /** Size of the content in bytes. */
  bytes: number;
  /** In the index (false: a file only given in memory, ParseOptions.overrides). */
  tracked: boolean;
};

/** Output of `npm run parse`. */
export interface ParsedWorkspace {
  version: number;
  /** The working tree's HEAD commit (the files are read from the working tree, not from it). */
  head?: string;
  files: ParsedFile[];
}

export type ChangeStatus = 'added' | 'modified' | 'deleted';

/** Output of `npm run parse -- --changed <from> <to>`: files whose content differs (renames are a deletion and an addition). */
export interface ChangedFiles {
  from: string;
  to: string;
  files: { path: string; status: ChangeStatus }[];
}
