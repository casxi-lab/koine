// Document index for every Markdown file in casxi-build: Doc entities (kind by path, H1 title,
// heading anchors and lines, size, front matter, category and lifecycle, the commits that created
// and last changed the file), text shards the site loads on demand, plain-text search documents and
// the backlink index (entity IDs and links to other documents, with line numbers).
//
// Category and lifecycle come from the tables of koine's docs/governance/documents.md
// (lib/documents.ts). Two warnings watch the frozen material: `doc-frozen-edited` when a commit of
// the first-parent history changed a frozen or archived file beyond the migration exception
// (`frozenEdits`), `doc-frozen-basis` when an active or legacy document links to one without a
// pinned commit (`frozenBasis`).
//
// The pure parts (`parseDoc`, `docRefs`, `searchTextOf`, `buildShards`, `docHistory`) work on any
// commit's text; `extractDocs(ctx)` reads casxi-build at its head.
//
// History records and proposals are also entities of their own (sources/records.ts) with the same
// id (the repository path; an archived file's original path, lib/archive.ts). `mergeDocEntities`
// folds the Doc fields into them, so every id appears once in the bundle.

import { posix } from 'node:path';
import { normRepo, scanRefs } from '../../shared/ids.ts';
import type {
  Backlinks, Diagnostic, Doc, DocKind, DocMetadata, DocShard, Entity, EntityId, Lifecycle, ProjectId, SearchDoc, Time,
} from '../../shared/model.ts';
import { ARCHIVE_DIR, isPureArchiveMove, originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { DOCUMENTS_PAGE, isFrozenMaterial, lifecycleOf, parseDocumentRules, readDocumentRules, type DocumentRules } from '../lib/documents.ts';
import type { GitCommit } from '../lib/git.ts';
import type { PathSet } from '../lib/history.ts';
import { readLeaf, remember, type Leaf } from '../lib/memory.ts';
import { OldReading, oldReading, pageRefs, type Permit } from '../old-reading/index.ts';
import { parseMd, plainOf, type MdDoc } from '../../parse/md.ts';
import { docScopeOf, fieldApplies, METADATA_PAGE, readMetadataRules, type MetadataRules } from '../lib/metadata.ts';
import { projectNames } from '../lib/projects.ts';

/** Upper bound of one text shard (JSON bytes). */
export const SHARD_LIMIT = 512 * 1024;
/** Upper bound of one search document's text (UTF-8 bytes). */
export const SEARCH_TEXT_LIMIT = 20 * 1024;

// ---- kinds and projects by path ----

export function docKindOf(path: string): DocKind {
  const base = posix.basename(path);
  if (path.startsWith('progress/history/')) return 'record';
  if (path.startsWith('plans/archive/') || path.startsWith('progress/archive/')) return 'archive';
  if (path.startsWith('docs/decisions/')) return 'adr';
  if (path.startsWith('docs/proposals/')) return 'proposal';
  if (path.startsWith('docs/research/')) return 'research';
  if (path.startsWith('docs/architecture/')) return 'architecture';
  if (path.startsWith('docs/governance/')) return 'governance';
  if (path.startsWith('docs/product/')) return 'product';
  if (path.startsWith('templates/')) return 'template';
  if (path.startsWith('progress/projects/')) return 'status';
  if (path.startsWith('progress/data/')) return 'data';
  if (/^progress\/[^/]+\.md$/.test(path)) return 'progress';
  if (path.startsWith('plans/')) {
    // A stage plan, and a milestone page of one split by milestone (plans/<p>-<x.y>-<milestone>.md, ADR-0066).
    if (/^plans\/[a-z]+-\d+\.\d+(?:-[a-z]\d{2})?\.md$/.test(path)) return 'stage-plan';
    if (/^plans\/[a-z]+-target-(?:scope|codes|v\d+\.\d+)\.md$/.test(path)) return 'target-scope';
    if (/(?:^|-)id-migration\.md$/.test(base)) return 'migration';
    if (base === 'roadmap.md') return 'roadmap';
    if (/^plans\/[a-z]+\.md$/.test(path)) return 'project-plan';
    return 'other';
  }
  if (path === 'AGENTS.md' || path === 'CONTRIBUTING.md') return 'governance';
  if (/^readme\.md$/i.test(base)) return 'readme';
  return 'other';
}

/**
 * Project a document belongs to by its path (directory or file-name prefix), when it is clear: a paged project of the key
 * table (lib/projects.ts), whose pages and records are where its key says.
 */
export function docProjectOf(path: string): ProjectId | undefined {
  const paged = projectNames().paged;
  const seg = path.split('/');
  if (seg[0] === 'progress' && seg[1] === 'history') {
    if (seg.length === 3) return 'build';
    const dir = seg[2];
    return paged.includes(dir) ? dir : 'build';
  }
  const dir = posix.dirname(path);
  if (!/^(?:plans|progress\/projects|progress\/archive|progress\/data|docs\/proposals|docs\/research)(?:\/|$)/.test(dir)) return undefined;
  // The sub-directory token (`docs/research/kosmo-target/…`, `progress/data/kalyx-0.2/…`), else
  // the first file-name token (`krepi-0.1.md`, `archive/cas-0.5.md`).
  const candidates = [...(seg.length > 3 && (seg[0] === 'docs' || seg[0] === 'progress') ? [seg[2]] : []), posix.basename(path)];
  for (const part of candidates) {
    const token = /^([a-z]+)(?=[-.])/.exec(part)?.[1];
    if (token && paged.includes(token)) return token;
  }
  return undefined;
}

/** Entity kind of a document's Doc: history records and ADR files keep their own kinds. */
export function docEntityKind(path: string): Doc['kind'] {
  if (path.startsWith('progress/history/')) return 'record';
  if (path.startsWith('docs/decisions/')) return 'adr';
  return 'doc';
}

// ---- one document ----

export interface DocResult {
  doc: Doc;
  md: MdDoc;
  diagnostics: Diagnostic[];
}

/**
 * Doc entity of one Markdown file (contentShard is filled by `buildShards`; created/lastChanged by
 * `docHistory`). Id, kind and project are those of the original path (lib/archive.ts); a
 * target-research document's project is its group's (`rules`, lib/metadata.ts). A research,
 * architecture, governance or product document with front matter gets its `fields`. With the tables
 * of documents.md (`documents`) it gets its category and lifecycle, and a legacy one its successors;
 * a path that matches no category row or several gets no category (the error `doc-category-count`
 * of sources/documents.ts reports it, for every file).
 */
export function parseDoc(path: string, text: string, ctx: ParseCtx, md: MdDoc = parseMd(text), rules?: MetadataRules, documents?: DocumentRules): DocResult {
  const id = originalPath(path);
  const diagnostics: Diagnostic[] = [];
  const fm = md.frontMatter;
  if (fm.error) {
    diagnostics.push(diag('warning', 'front-matter-invalid', `${path}: front matter ignored: ${fm.error}`, ctx.src(path, fm.errorLine ?? 1)));
  } else if (fm.warnings) {
    diagnostics.push(diag('warning', 'front-matter-forbidden', `${path}: front matter uses ${fm.warnings.join(', ')} (${METADATA_PAGE}#块的写法)`, ctx.src(path, 1, fm.endLine)));
  }
  // The title is the first heading of depth 1; that a document has exactly one is the error doc-title-count of
  // sources/pages.ts (koine/0.3/A01/T02 batch 3, the warning that was here raised to the checker's error).
  const h1 = md.headings.find(h => h.depth === 1);
  const scope = docScopeOf(id, rules?.researchGroups);
  const project = scope.project ?? docProjectOf(id);
  const fields = fm.data && scope.scope ? docFields(fm.data, scope.scope, rules, ctx.src(path, 1, fm.endLine), diagnostics) : undefined;
  const life = documents ? lifecycleOf(path, documents, fields?.lifecycle) : undefined;
  const doc: Doc = {
    id,
    kind: docEntityKind(id),
    title: h1?.text || posix.basename(path, '.md'),
    ...(project ? { project } : {}),
    src: ctx.src(path),
    path,
    docKind: docKindOf(id),
    ...(life?.category !== undefined ? { category: life.category } : {}),
    ...(life?.lifecycle !== undefined ? { lifecycle: life.lifecycle } : {}),
    ...(life?.lifecycle === 'legacy' && fields?.successor ? { successor: fields.successor } : {}),
    headings: md.headings.map(h => ({ depth: h.depth, text: h.text, anchor: h.anchor, line: h.line })),
    bytes: Buffer.byteLength(text, 'utf8'),
    ...(fm.data ? { frontMatter: fm.data } : {}),
    ...(fields ? { fields } : {}),
    contentShard: '',
  };
  return { doc, md, diagnostics };
}

const SCOPE_TEXT: Record<NonNullable<ReturnType<typeof docScopeOf>['scope']>, string> = {
  'research-domain': 'a target-research domain document', 'research-foundations': 'a target-research shared-conventions page',
  'research-topic': 'topic research', research: 'research', architecture: 'architecture', governance: 'governance', product: 'product',
};

const strings = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every(x => typeof x === 'string') ? v as string[] : undefined);

/**
 * The fields of a research, architecture, governance or product document's front matter: the keys
 * of the two field tables of docs/governance/metadata.md, as written (`koine@…` commits under the
 * repository key `casxi-build`, as records read them). A `kind` other than the document's category
 * and a key that is not in the tables for its kind are warnings; without the tables (`rules`) keys
 * are not checked.
 */
function docFields(d: Record<string, unknown>, scope: NonNullable<ReturnType<typeof docScopeOf>['scope']>, rules: MetadataRules | undefined,
  at: ReturnType<ParseCtx['src']>, diagnostics: Diagnostic[]): DocMetadata {
  const category = scope.startsWith('research') ? 'research' : scope;
  const out: DocMetadata = {};
  if (rules?.docFields) {
    const known = new Map(rules.docFields.map(f => [f.key, f]));
    for (const key of Object.keys(d)) {
      const rule = known.get(key);
      if (!rule || !fieldApplies(rule, scope)) {
        diagnostics.push(diag('warning', 'doc-front-matter-key', `${at.path}: front matter key ${key} is not a field of ${SCOPE_TEXT[scope]}`, at));
      }
    }
  }
  if (typeof d.kind === 'string') {
    out.kind = d.kind;
    if (d.kind !== category) diagnostics.push(diag('warning', 'doc-front-matter-kind', `${at.path}: front matter kind ${d.kind}, the category is ${category}`, at));
  }
  if (typeof d.date === 'string') out.date = d.date;
  const baseline = strings(d.baseline);
  if (baseline) out.baseline = baseline.map(x => x.replace(/^([a-z][a-z-]*)(?=@)/, k => normRepo(k)));
  const codes = strings(d.codes);
  if (codes) out.codes = codes;
  if (typeof d.lifecycle === 'string') out.lifecycle = d.lifecycle;
  const successor = strings(d.successor);
  if (successor) out.successor = successor;
  const projects = strings(d.projects);
  if (projects) out.projects = projects;
  return out;
}

/** `text` cut to at most `limit` UTF-8 bytes at a code point boundary. */
export function truncateUtf8(text: string, limit: number): string {
  if (Buffer.byteLength(text, 'utf8') <= limit) return text;
  let bytes = 0;
  let end = 0;
  for (const ch of text) {
    const n = Buffer.byteLength(ch, 'utf8');
    if (bytes + n > limit) break;
    bytes += n;
    end += ch.length;
  }
  return text.slice(0, end);
}

/** Plain text of a document (no Markdown syntax, front matter excluded), at most `limit` bytes. */
export function searchTextOf(md: MdDoc, limit = SEARCH_TEXT_LIMIT): string {
  const text = plainOf(md.root)
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n[\n ]*/g, '\n')
    .trim();
  return truncateUtf8(text, limit);
}

// ---- references (backlinks) ----

/** Replace Markdown link destinations, reference definitions and bare URLs by spaces (offsets kept). */
export function maskUrls(line: string): string {
  let s = line.replace(/\]\((?:<[^>]*>|(?:[^()\s]|\([^()\s]*\))*)(?:\s+"[^"]*")?\)/g, m => `](${' '.repeat(m.length - 3)})`);
  s = s.replace(/^(\s*\[[^\]]+\]:\s*)(\S+)/, (_m, a: string, b: string) => a + ' '.repeat(b.length));
  return s.replace(/https?:\/\/[^\s)）>\]]+/g, m => ' '.repeat(m.length));
}

const GITHUB_REF = /https:\/\/github\.com\/(?:erthoaers|casxi-lab)\/([A-Za-z0-9._-]+?)(?:\.git)?\/(pull|commit)\/([0-9a-f]{7,40}|\d+)/g;

/** Entity ids of GitHub PR and commit URLs in a line: `casxi-cas#52`, `krepi@540baf6`. */
export function githubRefs(line: string): { id: EntityId; index: number }[] {
  const out: { id: EntityId; index: number }[] = [];
  for (const m of line.matchAll(GITHUB_REF)) {
    const id = m[2] === 'pull' ? (/^\d+$/.test(m[3]) ? `${m[1]}#${Number(m[3])}` : undefined) : `${m[1]}@${m[3].slice(0, 7)}`;
    if (id) out.push({ id, index: m.index! });
  }
  return out;
}

/**
 * Resolve a relative link of the document at `from` to a casxi-build path (without fragment);
 * undefined for external, absolute and in-page links.
 */
export function resolveDocLink(from: string, url: string): string | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('/') || url.startsWith('#')) return undefined;
  const file = url.split('#')[0].split('?')[0];
  if (!file) return undefined;
  let decoded = file;
  try {
    decoded = decodeURIComponent(file);
  } catch {
    // keep as written
  }
  const target = posix.normalize(posix.join(posix.dirname(from), decoded));
  return target.startsWith('../') ? undefined : target;
}

export interface DocRef {
  target: EntityId;
  line: number;
  /** The koine commit a pinned link names, as written (`koine@<commit>:<path>`, a GitHub link at a commit). */
  commit?: string;
}

export interface DocRefOptions {
  /** casxi-build paths at the commit; links to Markdown files outside it are dropped. */
  paths?: PathSet;
  /**
   * The leave to read its bare references too (the archive and the records without front matter; old-reading/references.ts):
   * without it a `#N` or `main@sha` the text writes no repository for is no reference.
   */
  permit?: Permit;
  /** For `permit`: whether a SHA as written names a commit of koine's first-parent history read (`buildCommits`). */
  buildCommit?: (sha: string) => boolean;
}

const ADR_FILE = /^docs\/decisions\/(\d{4})-[^/]*\.md$/;

/**
 * A pinned link to a koine file written as text: `koine@<commit>:<path>` or `casxi-build@…` (one
 * repository, normRepo), the commit optionally in backticks, the path optionally followed by
 * `:line`, `:line–line` or `#anchor` (not part of the path).
 */
const PINNED_TEXT = /(?<![A-Za-z0-9_.\-@/])(?:koine|casxi-build)@`?([0-9a-f]{7,40})`?:((?:\.\/)?[A-Za-z0-9_-][A-Za-z0-9_./-]*)/g;
/** A GitHub link into koine at a commit (`blob`, `tree` or `raw`); the old addresses redirect to it. */
const PINNED_GITHUB = /https:\/\/github\.com\/(?:casxi-lab\/koine|erthoaers\/casxi-build|casxi-lab\/casxi-build)\/(?:blob|tree|raw)\/([0-9a-f]{7,40})\/([^\s)#>\]?"]+)/g;

/** The pinned links to koine files in a line: the commit as written and the path (decoded, trailing dots dropped). */
export function pinnedRefs(line: string): { commit: string; path: string }[] {
  const out: { commit: string; path: string }[] = [];
  const add = (commit: string, path: string) => {
    const p = path.replace(/^\.\//, '').replace(/\.+$/, '');
    if (p) out.push({ commit, path: p });
  };
  for (const m of line.matchAll(PINNED_TEXT)) add(m[1], m[2]);
  for (const m of line.matchAll(PINNED_GITHUB)) {
    let path = m[2];
    try {
      path = decodeURIComponent(path);
    } catch {
      // keep as written
    }
    add(m[1], path);
  }
  return out;
}

/**
 * The Markdown document a koine path names: the path itself or, once moved, its copy under
 * `archive/` (lib/archive.ts); undefined for any other path (one not in `paths`, when given).
 */
function docAt(path: string, paths: PathSet | undefined): string | undefined {
  if (!path.endsWith('.md')) return undefined;
  if (!paths || paths.has(path)) return path;
  return paths.has(`${ARCHIVE_DIR}${path}`) ? `${ARCHIVE_DIR}${path}` : undefined;
}

/**
 * Mentions in a document, one entry per (target, line): IDs found by scanRefs on every line
 * (link destinations masked, so anchors and URLs are not read as IDs), links to other Markdown
 * documents (an ADR file also counts as its `ADR-NNNN`) and GitHub PR/commit URLs. The document
 * itself is never a target. A linked document is named by its id (lib/archive.ts).
 * A link pinned to a koine commit (`pinnedRefs`) is a link to the document it names too, and its
 * entry keeps the commit as written (the first one, when a line pins one target twice); an entry
 * of the same target and line without a commit (a relative link, an ADR id) takes it.
 */
export function docRefs(path: string, md: MdDoc, opts: DocRefOptions = {}): DocRef[] {
  const out: DocRef[] = [];
  const seen = new Map<string, DocRef>();
  const self = originalPath(path);
  const push = (target: EntityId, line: number, commit?: string) => {
    if (target === self) return;
    const key = `${target}\0${line}`;
    const had = seen.get(key);
    if (had) {
      if (commit && !had.commit) had.commit = commit;
      return;
    }
    const ref: DocRef = commit ? { target, line, commit } : { target, line };
    seen.set(key, ref);
    out.push(ref);
  };
  const pushDoc = (file: string, line: number, commit?: string) => {
    push(originalPath(file), line, commit);
    const adr = ADR_FILE.exec(file);
    if (adr) push(`ADR-${adr[1]}`, line, commit);
  };
  const masked = md.lines.map(maskUrls);
  const ids = opts.permit ? pageRefs(opts.permit, self, masked, opts.buildCommit) : masked.map(line => scanRefs(line).map(r => r.id));
  md.lines.forEach((raw, i) => {
    if (raw.trim() === '') return;
    const line = i + 1;
    for (const id of ids[i]) push(id, line);
    for (const g of githubRefs(raw)) push(g.id, line);
    for (const p of pinnedRefs(raw)) {
      const file = docAt(p.path, opts.paths);
      if (file) pushDoc(file, line, p.commit);
    }
  });
  for (const link of md.links()) {
    const target = resolveDocLink(path, link.url);
    if (!target || !target.endsWith('.md')) continue;
    if (opts.paths && !opts.paths.has(target)) continue;
    pushDoc(target, link.line);
  }
  return out.sort((a, b) => a.line - b.line || (a.target < b.target ? -1 : a.target > b.target ? 1 : 0));
}

/**
 * A `DocRefOptions.buildCommit` over full SHAs (koine's first-parent history read): whether a SHA
 * as written (7–40 hexadecimal digits) is a prefix of one of them.
 */
export function buildCommits(shas: Iterable<string>): (sha: string) => boolean {
  const byShort = new Map<string, string[]>();
  for (const s of shas) {
    const k = s.slice(0, 7);
    byShort.set(k, [...(byShort.get(k) ?? []), s]);
  }
  return sha => sha.length >= 7 && (byShort.get(sha.slice(0, 7)) ?? []).some(s => s.startsWith(sha));
}

/** Add one document's refs to a Backlinks map (a pinned link's entry with its commit). */
export function addBacklinks(into: Backlinks, from: EntityId, refs: DocRef[]): void {
  for (const r of refs) (into[r.target] ??= []).push(r.commit ? { from, line: r.line, commit: r.commit } : { from, line: r.line });
}

// ---- frozen material ----

/** A path: a run of segments with a slash that ends in a file name with an extension, or in a slash. */
const PATH = String.raw`(?:[\w.-]+\/)+(?:[\w-][\w.-]*\.[A-Za-z][A-Za-z0-9]*)?`;
/** Where a path starts: not within a longer one, and not after the commit of a pinned reference. */
const PATH_START = String.raw`(?<![\w./-])(?<!@[0-9a-f]{7,40}:)`;
const CODE_PATH = new RegExp(String.raw`${PATH_START}${PATH}(?![\w/-])`, 'g');
const QUOTE_PATH = new RegExp(String.raw`${PATH_START}${PATH}(?=:\d)`, 'g');

/**
 * A line with what the migration exception (documents.md#迁移的例外) lets a move rewrite replaced by
 * placeholders: link destinations and reference-definition targets, and paths (PATH) as written in
 * backticks or as the path part of a `路径:行` quote, whose line number stays. The path of a pinned
 * reference (`koine@<commit>:<path>`) is not masked: the exception does not rewrite it.
 */
export function migrationMasked(line: string): string {
  return line
    .replace(/\]\((?:<[^>]*>|(?:[^()\s]|\([^()\s]*\))*)(?:\s+"[^"]*")?\)/g, '](·)')
    .replace(/^(\s*\[[^\]]+\]:\s*)\S+/, '$1·')
    .replace(/`[^`]*`/g, code => code.replace(CODE_PATH, '·'))
    .replace(QUOTE_PATH, '·');
}

/** Whether `after` differs from `before` only within the migration exception (same lines, masked alike). */
export function onlyMigrationChanges(before: string, after: string): boolean {
  const a = before.split('\n'), b = after.split('\n');
  return a.length === b.length && a.every((x, i) => x === b[i] || migrationMasked(x) === migrationMasked(b[i]));
}

/** A commit that changed frozen material beyond the migration exception. */
export interface FrozenEdit {
  commit: string;
  pr?: EntityId;
  /** The file's path after the change, and before it when the change moved it. */
  path: string;
  oldPath?: string;
}

/**
 * The changes of casxi-build's first-parent history (`log`, oldest first) to files that were frozen
 * material before the commit: in the archive directory, or on the frozen list of documents.md as it
 * was before the commit (`rulesAt(sha)`: the tables at a commit that changed the page), whose content
 * changed beyond the migration exception. A move that keeps the content is no change; a deletion is
 * not reported, nor a move git does not see as a rename (a deletion and an addition); the commit
 * that puts a file on the list or moves it into the archive directory counts only for a file that
 * was already frozen.
 */
export async function frozenEdits(
  log: readonly GitCommit[], readBlob: (sha: string) => Promise<string | undefined>, rulesAt: (sha: string) => Promise<DocumentRules | undefined>,
): Promise<FrozenEdit[]> {
  const out: FrozenEdit[] = [];
  let rules: DocumentRules | undefined;
  for (const c of log) {
    for (const ch of c.changes) {
      if (ch.status !== 'M' && ch.status !== 'R') continue;
      const before = ch.oldPath ?? ch.path;
      const frozen = before.startsWith(ARCHIVE_DIR) || (rules !== undefined && isFrozenMaterial(before, rules));
      if (!frozen || ch.blob === ch.oldBlob) continue;
      const [a, b] = await Promise.all([readBlob(ch.oldBlob), readBlob(ch.blob)]);
      if (a !== undefined && b !== undefined && onlyMigrationChanges(a, b)) continue;
      out.push({ commit: c.sha, ...(c.pr ? { pr: `${BUILD}#${c.pr.number}` } : {}), path: ch.path, ...(ch.oldPath !== undefined ? { oldPath: ch.oldPath } : {}) });
    }
    if (c.changes.some(ch => ch.path === DOCUMENTS_PAGE || ch.oldPath === DOCUMENTS_PAGE)) rules = await rulesAt(c.sha);
  }
  return out;
}

/** A GitHub link into koine: its revision and path. */
const KOINE_FILE_URL = /^https:\/\/github\.com\/(?:casxi-lab\/koine|erthoaers\/casxi-build)\/(?:blob|tree|raw)\/([^/]+)\/([^?#]+)/;

/** Where the links of a document point (`MdDoc.destinations`). */
type LinkTargets = ReturnType<MdDoc['destinations']>;

/** A link of a document to frozen or archived material that pins no commit. */
export interface FrozenBasis {
  line: number;
  target: string;
  lifecycle: Lifecycle;
}

/**
 * The `links` of the document at `path` to frozen or archived files that pin no commit, whatever their
 * line says: relative links, reference definitions and GitHub links into koine at a branch (a link at
 * a commit is pinned, as is a `koine@<commit>:<path>`, which is no link). `lifecycleAt(p)` is the
 * lifecycle of the file at `p` of the commit read (undefined when there is no such file). One per line
 * and target.
 */
export function frozenBasis(path: string, links: LinkTargets, lifecycleAt: (p: string) => Lifecycle | undefined): FrozenBasis[] {
  const out: FrozenBasis[] = [];
  const seen = new Set<string>();
  for (const d of links) {
    let target: string | undefined;
    const gh = KOINE_FILE_URL.exec(d.url);
    if (gh) {
      if (/^[0-9a-f]{7,40}$/.test(gh[1])) continue;
      try {
        target = posix.normalize(decodeURIComponent(gh[2]));
      } catch {
        target = posix.normalize(gh[2]);
      }
    } else {
      target = resolveDocLink(path, d.url);
    }
    if (target === undefined) continue;
    const lifecycle = lifecycleAt(target);
    if (lifecycle !== 'frozen' && lifecycle !== 'archived') continue;
    const key = `${d.line}\0${target}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ line: d.line, target, lifecycle });
  }
  return out;
}

// ---- shards ----

/** Shard group of a path: documents that are read together share shards. */
export function shardGroupOf(path: string): string {
  const seg = path.split('/');
  let group: string;
  if (seg[0] === 'progress' && seg[1] === 'history') group = seg.length > 3 ? `history-${seg[2]}` : 'history';
  else if (seg[0] === 'docs' && seg.length > 2) group = `docs-${seg[1]}`;
  else if (seg[0] === 'plans') group = seg[1] === 'archive' ? 'plans-archive' : 'plans';
  else if (seg[0] === 'progress') group = seg[1] === 'archive' ? 'progress-archive' : seg[1] === 'projects' ? 'status' : 'progress';
  else group = 'misc';
  return group.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}

export interface Shards {
  /** Shard name → { doc id → text }; the file is `data/docs/<name>.json`. */
  shards: Record<string, DocShard>;
  shardOf: Map<EntityId, string>;
  /** Documents larger than the limit (each alone in its shard). */
  oversized: EntityId[];
}

/**
 * Pack documents into shards of at most `limit` JSON bytes. Documents are grouped by
 * `shardGroupOf(id)` and packed in id order; shard names are `<group>-<n>` (n from 0).
 */
export function buildShards(docs: { id: EntityId; text: string }[], limit = SHARD_LIMIT): Shards {
  const groups = new Map<string, { id: EntityId; text: string }[]>();
  for (const d of [...docs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const g = shardGroupOf(d.id);
    let list = groups.get(g);
    if (!list) groups.set(g, (list = []));
    list.push(d);
  }
  const shards: Record<string, DocShard> = {};
  const shardOf = new Map<EntityId, string>();
  const oversized: EntityId[] = [];
  for (const [group, list] of [...groups].sort(([a], [b]) => (a < b ? -1 : 1))) {
    let n = 0;
    let size = 2;
    let current: DocShard | undefined;
    for (const d of list) {
      const bytes = Buffer.byteLength(JSON.stringify(d.id), 'utf8') + remember('shard-bytes', d.text, () => Buffer.byteLength(JSON.stringify(d.text), 'utf8')) + 2;
      if (bytes + 2 > limit) oversized.push(d.id);
      if (!current || size + bytes > limit) {
        if (current) n++;
        current = {};
        shards[`${group}-${n}`] = current;
        size = 2;
      }
      current[d.id] = d.text;
      size += bytes;
      shardOf.set(d.id, `${group}-${n}`);
    }
  }
  return { shards, shardOf, oversized };
}

// ---- git ----

export interface DocChange {
  t: Time;
  commit: string;
  pr?: EntityId;
}

/**
 * Creation and last change of every path, from casxi-build's first-parent log (oldest first, with
 * changes). Renames carry the creation over to the new path; deleted paths are dropped. An archive
 * move that left the content as it was (lib/archive.ts) is not a change.
 */
export function docHistory(commits: GitCommit[]): Map<string, { created: DocChange; lastChanged: DocChange }> {
  const out = new Map<string, { created: DocChange; lastChanged: DocChange }>();
  for (const c of commits) {
    const change: DocChange = { t: c.t, commit: c.sha, ...(c.pr ? { pr: `${BUILD}#${c.pr.number}` } : {}) };
    for (const ch of c.changes) {
      if (ch.status === 'D') {
        out.delete(ch.path);
        continue;
      }
      const old = ch.oldPath ? out.get(ch.oldPath) : undefined;
      if (ch.status === 'R' && ch.oldPath) out.delete(ch.oldPath);
      const prev = out.get(ch.path) ?? old;
      out.set(ch.path, { created: prev?.created ?? change, lastChanged: prev && isPureArchiveMove(ch) ? prev.lastChanged : change });
    }
  }
  return out;
}

// ---- merging with record and proposal entities ----

/**
 * Merge entities that share an id (a HistoryRecord and the Doc of the same file; a proposal Doc
 * from sources/records.ts and the plain Doc). Later entities' defined, non-empty fields win, so
 * pass the Docs first and the specific entities after them; the first occurrence keeps its place.
 */
export function mergeDocEntities(entities: Entity[]): Entity[] {
  const byId = new Map<EntityId, Record<string, unknown>>();
  const order: EntityId[] = [];
  for (const e of entities) {
    const prev = byId.get(e.id);
    if (!prev) {
      byId.set(e.id, { ...e });
      order.push(e.id);
      continue;
    }
    for (const [k, v] of Object.entries(e)) {
      if (v === undefined || v === '') continue;
      if (Array.isArray(v) && v.length === 0 && prev[k] !== undefined) continue;
      prev[k] = v;
    }
  }
  return order.map(id => byId.get(id) as unknown as Entity);
}

// ---- extraction at casxi-build's head ----

export interface DocsExtract {
  /** One Doc per Markdown file (contentShard, created and lastChanged filled). */
  part: Part;
  shards: Record<string, DocShard>;
  backlinks: Backlinks;
  searchDocs: SearchDoc[];
}

/** What one document gives, all but its created, lastChanged and contentShard. */
interface DocRead {
  doc: Doc;
  diagnostics: Diagnostic[];
  /** The links of an active or legacy document. */
  links?: LinkTargets;
  refs: DocRef[];
  /** Its plain text for the search. */
  search: string;
}

/** What a document asks of the repository: whether a Markdown file is there, and whether a SHA as written is a commit of its history. */
type DocFacts = { hasPath(path: string): boolean; isBuildCommit(sha: string): boolean };

/** One document, read once for the entity, the backlinks and the search (lib/memory.ts). */
const DOC: Leaf<{ path: string; text: string }, DocFacts, DocRead> = {
  name: 'doc',
  read({ path, text }, facts, { ctx, old, rules, documents }) {
    const { doc, md, diagnostics } = parseDoc(path, text, ctx, undefined, rules, documents);
    const head = md.frontMatter.data !== undefined || md.frontMatter.error !== undefined;
    const permit = old.permit({ kind: 'reference', file: path }) ?? (doc.kind === 'record' ? old.permit({ kind: 'record', file: doc.id, head }) : undefined);
    return {
      doc, diagnostics,
      ...(doc.lifecycle === 'active' || doc.lifecycle === 'legacy' ? { links: md.destinations() } : {}),
      refs: docRefs(path, md, { paths: { has: p => facts.hasPath(p) }, permit, buildCommit: sha => facts.isBuildCommit(sha) }),
      search: searchTextOf(md),
    };
  },
};

export async function extractDocs(ctx: ExtractCtx, old?: OldReading): Promise<DocsExtract> {
  old ??= await oldReading(ctx.snap);
  const part = emptyPart();
  const [{ rules }, documents] = await Promise.all([readMetadataRules(ctx), readDocumentRules(ctx)]);
  part.diagnostics.push(...documents.diagnostics);
  const paths = await ctx.snap.listMarkdownByOriginalPath();
  const pathSet = new Set(paths);
  for (const p of await ctx.snap.listMarkdown()) {
    if (pathSet.has(p)) continue;
    part.diagnostics.push(diag('warning', 'doc-archived-copy', `${p}: ${originalPath(p)} is still in place; the archived copy is not read`, ctx.src(p)));
  }
  const [texts, log] = await Promise.all([
    Promise.all(paths.map(p => ctx.snap.readText(p))),
    firstParentHistory(ctx),
  ]);
  const history = docHistory(log);
  const facts: DocFacts = { hasPath: p => pathSet.has(p), isBuildCommit: buildCommits(log.map(c => c.sha)) };
  const run = { ctx, old, ...(rules ? { rules } : {}), ...(documents.rules ? { documents: documents.rules } : {}) };
  const docs: Doc[] = [];
  // The links of the active and legacy documents, judged once every document's lifecycle is known; the parsed documents
  // are not kept until then, so that a run never holds all of them.
  const links = new Map<string, LinkTargets>();
  const backlinks: Backlinks = {};
  const searchDocs: SearchDoc[] = [];
  const shardInput: { id: EntityId; text: string }[] = [];
  paths.forEach((path, i) => {
    const text = texts[i];
    if (text === undefined) {
      part.diagnostics.push(diag('error', 'doc-unreadable', `${path}: blob listed but not readable`, ctx.src(path)));
      return;
    }
    const { doc, diagnostics, links: targets, refs, search } = readLeaf(DOC, { path, text }, facts, run);
    part.diagnostics.push(...diagnostics);
    if (targets) links.set(path, targets);
    const h = history.get(path);
    if (h) {
      doc.created = h.created;
      doc.lastChanged = h.lastChanged;
    }
    docs.push(doc);
    shardInput.push({ id: doc.id, text });
    addBacklinks(backlinks, doc.id, refs);
    searchDocs.push({ id: doc.id, kind: doc.kind, title: doc.title, ...(doc.project ? { project: doc.project } : {}), text: search });
  });
  const { shards, shardOf, oversized } = buildShards(shardInput);
  for (const d of docs) d.contentShard = shardOf.get(d.id) ?? '';
  const pathOf = new Map(docs.map(d => [d.id, d.path]));
  for (const id of oversized) {
    part.diagnostics.push(diag('info', 'doc-shard-oversized', `${id}: larger than the ${SHARD_LIMIT / 1024} KB shard limit; kept alone in shard ${shardOf.get(id)}`, ctx.src(pathOf.get(id) ?? id)));
  }
  if (documents.rules) part.diagnostics.push(...await frozenDiagnostics(ctx, documents.rules, log, docs, links));
  part.entities.push(...docs);
  return { part, shards, backlinks, searchDocs };
}

/** The two warnings on frozen material (`frozenEdits`, `frozenBasis`) at the commit `ctx` reads. */
async function frozenDiagnostics(ctx: ExtractCtx, rules: DocumentRules, log: readonly GitCommit[], docs: readonly Doc[], links: ReadonlyMap<string, LinkTargets>): Promise<Diagnostic[]> {
  const out: Diagnostic[] = [];
  const files = new Set(await ctx.snap.list());
  const docAt = new Map(docs.map(d => [d.path, d]));
  const lifecycleAt = (p: string): Lifecycle | undefined => (docAt.has(p) ? docAt.get(p)!.lifecycle : files.has(p) ? lifecycleOf(p, rules).lifecycle : undefined);
  const rulesAt = async (sha: string) => {
    const text = await ctx.build.readFile(sha, DOCUMENTS_PAGE);
    return text === undefined ? undefined : parseDocumentRules(text, ctx).rules;
  };
  for (const e of await frozenEdits(log, sha => ctx.build.readBlob(sha), rulesAt)) {
    const now = [e.path, `${ARCHIVE_DIR}${e.path}`].find(p => files.has(p));
    const moved = e.oldPath !== undefined ? ` (moved from ${e.oldPath})` : '';
    out.push(diag('warning', 'doc-frozen-edited', `${e.path}: frozen material, changed by ${e.commit.slice(0, 7)}${e.pr ? ` (${e.pr})` : ''}${moved} beyond the migration exception (${DOCUMENTS_PAGE}#迁移的例外)`, now ? ctx.src(now) : undefined));
  }
  for (const d of docs) {
    for (const b of frozenBasis(d.path, links.get(d.path) ?? [], lifecycleAt)) {
      out.push(diag('warning', 'doc-frozen-basis', `${d.path}:${b.line}: links to ${b.target} (${b.lifecycle}) without a pinned commit; pin it (https://github.com/casxi-lab/koine/blob/<commit>/<path>, or koine@<commit>:<path>)`, ctx.src(d.path, b.line)));
    }
  }
  return out;
}
