// Slice command (`npm run slice -- <task-id>`): the context one task needs, read from an existing
// bundle and, for the files the bundle does not hold, from the repositories through read-only git.
// It never runs the extractor and never writes to the bundle or a repository.
//
// The mandatory layer is a list of segments, each a run of consecutive lines of one document as
// written, with its repository, path, first and last line and commit; the kinds and their order are
// in shared/slice.ts (SegmentKind): the task's plan row, the shared-criteria blocks it names, its
// status row, its last three records, the owner decisions and findings that are its, sections of
// the components it names (by the headings of COMPONENT_HEADINGS and by the anchors its references
// write; first those that a context segment cut or dropped by the cap gives), its dependencies'
// rows and records, the rows of the prerequisite tables (T06) in which it or its criteria wait (by
// the bundle's edges), and the entries of its latest start record's (or single record's) `context`
// key (a file, a section, or lines, `:<line>` or `:<first>–<last>`, at the commit the entry names);
// a single record's two parts are two record lines. The layer's size is the
// UTF-8 bytes of the segments' lines, each with its newline; over CAP, segments are kept in order
// while they fit, the first that does not fit is cut after its last whole line within the cap
// (dropped when not even one line fits) and every later one is dropped. The pointer layer lists,
// without their text, the ADRs, architecture and research documents and contracts the segments
// cite (all of them, before the cap), and the component sections and context entries that could
// not be read. The components the task names come with the number of sections taken of each
// (Slice.components).
// Lifecycles are those the bundle's documents carry (koine's docs/governance/documents.md): a context
// entry naming a frozen or archived document is a pointer, not a segment; segments and pointers of
// legacy documents name their successors, pointers of frozen and archived ones say so.
//
// Output is text, or with --json one Slice of shared/slice.ts. Exit code 0 with a slice (a
// truncated one too), 1 when the argument is not a task of the bundle (one line on standard error,
// nothing on standard output), 2 on a usage error or when there is no bundle (core.json or a text
// shard it needs missing, unreadable, not JSON or not of a bundle's shape, or without a line the
// layer quotes), 3 on any other failure (nothing on standard output; the message on one line, then
// the stack trace, on standard error). A file that git cannot give is never an error: it is noted
// in the output.
//
// The bundle is the directory given by --data, else the ATLAS_DATA_OUT environment variable, else
// public/data (where `npm run sync` writes it), as for the query command; relative paths are
// resolved from the cwd. It reads core.json and the shards under docs/ that hold the documents it
// quotes. Repositories are found as the extractor finds them (CASXI_REPOS, else under
// REPOSITORY_ROOT; extractor/lib/repos.ts) and read with git rev-parse, cat-file and ls-tree only.

import { posix } from 'node:path';
import { parseArgs } from 'node:util';
import {
  HIDDEN_LIFECYCLES, type ComponentRef, type ContextEntry, type ContractDoc, type Criterion, type Doc, type DocShard, type Edge, type Entity, type EntityId,
  type HistoryRecord, type Lifecycle, type Section, type Task,
} from '../shared/model.ts';
import { scanRefs } from '../shared/ids.ts';
import type {
  DependencyPart, NoteReason, PointerKind, SectionTake, SegmentKind, Slice, SliceComponent, SliceContext, SliceNote, SlicePointer, SlicePrerequisite,
  SliceSegment,
} from '../shared/slice.ts';
import { buildAtlas, isDoc, type Atlas } from '../src/data/atlas.ts';
import { componentIndex, taskComponents, type AnchorRef, type ComponentIndex, type OwnRecord, type TaskRefs } from '../extractor/component-refs.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { parseMd } from '../parse/md.ts';
import { isRepo, repoDir } from '../extractor/lib/repos.ts';
import { normalizeFragment } from '../parse/slug.ts';
import { CONTRACT_REPOS, DOC_ORDER } from '../extractor/sources/contracts.ts';
import { dataDir, isCore, isObject, NoBundleError, otherFailure, readBundleFile } from '../query/main.ts';

/** The environment a run reads (`--data` defaults, where the repositories are). */
export type Env = Readonly<Record<string, string | undefined>>;

/** The cap of the mandatory layer, in bytes. */
export const CAP = 65_536;

/**
 * The level-2 headings whose sections the `component` segments take, by the kind of file: the
 * entry table (krepi's and kyto's Entry points, kalyx's Interface), the state fields, the open
 * obligations and the deviations still open of a contract; the scope of the requirements; the
 * dependencies of a specification; what a proof leaves open. None of the architecture document.
 */
export const COMPONENT_HEADINGS: Readonly<Record<ContractDoc, readonly string[]>> = {
  contract: ['Entry points', 'Interface', 'State fields', 'Open obligations', 'Current deviations'],
  requirements: ['Scope'],
  specification: ['Dependencies'],
  proof: ['Unclosed dependencies', 'Not proved'],
  architecture: [],
};

const USAGE = 'usage: npm run slice -- <task-id> [--data <dir>] [--json]';

/** The options of `npm run slice`. */
export interface SliceOptions {
  /** The task id. */
  task: string;
  /** `--data <dir>`, as given. */
  data?: string;
  json: boolean;
}

/** A command line `parseSliceArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run slice`; throws UsageError. */
export function parseSliceArgs(argv: readonly string[]): SliceOptions {
  let parsed: { values: { data?: string; json?: boolean }; positionals: string[] };
  try {
    parsed = parseArgs({
      args: [...argv],
      options: { data: { type: 'string' }, json: { type: 'boolean' } },
      strict: true,
      allowPositionals: true,
    });
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const [task, ...extra] = parsed.positionals;
  if (task === undefined) throw new UsageError('missing task id');
  if (extra.length > 0) throw new UsageError(`unexpected argument ${extra[0]}`);
  return { task, ...(parsed.values.data !== undefined ? { data: parsed.values.data } : {}), json: parsed.values.json ?? false };
}

// ------------------------------------------------------------------------------------------------
// Document text

/** The lines of a document's text in the bundle (Doc.contentShard); throws NoBundleError. */
export type LinesOf = (doc: Doc) => Promise<string[]>;

const isShard = (v: unknown): v is DocShard => isObject(v) && Object.values(v).every(t => typeof t === 'string');

/** Lines from the shards of the bundle in `dir`, each shard read once. */
export function shardLines(dir: string): LinesOf {
  const shards = new Map<string, Promise<DocShard>>();
  const lines = new Map<EntityId, string[]>();
  return async doc => {
    const done = lines.get(doc.id);
    if (done) return done;
    const file = `docs/${doc.contentShard}.json`;
    let shard = shards.get(doc.contentShard);
    if (!shard) {
      shard = readBundleFile(dir, file, isShard, 'an object of texts');
      shards.set(doc.contentShard, shard);
    }
    const text = (await shard)[doc.id];
    if (text === undefined) throw new NoBundleError(`no bundle in ${dir}: ${file} has no text for ${doc.id}`);
    const out = text.split('\n');
    lines.set(doc.id, out);
    return out;
  };
}

// ------------------------------------------------------------------------------------------------
// Files through git

/** A file of a repository at a commit, or why git could not give it. */
export type GitFile =
  | { ok: true; sha: string; text: string; bytes: number }
  | { ok: false; sha?: string; note: SliceNote };

const note = (reason: NoteReason, text: string): SliceNote => ({ reason, text });
const short = (sha: string) => sha.slice(0, 7);

/** What a segment or pointer of a document says of its lifecycle: legacy (and its successors), frozen or archived. */
export function lifecycleNote(doc: { lifecycle?: Lifecycle; successor?: string[] } | undefined): { lifecycle?: Lifecycle; successor?: string[] } {
  const l = doc?.lifecycle;
  if (l !== 'legacy' && l !== 'frozen' && l !== 'archived') return {};
  return { lifecycle: l, ...(l === 'legacy' && doc?.successor?.length ? { successor: doc.successor } : {}) };
}

/**
 * Files of the repositories at commits, read with `git rev-parse` and `git cat-file`, and the
 * contract paths of a commit with `git ls-tree` (contractEndingWith), from the directories where
 * the extractor finds the repositories (extractor/lib/repos.ts); nothing is fetched or written.
 * Each file is read once per run.
 */
export class RepoFiles {
  private readonly repos = new Map<string, GitRepo | undefined>();
  private readonly files = new Map<string, Promise<GitFile>>();
  private readonly titles = new Map<string, string | undefined>();
  private readonly contracts = new Map<string, Promise<string[]>>();

  constructor(private readonly env: Env) {}

  /** `path` in repository `key` at the commit `rev` (a full or abbreviated SHA). */
  read(key: string, rev: string, path: string): Promise<GitFile> {
    const k = `${key}\0${rev}\0${path}`;
    let f = this.files.get(k);
    if (!f) {
      f = this.load(key, rev, path);
      this.files.set(k, f);
    }
    return f;
  }

  /**
   * The one `<dir>/contract.md` at `sha` whose path ends with `/<path>` (`boot/contract.md` names
   * `docs/domains/boot-platform/boot/contract.md`), or undefined when there is none or more than one.
   */
  async contractEndingWith(key: string, sha: string, path: string): Promise<string | undefined> {
    const k = `${key}\0${sha}`;
    let all = this.contracts.get(k);
    if (!all) {
      const repo = this.repo(key);
      all = repo ? repo.lsTree(sha).then(es => es.map(e => e.path).filter(p => p.endsWith('/contract.md')), () => []) : Promise.resolve([]);
      this.contracts.set(k, all);
    }
    const found = (await all).filter(p => p.endsWith(`/${path}`));
    return found.length === 1 ? found[0] : undefined;
  }

  /** The plain text of a contract's first H1 (parse/md.ts), parsed once per file. */
  title(key: string, f: GitFile & { ok: true }, path: string): string | undefined {
    const k = `${key}\0${f.sha}\0${path}`;
    if (!this.titles.has(k)) this.titles.set(k, parseMd(f.text).title);
    return this.titles.get(k);
  }

  private repo(key: string): GitRepo | undefined {
    if (!this.repos.has(key)) {
      const dir = repoDir(key, this.env as NodeJS.ProcessEnv);
      this.repos.set(key, isRepo(dir) ? new GitRepo(dir, key) : undefined);
    }
    return this.repos.get(key);
  }

  private async load(key: string, rev: string, path: string): Promise<GitFile> {
    const repo = this.repo(key);
    if (!repo) return { ok: false, note: note('repository-unreadable', `repository ${key} is not readable: there is no git checkout of it`) };
    const sha = await repo.resolveRef(rev);
    if (!sha) return { ok: false, note: note('commit-missing', `commit ${rev} is not in repository ${key}`) };
    const o = path.includes('\n') ? undefined : await repo.readObject(`${sha}:${path}`);
    if (!o || o.type !== 'blob') return { ok: false, sha, note: note('file-missing', `${path} is not a file of ${key} at ${short(sha)}`) };
    return { ok: true, sha, text: o.data.toString('utf8'), bytes: o.data.length };
  }

  /** Stop the git children. */
  close(): void {
    for (const r of this.repos.values()) r?.close();
  }
}

// ------------------------------------------------------------------------------------------------
// Context entries

/** The start-record template; its front matter has the `context` key from the commit that added it. */
const TEMPLATE = 'templates/task-start.md';

/** The number of lines of a text split at newlines: the empty string after a final newline is not one. */
const lineCount = (lines: readonly string[]) => (lines.at(-1) === '' ? lines.length - 1 : lines.length);

type Heading = { depth: number; anchor: string; line: number };

/** The section whose heading has `anchor`: from it to the line before the next heading of the same or
 *  a higher level, else to `last`. */
export function sectionOf(headings: readonly Heading[], anchor: string, last: number): { line: number; endLine: number } | undefined {
  const want = normalizeFragment(anchor);
  const k = headings.findIndex(h => h.anchor === want);
  if (k < 0) return undefined;
  const next = headings.slice(k + 1).find(h => h.depth <= headings[k].depth);
  return { line: headings[k].line, endLine: next ? next.line - 1 : last };
}

// ------------------------------------------------------------------------------------------------
// Pointers

/** The implementation repositories whose contracts are pointers. */
const IMPLEMENTATION = new Set(['krepi', 'kalyx', 'kosmo', 'kyto']);
/** Document kinds whose backticked contract paths name the page's project's repository. */
const PLAN_KINDS = new Set(['stage-plan', 'project-plan', 'target-scope', 'status']);
const POINTER_ORDER: PointerKind[] = ['adr', 'architecture', 'research', 'contract', 'component', 'context'];

const DIR_CONTRACT = String.raw`(?:[0-9A-Za-z_.-]+/)+contract\.md`;
/** `<repository>@<commit>:<dir>/contract.md` (the commit may be backticked). */
const CONTRACT_AT = new RegExp(String.raw`(?<![0-9A-Za-z_.-])(krepi|kalyx|kosmo|kyto)@\x60?([0-9a-f]{7,40})\x60?:(${DIR_CONTRACT})(?![0-9A-Za-z_.-])`, 'g');
/** A GitHub file link: owner, name, revision (one path segment) and path (URL characters only). */
const GITHUB_FILE = /https:\/\/github\.com\/([0-9A-Za-z_.-]+)\/([0-9A-Za-z_.-]+)\/blob\/([0-9A-Za-z_.-]+)\/([0-9A-Za-z_.~%\/-]+)/g;
/** The destination of an inline link `[text](destination "title")`. */
const INLINE_LINK = /\]\(\s*<?([^()\s<>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const CODE_SPAN = /`([^`\n]+)`/g;
const IS_CONTRACT_PATH = new RegExp(String.raw`^${DIR_CONTRACT}$`);

/** The repository path a relative link in the file at `from` names (no scheme, no fragment). */
export function linkTarget(from: string, url: string): string | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('#') || url.startsWith('//')) return undefined;
  let target = url.replace(/[#?].*$/s, '');
  try {
    target = decodeURIComponent(target);
  } catch { /* kept as written */ }
  if (target === '') return undefined;
  const p = posix.normalize(target.startsWith('/') ? target.slice(1) : posix.join(posix.dirname(from), target));
  return p === '.' || p.startsWith('../') || p === '..' ? undefined : p;
}

/** A koine file pinned to a commit, as citations write it: `koine@<commit>:` or `casxi-build@<commit>:` before the path. */
const PINNED_KOINE = /^(?:koine|casxi-build)@[0-9a-f]{7,40}:/;

/**
 * A backticked path: without a leading `./`, a `#anchor` or a `:<line>` / `:<first>–<last>` suffix;
 * a koine file pinned to a commit (`koine@<commit>:<path>`, `casxi-build@<commit>:<path>`) by its
 * path. Other repositories' `<repository>@<commit>:<path>` are not paths of koine.
 */
export function codePath(span: string): string | undefined {
  const s = span.trim().replace(PINNED_KOINE, '').replace(/^\.\//, '').replace(/#.*$/s, '').replace(/:\d+(?:[–-]\d+)?$/, '');
  return s !== '' && !/\s/.test(s) && !s.includes('@') && !s.includes('://') ? s : undefined;
}

/** What a segment cites, before it is looked up: a koine entity, or a contract at a revision. */
type Citation =
  | { kind: 'adr' | 'doc'; id: EntityId }
  | { kind: 'contract'; repo: string; rev?: string; path: string; short?: true };

// ------------------------------------------------------------------------------------------------
// Segments

/** A segment before the cap: its lines and what it is. */
export interface Draft extends Omit<SliceSegment, 'bytes' | 'cut' | 'keptBytes' | 'keptEndLine' | 'text'> {
  lines: string[];
}

const encoder = new TextEncoder();
/** UTF-8 bytes of a line with its newline. */
const lineBytes = (line: string) => encoder.encode(line).length + 1;

/**
 * The task's row in a table: the first table row (a header row included) whose first cell is the
 * id, backticked or not, as the parse layer splits the tables (parse/md.ts).
 */
export function rowOf(lines: string[], id: EntityId): number | undefined {
  let found: number | undefined;
  const see = (cells: readonly string[], line: number) => {
    if ((cells[0] === id || cells[0] === `\`${id}\``) && (found === undefined || line < found)) found = line;
  };
  for (const t of parseMd(lines.join('\n')).tables()) {
    see(t.headersRaw, t.line);
    for (const r of t.rows) see(r.cells, r.line);
  }
  return found;
}

/** A shared-criteria block: its first and last line (1-based). */
interface Block { line: number; endLine: number }

const BLOCK_STARTS: { re: RegExp; oneLine: boolean }[] = [
  { re: /^\*\*([A-Z]{2})：/, oneLine: false },          // **AT：…** and what follows, to the next block
  { re: /^- \*\*共用判据 ([A-Z]{2})（/, oneLine: true },  // - **共用判据 CS（…）**：…
  { re: /^- \*\*(CP-[A-Z0-9]+)[ 。]/, oneLine: true },   // - **CP-1 候选。** …
];

/** The plan's 共用判据 section (the lines after its heading) and the lines where its blocks start. */
export function sharedSection(doc: Doc, lines: readonly string[]): { first: number; last: number; starts: { n: number; code: string; oneLine: boolean }[] } | undefined {
  const k = doc.headings.findIndex(h => h.depth === 2 && h.text.trim() === '共用判据');
  if (k < 0) return undefined;
  const first = doc.headings[k].line + 1;
  const next = doc.headings.slice(k + 1).find(h => h.depth <= 2);
  const last = next ? next.line - 1 : lines.length;
  const starts: { n: number; code: string; oneLine: boolean }[] = [];
  for (let n = first; n <= last; n++) {
    for (const { re, oneLine } of BLOCK_STARTS) {
      const m = re.exec(lines[n - 1]);
      if (m) starts.push({ n, code: m[1], oneLine });
    }
  }
  return { first, last, starts };
}

/** The blocks of the plan's 共用判据 section by code. */
function sharedBlocks(doc: Doc, lines: string[]): Map<string, Block> {
  const blocks = new Map<string, Block>();
  const section = sharedSection(doc, lines);
  if (!section) return blocks;
  const { last, starts } = section;
  starts.forEach((s, i) => {
    let end = s.oneLine ? s.n : (starts[i + 1]?.n ?? last + 1) - 1;
    while (end > s.n && lines[end - 1].trim() === '') end--;
    if (!blocks.has(s.code)) blocks.set(s.code, { line: s.n, endLine: end });
  });
  return blocks;
}

/** The shared-criteria codes a row names, in the order it names them (ranges expanded). */
export function sharedRefs(row: string): string[] {
  const found: { at: number; codes: string[] }[] = [];
  for (const m of row.matchAll(/共用判据\s*([A-Z]{2})(?![A-Za-z0-9-])/g)) found.push({ at: m.index, codes: [m[1]] });
  for (const m of row.matchAll(/(?<![A-Za-z0-9-])(CP-[A-Z]?)(\d+)(?:–(CP-[A-Z]?)(\d+))?(?![A-Za-z0-9])/g)) {
    const [, prefix, from, toPrefix, to] = m;
    const codes = [`${prefix}${from}`];
    if (to !== undefined && toPrefix === prefix && Number(to) >= Number(from)) {
      for (let i = Number(from) + 1; i <= Number(to); i++) codes.push(`${prefix}${i}`);
    } else if (to !== undefined) {
      codes.push(`${toPrefix}${to}`);
    }
    found.push({ at: m.index, codes });
  }
  for (const m of row.matchAll(/(?<![A-Za-z0-9-])(CP-[A-Z])(?![A-Za-z0-9-])/g)) found.push({ at: m.index, codes: [m[1]] });
  found.sort((a, b) => a.at - b.at);
  return [...new Set(found.flatMap(f => f.codes))];
}

/** The drafts of one task's layer, how its context key was read, what the layer cites, and the
 *  components the task names. */
export interface Layer {
  drafts: Draft[];
  context: SliceContext;
  pointers: SlicePointer[];
  components: SliceComponent[];
}

/** The task's own records (`HistoryRecord.task` is the task), in the order of Task.records, with
 *  their text as the bundle holds it: what extractor/component-refs.ts reads. */
export async function ownRecords(atlas: Atlas, task: Task, linesOf: LinesOf): Promise<OwnRecord[]> {
  const out: OwnRecord[] = [];
  for (const id of task.records) {
    const r = atlas.getAs(id, 'record');
    if (!r || r.task !== task.id) continue;
    const text = isDoc(r) ? (await linesOf(r)).join('\n') : undefined;
    out.push({
      id: r.id, dir: r.dir, artifacts: r.artifacts, ...(r.context ? { context: r.context } : {}), ...(r.src ? { src: r.src } : {}),
      ...(text !== undefined ? { text } : {}),
    });
  }
  return out;
}

/** The components of the bundle, indexed as the join indexes them (the repositories it read). */
export function bundleComponents(atlas: Atlas): ComponentIndex {
  return componentIndex(atlas.ofKind('component'), CONTRACT_REPOS.filter(k => atlas.repos.get(k)?.head));
}

/**
 * What the task's row and own records name, read again as the join read them (component-refs.ts):
 * the slice takes `anchors` from it, and Task.components from the bundle.
 */
export async function componentRefs(atlas: Atlas, task: Task, linesOf: LinesOf, index = bundleComponents(atlas)): Promise<TaskRefs> {
  const criteria = task.criteria.map(id => atlas.getAs(id, 'criterion')).filter((c): c is Criterion => !!c);
  return taskComponents(task, criteria, await ownRecords(atlas, task, linesOf), index);
}

/** Builds the segments and pointers of one task's slice from a loaded bundle. */
class Slicer {
  constructor(
    private readonly atlas: Atlas, private readonly linesOf: LinesOf, private readonly dir: string, private readonly files: RepoFiles,
  ) {}

  private broken(what: string): never {
    throw new NoBundleError(`no bundle in ${this.dir}: ${what}`);
  }

  private doc(path: string, whose: string): Doc {
    const doc = this.atlas.fileAt(path)?.doc;
    if (!doc) this.broken(`${whose} names ${path}, which is not a document of the bundle`);
    return doc;
  }

  private sha(doc: Doc): string {
    const repo = doc.src?.repo ?? 'casxi-build';
    const head = this.atlas.repos.get(repo)?.head;
    if (!head) this.broken(`${doc.id} is in ${repo}, which is not a repository of the bundle`);
    return head;
  }

  /** A draft of lines `line`–`endLine` of `doc`. */
  private async draft(kind: SegmentKind, id: string, doc: Doc, line: number, endLine: number, extra: Partial<Draft> = {}): Promise<Draft> {
    const lines = await this.linesOf(doc);
    if (line < 1 || endLine > lines.length) this.broken(`${doc.path} has no line ${endLine > lines.length ? endLine : line} (for ${id})`);
    return {
      kind, id, ...extra, repo: doc.src?.repo ?? 'casxi-build', path: doc.path, sha: this.sha(doc), line, endLine,
      lines: lines.slice(line - 1, endLine),
    };
  }

  /** The task's plan row. */
  private async planRow(kind: SegmentKind, task: Task, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    if (!task.src?.line) return undefined;
    const doc = this.doc(task.src.path, task.id);
    return this.draft(kind, task.id, doc, task.src.line, task.src.endLine ?? task.src.line, extra);
  }

  /**
   * The plan whose 共用判据 section holds the blocks the task's row names: the page of the row, or,
   * when the row is on a milestone page of a stage plan split by milestone (`<plan>-<milestone>.md`,
   * ADR-0066), the version's plan, the index page that keeps the section.
   */
  private criteriaPlan(task: Task): Doc {
    const own = this.doc(task.src!.path, task.id);
    const plan = this.atlas.getAs(task.version, 'version')?.plan;
    const segment = task.milestone?.split('/').at(-1)?.toLowerCase();
    if (!plan || !segment || !plan.endsWith('.md') || task.src!.path !== `${plan.slice(0, -'.md'.length)}-${segment}.md`) return own;
    return this.atlas.docs.get(plan) ?? own;
  }

  /**
   * Lines `line`–`endLine` of a file the bundle does not hold, read through git at the commit `src` names (a
   * switched stage's rendered page on the `ledger` branch, koine/0.3/A05/T02 D3); undefined when git cannot give it.
   */
  private async fileDraft(kind: SegmentKind, id: string, src: { repo: string; sha: string; path: string }, line: number, endLine: number, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    const f = await this.files.read(src.repo, src.sha, src.path);
    if (!f.ok) return undefined;
    const lines = f.text.split('\n');
    if (line < 1 || endLine > lines.length) this.broken(`${src.path} at ${short(f.sha)} has no line ${endLine > lines.length ? endLine : line} (for ${id})`);
    return { kind, id, ...extra, repo: src.repo, path: src.path, sha: f.sha, line, endLine, lines: lines.slice(line - 1, endLine) };
  }

  /**
   * A draft of the line of an entity's source: from the bundle, or through git when it is on the `ledger` branch (a switched
   * stage's rendered page; the event that registered a decision or finding of a stage the project left, koine/0.3/A04/T07 D2).
   */
  private async sourceLine(kind: SegmentKind, id: string, src: { repo: string; sha: string; path: string; line?: number }, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    if (!src.line) return undefined;
    if (/^(?:snapshot|events)\//.test(src.path)) return this.fileDraft(kind, id, src, src.line, src.line, extra);
    return this.draft(kind, id, this.doc(src.path, id), src.line, src.line, extra);
  }

  /**
   * The task's row on its version's status page; when that page is split by milestone (ADR-0066),
   * on the milestone page beside it (`<page>-<milestone>.md`), which holds the task rows. A switched stage's
   * row is on the export's rendered page (Version.ledger; koine/0.3/A05/T02 D3), read through git at the
   * `ledger` commit the bundle read; none while the export has not written the stage.
   */
  private async statusRow(kind: SegmentKind, task: Task, extra: Partial<Draft> = {}): Promise<Draft | undefined> {
    const version = this.atlas.getAs(task.version, 'version');
    if (version?.ledger) {
      if (!version.ledger.page) return undefined;
      const src = { repo: version.src?.repo ?? 'casxi-build', sha: version.ledger.sha, path: version.ledger.page };
      const f = await this.files.read(src.repo, src.sha, src.path);
      const n = f.ok ? rowOf(f.text.split('\n'), task.id) : undefined;
      return n === undefined ? undefined : this.fileDraft(kind, task.id, src, n, n, extra);
    }
    if (!version?.statusPage) return undefined;
    const doc = this.atlas.docs.get(version.statusPage) ?? this.broken(`${version.id} names the status page ${version.statusPage}, which is not a document of the bundle`);
    const segment = task.milestone?.split('/').at(-1)?.toLowerCase();
    const page = segment && version.statusPage.endsWith('.md') ? this.atlas.docs.get(`${version.statusPage.slice(0, -'.md'.length)}-${segment}.md`) : undefined;
    for (const d of page ? [page, doc] : [doc]) {
      const n = rowOf(await this.linesOf(d), task.id);
      if (n !== undefined) return this.draft(kind, task.id, d, n, n, extra);
    }
    return undefined;
  }

  /**
   * A record's quoted lines: its criteria line, else its first H1. A single record (ADR-0083) is its task's start and
   * close records in one: its two parts each give a line, the start part its first H1 (as a start record, which has no
   * criteria line) and, once completed, the close part its criteria line (as a close record); a single record in its
   * draft stage has no criteria line yet (koine/0.3/A03/T00 inventory no 29).
   */
  private async recordLines(kind: SegmentKind, id: EntityId, extra: Partial<Draft> = {}): Promise<Draft[]> {
    const r = this.atlas.get(id);
    if (!r || r.kind !== 'record' || !isDoc(r)) this.broken(`the record ${id} is not a record of the bundle`);
    const rec = r as HistoryRecord & Doc;
    const h1 = rec.headings.find(h => h.depth === 1)?.line;
    const record = (part?: 'start' | 'close') => ({ kind: rec.recordKind, ...(rec.day !== undefined ? { day: rec.day } : {}), bytes: rec.bytes, ...(part ? { part } : {}) });
    if (rec.recordKind === 'single') {
      const parts: [number | undefined, 'start' | 'close'][] = [[h1, 'start'], [rec.criteriaLine, 'close']];
      const out: Draft[] = [];
      for (const [n, part] of parts) if (n !== undefined) out.push(await this.draft(kind, id, rec, n, n, { ...extra, record: record(part) }));
      return out;
    }
    const n = rec.criteriaLine ?? h1;
    if (n === undefined) return [];
    return [await this.draft(kind, id, rec, n, n, { ...extra, record: record() })];
  }

  /** The head the bundle read for a repository. */
  private head(repo: string): string | undefined {
    return this.atlas.repos.get(repo)?.head;
  }

  async layer(task: Task): Promise<Layer> {
    const own = await this.segments(task);
    const deps = await this.dependencies(task);
    const pre = await this.prerequisites(task);
    // The context entries first: the component sections they give are not taken again while their
    // segments are kept whole within the cap. An entry that names lines gives no section.
    const ctx: Draft[] = [];
    const noted: SlicePointer[] = [];
    const named = new Set<string>();
    const byLines = new Set<Draft>();
    const context = await this.context(task, ctx, noted, named, byLines);
    const gives = ctx.filter(d => !byLines.has(d));
    const anchors = (task.components ?? []).length > 0 ? (await componentRefs(this.atlas, task, this.linesOf)).anchors : [];
    // The sections a cut or dropped context segment gives come back to item 7, ahead of the others,
    // and can only push later context segments out of the cap, never bring one back: so recompute
    // with the context segments kept whole until they stay the same (at most once per entry).
    let whole: ReadonlySet<Draft> = new Set(gives);
    let comp = await this.components(task, gives, whole, anchors);
    for (let n = 0; n < gives.length && comp.components.length > 0; n++) {
      const before = [...own, ...comp.drafts, ...deps, ...pre];
      const segments = applyCap([...before, ...ctx]);
      const kept = new Set(gives.filter(d => whole.has(d) && segments[before.length + ctx.indexOf(d)].cut === undefined));
      if (kept.size === whole.size) break;
      whole = kept;
      comp = await this.components(task, gives, whole, anchors);
    }
    const drafts = [...own, ...comp.drafts, ...deps, ...pre, ...ctx];
    const pointers = [...await this.pointers(drafts, named), ...comp.pointers, ...noted];
    pointers.sort((a, b) => POINTER_ORDER.indexOf(a.kind) - POINTER_ORDER.indexOf(b.kind));
    return { drafts, context, pointers, components: comp.components };
  }

  /** Items 1-6 of the layer. */
  async segments(task: Task): Promise<Draft[]> {
    const out: Draft[] = [];
    const push = (d: Draft | undefined) => { if (d) out.push(d); };

    // 1, 2: the plan row and the shared-criteria blocks it names.
    const row = await this.planRow('task-row', task);
    push(row);
    if (row) {
      const plan = this.criteriaPlan(task);
      const blocks = sharedBlocks(plan, await this.linesOf(plan));
      for (const code of sharedRefs(row.lines.join('\n'))) {
        const b = blocks.get(code);
        if (b) push(await this.draft('shared-criteria', code, plan, b.line, b.endLine));
      }
    }
    // 3: the status row.
    push(await this.statusRow('status-row', task));
    // 4: the last three records.
    for (const id of task.records.slice(-3)) for (const d of await this.recordLines('record', id)) push(d);
    // 5: owner decisions naming the task.
    for (const od of this.atlas.ofKind('owner-decision')) {
      if (!od.present || !od.src?.line || !od.tasks.includes(task.id)) continue;
      push(await this.sourceLine('owner-decision', od.id, od.src));
    }
    // 6: findings the task owns: by the 承接任务 column where the table has it (Finding.assignees,
    // which ownerTasks then is), else by the tasks 建议归属 names.
    for (const f of this.atlas.ofKind('finding')) {
      if (!f.present || !f.src?.line || !f.ownerTasks.includes(task.id)) continue;
      const via = f.assignees !== undefined ? 'column' : 'owner-tasks';
      push(await this.sourceLine('finding', f.id, f.src, { via }));
    }
    return out;
  }

  /** Item 8 of the layer: dependencies. */
  async dependencies(task: Task): Promise<Draft[]> {
    const out: Draft[] = [];
    const push = (d: Draft | undefined) => { if (d) out.push(d); };
    for (const id of task.deps) {
      const dep = this.atlas.getAs(id, 'task');
      if (!dep) continue;
      const part = (p: DependencyPart): Partial<Draft> => ({ dependency: dep.id, part: p });
      push(await this.planRow('dependency', dep, part('row')));
      push(await this.statusRow('dependency', dep, part('status')));
      for (const r of dep.records) for (const d of await this.recordLines('dependency', r, part('record'))) push(d);
    }
    return out;
  }

  /**
   * Item 9 of the layer: the rows of the prerequisite tables (T06) in which the task or one of its
   * criteria waits, one segment per row, by path and line (shared/slice.ts, `prerequisite`). The
   * rows are the source lines of the edges the extractor reads from such a table: `criterion-prereq`
   * or `locks`, structured but not declared (a declared one is a clause of the task's own row), from
   * the task or one of its criteria (a version summary starts at a version).
   */
  async prerequisites(task: Task): Promise<Draft[]> {
    // By the row's source line: the task's ids in the order of Task.criteria (the task first), what
    // they wait on in the order first met; the relation is the row's (one 关系 cell per row).
    const rows = new Map<string, { src: NonNullable<Edge['src']>; prerequisite: SlicePrerequisite }>();
    for (const from of [task.id, ...task.criteria]) {
      for (const e of this.atlas.edgesFrom.get(from) ?? []) {
        if ((e.kind !== 'criterion-prereq' && e.kind !== 'locks') || !e.structured || e.declared || !e.src?.line) continue;
        const k = `${e.src.repo}\0${e.src.path}\0${e.src.line}`;
        let row = rows.get(k);
        if (!row) {
          row = { src: e.src, prerequisite: { waiting: [], on: [], relation: e.kind } };
          rows.set(k, row);
        }
        if (!row.prerequisite.waiting.includes(e.from)) row.prerequisite.waiting.push(e.from);
        if (!row.prerequisite.on.includes(e.to)) row.prerequisite.on.push(e.to);
      }
    }
    const order = [...rows.values()].sort((a, b) => (a.src.path < b.src.path ? -1 : a.src.path > b.src.path ? 1 : a.src.line! - b.src.line!));
    const out: Draft[] = [];
    for (const { src, prerequisite } of order) {
      const d = await this.sourceLine('prerequisite', prerequisite.waiting[0], src, { prerequisite });
      if (d) out.push(d);
    }
    return out;
  }

  /**
   * Item 7: sections of the components the task names (shared/slice.ts, `component`): segments, and
   * pointers for those git cannot give. `gives` are the context segments that give files or
   * sections (not those of lines), in the order of the key; `whole` those of them kept whole within
   * the cap. A section a segment of `whole` gives is not taken again; one that only the others give
   * comes back first, in the order of the key (a whole file's by line), as taken by `context`.
   */
  private async components(
    task: Task, gives: readonly Draft[], whole: ReadonlySet<Draft>, anchors: readonly AnchorRef[],
  ): Promise<{ drafts: Draft[]; pointers: SlicePointer[]; components: SliceComponent[] }> {
    const out = { drafts: [] as Draft[], pointers: [] as SlicePointer[], components: [] as SliceComponent[] };
    const names = task.components ?? [];
    if (names.length === 0) return out;
    // What a context segment gives, at any commit: the whole file, or the section with its anchor.
    const gave = (d: Draft, s: Section) => d.repo === s.src.repo && d.path === s.src.path && (d.anchor === undefined || normalizeFragment(d.anchor) === s.anchor);
    const kept = gives.filter(d => whole.has(d));
    // Each component's sections in the order they are taken: by heading, then by anchor.
    const lists = names.map(tc => {
      const c = this.atlas.getAs(tc.component, 'component');
      const sections = (c?.sections ?? []).map(id => this.atlas.getAs(id, 'section')).filter((s): s is Section => !!s);
      const rank = (s: Section) => DOC_ORDER.indexOf(s.doc);
      sections.sort((a, b) => rank(a) - rank(b) || (a.src.path < b.src.path ? -1 : a.src.path > b.src.path ? 1 : 0) || a.line - b.line);
      const by: [SectionTake, Section][] = [
        ...sections.filter(s => s.depth === 2 && COMPONENT_HEADINGS[s.doc].includes(s.title.trim())).map(s => ['heading', s] as [SectionTake, Section]),
        ...sections.filter(s => s.depth >= 2 && anchors.some(a => a.component === tc.component && a.repo === s.src.repo && a.path === s.src.path && a.anchor === s.anchor))
          .map(s => ['anchor', s] as [SectionTake, Section]),
      ];
      return { tc, by };
    });
    const taken: Section[] = [];
    const count = new Map<EntityId, number>();
    const skip = (s: Section) => kept.some(d => gave(d, s))
      || taken.some(t => t.src.repo === s.src.repo && t.src.path === s.src.path && t.line <= s.line && s.endLine <= t.endLine);
    const take = async (component: EntityId, s: Section, how: SectionTake) => {
      if (skip(s)) return;
      taken.push(s);
      count.set(component, (count.get(component) ?? 0) + 1);
      const got = await this.section(component, s, how);
      if (got.draft) out.drafts.push(got.draft);
      else out.pointers.push(got.pointer);
    };
    for (const d of gives) {
      if (whole.has(d)) continue;
      const back = lists.flatMap(({ tc, by }) => by.filter(([, s]) => gave(d, s)).map(([, s]) => ({ component: tc.component, s })));
      back.sort((a, b) => a.s.line - b.s.line);
      for (const { component, s } of back) await take(component, s, 'context');
    }
    for (const { tc, by } of lists) {
      for (const [how, s] of by) await take(tc.component, s, how);
      out.components.push({ component: tc.component, refs: tc.refs, sections: count.get(tc.component) ?? 0 });
    }
    return out;
  }

  /** One component section through git at the commit the bundle read: a segment, or a pointer that says why not. */
  private async section(component: EntityId, s: Section, take: SectionTake): Promise<{ draft: Draft; pointer?: undefined } | { draft?: undefined; pointer: SlicePointer }> {
    const { repo, path, sha } = s.src;
    const pointer = (why: SliceNote, at?: string): SlicePointer => ({
      kind: 'component', id: s.id, title: s.title, repo, path, ...(at ? { sha: at } : {}), bytes: s.bytes, component, take, note: why,
    });
    const f = await this.files.read(repo, sha, path);
    if (!f.ok) return { pointer: pointer(f.note, f.sha) };
    const lines = f.text.split('\n');
    const count = lineCount(lines);
    if (s.endLine > count) {
      return { pointer: pointer(note('lines-missing', `${path} at ${short(f.sha)} has ${count} lines, fewer than the section's lines ${range(s.line, s.endLine)}`), f.sha) };
    }
    return {
      draft: {
        kind: 'component', id: s.id, component, take, anchor: s.anchor, repo, path, sha: f.sha, line: s.line, endLine: s.endLine,
        lines: lines.slice(s.line - 1, s.endLine),
      },
    };
  }

  /**
   * Item 10: the entries of the `context` key of the task's latest start record, appended to `out`
   * as segments; an entry that cannot be read goes to `noted` as a pointer. Every file an entry
   * names is added to `named` (`<repository>:<document id or path>`), and the segments of entries
   * that name lines to `byLines`. A single record (ADR-0083) holds its start part's `context` as a start record does
   * (metadata.md's key table): it is read as the start record (koine/0.3/A03/T00 inventory no 29).
   */
  private async context(task: Task, out: Draft[], noted: SlicePointer[], named: Set<string>, byLines: Set<Draft>): Promise<SliceContext> {
    const template = this.atlas.fileAt(TEMPLATE)?.doc;
    if (!template?.frontMatter || !Object.hasOwn(template.frontMatter, 'context')) {
      return { state: 'skipped', text: `skipped: the front matter of ${TEMPLATE} in the bundle has no context key` };
    }
    const start = task.records
      .map(id => this.atlas.get(id))
      .filter((r): r is HistoryRecord & Doc => r?.kind === 'record' && ((r as HistoryRecord).recordKind === 'start' || (r as HistoryRecord).recordKind === 'single'))
      .at(-1);
    if (!start) return { state: 'no-start-record', text: 'none: the task has no start record' };
    const raw = start.context;
    if (!raw) return { state: 'no-context', record: start.id, text: `none: ${start.id} has no context key` };
    let expanded = 0;
    for (const entry of raw) {
      const got = await this.contextEntry(entry);
      named.add(got.key);
      if (got.draft) {
        out.push(got.draft);
        if (entry.line !== undefined) byLines.add(got.draft);
        expanded++;
      } else {
        noted.push(got.pointer);
      }
    }
    const left = raw.length - expanded;
    return {
      state: 'expanded', record: start.id, entries: raw.length, expanded,
      text: `${raw.length} entries of ${start.id}: ${expanded} expanded${left > 0 ? `, ${left} not (listed as pointers)` : ''}`,
    };
  }

  /** One context entry: a segment, or a pointer that says why it is not one. */
  private async contextEntry(e: ContextEntry): Promise<{ key: string; draft: Draft; pointer?: undefined } | { key: string; draft?: undefined; pointer: SlicePointer }> {
    // koine's documents, named by their id at whatever commit: unpinned, the bundle's text and headings.
    const doc = e.repo === 'casxi-build' ? this.atlas.fileAt(e.path)?.doc : undefined;
    if (doc && (e.rev === undefined || (doc.lifecycle && HIDDEN_LIFECYCLES.has(doc.lifecycle)))) {
      const src = { repo: 'casxi-build', path: doc.path, sha: this.sha(doc), bytes: doc.bytes, title: doc.title };
      const key = `casxi-build:${doc.id}`;
      // A frozen or archived document is not part of the default reading: listed, not expanded, pinned or not.
      if (doc.lifecycle && HIDDEN_LIFECYCLES.has(doc.lifecycle)) {
        return {
          key,
          pointer: {
            kind: 'context', id: e.entry, title: doc.title, repo: src.repo, path: src.path, sha: src.sha, bytes: src.bytes, ...lifecycleNote(doc),
            note: note('lifecycle', `not expanded: the default reading leaves out ${doc.lifecycle} documents`),
          },
        };
      }
      return { key, ...this.entrySection(e, src, 'bundle', await this.linesOf(doc), () => doc.headings, lifecycleNote(doc)) };
    }
    // Anything else through git: koine at the head the bundle read, any repository at the commit
    // named (koine's own files too, `koine@<commit>:<path>:<lines>`).
    const key = `${e.repo}:${doc?.id ?? e.path}`;
    const rev = e.rev ?? this.head(e.repo);
    const f: GitFile = rev === undefined
      ? { ok: false, note: note('repository-unreadable', `the bundle did not read repository ${e.repo}`) }
      : await this.files.read(e.repo, rev, e.path);
    if (!f.ok) return { key, pointer: { kind: 'context', id: e.entry, repo: e.repo, path: e.path, ...(f.sha ? { sha: f.sha } : {}), note: f.note } };
    let md: ReturnType<typeof parseMd> | undefined;
    const parsed = () => (md ??= parseMd(f.text));
    const src = { repo: e.repo, path: e.path, sha: f.sha, bytes: f.bytes, title: () => parsed().title };
    return { key, ...this.entrySection(e, src, 'git', f.text.split('\n'), () => parsed().headings, lifecycleNote(doc)) };
  }

  /**
   * The entry's lines (`lines` is the whole text split at newlines): the whole file, the section of
   * its anchor or the lines it names; or a pointer when the anchor is not found or the file has
   * fewer lines than it names.
   */
  private entrySection(
    e: ContextEntry, src: { repo: string; path: string; sha: string; bytes: number; title: string | (() => string | undefined) },
    read: 'bundle' | 'git', lines: string[], headings: () => readonly Heading[], life: ReturnType<typeof lifecycleNote> = {},
  ): { draft: Draft; pointer?: undefined } | { draft?: undefined; pointer: SlicePointer } {
    const last = lineCount(lines);
    let span = { line: 1, endLine: last };
    const unread = (why: SliceNote): { pointer: SlicePointer } => {
      const title = typeof src.title === 'function' ? src.title() : src.title;
      return {
        pointer: {
          kind: 'context', id: e.entry, ...(title !== undefined ? { title } : {}), repo: src.repo, path: src.path, sha: src.sha, bytes: src.bytes, ...life,
          note: why,
        },
      };
    };
    if (e.anchor !== undefined) {
      const s = sectionOf(headings(), e.anchor, last);
      if (!s) return unread(note('anchor-not-found', `no heading of ${src.path} has the anchor ${e.anchor}`));
      span = s;
    } else if (e.line !== undefined) {
      const endLine = e.endLine ?? e.line;
      if (endLine > last) return unread(note('lines-missing', `${src.path} at ${short(src.sha)} has ${last} lines, fewer than the entry's lines ${range(e.line, endLine)}`));
      span = { line: e.line, endLine };
    }
    return {
      draft: {
        kind: 'context', id: e.entry, read, ...(e.anchor !== undefined ? { anchor: e.anchor } : {}), ...life,
        repo: src.repo, path: src.path, sha: src.sha, ...span, lines: lines.slice(span.line - 1, span.endLine),
      },
    };
  }

  /** What one segment cites, in the order of the text (shared/slice.ts, PointerKind). */
  private citations(d: Draft): Citation[] {
    const text = d.lines.join('\n');
    const found: { at: number; c: Citation }[] = [];
    const add = (at: number, c: Citation | undefined) => { if (c) found.push({ at, c }); };
    const koine = d.repo === 'casxi-build';
    const page = koine ? this.atlas.fileAt(d.path)?.doc : undefined;
    /** A koine path: an ADR, or a document (kept when an architecture or research document). */
    const koinePath = (p: string): Citation | undefined => {
      const f = this.atlas.fileAt(p);
      if (f?.entity?.kind === 'adr') return { kind: 'adr', id: f.entity.id };
      const kind = f?.doc?.docKind;
      return f?.doc && (kind === 'architecture' || kind === 'research') ? { kind: 'doc', id: f.doc.id } : undefined;
    };
    for (const m of text.matchAll(CONTRACT_AT)) add(m.index, { kind: 'contract', repo: m[1], rev: m[2], path: m[3] });
    for (const m of text.matchAll(GITHUB_FILE)) {
      const repo = [...this.atlas.repos.values()].find(r => r.url.toLowerCase() === `https://github.com/${m[1]}/${m[2]}`.toLowerCase());
      if (!repo) continue;
      let path = m[4];
      try {
        path = decodeURIComponent(path);
      } catch { /* kept as written */ }
      if (repo.key === 'casxi-build') {
        if (koine) add(m.index, koinePath(path));
      } else if (IMPLEMENTATION.has(repo.key) && IS_CONTRACT_PATH.test(path)) {
        // A link to a branch or tag names no fixed commit: read the head the bundle read.
        add(m.index, { kind: 'contract', repo: repo.key, ...(/^[0-9a-f]{7,40}$/.test(m[3]) ? { rev: m[3] } : {}), path });
      }
    }
    if (koine) {
      for (const r of scanRefs(text, { bareNumbers: false })) {
        if (r.kind === 'adr' && this.atlas.getAs(r.id, 'adr')) add(r.start, { kind: 'adr', id: r.id });
      }
      for (const m of text.matchAll(INLINE_LINK)) {
        const p = linkTarget(d.path, m[1]);
        if (p !== undefined) add(m.index, koinePath(p));
      }
      for (const m of text.matchAll(CODE_SPAN)) {
        const p = codePath(m[1]);
        if (p === undefined) continue;
        const c = koinePath(p);
        // A citation pinned to a commit names its file as a link to the same path does: an ADR too.
        if (PINNED_KOINE.test(m[1].trim())) add(m.index, c);
        else if (c?.kind === 'doc') add(m.index, c);
        else if (page && PLAN_KINDS.has(page.docKind) && page.project && IMPLEMENTATION.has(page.project) && IS_CONTRACT_PATH.test(p)) {
          add(m.index, { kind: 'contract', repo: page.project, path: p, short: true });
        }
      }
    }
    return found.sort((a, b) => a.at - b.at).map(f => f.c);
  }

  /** The pointers of every draft, each once, in the order first cited; not the files in `named`. */
  private async pointers(drafts: readonly Draft[], named: ReadonlySet<string>): Promise<SlicePointer[]> {
    const out: SlicePointer[] = [];
    const seen = new Set<string>();
    const koineHead = this.head('casxi-build') ?? '';
    for (const c of drafts.flatMap(d => this.citations(d))) {
      if (c.kind === 'contract') {
        if (named.has(`${c.repo}:${c.path}`)) continue;
        const rev = c.rev ?? this.head(c.repo);
        const k = `contract\0${c.repo}\0${rev ?? ''}\0${c.path}`;
        if (seen.has(k)) continue;
        seen.add(k);
        let path = c.path;
        let f: GitFile = rev === undefined
          ? { ok: false, note: note('repository-unreadable', `the bundle did not read repository ${c.repo}`) }
          : await this.files.read(c.repo, rev, path);
        // A backticked path on a page may name a contract by its last directories only.
        if (!f.ok && f.sha && c.short) {
          const full = await this.files.contractEndingWith(c.repo, f.sha, path);
          if (full !== undefined) {
            if (named.has(`${c.repo}:${full}`)) continue;
            path = full;
            f = await this.files.read(c.repo, f.sha, path);
          }
        }
        const at = f.sha ?? rev;
        const id = at === undefined ? `${c.repo}:${path}` : `${c.repo}@${at}:${path}`;
        if (out.some(p => p.kind === 'contract' && p.id === id)) continue;
        if (f.ok) {
          const title = this.files.title(c.repo, f, path);
          out.push({ kind: 'contract', id, ...(title !== undefined ? { title } : {}), repo: c.repo, path, sha: f.sha, bytes: f.bytes });
        } else {
          out.push({ kind: 'contract', id, repo: c.repo, path, ...(f.sha ? { sha: f.sha } : {}), note: f.note });
        }
        continue;
      }
      const k = `${c.kind}\0${c.id}`;
      if (seen.has(k) || named.has(`casxi-build:${c.id}`)) continue;
      seen.add(k);
      const e = this.atlas.get(c.id);
      if (!e || !isDoc(e)) continue;
      const kind: PointerKind = c.kind === 'adr' ? 'adr' : e.docKind === 'research' ? 'research' : 'architecture';
      out.push({ kind, id: e.id, title: e.title, repo: 'casxi-build', path: e.path, sha: koineHead, bytes: e.bytes, ...lifecycleNote(e) });
    }
    return out;
  }
}

/** Keep the drafts in order within CAP bytes (see the head of this file). */
export function applyCap(drafts: readonly Draft[]): SliceSegment[] {
  let used = 0;
  let full = false;
  return drafts.map(({ lines, ...d }): SliceSegment => {
    const sizes = lines.map(lineBytes);
    const bytes = sizes.reduce((s, b) => s + b, 0);
    if (!full && used + bytes <= CAP) {
      used += bytes;
      return { ...d, bytes, keptBytes: bytes, text: lines.map(l => `${l}\n`).join('') };
    }
    let keep = 0;
    let kept = 0;
    if (!full) {
      while (keep < lines.length && used + kept + sizes[keep] <= CAP) kept += sizes[keep++];
      full = true;
    }
    if (keep === 0) return { ...d, bytes, cut: 'dropped', keptBytes: 0, text: '' };
    used += kept;
    return { ...d, bytes, cut: 'truncated', keptBytes: kept, keptEndLine: d.line + keep - 1, text: lines.slice(0, keep).map(l => `${l}\n`).join('') };
  });
}

/** The slice of `task` from a loaded bundle; `files` reads what the bundle does not hold. */
export async function sliceTask(atlas: Atlas, task: Task, linesOf: LinesOf, dir: string, files: RepoFiles): Promise<Slice> {
  const layer = await new Slicer(atlas, linesOf, dir, files).layer(task);
  const segments = applyCap(layer.drafts);
  const bytes = segments.reduce((s, x) => s + x.bytes, 0);
  const keptBytes = segments.reduce((s, x) => s + x.keptBytes, 0);
  return {
    task: task.id, title: task.title, cap: CAP, bytes, keptBytes, truncated: bytes > keptBytes, segments,
    context: layer.context, components: layer.components, pointers: layer.pointers,
  };
}

// ------------------------------------------------------------------------------------------------
// Text output

const range = (a: number, b: number) => (a === b ? `${a}` : `${a}-${b}`);
const where = (s: SliceSegment) => `${s.repo} ${s.path}:${range(s.line, s.endLine)} @${s.sha.slice(0, 7)}`;

/** The segment's name: its kind and, but for a task's own rows, records and prerequisite rows (whose
 *  note says who waits on what), what it is. */
function label(s: SliceSegment): string {
  switch (s.kind) {
    case 'task-row':
    case 'status-row':
    case 'record':
    case 'prerequisite':
      return s.kind;
    case 'dependency':
      return `dependency ${s.dependency} ${s.part}`;
    default:
      return `${s.kind} ${s.id}`;
  }
}

const recordNote = (s: SliceSegment) => (s.record ? `; ${s.record.kind} record${s.record.day ? ` ${s.record.day}` : ''}${s.record.part ? ` (${s.record.part} part)` : ''}, file ${s.record.bytes} bytes` : '');

/** `; waiting <ids>; on <ids>` (`; locks <ids>` for 锁定) for a prerequisite segment. */
const prerequisiteNote = ({ prerequisite: p }: SliceSegment) =>
  (p ? `; waiting ${p.waiting.join(', ')}; ${p.relation === 'locks' ? 'locks' : 'on'} ${p.on.join(', ')}` : '');

/** `; <component>, by <heading or anchor>` for a component segment or pointer. */
const componentNote = (x: { component?: EntityId; take?: SectionTake }) => (x.component ? `; ${x.component}, by ${x.take}` : '');

/** `; <lifecycle>` for a legacy, frozen or archived document, with a legacy one's successors. */
const lifeText = (x: { lifecycle?: string; successor?: string[] }) =>
  (x.lifecycle ? `; ${x.lifecycle}${x.successor?.length ? `, successor ${x.successor.join(', ')}` : ''}` : '');

/** A pointer's name: its kind and, for an ADR, a component section or a context entry, its id. */
const pointerLabel = (p: SlicePointer) => (p.kind === 'adr' || p.kind === 'component' || p.kind === 'context' ? `${p.kind} ${p.id}` : p.kind);

/** One pointer line: name, source, size, title and note. */
function pointerLine(p: SlicePointer): string {
  const at = p.sha ? ` @${short(p.sha)}` : '';
  const size = p.bytes !== undefined ? `${p.bytes} bytes` : 'unknown bytes';
  return `pointer  ${pointerLabel(p)}  ${p.repo} ${p.path}${at}  ${size}${p.title !== undefined ? `  ${p.title}` : ''}${lifeText(p)}${componentNote(p)}${p.note ? `; ${p.note.text}` : ''}`;
}

/** Where a task names a component, as one item of its line. */
function refText(r: ComponentRef): string {
  if (r.source === 'row') return `row ${r.cell} ${r.form}`;
  if (r.source === 'context') return `context ${r.record}`;
  return `record ${r.record}${r.line !== undefined ? `:${r.line}` : ''} ${r.form}`;
}

/** One component line: the component, the sections taken and where the task names it. */
const componentLine = (c: SliceComponent) =>
  `component  ${c.component}  ${c.sections} section${c.sections === 1 ? '' : 's'}${c.refs.length > 0 ? `; ${c.refs.map(refText).join(', ')}` : ''}`;

/**
 * The text output: the task; the byte counts; how the context key was read; each kept segment as a
 * line starting `=== ` (its name, source and bytes) followed by its lines as written; the dropped
 * segments, one per line; the components the task names, one per line; then the pointers, one per
 * line.
 */
export function formatText(slice: Slice): string {
  const out = [`${slice.task}  ${slice.title}`];
  const cut = slice.segments.filter(s => s.cut === 'truncated').length;
  const dropped = slice.segments.filter(s => s.cut === 'dropped');
  out.push(`bytes  ${slice.bytes} in ${slice.segments.length} segments, kept ${slice.keptBytes}, cap ${slice.cap}${slice.truncated
    ? `: over the cap; ${cut} truncated, ${dropped.length} dropped (listed after the segments)` : ''}`);
  out.push(`context  ${slice.context.text}`);
  for (const s of slice.segments) {
    if (s.cut === 'dropped') continue;
    const size = s.cut === 'truncated' ? `truncated: lines ${range(s.line, s.keptEndLine!)} kept, ${s.keptBytes} of ${s.bytes} bytes` : `${s.bytes} bytes`;
    out.push(`=== ${label(s)}  ${where(s)}  ${size}${recordNote(s)}${prerequisiteNote(s)}${componentNote(s)}${lifeText(s)}`, ...s.text.split('\n').slice(0, -1));
  }
  for (const s of dropped) out.push(`dropped  ${label(s)}  ${where(s)}  ${s.bytes} bytes${recordNote(s)}${prerequisiteNote(s)}${componentNote(s)}${lifeText(s)}`);
  out.push(...slice.components.map(componentLine));
  out.push(`pointers  ${slice.pointers.length}`, ...slice.pointers.map(pointerLine));
  return `${out.join('\n')}\n`;
}

// ------------------------------------------------------------------------------------------------
// Entry point

/** What a run writes and its exit code. */
export interface SliceRun {
  code: number;
  stdout: string;
  stderr: string;
}

/** `npm run slice` with `argv` (the arguments after the script) and `env`; any other failure is exit code 3. */
export async function slice(argv: readonly string[], env: Env = process.env): Promise<SliceRun> {
  try {
    return await runSlice(argv, env);
  } catch (e) {
    return otherFailure(e);
  }
}

async function runSlice(argv: readonly string[], env: Env): Promise<SliceRun> {
  let opts: SliceOptions;
  try {
    opts = parseSliceArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const dir = dataDir(opts.data, env);
  const files = new RepoFiles(env);
  try {
    const core = await readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
    const atlas = buildAtlas(core);
    const e: Entity | undefined = atlas.get(opts.task);
    if (!e) return { code: 1, stdout: '', stderr: `unknown task: ${opts.task}\n` };
    if (e.kind !== 'task') return { code: 1, stdout: '', stderr: `not a task: ${opts.task} is a ${e.kind}\n` };
    const s = await sliceTask(atlas, e, shardLines(dir), dir, files);
    return { code: 0, stdout: opts.json ? `${JSON.stringify(s, null, 2)}\n` : formatText(s), stderr: '' };
  } catch (e) {
    if (!(e instanceof NoBundleError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n` };
  } finally {
    files.close();
  }
}

// Run only as the entry point (tests import slice and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await slice(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}
