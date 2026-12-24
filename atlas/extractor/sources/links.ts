// The link and anchor checks that koine/0.3/A01/T02 batch 1 moved from scripts/check-docs.py (the link judgments of
// validate and anchors), scripts/heading_anchors.py and scripts/check_documents.py (outside_repository): every link of a
// Markdown document stays in the repository and names a file or directory that exists, and an anchor that the page it
// names has (koine's docs/governance/documents.md#链接的目标; progress/data/koine-0.3/a01-t02-port-map.tsv names each
// Python function and test and where it went). Every judgment is an error, as the checker's were, with the checker's
// message; the codes:
//
// - `link-label-undefined`: a full reference `[text][label]` whose label no definition of the page defines.
// - `link-outside`: a link whose path is absolute or climbs above the repository root at any point (also when it comes
//   back through the name of the checkout directory, which differs between checkouts and CI).
// - `link-target-missing`: a link whose path names no file or directory of the commit read.
// - `link-anchor-missing`: a link with an anchor to a Markdown file that has no such anchor.
// - `link-target-whitespace`, `link-target-fence`: the two judgments of check-docs's prose() on a Markdown file that is
//   no document (under atlas/ or an ignored directory) when a link with an anchor names it, as check-docs read such a
//   file (lib/prose.ts): a line ending in whitespace, a code fence left open. The documents' own lines are those of
//   sources/pages.ts (batch 3).
//
// Links, headings and anchors are the parse layer's (parse/md.ts, the one reading; S06): the destinations of the links,
// images and link reference definitions of CommonMark and GFM (not in code, math or HTML), and the anchors of every
// heading, setext and nested ones included, as github-slugger gives them from the heading's rendered text, with the
// `<a id|name>` anchors of the page's HTML (0.2 DD-147: the checker read only ATX headings at the start of a line,
// with its own reading of their text). The labels are the parse layer's too: a `][label]` outside code, math and HTML
// whose label (compared as CommonMark compares labels) no definition of the page defines. The destinations are then
// read as the checker read them (lib/py.ts): urlsplit, a link with a scheme or a host is not checked, the path and the
// anchor are unquoted, the path resolved from the page's directory with posixpath.normpath; it exists when the commit
// read has it as a file or as a directory of files. The counts are the checker's: the Markdown documents, the links
// checked (without a scheme or host) and the anchors checked (an anchor to a Markdown file that exists).
//
// `checkLinks` is pure (the files in, diagnostics and counts out); `linkFacts` reads one page with the parse layer;
// `extractLinks` reads koine at the commit of the run, the facts of each page through the blob cache, and hands them to
// the check of the documents' categories and reachability (sources/documents.ts, koine/0.3/A01/T02 batch 2), which
// reads the same destinations and the `src`, `srcset` and `href` of the pages' HTML (`htmlTargets`), and the documents'
// texts to the checks of their shape, line citations and System IDs (sources/pages.ts, citations.ts, system.ts; batch 3).

import type { Nodes } from 'mdast';
import { frontMatterSpan } from '../../parse/frontmatter.ts';
import { parseMd } from '../../parse/md.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { PARSE_VERSION } from '../../shared/parse.ts';
import { cached } from '../lib/cache.ts';
import { diag, emptyPart, isMarkdownDocument, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { remember } from '../lib/memory.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { PY_SPACE, pyNormpath, pyStrip, pyUnquote, pyUrlsplit } from '../lib/py.ts';
import { historyRun } from '../lib/spec.ts';

/** The rules page the message of `link-outside` names. */
const RULES = 'docs/governance/documents.md#链接的目标';
/** A full reference link's `][label]`, as the checker found it. */
const FULL_REFERENCE = /\]\[([^\]]+)\]/g;
/** The nodes whose text is no Markdown link: code, math and HTML. */
const OPAQUE = new Set(['code', 'inlineCode', 'math', 'inlineMath', 'html']);

/** A tag of HTML and its `src`, `srcset` and `href` attributes, as scripts/check_documents.py found them (TAG, ATTRIBUTE). */
const TAG = /<[A-Za-z][A-Za-z0-9]*\b([^>]*)>/g;
const ATTRIBUTE = new RegExp(`\\b(src|srcset|href)[${PY_SPACE}]*=[${PY_SPACE}]*(["'])([\\s\\S]*?)\\2`, 'gu');
const WHITESPACE = new RegExp(`[${PY_SPACE}]+`, 'u');

/** What the link checks and the reachability of the files (sources/documents.ts) read from one page (parse layer), cached by blob. */
export interface LinkFacts {
  /** The page's anchors: GitHub's heading anchors and the `<a id|name>` anchors of its HTML. */
  anchors: string[];
  /** The destinations of its links, images and link reference definitions, in document order, with their lines. */
  destinations: { url: string; line: number }[];
  /** The labels of its full references that no definition of the page defines, with their lines. */
  undefinedLabels: { label: string; line: number }[];
  /** The values of the `src` and `href` attributes and the URLs of the `srcset` attributes of the tags of its HTML. */
  htmlTargets: string[];
}

/** The `src`, `srcset` (each candidate's URL) and `href` values of the tags of a piece of HTML (check_documents.link_targets). */
export function htmlTargets(html: string): string[] {
  const out: string[] = [];
  for (const tag of html.matchAll(TAG)) {
    for (const [, name, , value] of tag[1].matchAll(ATTRIBUTE)) {
      if (name === 'srcset') {
        for (const candidate of value.split(',')) {
          const first = candidate.split(WHITESPACE).find(Boolean);
          if (first !== undefined) out.push(first);
        }
      } else out.push(pyStrip(value));
    }
  }
  return out;
}

/**
 * A link label as CommonMark compares labels: mdast's identifier, micromark's normalizeIdentifier (whitespace collapsed,
 * a space at either end dropped, case folded) in lower case.
 */
function labelKey(label: string): string {
  return label.replace(/[\t\n\r ]+/g, ' ').replace(/^ | $/g, '').toLowerCase().toUpperCase().toLowerCase();
}

/** The facts of a Markdown page (see LinkFacts). */
export function linkFacts(text: string): LinkFacts {
  const doc = parseMd(text);
  // The text the parse layer read (parse/md.ts: front matter as blank lines), which node offsets index.
  const span = frontMatterSpan(text);
  const source = span ? '\n'.repeat(span.endLine) + text.slice(span.bodyStart) : text;
  const destinations: LinkFacts['destinations'] = [];
  const html: string[] = [];
  const defined = new Set<string>();
  const opaque: [number, number][] = [];
  const walk = (n: Nodes, line: number) => {
    const own = n.position?.start.line ?? line;
    if (n.type === 'link' || n.type === 'image' || n.type === 'definition') destinations.push({ url: n.url, line: own });
    if (n.type === 'definition') defined.add(n.identifier);
    if (n.type === 'html') html.push(...htmlTargets(n.value));
    if (OPAQUE.has(n.type) && n.position?.start.offset !== undefined && n.position.end.offset !== undefined) {
      opaque.push([n.position.start.offset, n.position.end.offset]);
    }
    if ('children' in n) for (const c of n.children as Nodes[]) walk(c, own);
  };
  walk(doc.root, 0);
  // The labels: the checker's pattern on the text with code, math and HTML blanked (line breaks kept).
  const chars = source.split('');
  for (const [start, end] of opaque) for (let i = start; i < end; i++) if (chars[i] !== '\n') chars[i] = ' ';
  const masked = chars.join('');
  const undefinedLabels: LinkFacts['undefinedLabels'] = [];
  for (const m of masked.matchAll(FULL_REFERENCE)) {
    const label = source.slice(m.index + 2, m.index + 2 + m[1].length);
    if (defined.has(labelKey(label))) continue;
    let line = 1;
    for (let i = masked.indexOf('\n'); i !== -1 && i < m.index; i = masked.indexOf('\n', i + 1)) line++;
    undefinedLabels.push({ label, line });
  }
  return { anchors: [...doc.anchors], destinations, undefinedLabels, htmlTargets: html };
}

/** What is read of a Markdown file that is no document but that a link names: the same for the same text (lib/memory.ts). */
const otherPage = (text: string) => remember('other-page', text, () => {
  const { trailing, unclosed } = checkDocsProse(text);
  return { anchors: linkFacts(text).anchors, trailing, unclosed };
});

/** Bumped when linkFacts changes; the parse layer's version is part of the cache key too. */
const LINKS_VERSION = 2;

/**
 * Whether the (unquoted) path of a link of the page at `source` leaves the repository: absolute, or climbing above the
 * root at any point once joined to the page's directory (outside_repository; judged on the text, the checker's reading
 * after resolving symbolic links has no counterpart in a commit's files).
 */
export function leavesRepository(source: string, path: string): boolean {
  if (path.startsWith('/')) return true;
  const cut = source.lastIndexOf('/');
  const joined = pyNormpath(cut === -1 ? path : `${source.slice(0, cut)}/${path}`);
  return joined === '..' || joined.startsWith('../');
}

export interface LinksInput {
  /** The Markdown documents at the commit read (isMarkdownDocument): path → text. */
  docs: ReadonlyMap<string, string>;
  /** Every file at the commit read. */
  files: ReadonlySet<string>;
  /** The Markdown files that are no documents (under atlas/ or an ignored directory): path → text. */
  others: ReadonlyMap<string, string>;
  /** The facts of the documents, when the caller has them (the blob cache); computed here otherwise. */
  facts?: ReadonlyMap<string, LinkFacts>;
}

/** The checker's counts: `markdown`, `links` and `anchors` (the keys check-docs printed). */
export interface LinkCounts {
  markdown: number;
  links: number;
  anchors: number;
}

/** The link and anchor checks of every document of `input` (see the head of this module), with the facts of every document. */
export function checkLinks(input: LinksInput, ctx: ParseCtx): { diagnostics: Diagnostic[]; counts: LinkCounts; facts: ReadonlyMap<string, LinkFacts> } {
  const diagnostics: Diagnostic[] = [];
  const counts: LinkCounts = { markdown: input.docs.size, links: 0, anchors: 0 };
  const directories = new Set<string>(['.']);
  for (const f of input.files) for (let i = f.indexOf('/'); i !== -1; i = f.indexOf('/', i + 1)) directories.add(f.slice(0, i));
  const exists = (path: string) => input.files.has(path) || directories.has(path);
  const facts = new Map(input.facts);
  const factsOf = (path: string, text: string) => {
    let f = facts.get(path);
    if (!f) facts.set(path, f = linkFacts(text));
    return f;
  };
  // The anchors of a Markdown file a link names: a document's, or another file's, whose lines check-docs judged then.
  const anchors = new Map<string, ReadonlySet<string>>();
  const anchorsOf = (path: string): ReadonlySet<string> => {
    let a = anchors.get(path);
    if (a) return a;
    const doc = input.docs.get(path);
    if (doc !== undefined) {
      a = new Set(factsOf(path, doc).anchors);
    } else {
      const prose = otherPage(input.others.get(path) ?? '');
      a = new Set(prose.anchors);
      for (const line of prose.trailing) diagnostics.push(diag('error', 'link-target-whitespace', 'trailing whitespace', ctx.src(path, line)));
      if (prose.unclosed) diagnostics.push(diag('error', 'link-target-fence', 'unclosed code fence', ctx.src(path)));
    }
    anchors.set(path, a);
    return a;
  };
  for (const path of [...input.docs.keys()].sort()) {
    const f = factsOf(path, input.docs.get(path)!);
    const at = (line: number) => ctx.src(path, line);
    for (const l of f.undefinedLabels) diagnostics.push(diag('error', 'link-label-undefined', `undefined reference label [${l.label}]`, at(l.line)));
    for (const d of f.destinations) {
      const url = pyUrlsplit(d.url);
      if (url.scheme || url.netloc) continue;
      counts.links++;
      const target = pyUnquote(url.path);
      if (target && leavesRepository(path, target)) {
        diagnostics.push(diag('error', 'link-outside', `link target ${d.url} is an absolute path or leaves the repository; write it as inline code (${RULES})`, at(d.line)));
        continue;
      }
      const cut = path.lastIndexOf('/');
      const resolved = target ? pyNormpath(cut === -1 ? target : `${path.slice(0, cut)}/${target}`) : path;
      if (!exists(resolved)) {
        diagnostics.push(diag('error', 'link-target-missing', `missing link target ${d.url}`, at(d.line)));
        continue;
      }
      // Path.suffix: ".md" of a name that is not ".md" itself.
      const name = resolved.slice(resolved.lastIndexOf('/') + 1);
      if (url.fragment && name.endsWith('.md') && name !== '.md') {
        counts.anchors++;
        if (!anchorsOf(resolved).has(pyUnquote(url.fragment))) diagnostics.push(diag('error', 'link-anchor-missing', `missing anchor ${d.url}`, at(d.line)));
      }
    }
  }
  return { diagnostics, counts, facts };
}

/** The counts as one line in the keys check-docs printed (`markdown=…, links=…, anchors=…`). */
export function linkCountLine(c: LinkCounts): string {
  return `markdown=${c.markdown}, links=${c.links}, anchors=${c.anchors}`;
}

/** What extractLinks read and found at the commit of the run. */
export interface LinksExtract {
  part: Part;
  /** linkCountLine; none on a head read as history. */
  counts: string[];
  /** Every file at the commit (none on a head read as history). */
  files: readonly string[];
  /** The facts of every Markdown document (the documents' check reads their links too, sources/documents.ts). */
  facts: ReadonlyMap<string, LinkFacts>;
  /** The text of every Markdown document (the page, citation and System checks read them, sources/pages.ts, citations.ts, system.ts). */
  docs: ReadonlyMap<string, string>;
}

/**
 * The link and anchor checks on koine at the commit of the run (not on a head read as history, checked by the checker of
 * its time), and their counts.
 */
export async function extractLinks(ctx: ExtractCtx): Promise<LinksExtract> {
  const part = emptyPart();
  if (historyRun()) return { part, counts: [], files: [], facts: new Map(), docs: new Map() };
  const all = await ctx.snap.list();
  const markdown = all.filter(p => p.endsWith('.md'));
  const docs = new Map<string, string>(), others = new Map<string, string>(), facts = new Map<string, LinkFacts>();
  await Promise.all(markdown.map(async path => {
    const text = await ctx.snap.readText(path);
    if (text === undefined) return;
    if (!isMarkdownDocument(path)) {
      others.set(path, text);
      return;
    }
    docs.set(path, text);
    const entry = await ctx.snap.entry(path);
    if (entry) facts.set(path, await cached('links', entry.blob, `${LINKS_VERSION}:${PARSE_VERSION}`, () => linkFacts(text)));
  }));
  const result = checkLinks({ docs, files: new Set(all), others, facts }, ctx);
  part.diagnostics.push(...result.diagnostics);
  return { part, counts: [linkCountLine(result.counts)], files: all, facts: result.facts, docs };
}
