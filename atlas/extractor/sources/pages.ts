// The checks of a document's shape that koine/0.3/A01/T02 batch 3 moved from scripts/check-docs.py (the two judgments of
// prose() and the title count and table width of validate; progress/data/koine-0.3/a01-t02-port-map.tsv names each
// Python function and test and where it went). Every judgment is an error, as the checker's were, with the checker's
// message (without the path in front, which the source gives); the codes:
//
// - `doc-trailing-whitespace`: a line that ends in whitespace (str.rstrip()), front matter and fenced code included
//   (lib/prose.ts checkDocsProse, the checker's reading of the lines).
// - `doc-unclosed-fence`: a code fence left open at the end of the document (the same reading).
// - `doc-title-count`: a document without exactly one title, the parse layer's headings of depth 1 (S06): ATX and
//   setext headings, in block quotes and list items too, outside code and HTML. The checker counted the lines of its
//   prose that start with "# " (port map row 8).
// - `doc-table-width`: a row of a table whose number of cells, as written, is not the header's: the parse layer's GFM
//   tables, in block quotes and list items too, outside code. The checker compared each line that starts and ends with
//   "|" with the line before it. The new table spec's gate (extractor/spec-gate.ts, koine/0.3/A00/T02) reports no
//   row of this kind: this check reports every document's tables on every run, so the same row is not reported twice.
//
// The documents are the Markdown documents of the commit read (lib/context.ts isMarkdownDocument; in a working tree,
// those of its index), as sources/links.ts read them, but symbolic links, whose text is the path they name (the
// checker read the file named); a Markdown file that is no document is judged by the link checks when a link with an
// anchor names it (link-target-whitespace, link-target-fence). `pageFacts` is pure and cached by
// blob; `extractPages` reads koine at the commit of the run, not a head read as history (checked by the checker of its
// time).

import { parseMd } from '../../parse/md.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { PARSE_VERSION } from '../../shared/parse.ts';
import { cached } from '../lib/cache.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { historyRun } from '../lib/spec.ts';

/** What the page checks read from one document. */
export interface PageFacts {
  /** The lines that end in whitespace. */
  trailing: number[];
  /** Whether a code fence is left open. */
  unclosed: boolean;
  /** The lines of the headings of depth 1. */
  titles: number[];
  /** The rows of tables whose number of cells is not the header's. */
  rows: { line: number; cells: number; header: number }[];
}

/** The facts of a document (see PageFacts). */
export function pageFacts(text: string): PageFacts {
  const prose = checkDocsProse(text);
  const doc = parseMd(text);
  const rows: PageFacts['rows'] = [];
  for (const t of doc.tables()) {
    for (const r of t.rows) if (r.cells.length !== t.headers.length) rows.push({ line: r.line, cells: r.cells.length, header: t.headers.length });
  }
  return { trailing: prose.trailing, unclosed: prose.unclosed, titles: doc.headings.filter(h => h.depth === 1).map(h => h.line), rows };
}

/** The mode of a symbolic link: its text is the path it names, no page (koine has none; port map row 8). */
const SYMLINK = '120000';

/** Bumped when pageFacts changes; the parse layer's version is part of the cache key too. */
const PAGES_VERSION = 1;

/** The checks of the documents `facts` (path → facts; see the head of this module). */
export function checkPages(facts: ReadonlyMap<string, PageFacts>, ctx: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const path of [...facts.keys()].sort()) {
    const f = facts.get(path)!;
    for (const line of f.trailing) out.push(diag('error', 'doc-trailing-whitespace', 'trailing whitespace', ctx.src(path, line)));
    if (f.unclosed) out.push(diag('error', 'doc-unclosed-fence', 'unclosed code fence', ctx.src(path)));
    if (f.titles.length !== 1) out.push(diag('error', 'doc-title-count', 'expected exactly one document title', ctx.src(path, f.titles[1])));
    for (const r of f.rows) out.push(diag('error', 'doc-table-width', `table has ${r.cells} cells, expected ${r.header}`, ctx.src(path, r.line)));
  }
  return out;
}

/** The page checks on the documents `docs` (path → text, sources/links.ts) of the commit of the run. */
export async function extractPages(ctx: ExtractCtx, docs: ReadonlyMap<string, string>): Promise<Part> {
  const part = emptyPart();
  if (historyRun()) return part;
  const facts = new Map<string, PageFacts>();
  await Promise.all([...docs].map(async ([path, text]) => {
    const entry = await ctx.snap.entry(path);
    if (entry?.mode === SYMLINK) return;
    facts.set(path, entry ? await cached('pages', entry.blob, `${PAGES_VERSION}:${PARSE_VERSION}`, () => pageFacts(text)) : pageFacts(text));
  }));
  part.diagnostics.push(...checkPages(facts, ctx));
  return part;
}
