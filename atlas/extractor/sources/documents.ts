// The checks of the document categories, the frozen list, the archive directory and entry reachability that
// koine/0.3/A01/T02 batch 2 moved from scripts/check_documents.py (validate_documents and the functions it calls) and
// scripts/check-docs.py (the reachability of the Markdown documents: the graph of validate and the set it reached): the
// rules of koine's docs/governance/documents.md (类别表, 冻结清单, 归档目录, 入口可达;
// progress/data/koine-0.3/a01-t02-port-map.tsv names each Python function and test and where it went). Every judgment is
// an error, as the checker's were, with the checker's message (without the path in front, which the source gives); the
// codes:
//
// - `documents-table`: the page is not at the commit read, one of its two tables is missing, or a row of them is
//   malformed: its number of cells, the category key, a key an earlier row has, the default lifecycle, the path rules
//   (lib/documents.ts readDocumentTables, the one reading of the tables).
// - `doc-category-count`: a file that matches no row of the category table, or more than one.
// - `doc-archive-frozen`: a file in the archive directory that is not frozen material.
// - `documents-frozen-unmatched`: a path rule of the frozen list that matches no file, at its path or in the archive
//   directory.
// - `doc-unreachable`: a file that README.md does not reach through links. A Markdown document is reached through the
//   links, images and link reference definitions of reached documents to it; another file through those and the `src`,
//   `srcset` and `href` attributes of the reached documents' HTML, to it or to a directory that holds it (not the root).
//
// Without the page at the commit read that is the one error, with the checker's message, and nothing else here is judged
// (the checker judged the Markdown documents' reachability still; port map row 36). The info `documents-rules-missing`
// of lib/documents.ts is the pages' and the front matter's (no category or lifecycle for them), not this check's.
//
// The files are those of the commit read outside atlas/ (in a working tree, those of its index). The links are the parse
// layer's (sources/links.ts linkFacts, read once for both checks), their destinations read as the checker read them
// (lib/py.ts: urlsplit, unquote, posixpath.normpath from the page's directory); a link with a scheme or a host, or one
// that leaves the repository (link-outside reports it), reaches nothing. The path rules are matched by lib/documents.ts
// globMatch only (0.2 DD-169's glob).
//
// Projects in the ledger (documents.md#入口可达, ADR-0080 decision 22; koine/0.3/A01/T02 D3): for every project whose
// row of the effectivity table (T55, docs/governance/tracking.md) reads 台账 (ledger/agent/effectivity.ts, the one
// reader of the table, through extractor/spec-gate.ts ledgerOf), its records (`progress/history/<project>/*.md`) and the
// pointer pages of its current stage (spec-gate.ts pointerPage: the stage of its row, krepi's milestone pages too) count
// as reached, as README.md does; 影子 and 已回退 do not. While the table has a project in 台账, the maintenance records
// (`progress/history/maintenance/*.md`) count as reached too: a switched project's pointer page no longer links them
// (documents.md#入口可达, OD-D564; koine/0.3/A04/T03 D2, 0.3's DD-369). The table is the one at the commit read, as for
// the projects' records, not its first parent's: a rollback pull request whose tree has no project in 台账 any more
// reports a maintenance record nothing links on itself.
//
// `checkDocuments` is pure (the page, the files and the facts in; diagnostics and counts out); `extractDocuments` reads
// koine at the commit of the run: not a head read as history (checked by the checker of its time), nor a run without a
// table spec, which reads none of the tables the spec gives (lib/spec.ts), the page's T28 and T29 among them; in koine
// every commit since ADR-0078 has the spec, and those before it are history.

import type { Diagnostic, Lifecycle } from '../../shared/model.ts';
import { ARCHIVE_DIR, originalPath } from '../lib/archive.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { categoriesOf, DOCUMENTS_PAGE, globMatch, isFrozenMaterial, readDocumentTables, type DocumentRules } from '../lib/documents.ts';
import { readMetadataRules } from '../lib/metadata.ts';
import { pyNormpath, pyUnquote, pyUrlsplit } from '../lib/py.ts';
import { historyRun, tableSpec } from '../lib/spec.ts';
import { ledgerOf, pointerPage, TRACKING_PAGE } from '../spec-gate.ts';
import { leavesRepository, type LinkFacts } from './links.ts';

/** Top-level directories whose files are not the page's (the implementation rules of atlas/, ADR-0054 decision 3). */
const NOT_DOCUMENTS = new Set(['atlas']);
const UNREACHABLE = 'not reachable through links from README.md';
/** A record of a project: `progress/history/<project>/<file>.md`. */
const RECORD = /^progress\/history\/([^/]+)\/[^/]+\.md$/;
/** A maintenance record: `progress/history/maintenance/<file>.md`. */
const MAINTENANCE = /^progress\/history\/maintenance\/[^/]+\.md$/;

export interface DocumentsInput {
  /** docs/governance/documents.md at the commit read; undefined when it is not there. */
  page?: string;
  /** The lifecycles a category's default may name (metadata.md's lifecycle row; not judged when empty). */
  lifecycles: ReadonlySet<Lifecycle>;
  /** Every file at the commit read (atlas/ is left out here). */
  files: readonly string[];
  /** The link facts of every Markdown document (sources/links.ts linkFacts): the documents. */
  facts: ReadonlyMap<string, LinkFacts>;
  /** The projects in the ledger: project → the stage of its row of the effectivity table (ledgerStages). */
  ledger: ReadonlyMap<string, string>;
}

/** The checker's counts (the keys check-docs printed): files, category rows, frozen and archived files, unreachable files that are not Markdown. */
export interface DocumentCounts {
  document_files: number;
  document_categories: number;
  document_frozen: number;
  document_archived: number;
  document_unreachable: number;
}

/**
 * The repository paths a destination names, as the checker resolved one of the page at `source`: none with a scheme, a
 * host or an empty path; else the path unquoted and joined to the page's directory with posixpath.normpath.
 */
function resolve(source: string, url: string): string | undefined {
  const u = pyUrlsplit(url);
  if (u.scheme || u.netloc || !u.path) return undefined;
  const cut = source.lastIndexOf('/');
  const target = pyUnquote(u.path);
  return pyNormpath(cut === -1 ? target : `${source.slice(0, cut)}/${target}`);
}

/**
 * Whether a document counts as reached by the effectivity table: a record or a current pointer page of a project in the
 * ledger, or a maintenance record while a project is in the ledger.
 */
function ledgerEntry(path: string, ledger: ReadonlyMap<string, string>): boolean {
  const m = RECORD.exec(path);
  return (m !== null && ledger.has(m[1])) || pointerPage(path, ledger) || (ledger.size > 0 && MAINTENANCE.test(path));
}

/** The Markdown documents README.md reaches (and the projects in the ledger), through the links of the documents. */
export function reachedDocuments(facts: ReadonlyMap<string, LinkFacts>, ledger: ReadonlyMap<string, string>): Set<string> {
  const seen = new Set<string>();
  const pending = ['README.md', ...[...facts.keys()].filter(p => ledgerEntry(p, ledger))];
  while (pending.length > 0) {
    const node = pending.pop()!;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const d of facts.get(node)?.destinations ?? []) {
      const u = pyUrlsplit(d.url);
      if (u.scheme || u.netloc) continue;
      const target = pyUnquote(u.path);
      if (target && leavesRepository(node, target)) continue;
      const to = target ? resolve(node, d.url)! : node;
      if (facts.has(to) && !seen.has(to)) pending.push(to);
    }
  }
  return seen;
}

/**
 * The files and directories the reached documents link to (check_documents.link_targets): the destinations of their
 * links and the `src`, `srcset` and `href` of their HTML, without an absolute path, the root and paths above it.
 */
export function linkTargets(reached: ReadonlySet<string>, facts: ReadonlyMap<string, LinkFacts>): Set<string> {
  const out = new Set<string>();
  for (const source of reached) {
    const f = facts.get(source);
    if (!f) continue;
    for (const url of [...f.destinations.map(d => d.url), ...f.htmlTargets]) {
      const u = pyUrlsplit(url);
      if (u.scheme || u.netloc || !u.path || u.path.startsWith('/')) continue;
      const resolved = resolve(source, url)!;
      if (resolved !== '.' && resolved !== '..' && !resolved.startsWith('../')) out.add(resolved);
    }
  }
  return out;
}

/**
 * The checks of the page and of every file by it (see the head of this module). Without the page the one error says so,
 * none of the checks runs and there are no counts.
 */
export function checkDocuments(input: DocumentsInput, ctx: ParseCtx): { diagnostics: Diagnostic[]; counts?: DocumentCounts } {
  const diagnostics: Diagnostic[] = [];
  const error = (code: string, message: string, path: string, line?: number) => diagnostics.push(diag('error', code, message, ctx.src(path, line)));
  if (input.page === undefined) {
    error('documents-table', 'missing; it holds the category table and the frozen list', DOCUMENTS_PAGE);
    return { diagnostics };
  }
  // The Markdown documents (check-docs.py validate).
  const reached = reachedDocuments(input.facts, input.ledger);
  for (const path of [...input.facts.keys()].sort()) if (!reached.has(path)) error('doc-unreachable', UNREACHABLE, path);
  const tables = readDocumentTables(input.page, input.lifecycles);
  for (const p of tables.problems) error('documents-table', p.message, DOCUMENTS_PAGE, p.line);
  const rules: DocumentRules = { categories: tables.categories ?? [], frozen: tables.frozen ?? [], lifecycles: input.lifecycles };
  const files = input.files.filter(p => !NOT_DOCUMENTS.has(p.split('/', 1)[0]));
  let frozen = 0, archived = 0;
  for (const path of files) {
    const keys = categoriesOf(path, rules);
    if (keys.length === 0) error('doc-category-count', `no document category matches; add a path rule to ${DOCUMENTS_PAGE}#类别表`, path);
    else if (keys.length > 1) error('doc-category-count', `matches more than one document category: ${keys.join(', ')}`, path);
    const isFrozen = isFrozenMaterial(path, rules);
    if (path.startsWith(ARCHIVE_DIR)) {
      archived++;
      if (!isFrozen) error('doc-archive-frozen', `the archive directory holds only frozen material (${DOCUMENTS_PAGE}#冻结清单)`, path);
    } else if (isFrozen) frozen++;
  }
  // Every path rule of an entry matches a file, so that a misspelt name in a row that lists files is found.
  const original = files.map(originalPath);
  for (const g of rules.frozen) {
    for (const pattern of g.patterns) {
      if (!original.some(p => globMatch(p, pattern))) error('documents-frozen-unmatched', `frozen-list entry ${g.group} matches no file: ${pattern}`, DOCUMENTS_PAGE, g.line);
    }
  }
  // The files that are not Markdown (check_documents.unreachable_files).
  const targets = linkTargets(reached, input.facts);
  let unreachable = 0;
  for (const path of files) {
    if (path.endsWith('.md') || targets.has(path)) continue;
    let under = false;
    for (let i = path.indexOf('/'); i !== -1 && !under; i = path.indexOf('/', i + 1)) under = targets.has(path.slice(0, i));
    if (under) continue;
    unreachable++;
    error('doc-unreachable', UNREACHABLE, path);
  }
  return {
    diagnostics,
    counts: { document_files: files.length, document_categories: rules.categories.length, document_frozen: frozen, document_archived: archived, document_unreachable: unreachable },
  };
}

/** The counts as one line in the keys check-docs printed (`document_files=…, …`). */
export function documentCountLine(c: DocumentCounts): string {
  return Object.entries(c).map(([k, v]) => `${k}=${v}`).join(', ');
}

/**
 * The checks on koine at the commit of the run, with the files and the link facts sources/links.ts read there, and their
 * counts (documentCountLine; none on a head read as history, in a run without a table spec or without the page).
 */
export async function extractDocuments(ctx: ExtractCtx, links: { files: readonly string[]; facts: ReadonlyMap<string, LinkFacts> }): Promise<{ part: Part; counts: string[] }> {
  const part = emptyPart();
  const spec = tableSpec();
  if (historyRun() || !spec) return { part, counts: [] };
  const [page, metadata, tracking] = await Promise.all([ctx.snap.readText(DOCUMENTS_PAGE), readMetadataRules(ctx), ctx.snap.readText(TRACKING_PAGE)]);
  const result = checkDocuments({
    ...(page !== undefined ? { page } : {}),
    lifecycles: metadata.rules?.lifecycle?.values ?? new Set(),
    files: links.files,
    facts: links.facts,
    ledger: ledgerOf(tracking, spec),
  }, ctx);
  part.diagnostics.push(...result.diagnostics);
  return { part, counts: result.counts ? [documentCountLine(result.counts)] : [] };
}
