// Document index for every Markdown file in casxi-build: Doc entities (kind by path, H1 title,
// heading anchors and lines, size, front matter, the commits that created and last changed the
// file), text shards the site loads on demand, plain-text search documents and the backlink index
// (entity IDs and links to other documents, with line numbers).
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
  Backlinks, Diagnostic, Doc, DocKind, DocMetadata, DocShard, Entity, EntityId, ProjectId, SearchDoc, Time,
} from '../../shared/model.ts';
import { isPureArchiveMove, originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import type { GitCommit } from '../lib/git.ts';
import { parseMd, plainOf, type MdDoc } from '../lib/md.ts';
import { docScopeOf, fieldApplies, METADATA_PAGE, readMetadataRules, type MetadataRules } from '../lib/metadata.ts';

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
    if (/^plans\/[a-z]+-\d+\.\d+\.md$/.test(path)) return 'stage-plan';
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

const PATH_PROJECTS = new Set<ProjectId>(['krepi', 'kalyx', 'kosmo', 'kyto', 'koine', 'kyma', 'system', 'cas']);

/** Project a document belongs to by its path (directory or file-name prefix), when it is clear. */
export function docProjectOf(path: string): ProjectId | undefined {
  const seg = path.split('/');
  if (seg[0] === 'progress' && seg[1] === 'history') {
    if (seg.length === 3) return 'build';
    const dir = seg[2] as ProjectId;
    return PATH_PROJECTS.has(dir) ? dir : 'build';
  }
  const dir = posix.dirname(path);
  if (!/^(?:plans|progress\/projects|progress\/archive|progress\/data|docs\/proposals|docs\/research)(?:\/|$)/.test(dir)) return undefined;
  // The sub-directory token (`docs/research/kosmo-target/…`, `progress/data/kalyx-0.2/…`), else
  // the first file-name token (`krepi-0.1.md`, `archive/cas-0.5.md`).
  const candidates = [...(seg.length > 3 && (seg[0] === 'docs' || seg[0] === 'progress') ? [seg[2]] : []), posix.basename(path)];
  for (const part of candidates) {
    const token = /^([a-z]+)(?=[-.])/.exec(part)?.[1] as ProjectId | undefined;
    if (token && PATH_PROJECTS.has(token)) return token;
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
 * architecture, governance or product document with front matter gets its `fields`.
 */
export function parseDoc(path: string, text: string, ctx: ParseCtx, md: MdDoc = parseMd(text), rules?: MetadataRules): DocResult {
  const id = originalPath(path);
  const diagnostics: Diagnostic[] = [];
  const fm = md.frontMatter;
  if (fm.error) {
    diagnostics.push(diag('warning', 'front-matter-invalid', `${path}: front matter ignored: ${fm.error}`, ctx.src(path, fm.errorLine ?? 1)));
  } else if (fm.warnings) {
    diagnostics.push(diag('warning', 'front-matter-forbidden', `${path}: front matter uses ${fm.warnings.join(', ')} (${METADATA_PAGE}#块的写法)`, ctx.src(path, 1, fm.endLine)));
  }
  const h1s = md.headings.filter(h => h.depth === 1);
  if (h1s.length !== 1) {
    diagnostics.push(diag('warning', 'doc-title-count', `${path}: ${h1s.length} H1 headings (expected exactly one)`, ctx.src(path, h1s[1]?.line ?? 1)));
  }
  const h1 = h1s[0];
  const scope = docScopeOf(id, rules?.researchGroups);
  const project = scope.project ?? docProjectOf(id);
  const fields = fm.data && scope.scope ? docFields(fm.data, scope.scope, rules, ctx.src(path, 1, fm.endLine), diagnostics) : undefined;
  const doc: Doc = {
    id,
    kind: docEntityKind(id),
    title: h1?.text || posix.basename(path, '.md'),
    ...(project ? { project } : {}),
    src: ctx.src(path),
    path,
    docKind: docKindOf(id),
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
}

export interface DocRefOptions {
  /** casxi-build paths at the commit; links to Markdown files outside it are dropped. */
  paths?: ReadonlySet<string>;
  /** Repository of bare `#N` / `PR #N` (casxi-build when omitted). */
  prRepo?: string;
  /** Repository of `main@sha` (casxi-build when omitted). */
  mainRepo?: string;
}

const ADR_FILE = /^docs\/decisions\/(\d{4})-[^/]*\.md$/;

/**
 * Mentions in a document, one entry per (target, line): IDs found by scanRefs on every line
 * (link destinations masked, so anchors and URLs are not read as IDs), links to other Markdown
 * documents (an ADR file also counts as its `ADR-NNNN`) and GitHub PR/commit URLs. The document
 * itself is never a target. A linked document is named by its id (lib/archive.ts).
 */
export function docRefs(path: string, md: MdDoc, opts: DocRefOptions = {}): DocRef[] {
  const out: DocRef[] = [];
  const seen = new Set<string>();
  const self = originalPath(path);
  const push = (target: EntityId, line: number) => {
    if (target === self) return;
    const key = `${target}\0${line}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ target, line });
  };
  const scan = { prRepo: opts.prRepo, mainRepo: opts.mainRepo };
  md.lines.forEach((raw, i) => {
    if (raw.trim() === '') return;
    const line = i + 1;
    for (const r of scanRefs(maskUrls(raw), scan)) push(r.id, line);
    for (const g of githubRefs(raw)) push(g.id, line);
  });
  for (const link of md.links()) {
    const target = resolveDocLink(path, link.url);
    if (!target || !target.endsWith('.md')) continue;
    if (opts.paths && !opts.paths.has(target)) continue;
    push(originalPath(target), link.line);
    const adr = ADR_FILE.exec(target);
    if (adr) push(`ADR-${adr[1]}`, link.line);
  }
  return out.sort((a, b) => a.line - b.line || (a.target < b.target ? -1 : a.target > b.target ? 1 : 0));
}

/** Repository whose `main@sha` a document means: the component of a component history record. */
export function mainRepoOf(path: string): string | undefined {
  const m = /^progress\/history\/(krepi|kalyx|kosmo|kyto|koine)\//.exec(path);
  return m?.[1];
}

/** Add one document's refs to a Backlinks map. */
export function addBacklinks(into: Backlinks, from: EntityId, refs: DocRef[]): void {
  for (const r of refs) (into[r.target] ??= []).push({ from, line: r.line });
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
      const bytes = Buffer.byteLength(JSON.stringify(d.id), 'utf8') + Buffer.byteLength(JSON.stringify(d.text), 'utf8') + 2;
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

export async function extractDocs(ctx: ExtractCtx): Promise<DocsExtract> {
  const part = emptyPart();
  const { rules } = await readMetadataRules(ctx);
  const paths = await ctx.snap.listMarkdownByOriginalPath();
  const pathSet = new Set(paths);
  for (const p of await ctx.snap.listMarkdown()) {
    if (pathSet.has(p)) continue;
    part.diagnostics.push(diag('warning', 'doc-archived-copy', `${p}: ${originalPath(p)} is still in place; the archived copy is not read`, ctx.src(p)));
  }
  const [texts, log] = await Promise.all([
    Promise.all(paths.map(p => ctx.snap.readText(p))),
    ctx.build.firstParentLog(ctx.buildHead),
  ]);
  const history = docHistory(log);
  const docs: Doc[] = [];
  const backlinks: Backlinks = {};
  const searchDocs: SearchDoc[] = [];
  const shardInput: { id: EntityId; text: string }[] = [];
  paths.forEach((path, i) => {
    const text = texts[i];
    if (text === undefined) {
      part.diagnostics.push(diag('error', 'doc-unreadable', `${path}: blob listed but not readable`, ctx.src(path)));
      return;
    }
    const { doc, md, diagnostics } = parseDoc(path, text, ctx, undefined, rules);
    part.diagnostics.push(...diagnostics);
    const h = history.get(path);
    if (h) {
      doc.created = h.created;
      doc.lastChanged = h.lastChanged;
    }
    docs.push(doc);
    shardInput.push({ id: doc.id, text });
    addBacklinks(backlinks, doc.id, docRefs(path, md, { paths: pathSet, mainRepo: mainRepoOf(doc.id) }));
    searchDocs.push({ id: doc.id, kind: doc.kind, title: doc.title, ...(doc.project ? { project: doc.project } : {}), text: searchTextOf(md) });
  });
  const { shards, shardOf, oversized } = buildShards(shardInput);
  for (const d of docs) d.contentShard = shardOf.get(d.id) ?? '';
  const pathOf = new Map(docs.map(d => [d.id, d.path]));
  for (const id of oversized) {
    part.diagnostics.push(diag('info', 'doc-shard-oversized', `${id}: larger than the ${SHARD_LIMIT / 1024} KB shard limit; kept alone in shard ${shardOf.get(id)}`, ctx.src(pathOf.get(id) ?? id)));
  }
  part.entities.push(...docs);
  return { part, shards, backlinks, searchDocs };
}
