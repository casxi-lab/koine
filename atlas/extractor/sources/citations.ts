// The check of the "path:line" citations that koine/0.3/A01/T02 batch 3 moved from scripts/check_citations.py (ADR-0070;
// the rules are koine's docs/governance/metadata.md#引用的写法, 行号引文: 检查 and 已知清单;
// progress/data/koine-0.3/a01-t02-port-map.tsv names each Python function and test and where it went). Every judgment is
// an error, as the checker's were, with the checker's message (without the path in front, which the source gives); the
// codes:
//
// - `citation-unpinned`: a citation of this repository's file without a commit, beyond the count of its pair in the
//   known list.
// - `citations-known`: the known list (citations-known.tsv at the root, table type T40) cannot be read: its header is
//   not T40's columns, an entry has not six fields, one of them is empty (an empty value; `-` is the value `-` here, as
//   it was to the checker), has a CR or an escape the dialect of the data files does not know, or its group, dd (a
//   finding number with a prefix of the project key table) or origin is not one the rules give.
// - `citation-known-stale`: an entry of the known list beyond the count of the citations its pair names.
//
// The reading is the checker's (koine/0.2/G00/T02 D2), with 0.2's DD-156 (koine/0.3/A01/T02 D2):
//
// - files: the Markdown documents (lib/context.ts isMarkdownDocument) as check-docs read them, the lines of its prose
//   (lib/prose.ts: front matter and fenced code empty; inline code and table rows read like other text);
// - citation: a path-like token, not preceded by a path character or @, directly followed by ':' and digits (Python's
//   \d: \p{Nd}), with an optional range ('-' or '–' and digits); the token may start with "./" or "../" segments and
//   then with one "." (DD-156: `.github/workflows/check.yml:28`, which the checker did not take);
// - this repository's file: the token (after a leading "./") is a file of the commit read (atlas/ too), from the root or
//   relative to the citing file's directory (as a link resolves), or archive/ followed by the token;
// - not reported: a token directly preceded by [<key>@]<7–40 hex>: (pinned), or by <word>: where the word is not koine
//   or casxi-build (another repository's key or an alias such as K: for krepi), or that resolves to no file.
//
// The known list pairs with the citations by (citing file, citation as written), counted, ignoring line numbers. The
// list is read as metadata.md's T40 gives it (its columns by position; the escapes of the data files' dialect are
// resolved); the new spec's gate (extractor/spec-gate.ts) judges the end of the file and the value types of its changed
// lines, and leaves what this check reports on every run to it. The files are those of the commit read (in a working
// tree, those of its index); the checker took the untracked files of its checkout too (port map row 37).
//
// `citationsOf`, `unpinnedMessage`, `readKnown` and `checkCitations` are pure (the first two are the writing tool's
// preview's too, ledger/cells.ts), but that the finding prefixes `readKnown` knows are those of the run's table spec;
// `extractCitations` reads koine at the commit of the run, not a head read as history (checked by the checker of its
// time) nor a run without a table spec (no T40).

import type { Diagnostic } from '../../shared/model.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { remember } from '../lib/memory.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { pyNormpath } from '../lib/py.ts';
import { historyRun, tableSpec } from '../lib/spec.ts';
import { badEscape, tsvValue } from '../lib/tsv.ts';
import { vocab } from '../lib/vocab.ts';

/** The known list, at the root (table type T40). */
export const KNOWN_LIST = 'citations-known.tsv';
export const KNOWN_TYPE = 'T40';
const RULES_PAGE = 'docs/governance/metadata.md';
const GROUPS = ['current', 'record'];
const ARCHIVE = 'archive/';
/** The keys of this repository: a citation written koine:path:line or casxi-build:path:line is not pinned. */
const THIS_REPOSITORY = new Set(['koine', 'casxi-build']);

const TOKEN = /(?<![A-Za-z0-9_./\-@])((?:\.{1,2}\/)*\.?[A-Za-z0-9_-][A-Za-z0-9_./-]*)(:\p{Nd}+(?:[-–]\p{Nd}+)?)/gu;
const PINNED = /(?:^|[^A-Za-z0-9_.\-@])(?:([A-Za-z0-9_.-]+)@)?([0-9a-f]{7,40}):$/u;
const PREFIX = /(?:^|[^A-Za-z0-9_.\-@])([A-Za-z][A-Za-z0-9-]*):$/u;
const ORIGIN = /^[a-z0-9][a-z0-9-]*$/;

/** A citation: its line, the text as written (token and line part) and the repository file it names. */
export interface Citation {
  line: number;
  cited: string;
  target: string;
}

/** The repository file that `token`, cited in the file `source`, names, or undefined (check_citations.resolve). */
export function resolveCitation(token: string, source: string, files: ReadonlySet<string>): string | undefined {
  const core = token.startsWith('./') ? token.slice(2) : token;
  if (files.has(core)) return core;
  const cut = source.lastIndexOf('/');
  const joined = pyNormpath(cut === -1 ? core : `${source.slice(0, cut)}/${core}`);
  if (!joined.startsWith('../') && files.has(joined)) return joined;
  if (files.has(ARCHIVE + core)) return ARCHIVE + core;
  return undefined;
}

/** What prose lines write as an unpinned citation of this repository, whether or not a file has the name: the lines alone say it. */
function citesIn(lines: readonly string[]): { line: number; token: string; cited: string }[] {
  const found: { line: number; token: string; cited: string }[] = [];
  lines.forEach((line, i) => {
    if (!line.includes(':')) return;
    for (const m of line.matchAll(TOKEN)) {
      // Both patterns end with the colon right before the token.
      if (line[m.index - 1] === ':') {
        const before = line.slice(0, m.index);
        if (PINNED.test(before)) continue;
        const prefix = PREFIX.exec(before);
        if (prefix && !THIS_REPOSITORY.has(prefix[1])) continue;
      }
      found.push({ line: i + 1, token: m[1], cited: m[1] + m[2] });
    }
  });
  return found;
}

/** Those of the `cites` of `source` that name one of `files`. */
function named(source: string, cites: ReturnType<typeof citesIn>, files: ReadonlySet<string>): Citation[] {
  return cites.flatMap(({ line, token, cited }) => {
    const target = resolveCitation(token, source, files);
    return target === undefined ? [] : [{ line, cited, target }];
  });
}

/** The unpinned citations of this repository's files in the prose lines `lines` of `source` (check_citations.citations). */
export function citationsOf(source: string, lines: readonly string[], files: ReadonlySet<string>): Citation[] {
  return named(source, citesIn(lines), files);
}

/** What `citation-unpinned` says of a citation; the writing tool's preview says the same of a cell (ledger/cells.ts). */
export function unpinnedMessage(c: Citation): string {
  return `the line citation ${c.cited} names ${c.target} without a commit; write it pinned, koine@<commit>:${c.target}${c.cited.slice(c.cited.lastIndexOf(':'))} (${RULES_PAGE}#引用的写法)`;
}

/** An entry of the known list, by T40's columns. */
export interface KnownEntry {
  line: number;
  file: string;
  cited: string;
  target: string;
  group: string;
  dd: string;
  origin: string;
}

/**
 * The entries of the known list `text` and its problems (check_citations.read_known): the header is `header` (T40's
 * columns), each entry has as many fields, none empty, with no CR and no escape the dialect does not know; the values are
 * read with the escapes resolved (`-` stays `-`).
 */
export function readKnown(text: string, header: readonly string[]): { entries: KnownEntry[]; problems: { line: number; message: string }[] } {
  const problems: { line: number; message: string }[] = [];
  const lines = text.split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  if (lines.length === 0 || lines[0] !== header.join('\t')) {
    problems.push({ line: 1, message: `the header is ${header.join(' ')}, separated by tabs` });
    return { entries: [], problems };
  }
  const entries: KnownEntry[] = [];
  lines.slice(1).forEach((l, i) => {
    const line = i + 2;
    const fields = l.split('\t');
    if (fields.length !== header.length || fields.some(f => f === '' || f.includes('\r') || badEscape(f) !== undefined)) {
      problems.push({ line, message: `an entry has ${header.length} non-empty fields separated by tabs` });
      return;
    }
    const [file, cited, target, group, dd, origin] = fields.map(f => (f === '-' ? '-' : tsvValue(f)!));
    if (!GROUPS.includes(group) || (dd !== '-' && !vocab().findingId.test(dd)) || !ORIGIN.test(origin)) {
      problems.push({ line, message: `group is ${GROUPS.join(' or ')}, dd is - or a finding, origin is a lowercase token` });
      return;
    }
    entries.push({ line, file, cited, target, group, dd, origin });
  });
  return { entries, problems };
}

export interface CitationsInput {
  /** The Markdown documents at the commit read: path → text. */
  docs: ReadonlyMap<string, string>;
  /** Every file at the commit read (atlas/ too). */
  files: ReadonlySet<string>;
  /** The known list's text; undefined when the commit has none (every unpinned citation is reported). */
  known?: string;
  /** T40's columns (the known list's header). */
  header: readonly string[];
}

/** The checker's counts (the keys check-docs printed). */
export interface CitationCounts {
  citations_known: number;
  citations_unpinned: number;
  citations_unlisted: number;
  citations_stale: number;
}

/** The check of the citations of every document of `input` against the known list (check_citations.validate_citations). */
export function checkCitations(input: CitationsInput, ctx: ParseCtx): { diagnostics: Diagnostic[]; counts: CitationCounts } {
  const diagnostics: Diagnostic[] = [];
  const known = input.known === undefined ? { entries: [], problems: [] } : readKnown(input.known, input.header);
  for (const p of known.problems) diagnostics.push(diag('error', 'citations-known', p.message, ctx.src(KNOWN_LIST, p.line)));
  const key = (file: string, cited: string) => `${file}\t${cited}`;
  const listed = new Map<string, KnownEntry[]>();
  for (const e of known.entries) listed.set(key(e.file, e.cited), [...(listed.get(key(e.file, e.cited)) ?? []), e]);
  const found = new Map<string, Citation[]>();
  let total = 0;
  for (const source of [...input.docs.keys()].sort()) {
    const text = input.docs.get(source)!;
    for (const c of named(source, remember('cites', text, () => citesIn(checkDocsProse(text).lines)), input.files)) {
      found.set(key(source, c.cited), [...(found.get(key(source, c.cited)) ?? []), c]);
      total++;
    }
  }
  let reported = 0, stale = 0;
  for (const [k, cs] of found) {
    const source = k.slice(0, k.indexOf('\t'));
    for (const c of cs.slice(listed.get(k)?.length ?? 0)) {
      reported++;
      diagnostics.push(diag('error', 'citation-unpinned', unpinnedMessage(c), ctx.src(source, c.line)));
    }
  }
  for (const [k, es] of listed) {
    for (const e of es.slice(found.get(k)?.length ?? 0)) {
      stale++;
      diagnostics.push(diag('error', 'citation-known-stale',
        `${e.file} no longer holds the listed citation ${e.cited}; delete the entry in the PR that rewrites or deletes the citation`, ctx.src(KNOWN_LIST, e.line)));
    }
  }
  return { diagnostics, counts: { citations_known: known.entries.length, citations_unpinned: total, citations_unlisted: reported, citations_stale: stale } };
}

/** The counts as one line in the keys check-docs printed (`citations_known=…, …`). */
export function citationCountLine(c: CitationCounts): string {
  return Object.entries(c).map(([k, v]) => `${k}=${v}`).join(', ');
}

/**
 * The check on koine at the commit of the run, with the files and documents sources/links.ts read there, and its counts
 * (citationCountLine; none on a head read as history or in a run without a table spec).
 */
export async function extractCitations(ctx: ExtractCtx, links: { files: readonly string[]; docs: ReadonlyMap<string, string> }): Promise<{ part: Part; counts: string[] }> {
  const part = emptyPart();
  const spec = tableSpec();
  if (historyRun() || !spec) return { part, counts: [] };
  const known = await ctx.snap.readText(KNOWN_LIST);
  const result = checkCitations({ docs: links.docs, files: new Set(links.files), ...(known !== undefined ? { known } : {}), header: spec.names(KNOWN_TYPE) }, ctx);
  part.diagnostics.push(...result.diagnostics);
  return { part, counts: [citationCountLine(result.counts)] };
}
