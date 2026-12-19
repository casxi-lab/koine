// Types every parser returns and consumes, and the context main.ts builds.
//
// Parsers are pure: `parseX(text, ctx) → Part`. They need only a ParseCtx (the casxi-build commit
// and a SourceRef factory), so tests and historical snapshots (timeline) can call them with
// `parseCtx(sha)`. ExtractCtx adds the repositories for the few modules that read git themselves.

import type { Diagnostic, Edge, Entity, RepoInfo, SourceRef } from '../../shared/model.ts';
import { byOriginalPath, originalPath } from './archive.ts';
import type { GitCommit, GitRepo, GitTreeEntry, LogOptions } from './git.ts';
import { branchBase, History, type BranchBase } from './history.ts';
import { openRepos, REPO_KEYS, type ReadOptions } from './repos.ts';

export const BUILD = 'casxi-build';

/** What a pure parser needs: the casxi-build commit it reads and a SourceRef factory for it. */
export interface ParseCtx {
  buildHead: string;
  /** SourceRef into casxi-build at `buildHead`. Lines are 1-based. */
  src(path: string, line?: number, endLine?: number, anchor?: string): SourceRef;
}

export interface ExtractCtx extends ParseCtx {
  build: GitRepo;
  repos: Record<string, GitRepo | undefined>;
  infos: RepoInfo[];
  /** casxi-build at `buildHead`: the commit's files, or a working tree's (WorktreeSnapshot). */
  snap: Snapshot;
  /** Keys of the repositories read at a revision ReadOptions named, not at origin/main. */
  pinned?: ReadonlySet<string>;
  /** casxi-build read from a working tree: where its HEAD's branch leaves origin/main (lib/history.ts). */
  branch?: BranchBase;
  /** casxi-build's first-parent history as the extractor replays it; read it with `firstParentHistory`. */
  history?: History;
  /**
   * ADR numbers voided in the ledger, which ADR numbering holds as placeholders (sources/adrs.ts linkAdrs):
   * `npm run sync -- --void-adr <nnnn>`, given by the CI entry from the ledger branch (ci/ledger-refs.ts),
   * or read the same way by a run given none at origin/main or from a working tree (main.ts readLedgerAdrs, DD-260).
   */
  voidAdrs?: ReadonlySet<number>;
  /**
   * ADR numbers the ledger still leases, which ADR numbering takes as held as it does the voided ones (DD-265):
   * `--leased-adr <nnnn>`, given and read as `voidAdrs` is.
   */
  leasedAdrs?: ReadonlySet<number>;
}

/**
 * casxi-build's first-parent history at the head, oldest first (lib/history.ts: a working tree's
 * branch that merged main in is replayed as main and then the branch). Every reader of that history
 * (timeline, records, documents, ADRs) uses this one. A context whose `buildHead` is not the one its
 * History was opened at (a copy pointed at another commit) reads that commit's first-parent log.
 * Options as for GitRepo.firstParentLog.
 */
export function firstParentHistory(ctx: Pick<ExtractCtx, 'build' | 'buildHead' | 'history'>, opts: LogOptions = {}): Promise<GitCommit[]> {
  return ctx.history && ctx.history.head === ctx.buildHead ? ctx.history.log(opts) : ctx.build.firstParentLog(ctx.buildHead, opts);
}

/** What every parser returns. */
export interface Part {
  entities: Entity[];
  edges: Edge[];
  diagnostics: Diagnostic[];
}

export function emptyPart(): Part {
  return { entities: [], edges: [], diagnostics: [] };
}

export function mergeParts(...parts: Part[]): Part {
  const out = emptyPart();
  for (const p of parts) {
    out.entities.push(...p.entities);
    out.edges.push(...p.edges);
    out.diagnostics.push(...p.diagnostics);
  }
  return out;
}

export function diag(level: Diagnostic['level'], code: string, message: string, src?: SourceRef): Diagnostic {
  return src ? { level, code, message, src } : { level, code, message };
}

/** SourceRef with only the fields that are set. */
export function sourceRef(repo: string, sha: string, path: string, line?: number, endLine?: number, anchor?: string): SourceRef {
  const ref: SourceRef = { repo, path, sha };
  if (line !== undefined) ref.line = line;
  if (endLine !== undefined && endLine !== line) ref.endLine = endLine;
  if (anchor) ref.anchor = anchor;
  return ref;
}

/** ParseCtx for casxi-build (or `repo`) at `sha`; for fixtures use any 40-hex string. */
export function parseCtx(sha: string, repo: string = BUILD): ParseCtx {
  return { buildHead: sha, src: (path, line, endLine, anchor) => sourceRef(repo, sha, path, line, endLine, anchor) };
}

/** Path segments casxi-build's check-docs.py ignored (`IGNORED`), and node_modules. */
const IGNORED = new Set(['.git', '.venv', 'artifacts', 'work', '__pycache__', 'node_modules']);
/** Top-level directories that are not documents: the site's own code and fixtures in the koine
 *  repository (casxi-build ADR-0054), which have their own checks. */
const NOT_DOCUMENTS = new Set(['atlas']);

/** Whether `path` is a Markdown document as check-docs.py read them: `*.md`, outside atlas/ and the IGNORED segments. */
export function isMarkdownDocument(path: string): boolean {
  return path.endsWith('.md') && !path.split('/').some(s => IGNORED.has(s)) && !NOT_DOCUMENTS.has(path.split('/')[0]);
}

/** One repository at one commit: committed files only. */
export class Snapshot {
  private tree?: Promise<GitTreeEntry[]>;
  private byPath?: Map<string, GitTreeEntry>;

  constructor(readonly repo: GitRepo, readonly sha: string) {}

  /** Whether the files are a working tree's (WorktreeSnapshot) rather than the commit's. */
  get worktree(): boolean {
    return false;
  }

  /** The entries `entries()` memoises. */
  protected load(): Promise<GitTreeEntry[]> {
    return this.repo.lsTree(this.sha);
  }

  /** Every blob of the commit (one `git ls-tree` call, memoised). */
  async entries(): Promise<GitTreeEntry[]> {
    this.tree ??= this.load();
    return this.tree;
  }

  /** Tree entry (blob SHA, mode) of `path`, or undefined. Use the blob SHA as the `cached` key. */
  async entry(path: string): Promise<GitTreeEntry | undefined> {
    if (!this.byPath) this.byPath = new Map((await this.entries()).map(e => [e.path, e]));
    return this.byPath.get(path);
  }

  /** Paths starting with `prefix`, sorted. */
  async list(prefix = ''): Promise<string[]> {
    return (await this.entries()).filter(e => e.path.startsWith(prefix)).map(e => e.path).sort();
  }

  /** `*.md` paths starting with `prefix`, sorted, without artifacts/, work/, .venv/ (as check-docs.py). */
  async listMarkdown(prefix = ''): Promise<string[]> {
    return (await this.list(prefix)).filter(isMarkdownDocument);
  }

  /**
   * `*.md` paths whose original path (lib/archive.ts) starts with `prefix`, as `listMarkdown` filters
   * them, in the order of the original paths and one per original path (`byOriginalPath`).
   */
  async listMarkdownByOriginalPath(prefix = ''): Promise<string[]> {
    return byOriginalPath(await this.listMarkdown()).filter(p => originalPath(p).startsWith(prefix));
  }

  /** Text of `path` at the commit, or undefined when it does not exist. */
  async readText(path: string): Promise<string | undefined> {
    const e = await this.entry(path);
    return e ? this.repo.readBlob(e.blob) : undefined;
  }

  src(path: string, line?: number, endLine?: number, anchor?: string): SourceRef {
    return sourceRef(this.repo.key, this.sha, path, line, endLine, anchor);
  }
}

/**
 * A working tree of the repository (`repo.dir` is its top level): its tracked files at their
 * working-tree versions (GitRepo.worktreeEntries; staged new files included, untracked, ignored
 * and deleted ones not; the files of an overlay, GitRepo.useOverlay, as they are given). `sha` is the
 * working tree's HEAD, which every SourceRef names and from
 * which history is read. Entry blobs are the SHAs of the working-tree contents, so they remain
 * valid `cached` keys.
 */
export class WorktreeSnapshot extends Snapshot {
  override get worktree(): boolean {
    return true;
  }

  protected override load(): Promise<GitTreeEntry[]> {
    return this.repo.worktreeEntries();
  }

  /** Working-tree text of a listed `path`, or undefined when it is not listed. */
  override async readText(path: string): Promise<string | undefined> {
    return (await this.entry(path)) ? this.repo.readWorktreeText(path) : undefined;
  }
}

export interface OpenedContext {
  /** Undefined when casxi-build cannot be read (the diagnostics say why). */
  ctx?: ExtractCtx;
  diagnostics: Diagnostic[];
  /** Stop every repository's cat-file child. */
  close(): void;
}

/**
 * Open the repositories (REPO_KEYS by default) as `read` says and build the ExtractCtx at
 * casxi-build's head (a WorktreeSnapshot with `read.worktree`, and its BranchBase). `read.worktree`
 * and a revision of casxi-build exclude each other. `voidAdrs`, `leasedAdrs`: the ADR numbers voided and leased in the
 * ledger (ExtractCtx.voidAdrs, ExtractCtx.leasedAdrs). `overlay` (with `read.worktree` only): files of the working tree
 * read from memory (path → text; GitRepo.useOverlay), the writing tool's readback of a record not yet written.
 */
export async function createContext(opts: { keys?: readonly string[]; env?: NodeJS.ProcessEnv; voidAdrs?: readonly number[]; leasedAdrs?: readonly number[]; overlay?: ReadonlyMap<string, string> } & ReadOptions = {}): Promise<OpenedContext> {
  if (opts.overlay !== undefined && opts.worktree === undefined) throw new Error('an overlay is read only with a working tree');
  if (opts.worktree !== undefined && opts.revs && Object.hasOwn(opts.revs, BUILD)) {
    throw new Error(`a working tree and a revision of ${BUILD} cannot both be read`);
  }
  const keys = opts.keys ?? REPO_KEYS;
  const { repos, infos, diagnostics } = await openRepos(keys.includes(BUILD) ? keys : [BUILD, ...keys], opts.env, opts);
  const close = () => { for (const r of Object.values(repos)) r?.close(); };
  const build = repos[BUILD];
  const info = infos.find(i => i.key === BUILD);
  if (!build || !info) return { diagnostics, close };
  if (opts.overlay !== undefined) build.useOverlay(opts.overlay);
  const snap = opts.worktree !== undefined ? new WorktreeSnapshot(build, info.head) : new Snapshot(build, info.head);
  const pinned = new Set(infos.filter(i => opts.revs && Object.hasOwn(opts.revs, i.key)).map(i => i.key));
  const branch = opts.worktree !== undefined ? await branchBase(build, info.head) : undefined;
  const ctx: ExtractCtx = {
    build,
    buildHead: info.head,
    repos,
    infos,
    snap,
    src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
    ...(pinned.size > 0 ? { pinned } : {}),
    ...(branch ? { branch } : {}),
    history: new History(build, info.head, branch),
    ...(opts.voidAdrs && opts.voidAdrs.length > 0 ? { voidAdrs: new Set(opts.voidAdrs) } : {}),
    ...(opts.leasedAdrs && opts.leasedAdrs.length > 0 ? { leasedAdrs: new Set(opts.leasedAdrs) } : {}),
  };
  return { ctx, diagnostics, close };
}
